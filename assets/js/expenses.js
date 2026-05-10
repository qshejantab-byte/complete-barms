/* ═══════════════════════════════════════════════════
   BARMS PRO — expenses.js
   Expenses: record, list, void
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

async function saveExpense(){
  const desc=document.getElementById('expDesc').value.trim();
  const amount=+document.getElementById('expAmount').value||0;
  if(!desc||amount<=0){toast(t('fillRequired'),'error');return;}
  const data={
    desc,amount,
    category:document.getElementById('expCategory').value,
    date:document.getElementById('expDate').value||today(),
  };
  const res=await api('expenses','save',data);
  if(!res.ok){toast(res.error||'Error','error');return;}
  document.getElementById('expDesc').value='';
  document.getElementById('expAmount').value=0;
  toast(t('expenseRecorded'));
  loadExpenses();
}

async function loadExpenses(){
  const res=await apiGet('expenses','list');
  if(!res.ok)return;
  const expenses=res.data||[];
  const mo=today().slice(0,7);
  const monthTotal=expenses.filter(e=>!e.voided&&e.date.startsWith(mo)).reduce((a,e)=>a+e.amount,0);
  document.getElementById('expMonthTotal').textContent=fmtRWF(monthTotal);
  document.getElementById('expensesBody').innerHTML=expenses.map(e=>`
    <tr class="${e.voided?'void-row':''}">
      <td class="muted">${e.date}</td>
      <td>${e.voided?'<s>'+e.desc+'</s>':e.desc}</td>
      <td><span class="badge badge-orange">${e.category}</span></td>
      <td class="mono" style="font-weight:700;color:${e.voided?'var(--faint)':'var(--red)'}">${fmtRWF(e.amount)}</td>
      <td class="muted">${e.by}</td>
      <td>${e.voided
        ?`<span class="badge badge-red">${t('voided')}</span>`
        :session.role==='Owner'
          ?`<button class="btn btn-ghost btn-sm" onclick="voidExpense(${e.id})">${t('void2')}</button>`
          :session.role==='Manager'
            ?`<button class="btn btn-ghost btn-sm" style="color:var(--orange)" onclick="requestVoidExpense(${e.id},'${e.desc.replace(/'/g,"\\'")}',${e.amount})">${t('requestVoid')}</button>`
            :''
      }</td>
    </tr>`).join('');
}

async function voidExpense(id){
  confirm2('Void this expense?',async()=>{
    const res=await api('expenses','void',{id});
    if(!res.ok){toast(res.error,'error');return;}
    toast('Expense voided','warning');
    loadExpenses();
  });
}

async function requestVoidExpense(expId,desc,amount){
  document.getElementById('modalContent').innerHTML=`
    <h3>📤 Request Expense Void</h3>
    <p style="font-size:13px;color:var(--muted);margin:10px 0 16px">Expense: <strong>${desc}</strong> — ${fmtRWF(amount)}</p>
    <div class="form-group">
      <label class="form-label">Reason *</label>
      <textarea class="form-input" id="voidReasonInput" rows="3" placeholder="Explain why this expense should be voided…" style="resize:vertical"></textarea>
    </div>
    <button class="btn btn-primary" onclick="submitVoidRequest('expense',${expId},'${desc}',${amount})">📤 Submit to Owner</button>`;
  document.getElementById('modalOverlay').classList.add('show');
}
