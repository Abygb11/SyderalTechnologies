import { createClient } from '@supabase/supabase-js';
const supabaseUrl=import.meta.env.VITE_SUPABASE_URL;
const supabaseKey=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase=supabaseUrl&&supabaseKey?createClient(supabaseUrl,supabaseKey):null;
const supabaseDb=supabase?{
  doc(path){
    return{
      async set(value){
        const {error}=await supabase.from('strategy_plan_data').upsert({path,data:value});
        if(error)throw error;
      },
      async delete(){
        const {error}=await supabase.from('strategy_plan_data').delete().eq('path',path);
        if(error)throw error;
      },
      async get(){
        const {data,error}=await supabase.from('strategy_plan_data').select('data').eq('path',path).maybeSingle();
        if(error)throw error;
        return{exists:!!data,data:()=>data?.data};
      },
      onSnapshot(callback,onError){
        let active=true;
        const read=async()=>{
          const {data,error}=await supabase.from('strategy_plan_data').select('data').eq('path',path).maybeSingle();
          if(error)throw error;
          if(active)callback({exists:!!data,data:()=>data?.data});
        };
        const channel=supabase.channel(`doc:${path}:${Math.random().toString(36).slice(2)}`)
          .on('postgres_changes',{event:'*',schema:'public',table:'strategy_plan_data',filter:`path=eq.${path}`},()=>read().catch(error=>onError?.(error)))
          .subscribe((status,error)=>{
            if(status==='SUBSCRIBED')read().catch(err=>onError?.(err));
            else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')onError?.(error||new Error(`Supabase realtime ${status.toLowerCase()}.`));
          });
        read().catch(error=>onError?.(error));
        return()=>{active=false;void supabase.removeChannel(channel)};
      }
    };
  },
  collection(name){
    const prefix=`${name}/`;
    return{
      onSnapshot(callback,onError){
        let active=true;
        const read=async()=>{
          const {data,error}=await supabase.from('strategy_plan_data').select('path,data').like('path',`${prefix}%`);
          if(error)throw error;
          if(active)callback({
            metadata:{fromCache:false},
            docs:(data||[]).map(row=>({id:row.path.slice(prefix.length),data:()=>row.data}))
          });
        };
        const channel=supabase.channel(`collection:${name}:${Math.random().toString(36).slice(2)}`)
          .on('postgres_changes',{event:'*',schema:'public',table:'strategy_plan_data'},()=>read().catch(error=>onError?.(error)))
          .subscribe((status,error)=>{
            if(status==='SUBSCRIBED')read().catch(err=>onError?.(err));
            else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')onError?.(error||new Error(`Supabase realtime ${status.toLowerCase()}.`));
          });
        read().catch(error=>onError?.(error));
        return()=>{active=false;void supabase.removeChannel(channel)};
      }
    };
  }
}:null;
(()=>{'use strict';
const $=s=>document.querySelector(s);
const mem={};
const st={get:k=>{try{return localStorage.getItem(k)}catch(e){return mem[k]??null}},set:(k,v)=>{mem[k]=v;try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');

const CHART_TITLES={bar:'Gráfico de barras',line:'Gráfico lineal punteado',pie:'Gráfico circular',timeline:'Línea de tiempo'};
const CHART_COLORS=['#8247E5','#45A3FF','#F59E0B','#10B981','#EF476F','#06B6D4'];
function normalizeCharts(charts){
  if(!Array.isArray(charts))return[];
  return charts.filter(c=>c&&CHART_TITLES[c.type]).map(c=>({
    type:c.type,
    title:String(c.title||CHART_TITLES[c.type]),
    labels:Array.isArray(c.labels)?c.labels.map(String):['Ene','Feb','Mar'],
    values:Array.isArray(c.values)?c.values.map(v=>{const n=Number(v);return Number.isFinite(n)?n:0}):[10,20,30]
  }));
}
function renderChart(chart){
  const count=Math.min(chart.labels.length,chart.values.length);
  if(!count)return'<p class="em">Ingresá etiquetas y valores para mostrar el gráfico.</p>';
  const w=400,h=190,labels=chart.labels.slice(0,count),values=chart.values.slice(0,count).map(v=>Math.max(0,v));
  const max=Math.max(...values,1),baseY=144;
  let content='';
  if(chart.type==='bar'){
    const slot=320/count,bw=Math.max(4,Math.min(34,slot*.58));
    content=`<line x1="40" y1="${baseY}" x2="360" y2="${baseY}" stroke="currentColor" opacity=".3"/>`;
    values.forEach((v,i)=>{
      const x=40+slot*i+(slot-bw)/2,y=baseY-(v/max)*96;
      content+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(baseY-y).toFixed(1)}" rx="3" fill="${CHART_COLORS[i%CHART_COLORS.length]}"/>`;
      content+=`<text x="${(x+bw/2).toFixed(1)}" y="${(y-5).toFixed(1)}" text-anchor="middle" font-size="9" fill="currentColor">${esc(String(chart.values[i]))}</text>`;
      content+=`<text x="${(40+slot*i+slot/2).toFixed(1)}" y="164" text-anchor="middle" font-size="9" fill="currentColor">${esc(labels[i].slice(0,14))}</text>`;
    });
  }else if(chart.type==='line'){
    const points=values.map((v,i)=>`${(40+(count===1?160:320*i/(count-1))).toFixed(1)},${(baseY-(v/max)*96).toFixed(1)}`).join(' ');
    content=`<polyline points="${points}" fill="none" stroke="${CHART_COLORS[0]}" stroke-width="3" stroke-dasharray="3 5"/>`;
    values.forEach((v,i)=>{
      const x=40+(count===1?160:320*i/(count-1)),y=baseY-(v/max)*96;
      content+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${CHART_COLORS[i%CHART_COLORS.length]}"/>`;
      content+=`<text x="${x.toFixed(1)}" y="164" text-anchor="middle" font-size="9" fill="currentColor">${esc(labels[i].slice(0,14))}</text>`;
    });
  }else if(chart.type==='timeline'){
    content='<line x1="36" y1="88" x2="364" y2="88" stroke="#8247E5" stroke-width="3"/>';
    values.forEach((v,i)=>{
      const x=36+(count===1?164:328*i/(count-1));
      content+=`<circle cx="${x.toFixed(1)}" cy="88" r="7" fill="${CHART_COLORS[i%CHART_COLORS.length]}"/>`;
      content+=`<text x="${x.toFixed(1)}" y="64" text-anchor="middle" font-size="10" fill="currentColor">${esc(String(chart.values[i]))}</text>`;
      content+=`<text x="${x.toFixed(1)}" y="116" text-anchor="middle" font-size="9" fill="currentColor">${esc(labels[i].slice(0,14))}</text>`;
    });
  }else{
    const total=values.reduce((sum,v)=>sum+v,0);
    if(total<=0)return'<p class="em">Ingresá al menos un valor mayor que cero para mostrar el gráfico circular.</p>';
    if(count===1)content=`<circle cx="200" cy="82" r="56" fill="${CHART_COLORS[0]}"/>`;
    else{
    let angle=-Math.PI/2;
    values.forEach((v,i)=>{
      if(v<=0)return;
      const next=angle+v/total*Math.PI*2,cx=200,cy=82,r=56;
      const x1=cx+r*Math.cos(angle),y1=cy+r*Math.sin(angle),x2=cx+r*Math.cos(next),y2=cy+r*Math.sin(next);
      const large=next-angle>Math.PI?1:0;
      content+=`<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${CHART_COLORS[i%CHART_COLORS.length]}"/>`;
      angle=next;
    });
    }
    labels.forEach((label,i)=>{content+=`<text x="${12+(i%3)*130}" y="${158+Math.floor(i/3)*14}" font-size="9" fill="currentColor">${esc(label.slice(0,15))}: ${esc(String(chart.values[i]))}</text>`});
  }
  return`<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(chart.title||CHART_TITLES[chart.type])}">${content}</svg>`;
}

const DEF=[
 {t:'Problema',q:'¿Qué le duele al cliente hoy?',items:['Las pulperías nos dejan por quiebres de stock los viernes.','El plazo de cobro de 38 días con supermercados ahoga la caja.']},
 {t:'Segmentos',q:'¿Para quién resolvemos el problema?',items:['Supermercados, pulperías, hoteles y restaurantes, y tienda en línea.']},
 {t:'Propuesta',q:'¿Por qué nos eligen a nosotros?',items:['Abastecimiento completo y puntual, con un solo proveedor.']},
 {t:'Solución',q:'¿Qué hacemos para resolverlo?',items:['Rutas fijas por zona y reposición de los productos que más rotan.']},
 {t:'Canales',q:'¿Cómo llegamos al cliente?',items:['Rutas de reparto, WhatsApp y tienda en línea.']},
 {t:'Ingresos',q:'¿De dónde viene la plata?',items:['El 64 % de las ventas viene de contratos de abastecimiento recurrentes.'],stats:[{label:'Ventas del mes',value:'₡486 M'}]},
 {t:'Costos',q:'¿En qué se va la plata?',items:['La mercadería se lleva el 78 % de las ventas; logística, personal y administración completan el gasto.'],stats:[{label:'Margen neto',value:'2,1 %'}]},
 {t:'Métricas',q:'¿Qué miramos cada mes?',items:['Pedidos que llegan completos, días de cobro y meses de caja.'],stats:[{label:'Caja disponible',value:'8,8 meses'}]},
 {t:'Ventaja',q:'¿Qué es difícil de copiar?',items:['Red de entrega propia y relaciones de años con las pulperías.']}
];
const IC=['M12 3 2 21h20zM12 10v5M12 18v.01','M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0','M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z','M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6','M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 16c6 0 4-8 10-8','M3 17l6-6 4 4 8-8M15 7h6v6','M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2','M5 21V11M12 21V4M19 21v-7','M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'];
const ico=(i,w=1.7)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[i]}"/></svg>`;
const N=DEF.length;
const DEF_PH='94949b785f55f6f61a2925af5da2fe19f58f05944c8393006da1a58d2ba0ba5d';
const AUTH_CONFIG_VERSION=1;
const DEFAULT_COMPANY='Distribuidora La Sabana',DEFAULT_CANVAS_TITLE='Lean Canvas';
let steps=DEF.map(s=>{const step=JSON.parse(JSON.stringify(s));if(!Array.isArray(step.stats))step.stats=[];step.charts=[];return step});
const LOCAL_PLAN='ls.leanCanvas.plan',LOCAL_PENDING_STEPS='ls.leanCanvas.pendingSteps';
const LOCAL_SUPABASE_MIGRATION='meta/local-storage-migration-v1';
const readLocalArray=key=>{try{const value=JSON.parse(st.get(key)||'[]');return Array.isArray(value)?value:[]}catch(e){return[]}};
const pendingSteps=new Set(readLocalArray(LOCAL_PENDING_STEPS).filter(i=>Number.isInteger(i)&&i>=0&&i<N));
let hasLocalPlan=false;
try{
  const saved=JSON.parse(st.get(LOCAL_PLAN)||'null');
  if(Array.isArray(saved)&&saved.length===N){
    hasLocalPlan=true;
    steps=DEF.map((d,i)=>{
      const s=saved[i]&&typeof saved[i]==='object'?saved[i]:{};
      const cleanStep={
        t:String(s.t||d.t),
        q:String(s.q||d.q),
        items:Array.isArray(s.items)?s.items.map(String):d.items.slice()
      };
      const savedStats=Array.isArray(s.stats)?s.stats:(Array.isArray(s.stat)?[s.stat]:d.stats||[]);
      cleanStep.stats=savedStats.map(m=>Array.isArray(m)?{label:String(m[0]||''),value:String(m[1]||'')}:{label:String(m&&m.label||''),value:String(m&&m.value||'')});
      cleanStep.charts=normalizeCharts(s.charts||d.charts);
      return cleanStep;
    });
  }
}catch(e){}
let cur=-1,admin=false,db=null,dlCap=null,ph=DEF_PH;
const LOCAL_CANVAS_CONFIG='ls.leanCanvas.config',LOCAL_CANVAS_CONFIG_DIRTY='ls.leanCanvas.configDirty';
let companyName=DEFAULT_COMPANY,canvasTitle=DEFAULT_CANVAS_TITLE,localCanvasConfigDirty=st.get(LOCAL_CANVAS_CONFIG_DIRTY)==='1';
let hasLocalCanvasConfig=false;
try{
  const saved=JSON.parse(st.get(LOCAL_CANVAS_CONFIG)||'null');
  if(saved&&typeof saved==='object'){
    hasLocalCanvasConfig=true;
    companyName=String(saved.companyName||DEFAULT_COMPANY);
    canvasTitle=String(saved.canvasTitle||DEFAULT_CANVAS_TITLE);
  }
}catch(e){}
let rg=null;

/* Limpieza de HTML enriquecido */
function clean(html){
  const t=document.createElement('template');t.innerHTML=String(html??'');
  (function w(n){[...n.childNodes].forEach(c=>{
    if(c.nodeType===3)return;
    if(c.nodeType!==1){c.remove();return}
    w(c);const tg=c.tagName;
    if(['B','STRONG','I','EM','U','FONT','BR'].includes(tg)){[...c.attributes].forEach(a=>{if(!(tg==='FONT'&&a.name==='size'&&/^[1-7]$/.test(a.value)))c.removeAttribute(a.name)})}
    else if(tg==='SCRIPT'||tg==='STYLE'){c.remove()}
    else c.replaceWith(...c.childNodes);
  })})(t.content);
  return t.innerHTML;
}
const plain=h=>{const t=document.createElement('template');t.innerHTML=clean(h).replace(/<br\s*\/?>/gi,'\n');return t.content.textContent.trim()};

/* Guardado en vivo */
const tm={},busy={},dirty={};
function setSv(t){const e=$('#sv');if(e)e.textContent=t}
let lastDbError='',lastDbErrorAt=0;
function showDbError(error,context=''){
  setSv('Sin sincronizar');
  const detail=error&&error.code==='PGRST205'
    ?'Falta la tabla strategy_plan_data. Ejecutá supabase/setup.sql en el SQL Editor de Supabase.'
    :`Error de Supabase${error&&error.code?` (${error.code})`:''}: ${error&&error.message?error.message:'No se pudo completar la operación.'}`;
  const message=`${context}${context?' ':''}${detail}`;
  if(message!==lastDbError||Date.now()-lastDbErrorAt>4000){toast(message);lastDbError=message;lastDbErrorAt=Date.now()}
}
function canvasConfig(){return{companyName,canvasTitle}}
function renderCanvasBrand(updateFields=true){
  const company=companyName.trim()||DEFAULT_COMPANY,title=canvasTitle.trim()||DEFAULT_CANVAS_TITLE;
  document.querySelector('.br small').textContent=title;
  document.querySelector('.br b').textContent=company;
  document.title=`${company} · ${title}`;
  if(updateFields){
    if(document.activeElement!==$('#company-field'))$('#company-field').value=companyName;
    if(document.activeElement!==$('#canvas-field'))$('#canvas-field').value=canvasTitle;
  }
}
let configTimer=null,configBusy=false,configQueued=false;
function saveCanvasConfig(){
  st.set(LOCAL_CANVAS_CONFIG,JSON.stringify(canvasConfig()));
  st.set(LOCAL_CANVAS_CONFIG_DIRTY,'1');localCanvasConfigDirty=true;
  renderCanvasBrand(false);
  if(!db){setSv('');return}
  setSv('Guardando…');clearTimeout(configTimer);configTimer=setTimeout(flushCanvasConfig,700);
}
async function flushCanvasConfig(){
  if(!db)return;
  if(configBusy){configQueued=true;return}
  configBusy=true;
  const saved=canvasConfig();
  try{
    await db.doc('config/plan').set(saved);
    if(JSON.stringify(saved)===JSON.stringify(canvasConfig())){
      localCanvasConfigDirty=false;st.set(LOCAL_CANVAS_CONFIG_DIRTY,'0');setSv('Guardado ✓');
    }else configQueued=true;
  }catch(e){showDbError(e)}
  configBusy=false;
  if(configQueued){configQueued=false;flushCanvasConfig()}
}
function applyCanvasConfig(saved){
  if(localCanvasConfigDirty||!saved)return;
  companyName=String(saved.companyName||DEFAULT_COMPANY);
  canvasTitle=String(saved.canvasTitle||DEFAULT_CANVAS_TITLE);
  st.set(LOCAL_CANVAS_CONFIG,JSON.stringify(canvasConfig()));
  renderCanvasBrand();
}
function stepRecord(i){
  const s=steps[i];
  return{i,t:s.t,q:s.q,items:s.items.map(clean),stats:s.stats||[],charts:s.charts||[]};
}
function persistPendingSteps(){st.set(LOCAL_PENDING_STEPS,JSON.stringify([...pendingSteps]))}
function saveStep(i){
  try{
    st.set(LOCAL_PLAN,JSON.stringify(steps));
    pendingSteps.add(i);persistPendingSteps();
  }catch(e){}
  if(!db){setSv('');return}
  clearTimeout(tm[i]);setSv('Guardando…');tm[i]=setTimeout(()=>flush(i),700);
}
async function flush(i){
  if(!db)return;
  if(busy[i]){dirty[i]=true;return}
  busy[i]=true;
  let saved=false;
  try{
    do{
      dirty[i]=false;
      const record=stepRecord(i);
      await db.doc('steps/s'+i).set(record);
      if(JSON.stringify(record)!==JSON.stringify(stepRecord(i)))dirty[i]=true;
    }while(dirty[i]);
    pendingSteps.delete(i);persistPendingSteps();saved=true;setSv('Guardado ✓');
  }
  catch(e){showDbError(e)}
  busy[i]=false;
  if(!saved)dirty[i]=false;
  else if(dirty[i]){dirty[i]=false;flush(i)}
}

/* ---------- Mapa orbital de izquierda a derecha ---------- */
const stage=$('#stage'),world=$('#world'),links=$('#links');
const SVGNS='http://www.w3.org/2000/svg';
const NODES=[];let mobile=null,SP=158,X0=190,SW=800,SH=300,SR={left:0,top:0};
const cam={x:0,y:0,s:1},tgt={x:0,y:0,s:1};
function layout(){
  mobile=innerWidth<=760;SP=mobile?118:158;X0=mobile?130:190;
  NODES.forEach((b,i)=>{b.hx=X0+i*SP;b.hy=0});
}
function measure(){const r=stage.getBoundingClientRect();SW=r.width;SH=r.height;SR=r}
const minX=()=>-110,maxX=()=>X0+(N-1)*SP+80;
function fitAll(){const s=Math.max(.25,Math.min((SW-30)/(maxX()-minX()),(SH-24)/230,1.1));tgt.s=s;tgt.x=SW/2-((minX()+maxX())/2)*s;tgt.y=SH/2}
function centerOn(i,s){const b=NODES[i];tgt.s=s;tgt.x=SW/2-b.hx*s;tgt.y=SH/2-b.hy*s}
function reveal(i){
  const b=NODES[i],sx=tgt.x+b.hx*tgt.s,sy=tgt.y+b.hy*tgt.s;
  if(sx<80||sx>SW-80)tgt.x=SW/2-b.hx*tgt.s;
  if(sy<60||sy>SH-60)tgt.y=SH/2-b.hy*tgt.s;
}
function homeView(){if(mobile&&cur>=0)centerOn(cur,.8);else fitAll()}
const mkE=(cls,rx,ry)=>{const e=document.createElementNS(SVGNS,'ellipse');e.setAttribute('class',cls);e.setAttribute('cx',0);e.setAttribute('cy',0);e.setAttribute('rx',rx);e.setAttribute('ry',ry);links.appendChild(e);return e};
const oe=mkE('',92,92);oe.setAttribute('fill','none');oe.setAttribute('stroke','rgba(130,71,229,.3)');oe.setAttribute('stroke-width','1.2');oe.setAttribute('stroke-dasharray','3 6');

const core=document.createElement('button');core.type='button';core.className='core';core.setAttribute('aria-label','Vista general del mapa');
core.innerHTML=`<span class="orbits" aria-hidden="true"><svg viewBox="-110 -110 220 220"><defs><linearGradient id="ringG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8247E5"/><stop offset="1" stop-color="#5B42F3"/></linearGradient></defs><g class="ring"><circle cx="0" cy="0" r="74" fill="none" stroke="url(#ringG)" stroke-width="3.2" stroke-linecap="round" pathLength="100" stroke-dasharray="64 36"/></g></svg></span><span class="blob"></span><img class="core-iso" src="data:image/png;base64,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" alt="" aria-hidden="true"><small>Inicio</small>`;
world.appendChild(core);
const coreRing=core.querySelector('.orbits circle');
if(coreRing)coreRing.setAttribute('stroke','#800080');
const ringDefs=core.querySelector('.orbits svg defs');
if(ringDefs)ringDefs.remove();

function sketch(ax,ay,bx,by){return`M${ax.toFixed(1)} ${ay.toFixed(1)} L${bx.toFixed(1)} ${by.toFixed(1)}`}
function bindDrag(el,b){el.addEventListener('click',()=>open(b.i))}
for(let i=0;i<N;i++){
  const b={i,x:X0,y:0};
  const L=document.createElementNS(SVGNS,'path');L.setAttribute('class','link');links.appendChild(L);b.link=L;
  const n=document.createElement('button');n.type='button';n.className='node';
  n.setAttribute('aria-label',`${DEF[i].t}. Paso ${i+1} de ${N}`);
  n.style.opacity=1;world.appendChild(n);b.el=n;NODES.push(b);
  bindDrag(n,b);
}
function paintNodes(){
  NODES.forEach((b,i)=>{const s=steps[i];b.el.setAttribute('aria-label',`${s.t}. Paso ${i+1} de ${N}`);b.el.title=s.q;
    b.el.innerHTML=`<span class="nb">0${i+1}</span><span class="ic">${ico(i,1.7)}</span><span class="lb">${esc(s.t)}</span>`});
}
layout();measure();

/* Pan, pinch y zoom */
let pan=null,pinch=null;const ptrs=new Map();
const pt=e=>({x:e.clientX-SR.left,y:e.clientY-SR.top});
const dist=()=>{const [a,b]=[...ptrs.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
const mid=()=>{const [a,b]=[...ptrs.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('.node,.core'))return;
  ptrs.set(e.pointerId,pt(e));stage.setPointerCapture(e.pointerId);
  if(ptrs.size===1){pan={x:e.clientX,y:e.clientY,cx:tgt.x,cy:tgt.y};stage.classList.add('panning')}
  else if(ptrs.size===2){pan=null;const m=mid();pinch={d:dist(),s:tgt.s,wx:(m.x-tgt.x)/tgt.s,wy:(m.y-tgt.y)/tgt.s}}
});
stage.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,pt(e));
  if(pinch&&ptrs.size===2){const m=mid(),ns=Math.max(.2,Math.min(2.8,pinch.s*dist()/pinch.d));tgt.s=ns;tgt.x=m.x-pinch.wx*ns;tgt.y=m.y-pinch.wy*ns;cam.s=tgt.s;cam.x=tgt.x;cam.y=tgt.y}
  else if(pan){tgt.x=pan.cx+e.clientX-pan.x;tgt.y=pan.cy+e.clientY-pan.y;cam.x=tgt.x;cam.y=tgt.y}
});
const endP=e=>{ptrs.delete(e.pointerId);pinch=null;
  if(ptrs.size===1){const [p]=[...ptrs.values()];pan={x:p.x+SR.left,y:p.y+SR.top,cx:tgt.x,cy:tgt.y}}
  else if(ptrs.size===0){pan=null;stage.classList.remove('panning')}};
