/* ═══════════════════════════════════════════════════
   BARMS PRO — products.js
   Products CRUD, price change requests
   Depends on: utils.js, api.js, auth.js
═══════════════════════════════════════════════════ */

let _editProductId=0;

async function loadProducts(filter=''){
  const res=await apiGet('products','list');
  if(!res.ok)return;
  let prods=res.data||[];
  if(filter)prods=prods.filter(p=>p.name.toLowerCase().includes(filter.toLowerCase())||p.category.toLowerCase().includes(filter.toLowerCase()));
  document.getElementById('productsBody').innerHTML=prods.map(p=>`
    <tr>
      <td style="font-weight:600">${p.name}</td><td class="muted">${p.category}</td><td class="muted">${p.unit}</td>
      <td class="mono" style="color:var(--green)">${fmtRWF(p.sellPrice)}</td>
      <td class="mono">${fmtRWF(p.costPrice)}</td>
      <td><span style="font-weight:700;font-family:'DM Mono',monospace;color:${p.stock<=p.alert?'var(--red)':'var(--text)'}">${p.stock}</span></td>
      <td class="mono">${p.alert}</td>
      <td style="white-space:nowrap">
        ${session.role==='Owner'
          ?`<button class="btn btn-ghost btn-sm" onclick="editProduct(${p.id})">${t('edit2')}</button>
             <button class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="deactivateProduct(${p.id})">${p.active?t('remove'):''}</button>`
          :session.role==='Manager'
            ?`<button class="btn btn-ghost btn-sm" style="color:var(--blue)" onclick="requestPriceChange(${p.id},'${p.name.replace(/'/g,"\\'")}',${p.sellPrice})">${t('changePrice')}</button>`
            :''}
      </td>
    </tr>`).join('')||`<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:20px">${t('noProducts')}</td></tr>`;
}

function filterProducts(v){loadProducts(v);}

async function saveProduct(){
  const name=document.getElementById('pName').value.trim();
  if(!name){toast(t('productNameRequired'),'error');return;}
  const data={
    id:_editProductId||0,name,
    category:document.getElementById('pCategory').value||'General',
    unit:document.getElementById('pUnit').value||'Unit',
    sellPrice:+document.getElementById('pSellPrice').value||0,
    costPrice:+document.getElementById('pCostPrice').value||0,
    stock:+document.getElementById('pStock').value||0,
    alert:+document.getElementById('pAlert').value||5,
  };
  const res=await api('products','save',data);
  if(!res.ok){toast(res.error||'Error','error');return;}
  toast(_editProductId?t('productUpdated'):t('productSaved'));
  clearProductForm();
  loadProducts();
}

async function editProduct(id){
  const res=await apiGet('products','list');
  const p=(res.data||[]).find(x=>x.id===id);
  if(!p)return;
  _editProductId=id;
  document.getElementById('pName').value=p.name;
  document.getElementById('pCategory').value=p.category;
  document.getElementById('pUnit').value=p.unit;
  document.getElementById('pSellPrice').value=p.sellPrice;
  document.getElementById('pCostPrice').value=p.costPrice;
  document.getElementById('pStock').value=p.stock;
  document.getElementById('pAlert').value=p.alert;
  document.getElementById('pSaveBtn').textContent='✏️ UPDATE PRODUCT';
  document.getElementById('productFormTitle').textContent='✏️ EDIT PRODUCT';
  window.scrollTo(0,0);
}

function clearProductForm(){
  _editProductId=0;
  ['pName','pCategory','pUnit'].forEach(id=>document.getElementById(id).value=id==='pCategory'?'Beer':id==='pUnit'?'Bottle':'');
  ['pSellPrice','pCostPrice','pStock'].forEach(id=>document.getElementById(id).value=0);
  document.getElementById('pAlert').value=5;
  document.getElementById('pSaveBtn').textContent='💾 SAVE PRODUCT';
  document.getElementById('productFormTitle').textContent='📋 ADD PRODUCT — Click any row to edit';
}

async function deactivateProduct(id){
  confirm2('Remove this product from active listings?',async()=>{
    const res=await api('products','deactivate',{id});
    if(!res.ok){toast(res.error||'Error','error');return;}
    toast('Product removed','warning');
    loadProducts();
  });
}

// ── PRICE CHANGE (Manager) ────────────────────────
function requestPriceChange(productId,productName,currentPrice){
  document.getElementById('modalContent').innerHTML=`
    <h3>💲 Change Product Price</h3>
    <p style="font-size:13px;color:var(--muted);margin:10px 0 16px">Product: <strong>${productName}</strong> — Current: <strong>${fmtRWF(currentPrice)}</strong></p>
    <div class="form-group">
      <label class="form-label">New Price (RWF) *</label>
      <input type="number" class="form-input" id="newPriceInput" value="${currentPrice}" min="0"/>
    </div>
    <div class="form-group">
      <label class="form-label">Reason *</label>
      <textarea class="form-input" id="priceReasonInput" rows="3" placeholder="e.g. Supplier increased cost, promotion…" style="resize:vertical"></textarea>
    </div>
    <button class="btn btn-primary" onclick="confirmPriceChange(${productId},'${productName}',${currentPrice})">💾 Save New Price</button>`;
  document.getElementById('modalOverlay').classList.add('show');
}

async function confirmPriceChange(productId,productName,oldPrice){
  const newPrice=+document.getElementById('newPriceInput').value||0;
  const reason=document.getElementById('priceReasonInput')?.value?.trim();
  if(newPrice<=0){toast('Enter a valid price','error');return;}
  if(!reason){toast('Please enter a reason','error');return;}
  const res=await api('products','update_price',{id:productId,price:newPrice});
  if(!res.ok){toast(res.error,'error');return;}
  auditAction('PRICE',`Changed price of "${productName}" from ${fmtRWF(oldPrice)} to ${fmtRWF(newPrice)}. Reason: ${reason}`);
  addNotification(`💲 Price change: "${productName}" ${fmtRWF(oldPrice)} → ${fmtRWF(newPrice)} by ${session.fullName}. Reason: ${reason}`,'warning');
  closeModal();
  toast(`✅ Price updated to ${fmtRWF(newPrice)}`);
  loadProducts();
}
