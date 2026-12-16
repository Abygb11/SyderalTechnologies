/* PDF con el diseño del «Informe del Dashboard» de Syderal:
   portada oscura, resumen ejecutivo, una sección por bloque y la simulación «¿Y si…?». */

const C={
  ink:[19,22,22],ink2:[61,58,69],ink3:[110,106,120],purple:[130,71,229],purpleSoft:[169,139,240],orbit:[91,66,243],
  page:[250,248,254],tint:[240,234,251],row:[244,240,251],line:[227,220,238],dark:[19,22,22],
  red:[229,87,63],orange:[242,169,59],teal:[20,163,139],slate:[74,78,105],white:[255,255,255]
};
const PALETTE=[C.purple,C.orange,C.red,C.teal,C.orbit,C.slate];
const FONT_URLS={
  normal:'https://cdn.jsdelivr.net/gh/googlefonts/roboto@v2.138/src/hinted/Roboto-Regular.ttf',
  bold:'https://cdn.jsdelivr.net/gh/googlefonts/roboto@v2.138/src/hinted/Roboto-Bold.ttf'
};
let fontCache=null;

async function loadJsPdf(){
  if(window.jspdf)return window.jspdf;
  await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  return window.jspdf;
}
function toBase64(buffer){
  const bytes=new Uint8Array(buffer);let bin='';
  for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  return btoa(bin);
}
async function loadFonts(){
  if(fontCache)return fontCache;
  try{
    const [n,b]=await Promise.all(Object.values(FONT_URLS).map(async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u);return toBase64(await r.arrayBuffer())}));
    fontCache={normal:n,bold:b};
  }catch(e){fontCache=false}
  return fontCache;
}

/* Texto enriquecido: <b> y <strong> en negrita, el resto normal. */
function runsOf(html){
  const t=document.createElement('template');t.innerHTML=String(html??'').replace(/<br\s*\/?>/gi,' ');
  const runs=[];
  (function walk(node,bold){node.childNodes.forEach(c=>{
    if(c.nodeType===3){if(c.textContent)runs.push({text:c.textContent,bold})}
    else if(c.nodeType===1)walk(c,bold||/^(B|STRONG)$/.test(c.tagName));
  })})(t.content,false);
  return runs;
}
const plainOf=html=>runsOf(html).map(r=>r.text).join('').replace(/\s+/g,' ').trim();
const group=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const fmtValue=(v,money)=>{const s=Number.isInteger(v)?group(v):String(v).replace('.',',');return money?`₡${s}`:s};

