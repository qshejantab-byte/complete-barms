/* ═══════════════════════════════════════════════════
   BARMS PRO — charts.js
   Bar chart, Pie chart, Line chart
   Depends on: utils.js, api.js, navigation.js
═══════════════════════════════════════════════════ */

async function loadCharts(){
  const [dashRes,sRes,expRes]=await Promise.all([
    apiGet('misc','dashboard'),
    apiGet('sales','list',{filter:'month'}),
    apiGet('expenses','list')
  ]);
  const rawMonths=dashRes.ok?(dashRes.data.monthlySales||[]):[];
  const sales=(sRes.data||[]).filter(s=>!s.voided);
  const expenses=(expRes.data||[]).filter(e=>!e.voided);

  const now=new Date(),yr=now.getFullYear();
  const LBL_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const LBL_FR=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const MLBLS=currentLang==='fr'?LBL_FR:LBL_EN;
  const months=MLBLS.map((lb,i)=>{
    const mo=yr+'-'+String(i+1).padStart(2,'0');
    const found=rawMonths.find(m=>m.mo&&m.mo.startsWith(mo));
    return{mo,label:lb,rev:found?(+found.rev||0):0};
  });

  const expByMonthFull={};
  expenses.forEach(e=>{
    const mo2=e.date?.slice(0,7)||'';
    expByMonthFull[mo2]=(expByMonthFull[mo2]||0)+e.amount;
  });

  drawBarChart(rawMonths);

  // Pie: revenue by category
  const pRes=await apiGet('products','list');
  const prodMap={};
  (pRes.data||[]).forEach(p=>{prodMap[p.id]=p.category;});
  const byCat2={};
  sales.forEach(s=>{
    const cat=prodMap[s.productId]||s.category||'General';
    byCat2[cat]=(byCat2[cat]||0)+s.total;
  });
  drawPieChart(byCat2);

  // Line chart
  const lineData=months.map(m=>({
    mo:m.mo,label:m.label,rev:+m.rev||0,
    profit:(+m.rev||0)-(expByMonthFull[m.mo]||0)
  }));
  setTimeout(()=>drawLineChart(lineData),150);
}

// ── BAR CHART ─────────────────────────────────────
function drawBarChart(rawMonths){
  const wrap=document.getElementById('barCanvas');
  if(!wrap)return;
  const yr=new Date().getFullYear();
  const LBL_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const LBL_FR=['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const LBLS=currentLang==='fr'?LBL_FR:LBL_EN;
  const months=LBLS.map((lb,i)=>{
    const mo=yr+'-'+String(i+1).padStart(2,'0');
    const found=(rawMonths||[]).find(m=>m.mo&&m.mo.startsWith(mo));
    return{lb,rev:found?(+found.rev||0):0};
  });
  const max=Math.max(...months.map(m=>m.rev));
  const safeMax=max>0?max:1;
  const cols=months.map(m=>{
    const pct=m.rev>0?Math.max(Math.round((m.rev/safeMax)*100),6):0;
    const val=m.rev>0?'RWF '+m.rev.toLocaleString():'RWF 0';
    return`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:0;min-width:0">
      <div style="font-size:8px;color:#7C6FA0;height:20px;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;text-align:center">${val}</div>
      <div style="flex:1;width:65%;display:flex;align-items:flex-end;justify-content:center">
        <div style="width:100%;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#d4a017,#9a6e0a);height:${pct}%;min-height:${pct>0?6:0}px"></div>
      </div>
      <div style="width:100%;border-top:2px solid #c8931a;padding-top:6px;text-align:center;font-size:10px;font-weight:600;color:#7C6FA0">${m.lb}</div>
    </div>`;
  }).join('');
  wrap.style.cssText='width:100%;display:block;box-sizing:border-box';
  wrap.innerHTML=`<div style="display:flex;width:100%;height:200px;gap:2px;align-items:stretch;padding:4px 0 0">${cols}</div>`;
}

// ── PIE CHART ─────────────────────────────────────
function drawPieChart(byCat){
  const canvas=document.getElementById('pieCanvas');
  const legendEl=document.getElementById('pieLegend');
  if(!canvas)return;
  const entries=Object.entries(byCat).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const total=entries.reduce((a,[,v])=>a+v,0);
  if(total===0||entries.length===0){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#7C6FA0';ctx.font='12px Arial';ctx.textAlign='center';
    ctx.fillText('No data',canvas.width/2,canvas.height/2);
    if(legendEl)legendEl.innerHTML='';
    return;
  }
  const COLORS=['#C8931A','#0EA875','#F05C7A','#5B7CFA','#0BBCD4','#8B5CF6','#FF8C42','#EC4899'];
  const ctx=canvas.getContext('2d');
  const W=canvas.width,H=canvas.height;
  ctx.clearRect(0,0,W,H);
  const cx=W/2,cy=H/2,r=Math.min(W,H)/2-10;
  let angle=-Math.PI/2;
  entries.forEach(([,val],i)=>{
    const slice=(val/total)*Math.PI*2;
    ctx.beginPath();ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,angle,angle+slice);ctx.closePath();
    ctx.fillStyle=COLORS[i%COLORS.length];ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    angle+=slice;
  });
  if(legendEl){
    legendEl.innerHTML=entries.map(([cat,val],i)=>`
      <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;align-items:center;gap:8px">
          <div style="width:12px;height:12px;border-radius:2px;background:${COLORS[i%COLORS.length]};flex-shrink:0"></div>
          <span style="font-size:12px;color:var(--text)">${cat}</span>
        </div>
        <span style="font-size:12px;font-weight:700;color:var(--muted)">${Math.round((val/total)*100)}%</span>
      </div>`).join('');
  }
}

