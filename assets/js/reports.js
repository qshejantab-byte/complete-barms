/* ═══════════════════════════════════════════════════
   BARMS PRO — reports.js
   Reports: daily/weekly/monthly, validation, PDF export
   Depends on: utils.js, api.js, auth.js, navigation.js
═══════════════════════════════════════════════════ */

let _reportType='daily';
let _reportValidated=false;
let _reportValidatedBy='';
let _reportValidatedAt='';

function resetReportValidation(){
  _reportValidated=false;_reportValidatedBy='';_reportValidatedAt='';
  const badge=document.getElementById('reportValidationBadge');
  const btn=document.getElementById('validateReportBtn');
  if(badge){badge.style.display='none';badge.innerHTML='';}
  if(btn)btn.style.display='none';
}

function validateReport(){
  if(session.role!=='Owner'&&session.role!=='Manager'){toast('Only Owner or Manager can validate reports','error');return;}
  const now=new Date();
  _reportValidated=true;
  _reportValidatedBy=session.fullName+' ('+session.role+')';
  _reportValidatedAt=now.toLocaleDateString('en-RW',{day:'2-digit',month:'short',year:'numeric'})+' '+now.toLocaleTimeString('en-RW',{hour:'2-digit',minute:'2-digit'});
  const btn=document.getElementById('validateReportBtn');
  if(btn)btn.style.display='none';
  const badge=document.getElementById('reportValidationBadge');
  if(badge){
    badge.style.display='inline-flex';
    badge.innerHTML=`<span style="display:inline-flex;align-items:center;gap:6px;background:#e0faf2;color:#0ea875;border:1px solid #0ea875;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700">✅ ${_reportValidatedBy} • ${_reportValidatedAt}</span>`;
  }
  toast(currentLang==='fr'?'✅ Rapport validé!':'✅ Report validated!');
}

function switchReportTab(type,el){
  resetReportValidation();
  _reportType=type;
  document.querySelectorAll('#page-reports .tab').forEach(tb=>tb.classList.remove('active'));
  if(el)el.classList.add('active');
  const dw=document.getElementById('reportDateWrap');
  if(dw)dw.style.display='flex';
  const lbl=document.getElementById('reportDateLabel');
  if(lbl){
    if(type==='daily')   lbl.textContent=currentLang==='fr'?'Choisir un jour:':'Pick a day:';
    if(type==='weekly')  lbl.textContent=currentLang==='fr'?'Semaine du:':'Week of:';
    if(type==='monthly') lbl.textContent=currentLang==='fr'?'Choisir le mois:':'Pick month:';
  }
  loadReport();
}