stage.addEventListener('pointerup',endP);stage.addEventListener('pointercancel',endP);
function zoomAt(sx,sy,f){const ns=Math.max(.2,Math.min(2.8,tgt.s*f)),wx=(sx-tgt.x)/tgt.s,wy=(sy-tgt.y)/tgt.s;tgt.s=ns;tgt.x=sx-wx*ns;tgt.y=sy-wy*ns}
stage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX-SR.left,e.clientY-SR.top,Math.exp(-e.deltaY*.0015))},{passive:false});
$('#zin').onclick=()=>zoomAt(SW/2,SH/2,1.25);
$('#zout').onclick=()=>zoomAt(SW/2,SH/2,1/1.25);
$('#reset').onclick=()=>fitAll();
core.addEventListener('click',openOverview);

function frame(){
  const k=.12;
  cam.x+=(tgt.x-cam.x)*k;cam.y+=(tgt.y-cam.y)*k;cam.s+=(tgt.s-cam.s)*k;
  world.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
  let px=0,py=0;
  for(const b of NODES){
    b.x=b.hx;b.y=b.hy;
    b.el.style.left=b.x+'px';b.el.style.top=b.y+'px';
    const d=sketch(px,py,b.x,b.y);b.link.setAttribute('d',d);
    const reached=b.i<=cur;
    b.link.setAttribute('stroke',reached?'#8247E5':'rgba(130,71,229,.35)');b.link.setAttribute('stroke-width',reached?3:2);
    b.el.classList.toggle('active',b.i===cur);b.el.classList.toggle('done',b.i<cur);
    px=b.x;py=b.y;
  }
  requestAnimationFrame(frame);
}

