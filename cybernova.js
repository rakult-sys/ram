/* ===================== DATA LAYER (localStorage) ===================== */
const K={eq:'labtrack_equipment',rp:'labtrack_reports',admin:'labtrack_admin'};
const CATS={Computers:'monitor',Networking:'network',Microcontrollers:'cpu',Components:'zap',Instruments:'activity',Cables:'cable'};
const ST=['Available','In Use','Under Repair'], RS=['Reported','Under Review','In Repair','Resolved'];
const ICON={'Available':'circle-check','In Use':'user','Under Repair':'wrench','Reported':'flag','Under Review':'search','In Repair':'wrench','Resolved':'circle-check'};
const seed=[
 ['Arduino Uno R3','Microcontrollers','Electronics Lab, Shelf A',25,'Available','Good','ATmega328P board for beginner projects.'],
 ['Raspberry Pi 4 (4GB)','Microcontrollers','Electronics Lab, Shelf A',10,'In Use','Good','Single-board computer for IoT and Linux work.'],
 ['ESP32 Dev Board','Microcontrollers','Electronics Lab, Shelf B',15,'Available','New','Wi-Fi and Bluetooth microcontroller.'],
 ['Cisco 2901 Router','Networking','Network Lab, Rack 1',4,'Available','Good','Integrated services router for routing practice.'],
 ['24-Port Network Switch','Networking','Network Lab, Rack 2',6,'Under Repair','Fair','Managed switch. Port 12 is faulty.'],
 ['CAT6 Cable Box (305 m)','Cables','Network Lab, Store',8,'Available','New','Solid copper UTP cable for wiring labs.'],
 ['Breadboard Kit (830 pt)','Components','Electronics Lab, Shelf C',40,'Available','Good','Solderless breadboard with jumper wires.'],
 ['Resistor & Capacitor Kit','Components','Electronics Lab, Shelf C',20,'Available','Good','Assorted values for circuit building.'],
 ['Digital Oscilloscope 100 MHz','Instruments','Electronics Lab, Bench 2',5,'In Use','Good','2-channel scope for signal analysis.'],
 ['Digital Multimeter','Instruments','Electronics Lab, Bench 1',18,'Available','Fair','Measures voltage, current and resistance.'],
 ['Desktop PC (Core i5)','Computers','Computer Lab 2',30,'In Use','Good','16 GB RAM, dual boot Windows and Ubuntu.'],
 ['HDMI Monitor 22"','Computers','Computer Lab 1',12,'Under Repair','Poor','Flickering display. Waiting for a replacement panel.']
].map((a,i)=>({id:'EQ-'+(101+i),name:a[0],cat:a[1],loc:a[2],qty:a[3],status:a[4],cond:a[5],desc:a[6]}));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
let eq=load(K.eq,null); if(!eq){eq=seed;localStorage.setItem(K.eq,JSON.stringify(eq))}
let rp=load(K.rp,null); if(!rp){rp=[{id:'R-1001',itemId:'EQ-105',name:'Priya S.',type:'Not working',desc:'Port 12 does not detect any cable.',status:'In Repair',date:'2025-01-10',mine:false}];localStorage.setItem(K.rp,JSON.stringify(rp))}
const saveEq=()=>localStorage.setItem(K.eq,JSON.stringify(eq));
const saveRp=()=>localStorage.setItem(K.rp,JSON.stringify(rp));
const isAdmin=()=>localStorage.getItem(K.admin)==='1';

/* ===================== HELPERS ===================== */
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons=()=>lucide.createIcons();
const slug=s=>s.toLowerCase().replace(/\s+/g,'-');
const badge=s=>`<span class="badge s-${slug(s)}"><i data-lucide="${ICON[s]}"></i>${s}</span>`;
const item=id=>eq.find(e=>e.id===id);
const toast=m=>{const t=$('#toast');t.textContent=m;clearTimeout(t._t);t._t=setTimeout(()=>t.textContent='',2800)};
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
document.addEventListener('click',e=>{if(e.target.closest('#out')){localStorage.removeItem(K.admin);location.hash='#/';toast('Logged out')}});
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
 $('#rf').onsubmit=ev=>{
  ev.preventDefault();Object.keys(E).forEach(k=>delete E[k]);
  if(T.step===1){if(!T.itemId)E.itemId='Please choose the damaged equipment.';if(T.name.trim().length<2)E.name='Enter your name (at least 2 characters).'}
  if(T.step===2){if(!T.type)E.type='Please choose an issue type.';if(T.desc.trim().length<10)E.desc='Describe the issue in at least 10 characters.'}
  if(Object.keys(E).length){report();icons();const f=app.querySelector('[aria-invalid]');f&&f.focus();return}
  if(T.step<3){T.step++;report();icons();return}
  rp.push({id:'R-'+(1001+rp.length),itemId:T.itemId,name:T.name.trim(),type:T.type,desc:T.desc.trim(),status:'Reported',date:new Date().toISOString().slice(0,10),mine:true});
  saveRp();Object.assign(T,{step:1,itemId:'',type:'',desc:''});toast('Report submitted');location.hash='#/my-reports';
 };
}