// ── LINE CHART ────────────────────────────────────
function drawLineChart(lineData){
  const wrap=document.getElementById('lineCanvas');
  if(!wrap||!lineData||!lineData.length)return;
  const revVals=lineData.map(m=>m.rev||0);
  const profVals=lineData.map(m=>m.profit||0);
  const labels=lineData.map(m=>m.label||'');
  const allVals=[...revVals,...profVals];
  const max=Math.max(...allVals,1);
  const min=Math.min(...profVals,0);
  const range=max-min||1;
  const n=lineData.length;
  const W=1000,H=180,pL=20,pR=20,pT=16,pB=32;
  const cW=W-pL-pR,cH=H-pT-pB;
  const xp=i=>pL+(n<=1?cW/2:(i/(n-1))*cW);
  const yp=v=>pT+cH-((v-min)/range)*cH;
  let svg='';
  [0,0.25,0.5,0.75,1].forEach(p=>{
    const y=pT+cH-p*cH;
    svg+=`<line x1="${pL}" y1="${y}" x2="${W-pR}" y2="${y}" stroke="rgba(139,92,246,0.08)" stroke-width="1"/>`;
  });
  function drawLine(vals,color){
    if(vals.length<2)return;
    let d=`M${xp(0)},${yp(vals[0])}`;
    for(let i=1;i<vals.length;i++)d+=` L${xp(i)},${yp(vals[i])}`;
    svg+=`<path d="${d}" stroke="${color}" stroke-width="2.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    for(let i=0;i<vals.length;i++)
      svg+=`<circle cx="${xp(i)}" cy="${yp(vals[i])}" r="4" fill="${color}" stroke="white" stroke-width="1.5"/>`;
  }
  drawLine(revVals,'#C8931A');
  drawLine(profVals,'#0EA875');
  labels.forEach((lb,i)=>{
    svg+=`<text x="${xp(i)}" y="${H-4}" text-anchor="middle" font-size="11" font-weight="500" fill="#7C6FA0" font-family="Arial,sans-serif">${lb}</text>`;
  });
  wrap.style.cssText='width:100%;display:block;box-sizing:border-box';
  wrap.innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;overflow:visible">${svg}</svg>`;
}