/* ---------- Paso actual ---------- */
const tools=()=>`<div class="tools" role="toolbar" aria-label="Formato"><button type="button" class="tb" data-c="bold" aria-pressed="false" title="Negrita"><b>B</b></button><button type="button" class="tb" data-c="italic" aria-pressed="false" title="Cursiva"><i>I</i></button><button type="button" class="tb" data-c="underline" aria-pressed="false" title="Subrayado"><u>U</u></button><select id="sz" aria-label="Tamaño"><option value="3">Normal</option><option value="2">Pequeño</option><option value="5">Grande</option><option value="6">Muy grande</option></select><button type="button" class="tb clear-section" data-act="clearSection">Limpiar sección</button><div class="add-menu-wrap"><button type="button" class="tb add" id="add-menu-toggle" aria-expanded="false" aria-controls="add-menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Agregar</button><div class="add-menu-pop" id="add-menu" hidden><button type="button" data-act="add">Texto</button><button type="button" data-act="addMetric">Métrica</button><button type="button" id="chart-menu-toggle" aria-expanded="false" aria-controls="chart-menu">Gráfico<span class="menu-arrow" aria-hidden="true">›</span></button><div class="chart-menu" id="chart-menu" hidden><button type="button" data-act="addChart" data-chart-type="bar"><svg viewBox="0 0 36 24" fill="none" aria-hidden="true"><path d="M2 22h32" stroke="currentColor" stroke-width="1.5"/><path d="M6 22V13h5v9M16 22V5h5v17M26 22V9h5v13" fill="currentColor" opacity=".7"/></svg>Barras</button><button type="button" data-act="addChart" data-chart-type="line"><svg viewBox="0 0 36 24" fill="none" aria-hidden="true"><path d="M3 19 12 13 21 15 33 4" stroke="currentColor" stroke-width="2" stroke-dasharray="2 3"/><circle cx="3" cy="19" r="2" fill="currentColor"/><circle cx="12" cy="13" r="2" fill="currentColor"/><circle cx="21" cy="15" r="2" fill="currentColor"/><circle cx="33" cy="4" r="2" fill="currentColor"/></svg>Línea punteada</button><button type="button" data-act="addChart" data-chart-type="pie"><svg viewBox="0 0 36 24" fill="none" aria-hidden="true"><path d="M18 3a9 9 0 1 0 9 9h-9z" fill="currentColor" opacity=".75"/><path d="M20 3v7h7a9 9 0 0 0-7-7z" fill="currentColor" opacity=".4"/></svg>Circular</button><button type="button" data-act="addChart" data-chart-type="timeline"><svg viewBox="0 0 36 24" fill="none" aria-hidden="true"><path d="M3 12h30" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="12" r="3" fill="currentColor"/><circle cx="18" cy="12" r="3" fill="currentColor" opacity=".7"/><circle cx="30" cy="12" r="3" fill="currentColor" opacity=".45"/></svg>Línea de tiempo</button></div></div></div></div>`;
function chartCard(chart,i){
  const editor=admin?`<div class="chart-editor"><input data-chart-field="title" data-i="${i}" maxlength="100" value="${esc(chart.title)}" aria-label="Título del gráfico"><label>Etiquetas, separadas por coma<input data-chart-field="labels" data-i="${i}" maxlength="300" value="${esc(chart.labels.join(', '))}" aria-label="Etiquetas del gráfico"></label><label>Valores numéricos, separados por coma<input data-chart-field="values" data-i="${i}" maxlength="300" value="${esc(chart.values.join(', '))}" aria-label="Valores del gráfico"></label><span class="chart-error" data-chart-error="${i}"></span></div>`:'';
  return`<article class="chart-card"><div class="chart-heading"><b>${esc(chart.title||CHART_TITLES[chart.type])}</b>${admin?`<button type="button" class="metric-delete" data-act="removeChart" data-i="${i}" aria-label="Quitar gráfico">×</button>`:''}</div>${editor}<div data-chart-preview="${i}">${renderChart(chart)}</div></article>`;
}
function panel(){
  const panelElement=$('#panel');
  if(cur<0){panelElement.hidden=true;panelElement.classList.remove('expanded');document.body.classList.remove('panel-expanded');document.body.classList.add('overview');return}
  panelElement.hidden=false;document.body.classList.remove('overview');
  const s=steps[cur];
  const expanded=panelElement.classList.contains('expanded');
  let h=`<div class="panel-actions"><button type="button" id="panel-size" aria-label="${expanded?'Reducir cuadro':'Ampliar cuadro'}" title="${expanded?'Reducir cuadro':'Ampliar cuadro'}">${expanded?'Reducir':'Ampliar'}</button><button type="button" id="panel-close" aria-label="Cerrar sección" title="Cerrar sección">×</button></div><div class="ph"><h2>${esc(s.t)}</h2><p>${esc(s.q)}</p>`;
  const stats=s.stats||[];
  if(stats.some(m=>m.label||m.value)||admin)h+=`<div class="stats">${stats.map((m,i)=>{
    if(admin)return`<div class="stat"><input data-metric="value" data-i="${i}" value="${esc(m.value)}" aria-label="Valor de métrica ${i+1}"><input data-metric="label" data-i="${i}" value="${esc(m.label)}" aria-label="Nombre de métrica ${i+1}"><button type="button" class="metric-delete" data-act="removeMetric" data-i="${i}" aria-label="Quitar métrica">×</button></div>`;
    return m.label||m.value?`<div class="stat"><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`:'';
  }).join('')}</div>`;
  h+=`</div>`+(admin?tools():'');
  h+=`<ul class="items">`+s.items.map((x,k)=>`<li>${admin?`<div class="ed" contenteditable="true" data-i="${k}">${clean(x)}</div><button type="button" class="del" data-i="${k}" aria-label="Quitar línea">×</button>`:`<div>${clean(x)}</div>`}</li>`).join('')+`</ul>`;
  if(s.charts&&s.charts.length)h+=`<div class="charts">${s.charts.map(chartCard).join('')}</div>`;
  $('#panel').innerHTML=h;syncTb();
}
function open(i){cur=i;P.classList.remove('expanded');document.body.classList.remove('panel-expanded');panel();paintNodes();reveal(i);navState();$('#main').scrollTop=0}
function openOverview(){cur=-1;P.classList.remove('expanded');document.body.classList.remove('panel-expanded');panel();paintNodes();navState();fitAll();$('#main').scrollTop=0}
function navState(){$('#prev').disabled=cur<=0;$('#next').disabled=cur>=N-1}
$('#prev').onclick=()=>{if(cur>0)open(cur-1)};
$('#next').onclick=()=>{if(cur<N-1)open(cur+1)};

