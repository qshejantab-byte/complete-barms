/* ═══════════════════════════════════════════════════
   BARMS PRO — misc.js
   Void requests, customer debts, audit log
   Depends on: utils.js, api.js, auth.js, navigation.js
   LOAD LAST — calls auditAction used by other modules
═══════════════════════════════════════════════════ */

// ── VOID REQUESTS ─────────────────────────────────
async function loadVoidRequests(){
  const res=await apiGet('misc','void_requests_list');
  const reqs=res.data||[];
  document.getElementById('voidSalesBody').innerHTML=reqs.map(r=>`
    <tr>
      <td class="muted" style="font-size:11px">${r.createdAt||r.created_at||'—'}</td>
      <td style="font-weight:600">${r.label}</td>
      <td><span class="badge badge-orange">${r.type}</span></td>
      <td class="mono">${fmtRWF(r.amount)}</td>
      <td class="muted">${r.requestedBy||r.requested_by||'—'}</td>
      <td style="font-size:12px;color:var(--muted)">${r.reason||'—'}</td>
      <td><span class="badge ${r.status==='Approved'?'badge-green':r.status==='Rejected'?'badge-red':'badge-orange'}">${r.status}</span></td>
      <td style="white-space:nowrap">
        ${r.status==='Pending'&&session.role==='Owner'
          ?`<button class="btn btn-green btn-sm" onclick="approveVoidRequest(${r.id})">✓ Approve</button>
             <button class="btn btn-red btn-sm" style="margin-left:4px" onclick="rejectVoidRequest(${r.id})">✕ Reject</button>`
          :r.status==='Pending'?'<span style="font-size:11px;color:var(--muted)">Awaiting owner</span>':''}
      </td>
    </tr>`).join('')||`<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:20px">No void requests yet</td></tr>`;
  document.getElementById('voidExpBody').innerHTML='';
}

function showVoidTab(tab,el){
  ['sales','expenses'].forEach(tb=>{
    const e=document.getElementById('voidTab-'+tb);
    if(e)e.style.display=tb===tab?'block':'none';
  });
  document.querySelectorAll('#page-voidreqs .tab').forEach(tb=>tb.classList.remove('active'));
  if(el)el.classList.add('active');
}

async function approveVoidRequest(reqId){
  confirm2('Approve this void request?',async()=>{
    const res=await api('misc','void_request_approve',{id:reqId});
    if(!res.ok){toast(res.error,'error');return;}
    toast('Request approved and void applied','warning');
    loadVoidRequests();updateVoidBadge();
  });
}

async function rejectVoidRequest(reqId){
  confirm2('Reject this void request?',async()=>{
    const res=await api('misc','void_request_reject',{id:reqId});
    if(!res.ok){toast(res.error,'error');return;}
    toast('Request rejected','warning');
    loadVoidRequests();updateVoidBadge();
  });
}

async function submitVoidRequest(type,refId,label,amount){
  const reason=document.getElementById('voidReasonInput')?.value?.trim()||'';
  if(!reason){toast('Please enter a reason','error');return;}
  const res=await api('misc','void_request_submit',{type,refId,label,amount,reason});
  if(!res.ok){toast(res.error,'error');return;}
  closeModal();
  toast('Request submitted to Owner','warning');
  updateVoidBadge();
}

async function updateVoidBadge(){
  const res=await apiGet('misc','void_requests_list');
  const pending=(res.data||[]).filter(r=>r.status==='Pending').length;
  const badge=document.querySelector('#nav-voidreqs .nav-badge');
  if(badge){badge.textContent=pending;badge.style.display=pending>0?'inline-block':'none';}
}