function myReports(){
 const mine=rp.filter(r=>r.mine).reverse();
 app.innerHTML=`<div class="wrap sec"><h1>My reports</h1><br>${mine.length?`<div class="grid">${mine.map(r=>{const e=item(r.itemId)||{name:'Removed item'};return`<article class="card"><h3>${esc(e.name)}</h3><p class="muted">${r.id}<br>Reported ${r.date}</p><p>${esc(r.type)}: ${esc(r.desc)}</p>${badge(r.status)}</article>`}).join('')}</div>`:'<div class="note">You have not reported any issues yet.</div><a class="btn" href="#/report">Report damage</a>'}</div>`;
}

function login(){
 if(isAdmin()){location.hash='#/admin';return}
 app.innerHTML=`<div class="wrap sec narrow"><h1>Admin login</h1><br><div class="note"><b>Demo credentials</b><br>Username: <code>admin</code><br>Password: <code>admin123</code></div>
 <form id="lf" class="card" novalidate>${inp('u','Username','',E.u,'text','autocomplete="username"')}${inp('p','Password','',E.p,'password','autocomplete="current-password"')}<button class="btn" type="submit"><i data-lucide="log-in"></i>Log in</button></form></div>`;
 $('#lf').onsubmit=ev=>{
  ev.preventDefault();const u=$('#u').value.trim(),p=$('#p').value;
  E.u=u?'':'Enter your username.';E.p=p?'':'Enter your password.';
  if(!E.u&&!E.p&&!(u==='admin'&&p==='admin123'))E.p='Wrong username or password. Use the demo credentials above.';
  if(E.u||E.p){const v={u,p};login();$('#u').value=v.u;icons();app.querySelector('[aria-invalid]')?.focus();E.u=E.p='';return}
  localStorage.setItem(K.admin,'1');toast('Welcome, admin');location.hash='#/admin';
 };
}

function dash(){
 const recent=[...rp].reverse().slice(0,4);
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
 $('#tb').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.ed)form(b.dataset.ed);
  if(b.dataset.del){const e=item(b.dataset.del);if(confirm(`Delete "${e.name}"? This cannot be undone.`)){eq=eq.filter(x=>x.id!==e.id);saveEq();draw();toast('Equipment deleted')}}};
 $('#tb').onchange=ev=>{const s=ev.target.dataset.st;if(s){item(s).status=ev.target.value;saveEq();toast('Status updated')}};
 draw();
}
function form(id,err={},v){
 const e=v||(id?{...item(id)}:{name:'',cat:'Computers',loc:'',qty:1,status:'Available',cond:'Good',desc:''});
 const d=$('#dlg');
 d.innerHTML=`<h2 id="dlg-t">${id?'Edit':'Add'} equipment</h2><form id="ef" novalidate>${inp('f-name','Name',e.name,err.name)}${sel('f-cat','Category',Object.keys(CATS),e.cat)}${inp('f-loc','Location',e.loc,err.loc)}${inp('f-qty','Quantity',e.qty,err.qty,'number','min="0"')}${sel('f-st','Availability',ST,e.status)}${sel('f-cond','Condition',['New','Good','Fair','Poor'],e.cond)}${inp('f-desc','Short description',e.desc)}
 <div class="row"><button type="button" class="btn line" id="cx">Cancel</button><button class="btn" type="submit"><i data-lucide="save"></i>Save equipment</button></div></form>`;
 if(!d.open)d.showModal();icons();
 $('#cx').onclick=()=>d.close();
 $('#ef').onsubmit=ev=>{ev.preventDefault();
  const n={name:$('#f-name').value.trim(),cat:$('#f-cat').value,loc:$('#f-loc').value.trim(),qty:$('#f-qty').value,status:$('#f-st').value,cond:$('#f-cond').value,desc:$('#f-desc').value.trim()};
  const x={};if(n.name.length<2)x.name='Enter a name (at least 2 characters).';if(!n.loc)x.loc='Enter where this item is stored.';
  if(n.qty===''||!/^\d+$/.test(n.qty))x.qty='Quantity must be a whole number, 0 or more.';
  if(Object.keys(x).length){form(id,x,n);d.querySelector('[aria-invalid]')?.focus();return}
  n.qty=+n.qty;
  if(id)Object.assign(item(id),n);else{const m=Math.max(100,...eq.map(q=>+q.id.slice(3)));eq.push({id:'EQ-'+(m+1),...n})}
  saveEq();d.close();inventory();icons();toast(id?'Equipment updated':'Equipment added');
 };
}

/* ---- Admin: all damage reports ---- */
function damage(){
 app.innerHTML=`<div class="wrap sec"><h1>Damage reports</h1><br><div class="tbl"><table><thead><tr><th>Report</th><th>Equipment</th><th>Issue</th><th>Reported by</th><th>Maintenance status</th></tr></thead><tbody id="tb">${[...rp].reverse().map(r=>`<tr><td>${r.id}<br><small>${r.date}</small></td><td>${esc((item(r.itemId)||{name:'Removed item'}).name)}</td><td><b>${esc(r.type)}</b><br>${esc(r.desc)}</td><td>${esc(r.name)}</td><td><select data-r="${r.id}" aria-label="Status of report ${r.id}">${RS.map(s=>`<option ${s===r.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></div>`;
 $('#tb').onchange=ev=>{const r=rp.find(x=>x.id===ev.target.dataset.r);if(!r)return;
  r.status=ev.target.value;const e=item(r.itemId);
  if(e&&r.status==='In Repair')e.status='Under Repair';       /* keep inventory in sync */
  if(e&&r.status==='Resolved')e.status='Available';
  saveRp();saveEq();toast('Report marked '+r.status)};
}
route();