/* Edición */
const edOf=()=>{const s=getSelection(),n=s&&s.anchorNode;return n?(n.nodeType===1?n:n.parentElement)?.closest('.ed'):null};
const selInEd=()=>!!edOf();
function syncTb(){['bold','italic','underline'].forEach(c=>{const b=document.querySelector(`.tb[data-c="${c}"]`);if(!b)return;let on=false;try{on=selInEd()&&document.queryCommandState(c)}catch(e){}b.setAttribute('aria-pressed',on?'true':'false')})}
document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.rangeCount&&selInEd())rg=s.getRangeAt(0);syncTb()});
function commitEd(el){if(!el||el.dataset.i==null)return;steps[cur].items[+el.dataset.i]=clean(el.innerHTML);saveStep(cur)}
const P=$('#panel');
P.addEventListener('mousedown',e=>{if(e.target.closest('.tb'))e.preventDefault()});
P.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest&&e.target.closest('.ed')){e.preventDefault();document.execCommand('insertLineBreak')}});
P.addEventListener('paste',e=>{if(e.target.closest&&e.target.closest('.ed')){e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))}});
let sureT=null;
P.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.id==='panel-close'){openOverview();return}
  if(t.id==='panel-size'){
    const expanded=P.classList.toggle('expanded'),label=expanded?'Reducir cuadro':'Ampliar cuadro';
    document.body.classList.toggle('panel-expanded',expanded);
    if(expanded)setExpandedPanelTop();
    t.textContent=expanded?'Reducir':'Ampliar';t.title=label;t.setAttribute('aria-label',label);return;
  }
  if(t.id==='add-menu-toggle'){
    const menu=$('#add-menu'),show=menu.hidden;
    menu.hidden=!show;t.setAttribute('aria-expanded',String(show));
    if(show&&innerWidth<=760){
      const rect=t.getBoundingClientRect();
      menu.style.left=Math.max(8,Math.min(rect.left,innerWidth-302))+'px';
      menu.style.top=Math.min(rect.bottom+6,innerHeight-162)+'px';
    }
    if(!show){$('#chart-menu').hidden=true;$('#chart-menu-toggle').setAttribute('aria-expanded','false')}
    return;
  }
  if(t.id==='chart-menu-toggle'){
    const menu=$('#chart-menu'),show=menu.hidden;
    menu.hidden=!show;t.setAttribute('aria-expanded',String(show));
    if(show){
      menu.classList.remove('opens-left');
      const pop=$('#add-menu').getBoundingClientRect();
      if(pop.right+6+menu.offsetWidth>innerWidth)menu.classList.add('opens-left');
    }
    return;
  }
  if(t.dataset.c){document.execCommand(t.dataset.c);commitEd(edOf());syncTb();return}
  if(t.dataset.act==='addMetric'){
    const stats=steps[cur].stats||(steps[cur].stats=[]);stats.push({label:'Nueva métrica',value:''});saveStep(cur);panel();
    const field=P.querySelector(`input[data-metric="label"][data-i="${stats.length-1}"]`);if(field){field.focus();field.select()}
  }
  else if(t.dataset.act==='clearSection'){
    const section=steps[cur];
    if(!confirm(`¿Limpiar la sección «${section.t}»? Se borrarán todas sus líneas, métricas y gráficos. Esta acción no se puede deshacer.`))return;
    section.items=[];section.stats=[];section.charts=[];saveStep(cur);panel();toast('Sección limpiada.');
  }
  else if(t.dataset.act==='addChart'){
    const type=t.dataset.chartType;
    if(!CHART_TITLES[type]){toast('Elegí primero el tipo de gráfico.');return}
    const charts=steps[cur].charts||(steps[cur].charts=[]);
    const labels=type==='timeline'?['Inicio','En proceso','Meta']:type==='pie'?['Producto','Operación','Otros']:['Ene','Feb','Mar'];
    charts.push({type,title:CHART_TITLES[type],labels,values:[10,20,30]});
    saveStep(cur);panel();
  }
  else if(t.dataset.act==='removeChart'){steps[cur].charts.splice(+t.dataset.i,1);saveStep(cur);panel()}
  else if(t.dataset.act==='removeMetric'){steps[cur].stats.splice(+t.dataset.i,1);saveStep(cur);panel()}
  else if(t.dataset.act==='add'){steps[cur].items.push('Nueva línea');saveStep(cur);panel();const l=[...document.querySelectorAll('.ed')].pop();if(l){l.focus();const r=document.createRange();r.selectNodeContents(l);const s=getSelection();s.removeAllRanges();s.addRange(r)}}
  else if(t.classList.contains('del')){
    if(t.classList.contains('sure')){steps[cur].items.splice(+t.dataset.i,1);saveStep(cur);panel()}
    else{P.querySelectorAll('.del.sure').forEach(x=>{x.classList.remove('sure');x.textContent='×'});t.classList.add('sure');t.textContent='¿Quitar?';clearTimeout(sureT);sureT=setTimeout(()=>{t.classList.remove('sure');t.textContent='×'},3000)}
  }
});
document.addEventListener('click',e=>{
  if(e.target.closest('.add-menu-wrap'))return;
  const menu=$('#add-menu'),chartMenu=$('#chart-menu');
  if(menu&&!menu.hidden){
    menu.hidden=true;chartMenu.hidden=true;
    $('#add-menu-toggle').setAttribute('aria-expanded','false');
    $('#chart-menu-toggle').setAttribute('aria-expanded','false');
  }
});
P.addEventListener('change',e=>{if(e.target.id==='sz'&&e.target.value){if(rg){const s=getSelection();s.removeAllRanges();s.addRange(rg)}document.execCommand('fontSize',false,e.target.value);e.target.value='3';commitEd(edOf())}});
P.addEventListener('input',e=>{
  const t=e.target;
  if(t.classList&&t.classList.contains('ed'))commitEd(t);
  else if(t.dataset&&t.dataset.chartField){
    const chart=steps[cur].charts[+t.dataset.i];if(!chart)return;
    let badValues=false;
    if(t.dataset.chartField==='title')chart.title=t.value.slice(0,100);
    else if(t.dataset.chartField==='labels')chart.labels=t.value.split(',').map(v=>v.trim()).filter(Boolean).slice(0,12);
    else if(t.dataset.chartField==='values'){
      const raw=t.value.split(',').map(v=>v.trim()).filter(Boolean);
      badValues=raw.some(v=>!Number.isFinite(Number(v))||Number(v)<0);
      chart.values=raw.map(Number).filter(v=>Number.isFinite(v)&&v>=0).slice(0,12);
    }
    const error=P.querySelector(`[data-chart-error="${t.dataset.i}"]`);
    if(error)error.textContent=badValues?'Usá valores numéricos iguales o mayores que cero.':chart.labels.length!==chart.values.length?'Debe haber la misma cantidad de etiquetas y valores.':'';
    const title=P.querySelector(`.chart-card:nth-child(${+t.dataset.i+1}) .chart-heading b`);
    if(title)title.textContent=chart.title||CHART_TITLES[chart.type];
    const preview=P.querySelector(`[data-chart-preview="${t.dataset.i}"]`);
    if(preview)preview.innerHTML=renderChart(chart);
    saveStep(cur);
  }
  else if(t.dataset&&t.dataset.metric){
    const key=t.dataset.metric==='label'?'label':t.dataset.metric==='value'?'value':null;
    const metric=steps[cur].stats[+t.dataset.i];
    if(metric&&key){metric[key]=t.value.slice(0,60);saveStep(cur)}
  }
});

