import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Home, Users, Wallet, CalendarDays, Search, LogIn, LogOut, Plus, Pencil, Trash2, Download, ShieldCheck, CircleCheck, CircleAlert, RefreshCw, X, Megaphone } from 'lucide-react';
import './style.css';
import logoBestari from './logo-bestari.png';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const money = n => new Intl.NumberFormat('id-ID', {style:'currency', currency:'IDR', maximumFractionDigits:0}).format(Number(n || 0));
const fmtDate = d => d ? new Date(d+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}) : '—';

function App(){
  const [members,setMembers]=useState([]);
  const [payments,setPayments]=useState([]);
  const [announcements,setAnnouncements]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [session,setSession]=useState(null);
  const [tab,setTab]=useState('dashboard');
  const [month,setMonth]=useState('2026-10');
  const [query,setQuery]=useState('');
  const [modal,setModal]=useState(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [login,setLogin]=useState({email:'',password:''});

  const isAdmin=!!session?.user;
  const configured=!!supabase;

  async function load(){
    if(!supabase){setLoading(false);return;}
    setLoading(true);setError('');
    const [m,p,a]=await Promise.all([
      supabase.from('members').select('*').order('member_no'),
      supabase.from('payments').select('*').order('created_at',{ascending:false}),
      supabase.from('announcements').select('*')
    ]);
    if(m.error||p.error||a.error) setError(m.error?.message || p.error?.message || a.error?.message || 'Gagal mengambil data.');
    if(!m.error) setMembers(m.data||[]);
    if(!p.error) setPayments(p.data||[]);
    if(!a.error) setAnnouncements((a.data||[]).sort((x,y)=>new Date(y.created_at||0)-new Date(x.created_at||0)));
    setLoading(false);
  }
  useEffect(()=>{load(); if(supabase){supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe();}},[]);
  const monthPayments=useMemo(()=>payments.filter(p=>p.month===month),[payments,month]);
  const paidIds=new Set(monthPayments.filter(p=>p.status==='paid').map(p=>p.member_id));
  const totalPaid=monthPayments.filter(p=>p.status==='paid').reduce((a,p)=>a+Number(p.amount||0),0);
  const totalDue=members.length*50000;
  const filtered=members.filter(m=>m.name.toLowerCase().includes(query.toLowerCase()));
  const recipients=members.filter(m=>m.has_received).length;

  
async function signIn(e) {
  e.preventDefault();
  setBusy(true);
  setError('');

  const { data, error } =
    await supabase.auth.signInWithPassword(login);

  if (error) {
    setError(error.message);
  } else {
    setSession(data.session);
    setModal(null);
    setNotice('Login admin berhasil. Selamat datang!');
    setTab('dashboard');
  }

  setBusy(false);
}
  
  async function signOut(){await supabase.auth.signOut();setSession(null);setTab('dashboard');}
  async function saveMember(e){
    e.preventDefault();setBusy(true);const f=new FormData(e.currentTarget);
    const row={member_no:Number(f.get('member_no')),name:f.get('name').trim(),has_received:f.get('has_received')==='on',is_active:f.get('is_active')==='on'};
    const result=modal?.member ? await supabase.from('members').update(row).eq('id',modal.member.id) : await supabase.from('members').insert(row);
    if(result.error)setError(result.error.message);else{setNotice('Data anggota berhasil disimpan.');setModal(null);await load();}
    setBusy(false);
  }
  async function saveAnnouncement(e){
    e.preventDefault();
    if(!isAdmin){setError('Silakan login sebagai admin terlebih dahulu.');return;}
    setBusy(true);setError('');
    const f=new FormData(e.currentTarget);
    
const row = {
  title: String(f.get('title') || '').trim(),
  content: String(f.get('content') || '').trim()
};

let result;

if (modal?.announcement) {
  result = await supabase
    .from('announcements')
    .update(row)
    .eq('id', modal.announcement.id);
} else {
  const adminId = session?.user?.id;

  if (!adminId) {
    setError('Sesi admin tidak ditemukan. Silakan login ulang.');
    setBusy(false);
    return;
  }

  result = await supabase
    .from('announcements')
    .insert({
      ...row,
      created_by: adminId
    });
}

    if(result.error) setError(result.error.message);
    else {setNotice(modal?.announcement?'Pengumuman berhasil diperbarui.':'Pengumuman berhasil diterbitkan.');setModal(null);await load();}
    setBusy(false);
  }
  async function removeAnnouncement(item){
    if(!isAdmin)return;
    if(!confirm(`Hapus pengumuman "${item.title}"?`))return;
    const {error}=await supabase.from('announcements').delete().eq('id',item.id);
    if(error)setError(error.message);
    else {setNotice('Pengumuman berhasil dihapus.');await load();}
  }
  async function savePayment(e){
    e.preventDefault();setBusy(true);const f=new FormData(e.currentTarget);
    const row={member_id:f.get('member_id'),month:f.get('month'),amount:Number(f.get('amount')),status:f.get('status'),method:f.get('method')||null,notes:f.get('notes')||null};
    const result=await supabase.from('payments').upsert(row,{onConflict:'member_id,month'});
    if(result.error)setError(result.error.message);else{setNotice('Pembayaran berhasil diperbarui.');setModal(null);await load();}
    setBusy(false);
  }
  async function removeMember(m){if(!confirm(`Hapus anggota ${m.name}?`))return;const {error}=await supabase.from('members').delete().eq('id',m.id);if(error)setError(error.message);else{setNotice('Anggota dihapus.');load();}}
  function exportCsv(){
    const rows=[['No','Nama Anggota','Sudah Menerima','Bulan','Status Pembayaran','Metode','Jumlah']];
    members.forEach(m=>{const p=monthPayments.find(x=>x.member_id===m.id);rows.push([m.member_no,m.name,m.has_received?'Ya':'Belum',month,p?.status==='paid'?'Lunas':'Belum tercatat',p?.method||'',p?.amount||50000]);});
    const csv=rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));a.download=`arisan-bestari-${month}.csv`;a.click();URL.revokeObjectURL(a.href);
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Home size={21}/></div><div><b>BESTARI</b><small>ARISAN PERUMAHAN</small></div></div>
      <div className="side-label">MENU UTAMA</div>
      <button className={tab==='dashboard'?'nav active':'nav'} onClick={()=>setTab('dashboard')}><Home size={18}/> Dashboard</button>
      <button className={tab==='members'?'nav active':'nav'} onClick={()=>setTab('members')}><Users size={18}/> Data Anggota</button>
      <button className={tab==='payments'?'nav active':'nav'} onClick={()=>setTab('payments')}><Wallet size={18}/> Pembayaran</button>
      <div className="side-bottom">
        <div className="secure-note"><ShieldCheck size={17}/><span>Data tersimpan di Supabase<br/><b>Akses publik & admin</b></span></div>
        {isAdmin ? <button className="nav" onClick={signOut}><LogOut size={18}/> Keluar Admin</button> : <button className="nav" onClick={()=>setModal({type:'login'})}><LogIn size={18}/> Login Admin</button>}
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">TAHUN 2026</div><h1>{tab==='dashboard'?'Ringkasan Arisan':tab==='members'?'Data Anggota':'Pembayaran Anggota'}</h1><p>Transparansi dan pencatatan Arisan Perumahan Bestari.</p></div><div className="top-actions"><span className="live"><i/> WEBSITE AKTIF</span>{isAdmin ? <button className="secondary" onClick={signOut}><LogOut size={15}/> Keluar</button> : <button className="secondary" onClick={()=>setModal({type:'login'})}><LogIn size={15}/> Admin</button>}<button className="icon-btn" onClick={load} title="Muat ulang"><RefreshCw size={17}/></button></div></header>
      {!configured && <div className="alert warning"><CircleAlert size={18}/> Hubungkan Supabase terlebih dahulu. Ikuti panduan di README.md.</div>}
      {error && <div className="alert error"><CircleAlert size={18}/>{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}
      {notice && <div className="alert success"><CircleCheck size={18}/>{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
      {loading ? <div className="loading">Memuat data arisan…</div> : <>
      {tab==='dashboard' && <><section className="hero"><div><span className="hero-kicker">ARISAN PERUMAHAN BESTARI</span><h2>Kelola arisan,<br/><em>lebih mudah & terbuka.</em></h2><p>Informasi anggota dan pencatatan pembayaran dalam satu tempat.</p></div><div className="hero-art"><img
  src={logoBestari}
  alt="Logo Bestari Arisan Perumahan"
  className="hero-logo"
/><span className="hero-chip">BERSAMA • TERPERCAYA</span></div></section>
        <section className="stats">
          <Stat icon={<Users/>} label="Total Anggota" value={members.length} note="Anggota terdaftar"/>
          <Stat icon={<Wallet/>} label="Iuran Bulanan" value={money(50000)} note="Per anggota"/>
          <Stat icon={<CircleCheck/>} label="Sudah Menerima" value={`${recipients} orang`} note="Ditandai pada data anggota"/>
          <Stat icon={<CalendarDays/>} label="Total Iuran Tercatat" value={money(totalPaid)} note={`Pembayaran ${month}`}/>
        </section>
        <section className="announcement-panel">
          <div className="announcement-head">
            <div className="announcement-heading"><span className="announcement-icon"><Megaphone size={19}/></span><div><h3>Papan Pengumuman Bestari</h3><p>Informasi dan pemberitahuan untuk seluruh anggota.</p></div></div>
            {isAdmin&&<button className="primary" onClick={()=>setModal({type:'announcement'})}><Plus size={16}/> Buat Pengumuman</button>}
          </div>
          {announcements.length ? <div className="announcement-list">{announcements.map(item=><article className="announcement-item" key={item.id}>
            <div className="announcement-item-top"><div><span className="announcement-tag">PENGUMUMAN</span><h4>{item.title}</h4></div>{isAdmin&&<div className="row-actions"><button className="small-edit" title="Edit pengumuman" onClick={()=>setModal({type:'announcement',announcement:item})}><Pencil size={14}/></button><button className="small-delete" title="Hapus pengumuman" onClick={()=>removeAnnouncement(item)}><Trash2 size={14}/></button></div>}</div>
            <p className="announcement-content">{item.content}</p>
            {item.created_at&&<div className="announcement-date">Dipublikasikan {new Date(item.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}</div>}
          </article>)}</div> : <div className="announcement-empty"><Megaphone size={22}/><span>Belum ada pengumuman. Informasi terbaru akan ditampilkan di sini.</span></div>}
        </section>
        <section className="panel"><div className="panel-head"><div><h3>Ringkasan Pembayaran</h3><p>Pilih bulan untuk melihat status pembayaran anggota.</p></div><MonthSelect month={month} setMonth={setMonth}/></div>
          <div className="progress-wrap"><div className="progress-label"><b>{paidIds.size} dari {members.length} anggota</b><span>{members.length?Math.round(paidIds.size/members.length*100):0}% tercatat lunas</span></div><div className="progress"><span style={{width:`${members.length?paidIds.size/members.length*100:0}%`}}/></div><div className="progress-foot"><span>Target iuran {money(totalDue)}</span><b>Terkumpul {money(totalPaid)}</b></div></div>
        </section>
        <section className="panel"><div className="panel-head"><div><h3>Anggota Arisan</h3><p>Daftar anggota yang terdaftar pada tahun 2026.</p></div><button className="text-btn" onClick={()=>setTab('members')}>Lihat semua →</button></div><MemberTable members={members.slice(0,8)} payments={monthPayments} month={month} admin={isAdmin} onEdit={m=>setModal({type:'member',member:m})}/></section>
      </>}
      {tab==='members' && <section className="panel"><div className="panel-head"><div><h3>Daftar Anggota</h3><p>{members.length} anggota terdaftar · iuran bulanan {money(50000)}</p></div><div className="panel-actions"><div className="search"><Search size={16}/><input placeholder="Cari nama anggota…" value={query} onChange={e=>setQuery(e.target.value)}/></div>{isAdmin&&<button className="primary" onClick={()=>setModal({type:'member'})}><Plus size={17}/> Tambah Anggota</button>}</div></div><MemberTable members={filtered} payments={monthPayments} month={month} admin={isAdmin} onEdit={m=>setModal({type:'member',member:m})} onDelete={removeMember}/></section>}
      {tab==='payments' && <section className="panel"><div className="panel-head"><div><h3>Rekap Pembayaran</h3><p>Status pembayaran iuran per anggota.</p></div><div className="panel-actions"><MonthSelect month={month} setMonth={setMonth}/><button className="secondary" onClick={exportCsv}><Download size={16}/> Ekspor CSV</button></div></div><div className="table-scroll"><table><thead><tr><th>NO</th><th>NAMA ANGGOTA</th><th>STATUS</th><th>METODE</th><th>JUMLAH</th><th>TANGGAL</th>{isAdmin&&<th>AKSI</th>}</tr></thead><tbody>{members.map(m=>{const p=monthPayments.find(x=>x.member_id===m.id);return <tr key={m.id}><td>{m.member_no}</td><td><b>{m.name}</b></td><td><span className={`status ${p?.status==='paid'?'paid':'pending'}`}>{p?.status==='paid'?'Lunas':'Belum tercatat'}</span></td><td>{p?.method||'—'}</td><td>{money(p?.amount??50000)}</td><td>{fmtDate(p?.paid_at)}</td>{isAdmin&&<td><button className="small-edit" onClick={()=>setModal({type:'payment',member:m,payment:p})}><Pencil size={14}/> Atur</button></td>}</tr>})}</tbody></table></div>{!members.length&&<Empty/>}</section>}
      </>}
      <footer><span>© 2026 Arisan Perumahan Bestari</span><span>Transparan • Tertib • Terpercaya</span></footer>
    </main>
    {modal?.type==='login'&&<Modal title="Login Admin" close={()=>setModal(null)}><form onSubmit={signIn} className="form"><label>Email admin<input required type="email" value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label><label>Password<input required type="password" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></label><button className="primary full" disabled={busy}>{busy?'Memproses…':'Masuk sebagai Admin'}</button><p className="hint">Akun admin dibuat melalui Supabase Authentication.</p></form></Modal>}
    {modal?.type==='announcement'&&<Modal title={modal.announcement?'Edit Pengumuman':'Buat Pengumuman'} close={()=>setModal(null)}><form className="form" onSubmit={saveAnnouncement}><label>Judul pengumuman<input name="title" required maxLength="120" defaultValue={modal.announcement?.title||''} placeholder="Contoh: Jadwal pembayaran iuran"/></label><label>Isi pengumuman<textarea name="content" required rows="6" maxLength="5000" defaultValue={modal.announcement?.content||''} placeholder="Tuliskan informasi untuk seluruh anggota…"/></label><p className="hint">Pengumuman dapat dibaca semua pengunjung website.</p><button className="primary full" disabled={busy}>{busy?'Menyimpan…':'Terbitkan Pengumuman'}</button></form></Modal>}
    {modal?.type==='member'&&<Modal title={modal.member?'Edit Anggota':'Tambah Anggota'} close={()=>setModal(null)}><form className="form" onSubmit={saveMember}><label>Nomor anggota<input name="member_no" type="number" min="1" required defaultValue={modal.member?.member_no??(members.length+1)}/></label><label>Nama anggota<input name="name" required defaultValue={modal.member?.name||''} placeholder="Nama anggota"/></label><label className="check"><input name="has_received" type="checkbox" defaultChecked={!!modal.member?.has_received}/> Sudah menerima arisan</label><label className="check"><input name="is_active" type="checkbox" defaultChecked={modal.member?.is_active!==false}/> Anggota aktif</label><button className="primary full" disabled={busy}>Simpan Anggota</button></form></Modal>}
    {modal?.type==='payment'&&<Modal title={`Pembayaran — ${modal.member.name}`} close={()=>setModal(null)}><form className="form" onSubmit={savePayment}><input type="hidden" name="member_id" value={modal.member.id}/><label>Bulan<input name="month" type="month" required defaultValue={month}/></label><label>Jumlah (Rp)<input name="amount" type="number" min="0" defaultValue={modal.payment?.amount??50000}/></label><label>Status<select name="status" defaultValue={modal.payment?.status||'pending'}><option value="paid">Lunas</option><option value="pending">Belum membayar</option></select></label><label>Metode pembayaran<select name="method" defaultValue={modal.payment?.method||''}><option value="">Belum dipilih</option><option value="CASH">CASH</option><option value="ATM">ATM</option><option value="TRANSFER">TRANSFER</option></select></label><label>Catatan<input name="notes" defaultValue={modal.payment?.notes||''} placeholder="Catatan (opsional)"/></label><button className="primary full" disabled={busy}>Simpan Pembayaran</button></form></Modal>}
  </div>
}
function Stat({icon,label,value,note}){return <div className="stat"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>}
function MonthSelect({month,setMonth}){return <label className="month-select"><CalendarDays size={16}/><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label>}
function MemberTable({members,payments,month,admin,onEdit,onDelete}){return <div className="table-scroll"><table><thead><tr><th>NO</th><th>NAMA ANGGOTA</th><th>PENERIMA</th><th>PEMBAYARAN {month}</th><th>METODE</th>{admin&&<th>KELOLA</th>}</tr></thead><tbody>{members.map(m=>{const p=payments.find(x=>x.member_id===m.id);return <tr key={m.id}><td>{m.member_no}</td><td><b>{m.name}</b>{m.is_active===false&&<small className="inactive">Tidak aktif</small>}</td><td>{m.has_received?<span className="status received">Sudah menerima</span>:<span className="muted">—</span>}</td><td><span className={`status ${p?.status==='paid'?'paid':'pending'}`}>{p?.status==='paid'?'Lunas':'Belum tercatat'}</span></td><td>{p?.method||'—'}</td>{admin&&<td><div className="row-actions"><button className="small-edit" onClick={()=>onEdit(m)}><Pencil size={14}/></button>{onDelete&&<button className="small-delete" onClick={()=>onDelete(m)}><Trash2 size={14}/></button>}</div></td>}</tr>})}</tbody></table>{!members.length&&<Empty/>}</div>}
function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={close}><X size={18}/></button></div>{children}</div></div>}
function Empty(){return <div className="empty">Belum ada data yang dapat ditampilkan.</div>}
createRoot(document.getElementById('root')).render(<App/>);
