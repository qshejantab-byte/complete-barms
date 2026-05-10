/* ═══════════════════════════════════════════════════
   BARMS PRO — sales.js
   Sales: record sale, history, void, quick sale
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

// ── SALES ─────────────────────────────────────────
let _saleProduct=null;
let _allProducts=[];

async function loadSaleProducts(){
  const res=await apiGet('products','list');
  if(!res.ok)return;
  _allProducts=(res.data||[]).filter(p=>p.active&&p.stock>0);
  const sel=document.getElementById('saleProduct');
  sel.innerHTML=_allProducts.map(p=>`<option value="${p.id}">${p.name} — ${fmtRWF(p.sellPrice)}</option>`).join('');
  onSaleProductChange();
}

function onSaleProductChange(){
  const id=+document.getElementById('saleProduct').value;
  _saleProduct=_allProducts.find(p=>p.id===id)||null;
  if(_saleProduct){
    const pi=document.getElementById('salePriceInfo');
    const si=document.getElementById('saleStockInfo');
    if(pi)pi.textContent=fmtRWF(_saleProduct.sellPrice);
    if(si)si.textContent=`Stock: ${_saleProduct.stock} ${_saleProduct.unit||''}`;
  }
  updateSaleTotal();
}

function updateSaleTotal(){
  if(!_saleProduct)return;
  const qty=+document.getElementById('saleQty').value||1;
  document.getElementById('saleTotalDisplay').textContent=fmtRWF(_saleProduct.sellPrice*qty);
}

async function recordSale(){
  if(!_saleProduct){toast(t('selectProductFirst'),'error');return;}
  const qty=+document.getElementById('saleQty').value;
  if(qty<1||qty>_saleProduct.stock){toast(`Only ${_saleProduct.stock} in stock`,'error');return;}
  const total=_saleProduct.sellPrice*qty;
  const _qty=qty;const _product=_saleProduct;const _total=total;
  confirm2(`Confirm Sale?\n\nProduct: ${_product.name}\nQty: ${_qty}\nTotal: ${fmtRWF(_total)}`,async()=>{
    const res=await api('sales','record',{productId:_product.id,qty:_qty});
    if(!res.ok){toast(res.error||'Error','error');return;}
    toast(`✅ Sale recorded! ${fmtRWF(res.total)} received.`);
    document.getElementById('saleQty').value=1;
    await loadSaleProducts();
    loadSalesHistory(0,null);
    runFraudCheck();
  });
}

function activateSalesDatePicker(tabEl){
  document.querySelectorAll('#page-sales .tab').forEach(tb=>tb.classList.remove('active'));
  if(tabEl)tabEl.classList.add('active');
  const wrap=document.getElementById('salesDateWrap');
  if(wrap)wrap.style.display='flex';
  const pick=document.getElementById('salesDatePick');
  if(pick&&!pick.value)pick.value=today();
  loadSalesHistoryByDate();
}

async function loadSalesHistoryByDate(){
  const date=document.getElementById('salesDatePick').value||today();
  const res=await apiGet('sales','list',{filter:'date',date});
  if(!res.ok)return;
  renderSalesTable(res.data||[]);
}

async function loadSalesHistory(filter,tabEl){
  if(tabEl){document.querySelectorAll('#page-sales .tab').forEach(tb=>tb.classList.remove('active'));tabEl.classList.add('active');}
  const wrap=document.getElementById('salesDateWrap');
  if(wrap)wrap.style.display='none';
  const filterMap={0:'today',1:'week',2:'month'};
  const res=await apiGet('sales','list',{filter:filterMap[filter]||'today'});
  if(!res.ok)return;
  renderSalesTable(res.data||[]);
}

function renderSalesTable(sales){
  document.getElementById('salesHistoryBody').innerHTML=sales.map(s=>`
    <tr class="${s.voided?'void-row':''}">
      <td class="muted">${s.date}</td><td>${s.productName}</td>
      <td class="mono">${s.qty}</td>
      <td class="mono">${fmtRWF(s.unitPrice)}</td>
      <td class="mono" style="font-weight:700;color:${s.voided?'var(--faint)':'var(--green)'}">
        ${fmtRWF(s.total)}</td>
      <td class="muted">${s.soldBy}</td>
      <td>${s.voided
        ?`<span class="badge badge-red">${t('voided')}</span>`
        :session.role==='Owner'
          ?`<button class="btn btn-ghost btn-sm" onclick="voidSale(${s.id})">${t('void2')}</button>`
          :session.role==='Manager'
            ?`<button class="btn btn-ghost btn-sm" style="color:var(--orange)" onclick="requestVoidSale(${s.id},'${s.productName.replace(/'/g,"\\'")}',${s.total})">${t('requestVoid')}</button>`
            :''
      }</td>
    </tr>`).join('')||
    `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:20px">${t('noSales')}</td></tr>`;
}

async function voidSale(id){
  confirm2('Are you sure you want to void this sale? Stock will be restored.',async()=>{
    const res=await api('sales','void',{id});
    if(!res.ok){toast(res.error||'Error','error');return;}
    toast('Sale voided. Stock restored.','warning');
    loadSalesHistory(0,null);
  });
}

// ── QUICK SALE ────────────────────────────────────
let qsCart=[];
let _qsProducts=[];

async function loadQsProducts(){
  const res=await apiGet('products','list');
  if(!res.ok)return;
  _qsProducts=(res.data||[]).filter(p=>p.active&&p.stock>0);
  document.getElementById('qsProduct').innerHTML=
    _qsProducts.map(p=>`<option value="${p.id}">${p.name} — ${fmtRWF(p.sellPrice)}</option>`).join('');
}

function addQsItem(){
  const id=+document.getElementById('qsProduct').value;
  const qty=+document.getElementById('qsQty').value||1;
  const p=_qsProducts.find(x=>x.id===id);
  if(!p)return;
  const existing=qsCart.find(x=>x.id===id);
  if(existing)existing.qty+=qty;
  else qsCart.push({id,name:p.name,unitPrice:p.sellPrice,qty,maxStock:p.stock});
  renderQsCart();
}

function removeQsItem(id){qsCart=qsCart.filter(x=>x.id!==id);renderQsCart();}
function clearQsItems(){qsCart=[];renderQsCart();}
function updateQsQty(id,v){const item=qsCart.find(x=>x.id===id);if(item)item.qty=+v||1;renderQsCart();}

function renderQsCart(){
  const el=document.getElementById('qsItems');
  if(!qsCart.length){
    el.innerHTML='<p style="text-align:center;color:var(--muted);font-size:13px;padding:20px 0">No items added yet</p>';
    document.getElementById('qsSubtotal').textContent='RWF 0';
    document.getElementById('qsTotal').textContent='RWF 0';
    document.getElementById('qsSummary').innerHTML='';
    return;
  }
  el.innerHTML=qsCart.map(item=>`
    <div class="qs-item">
      <div class="qs-name">${item.name}</div>
      <input type="number" class="form-input qs-qty" value="${item.qty}" min="1" max="${item.maxStock}"
        onchange="updateQsQty(${item.id},this.value)" style="width:70px;padding:6px"/>
      <div class="qs-price">${fmtRWF(item.unitPrice*item.qty)}</div>
      <span class="qs-remove" onclick="removeQsItem(${item.id})">✕</span>
    </div>`).join('');
  const sub=qsCart.reduce((a,x)=>a+x.unitPrice*x.qty,0);
  document.getElementById('qsSubtotal').textContent=fmtRWF(sub);
  document.getElementById('qsTotal').textContent=fmtRWF(sub);
  document.getElementById('qsSummary').innerHTML=qsCart.map(x=>`
    <div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid var(--border)">
      <span>${x.name} × ${x.qty}</span><span class="mono">${fmtRWF(x.unitPrice*x.qty)}</span>
    </div>`).join('');
}

async function processQuickSale(){
  if(!qsCart.length){toast('Add items first','error');return;}
  const _cartSnapshot=qsCart.map(x=>({...x}));
  const _total=_cartSnapshot.reduce((a,x)=>a+x.unitPrice*x.qty,0);
  const _msg='Confirm Quick Sale?\n\n'+_cartSnapshot.map(x=>`${x.name} × ${x.qty} = ${fmtRWF(x.unitPrice*x.qty)}`).join('\n')+`\n\nTotal: ${fmtRWF(_total)}`;
  confirm2(_msg,async()=>{
    const res=await api('sales','quick',{items:_cartSnapshot.map(x=>({id:x.id,qty:x.qty}))});
    if(!res.ok){toast(res.error||'Error','error');return;}
    toast(`✅ Quick sale complete! ${fmtRWF(res.total)} received.`);
    qsCart=[];
    renderQsCart();
    await loadQsProducts();
  });
}

// ── VOID REQUEST (Manager) ────────────────────────
async function requestVoidSale(saleId,productName,amount){
  document.getElementById('modalContent').innerHTML=`
    <h3>📤 Request Sale Void</h3>
    <p style="font-size:13px;color:var(--muted);margin:10px 0 16px">Sale: <strong>${productName}</strong> — ${fmtRWF(amount)}</p>
    <div class="form-group">
      <label class="form-label">Reason *</label>
      <textarea class="form-input" id="voidReasonInput" rows="3" placeholder="Explain why this sale should be voided…" style="resize:vertical"></textarea>
    </div>
    <button class="btn btn-primary" onclick="submitVoidRequest('sale',${saleId},'${productName}',${amount})">📤 Submit to Owner</button>`;
  document.getElementById('modalOverlay').classList.add('show');
}