/* Modo edición con contraseña */
function setExpandedPanelTop(){
  const header=document.querySelector('header'),adminBar=$('#adm');
  let top=header?header.getBoundingClientRect().bottom:0;
  if(adminBar&&!adminBar.hidden)top=Math.max(top,adminBar.getBoundingClientRect().bottom);
  document.documentElement.style.setProperty('--expanded-panel-top',Math.max(0,top)+'px');
}
function setHH(){
  const h=document.querySelector('header').offsetHeight+($('#adm').hidden?0:$('#adm').offsetHeight);
  document.documentElement.style.setProperty('--hhpx',h+'px');
  if(P.classList.contains('expanded'))setExpandedPanelTop();
}
function adminUI(){$('#be').textContent=admin?'Salir de edición':'Editar plan';$('#adm').hidden=!admin;setHH();measure();panel()}
$('#company-field').addEventListener('input',e=>{companyName=e.target.value;saveCanvasConfig()});
$('#canvas-field').addEventListener('input',e=>{canvasTitle=e.target.value;saveCanvasConfig()});
$('#company-field').addEventListener('blur',e=>{if(!e.target.value.trim()){companyName=DEFAULT_COMPANY;e.target.value=companyName;saveCanvasConfig()}});
$('#canvas-field').addEventListener('blur',e=>{if(!e.target.value.trim()){canvasTitle=DEFAULT_CANVAS_TITLE;e.target.value=canvasTitle;saveCanvasConfig()}});
renderCanvasBrand();
$('#be').onclick=()=>{if(admin){admin=false;adminUI()}else{$('#lock').hidden=false;$('#le').textContent='';$('#lp').value='';$('#lp').focus()}};
$('#lx').onclick=()=>$('#lock').hidden=true;
$('#lf').onsubmit=async e=>{e.preventDefault();if(await sha($('#lp').value)===ph){admin=true;$('#lock').hidden=true;adminUI()}else $('#le').textContent='Contraseña incorrecta.'};
$('#bc').onclick=async()=>{
  const v=$('#np').value;if(v.length<6){$('#am').textContent='Usá al menos 6 caracteres.';return}
  const h=await sha(v);
  if(!db){$('#am').textContent='No se pudo acceder al plan compartido.';return}
  try{await db.doc('config/auth').set({ph:h,version:AUTH_CONFIG_VERSION});ph=h;$('#np').value='';$('#am').textContent='Contraseña cambiada para todos.'}
  catch(e){$('#am').textContent='No se pudo cambiar la contraseña.'}
};

