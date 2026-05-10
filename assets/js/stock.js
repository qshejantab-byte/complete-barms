/* ═══════════════════════════════════════════════════
   BARMS PRO — stock.js
   Stock movements, stock overview table
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

let _stockProducts=[];

async function loadStockProducts(){
  const res=await apiGet('products','list');
  if(!res.ok)return;
  _stockProducts=(res.data||[]).filter(p=>p.active);
  document.getElementById('stockProduct').innerHTML=
    _stockProducts.map(p=>`<option value="${p.id}">${p.name} [${p.stock} ${p.unit}]</option>`).join('');
  onStockProductChange();
}

function onStockProductChange(){
  const id=+document.getElementById('stockProduct').value;
  const p=_stockProducts.find(x=>x.id===id);
  if(p)document.getElementById('stockCurrentInfo').textContent=`${p.stock} ${p.unit}`;
}

async function recordStock(){
  const id=+document.getElementById('stockProduct').value;
  const type=document.getElementById('stockType').value;
  const qty=+document.getElementById('stockQty').value||0;
  const cost=+document.getElementById('stockCost').value||0;
  const note=document.getElementById('stockNote').value||type;
  if(qty<1){toast(t('enterQty'),'error');return;}
  const res=await api('stock','record',{productId:id,type,qty,cost,note});
  if(!res.ok){toast(res.error||'Error','error');return;}
  toast(`✅ Stock ${type} recorded`);
  auditAction('STOCK',`Stock ${type}: ${qty}× product #${id}`);
  await loadStockProducts();
  loadStockData();
}

async function loadStockData(filter=''){
  const [pRes,mRes]=await Promise.all([apiGet('products','list'),apiGet('stock','list')]);
  let prods=(pRes.data||[]).filter(p=>p.active);
  if(filter)prods=prods.filter(p=>p.name.toLowerCase().includes(filter.toLowerCase())||p.category.toLowerCase().includes(filter.toLowerCase()));
  const allMoves=mRes.data||[];
  document.getElementById('stockSummaryBody').innerHTML=prods.map(p=>{
    const prodMoves=allMoves.filter(m=>m.productId===p.id);
    const totalIn=prodMoves.filter(m=>m.type==='IN').reduce((a,m)=>a+m.qty,0);
    const totalOut=prodMoves.filter(m=>m.type==='OUT').reduce((a,m)=>a+m.qty,0);
    const lastMove=prodMoves[0];
    const pct=Math.min(100,Math.round((p.stock/(p.alert*3||30))*100));
    const color=p.stock<=0?'var(--red)':p.stock<=p.alert?'var(--orange)':'var(--green)';
    return`<tr>
      <td style="font-weight:700">${p.name}</td>
      <td class="muted">${p.category}</td>
      <td>
        <span style="font-weight:800;color:${color};font-family:'DM Mono',monospace;font-size:15px">${p.stock}</span>
        <div class="stock-bar" style="margin-top:4px"><div class="stock-fill" style="width:${pct}%;background:${color}"></div></div>
      </td>
      <td><span style="font-weight:700;color:var(--green);font-family:'DM Mono',monospace">▲ ${totalIn}</span></td>
      <td><span style="font-weight:700;color:var(--red);font-family:'DM Mono',monospace">▼ ${totalOut}</span></td>
      <td class="muted">${p.unit}</td>
      <td><span class="badge ${p.stock<=0?'badge-red':p.stock<=p.alert?'badge-orange':'badge-green'}">${p.stock<=0?t('empty'):p.stock<=p.alert?t('low'):t('ok')}</span></td>
      <td>${lastMove?`<span class="badge ${lastMove.type==='IN'?'badge-green':'badge-red'}">${lastMove.type}</span> <span style="font-size:12px;color:var(--muted)">${lastMove.qty} — ${lastMove.note||''}</span>`:`<span style="color:var(--faint);font-size:12px">${t('noStock')}</span>`}</td>
      <td class="muted" style="font-size:12px">${lastMove?lastMove.date:'—'}</td>
    </tr>`;
  }).join('')||`<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:20px">${t('noProducts')}</td></tr>`;
}

function filterStockTable(v){loadStockData(v);}
