/* Simulador «¿Y si…?» de HOMY.
   Parte de las cifras reales del informe (2 nov – 4 dic 2026) y proyecta mes a mes
   qué pasaría si HOMY mueve sus palancas operativas. */

const FX=445.11;
/* Línea base medida en el informe (un periodo ≈ un mes). */
export const SIM_BASE={
  requests:22,          // solicitudes reales por mes
  price:25094,          // precio promedio que calcula la IA (₡)
  notice:18.2,          // % de solicitudes que generan aviso a un técnico (4 de 22)
  conversion:25,        // % de solicitudes avisadas que terminan completadas (1 de 4)
  appPay:0,             // % de servicios completados cobrados dentro de la app
  growth:0              // crecimiento mensual de la demanda
};

const FIELDS=[
  {key:'notice',label:'Solicitudes que avisan a un técnico',unit:'%',min:0,max:100,step:0.1,help:'Hoy: 18 % (4 de 22). Asignación automática con respaldo.'},
  {key:'conversion',label:'Avisadas que terminan en servicio',unit:'%',min:0,max:100,step:1,help:'Hoy: 25 % (1 de 4). Precio cerrado desde el inicio.'},
  {key:'appPay',label:'Servicios cobrados dentro de la app',unit:'%',min:0,max:100,step:1,help:'Hoy: 0 %. Pagos obligatorios y adelanto en la app.'},
  {key:'growth',label:'Crecimiento mensual de la demanda',unit:'%',min:-20,max:40,step:1,help:'Hoy: 22 solicitudes al mes. Publicidad o boca a boca.'},
  {key:'commission',label:'Comisión de HOMY',unit:'%',min:5,max:40,step:1,help:'Supuesta; a confirmar con HOMY (en pruebas fue 29,8 %).'},
  {key:'price',label:'Precio promedio por servicio',unit:'₡',min:5000,max:80000,step:500,help:'Hoy: ₡25.094 (promedio de la IA).'}
];

export const SIM_PRESETS=[
  {id:'actual',label:'Situación actual',desc:'Nada cambia: el proceso sigue como en noviembre.',values:{notice:18.2,conversion:25,appPay:0,growth:0}},
  {id:'avisos',label:'Corregir avisos',desc:'Cada solicitud con precio dispara el aviso a los técnicos de la zona.',values:{notice:100,conversion:25,appPay:0,growth:0}},
  {id:'precio',label:'Avisos + precio cerrado',desc:'Además, el técnico acepta el precio de la IA en un toque.',values:{notice:100,conversion:50,appPay:0,growth:0}},
  {id:'plan',label:'Plan Syderal completo',desc:'Avisos, precio cerrado y cobro obligatorio en la app.',values:{notice:100,conversion:50,appPay:80,growth:0}},
  {id:'publicidad',label:'Publicidad sin corregir',desc:'Se invierte en atraer clientes sin arreglar el proceso.',values:{notice:18.2,conversion:25,appPay:0,growth:20}},
  {id:'escala',label:'Plan + crecimiento',desc:'Se corrige el proceso y después se atrae demanda.',values:{notice:100,conversion:60,appPay:80,growth:10}}
];

const DEFAULTS={notice:100,conversion:50,appPay:80,growth:0,commission:20,price:SIM_BASE.price,months:6,ramp:2,investment:0,preset:'plan'};
const STORE='ls.homy.simulation';

const group=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
export const crc=n=>`${n<0?'−':''}₡${group(Math.abs(n))}`;
export const usd=n=>`${n<0?'−':''}US$${group(Math.abs(n)/FX)}`;
const pct=n=>`${String(Math.round(n*10)/10).replace('.',',')} %`;
const num=n=>String(Math.round(n*10)/10).replace('.',',');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function load(){
  try{const saved=JSON.parse(localStorage.getItem(STORE)||'null');if(saved&&typeof saved==='object')return{...DEFAULTS,...saved}}catch(e){}
  return{...DEFAULTS};
}
let state=load();
function save(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch(e){}}