/* ---------- PDF ---------- */
async function loadPdf(){
  if(window.jspdf)return window.jspdf;
  await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  return window.jspdf;
}
const L=s=>String(s).replace(/₡/g,'CRC ').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/[^\u0000-\u00FF]/g,'');
function pdfFilename(){
  const safe=(companyName||DEFAULT_COMPANY).trim().replace(/[<>:"\/\\|?*\u0000-\u001f]/g,'').replace(/\s+/g,'-').replace(/[. ]+$/g,'');
  return`${safe||'Lean-Canvas'}.pdf`;
}
async function makePdf(){
  const {jsPDF}=await loadPdf();const doc=new jsPDF({unit:'pt',format:'a4'});
  const W=595,H=842,M=48,MW=W-2*M;let y=M;
  const T=(txt,size,bold,color,ind=0,gap=4)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(color[0],color[1],color[2]);
    doc.splitTextToSize(L(txt),MW-ind).forEach(l=>{if(y+size*1.35>H-M){doc.addPage();y=M}doc.text(l,M+ind,y+size);y+=size*1.35});y+=gap};
  const drawChart=chart=>{
    const title=chart.title||CHART_TITLES[chart.type];
    T(title,11,true,[19,22,22],0,2);
    const count=Math.min(chart.labels.length,chart.values.length);
    if(!count){T('Sin etiquetas ni valores.',9,false,[92,88,102]);return}
    const extra=chart.type==='pie'?Math.ceil(count/2)*10:0,height=112+extra;
    if(y+height>H-M){doc.addPage();y=M}
    const left=M+24,right=W-M-24,top=y,bottom=top+76,values=chart.values.slice(0,count).map(v=>Math.max(0,v)),max=Math.max(...values,1);
    const color=(i,fill=true)=>{
      const hex=CHART_COLORS[i%CHART_COLORS.length].slice(1),rgb=[0,2,4].map(pos=>parseInt(hex.slice(pos,pos+2),16));
      if(fill)doc.setFillColor(rgb[0],rgb[1],rgb[2]);
      doc.setDrawColor(rgb[0],rgb[1],rgb[2]);
    };
    doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(92,88,102);
    if(chart.type==='bar'){
      doc.setDrawColor(190,184,199);doc.line(left,bottom,right,bottom);
      const slot=(right-left)/count,bw=Math.max(2,Math.min(26,slot*.58));
      values.forEach((v,i)=>{
        const bh=(v/max)*63,x=left+slot*i+(slot-bw)/2;
        color(i);doc.rect(x,bottom-bh,bw,bh,'F');doc.setTextColor(92,88,102);
        doc.text(L(String(chart.values[i])).slice(0,12),x+bw/2,bottom-bh-3,{align:'center'});
        doc.text(L(chart.labels[i]).slice(0,12),x+bw/2,bottom+11,{align:'center'});
      });
    }else if(chart.type==='line'){
      doc.setDrawColor(190,184,199);doc.line(left,bottom,right,bottom);
      const points=values.map((v,i)=>({x:left+(count===1?(right-left)/2:(right-left)*i/(count-1)),y:bottom-(v/max)*63}));
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],steps=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/5));
        color(i-1);for(let j=0;j<=steps;j++){const f=j/steps;doc.circle(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,.8,'F')}
      }
      points.forEach((p,i)=>{color(i);doc.circle(p.x,p.y,2.4,'F');doc.setTextColor(92,88,102);
        doc.text(L(chart.labels[i]).slice(0,12),p.x,bottom+11,{align:'center'})});
    }else if(chart.type==='timeline'){
      const lineY=top+37;doc.setDrawColor(130,71,229);doc.setLineWidth(1.5);doc.line(left,lineY,right,lineY);
      values.forEach((v,i)=>{
        const x=left+(count===1?(right-left)/2:(right-left)*i/(count-1));
        color(i);doc.circle(x,lineY,3,'F');doc.setTextColor(92,88,102);
        doc.text(L(String(chart.values[i])).slice(0,12),x,lineY-9,{align:'center'});
        doc.text(L(chart.labels[i]).slice(0,12),x,lineY+16,{align:'center'});
      });
    }else{
      const total=values.reduce((sum,v)=>sum+v,0);
      if(total<=0){T('Agregá un valor mayor que cero para el gráfico circular.',9,false,[92,88,102]);return}
      const cx=M+MW/2,cy=top+39,r=31;let angle=-Math.PI/2;
      values.forEach((v,i)=>{
        if(v<=0)return;
        const span=v/total*Math.PI*2,next=angle+span,n=Math.max(1,Math.ceil(span/(Math.PI/18)));
        color(i);
        for(let j=0;j<n;j++){
          const a1=angle+span*j/n,a2=angle+span*(j+1)/n;
          doc.triangle(cx,cy,cx+r*Math.cos(a1),cy+r*Math.sin(a1),cx+r*Math.cos(a2),cy+r*Math.sin(a2),'F');
        }
        angle=next;
      });
      values.forEach((v,i)=>{
        const col=i%2,row=Math.floor(i/2),lx=M+8+col*(MW/2),ly=top+83+row*10;
        color(i);doc.rect(lx,ly-5,5,5,'F');doc.setTextColor(92,88,102);
        doc.text(L(`${chart.labels[i]}: ${chart.values[i]}`).slice(0,38),lx+8,ly);
      });
    }
    y=top+height;
  };
  T(`${companyName||DEFAULT_COMPANY} - ${canvasTitle||DEFAULT_CANVAS_TITLE}`,22,true,[19,22,22],0,2);
  T(`Preparado el ${new Date().toLocaleDateString('es-CR',{dateStyle:'long'})}`,10,false,[92,88,102],0,12);
  steps.forEach((s,i)=>{
    T(`${i+1}. ${s.t}`,14,true,[19,22,22],0,2);
    (s.stats||[]).filter(m=>m.label||m.value).forEach(m=>T(`${m.value}  ${m.label}`,11,true,[19,22,22],0,2));
    s.items.forEach(h=>T('- '+plain(h),11,false,[40,38,48],10,2));
    (s.charts||[]).forEach(drawChart);
    y+=8;
  });
  return doc.output('blob');
}
$('#bp').onclick=async()=>{
  toast('Preparando el PDF…');
  try{
    const blob=await makePdf(),filename=pdfFilename();
    if(dlCap){
      await dlCap.save({filename,data:blob});
    }else{
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download=filename;
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  }
  catch(e){if(!(e&&e.code==='declined'))toast('No se pudo descargar el PDF.')}
};

/* Simulador de escenarios a seis meses: proyección financiera editable. */
const simButton=document.createElement('button');
simButton.type='button';simButton.className='hb';simButton.textContent='Simulación';simButton.setAttribute('aria-haspopup','dialog');
$('#bp').before(simButton);
const simDialog=document.createElement('section');
simDialog.className='simulation';simDialog.hidden=true;simDialog.setAttribute('role','dialog');simDialog.setAttribute('aria-modal','true');simDialog.setAttribute('aria-labelledby','sim-title');
simDialog.innerHTML=`<div class="simulation__card"><button class="simulation__close" type="button" aria-label="Cerrar simulación">×</button><p class="simulation__eyebrow">Planeación · horizonte de seis meses</p><h2 id="sim-title">¿Y si ajustamos el plan?</h2><p class="simulation__intro">Cambia los supuestos para comparar el escenario con el nivel actual. El cálculo es una proyección, no una garantía.</p><div class="simulation__fields"><label>Ventas mensuales actuales<input data-sim="sales" type="number" min="0" step="any" placeholder="Importe según informe"></label><label>Margen neto actual (%)<input data-sim="margin" type="number" step="0.1" placeholder="% según informe"></label><label>Crecimiento mensual de ventas (%)<input data-sim="growth" type="number" step="0.1" value="5"></label><label>Aumento mensual de costos (%)<input data-sim="cost" type="number" step="0.1" value="2"></label><label>Inversión inicial (opcional)<input data-sim="investment" type="number" min="0" step="any" value="0"></label><label>Horizonte<select data-sim="months"><option value="3">3 meses</option><option value="6" selected>6 meses</option><option value="12">12 meses</option></select></label></div><p class="simulation__hint">Ingresa ventas y margen del informe; el resto son supuestos que puedes cambiar.</p><div class="simulation__results" aria-live="polite"><div><span>Ventas al cierre</span><b data-result="sales">—</b></div><div><span>Utilidad neta acumulada estimada</span><b data-result="profit">—</b></div><div><span>Variación vs. escenario actual</span><b data-result="delta">—</b></div></div><p class="simulation__method">Método: ventas compuestas mes a mes; costos estimados desde el margen actual y ajustados por el supuesto indicado. No incluye impuestos, estacionalidad, deuda ni cambios de capital de trabajo.</p><button class="simulation__reset" type="button">Restablecer supuestos</button></div>`;
document.body.append(simDialog);
const simField=name=>simDialog.querySelector(`[data-sim="${name}"]`);
const simFormat=value=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0}).format(value);
function updateSimulation(){
  const sales=Number(simField('sales').value),margin=Number(simField('margin').value),growth=Number(simField('growth').value)/100,costChange=Number(simField('cost').value)/100,months=Number(simField('months').value),investment=Number(simField('investment').value)||0;
  const out=simDialog.querySelectorAll('[data-result]');
  if(!(sales>0)||simField('margin').value===''||!Number.isFinite(margin)||margin>100||margin< -100){out.forEach(el=>el.textContent='—');return}
  let totalProfit=0,projectedSales=sales,baselineProfit=0;
  const baselineCosts=sales*(1-margin/100);
  for(let month=0;month<months;month++){
    const projectedCosts=baselineCosts*Math.pow(1+costChange,month);
    totalProfit+=projectedSales-projectedCosts;
    baselineProfit+=sales*margin/100;
    projectedSales*=1+growth;
  }
  totalProfit-=investment;
  out[0].textContent=simFormat(projectedSales/(1+growth));
  out[1].textContent=simFormat(totalProfit);
  const difference=totalProfit-baselineProfit;out[2].textContent=`${difference>=0?'+':''}${simFormat(difference)} · ${difference>=0?'sobre':'bajo'} la base`;
  out[2].classList.toggle('is-positive',difference>=0);out[2].classList.toggle('is-negative',difference<0);
}
simButton.onclick=()=>{simDialog.hidden=false;document.body.classList.add('simulation-open');simField('sales').focus()};
simDialog.querySelector('.simulation__close').onclick=()=>{simDialog.hidden=true;document.body.classList.remove('simulation-open');simButton.focus()};
simDialog.addEventListener('click',e=>{if(e.target===simDialog){simDialog.hidden=true;document.body.classList.remove('simulation-open')}});
simDialog.querySelectorAll('input,select').forEach(input=>input.addEventListener('input',updateSimulation));
simDialog.querySelector('.simulation__reset').onclick=()=>{simField('sales').value='';simField('margin').value='';simField('growth').value='5';simField('cost').value='2';simField('investment').value='0';simField('months').value='6';updateSimulation()};
simDialog.addEventListener('keydown',e=>{if(e.key==='Escape'){simDialog.hidden=true;document.body.classList.remove('simulation-open');simButton.focus()}});

