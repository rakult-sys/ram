/* ===================== DATA LAYER (Supabase) ===================== */
const CATS={Computers:'monitor',Networking:'network',Microcontrollers:'cpu',Components:'zap',Instruments:'activity',Cables:'cable'};
const ST=['Available','In Use','Under Repair'], RS=['Reported','Under Review','In Repair','Resolved'];
const ICON={'Available':'circle-check','In Use':'user','Under Repair':'wrench','Reported':'flag','Under Review':'search','In Repair':'wrench','Resolved':'circle-check'};
let sb,eq=[],rp=[],currentUser=null,admin=false;
const isAdmin=()=>admin;

/* ===================== HELPERS ===================== */
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons=()=>lucide.createIcons();
const slug=s=>s.toLowerCase().replace(/\s+/g,'-');
const badge=s=>`<span class="badge s-${slug(s)}"><i data-lucide="${ICON[s]}"></i>${s}</span>`;
const item=id=>eq.find(e=>e.id===id);
const toast=m=>{const t=$('#toast');t.textContent=m;clearTimeout(t._t);t._t=setTimeout(()=>t.textContent='',2800)};
const dbMessage=(action,error)=>toast(`${action}: ${error.message||error}`);
const fromEquipment=row=>({id:row.id,name:row.name,cat:row.category,loc:row.location,qty:row.quantity,status:row.status,cond:row.condition,desc:row.description});
const toEquipment=e=>({id:e.id,name:e.name,category:e.cat,location:e.loc,quantity:e.qty,status:e.status,condition:e.cond,description:e.desc});
const fromReport=row=>({id:`R-${row.id.slice(0,8).toUpperCase()}`,dbId:row.id,itemId:row.equipment_id,name:row.reporter_name,type:row.issue_type,desc:row.description,status:row.status,date:row.created_at.slice(0,10),mine:row.owner_id===currentUser.id});
async function establishAnonymousSession(){
 const {data,error}=await sb.auth.signInAnonymously();
 if(error)throw error;
 currentUser=data.user;
}
async function loadData(){
 const [equipmentResult,reportsResult]=await Promise.all([
  sb.from('equipment').select('*').order('id'),
  sb.from('reports').select('*').order('created_at',{ascending:false})
 ]);
 if(equipmentResult.error)throw equipmentResult.error;
 if(reportsResult.error)throw reportsResult.error;
 eq=equipmentResult.data.map(fromEquipment);
 rp=reportsResult.data.map(fromReport);
}
async function refreshAdmin(){
 const {data,error}=await sb.rpc('is_labtrack_admin');
 if(error)throw error;
 admin=data===true;
}
async function saveEquipment(e){
 const {error}=await sb.from('equipment').upsert(toEquipment(e));
 if(error){dbMessage('Could not save equipment',error);return false}
 return true;
}
const er=(id,m)=>`<p class="err" id="${id}-e">${m?`<i data-lucide="circle-alert"></i>${m}`:''}</p>`;
const inp=(id,label,val='',err='',type='text',x='')=>`<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(val)}" ${x} aria-describedby="${id}-e" ${err?'aria-invalid="true"':''}>${er(id,err)}</div>`;
const sel=(id,label,opts,val,err,ph)=>`<div class="field"><label for="${id}">${label}</label><select id="${id}" aria-describedby="${id}-e" ${err?'aria-invalid="true"':''}>${ph?`<option value="">${ph}</option>`:''}${opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${v==val?'selected':''}>${esc(l)}</option>`}).join('')}</select>${er(id,err)}</div>`;
const stats=()=>({total:eq.length,avail:eq.filter(e=>e.status==='Available').length,repair:eq.filter(e=>e.status==='Under Repair').length,open:rp.filter(r=>r.status!=='Resolved').length});
const statCards=(s,l)=>`<div class="stats">${[['Total equipment',s.total,'boxes'],['Available',s.avail,'circle-check'],['Under repair',s.repair,'wrench'],['Open reports',s.open,'flag']].map(([n,v,i])=>`<div class="stat"><i data-lucide="${i}" style="color:var(--purple)"></i><b>${v}</b>${n}</div>`).join('')}</div>`;
const eqCard=e=>`<article class="card"><div class="ic"><i data-lucide="${CATS[e.cat]||'box'}"></i></div><h3>${esc(e.name)}</h3><p class="muted">${esc(e.cat)}<br>${esc(e.loc)}</p><div class="row">${badge(e.status)}<span>Qty: ${e.qty}</span></div><a class="btn sm alt" href="#/item/${e.id}" aria-label="View details of ${esc(e.name)}">View details</a></article>`;

/* ===================== NAVIGATION & ROUTER ===================== */
function drawNav(){
 const cur=location.hash.slice(2).split('/')[0];
 const L=[['','Home','house'],['equipment','Equipment','boxes'],['report','Report damage','triangle-alert'],['my-reports','My reports','clipboard-list']];
 if(isAdmin())L.push(['admin','Dashboard','layout-dashboard'],['inventory','Inventory','database'],['reports','Damage reports','wrench']);
 else L.push(['login','Admin login','lock']);
 $('#nav').innerHTML='<ul>'+L.map(([h,t,i])=>`<li><a href="#/${h}" ${h===cur?'aria-current="page"':''}><i data-lucide="${i}"></i>${t}</a></li>`).join('')+(isAdmin()?'<li><button id="out"><i data-lucide="log-out"></i>Log out</button></li>':'')+'</ul>';
 $('#nav').classList.remove('open');$('#burger').setAttribute('aria-expanded','false');
}
$('#burger').onclick=()=>{const o=$('#nav').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o)};
async function logoutAdmin(){
 const {error}=await sb.auth.signOut();
 if(error){dbMessage('Could not log out',error);return}
 admin=false;
 await establishAnonymousSession();
 await loadData();
 location.hash='#/';
 toast('Logged out');
}
document.addEventListener('click',e=>{if(e.target.closest('#out'))logoutAdmin().catch(error=>dbMessage('Could not restore public session',error))});
const F={q:'',cat:'',st:''}, T={step:1,itemId:'',name:'',type:'',desc:''}, E={};
function route(){
 const[p,a]=location.hash.slice(2).split('/');
 const pages={'':home,equipment:eqPage,item:detail,report:report,'my-reports':myReports,login:login,admin:dash,inventory:inventory,reports:damage};
 if(['admin','inventory','reports'].includes(p)&&!isAdmin()){location.hash='#/login';return}
 (pages[p||'']||home)(a);drawNav();icons();window.scrollTo(0,0);
}
addEventListener('hashchange',route);

/* ===================== PAGES ===================== */
function home(){
 app.innerHTML=`<section class="hero wrap"><h1>Find lab equipment.<br>Report faults fast.</h1>
 <p class="lead">See what is available, in use or under repair across every lab.</p>
 <form class="search" id="hs" role="search"><label for="hq" class="sr" style="position:absolute;left:-9999px">Search equipment</label><input id="hq" type="search" placeholder="Search Arduino, router, oscilloscope…"><button class="btn" type="submit"><i data-lucide="search"></i>Search</button></form>
 <div class="btns"><a class="btn" href="#/equipment"><i data-lucide="boxes"></i>Browse equipment</a><a class="btn alt" href="#/report"><i data-lucide="triangle-alert"></i>Report damage</a><a class="btn line" href="#/login"><i data-lucide="lock"></i>Admin login</a></div></section>
 <section class="strip"><div class="wrap">${statCards(stats())}</div></section>
 <section class="sec wrap"><h2>Browse by category</h2><div class="grid">${Object.entries(CATS).map(([c,i])=>`<a class="card" href="#/equipment" data-cat="${c}"><div class="ic"><i data-lucide="${i}"></i></div><h3>${c}</h3><p class="muted">${eq.filter(e=>e.cat===c).length} items</p></a>`).join('')}</div></section>
 <section class="sec wrap"><h2>How it works</h2><ol class="grid steps3">
 <li><h3>Search</h3><p>Find any item by name or category.</p></li><li><h3>Check status</h3><p>See if it is available, in use or under repair.</p></li><li><h3>Report problems</h3><p>Flag damage and track the fix.</p></li></ol></section>`;
 $('#hs').onsubmit=e=>{e.preventDefault();F.q=$('#hq').value;F.cat='';F.st='';location.hash='#/equipment'};
 app.querySelectorAll('[data-cat]').forEach(a=>a.onclick=()=>{F.cat=a.dataset.cat;F.q='';F.st=''});
}

function eqPage(){
 app.innerHTML=`<div class="wrap sec"><h1>Equipment</h1><br><div class="filters"><div class="field"><label for="q">Search by name or category</label><input id="q" type="search" value="${esc(F.q)}"></div>${sel('c','Category',Object.keys(CATS),F.cat,'','All categories')}</div>
 <div class="chips" role="group" aria-label="Filter by availability">${['',...ST].map(s=>`<button class="chip" data-s="${s}" aria-pressed="${F.st===s}">${s||'All'}</button>`).join('')}</div>
 <p id="cnt" aria-live="polite"></p><br><div class="grid" id="g"></div></div>`;
 const draw=()=>{
  const q=F.q.trim().toLowerCase();
  const list=eq.filter(e=>(!q||(e.name+e.cat).toLowerCase().includes(q))&&(!F.cat||e.cat===F.cat)&&(!F.st||e.status===F.st));
  $('#cnt').textContent=list.length+' item'+(list.length===1?'':'s')+' found';
  $('#g').innerHTML=list.length?list.map(eqCard).join(''):'<div class="note">No equipment matches. Try a different search or filter.</div>';
  app.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.s===F.st));icons();
 };
 $('#q').oninput=e=>{F.q=e.target.value;draw()};
 $('#c').onchange=e=>{F.cat=e.target.value;draw()};
 app.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{F.st=c.dataset.s;draw()});
 draw();
}

function detail(id){
 const e=item(id);
 if(!e){app.innerHTML='<div class="wrap sec"><h1>Item not found</h1><br><a class="btn" href="#/equipment">Back to equipment</a></div>';return}
 app.innerHTML=`<div class="wrap sec narrow"><a href="#/equipment"><i data-lucide="arrow-left"></i>All equipment</a><br><br>
 <div class="card"><div class="ic"><i data-lucide="${CATS[e.cat]||'box'}"></i></div><h1 style="font-size:2rem">${esc(e.name)}</h1><p>${esc(e.desc)}</p>${badge(e.status)}
 <dl><dt>Equipment ID</dt><dd>${e.id}</dd><dt>Category</dt><dd>${esc(e.cat)}</dd><dt>Location</dt><dd>${esc(e.loc)}</dd><dt>Quantity</dt><dd>${e.qty}</dd><dt>Condition</dt><dd>${esc(e.cond)}</dd></dl>
 <a class="btn" href="#/report" id="rep"><i data-lucide="triangle-alert"></i>Report a problem</a></div></div>`;
 $('#rep').onclick=()=>{Object.assign(T,{step:1,itemId:e.id,desc:'',type:''})};
}

/* ---- 3-step damage report form ---- */
const TYPES=['Not powering on','Physical damage','Missing parts','Not working properly','Other'];
function report(){
 if(T.done){T.done=false}
 const s=['Select item','Describe issue','Review & submit'];
 let body='';
 if(T.step===1)body=sel('itemId','Which equipment is damaged?',eq.map(e=>[e.id,e.name+' ('+e.id+')']),T.itemId,E.itemId,'Choose equipment')+inp('name','Your name',T.name,E.name,'text','autocomplete="name"');
 if(T.step===2)body=sel('type','Type of issue',TYPES,T.type,E.type,'Choose issue type')+`<div class="field"><label for="desc">Describe the issue</label><textarea id="desc" aria-describedby="desc-e" ${E.desc?'aria-invalid="true"':''}>${esc(T.desc)}</textarea>${er('desc',E.desc)}</div>`;
 if(T.step===3){const e=item(T.itemId);body=`<h2 style="font-size:1.25rem">Review your report</h2><dl><dt>Equipment</dt><dd>${esc(e.name)} (${e.id})</dd><dt>Reported by</dt><dd>${esc(T.name)}</dd><dt>Issue type</dt><dd>${esc(T.type)}</dd><dt>Details</dt><dd>${esc(T.desc)}</dd></dl>`}
 app.innerHTML=`<div class="wrap sec narrow"><h1>Report damaged equipment</h1><br>
 <ol class="steps" aria-label="Progress">${s.map((t,i)=>`<li class="${i+1===T.step?'cur':''} ${i+1<T.step?'done':''}" ${i+1===T.step?'aria-current="step"':''}><span>${i+1<T.step?'✓':i+1}</span>${t}</li>`).join('')}</ol>
 <form id="rf" novalidate class="card">${body}<div class="row">${T.step>1?'<button type="button" class="btn line" id="back"><i data-lucide="arrow-left"></i>Back</button>':'<span></span>'}<button class="btn" type="submit">${T.step<3?'Next<i data-lucide="arrow-right"></i>':'<i data-lucide="send"></i>Submit report'}</button></div></form></div>`;
 app.querySelectorAll('#rf input,#rf select,#rf textarea').forEach(el=>el.oninput=el.onchange=()=>T[el.id]=el.value);
 if($('#back'))$('#back').onclick=()=>{T.step--;report();icons()};
 $('#rf').onsubmit=async ev=>{
  ev.preventDefault();Object.keys(E).forEach(k=>delete E[k]);
  if(T.step===1){if(!T.itemId)E.itemId='Please choose the damaged equipment.';if(T.name.trim().length<2)E.name='Enter your name (at least 2 characters).'}
  if(T.step===2){if(!T.type)E.type='Please choose an issue type.';if(T.desc.trim().length<10)E.desc='Describe the issue in at least 10 characters.'}
  if(Object.keys(E).length){report();icons();const f=app.querySelector('[aria-invalid]');f&&f.focus();return}
  if(T.step<3){T.step++;report();icons();return}
  let data,error;
  try{
   ({data,error}=await sb.from('reports').insert({
    equipment_id:T.itemId,owner_id:currentUser.id,reporter_name:T.name.trim(),
    issue_type:T.type,description:T.desc.trim()
   }).select().single());
  }catch(requestError){dbMessage('Could not submit report',requestError);return}
  if(error){dbMessage('Could not submit report',error);return}
  rp.unshift(fromReport(data));
  Object.assign(T,{step:1,itemId:'',type:'',desc:''});toast('Report submitted');location.hash='#/my-reports';
 };
}

function myReports(){
 const mine=rp.filter(r=>r.mine);
 app.innerHTML=`<div class="wrap sec"><h1>My reports</h1><br>${mine.length?`<div class="grid">${mine.map(r=>{const e=item(r.itemId)||{name:'Removed item'};return`<article class="card"><h3>${esc(e.name)}</h3><p class="muted">${r.id}<br>Reported ${r.date}</p><p>${esc(r.type)}: ${esc(r.desc)}</p>${badge(r.status)}</article>`}).join('')}</div>`:'<div class="note">You have not reported any issues yet.</div><a class="btn" href="#/report">Report damage</a>'}</div>`;
}

function login(){
 if(isAdmin()){location.hash='#/admin';return}
 app.innerHTML=`<div class="wrap sec narrow"><h1>Admin login</h1><br><div class="note">Sign in with the administrator account configured in Supabase.</div>
 <form id="lf" class="card" novalidate>${inp('u','Email','',E.u,'email','autocomplete="username"')}${inp('p','Password','',E.p,'password','autocomplete="current-password"')}<button class="btn" type="submit"><i data-lucide="log-in"></i>Log in</button></form></div>`;
 $('#lf').onsubmit=async ev=>{
  ev.preventDefault();const u=$('#u').value.trim(),p=$('#p').value;
  E.u=u?'':'Enter your email.';E.p=p?'':'Enter your password.';
  if(E.u||E.p){const v={u,p};login();$('#u').value=v.u;$('#p').value=v.p;icons();app.querySelector('[aria-invalid]')?.focus();E.u=E.p='';return}
  let error;
  try{({error}=await sb.auth.signInWithPassword({email:u,password:p}))}
  catch(requestError){dbMessage('Could not sign in',requestError);return}
  if(error){E.p='Sign-in failed. Check your email and password.';login();$('#u').value=u;icons();E.u=E.p='';return}
  try{
   await refreshAdmin();
   if(!admin){
    const {error:signOutError}=await sb.auth.signOut();
    if(signOutError)throw signOutError;
    await establishAnonymousSession();
    E.p='This account is not authorized as a LabTrack administrator.';
    login();$('#u').value=u;icons();E.u=E.p='';return;
   }
   const {data:userData,error:userError}=await sb.auth.getUser();
   if(userError)throw userError;
   currentUser=userData.user;
   await loadData();
   toast('Welcome, administrator');location.hash='#/admin';
  }catch(error){dbMessage('Could not verify administrator access',error)}
 };
}

function dash(){
 const recent=rp.slice(0,4);
 app.innerHTML=`<div class="wrap sec"><h1>Admin dashboard</h1><br>${statCards(stats())}<br><h2>Latest reports</h2><div class="grid">${recent.map(r=>`<article class="card"><h3>${esc((item(r.itemId)||{name:'Removed item'}).name)}</h3><p>${esc(r.type)}</p>${badge(r.status)}</article>`).join('')}</div><br><div class="btns"><a class="btn" href="#/inventory"><i data-lucide="database"></i>Manage inventory</a><a class="btn alt" href="#/reports"><i data-lucide="wrench"></i>Damage reports</a></div></div>`;
}

/* ---- Inventory table with add / edit / delete ---- */
function inventory(){
 app.innerHTML=`<div class="wrap sec"><div class="row"><h1>Inventory</h1><button class="btn" id="add"><i data-lucide="plus"></i>Add equipment</button></div><div class="field"><label for="iq">Search inventory</label><input id="iq" type="search" placeholder="Name, category or location"></div><div class="tbl"><table><thead><tr><th>ID</th><th>Name</th><th>Category</th><th>Qty</th><th>Status</th><th>Actions</th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
 const draw=()=>{const q=$('#iq').value.toLowerCase();
  $('#tb').innerHTML=eq.filter(e=>(e.name+e.cat+e.loc).toLowerCase().includes(q)).map(e=>`<tr><td>${e.id}</td><td>${esc(e.name)}</td><td>${esc(e.cat)}</td><td>${e.qty}</td>
  <td><select data-st="${e.id}" aria-label="Status of ${esc(e.name)}">${ST.map(s=>`<option ${s===e.status?'selected':''}>${s}</option>`).join('')}</select></td>
  <td><div class="acts"><button class="btn sm alt" data-ed="${e.id}" aria-label="Edit ${esc(e.name)}"><i data-lucide="pencil"></i>Edit</button><button class="btn sm line" data-del="${e.id}" aria-label="Delete ${esc(e.name)}"><i data-lucide="trash-2"></i>Delete</button></div></td></tr>`).join('')||'<tr><td colspan="6">No equipment found.</td></tr>';icons()};
 $('#iq').oninput=draw;$('#add').onclick=()=>form();
 $('#tb').onclick=async ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.ed)form(b.dataset.ed);
  if(b.dataset.del){const e=item(b.dataset.del);if(confirm(`Delete "${e.name}"? This cannot be undone.`)){
   try{
    const {error}=await sb.from('equipment').delete().eq('id',e.id);
    if(error){dbMessage('Could not delete equipment',error);return}
    eq=eq.filter(x=>x.id!==e.id);draw();toast('Equipment deleted')
   }catch(error){dbMessage('Could not delete equipment',error)}
  }}};
 $('#tb').onchange=async ev=>{const s=ev.target.dataset.st;if(s){
  const e=item(s),previous=e.status;e.status=ev.target.value;
  try{if(await saveEquipment(e))toast('Status updated');else{e.status=previous;draw()}}
  catch(error){e.status=previous;draw();dbMessage('Could not update equipment status',error)}
 }};
 draw();
}
function form(id,err={},v){
 const e=v||(id?{...item(id)}:{name:'',cat:'Computers',loc:'',qty:1,status:'Available',cond:'Good',desc:''});
 const d=$('#dlg');
 d.innerHTML=`<h2 id="dlg-t">${id?'Edit':'Add'} equipment</h2><form id="ef" novalidate>${inp('f-name','Name',e.name,err.name)}${sel('f-cat','Category',Object.keys(CATS),e.cat)}${inp('f-loc','Location',e.loc,err.loc)}${inp('f-qty','Quantity',e.qty,err.qty,'number','min="0"')}${sel('f-st','Availability',ST,e.status)}${sel('f-cond','Condition',['New','Good','Fair','Poor'],e.cond)}${inp('f-desc','Short description',e.desc)}
 <div class="row"><button type="button" class="btn line" id="cx">Cancel</button><button class="btn" type="submit"><i data-lucide="save"></i>Save equipment</button></div></form>`;
 if(!d.open)d.showModal();icons();
 $('#cx').onclick=()=>d.close();
 $('#ef').onsubmit=async ev=>{ev.preventDefault();
  const n={name:$('#f-name').value.trim(),cat:$('#f-cat').value,loc:$('#f-loc').value.trim(),qty:$('#f-qty').value,status:$('#f-st').value,cond:$('#f-cond').value,desc:$('#f-desc').value.trim()};
  const x={};if(n.name.length<2)x.name='Enter a name (at least 2 characters).';if(!n.loc)x.loc='Enter where this item is stored.';
  if(n.qty===''||!/^\d+$/.test(n.qty))x.qty='Quantity must be a whole number, 0 or more.';
  if(Object.keys(x).length){form(id,x,n);d.querySelector('[aria-invalid]')?.focus();return}
  n.qty=+n.qty;
  const updated=id?{...item(id),...n}:{id:'EQ-'+(Math.max(100,...eq.map(q=>+q.id.slice(3)))+1),...n};
  try{
   if(!await saveEquipment(updated))return;
   if(id)Object.assign(item(id),n);else eq.push(updated);
   d.close();inventory();icons();toast(id?'Equipment updated':'Equipment added');
  }catch(error){dbMessage('Could not save equipment',error)}
 };
}

