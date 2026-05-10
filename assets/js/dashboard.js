/* ═══════════════════════════════════════════════════
   BARMS PRO — dashboard.js
   Dashboard: KPIs, cash flow, monthly chart,
   low stock table, today's sales, fraud check
   Depends on: utils.js, api.js, auth.js, navigation.js
═══════════════════════════════════════════════════ */

async function loadDashboard(){
  const res=await apiGet('misc','dashboard');
  if(!res.ok)return;
  const d=res.data;

  if(session.role==='Bartender'){
    const g2=document.querySelector('#page-dashboard .grid-2');
    if(g2)g2.style.display='none';
    document.getElementById('kpiRow1').innerHTML=
      kpiCard(t('MY SALES TODAY')||'MY SALES TODAY',fmtRWF(d.todayRevenue),`${d.todayTx} ${t('transactions')||'transactions'}`,'green','💰');
    document.getElementById('kpiRow2').innerHTML='';
    return;
  }

  const g2=document.querySelector('#page-dashboard .grid-2');
  if(g2)g2.style.display='';

  // ── Row 1: Today KPIs ──────────────────────────
  document.getElementById('kpiRow1').innerHTML=
    kpiCard(t('TODAY REVENUE'),fmtRWF(d.todayRevenue),`${d.todayTx} ${t('transactions')}`, 'green','💰')+
    kpiCard(t('ITEMS SOLD'),String(d.todayTx),currentLang==='fr'?"Aujourd'hui":'Today','cyan','🛒')+
    kpiCard(t('EXPENSES'),fmtRWF(d.todayExpenses),currentLang==='fr'?'Coûts opérationnels':'Operating costs','red','💸')+
    kpiCard(t('NET PROFIT'),fmtRWF(d.todayProfit),d.todayProfit>=0?t('In profit'):t('In loss'),d.todayProfit>=0?'green':'red','📈');

  // ── Row 2: Month + Kitchen + Low Stock + Notifs ─
  const unreadNotifs=d.unreadNotifs||0;
  document.getElementById('kpiRow2').innerHTML=
    kpiCard(t('MONTH REVENUE'),fmtRWF(d.monthRevenue),new Date().toLocaleDateString(currentLang==='fr'?'fr-FR':'en-RW',{month:'long'}),'gold','📅')+
    kpiCard(t('KITCHEN INCOME'),fmtRWF(d.kitchenRevenue||0),currentLang==='fr'?"Aujourd'hui":'Today','cyan','🍳')+
    kpiCard(t('LOW STOCK'),String(d.lowStockCount),`${currentLang==='fr'?'de':'of'} ${d.totalProducts||0} ${currentLang==='fr'?'produits':'products'}`,d.lowStockCount>0?'orange':'green','⚠️')+
    kpiCard(t('NOTIFICATIONS'),String(unreadNotifs),t('Unread'),unreadNotifs>0?'red':'muted','🔔');

  // ── Cash Flow ───────────────────────────────────
  const moneyIn=d.todayRevenue+(d.kitchenRevenue||0);
  const moneyOut=d.todayExpenses;
  const netCash=moneyIn-moneyOut;
  const cogsToday=d.todayCogs||0;
  const cfStatus=netCash>=0?(currentLang==='fr'?'Positif':'Positive'):(currentLang==='fr'?'Négatif':'Negative');
  const cfEl=document.getElementById('cashFlowStatus');
  if(cfEl){cfEl.textContent=cfStatus;cfEl.className='badge '+(netCash>=0?'badge-green':'badge-red');}
  const cfGrid=document.getElementById('cashFlowGrid');
  if(cfGrid)cfGrid.innerHTML=
    cashFlowCard('💚',currentLang==='fr'?'ARGENT ENTRANT':'MONEY IN',fmtRWF(moneyIn),currentLang==='fr'?'Ventes + Cuisine':'Sales + Kitchen','green')+
    cashFlowCard('🔴',currentLang==='fr'?'ARGENT SORTANT':'MONEY OUT',fmtRWF(moneyOut),currentLang==='fr'?'Dépenses':'Expenses','red')+
    cashFlowCard('💙',currentLang==='fr'?'FLUX NET':'NET CASH FLOW',fmtRWF(netCash),netCash>=0?(currentLang==='fr'?'Flux positif ✅':'Positive flow ✅'):(currentLang==='fr'?'Flux négatif ⚠️':'Negative flow ⚠️'),netCash>=0?'blue':'red')+
    cashFlowCard('💜',currentLang==='fr'?'COÛTS PROD.':'COGS TODAY',fmtRWF(cogsToday),currentLang==='fr'?'Coût des marchandises':'Cost of goods sold','purple');

  // ── Transaction badge ───────────────────────────
  const txBadge=document.getElementById('todayTxCount');
  if(txBadge)txBadge.textContent=`${d.todayTx} transactions`;

  // ── Low stock table ─────────────────────────────
  const lsBody=document.getElementById('lowStockBody');
  const lsCount=document.getElementById('lowStockCount');
  if(lsBody){
    apiGet('products','list').then(pRes=>{
      const low=(pRes.data||[]).filter(p=>p.active&&p.stock<=p.alert);
      if(lsCount)lsCount.textContent=low.length;
      lsBody.innerHTML=low.map(p=>`<tr>
        <td style="font-weight:600">${p.name}</td>
        <td class="mono" style="color:var(--red);font-weight:700">${p.stock}</td>
        <td class="mono">${p.alert}</td>
        <td><span class="badge ${p.stock<=0?'badge-red':'badge-orange'}">${p.stock<=0?(t('empty')||'EMPTY'):(t('low')||'LOW')}</span></td>
      </tr>`).join('')||'<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:12px">No low stock ✅</td></tr>';
    });
  }

  // ── Popup alerts ────────────────────────────────
  if(d.lowStockCount>0)
    showPopupNotif(currentLang==='fr'?`⚠️ ${d.lowStockCount} produit${d.lowStockCount>1?'s':''} en stock bas`:`⚠️ ${d.lowStockCount} product${d.lowStockCount>1?'s':''} low on stock`,'warning','⚠️');

  // ── Today's sales table ─────────────────────────
  const tbody=document.getElementById('todaySalesBody');
  if(tbody){
    tbody.innerHTML=(d.recentSales||[]).map(s=>`
      <tr>
        <td class="muted">${s.time||''}</td>
        <td>${s.productName||''}</td>
        <td class="mono">${s.qty||0}</td>
        <td class="mono" style="font-weight:700;color:var(--green)">${fmtRWF(s.total||0)}</td>
        <td class="muted">${s.soldBy||''}</td>
      </tr>`).join('')||`<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px">No sales today</td></tr>`;
  }

  buildMonthlyChart(d.monthlySales);
  updateVoidBadge();
  updateNotifBadge();
}