/* ---------- Teclado, avisos ---------- */
let tt=null;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3800)}
addEventListener('keydown',e=>{
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)||document.activeElement.isContentEditable;
  if(e.key==='Escape'){
    const chartMenu=$('#chart-menu'),addMenu=$('#add-menu');
    if(chartMenu&&!chartMenu.hidden){chartMenu.hidden=true;$('#chart-menu-toggle').setAttribute('aria-expanded','false')}
    else if(addMenu&&!addMenu.hidden){addMenu.hidden=true;$('#add-menu-toggle').setAttribute('aria-expanded','false')}
    else if(!$('#lock').hidden)$('#lock').hidden=true;
    else if(P.classList.contains('expanded'))$('#panel-size').click();
  }
  else if(!typing&&$('#lock').hidden){if(e.key==='ArrowRight'){e.preventDefault();$('#next').click()}else if(e.key==='ArrowLeft'){e.preventDefault();$('#prev').click()}}
});
let rzT=null;
function onResize(){setHH();const was=mobile;layout();measure();if(was!==mobile||!rzT)homeView();clearTimeout(rzT);rzT=setTimeout(()=>{rzT=null},50)}
addEventListener('resize',onResize);
if(window.ResizeObserver)new ResizeObserver(()=>{measure()}).observe(stage);