/* Proyección mes a mes. ramp = meses que tardan las mejoras en llegar a su meta. */
export function project(v){
  const months=Math.max(1,Math.min(24,Math.round(v.months)||6)),ramp=Math.max(0,Math.round(v.ramp)||0);
  const commission=v.commission/100,rows=[];
  let cum={requests:0,completed:0,gmv:0,lost:0,revenue:0,atRisk:0,baseGmv:0,baseCompleted:0,baseRevenue:0};
  let payback=null,cumGain=0;
  for(let m=1;m<=months;m++){
    const f=ramp===0?1:Math.min(1,m/ramp);
    const mix=k=>SIM_BASE[k]+(v[k]-SIM_BASE[k])*f;
    const price=SIM_BASE.price+(v.price-SIM_BASE.price)*f;
    const requests=SIM_BASE.requests*Math.pow(1+v.growth/100,m-1);
    const completed=requests*mix('notice')/100*mix('conversion')/100;
    const gmv=completed*price,lost=(requests-completed)*price;
    const revenue=gmv*commission*mix('appPay')/100,atRisk=gmv*commission-revenue;
    const baseCompleted=SIM_BASE.requests*SIM_BASE.notice/100*SIM_BASE.conversion/100;
    const baseGmv=baseCompleted*SIM_BASE.price,baseRevenue=baseGmv*commission*SIM_BASE.appPay/100;
    rows.push({m,requests,completed,gmv,lost,revenue,atRisk,baseGmv,baseCompleted});
    cum.requests+=requests;cum.completed+=completed;cum.gmv+=gmv;cum.lost+=lost;cum.revenue+=revenue;cum.atRisk+=atRisk;
    cum.baseGmv+=baseGmv;cum.baseCompleted+=baseCompleted;cum.baseRevenue+=baseRevenue;
    cumGain+=revenue-baseRevenue;
    if(payback===null&&v.investment>0&&cumGain>=v.investment)payback=m;
  }
  const lossShare=cum.requests?cum.lost/(cum.lost+cum.gmv)*100:0;
  return{months,rows,...cum,payback,lossShare};
}

export function narrative(v,r){
  const parts=[];
  parts.push(`En ${r.months} meses, con avisos al ${pct(v.notice)} de las solicitudes, un ${pct(v.conversion)} de conversión y el ${pct(v.appPay)} cobrado en la app, HOMY completaría <b>${num(r.completed)} servicios</b> y cerraría <b>${crc(r.gmv)}</b> (${usd(r.gmv)}), frente a ${num(r.baseCompleted)} servicios y ${crc(r.baseGmv)} si nada cambia.`);
  parts.push(`Su ingreso cobrado en la app sería <b>${crc(r.revenue)}</b>${r.atRisk>1?`; otros ${crc(r.atRisk)} de comisión quedarían expuestos a pagos fuera de la app (SINPE o efectivo)`:''}.`);
  if(v.growth>0&&v.notice<60)parts.push(`<b>Atención:</b> crecer la demanda sin corregir los avisos también hace crecer la pérdida: ${crc(r.lost)} en solicitudes no atendidas (${pct(r.lossShare)} de lo pedido).`);
  else if(v.notice<60)parts.push(`El mayor freno sigue siendo el aviso: mientras menos del 60 % de las solicitudes llegue a un técnico, se pierde el ${pct(r.lossShare)} de lo pedido.`);
  else if(v.appPay<50)parts.push('El proceso ya convierte, pero la comisión no está protegida: subir el cobro dentro de la app es la siguiente palanca.');
  else parts.push(`Con este escenario la pérdida baja al ${pct(r.lossShare)} de lo pedido, frente al 93,5 % medido en noviembre.`);
  if(v.investment>0)parts.push(r.payback?`La inversión de ${crc(v.investment)} se recupera en el mes ${r.payback}.`:`La inversión de ${crc(v.investment)} no se recupera dentro del horizonte con este escenario.`);
  return parts.join(' ');
}

export function getSimulationSnapshot(){
  const v={...state},r=project(v);
  const preset=SIM_PRESETS.find(p=>p.id===v.preset);
  return{values:v,result:r,presetLabel:preset?preset.label:'Escenario personalizado',narrative:narrative(v,r),base:SIM_BASE,fields:FIELDS};
}