// ── KPI CARD HTML ─────────────────────────────────
function kpiCard(label,value,note,color,icon){
  return`<div class="card kpi-card">
    <div class="kpi-icon kpi-${color}">${icon}</div>
    <div class="kpi-label">${label}</div>
    <div class="kpi-value" style="color:var(--${color==='gold'?'gold':color==='orange'?'orange':color==='muted'?'muted':color})">${value}</div>
    <div class="kpi-note">${note}</div>
  </div>`;
}

// ── CASH FLOW CARD HTML ───────────────────────────
function cashFlowCard(icon,label,value,note,color){
  const colors={green:'var(--green-lt)',red:'var(--red-lt)',blue:'var(--blue-lt)',purple:'var(--purple-lt)'};
  const textColors={green:'var(--green)',red:'var(--red)',blue:'var(--blue)',purple:'var(--purple)'};
  return`<div style="background:${colors[color]||'var(--bg)'};border-radius:var(--r-sm);padding:14px 16px;border:1px solid var(--border)">
    <div style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.08em;margin-bottom:6px">${icon} ${label}</div>
    <div style="font-size:18px;font-weight:800;color:${textColors[color]||'var(--text)'};font-family:'DM Mono',monospace">${value}</div>
    <div style="font-size:11px;color:var(--muted);margin-top:4px">${note}</div>
  </div>`;
}

// ── MONTHLY CHART ─────────────────────────────────
function buildMonthlyChart(monthlySales){
  const wrap=document.getElementById('monthlyChart');
  if(!wrap)return;
  const yr=new Date().getFullYear();
  const LBL_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const LBL_FR=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const LBLS=currentLang==='fr'?LBL_FR:LBL_EN;
  const months=LBLS.map((lb,i)=>{
    const mo=yr+'-'+String(i+1).padStart(2,'0');
    const found=(monthlySales||[]).find(m=>m.mo&&m.mo.startsWith(mo));
    return{lb,rev:found?(+found.rev||0):0};
  });
  const max=Math.max(...months.map(m=>m.rev));
  const safeMax=max>0?max:1;
  const cols=months.map(m=>{
    const pct=m.rev>0?Math.max(Math.round((m.rev/safeMax)*100),6):0;
    const val=m.rev>0?m.rev.toLocaleString():'0';
    return`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:0;min-width:0">
      <div style="font-size:10px;font-weight:700;color:#7C6FA0;height:16px;display:flex;align-items:center;justify-content:center;white-space:nowrap">${val}</div>
      <div style="flex:1;width:70%;display:flex;align-items:flex-end;justify-content:center">
        <div style="width:100%;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#a78bfa,#7c3aed);height:${pct}%;min-height:${pct>0?6:0}px"></div>
      </div>
      <div style="width:100%;border-top:1px solid rgba(139,92,246,0.2);padding-top:4px;text-align:center;font-size:10px;font-weight:600;color:#7C6FA0">${m.lb}</div>
    </div>`;
  }).join('');
  wrap.style.cssText='width:100%;display:block;box-sizing:border-box';
  wrap.innerHTML=`<div style="display:flex;width:100%;height:140px;gap:2px;align-items:stretch;padding:4px 0 0">${cols}</div>`;
}

// ── FRAUD CHECK ───────────────────────────────────
async function runFraudCheck(){
  if(session.role==='Bartender')return;
  const res=await apiGet('misc','dashboard');
  if(!res.ok)return;
  const d=res.data;
  if(d.pendingVoids>0){
    showPopupNotif(currentLang==='fr'?`📋 ${d.pendingVoids} demande${d.pendingVoids>1?'s':''} d'annulation en attente`:`📋 ${d.pendingVoids} void request${d.pendingVoids>1?'s':''} pending review`,'warning','📋');
  }
}
function runPeriodicFraudCheck(){if(session.role!=='Bartender')runFraudCheck();}