/* ---------- Conexión con el plan compartido ---------- */
async function syncPendingSteps(){
  await Promise.all([...pendingSteps].map(async i=>{
    clearTimeout(tm[i]);await flush(i);
  }));
}
async function migrateLocalStorageToSupabase(){
  const migration=await db.doc(LOCAL_SUPABASE_MIGRATION).get();
  const migrationData=migration.exists?migration.data()||{}:{};
  const completed={...(migrationData.completed||{})};
  const imported=[];
  if(!completed.steps&&(hasLocalPlan||pendingSteps.size)){
    await Promise.all(steps.map((step,i)=>db.doc('steps/s'+i).set(stepRecord(i))));
    completed.steps=true;imported.push('steps');
    pendingSteps.clear();persistPendingSteps();
  }
  if(!completed.config&&(hasLocalCanvasConfig||localCanvasConfigDirty)){
    await db.doc('config/plan').set(canvasConfig());
    completed.config=true;imported.push('config');
    localCanvasConfigDirty=false;st.set(LOCAL_CANVAS_CONFIG_DIRTY,'0');
  }
  if(imported.length)await db.doc(LOCAL_SUPABASE_MIGRATION).set({completed,completedAt:Date.now(),imported});
}
async function connect(){
  const host=window.claude;
  if(host&&typeof host.use==='function'){
    try{dlCap=await host.use('downloads')}catch(e){dlCap=null}
  }
  db=supabaseDb;
  if(!db){setSv('');return}
  try{
    await migrateLocalStorageToSupabase();
    await syncPendingSteps();
  }catch(error){showDbError(error);return}
  db.doc('config/plan').onSnapshot(s=>{
    if(s.exists)applyCanvasConfig(s.data());
    else db.doc('config/plan').set(canvasConfig()).catch(showDbError);
  },showDbError);
  if(localCanvasConfigDirty)flushCanvasConfig();
  db.doc('config/auth').onSnapshot(s=>{
    const auth=s.exists?s.data():null;
    if(!auth||auth.version!==AUTH_CONFIG_VERSION||typeof auth.ph!=='string'){
      ph=DEF_PH;
      db.doc('config/auth').set({ph:DEF_PH,version:AUTH_CONFIG_VERSION}).catch(showDbError);
      return;
    }
    ph=auth.ph;
  },showDbError);
  let seedingMissingSteps=false;
  db.collection('steps').onSnapshot(snap=>{
    const remoteIds=new Set(snap.docs.map(d=>d.id));
    const missingSteps=steps.map((s,i)=>i).filter(i=>!remoteIds.has('s'+i)&&!pendingSteps.has(i));
    if(missingSteps.length&&!seedingMissingSteps){
      seedingMissingSteps=true;
      Promise.all(missingSteps.map(i=>db.doc('steps/s'+i).set(stepRecord(i))))
        .catch(showDbError)
        .finally(()=>{seedingMissingSteps=false});
    }
    let touched=false,curChanged=false;
    snap.docs.forEach(d=>{const x=d.data();if(!x)return;const i=+String(d.id).replace('s','');if(!(i>=0&&i<N))return;
      if(pendingSteps.has(i))return;
      const savedStats=Array.isArray(x.stats)?x.stats:(Array.isArray(x.stat)?[x.stat]:DEF[i].stats||[]);
      const s={t:String(x.t||DEF[i].t),q:String(x.q||DEF[i].q),items:Array.isArray(x.items)?x.items.map(String):DEF[i].items.slice(),
        stats:savedStats.map(m=>Array.isArray(m)?{label:String(m[0]||''),value:String(m[1]||'')}:{label:String(m&&m.label||''),value:String(m&&m.value||'')}),
        charts:normalizeCharts(x.charts||DEF[i].charts)};
      if(JSON.stringify(s)!==JSON.stringify(steps[i])){steps[i]=s;touched=true;if(i===cur)curChanged=true}});
    if(touched){try{st.set(LOCAL_PLAN,JSON.stringify(steps))}catch(e){}paintNodes();if(curChanged)panel()}
  },showDbError);
}

/* Arranque */
setHH();paintNodes();panel();navState();
homeView();cam.x=tgt.x;cam.y=tgt.y;cam.s=tgt.s;
requestAnimationFrame(frame);
addEventListener('online',()=>{
  if(!db)return;
  syncPendingSteps();
  if(localCanvasConfigDirty)flushCanvasConfig();
});
connect();
})();
