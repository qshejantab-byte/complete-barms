/* ═══════════════════════════════════════════════════
   BARMS PRO — employees.js
   Employees, debts, salary payments
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

let _editEmpId=0;
let _allEmps=[];

function showEmpTab(tab,el){
  ['list','debts','salary'].forEach(tb=>{const e=document.getElementById('empTab-'+tb);if(e)e.style.display=tb===tab?'block':'none';});
  document.querySelectorAll('#page-employees .tab').forEach(tb=>tb.classList.remove('active'));
  if(el)el.classList.add('active');
  if(tab==='list')   loadEmployees();
  if(tab==='debts')  loadDebts();
  if(tab==='salary') {loadSalaryHistory();loadPayEmpSelect();}
}

async function loadEmployees(){
  const res=await apiGet('employees','list');
  _allEmps=res.data||[];
  document.getElementById('empListBody').innerHTML=_allEmps.map(e=>`
    <tr><td style="font-weight:600">${e.fullName}</td><td class="muted">${e.position}</td>
    <td class="muted">${e.phone}</td>
    <td class="mono" style="color:var(--green)">${fmtRWF(e.salary)}</td>
    <td class="muted">${e.hireDate}</td>
    <td><button class="btn btn-ghost btn-sm" onclick="editEmp(${e.id})">${t('edit2')}</button></td></tr>
  `).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:20px">${t('noEmployees')}</td></tr>`;
  const opts=_allEmps.map(e=>`<option value="${e.id}">${e.fullName}</option>`).join('');
  ['debtEmp','payEmp'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=opts;});
}

async function saveEmployee(){
  const name=document.getElementById('empName').value.trim();
  if(!name){toast(t('nameRequired'),'error');return;}
  const data={
    id:_editEmpId||0,fullName:name,
    position:document.getElementById('empPosition').value,
    phone:document.getElementById('empPhone').value,
    salary:+document.getElementById('empSalary').value||0,
  };
  const res=await api('employees','save',data);
  if(!res.ok){toast(res.error,'error');return;}
  toast(_editEmpId?t('employeeUpdated'):t('employeeSaved'));
  clearEmpForm();loadEmployees();
}

function editEmp(id){
  const e=_allEmps.find(x=>x.id===id);if(!e)return;
  _editEmpId=id;
  document.getElementById('empName').value=e.fullName;
  document.getElementById('empPosition').value=e.position;
  document.getElementById('empPhone').value=e.phone;
  document.getElementById('empSalary').value=e.salary;
  document.getElementById('empFormTitle').textContent='✏️ Edit Employee';
}

function clearEmpForm(){
  _editEmpId=0;
  ['empName','empPosition','empPhone'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('empSalary').value=0;
  document.getElementById('empFormTitle').textContent='👤 Add Employee';
}

async function saveDebt(){
  const empId=+document.getElementById('debtEmp').value;
  const amount=+document.getElementById('debtAmount').value||0;
  const note=document.getElementById('debtNote').value||'Advance';
  if(amount<=0){toast(t('enterAmount'),'error');return;}
  const res=await api('employees','debt_save',{empId,amount,note});
  if(!res.ok){toast(res.error,'error');return;}
  toast(t('debtRecorded'));loadDebts();
}

async function loadDebts(){
  const res=await apiGet('employees','debt_list');
  const debts=res.data||[];
  document.getElementById('debtListBody').innerHTML=debts.map(d=>`
    <tr><td style="font-weight:600">${d.empName}</td>
    <td class="mono" style="color:var(--orange)">${fmtRWF(d.amount)}</td>
    <td class="muted">${d.note}</td><td class="muted">${d.date}</td>
    <td><span class="badge ${d.status==='Paid'?'badge-green':'badge-orange'}">${d.status==='Paid'?t('paid'):t('pending')}</span>
    ${d.status!=='Paid'?`<button class="btn btn-ghost btn-sm" onclick="markDebtPaid(${d.id})" style="margin-left:6px">${t('markPaid')}</button>`:''}</td></tr>
  `).join('')||`<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px">${t('noDebts')}</td></tr>`;
}

async function markDebtPaid(id){
  const res=await api('employees','debt_paid',{id});
  if(!res.ok){toast(res.error,'error');return;}
  toast(t('markedPaid'));loadDebts();
}

function onPayEmpChange(){
  const id=+document.getElementById('payEmp').value;
  const emp=_allEmps.find(e=>e.id===id);
  if(emp)document.getElementById('payAmount').value=emp.salary;
}

function loadPayEmpSelect(){
  const opts=_allEmps.map(e=>`<option value="${e.id}">${e.fullName}</option>`).join('');
  document.getElementById('payEmp').innerHTML=opts;
  onPayEmpChange();
}

async function paySalary(){
  const empId=+document.getElementById('payEmp').value;
  const gross=+document.getElementById('payAmount').value||0;
  const note=document.getElementById('payNote').value||'Salary payment';
  if(gross<=0){toast(t('enterAmount'),'error');return;}
  const emp=_allEmps.find(e=>e.id===empId);
  const dRes=await apiGet('employees','debt_list');
  const unpaid=(dRes.data||[]).filter(d=>d.empId===empId&&d.status==='Pending');
  const debtTotal=unpaid.reduce((a,d)=>a+d.amount,0);
  const netPay=Math.max(0,gross-debtTotal);
  if(debtTotal>0){
    document.getElementById('modalContent').innerHTML=`
      <h3>💰 Salary Payment Breakdown</h3>
      <p style="font-size:13px;color:var(--muted);margin:10px 0 20px">Employee: <strong>${emp?.fullName||''}</strong></p>
      <div style="background:var(--bg);border-radius:var(--r-sm);padding:16px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px">
          <span>Gross Salary</span><span style="font-weight:700;font-family:'DM Mono',monospace">${fmtRWF(gross)}</span>
        </div>
        ${unpaid.map(d=>`<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;color:var(--red)">
          <span>− Debt: ${d.note}</span><span style="font-weight:700;font-family:'DM Mono',monospace">− ${fmtRWF(d.amount)}</span>
        </div>`).join('')}
        <div style="display:flex;justify-content:space-between;padding:10px 0;font-size:15px;font-weight:800;color:${netPay>=0?'var(--green)':'var(--red)'}">
          <span>Net Pay</span><span style="font-family:'DM Mono',monospace">${fmtRWF(netPay)}</span>
        </div>
      </div>
      <button class="btn btn-green" style="width:100%;justify-content:center" onclick="confirmPaySalary(${empId},${gross},'${note.replace(/'/g,"\\'")}')">✓ Confirm & Pay ${fmtRWF(netPay)}</button>`;
    document.getElementById('modalOverlay').classList.add('show');
  }else{
    confirmPaySalary(empId,gross,note);
  }
}

async function confirmPaySalary(empId,gross,note){
  closeModal();
  const res=await api('employees','salary_pay',{empId,amount:gross,note});
  if(!res.ok){toast(res.error,'error');return;}
  const emp=_allEmps.find(e=>e.id===empId);
  toast(`✅ ${fmtRWF(res.netPay)} paid to ${emp?.fullName||''}${res.debtTotal>0?' ('+fmtRWF(res.debtTotal)+' debt deducted)':''}`);
  loadSalaryHistory();loadDebts();
}

async function loadSalaryHistory(){
  const res=await apiGet('employees','salary_list');
  const pays=res.data||[];
  document.getElementById('salaryHistoryBody').innerHTML=pays.map(p=>`
    <tr><td style="font-weight:600">${p.empName}</td>
    <td class="mono" style="color:var(--green)">${fmtRWF(p.amount)}</td>
    <td>${p.deductedDebt>0?`<span style="font-size:11px;color:var(--red)">−${fmtRWF(p.deductedDebt)} debt</span>`:`<span style="font-size:11px;color:var(--muted)">No deductions</span>`}</td>
    <td class="muted">${p.note}</td><td class="muted">${p.date}</td></tr>
  `).join('')||`<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px">${t('noSalary')}</td></tr>`;
}
