/* ═══════════════════════════════════════════════════
   BARMS PRO — settings.js
   Settings, users, manager permissions, backup
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

async function saveSettings(){
  const res=await api('misc','settings_save',{
    barName:document.getElementById('setBarName').value,
    location:document.getElementById('setLocation').value,
    currency:document.getElementById('setCurrency').value,
  });
  if(!res.ok){toast(res.error,'error');return;}
  toast(t('settingsSaved'));
}

async function loadSettings(){
  const res=await apiGet('misc','settings_get');
  const s=res.data||{};
  document.getElementById('setBarName').value=s.barName||'BarMS Pro';
  document.getElementById('setLocation').value=s.location||'Kigali, Rwanda';
  document.getElementById('setCurrency').value=s.currency||'RWF';
  const panel=document.getElementById('mgrPermPanel');
  if(panel)panel.style.display=session.role==='Owner'?'block':'none';
}

// ── USER MANAGEMENT ───────────────────────────────
function showAddUserModal(){
  document.getElementById('um_name').value='';
  document.getElementById('um_user').value='';
  document.getElementById('um_pass').value='';
  document.getElementById('um_role').value='Bartender';
  document.getElementById('um_error').style.display='none';
  document.getElementById('addUserModal').style.display='flex';
  setTimeout(()=>document.getElementById('um_name').focus(),100);
}
function hideAddUserModal(){document.getElementById('addUserModal').style.display='none';}

function submitAddUser(){
  const nameEl=document.getElementById('um_name');
  const userEl=document.getElementById('um_user');
  const passEl=document.getElementById('um_pass');
  const roleEl=document.getElementById('um_role');
  const errEl=document.getElementById('um_error');
  const btn=document.getElementById('um_submitBtn');
  const fullName=nameEl.value.trim();
  const username=userEl.value.trim().toLowerCase();
  const password=passEl.value;
  const role=roleEl.value;
  errEl.style.display='none';
  if(!fullName){errEl.textContent='Please enter full name';errEl.style.display='block';nameEl.focus();return;}
  if(!username){errEl.textContent='Please enter username';errEl.style.display='block';userEl.focus();return;}
  if(username.includes(' ')){errEl.textContent='Username cannot have spaces';errEl.style.display='block';userEl.focus();return;}
  if(!password||password.length<4){errEl.textContent='Password must be at least 4 characters';errEl.style.display='block';passEl.focus();return;}
  btn.disabled=true;btn.textContent='Adding...';
  const xhr=new XMLHttpRequest();
  xhr.open('POST','api/misc.php?action=users_add',true);
  xhr.setRequestHeader('Content-Type','application/json');
  xhr.withCredentials=true;
  xhr.onreadystatechange=function(){
    if(xhr.readyState!==4)return;
    btn.disabled=false;btn.textContent='✓ Add User';
    try{
      const res=JSON.parse(xhr.responseText);
      if(res.ok){hideAddUserModal();toast('User added!');loadUsers();}
      else{errEl.textContent=res.error||'Failed';errEl.style.display='block';}
    }catch(e){errEl.textContent='Error ('+xhr.status+')';errEl.style.display='block';}
  };
  xhr.send(JSON.stringify({fullName,username,password,role}));
}

async function loadUsers(){
  const res=await apiGet('misc','users_list');
  const users=res.data||[];
  document.getElementById('usersList').innerHTML=users.map(u=>`
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
      <div><div style="font-size:13px;font-weight:600">${u.fullName}</div>
      <div style="font-size:11px;color:var(--muted)">${u.username} · ${u.role}</div></div>
      ${session.role==='Owner'&&u.id!==session.userId
        ?`<button class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="removeUser(${u.id})">${t('remove')}</button>`:''
      }
    </div>`).join('');
}

async function removeUser(id){
  confirm2('Remove this user?',async()=>{
    const res=await api('misc','users_remove',{id});
    if(!res.ok){toast(res.error,'error');return;}
    toast(t('userRemoved'),'warning');loadUsers();
  });
}

// ── MANAGER PERMISSIONS ───────────────────────────
function PERM_LABELS(){
  return{
    canViewReports: '📈 View Reports & Charts',
    canEditStock:   '📦 Edit Stock (add/remove)',
    canEditProducts:'📋 Manage Products & Prices',
    canViewEmployees:'👥 View Employees',
    canViewAudit:   '📋 View Audit Log',
  };
}

async function loadMgrPermissions(){
  const panel=document.getElementById('mgrPermPanel');
  if(!panel)return;
  if(session.role!=='Owner'){panel.style.display='none';return;}
  panel.style.display='block';
  const res=await apiGet('misc','mgr_perms_get');
  const perms=res.data||getDefaultPerms();
  document.getElementById('mgrPermList').innerHTML=Object.entries(PERM_LABELS()).map(([key,label])=>`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border)">
      <div>
        <div style="font-size:13px;font-weight:600;color:var(--text)">${label}</div>
        <div style="font-size:11px;color:var(--muted);margin-top:2px">Managers can ${perms[key]?'✅ access':'❌ not access'} this</div>
      </div>
      <label style="position:relative;display:inline-block;width:44px;height:24px;cursor:pointer">
        <input type="checkbox" ${perms[key]?'checked':''} onchange="togglePerm('${key}',this.checked)"
          style="opacity:0;width:0;height:0;position:absolute"/>
        <div style="position:absolute;inset:0;background:${perms[key]?'var(--green)':'var(--border-dk)'};border-radius:24px;transition:.3s">
          <div style="position:absolute;top:3px;left:${perms[key]?'23px':'3px'};width:18px;height:18px;background:#fff;border-radius:50%;transition:.3s;box-shadow:0 1px 3px rgba(0,0,0,.2)"></div>
        </div>
      </label>
    </div>`).join('');
}

async function togglePerm(key,val){
  const res=await apiGet('misc','mgr_perms_get');
  const perms=res.data||getDefaultPerms();
  perms[key]=val;
  await api('misc','mgr_perms_save',perms);
  _mgrPerms=perms;
  toast(t('permUpdated'));
  loadMgrPermissions();
}

// ── BACKUP / RESTORE ──────────────────────────────
async function backupData(){
  const [pRes,sRes,eRes,smRes,empRes,kitRRes,kitERes,setRes]=await Promise.all([
    apiGet('products','list'),apiGet('sales','list',{filter:'month'}),
    apiGet('expenses','list'),apiGet('stock','list'),
    apiGet('employees','list'),apiGet('kitchen','revenue_list'),
    apiGet('kitchen','expense_list'),apiGet('misc','settings_get'),
  ]);
  const backup={version:'BarMS_Pro_v2_DB',exportedAt:new Date().toISOString(),exportedBy:session.fullName,data:{
    products:pRes.data||[],sales:sRes.data||[],expenses:eRes.data||[],
    stockMovements:smRes.data||[],employees:empRes.data||[],
    kitRevenue:kitRRes.data||[],kitExpenses:kitERes.data||[],
    settings:setRes.data||{},
  }};
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`BarMS_Backup_${today()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(t('backupDone'));
  document.getElementById('backupStatus').textContent='Last backup: '+new Date().toLocaleString();
}

function restoreData(input){
  toast('Restore from file is disabled in database mode. Use cPanel → phpMyAdmin to restore data.','error');
  input.value='';
}