/* ---- Admin: all damage reports ---- */
function damage(){
 app.innerHTML=`<div class="wrap sec"><h1>Damage reports</h1><br><div class="tbl"><table><thead><tr><th>Report</th><th>Equipment</th><th>Issue</th><th>Reported by</th><th>Maintenance status</th></tr></thead><tbody id="tb">${rp.map(r=>`<tr><td>${r.id}<br><small>${r.date}</small></td><td>${esc((item(r.itemId)||{name:'Removed item'}).name)}</td><td><b>${esc(r.type)}</b><br>${esc(r.desc)}</td><td>${esc(r.name)}</td><td><select data-r="${r.id}" aria-label="Status of report ${r.id}">${RS.map(s=>`<option ${s===r.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></div>`;
 $('#tb').onchange=async ev=>{const r=rp.find(x=>x.id===ev.target.dataset.r);if(!r)return;
  try{
   const {error}=await sb.rpc('update_labtrack_report_status',{p_report_id:r.dbId,p_status:ev.target.value});
   if(error){dbMessage('Could not update report status',error);return}
   await loadData();damage();icons();toast('Report marked '+ev.target.value)
  }
  catch(error){dbMessage('Could not refresh reports',error)}
 };
}

async function initialize(){
 if(!window.supabase?.createClient)throw new Error('Supabase SDK failed to load. Check your internet connection and reload.');
 if(!window.LABTRACK_SUPABASE_URL||!window.LABTRACK_SUPABASE_KEY)throw new Error('Supabase URL or publishable key is missing from supabase-config.js.');
 sb=window.supabase.createClient(window.LABTRACK_SUPABASE_URL,window.LABTRACK_SUPABASE_KEY);
 const {data,error}=await sb.auth.getSession();
 if(error)throw error;
 if(data.session)currentUser=data.session.user;
 else await establishAnonymousSession();
 await refreshAdmin();
 await loadData();
 route();
}
initialize().catch(error=>{
 console.error('LabTrack initialization failed:',error);
 app.innerHTML=`<div class="wrap sec narrow"><h1>Database connection failed</h1><p>${esc(error.message||error)}</p><p class="note">Check the Supabase project settings, run <code>supabase/schema.sql</code>, and enable anonymous sign-ins in Supabase Auth.</p></div>`;
});