async function loadReport(){
  const params={type:_reportType};
  const pickedDate=document.getElementById('reportDatePick')?.value||today();
  if(_reportType==='daily')   params.date=pickedDate;
  if(_reportType==='weekly')  params.date=pickedDate;
  if(_reportType==='monthly') params.month=pickedDate.slice(0,7);

  const [res,kitRes]=await Promise.all([apiGet('misc','report',params),apiGet('kitchen','revenue_list')]);
  if(!res.ok)return;
  const d=res.data;
  const sales=(d.sales||[]).filter(s=>!s.voided);
  const expenses=(d.expenses||[]).filter(e=>!e.voided);

  let kitRev=kitRes.data||[];
  if(_reportType==='daily')        kitRev=kitRev.filter(r=>r.date===pickedDate);
  else if(_reportType==='monthly') kitRev=kitRev.filter(r=>r.date.startsWith(pickedDate.slice(0,7)));
  const kitRevTotal=kitRev.reduce((a,r)=>a+r.amount,0);

  const byProduct={};
  sales.forEach(s=>{
    if(!byProduct[s.productName])byProduct[s.productName]={qty:0,revenue:0};
    byProduct[s.productName].qty+=s.qty;
    byProduct[s.productName].revenue+=s.total;
  });
  const byCat={};
  expenses.forEach(e=>{if(!byCat[e.category])byCat[e.category]=0;byCat[e.category]+=e.amount;});

  const rc=document.getElementById('reportContent');
  if(!rc)return;

  resetReportValidation();
  const vBtn=document.getElementById('validateReportBtn');
  if(vBtn&&(session.role==='Owner'||session.role==='Manager'))vBtn.style.display='inline-flex';

  rc.innerHTML=`
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px">
      ${(()=>{
        const barCogs=d.totalCogs||0,barNet=(d.totalRev-barCogs)-d.totalExp;
        const kitNet=kitRevTotal-(d.kitExpenses||0),totalNet=barNet+kitNet;
        return[
          [currentLang==='fr'?'REVENU BAR':'BAR REVENUE',fmtRWF(d.totalRev),'var(--blue)'],
          [currentLang==='fr'?'BÉNÉFICE NET BAR':'BAR NET PROFIT',fmtRWF(barNet),barNet>=0?'var(--green)':'var(--red)'],
          [currentLang==='fr'?'BÉNÉFICE NET CUISINE':'KITCHEN NET PROFIT',fmtRWF(kitNet),'var(--cyan)'],
          [currentLang==='fr'?'BÉNÉFICE NET TOTAL':'TOTAL NET PROFIT',fmtRWF(totalNet),totalNet>=0?'var(--green)':'var(--red)'],
        ].map(([lbl,val,col])=>`<div style="background:var(--card);border:1px solid var(--border);border-left:4px solid ${col};border-radius:var(--r-sm);padding:16px"><div style="font-size:10px;font-weight:700;color:var(--muted);letter-spacing:.1em;margin-bottom:6px">${lbl}</div><div style="font-size:20px;font-weight:800;color:${col};font-family:monospace">${val}</div></div>`).join('');
      })()}
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="margin-bottom:12px">📊 ${currentLang==='fr'?'VENTES PAR PRODUIT':'SALES BY PRODUCT'}</div>
      <div class="table-wrap"><table>
        <thead><tr><th>${currentLang==='fr'?'PRODUIT':'PRODUCT'}</th><th>${currentLang==='fr'?'QTÉ':'QTY'}</th><th>${currentLang==='fr'?'REVENU':'REVENUE'}</th></tr></thead>
        <tbody>
          ${Object.entries(byProduct).sort((a,b)=>b[1].revenue-a[1].revenue).map(([name,data])=>`<tr><td>${name}</td><td class="mono" style="text-align:center">${data.qty}</td><td class="mono" style="text-align:right;color:var(--green)">${fmtRWF(data.revenue)}</td></tr>`).join('')||`<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:16px">No data</td></tr>`}
          <tr style="border-top:2px solid var(--border);font-weight:800"><td>Total</td><td class="mono" style="text-align:center">${sales.reduce((a,s)=>a+s.qty,0)}</td><td class="mono" style="text-align:right;color:var(--green)">${fmtRWF(d.totalRev)}</td></tr>
        </tbody>
      </table></div>
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="margin-bottom:12px">💸 ${currentLang==='fr'?'DÉPENSES PAR CATÉGORIE':'EXPENSES BY CATEGORY'}</div>
      <div class="table-wrap"><table>
        <thead><tr><th>${currentLang==='fr'?'CATÉGORIE':'CATEGORY'}</th><th>${currentLang==='fr'?'MONTANT':'AMOUNT'}</th></tr></thead>
        <tbody>
          ${Object.entries(byCat).map(([cat,amt])=>`<tr><td>${cat}</td><td class="mono" style="text-align:right;color:var(--red)">${fmtRWF(amt)}</td></tr>`).join('')||`<tr><td colspan="2" style="text-align:center;color:var(--muted);padding:16px">No data</td></tr>`}
          <tr style="border-top:2px solid var(--border);font-weight:800"><td>Total</td><td class="mono" style="text-align:right;color:var(--red)">${fmtRWF(d.totalExp)}</td></tr>
        </tbody>
      </table></div>
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="margin-bottom:12px">🧾 ${currentLang==='fr'?'JOURNAL COMPLET DES VENTES':'FULL SALES LOG'}</div>
      <div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>${currentLang==='fr'?'PRODUIT':'PRODUCT'}</th><th>QTY</th><th>${currentLang==='fr'?'PRIX UNIT.':'UNIT PRICE'}</th><th>TOTAL</th><th>${currentLang==='fr'?'VENDU PAR':'SOLD BY'}</th></tr></thead>
        <tbody>${sales.map(s=>`<tr><td class="muted">${s.date}</td><td>${s.productName}</td><td class="mono" style="text-align:center">${s.qty}</td><td class="mono" style="text-align:right">${fmtRWF(s.unitPrice)}</td><td class="mono" style="text-align:right;font-weight:700;color:var(--green)">${fmtRWF(s.total)}</td><td class="muted">${s.soldBy}</td></tr>`).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">${t('noSales')}</td></tr>`}</tbody>
      </table></div>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:var(--r-sm);padding:20px">
      ${(()=>{
        const barNet2=(d.totalRev-(d.totalCogs||0))-d.totalExp;
        const kitNet2=kitRevTotal-(d.kitExpenses||0);
        const totalNet2=barNet2+kitNet2;
        return[
          [currentLang==='fr'?'Revenu Bar':'Bar Revenue',fmtRWF(d.totalRev),'var(--text)',false],
          [currentLang==='fr'?'Revenu Cuisine':'Kitchen Revenue',fmtRWF(kitRevTotal),'var(--cyan)',false],
          [currentLang==='fr'?'Dépenses':'Expenses','− '+fmtRWF(d.totalExp),'var(--red)',false],
          [currentLang==='fr'?'Bénéfice Net':'Net Profit',fmtRWF(totalNet2),totalNet2>=0?'var(--green)':'var(--red)',true],
        ].map(([lbl,val,col,bold])=>`<div style="display:flex;justify-content:space-between;padding:10px 0;${bold?'':'border-bottom:1px solid var(--border);'}"><span style="font-size:${bold?15:13}px;font-weight:${bold?800:500}">${lbl}</span><span style="font-size:${bold?16:13}px;font-weight:${bold?800:600};color:${col};font-family:monospace">${val}</span></div>`).join('');
      })()}
    </div>`;
}

async function exportReportPDF(){
  const pickedDate=document.getElementById('reportDatePick')?.value||today();
  const params={type:_reportType};
  if(_reportType==='daily')   params.date=pickedDate;
  if(_reportType==='weekly')  params.date=pickedDate;
  if(_reportType==='monthly') params.month=pickedDate.slice(0,7);

  const [res,setRes,kitRes]=await Promise.all([apiGet('misc','report',params),apiGet('misc','settings_get'),apiGet('kitchen','revenue_list')]);
  const d=res.data||{sales:[],expenses:[],totalRev:0,totalExp:0};
  const settings=setRes.data||{};
  const barName=settings.barName||'BarMS Pro';
  const location=settings.location||'Kigali, Rwanda';
  const sales=(d.sales||[]).filter(s=>!s.voided);
  const expenses=(d.expenses||[]).filter(e=>!e.voided);

  let kitRev=kitRes.data||[];
  if(_reportType==='daily')        kitRev=kitRev.filter(r=>r.date===pickedDate);
  else if(_reportType==='monthly') kitRev=kitRev.filter(r=>r.date.startsWith(pickedDate.slice(0,7)));
  const kitRevTotal=kitRev.reduce((a,r)=>a+r.amount,0);
  const netProfit=d.totalRev+kitRevTotal-d.totalExp;

  const byProduct={};
  sales.forEach(s=>{if(!byProduct[s.productName])byProduct[s.productName]={qty:0,revenue:0};byProduct[s.productName].qty+=s.qty;byProduct[s.productName].revenue+=s.total;});
  const byCat={};
  expenses.forEach(e=>{if(!byCat[e.category])byCat[e.category]=0;byCat[e.category]+=e.amount;});

  const reportLabel=_reportType==='daily'?`Daily Report — ${pickedDate}`:_reportType==='weekly'?`Weekly Report — ${pickedDate}`:`Monthly Report — ${pickedDate.slice(0,7)}`;
  const now=new Date();
  const generatedStr=now.toLocaleDateString('en-RW',{weekday:'long',year:'numeric',month:'long',day:'numeric'})+' at '+now.toLocaleTimeString('en-RW',{hour:'2-digit',minute:'2-digit'});

  const pdfBody=`
    <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;font-size:13px;color:#1a1a2e;background:#fff}table{width:100%;border-collapse:collapse}th{background:#e8f0fe;color:#1a3a6e;font-size:11px;font-weight:700;text-transform:uppercase;padding:9px 12px;text-align:left}td{padding:9px 12px;border-bottom:1px solid #e8ecf4;font-size:12px}.total-row td{font-weight:800;background:#f0f4ff}.right{text-align:right}.section{margin-bottom:24px}.section-title{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#1a3a6e;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid #1a3a6e}.kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:24px}.kpi{background:#f0f4ff;border:1px solid #d0daf0;border-radius:6px;padding:14px}.kpi-label{font-size:10px;font-weight:700;color:#7a8ab0;text-transform:uppercase;margin-bottom:6px}.kpi-value{font-size:18px;font-weight:800}.summary-box{background:#f7f9ff;border:1px solid #d0daf0;border-radius:6px;padding:16px;margin-top:24px}.summary-row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e8ecf4;font-size:13px}.summary-row.total{border-bottom:none;border-top:2px solid #1a3a6e;margin-top:4px;font-size:15px;font-weight:800}</style>
    <div style="background:linear-gradient(135deg,#1a3a6e,#2563eb);padding:24px 28px;border-radius:8px 8px 0 0;display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px">
      <div><div style="font-size:22px;font-weight:800;color:#fff">🍺 ${barName}</div><div style="font-size:12px;color:rgba(255,255,255,.75);margin-top:4px">${location}</div></div>
      <div style="text-align:right"><div style="font-size:15px;font-weight:700;color:#fff">${reportLabel}</div><div style="font-size:11px;color:rgba(255,255,255,.7);margin-top:4px">Generated: ${generatedStr}</div><div style="font-size:11px;color:rgba(255,255,255,.7);margin-top:2px">By: ${session.fullName} (${session.role})</div></div>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">BAR REVENUE</div><div class="kpi-value" style="color:#2563eb">${fmtRWF(d.totalRev)}</div></div>
      <div class="kpi"><div class="kpi-label">BAR NET PROFIT</div><div class="kpi-value" style="color:${(d.totalRev-(d.totalCogs||0)-d.totalExp)>=0?'#0ea875':'#f05c7a'}">${fmtRWF(d.totalRev-(d.totalCogs||0)-d.totalExp)}</div></div>
      <div class="kpi"><div class="kpi-label">KITCHEN NET PROFIT</div><div class="kpi-value" style="color:#0bbcd4">${fmtRWF(kitRevTotal-(d.kitExpenses||0))}</div></div>
      <div class="kpi"><div class="kpi-label">TOTAL NET PROFIT</div><div class="kpi-value" style="color:${netProfit>=0?'#0ea875':'#f05c7a'}">${fmtRWF(netProfit)}</div></div>
    </div>
    <div class="section"><div class="section-title">Sales by Product</div><table><thead><tr><th>Product</th><th class="right">Qty</th><th class="right">Revenue</th></tr></thead><tbody>${Object.entries(byProduct).sort((a,b)=>b[1].revenue-a[1].revenue).map(([name,data])=>`<tr><td>${name}</td><td class="right">${data.qty}</td><td class="right" style="color:#0ea875;font-weight:600">${fmtRWF(data.revenue)}</td></tr>`).join('')||'<tr><td colspan="3">No data</td></tr>'}<tr class="total-row"><td>Total</td><td class="right">${sales.reduce((a,s)=>a+s.qty,0)}</td><td class="right" style="color:#0ea875">${fmtRWF(d.totalRev)}</td></tr></tbody></table></div>
    <div class="section"><div class="section-title">Expenses by Category</div><table><thead><tr><th>Category</th><th class="right">Amount</th></tr></thead><tbody>${Object.entries(byCat).map(([cat,amt])=>`<tr><td>${cat}</td><td class="right" style="color:#f05c7a;font-weight:600">${fmtRWF(amt)}</td></tr>`).join('')||'<tr><td colspan="2">No data</td></tr>'}<tr class="total-row"><td>Total</td><td class="right" style="color:#f05c7a">${fmtRWF(d.totalExp)}</td></tr></tbody></table></div>
    <div class="section"><div class="section-title">Full Sales Log</div><table><thead><tr><th>Date</th><th>Product</th><th>Qty</th><th class="right">Unit Price</th><th class="right">Total</th><th>Sold By</th></tr></thead><tbody>${sales.map(s=>`<tr><td style="color:#7a8ab0">${s.date}</td><td>${s.productName}</td><td>${s.qty}</td><td class="right">${fmtRWF(s.unitPrice)}</td><td class="right" style="color:#0ea875;font-weight:600">${fmtRWF(s.total)}</td><td style="color:#7a8ab0">${s.soldBy}</td></tr>`).join('')||'<tr><td colspan="6">No sales</td></tr>'}</tbody></table></div>
    <div class="summary-box">
      <div class="summary-row"><span>Bar Revenue</span><span style="font-weight:600">${fmtRWF(d.totalRev)}</span></div>
      <div class="summary-row"><span>Kitchen Revenue</span><span style="color:#0bbcd4;font-weight:600">${fmtRWF(kitRevTotal)}</span></div>
      <div class="summary-row"><span>Expenses</span><span style="color:#f05c7a;font-weight:600">− ${fmtRWF(d.totalExp)}</span></div>
      <div class="summary-row total"><span>Net Profit</span><span style="color:${netProfit>=0?'#0ea875':'#f05c7a'}">${fmtRWF(netProfit)}</span></div>
    </div>
    ${_reportValidated
      ?'<div style="margin-top:20px;padding:14px 18px;background:#e0faf2;border:2px solid #0ea875;border-radius:10px"><div style="font-weight:800;color:#0ea875">✅ VALIDATED REPORT</div><div style="font-size:12px;color:#2d6a50;margin-top:2px">Validated by: '+_reportValidatedBy+' • '+_reportValidatedAt+'</div></div>'
      :'<div style="margin-top:20px;padding:14px 18px;background:#fff0f3;border:2px dashed #f05c7a;border-radius:10px"><div style="font-weight:800;color:#f05c7a">⚠️ NOT VALIDATED</div><div style="font-size:12px;color:#a04060;margin-top:2px">This report has not been validated by management</div></div>'
    }
    <div style="margin-top:20px;padding-top:12px;border-top:1px solid #e8ecf4;display:flex;justify-content:space-between;font-size:11px;color:#aaa"><span>${barName} — Bar Management System</span><span>Printed ${now.toLocaleDateString('en-RW')}</span></div>`;

  printPDF(reportLabel,barName,pdfBody);
}