// ── CUSTOMER DEBTS ────────────────────────────────
async function saveCustDebt(){
  const customerName=document.getElementById('cdName').value.trim();
  const phone=document.getElementById('cdPhone').value.trim();
  const amount=+document.getElementById('cdAmount').value||0;
  const note=document.getElementById('cdDesc').value.trim();
  const date=document.getElementById('cdDate').value||today();
  if(!customerName||amount<=0){toast(t('fillRequired'),'error');return;}
  const res=await api('misc','cust_debt_save',{customerName,phone,amount,note,date});
  if(!res.ok){toast(res.error,'error');return;}
  ['cdName','cdPhone','cdDesc'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('cdAmount').value=0;
  document.getElementById('cdDate').value='';
  toast(t('debtRecorded'));
  loadCustDebts();
}

async function markDebtPaidCust(id){
  const res=await api('misc','cust_debt_paid',{id});
  if(!res.ok){toast(res.error,'error');return;}
  toast(t('markedPaid'));
  loadCustDebts();
}

async function deleteCustDebt(id){
  confirm2('Delete this customer debt record?',async()=>{
    const res=await api('misc','cust_debt_delete',{id});
    if(!res.ok){toast(res.error,'error');return;}
    toast(t('deleted'),'warning');
    loadCustDebts();
  });
}

async function loadCustDebts(){
  const res=await apiGet('misc','cust_debts_list');
  const debts=res.data||[];
  const pending=debts.filter(d=>d.status==='Pending');
  const paid=debts.filter(d=>d.status==='Paid');
  const totalOwed=pending.reduce((a,d)=>a+d.amount,0);
  const totalEl=document.getElementById('cdUnpaidTotal');
  if(totalEl)totalEl.textContent=fmtRWF(totalOwed);
  const paidEl=document.getElementById('cdPaidTotal');
  if(paidEl)paidEl.textContent=`${paid.length} paid`;

  document.getElementById('cdUnpaidBody').innerHTML=pending.map(d=>`
    <tr>
      <td style="font-weight:600">${d.customerName}</td>
      <td class="muted">${d.phone||'—'}</td>
      <td class="mono" style="color:var(--orange)">${fmtRWF(d.amount)}</td>
      <td class="muted">${d.date}</td>
      <td class="muted">${d.note||'—'}</td>
      <td style="white-space:nowrap">
        <button class="btn btn-green btn-sm" onclick="markDebtPaidCust(${d.id})">${t('markPaid')}</button>
        ${session.role==='Owner'?`<button class="btn btn-ghost btn-sm" style="color:var(--red);margin-left:4px" onclick="deleteCustDebt(${d.id})">${t('delete2')}</button>`:''}
      </td>
    </tr>`).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:20px">No unpaid debts ✅</td></tr>`;

  const cdPaidBody=document.getElementById('cdPaidBody');
  if(cdPaidBody)cdPaidBody.innerHTML=paid.map(d=>`
    <tr>
      <td style="font-weight:600">${d.customerName}</td>
      <td class="mono" style="color:var(--green)">${fmtRWF(d.amount)}</td>
      <td class="muted">${d.date}</td>
      <td class="muted">—</td>
    </tr>`).join('')||`<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:20px">No paid debts yet</td></tr>`;
}

// ── AUDIT LOG ─────────────────────────────────────
async function auditAction(type,details){
  await api('misc','audit_add',{type,details});
}

async function loadAuditLog(){
  const typeFilter=document.getElementById('auditFilter')?.value||'';
  const userFilter=document.getElementById('auditUserFilter')?.value||'';
  const dateFilter=document.getElementById('auditDate')?.value||'';
  const params={};
  if(typeFilter)params.type=typeFilter;
  if(userFilter||dateFilter)params.filter=userFilter||dateFilter;
  const res=await apiGet('misc','audit_list',params);
  const log=res.data||[];
  document.getElementById('auditCount').textContent=`${log.length} records`;
  const typeColors={SALE:'badge-green',VOID:'badge-red',STOCK:'badge-cyan',PRICE:'badge-gold',LOGIN:'badge-blue',EXPENSE:'badge-orange',PRODUCT:'badge-purple',SETTINGS:'badge-blue',FRAUD:'badge-red',SALARY:'badge-green',USER:'badge-purple'};
  document.getElementById('auditBody').innerHTML=log.map(l=>`
    <tr>
      <td class="mono" style="font-size:11px;white-space:nowrap">${l.time}</td>
      <td style="font-weight:600">${l.by}</td>
      <td><span class="badge badge-purple" style="font-size:10px">${l.role||'—'}</span></td>
      <td><span class="badge ${typeColors[l.type]||'badge-blue'}" style="font-size:10px">${l.type}</span></td>
      <td style="font-size:12px;color:var(--muted);max-width:300px">${l.details}</td>
      <td></td>
    </tr>`).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px">${t('noAudit')}</td></tr>`;
}

function clearAuditFilter(){
  document.getElementById('auditFilter').value='';
  document.getElementById('auditUserFilter').value='';
  document.getElementById('auditDate').value='';
  loadAuditLog();
}
