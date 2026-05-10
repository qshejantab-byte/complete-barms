/* ═══════════════════════════════════════════════════
   BARMS PRO — api.js
   API Layer — all fetch calls to PHP backend
   Depends on: nothing (load after utils.js)
═══════════════════════════════════════════════════ */

async function api(endpoint, action, data=null, method='POST'){
  const url=`api/${endpoint}.php?action=${action}`;
  const opts={headers:{'Content-Type':'application/json'}};
  if(data){
    opts.method=method==='GET'?'GET':'POST';
    if(method!=='GET')opts.body=JSON.stringify(data);
  }else{
    opts.method='GET';
  }
  try{
    const res=await fetch(url,opts);
    return await res.json();
  }catch(e){
    console.error('API error',endpoint,action,e);
    return{ok:false,error:'Network error'};
  }
}

async function apiGet(endpoint, action, params={}){
  const qs=new URLSearchParams({action,...params}).toString();
  try{
    const res=await fetch(`api/${endpoint}.php?${qs}`);
    return await res.json();
  }catch(e){
    return{ok:false,error:'Network error'};
  }
}
