/* ═══════════════════════════════════════════════════
   BARMS PRO — auth.js
   Login, Logout, Session, Role Access
   Depends on: utils.js, api.js
═══════════════════════════════════════════════════ */

// ── SESSION ───────────────────────────────────────
let session={userId:0,username:'',role:'',fullName:''};

// ── ROLE DEFINITIONS ──────────────────────────────
const ROLE_PAGES={
  Owner:    ['dashboard','sales','quicksale','stock','products','expenses',
             'kitchen','reports','charts','employees','custdebts','voidreqs','audit','settings'],
  Manager:  ['dashboard','sales','quicksale','stock','products','expenses',
             'kitchen','reports','charts','employees','custdebts','voidreqs','audit'],
  Bartender:['dashboard','sales','quicksale'],
};
const ROLE_NAV={
  Owner:    ['nav-dashboard','nav-sales','nav-quicksale','nav-stock','nav-products',
             'nav-expenses','nav-kitchen','nav-reports','nav-charts','nav-employees',
             'nav-custdebts','nav-voidreqs','nav-audit','nav-settings'],
  Manager:  ['nav-dashboard','nav-sales','nav-quicksale','nav-stock','nav-products',
             'nav-expenses','nav-kitchen','nav-reports','nav-charts','nav-employees',
             'nav-custdebts','nav-voidreqs','nav-audit'],
  Bartender:['nav-dashboard','nav-sales','nav-quicksale'],
};

// ── MANAGER PERMS CACHE ───────────────────────────
let _mgrPerms=null;
async function getMgrPerms(){
  if(!_mgrPerms){
    const res=await apiGet('misc','mgr_perms_get');
    _mgrPerms=res.ok?res.data:getDefaultPerms();
  }
  return _mgrPerms;
}
function getDefaultPerms(){
  return{canViewReports:true,canEditStock:true,canEditProducts:true,canViewEmployees:true,canViewAudit:false};
}

// ── CAN ACCESS PAGE ───────────────────────────────
async function canAccessPage(pageId){
  const allowed=ROLE_PAGES[session.role]||[];
  if(session.role==='Manager'){
    const perms=await getMgrPerms();
    const extras={
      reports:perms.canViewReports,charts:perms.canViewReports,
      stock:perms.canEditStock,products:perms.canEditProducts,
      employees:perms.canViewEmployees,audit:perms.canViewAudit,
    };
    if(pageId in extras)return extras[pageId];
  }
  return allowed.includes(pageId);
}

// ── APPLY ROLE ACCESS (show/hide nav items) ───────
async function applyRoleAccess(){
  const allNav=['nav-dashboard','nav-sales','nav-quicksale','nav-stock','nav-products',
                'nav-expenses','nav-kitchen','nav-reports','nav-charts','nav-employees',
                'nav-custdebts','nav-voidreqs','nav-audit','nav-settings'];
  const allowed=ROLE_NAV[session.role]||[];
  allNav.forEach(id=>{
    const el=document.getElementById(id);
    if(el)el.style.display=allowed.includes(id)?'':'none';
  });
  if(session.role==='Bartender'){
    document.body.classList.add('bartender-mode');
    document.querySelectorAll('.sb-section').forEach((el,i)=>{if(i>0)el.style.display='none';});
  }else{
    document.body.classList.remove('bartender-mode');
  }
  if(session.role==='Manager'){
    const perms=await getMgrPerms();
    if(!perms.canViewReports){['nav-reports','nav-charts'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none';});}
    if(!perms.canEditStock){const el=document.getElementById('nav-stock');if(el)el.style.display='none';}
    if(!perms.canEditProducts){const el=document.getElementById('nav-products');if(el)el.style.display='none';}
    if(!perms.canViewEmployees){const el=document.getElementById('nav-employees');if(el)el.style.display='none';}
    if(!perms.canViewAudit){const el=document.getElementById('nav-audit');if(el)el.style.display='none';}
  }
}

// ── LOGIN ─────────────────────────────────────────
async function doLogin(){
  const u=document.getElementById('loginUser').value.trim().toLowerCase();
  const p=document.getElementById('loginPass').value;
  const errEl=document.getElementById('loginErr');
  errEl.style.display='none';
  const res=await api('auth','login',{username:u,password:p});
  if(!res.ok){errEl.style.display='block';return;}
  const user=res.user;
  session={userId:user.id,username:user.username,role:user.role,fullName:user.fullName};
  document.getElementById('loginWrap').style.display='none';
  document.getElementById('appShell').style.display='flex';
  document.getElementById('sidebarName').textContent=user.fullName;
  document.getElementById('sidebarRole').textContent=user.role;
  document.getElementById('avatarTxt').textContent=user.fullName.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  applyRoleAccess();
  applyLanguage();
  showPage('dashboard');
  setTimeout(()=>{
    if(res.pendingVoids>0&&session.role!=='Bartender'){
      showPopupNotif(currentLang==='fr'?`📋 Vous avez ${res.pendingVoids} demande${res.pendingVoids>1?'s':''} d'annulation en attente`:`📋 You have ${res.pendingVoids} pending void request${res.pendingVoids>1?'s':''} awaiting your review`,'warning','📋');
    }
    runFraudCheck();
  },1200);
}

// ── LOGOUT ────────────────────────────────────────
async function doLogout(){
  await api('auth','logout',{});
  session={userId:0,username:'',role:'',fullName:''};
  _mgrPerms=null;
  document.body.classList.remove('bartender-mode');
  document.querySelectorAll('.sb-section').forEach(el=>el.style.display='');
  ['nav-dashboard','nav-sales','nav-quicksale','nav-stock','nav-products',
   'nav-expenses','nav-kitchen','nav-reports','nav-charts','nav-employees',
   'nav-custdebts','nav-voidreqs','nav-audit','nav-settings'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.style.display='';
  });
  document.getElementById('appShell').style.display='none';
  document.getElementById('loginWrap').style.display='flex';
}

// ── CHANGE PASSWORD ───────────────────────────────
async function changePassword(){
  const curr=document.getElementById('pwdCurrent').value;
  const newPwd=document.getElementById('pwdNew').value;
  if(!curr||!newPwd){toast('Fill both fields','error');return;}
  const res=await api('auth','change_password',{current:curr,new:newPwd});
  if(!res.ok){toast(res.error||t('wrongPassword'),'error');return;}
  document.getElementById('pwdCurrent').value='';
  document.getElementById('pwdNew').value='';
  toast(t('passwordChanged'));
}

// ── USER ACCESS INFO MODAL ────────────────────────
async function showUserAccessInfo(){
  if(session.role==='Owner'){showPage('settings');return;}
  const perms=await getMgrPerms();
  const accessList=session.role==='Manager'?[
    {label:'View Reports & Charts',ok:perms.canViewReports},
    {label:'Edit Stock',ok:perms.canEditStock},
    {label:'Manage Products',ok:perms.canEditProducts},
    {label:'View Employees',ok:perms.canViewEmployees},
    {label:'View Audit Log',ok:perms.canViewAudit},
  ]:[{label:'Record Sales',ok:true},{label:'Quick Sale',ok:true}];
  document.getElementById('modalContent').innerHTML=`
    <h3>${session.role==='Manager'?'📋':'🍺'} ${session.fullName} — ${session.role}</h3>
    <div style="margin-top:16px">
      ${accessList.map(a=>`<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px">
        <span>${a.ok?'✅':'❌'}</span><span>${a.label}</span>
      </div>`).join('')}
    </div>`;
  document.getElementById('modalOverlay').classList.add('show');
}