function chartSvg(r){
  const w=640,h=220,left=56,right=w-12,top=16,bottom=h-34,max=Math.max(1,...r.rows.flatMap(x=>[x.gmv,x.baseGmv]));
  const slot=(right-left)/r.rows.length,bw=Math.min(26,slot*.32);
  let s=`<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" class="sim-axis"/>`;
  [0.5,1].forEach(t=>{const y=bottom-(bottom-top)*t;s+=`<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" class="sim-grid"/><text x="${left-6}" y="${y+3}" text-anchor="end" class="sim-tick">${esc(crc(max*t))}</text>`});
  r.rows.forEach((x,i)=>{
    const cx=left+slot*i+slot/2,hb=(x.baseGmv/max)*(bottom-top),hs=(x.gmv/max)*(bottom-top);
    s+=`<rect x="${cx-bw-1}" y="${bottom-hb}" width="${bw}" height="${hb}" rx="2" class="sim-bar-base"><title>Si nada cambia · mes ${x.m}: ${esc(crc(x.baseGmv))}</title></rect>`;
    s+=`<rect x="${cx+1}" y="${bottom-hs}" width="${bw}" height="${hs}" rx="2" class="sim-bar"><title>Escenario · mes ${x.m}: ${esc(crc(x.gmv))}</title></rect>`;
    s+=`<text x="${cx}" y="${bottom+15}" text-anchor="middle" class="sim-tick">Mes ${x.m}</text>`;
  });
  return`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Plata cerrada por mes: escenario frente a la situación actual">${s}</svg>`;
}

