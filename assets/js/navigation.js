/* ═══════════════════════════════════════════════════
   BARMS PRO — navigation.js
   Page routing, sidebar toggle, language switcher,
   topbar search & summary
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

let currentLang=localStorage.getItem('barms_lang')||'en';

// ── PAGE TITLES ───────────────────────────────────
const PAGE_TITLES={
  en:{dashboard:'Dashboard',sales:'Sales',quicksale:'Quick Sale',stock:'Stock Control',
      products:'Products',expenses:'Expenses',kitchen:'Kitchen',reports:'Reports',
      charts:'Charts',employees:'Employees',custdebts:'Customer Debts',
      voidreqs:'Void Requests',audit:'Audit Log',settings:'Settings'},
  fr:{dashboard:'Tableau de Bord',sales:'Ventes',quicksale:'Vente Rapide',
      stock:'Contrôle des Stocks',products:'Produits',expenses:'Dépenses',
      kitchen:'Cuisine',reports:'Rapports',charts:'Graphiques',employees:'Employés',
      custdebts:'Dettes Clients',voidreqs:"Demandes d'Annulation",
      audit:"Journal d'Audit",settings:'Paramètres'}
};

// ── SHOW PAGE ─────────────────────────────────────
async function showPage(id){
  if(!(await canAccessPage(id))){toast('Access denied','error');return;}
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const pg=document.getElementById('page-'+id);
  if(pg)pg.classList.add('active');
  const nav=document.getElementById('nav-'+id);
  if(nav)nav.classList.add('active');
  document.getElementById('pageTitle').textContent=(PAGE_TITLES[currentLang]||PAGE_TITLES.en)[id]||id;
  document.getElementById('pageDate').textContent=new Date().toLocaleDateString(
    currentLang==='fr'?'fr-FR':'en-RW',{weekday:'long',year:'numeric',month:'long',day:'numeric'}
  );
  // Load page data
  if(id==='dashboard') loadDashboard();
  if(id==='sales'){loadSaleProducts();loadSalesHistory(0,null);}
  if(id==='quicksale') loadQsProducts();
  if(id==='stock'){loadStockProducts();loadStockData();}
  if(id==='products') loadProducts();
  if(id==='expenses') loadExpenses();
  if(id==='kitchen'){loadKitchenKpis();showKitTab('revenue',null);}
  if(id==='reports') loadReport();
  if(id==='charts') loadCharts();
  if(id==='employees'){loadEmployees();showEmpTab('list',null);}
  if(id==='custdebts') loadCustDebts();
  if(id==='voidreqs') loadVoidRequests();
  if(id==='audit') loadAuditLog();
  if(id==='settings'){loadSettings();loadUsers();loadMgrPermissions();}
}

// ── SIDEBAR TOGGLE (mobile) ───────────────────────
function toggleSidebar(){
  document.querySelector('.sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('show');
}
function closeSidebar(){
  document.querySelector('.sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('show');
}

// ── LANGUAGE ──────────────────────────────────────
function toggleLanguage(){
  currentLang=currentLang==='en'?'fr':'en';
  localStorage.setItem('barms_lang',currentLang);
  applyLanguage();
}
function toggleLangLogin(){
  currentLang=currentLang==='en'?'fr':'en';
  localStorage.setItem('barms_lang',currentLang);
  applyLanguage();
}

function translateStaticHTML(d,isEN){
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const key=el.getAttribute('data-i18n');
    const txt=d[key];
    if(txt!==undefined)el.textContent=txt;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{
    const key=el.getAttribute('data-i18n-ph');
    const txt=d[key];
    if(txt!==undefined)el.placeholder=txt;
  });
  document.querySelectorAll('.tab[data-i18n]').forEach(el=>{
    const key=el.getAttribute('data-i18n');
    if(d[key])el.textContent=d[key];
  });
  document.querySelectorAll('.btn[data-i18n]').forEach(el=>{
    const key=el.getAttribute('data-i18n');
    if(d[key])el.textContent=d[key];
  });
  // Sidebar nav labels
  const navMap={
    'nav-dashboard':isEN?'Dashboard':'Tableau de Bord',
    'nav-sales':isEN?'Sales':'Ventes',
    'nav-quicksale':isEN?'Quick Sale':'Vente Rapide',
    'nav-stock':isEN?'Stock Control':'Contrôle des Stocks',
    'nav-products':isEN?'Products':'Produits',
    'nav-expenses':isEN?'Expenses':'Dépenses',
    'nav-kitchen':isEN?'Kitchen':'Cuisine',
    'nav-reports':isEN?'Reports':'Rapports',
    'nav-charts':isEN?'Charts':'Graphiques',
    'nav-employees':isEN?'Employees':'Employés',
    'nav-custdebts':isEN?'Customer Debts':'Dettes Clients',
    'nav-voidreqs':isEN?'Void Requests':"Demandes d'Annulation",
    'nav-audit':isEN?'Audit Log':"Journal d'Audit",
    'nav-settings':isEN?'Settings':'Paramètres',
  };
  Object.entries(navMap).forEach(([id,label])=>{
    const el=document.getElementById(id);
    if(el){
      const icon=el.querySelector('.nav-icon');
      const badge=el.querySelector('.nav-badge');
      el.textContent=label;
      if(icon)el.prepend(icon);
      if(badge)el.appendChild(badge);
    }
  });
  document.querySelectorAll('.sb-label').forEach((el,i)=>{
    const names=isEN?['MAIN','MANAGEMENT','REPORTS & PEOPLE']:['PRINCIPAL','GESTION','RAPPORTS & PERSONNEL'];
    if(names[i])el.textContent=names[i];
  });
  const logop=document.querySelector('.sb-logo p');
  if(logop)logop.textContent=isEN?'RWANDA BAR MANAGEMENT':'GESTION DE BAR RWANDA';
  const logout=document.querySelector('.nav-item-logout');
  if(logout)logout.innerHTML=`<span class="nav-icon">🔓</span> ${isEN?'Gusohoka / Logout':'Déconnexion'}`;
}

function applyLanguage(){
  const isEN=(currentLang==='en');
  const d=DICT[currentLang]||DICT.en;
  translateStaticHTML(d,isEN);
  const lb=document.getElementById('langBtn');
  if(lb)lb.textContent=isEN?'🇫🇷 FR':'🇬🇧 EN';
  const llb=document.getElementById('loginLangBtn');
  if(llb)llb.textContent=isEN?'🇫🇷 Français':'🇬🇧 English';
  const ls=document.getElementById('loginSubtitle');
  if(ls)ls.textContent=isEN?'Bar Management System — Rwanda 🇷🇼':'Système de Gestion de Bar — Rwanda 🇷🇼';
  const lu=document.getElementById('loginUser');
  if(lu)lu.placeholder=isEN?"Enter your username":"Entrez votre nom d'utilisateur";
  const lp=document.getElementById('loginPass');
  if(lp)lp.placeholder=isEN?"Enter your password":"Entrez votre mot de passe";
  const lbtn=document.getElementById('loginBtn');
  if(lbtn)lbtn.textContent=isEN?'Sign In →':'Se Connecter →';
  const pd=document.getElementById('pageDate');
  if(pd)pd.textContent=new Date().toLocaleDateString(isEN?'en-RW':'fr-FR',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  // Reload active page data with new language
  const activePage=document.querySelector('.page.active');
  if(activePage){
    const pid=activePage.id.replace('page-','');
    setTimeout(()=>{
      if(pid==='dashboard')  loadDashboard();
      if(pid==='sales')      {loadSaleProducts();loadSalesHistory(0,null);}
      if(pid==='quicksale')  loadQsProducts();
      if(pid==='stock')      {loadStockProducts();loadStockData();}
      if(pid==='products')   loadProducts();
      if(pid==='expenses')   loadExpenses();
      if(pid==='kitchen')    {loadKitchenKpis();showKitTab('revenue',null);}
      if(pid==='reports')    loadReport();
      if(pid==='charts')     loadCharts();
      if(pid==='employees')  loadEmployees();
      if(pid==='custdebts')  loadCustDebts();
      if(pid==='voidreqs')   loadVoidRequests();
      if(pid==='audit')      loadAuditLog();
      if(pid==='settings')   {loadSettings();loadUsers();}
    },50);
  }
}

// ── TOPBAR SEARCH ─────────────────────────────────
function showSearch(){
  document.getElementById('modalContent').innerHTML=`
    <h3>🔍 Search</h3>
    <input type="text" class="form-input" id="searchInput" placeholder="Search products, sales, employees…" style="margin:12px 0" oninput="runSearch(this.value)" autofocus/>
    <div id="searchResults"></div>`;
  document.getElementById('modalOverlay').classList.add('show');
  setTimeout(()=>document.getElementById('searchInput')?.focus(),100);
}

async function runSearch(q){
  if(!q||q.length<2){document.getElementById('searchResults').innerHTML='';return;}
  const [pRes,sRes]=await Promise.all([apiGet('products','list'),apiGet('sales','list',{filter:'month'})]);
  const prods=(pRes.data||[]).filter(p=>p.name.toLowerCase().includes(q.toLowerCase()));
  const sales=(sRes.data||[]).filter(s=>s.productName.toLowerCase().includes(q.toLowerCase())||s.soldBy.toLowerCase().includes(q.toLowerCase()));
  document.getElementById('searchResults').innerHTML=`
    ${prods.length?`<div style="font-size:12px;font-weight:700;color:var(--muted);margin:8px 0 4px">PRODUCTS</div>${prods.slice(0,5).map(p=>`<div style="padding:8px;background:var(--bg);border-radius:8px;margin-bottom:4px;font-size:13px">${p.name} <span style="color:var(--muted)">${p.category}</span> — Stock: <strong>${p.stock}</strong> — ${fmtRWF(p.sellPrice)}</div>`).join('')}`:''}
    ${sales.length?`<div style="font-size:12px;font-weight:700;color:var(--muted);margin:8px 0 4px">RECENT SALES</div>${sales.slice(0,5).map(s=>`<div style="padding:8px;background:var(--bg);border-radius:8px;margin-bottom:4px;font-size:13px">${s.productName} × ${s.qty} — ${fmtRWF(s.total)} <span style="color:var(--muted)">${s.date} by ${s.soldBy}</span></div>`).join('')}`:''}
    ${!prods.length&&!sales.length?'<p style="color:var(--muted);text-align:center;padding:20px">No results found</p>':''}`;
}

// ── END OF DAY SUMMARY ────────────────────────────
async function showSummary(){
  const res=await apiGet('misc','dashboard');
  if(!res.ok)return;
  const d=res.data;
  document.getElementById('modalContent').innerHTML=`
    <h3>📊 Today's Summary</h3>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
      ${[['Revenue',d.todayRevenue,'green'],['Expenses',d.todayExpenses,'red'],['Profit',d.todayProfit,d.todayProfit>=0?'green':'red'],['Transactions',d.todayTx,'blue']].map(([l,v,c])=>`
        <div style="display:flex;justify-content:space-between;padding:10px;background:var(--bg);border-radius:8px">
          <span style="font-weight:600">${l}</span>
          <span style="font-weight:800;color:var(--${c});font-family:'DM Mono',monospace">${typeof v==='number'&&l!=='Transactions'?fmtRWF(v):v}</span>
        </div>`).join('')}
    </div>`;
  document.getElementById('modalOverlay').classList.add('show');
}

// ── NOTIF PANEL ───────────────────────────────────
function translateNotifText(txt){
  if(currentLang!=='fr'||!txt)return txt||'';
  let tx=txt;
  tx=tx.replace(/Low stock:/gi,'Stock bas:');
  tx=tx.replace(/low on stock/gi,'en stock bas');
  tx=tx.replace(/only (\d+) (.+?) left/gi,'seulement $1 $2 restant(s)');
  tx=tx.replace(/pending void requests/gi,"demandes d'annulation en attente");
  tx=tx.replace(/pending void request/gi,"demande d'annulation en attente");
  tx=tx.replace(/awaiting your review/gi,'en attente de validation');
  tx=tx.replace(/You have/gi,'Vous avez');
  return tx;
}

async function updateNotifBadge(){
  const res=await apiGet('misc','notif_list');
  const unread=(res.data||[]).filter(n=>!n.read).length;
  const dot=document.getElementById('notifDot');
  if(dot)dot.style.display=unread>0?'block':'none';
}

async function toggleNotif(){
  const panel=document.getElementById('notifPanel');
  const showing=panel.style.display==='block';
  panel.style.display=showing?'none':'block';
  if(!showing){
    const res=await apiGet('misc','notif_list');
    const notifs=res.data||[];
    document.getElementById('notifList').innerHTML=notifs.map(n=>`
      <div class="notif-item" style="padding:10px 12px;border-bottom:1px solid var(--border);font-size:12px">
        <div style="font-weight:${n.read?400:600};color:var(--text)">${translateNotifText(n.text||'')}</div>
        <div style="font-size:11px;color:var(--muted);margin-top:2px">${n.time}</div>
      </div>`).join('')||(
      `<div style="padding:16px;color:var(--muted);text-align:center">${currentLang==='fr'?'Aucune notification':'No notifications'}</div>`);
    updateNotifBadge();
  }
}

function closeNotifOutside(e){
  if(!e.target.closest('.notif-panel')&&!e.target.closest('.btn-icon'))
    document.getElementById('notifPanel').style.display='none';
}

async function markAllRead(){
  await api('misc','notif_mark_read',{});
  updateNotifBadge();
  document.getElementById('notifPanel').style.display='none';
}

async function addNotification(text,type='info'){
  await api('misc','notif_add',{text,type});
}

async function checkLowStock(){
  const res=await apiGet('products','list');
  const prods=(res.data||[]).filter(p=>p.active&&p.stock<=p.alert&&p.stock>0);
  prods.forEach(p=>{
    addNotification(currentLang==='fr'?`⚠️ Stock bas: ${p.name} — seulement ${p.stock} ${p.unit} restant${p.stock>1?'s':''}`:`⚠️ Low stock: ${p.name} — only ${p.stock} ${p.unit} left`,'warning');
  });
  if(prods.length>0)updateNotifBadge();
}