export async function buildReportPdf({company,title,steps,meta,simulation,logoSrc}){
  const [{jsPDF},fonts]=await Promise.all([loadJsPdf(),loadFonts()]);
  const doc=new jsPDF({unit:'pt',format:'a4'});
  const FAMILY=fonts?'Roboto':'helvetica';
  if(fonts){
    doc.addFileToVFS('Roboto-Regular.ttf',fonts.normal);doc.addFont('Roboto-Regular.ttf','Roboto','normal');
    doc.addFileToVFS('Roboto-Bold.ttf',fonts.bold);doc.addFont('Roboto-Bold.ttf','Roboto','bold');
  }
  /* Sin Roboto, Helvetica solo admite Latin-1. */
  const L=s=>{let x=String(s??'').replace(/→/g,'>').replace(/−/g,'-');
    if(!fonts)x=x.replace(/₡/g,'CRC ').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/…/g,'...').replace(/•/g,'·').replace(/[^\u0000-ÿ]/g,'');
    return x};
  const W=595,H=842,M=52,MW=W-2*M,TOP=96,BOTTOM=H-64;
  let y=TOP,page=0;
  const brand=company||'HOMY',headerText=`Informe ${title||''} · ${brand}`.replace(/\s+/g,' ');

  const fill=c=>doc.setFillColor(c[0],c[1],c[2]);
  const stroke=c=>doc.setDrawColor(c[0],c[1],c[2]);
  const color=c=>doc.setTextColor(c[0],c[1],c[2]);
  const font=(size,bold=false,fam=FAMILY)=>{doc.setFont(fam,bold?'bold':'normal');doc.setFontSize(size)};
  const text=(s,x,yy,opt)=>doc.text(L(s),x,yy,opt);
  const width=s=>doc.getTextWidth(L(s));

  function planet(x,yy,s=1){
    fill(C.purple);doc.circle(x,yy,7*s,'F');
    stroke(C.purple);doc.setLineWidth(1.6*s);doc.ellipse(x,yy+1*s,13*s,4.2*s,'S');
    fill(C.page);doc.setLineWidth(.1);
  }
  function newPage(){
    if(page>0)doc.addPage();
    page++;
    fill(C.white);doc.rect(0,0,W,H,'F');
    fill(C.page);doc.rect(M-12,TOP-30,MW+24,BOTTOM-TOP+30,'F');
    planet(M+2,46,.95);
    font(7.5,false,'courier');color(C.ink3);text(headerText,W-M,44,{align:'right'});
    y=TOP;
  }
  function ensure(h){if(y+h>BOTTOM)newPage()}
  function sectionTitle(num,label){
    font(24,true);
    if(num){color(C.purple);text(num,M,y+20);}
    const nx=num?M+width(num)+10:M;
    color(C.ink);text(label,nx,y+20);
    stroke(C.ink);doc.setLineWidth(1.4);doc.line(M,y+32,W-M,y+32);doc.setLineWidth(.5);
    y+=50;
  }
  function eyebrow(label){
    ensure(30);
    font(7.5,false,'courier');color(C.purple);doc.setCharSpace(1.1);text(label.toUpperCase(),M,y+7);doc.setCharSpace(0);
    y+=14;
  }
  /* Párrafo con negritas, ajustado al ancho. */
  function rich(html,{size=10,x=M,w=MW,c=C.ink2,gap=7,lead=1.45,bullet=false,measure=false}={}){
    const runs=runsOf(html),words=[];
    runs.forEach(r=>L(r.text).split(/(\s+)/).forEach(p=>{if(p)words.push({t:p,bold:r.bold})}));
    const ind=bullet?11:0,lines=[[]];let lw=0;
    words.forEach(wd=>{
      font(size,wd.bold);const ww=doc.getTextWidth(wd.t);
      if(/^\s+$/.test(wd.t)){if(lines[lines.length-1].length){lines[lines.length-1].push({...wd,w:ww});lw+=ww}return}
      if(lw+ww>w-ind&&lines[lines.length-1].length){const last=lines[lines.length-1];while(last.length&&/^\s+$/.test(last[last.length-1].t))last.pop();lines.push([]);lw=0}
      lines[lines.length-1].push({...wd,w:ww});lw+=ww;
    });
    const lh=size*lead,h=lines.length*lh;
    if(measure)return h;
    lines.forEach((line,i)=>{
      ensure(lh);
      if(i===0&&bullet){font(size,true);color(C.purple);text('•',x,y+size)}
      let cx=x+ind;color(c);
      line.forEach(wd=>{font(size,wd.bold);doc.text(wd.t,cx,y+size);cx+=wd.w});
      y+=lh;
    });
    y+=gap;
    return h;
  }
  function callout(html){
    const pad=12,h=rich(html,{w:MW-2*pad-4,measure:true});
    ensure(h+2*pad);
    fill(C.tint);doc.rect(M,y,MW,h+2*pad-4,'F');fill(C.purple);doc.rect(M,y,3,h+2*pad-4,'F');
    const top=y;y+=pad-2;rich(html,{x:M+pad+4,w:MW-2*pad-4,c:C.ink,gap:0});y=top+h+2*pad+6;
  }
  function kpis(list,perRow=4){
    const items=list.filter(k=>k&&(k.value||k.label));if(!items.length)return;
    const gap=10,cols=Math.min(perRow,items.length),tw=(MW-gap*(cols-1))/cols;
    for(let i=0;i<items.length;i+=cols){
      const row=items.slice(i,i+cols);
      const heights=row.map(k=>{font(7.5);return doc.splitTextToSize(L(k.label),tw-20).length});
      const th=46+Math.max(...heights)*9.5;
      ensure(th+gap);
      row.forEach((k,j)=>{
        const x=M+j*(tw+gap);
        fill(C.dark);doc.roundedRect(x,y,tw,th,3,3,'F');
        if((i+j)%2===0){fill(C.purple);doc.rect(x+2,y,tw-4,3,'F')}
        let size=20;font(size,true);while(size>11&&width(k.value)>tw-20){size--;font(size,true)}
        color(C.white);text(k.value,x+10,y+28);
        font(7.5);color([200,198,206]);doc.splitTextToSize(L(k.label),tw-20).forEach((ln,n)=>doc.text(ln,x+10,y+42+n*9.5));
      });
      y+=th+gap;
    }
    y+=4;
  }
  function table(head,rows,{aligns=[],widths=null,boldLast=false}={}){
    const cols=head.length,ws=widths||head.map(()=>MW/cols),pad=8;
    const rowH=r=>{font(8.5);return Math.max(...r.map((cell,i)=>doc.splitTextToSize(L(cell),ws[i]-2*pad).length))*11+10};
    const drawRow=(r,hd,shade,bold)=>{
      const h=hd?22:rowH(r);ensure(h);
      if(hd){fill(C.dark);doc.rect(M,y,MW,h,'F')}else{fill(shade?C.row:C.page);doc.rect(M,y,MW,h,'F');stroke(C.line);doc.setLineWidth(.5);doc.line(M,y+h,W-M,y+h)}
      let x=M;
      r.forEach((cell,i)=>{
        font(hd?8:8.5,hd||bold);color(hd?C.white:C.ink);
        const right=aligns[i]==='r',lines=doc.splitTextToSize(L(cell),ws[i]-2*pad);
        lines.forEach((ln,n)=>doc.text(ln,right?x+ws[i]-pad:x+pad,y+(hd?14:15)+n*11,right?{align:'right'}:undefined));
        x+=ws[i];
      });
      y+=h;
    };
    drawRow(head,true);
    rows.forEach((r,i)=>drawRow(r,false,i%2===0,boldLast&&i===rows.length-1));
    y+=12;
  }
  function caption(s){rich(s,{size:7.5,c:C.ink3,gap:8})}
  function chartTitle(label,h){ensure(h+20);font(10,true);color(C.ink);text(label,M,y+10);y+=22}

  /* Gráficos con el estilo del informe. */
  function chart(ch){
    const count=Math.min(ch.labels.length,ch.values.length);if(!count)return;
    const money=/\(₡\)/.test(ch.title)||/₡/.test(ch.title)&&!/miles/.test(ch.title);
    const vals=ch.values.slice(0,count).map(v=>Math.max(0,Number(v)||0)),max=Math.max(...vals,1);
    if(ch.type==='bar'){
      const bh=15,gap=7;chartTitle(ch.title,26+count*(bh+gap));y+=2;
      font(8.5);const lw=Math.min(170,Math.max(...ch.labels.slice(0,count).map(l=>width(l)))+12);
      const x0=M+lw,x1=W-M-70;
      stroke(C.line);doc.setLineWidth(.6);doc.line(x0,y-4,x0,y+count*(bh+gap));
      vals.forEach((v,i)=>{
        const yy=y+i*(bh+gap),bw=(v/max)*(x1-x0);
        font(8.5);color(C.ink2);text(ch.labels[i],x0-8,yy+bh/2+3,{align:'right'});
        if(bw>0){fill(C.purple);doc.rect(x0,yy,Math.max(bw,1.5),bh,'F')}
        font(8.5);color(C.ink);text(fmtValue(ch.values[i],money),x0+bw+6,yy+bh/2+3);
      });
      y+=count*(bh+gap)+10;
    }else if(ch.type==='line'){
      const h=150;chartTitle(ch.title,h);
      const left=M+20,right=W-M-20,top=y+14,bottom=y+h-30;
      stroke(C.line);doc.setLineWidth(.6);doc.line(left,bottom,right,bottom);
      const pts=vals.map((v,i)=>({x:left+(count===1?(right-left)/2:(right-left)*i/(count-1)),y:bottom-(v/max)*(bottom-top)}));
      stroke(C.purple);doc.setLineWidth(2);for(let i=1;i<pts.length;i++)doc.line(pts[i-1].x,pts[i-1].y,pts[i].x,pts[i].y);
      pts.forEach((p,i)=>{fill(C.purple);doc.circle(p.x,p.y,3.2,'F');font(8.5,true);color(C.ink);text(fmtValue(ch.values[i],money),p.x,p.y-8,{align:'center'});font(8.5);color(C.ink2);text(ch.labels[i],p.x,bottom+14,{align:'center'})});
      doc.setLineWidth(.5);y+=h-10;
    }else if(ch.type==='pie'){
      const h=150;chartTitle(ch.title,h);
      const total=vals.reduce((a,b)=>a+b,0);if(total<=0)return;
      const cx=M+110,cy=y+60,r=56;let a=-Math.PI/2;
      vals.forEach((v,i)=>{if(v<=0)return;const span=v/total*Math.PI*2,n=Math.max(2,Math.ceil(span/(Math.PI/36)));fill(PALETTE[(i+1)%PALETTE.length]);stroke(PALETTE[(i+1)%PALETTE.length]);
        for(let j=0;j<n;j++){const a1=a+span*j/n,a2=a+span*(j+1)/n;doc.triangle(cx,cy,cx+r*Math.cos(a1),cy+r*Math.sin(a1),cx+r*Math.cos(a2),cy+r*Math.sin(a2),'FD')}a+=span});
      fill(C.page);doc.circle(cx,cy,r*.58,'F');
      vals.forEach((v,i)=>{const ly=cy-20+i*16;fill(PALETTE[(i+1)%PALETTE.length]);doc.rect(cx+90,ly-6,9,6,'F');font(9);color(C.ink2);text(`${ch.labels[i]} · ${fmtValue(ch.values[i],money)} (${String(Math.round(v/total*1000)/10).replace('.',',')} %)`,cx+105,ly)});
      y+=h-12;
    }else{
      const h=90;chartTitle(ch.title,h);
      const lineY=y+30,left=M+20,right=W-M-20;stroke(C.purple);doc.setLineWidth(1.6);doc.line(left,lineY,right,lineY);doc.setLineWidth(.5);
      vals.forEach((v,i)=>{const x=left+(count===1?(right-left)/2:(right-left)*i/(count-1));fill(PALETTE[i%PALETTE.length]);doc.circle(x,lineY,4,'F');font(8.5,true);color(C.ink);text(fmtValue(ch.values[i],money),x,lineY-10,{align:'center'});font(8.5);color(C.ink2);text(ch.labels[i],x,lineY+18,{align:'center'})});
      y+=h-10;
    }
    caption(`Fuente: ${brand} · bloque del Lean Canvas.`);
  }

  /* ---------- Portada ---------- */
  page=1;
  fill(C.dark);doc.rect(0,0,W,H,'F');
  doc.setLineWidth(.8);stroke([58,60,64]);doc.circle(555,715,240,'S');stroke([75,47,138]);doc.circle(555,715,180,'S');
  if(logoSrc){try{doc.addImage(logoSrc,'PNG',M,62,190,190*160/911)}catch(e){}}
  font(5.5);color([150,150,158]);doc.setCharSpace(1);text('TECHNOLOGIES',M+132,62+190*160/911+9);doc.setCharSpace(0);
  font(8.5,false,'courier');color(C.purpleSoft);doc.setCharSpace(2.2);text(meta.eyebrow.toUpperCase(),M,300);doc.setCharSpace(0);
  font(34,true);color(C.white);
  const titleLines=doc.splitTextToSize(L(`Informe ${title} ${brand}`),MW);titleLines.forEach((ln,i)=>doc.text(ln,M,345+i*40));
  let cy=345+(titleLines.length-1)*40+26;
  fill(C.purple);doc.rect(M,cy,150,4,'F');cy+=34;
  font(13);color([205,203,212]);
  doc.splitTextToSize(L(`Lectura bloque por bloque del plan de ${brand}: dónde se pierde la demanda, cuánto dinero y tiempo representa, qué recomienda Syderal y qué pasaría en los próximos meses según la simulación «¿Y si…?».`),MW-60).forEach((ln,i)=>doc.text(ln,M,cy+i*19));
  stroke([58,60,64]);doc.setLineWidth(.6);doc.line(M,752,W-M,752);
  const date=new Date().toLocaleDateString('es-CR',{day:'numeric',month:'long',year:'numeric'});
  [['Cliente:',brand],['Preparado por:',meta.preparedBy],['Periodo analizado:',meta.period],['Fecha:',date],['Clasificación:',meta.classification]].forEach(([k,v],i)=>{
    const yy=770+i*12;font(8.5,true);color(C.white);text(k,M,yy);const kw=width(k)+4;font(8.5);color([200,198,206]);text(v,M+kw,yy);
  });

  /* ---------- Resumen ejecutivo ---------- */
  newPage();
  sectionTitle('','Resumen ejecutivo');
  rich(meta.intro,{size:10});
  kpis(meta.kpis,4);
  meta.summary.forEach(p=>rich(p,{size:10}));
  font(7.5);color(C.ink3);rich(meta.fxNote,{size:7.5,c:C.ink3});
  callout(meta.message);
  ensure(40);font(13,true);color(C.ink);text('Cómo se calcularon las cifras',M,y+12);y+=24;
  meta.method.forEach(m=>rich(m,{size:9.5,bullet:true,gap:4}));
  y+=6;
  ensure(60);font(13,true);color(C.ink);text('El plan en una tabla',M,y+12);y+=24;
  table(['Bloque','Lo esencial','Indicador clave'],steps.map((s,i)=>{
    const first=(s.items||[]).find(x=>!/^(Implicación|Siguiente paso)/.test(plainOf(x)));
    const st=(s.stats||[]).find(m=>m.value||m.label);
    return[`${String(i+1).padStart(2,'0')} ${s.t}`,first?plainOf(first):'—',st?`${st.value} · ${st.label}`:'—'];
  }),{widths:[90,MW-90-140,140]});

  /* ---------- Bloques ---------- */
  steps.forEach((s,i)=>{
    newPage();
    sectionTitle(String(i+1).padStart(2,'0'),s.t);
    eyebrow('Qué responde');
    rich(s.q,{size:10.5,c:C.ink});
    kpis(s.stats||[],Math.min(4,Math.max(2,(s.stats||[]).length)));
    (s.charts||[]).forEach(chart);
    const items=s.items||[],isCallout=x=>/^(Implicación|Siguiente paso)/.test(plainOf(x));
    const body=items.filter(x=>!isCallout(x)),calls=items.filter(isCallout);
    if(body.length){eyebrow('Interpretación');body.forEach(x=>rich(x,{size:10,bullet:true,gap:5}))}
    y+=4;calls.forEach(callout);
  });

  /* ---------- Simulación ---------- */
  if(simulation){
    const {values:v,result:r,presetLabel,narrative,base,fields}=simulation;
    newPage();
    sectionTitle(String(steps.length+1).padStart(2,'0'),'Simulación · ¿Y si…?');
    eyebrow('Qué muestra');
    rich(`Proyección a <b>${r.months} meses</b> del escenario <b>«${presetLabel}»</b>, a partir de las cifras reales del periodo: ${base.requests} solicitudes al mes, precio promedio de ₡${group(base.price)}, aviso en el ${String(base.notice).replace('.',',')} % de las solicitudes y ${base.conversion} % de conversión de las avisadas.`,{size:10});
    const show=(k,val)=>k==='price'?`₡${group(val)}`:`${k==='growth'&&val>0?'+':''}${String(Math.round(val*10)/10).replace('.',',')} %`;
    table(['Palanca','Hoy','Escenario'],[
      ...fields.map(f=>[f.label,f.key==='commission'?'Sin confirmar':show(f.key,f.key==='price'?base.price:base[f.key]),show(f.key,v[f.key])]),
      ['Tiempo para implementar las mejoras','—',v.ramp?`${v.ramp} ${v.ramp===1?'mes':'meses'}`:'Inmediato'],
      ['Inversión en las correcciones','—',v.investment>0?`₡${group(v.investment)}`:'No indicada']
    ],{aligns:['l','r','r'],widths:[MW-200,100,100]});
    const d=(a,b)=>{const x=a-b;return Math.abs(x)<0.5?'igual que hoy':`${x>0?'+':'-'}₡${group(Math.abs(x))} vs. hoy`};
    kpis([
      {value:String(Math.round(r.completed*10)/10).replace('.',','),label:`servicios completados (hoy: ${String(Math.round(r.baseCompleted*10)/10).replace('.',',')})`},
      {value:`₡${group(r.gmv)}`,label:`plata cerrada · ${d(r.gmv,r.baseGmv)}`},
      {value:`₡${group(r.revenue)}`,label:'ingreso de HOMY cobrado en la app'},
      {value:`₡${group(r.lost)}`,label:`demanda perdida (${String(Math.round(r.lossShare*10)/10).replace('.',',')} % de lo pedido)`}
    ],4);
    chart({type:'bar',title:'Plata cerrada por mes en el escenario (₡)',labels:r.rows.map(x=>`Mes ${x.m}`),values:r.rows.map(x=>Math.round(x.gmv))});
    table(['Mes','Solicitudes','Completados','Plata cerrada','Ingreso en la app','Comisión expuesta'],[
      ...r.rows.map(x=>[`Mes ${x.m}`,String(Math.round(x.requests*10)/10).replace('.',','),String(Math.round(x.completed*10)/10).replace('.',','),`₡${group(x.gmv)}`,`₡${group(x.revenue)}`,`₡${group(x.atRisk)}`]),
      ['Total',String(Math.round(r.requests*10)/10).replace('.',','),String(Math.round(r.completed*10)/10).replace('.',','),`₡${group(r.gmv)}`,`₡${group(r.revenue)}`,`₡${group(r.atRisk)}`]
    ],{aligns:['l','r','r','r','r','r'],boldLast:true});
    eyebrow('Interpretación');
    callout(`<b>Lectura de Syderal.</b> ${narrative}`);
    font(7.5);rich('Modelo: solicitudes × % con aviso × % de conversión × precio promedio. El ingreso de HOMY es la plata cerrada × comisión × % cobrado en la app. La comisión es supuesta y debe confirmarse con HOMY, junto con su costo de adquisición de clientes.',{size:7.5,c:C.ink3});
  }

  /* Pie de página en todas las páginas salvo la portada. */
  const total=doc.getNumberOfPages();
  for(let p=2;p<=total;p++){
    doc.setPage(p);font(7.5);color(C.ink3);
    text('Syderal Technologies · Confidencial',M,H-34);text(`Página ${p} de ${total}`,W-M,H-34,{align:'right'});
  }
  return doc.output('blob');
}