export function initSimulation({button,onChange}={}){
  if(!button)return;
  const dialog=document.createElement('section');
  dialog.className='simulation';dialog.hidden=true;
  dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','sim-title');
  dialog.innerHTML=`<div class="simulation__card">
    <button class="simulation__close" type="button" aria-label="Cerrar simulación">×</button>
    <p class="simulation__eyebrow">Simulación · ¿Y si…?</p>
    <h2 id="sim-title">¿Qué pasaría si HOMY corrige el proceso?</h2>
    <p class="simulation__intro">Parte de las cifras reales del informe: 22 solicitudes al mes, precio promedio de ₡25.094, aviso en 4 de 22 y 1 servicio completado. Elegí un escenario o mové las palancas para ver el efecto mes a mes.</p>
    <div class="simulation__presets" role="group" aria-label="Escenarios">${SIM_PRESETS.map(p=>`<button type="button" data-preset="${p.id}" title="${esc(p.desc)}">${esc(p.label)}</button>`).join('')}</div>
    <p class="simulation__preset-desc" data-preset-desc></p>
    <div class="simulation__fields">
      ${FIELDS.map(f=>`<label><span class="simulation__label">${esc(f.label)}<output data-out="${f.key}"></output></span><input type="range" data-sim="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}"><small>${esc(f.help)}</small></label>`).join('')}
      <label><span class="simulation__label">Horizonte</span><select data-sim="months"><option value="3">3 meses</option><option value="6">6 meses</option><option value="12">12 meses</option></select><small>Meses que se proyectan.</small></label>
      <label><span class="simulation__label">Tiempo para implementar las mejoras</span><select data-sim="ramp"><option value="0">Inmediato</option><option value="1">1 mes</option><option value="2">2 meses</option><option value="3">3 meses</option></select><small>Las palancas avanzan poco a poco hasta su meta.</small></label>
      <label class="simulation__wide"><span class="simulation__label">Inversión en las correcciones (₡)</span><input type="number" data-sim="investment" min="0" step="10000" inputmode="numeric"><small>Opcional: calcula en qué mes se recupera con el ingreso cobrado en la app.</small></label>
    </div>
    <div class="simulation__results" aria-live="polite">
      <div><span>Servicios completados</span><b data-r="completed"></b><em data-r="completed-d"></em></div>
      <div><span>Plata cerrada</span><b data-r="gmv"></b><em data-r="gmv-d"></em></div>
      <div><span>Ingreso de HOMY cobrado en la app</span><b data-r="revenue"></b><em data-r="revenue-d"></em></div>
      <div><span>Comisión expuesta a pagos fuera de la app</span><b data-r="atRisk"></b><em data-r="atRisk-d"></em></div>
      <div><span>Demanda perdida</span><b data-r="lost"></b><em data-r="lost-d"></em></div>
      <div><span>Retorno de la inversión</span><b data-r="payback"></b><em data-r="payback-d"></em></div>
    </div>
    <figure class="simulation__chart"><figcaption><b>Plata cerrada por mes</b><span><i class="k-base"></i>Si nada cambia<i class="k-scn"></i>Escenario</span></figcaption><div data-chart></div></figure>
    <div class="simulation__reading"><b>Lectura de Syderal.</b> <span data-narrative></span></div>
    <p class="simulation__method">Modelo: solicitudes × % con aviso × % de conversión × precio promedio. El ingreso de HOMY es la plata cerrada × comisión × % cobrado en la app. La comisión real y el costo de adquisición de clientes deben confirmarse con HOMY. El escenario se incluye en el PDF.</p>
  </div>`;
  document.body.append(dialog);
  const field=k=>dialog.querySelector(`[data-sim="${k}"]`);
  const out=k=>dialog.querySelector(`[data-r="${k}"]`);

  function fill(){
    FIELDS.forEach(f=>{field(f.key).value=state[f.key]});
    field('months').value=String(state.months);field('ramp').value=String(state.ramp);field('investment').value=state.investment||'';
  }
  function update(){
    FIELDS.forEach(f=>{const o=dialog.querySelector(`[data-out="${f.key}"]`);o.textContent=f.unit==='₡'?crc(state[f.key]):`${f.key==='growth'&&state[f.key]>0?'+':''}${num(state[f.key])} %`});
    dialog.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===state.preset)));
    const preset=SIM_PRESETS.find(p=>p.id===state.preset);
    dialog.querySelector('[data-preset-desc]').textContent=preset?preset.desc:'Escenario personalizado.';
    const r=project(state);
    const delta=(el,d,fmt,goodWhenUp=true)=>{el.textContent=Math.abs(d)<0.05?'igual que hoy':`${d>0?'+':'−'}${fmt(Math.abs(d))} vs. hoy`;el.className=Math.abs(d)<0.05?'':(d>0)===goodWhenUp?'is-positive':'is-negative'};
    out('completed').textContent=num(r.completed);delta(out('completed-d'),r.completed-r.baseCompleted,num);
    out('gmv').textContent=crc(r.gmv);delta(out('gmv-d'),r.gmv-r.baseGmv,crc);
    out('revenue').textContent=crc(r.revenue);delta(out('revenue-d'),r.revenue-r.baseRevenue,crc);
    out('atRisk').textContent=crc(r.atRisk);out('atRisk-d').textContent=r.atRisk>1?'sin protección en la app':'comisión protegida';out('atRisk-d').className=r.atRisk>1?'is-negative':'is-positive';
    out('lost').textContent=crc(r.lost);out('lost-d').textContent=`${pct(r.lossShare)} de lo pedido`;out('lost-d').className=r.lossShare>50?'is-negative':'is-positive';
    out('payback').textContent=state.investment>0?(r.payback?`Mes ${r.payback}`:'Fuera del horizonte'):'—';
    out('payback-d').textContent=state.investment>0?`inversión de ${crc(state.investment)}`:'ingresá una inversión';out('payback-d').className='';
    dialog.querySelector('[data-chart]').innerHTML=chartSvg(r);
    dialog.querySelector('[data-narrative]').innerHTML=narrative(state,r);
    save();onChange?.(getSimulationSnapshot());
  }
  dialog.addEventListener('input',e=>{
    const k=e.target.dataset.sim;if(!k)return;
    const n=Number(e.target.value);
    state[k]=k==='investment'?Math.max(0,Number.isFinite(n)?n:0):n;
    if(['notice','conversion','appPay','growth'].includes(k))state.preset='custom';
    update();
  });
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){close();return}
    const b=e.target.closest('[data-preset]');
    if(b){const p=SIM_PRESETS.find(x=>x.id===b.dataset.preset);Object.assign(state,p.values,{preset:p.id});fill();update()}
  });
  dialog.querySelector('.simulation__close').onclick=()=>close();
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}});
  function open(){fill();update();dialog.hidden=false;document.body.classList.add('simulation-open');dialog.querySelector('[data-preset]').focus()}
  function close(){dialog.hidden=true;document.body.classList.remove('simulation-open');button.focus()}
  button.addEventListener('click',open);
}
