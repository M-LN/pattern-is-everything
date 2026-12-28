/* ── Risk & Portfolio  visualizations.js ── */

const DRAWS={};

/* ── helpers ── */
/* A hidden topic measures 0x0 — bail rather than draw at a size that does
   not match what the reader will show once the topic is back on screen. */
function setupCanvas(id){const c=document.getElementById(id);if(!c)return null;const w=c.clientWidth,h=c.clientHeight;if(w<1||h<1)return null;const x=c.getContext('2d');const dpr=window.devicePixelRatio||1;c.width=w*dpr;c.height=h*dpr;x.scale(dpr,dpr);x.clearRect(0,0,w,h);return{c,x,w,h};}
function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim();}
/* A label that may lie across a line: the ground is cleared around its letters,
   and it is moved in from the edge where it would run past it. */
function textOver(ctx, text, x, y) {
  const w = ctx.canvas.width / ctx.getTransform().a, tw = ctx.measureText(text).width;
  const start = { left: 0, center: tw / 2, right: tw }[ctx.textAlign] || 0;
  x = Math.max(4 + start, Math.min(x, w - 4 - tw + start));
  ctx.save();
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = css('--bg');
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}
function lerp(a,b,t){return a+(b-a)*t;}
function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
const ACCENT=()=>css('--accent')||'#2a44b8';
const MUTED=()=>css('--muted')||'#888';
const BORDER=()=>css('--border')||'#ddd';
const MONO=()=>css('--mono')||'monospace';
const BG=()=>css('--bg')||'#fff';
/* Series colours, read when they are drawn so they follow the theme
   (--c-* in css/main.css). */
for (const n of ['BLUE', 'GREEN', 'RED', 'PURPLE', 'ORANGE'])
  Object.defineProperty(window, n, { get: () => css('--c-' + n.toLowerCase()) });

function drawArrow(x,x1,y1,x2,y2,color){x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.strokeStyle=color;x.lineWidth=1.5;x.stroke();const a=Math.atan2(y2-y1,x2-x1);const s=6;x.beginPath();x.moveTo(x2,y2);x.lineTo(x2-s*Math.cos(a-0.4),y2-s*Math.sin(a-0.4));x.lineTo(x2-s*Math.cos(a+0.4),y2-s*Math.sin(a+0.4));x.closePath();x.fillStyle=color;x.fill();}
function roundRect(x,rx,ry,rw,rh,r){x.beginPath();x.moveTo(rx+r,ry);x.lineTo(rx+rw-r,ry);x.quadraticCurveTo(rx+rw,ry,rx+rw,ry+r);x.lineTo(rx+rw,ry+rh-r);x.quadraticCurveTo(rx+rw,ry+rh,rx+rw-r,ry+rh);x.lineTo(rx+r,ry+rh);x.quadraticCurveTo(rx,ry+rh,rx,ry+rh-r);x.lineTo(rx,ry+r);x.quadraticCurveTo(rx,ry,rx+r,ry);x.closePath();}
/* The same normal random numbers every time, so that a slider changes the
   picture through its own meaning and not through new luck. */
function seededNormal(seed){const u=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};return()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());}
function gaussian(x,mu,sigma){return Math.exp(-0.5*((x-mu)/sigma)**2)/(sigma*Math.sqrt(2*Math.PI));}

/* ═══════════════════════════════════════
   1 — Value at Risk
   ═══════════════════════════════════════ */
DRAWS['value-at-risk']=function(){
updateVaRPlayground();
const s=setupCanvas('cvs-value-at-risk');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="varConf"]');
const conf=(ctrl?+ctrl.value:95)/100;
const zLookup={0.90:1.282,0.91:1.341,0.92:1.405,0.93:1.476,0.94:1.555,0.95:1.645,0.96:1.751,0.97:1.881,0.98:2.054,0.99:2.326};
const z=zLookup[Math.round(conf*100)/100]||1.645;
const mu=0,sigma=1;
const pad={l:60,r:20,t:30,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// draw normal curve
const xMin=-4,xMax=4;
const toX=v=>pad.l+(v-xMin)/(xMax-xMin)*pw;
const toY=v=>pad.t+ph-v/(0.42)*ph;
// fill full area
x.beginPath();
for(let i=0;i<=200;i++){const xv=xMin+i/200*(xMax-xMin);const yv=gaussian(xv,mu,sigma);const px=toX(xv),py=toY(yv);i===0?x.moveTo(px,py):x.lineTo(px,py);}
x.lineTo(toX(xMax),toY(0));x.lineTo(toX(xMin),toY(0));x.closePath();
x.fillStyle=BLUE+'30';x.fill();
// fill tail (left tail = loss)
const varLine=-z;
x.beginPath();x.moveTo(toX(xMin),toY(0));
for(let i=0;i<=100;i++){const xv=xMin+i/100*(varLine-xMin);const yv=gaussian(xv,mu,sigma);x.lineTo(toX(xv),toY(yv));}
x.lineTo(toX(varLine),toY(0));x.closePath();
x.fillStyle=RED+'60';x.fill();
// draw outline
x.beginPath();
for(let i=0;i<=200;i++){const xv=xMin+i/200*(xMax-xMin);const yv=gaussian(xv,mu,sigma);const px=toX(xv),py=toY(yv);i===0?x.moveTo(px,py):x.lineTo(px,py);}
x.strokeStyle=BLUE;x.lineWidth=2;x.stroke();
// VaR line
x.beginPath();x.moveTo(toX(varLine),toY(0));x.lineTo(toX(varLine),toY(gaussian(varLine,mu,sigma)));
x.strokeStyle=RED;x.lineWidth=2;x.setLineDash([4,4]);x.stroke();x.setLineDash([]);
// labels
x.font='bold 12px sans-serif';x.fillStyle=RED;
x.textAlign='left';textOver(x, `VaR ${Math.round(conf*100)}% = ${z.toFixed(2)}σ`,w<480?10:pad.l+10,pad.t+15);
x.font='11px sans-serif';x.fillStyle=MUTED();
x.fillText('Loss ←',pad.l+5,h-10);
x.textAlign='right';x.fillText('→ Gain',w-pad.r-5,h-10);x.textAlign='left';
x.fillStyle=RED+'aa';x.font='10px sans-serif';
x.fillText(`${((1-conf)*100).toFixed(0)}% tail`,toX(varLine)-50,toY(0)-10);
if(ctrl)ctrl.oninput=()=>DRAWS['value-at-risk']();
};

/* ═══════════════════════════════════════
   2 — Expected Shortfall
   ═══════════════════════════════════════ */
DRAWS['expected-shortfall']=function(){
const s=setupCanvas('cvs-expected-shortfall');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="esTail"]');
const alpha=(ctrl?+ctrl.value:5)/100;
const z_alpha={0.01:2.326,0.02:2.054,0.03:1.881,0.04:1.751,0.05:1.645,0.06:1.555,0.07:1.476,0.08:1.405,0.09:1.341,0.10:1.282};
const z=z_alpha[Math.round(alpha*100)/100]||1.645;
const phi_z=gaussian(z,0,1);
const es_val=phi_z/alpha;
const pad={l:60,r:20,t:30,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const xMin=-4,xMax=4;
const toX=v=>pad.l+(v-xMin)/(xMax-xMin)*pw;
const toY=v=>pad.t+ph-v/0.42*ph;
// full curve
x.beginPath();
for(let i=0;i<=200;i++){const xv=xMin+i/200*(xMax-xMin);const yv=gaussian(xv,0,1);i===0?x.moveTo(toX(xv),toY(yv)):x.lineTo(toX(xv),toY(yv));}
x.lineTo(toX(xMax),toY(0));x.lineTo(toX(xMin),toY(0));x.closePath();x.fillStyle=BLUE+'20';x.fill();
// tail fill
const varLine=-z;
x.beginPath();x.moveTo(toX(xMin),toY(0));
for(let i=0;i<=100;i++){const xv=xMin+i/100*(varLine-xMin);const yv=gaussian(xv,0,1);x.lineTo(toX(xv),toY(yv));}
x.lineTo(toX(varLine),toY(0));x.closePath();x.fillStyle=RED+'50';x.fill();
// outline
x.beginPath();
for(let i=0;i<=200;i++){const xv=xMin+i/200*(xMax-xMin);const yv=gaussian(xv,0,1);i===0?x.moveTo(toX(xv),toY(yv)):x.lineTo(toX(xv),toY(yv));}
x.strokeStyle=BLUE;x.lineWidth=2;x.stroke();
// VaR line
x.beginPath();x.moveTo(toX(varLine),toY(0));x.lineTo(toX(varLine),toY(gaussian(varLine,0,1)));
x.strokeStyle=RED;x.lineWidth=2;x.setLineDash([4,4]);x.stroke();x.setLineDash([]);
// ES line
const esLine=-es_val;
x.beginPath();x.moveTo(toX(esLine),toY(0));x.lineTo(toX(esLine),toY(0)-30);
x.strokeStyle=ORANGE;x.lineWidth=2.5;x.stroke();
// labels
x.font='bold 11px sans-serif';x.fillStyle=RED;
x.textAlign='left';textOver(x, `VaR (${Math.round(alpha*100)}%)`,pad.l+10,pad.t+20);
x.fillStyle=ORANGE;textOver(x, `ES = ${es_val.toFixed(2)}σ`,pad.l+10,pad.t+36);
x.font='10px sans-serif';x.fillStyle=MUTED();
x.fillText('ES = avg of shaded tail',pad.l+10,h-10);
if(ctrl)ctrl.oninput=()=>DRAWS['expected-shortfall']();
};

/* ═══════════════════════════════════════
   3 — Volatility Modeling
   ═══════════════════════════════════════ */
DRAWS['volatility-modeling']=function(){
const s=setupCanvas('cvs-volatility-modeling');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="ewmaLambda"]');
const lam=(ctrl?+ctrl.value:94)/100;
const pad={l:50,r:20,t:20,b:40};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const N=120;
// simulate returns with volatility clustering
const seed=42;let rng=seed;
function rand(){rng=(rng*1103515245+12345)&0x7fffffff;return rng/0x7fffffff;}
function randn(){const u1=rand()||0.001,u2=rand();return Math.sqrt(-2*Math.log(u1))*Math.cos(2*Math.PI*u2);}
const returns=[];let trueVol=0.01;
for(let i=0;i<N;i++){
  if(i===40)trueVol=0.04;if(i===70)trueVol=0.015;if(i===100)trueVol=0.03;
  returns.push(randn()*trueVol);
}
// EWMA vol
const ewma=[Math.abs(returns[0])];
for(let i=1;i<N;i++){ewma.push(Math.sqrt(lam*ewma[i-1]**2+(1-lam)*returns[i]**2));}
const maxR=Math.max(...returns.map(Math.abs)),maxV=Math.max(...ewma);
// draw returns as bars
for(let i=0;i<N;i++){
  const bx=pad.l+i/N*pw;const bw=pw/N*0.7;
  const barH=Math.abs(returns[i])/maxR*(ph/2)*0.8;
  x.fillStyle=returns[i]>0?GREEN+'80':RED+'80';
  x.fillRect(bx,pad.t+ph/2-barH*(returns[i]>0?1:0),bw,barH);
}
// draw EWMA line
x.beginPath();
for(let i=0;i<N;i++){const px=pad.l+i/N*pw+pw/N*0.35;const py=pad.t+ph-ewma[i]/maxV*(ph/2)*0.9;i===0?x.moveTo(px,py):x.lineTo(px,py);}
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// labels
x.font='11px sans-serif';x.fillStyle=ACCENT();x.fillText(`EWMA σ (λ=${lam.toFixed(2)})`,pad.l+pw-140,pad.t+15);
x.fillStyle=MUTED();x.font='10px sans-serif';x.fillText('Returns',pad.l+5,pad.t+15);
if(ctrl)ctrl.oninput=()=>DRAWS['volatility-modeling']();
};

/* ═══════════════════════════════════════
   4 — Correlation Risk
   ═══════════════════════════════════════ */
DRAWS['correlation-risk']=function(){
const s=setupCanvas('cvs-correlation-risk');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="stressLevel"]');
const stress=(ctrl?+ctrl.value:20)/100;
const pad={l:50,r:20,t:30,b:40};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const assets=['Equity','Credit','Cmdty','RE','Gold'];
const n=assets.length;
const calmCorr=[[1,.3,.2,.4,-.1],[.3,1,-.1,.2,.3],[.2,-.1,1,.15,.4],[.4,.2,.15,1,.1],[-.1,.3,.4,.1,1]];
const stressCorr=[[1,.85,.7,.8,.3],[.85,1,.6,.75,.5],[.7,.6,1,.65,.6],[.8,.75,.65,1,.55],[.3,.5,.6,.55,1]];
const cellW=pw/n,cellH=ph/n;
for(let i=0;i<n;i++){
  for(let j=0;j<n;j++){
    const calm=calmCorr[i][j],strs=stressCorr[i][j];
    const val=lerp(calm,strs,stress);
    const intensity=Math.abs(val);
    const r=val>0?Math.round(220*intensity):50;
    const g=val>0?50:Math.round(220*intensity);
    const b=80;
    x.fillStyle=`rgba(${r},${g},${b},${0.3+intensity*0.6})`;
    x.fillRect(pad.l+j*cellW,pad.t+i*cellH,cellW-2,cellH-2);
    x.font='bold 11px sans-serif';x.fillStyle='#fff';x.textAlign='center';
    x.fillText(val.toFixed(2),pad.l+j*cellW+cellW/2-1,pad.t+i*cellH+cellH/2+4);
  }
}
x.textAlign='center';x.font='10px sans-serif';x.fillStyle=MUTED();
for(let i=0;i<n;i++){
  x.fillText(assets[i],pad.l+i*cellW+cellW/2,h-5);
  x.save();x.translate(pad.l-8,pad.t+i*cellH+cellH/2);x.rotate(-Math.PI/2);x.fillText(assets[i],0,0);x.restore();
}
x.textAlign='left';x.font='bold 11px sans-serif';x.fillStyle=ACCENT();
x.fillText(`Stress: ${Math.round(stress*100)}%`,pad.l+pw-110,pad.t-8);
if(ctrl)ctrl.oninput=()=>DRAWS['correlation-risk']();
};

/* ═══════════════════════════════════════
   5 — Tail Risk
   ═══════════════════════════════════════ */
DRAWS['tail-risk']=function(){
const s=setupCanvas('cvs-tail-risk');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="kurtLevel"]');
const kurt=ctrl?+ctrl.value:5;
const pad={l:30,r:20,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const xMin=-6,xMax=6;
const toX=v=>pad.l+(v-xMin)/(xMax-xMin)*pw,toY=v=>pad.t+ph-v/0.56*ph;
// Student-t with this kurtosis (3+6/(df−4)), squeezed so that its standard deviation is 1 like the normal's
function lgamma(z){const g=7;const C=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];let sum=C[0];for(let i=1;i<g+2;i++)sum+=C[i]/(z+i-1);const t=z+g-0.5;return 0.5*Math.log(2*Math.PI)+(z-0.5)*Math.log(t)-t+Math.log(sum);}
let pdf=v=>gaussian(v,0,1);
if(kurt>3){
  const df=4+6/(kurt-3),k=Math.sqrt(df/(df-2)),c=Math.exp(lgamma((df+1)/2)-lgamma(df/2))/Math.sqrt(df*Math.PI)*k;
  pdf=v=>c*Math.pow(1+(v*k)**2/df,-(df+1)/2);
}
const beyond=f=>{let sum=0;for(let v=3.005;v<200;v+=0.01)sum+=f(v)*0.01;return 2*sum;};
const curve=(f,a,b)=>{for(let i=0;i<=240;i++){const v=a+i/240*(b-a);i===0?x.moveTo(toX(v),toY(f(v))):x.lineTo(toX(v),toY(f(v)));}};
// the tails beyond three standard deviations, drawn 20 times taller or they could not be seen
[[xMin,-3],[3,xMax]].forEach(([a,b])=>{const tall=v=>20*pdf(v);x.beginPath();curve(tall,a,b);x.lineTo(toX(b),toY(0));x.lineTo(toX(a),toY(0));x.closePath();x.fillStyle=RED+'40';x.fill();
  x.beginPath();curve(v=>20*gaussian(v,0,1),a,b);x.strokeStyle=BLUE;x.lineWidth=1;x.setLineDash([2,3]);x.stroke();x.setLineDash([]);});
x.beginPath();curve(v=>gaussian(v,0,1),xMin,xMax);x.strokeStyle=BLUE;x.lineWidth=1.5;x.setLineDash([4,4]);x.stroke();x.setLineDash([]);
x.beginPath();curve(pdf,xMin,xMax);x.strokeStyle=RED;x.lineWidth=2.5;x.stroke();
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='center';
[-6,-3,0,3,6].forEach(v=>x.fillText(v===0?'0':(v>0?'+':'−')+Math.abs(v)+'σ',toX(v),toY(0)+14));
// how often a day lands beyond ±3σ
const every=f=>{const p=beyond(f);return (p*100).toFixed(2)+'% of days, 1 in '+Math.round(1/p);};
x.textAlign='left';x.font='11px sans-serif';
x.fillStyle=BLUE;textOver(x,'Normal, kurtosis 3',pad.l,pad.t+12);
x.fillStyle=RED;textOver(x,`Fat-tailed, kurtosis ${kurt}`,pad.l,pad.t+28);
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';textOver(x,'Shaded tails: 20× taller',w-pad.r,pad.t+12);x.textAlign='left';
x.font='10px sans-serif';x.fillStyle=MUTED();
x.fillText('Beyond ±3σ, same volatility: '+(kurt>3?every(pdf)+(w<520?'':' (normal: '+every(v=>gaussian(v,0,1))+')'):every(pdf)),pad.l,h-10);
if(ctrl)ctrl.oninput=()=>DRAWS['tail-risk']();
};

/* ═══════════════════════════════════════
   6 — Mean-Variance
   ═══════════════════════════════════════ */
DRAWS['mean-variance']=function(){
const s=setupCanvas('cvs-mean-variance');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="riskAversion"]');
const gamma=ctrl?+ctrl.value:8;
const pad={l:60,r:30,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// the three assets of the worked example: expected return and volatility in %, correlations, risk-free rate
const assets=[['Stocks',7,16],['Bonds',3,5],['Real estate',5,12]],rho=[[1,.1,.5],[.1,1,.2],[.5,.2,1]],rf=2;
const mix=wt=>({wt,ret:wt.reduce((a,v,i)=>a+v*assets[i][1],0),vol:Math.sqrt(wt.reduce((a,v,i)=>a+wt.reduce((b,u,j)=>b+v*u*assets[i][2]*assets[j][2]*rho[i][j],0),0))});
// every long-only mix in steps of 1%: the least volatile one for each return is on the frontier
const best={};let tang=null;
for(let a=0;a<=100;a++)for(let b=0;a+b<=100;b++){
  const p=mix([a/100,b/100,(100-a-b)/100]),k=Math.round(p.ret*20);
  if(!best[k]||p.vol<best[k].vol)best[k]=p;
  if(!tang||(p.ret-rf)/p.vol>(tang.ret-rf)/tang.vol)tang=p;
}
const all=Object.keys(best).map(Number).sort((a,b)=>a-b).map(k=>best[k]);
const pts=all.slice(all.reduce((m,p,i)=>p.vol<all[m].vol?i:m,0));
const maxVol=20,maxRet=10;
const toX=v=>pad.l+v/maxVol*pw,toY=v=>pad.t+ph-v/maxRet*ph;
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';
for(let r=0;r<=maxRet;r+=2){x.fillText(r+'%',pad.l-6,toY(r)+3);x.beginPath();x.moveTo(pad.l,toY(r));x.lineTo(pad.l+pw,toY(r));x.strokeStyle=BORDER();x.lineWidth=r?0.5:1;x.stroke();}
x.textAlign='center';
for(let v=0;v<=maxVol;v+=5)x.fillText(v+'%',toX(v),h-pad.b+16);
// capital market line: cash mixed with the tangency portfolio, borrowed money beyond it
const slope=(tang.ret-rf)/tang.vol;
x.beginPath();x.moveTo(toX(0),toY(rf));x.lineTo(toX(maxVol),toY(rf+slope*maxVol));
x.strokeStyle=GREEN;x.lineWidth=1.5;x.setLineDash([4,3]);x.stroke();x.setLineDash([]);
x.beginPath();pts.forEach((p,i)=>{i===0?x.moveTo(toX(p.vol),toY(p.ret)):x.lineTo(toX(p.vol),toY(p.ret));});
x.strokeStyle=ACCENT();x.lineWidth=2.5;x.stroke();
x.font='10px sans-serif';
assets.forEach(([name,r,v])=>{x.beginPath();x.arc(toX(v),toY(r),3,0,Math.PI*2);x.fillStyle=MUTED();x.fill();x.textAlign='left';textOver(x,name,toX(v)+7,toY(r)+12);});
x.beginPath();x.arc(toX(tang.vol),toY(tang.ret),5,0,Math.PI*2);x.fillStyle=ACCENT();x.fill();
// risk aversion moves you along the line, not the tangency portfolio
const share=slope/(gamma*tang.vol/100),you={vol:share*tang.vol,ret:rf+share*(tang.ret-rf)};
x.beginPath();x.arc(toX(you.vol),toY(you.ret),6,0,Math.PI*2);x.fillStyle=ORANGE;x.fill();
x.font='bold 11px sans-serif';x.textAlign='left';
x.fillStyle=ACCENT();textOver(x,'Tangency portfolio',toX(tang.vol)+8,toY(tang.ret)+18);
x.fillStyle=GREEN;x.textAlign='right';textOver(x,'Capital market line',toX(maxVol),toY(rf+slope*maxVol)-(w<440?22:8));x.textAlign='left';
x.fillStyle=ORANGE;textOver(x,share>1.005?`You: ${Math.round(share*100)}% in it, ${Math.round(share*100)-100}% borrowed`:`You: ${Math.round(share*100)}% in it, ${100-Math.round(share*100)}% cash`,pad.l+8,pad.t+(w<440?28:12));
x.fillStyle=MUTED();x.font='10px sans-serif';
x.textAlign='right';x.fillText('Risk (σ) →',pad.l+pw,h-pad.b+34);
x.save();x.translate(12,pad.t+ph/2);x.rotate(-Math.PI/2);x.textAlign='center';x.fillText('Return →',0,0);x.restore();x.textAlign='left';
if(ctrl)ctrl.oninput=()=>DRAWS['mean-variance']();
};

/* ═══════════════════════════════════════
   7 — Risk Parity
   ═══════════════════════════════════════ */
DRAWS['risk-parity']=function(){
const s=setupCanvas('cvs-risk-parity');if(!s)return;const{x,w,h}=s;
const pad={l:40,r:20,t:30,b:60};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const assets=[{name:'Equity',vol:16,color:BLUE},{name:'Bonds',vol:4,color:GREEN},{name:'Cmdty',vol:20,color:ORANGE},{name:'Gold',vol:14,color:PURPLE}];
const totalInvVol=assets.reduce((s,a)=>s+1/a.vol,0);
assets.forEach(a=>{a.rpWeight=(1/a.vol)/totalInvVol;a.eqWeight=1/assets.length;});
const barW=(pw/assets.length)/3;
const gap=pw/assets.length;
// draw grouped bars
x.font='10px sans-serif';x.textAlign='center';
assets.forEach((a,i)=>{
  const cx=pad.l+i*gap+gap/2;
  // Equal weight bar
  const h1=a.eqWeight*ph*0.9;
  x.fillStyle=a.color+'60';
  x.fillRect(cx-barW-2,pad.t+ph-h1,barW,h1);
  // Risk parity bar
  const h2=a.rpWeight*ph*0.9;
  x.fillStyle=a.color;
  x.fillRect(cx+2,pad.t+ph-h2,barW,h2);
  // labels
  x.fillStyle=MUTED();
  x.fillText(a.name,cx,h-15);
  x.font='9px sans-serif';
  x.fillStyle=a.color+'aa';
  x.fillText(`${(a.eqWeight*100).toFixed(0)}%`,cx-barW/2-2,pad.t+ph-h1-4);
  x.fillStyle=a.color;
  x.fillText(`${(a.rpWeight*100).toFixed(0)}%`,cx+barW/2+2,pad.t+ph-h2-4);
  x.font='10px sans-serif';
});
// legend
x.font='11px sans-serif';x.textAlign='left';
x.fillStyle=BLUE+'60';x.fillRect(pad.l,pad.t-5,12,12);x.fillStyle=MUTED();x.fillText('Equal weight',pad.l+16,pad.t+5);
x.fillStyle=BLUE;x.fillRect(pad.l+110,pad.t-5,12,12);x.fillStyle=MUTED();x.fillText('Risk parity',pad.l+126,pad.t+5);
x.fillStyle=MUTED();x.font='9px sans-serif';
x.fillText('(σ: '+assets.map(a=>a.vol+'%').join(', ')+')',pad.l,h-2);
};

/* ═══════════════════════════════════════
   8 — Factor Models
   ═══════════════════════════════════════ */
DRAWS['factor-models']=function(){
const s=setupCanvas('cvs-factor-models');if(!s)return;const{x,w,h}=s;
const pad={l:76,r:20,t:20,b:56};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const factors=[{name:'Market',exp:0.8,color:BLUE},{name:'Size',exp:0.2,color:GREEN},{name:'Value',exp:0.15,color:ORANGE},{name:'Momentum',exp:0.25,color:PURPLE}];
const barH=ph/(factors.length*2);
factors.forEach((f,i)=>{
  const y=pad.t+i*(barH*2)+barH*0.5;
  const bw=f.exp*pw*0.85;
  x.fillStyle=f.color+'cc';
  roundRect(x,pad.l,y,bw,barH,4);x.fill();
  x.font='11px sans-serif';x.fillStyle=MUTED();x.textAlign='right';
  x.fillText(f.name,pad.l-8,y+barH/2+4);
  x.textAlign='left';x.fillStyle=f.color;
  x.fillText('β = '+f.exp.toFixed(2),pad.l+bw+6,y+barH/2+4);
});
// alpha is a return, not an exposure, so it has no bar on this axis
x.font='11px sans-serif';x.fillStyle=ACCENT();x.textAlign='right';x.fillText('Alpha',pad.l-8,h-32);
x.textAlign='left';x.fillText('0.4% a year: what the four betas leave unexplained',pad.l,h-32,w-pad.l-6);
x.font='10px sans-serif';x.fillStyle=MUTED();
x.fillText('Exposure (β) of a made-up fund',pad.l,h-10);
};

/* ═══════════════════════════════════════
   9 — Rebalancing
   ═══════════════════════════════════════ */
DRAWS['rebalancing']=function(){
const s=setupCanvas('cvs-rebalancing');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="rebalBand"]');
const band=(ctrl?+ctrl.value:5)/100;
const pad={l:50,r:20,t:20,b:40};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const N=100;const target=0.6;
// simulate drifting weight
let rng=7;function rand(){rng=(rng*1103515245+12345)&0x7fffffff;return(rng/0x7fffffff-0.5)*0.03;}
const weights=[];let wt=target;
for(let i=0;i<N;i++){
  wt+=rand();
  if(Math.abs(wt-target)>band)wt=target;
  wt=clamp(wt,0.3,0.9);
  weights.push(wt);
}
const toX=i=>pad.l+i/N*pw;
const toY=v=>pad.t+ph-(v-0.3)/0.6*ph;
// band
x.fillStyle=GREEN+'15';
x.fillRect(pad.l,toY(target+band),pw,toY(target-band)-toY(target+band));
// target line
x.beginPath();x.moveTo(pad.l,toY(target));x.lineTo(pad.l+pw,toY(target));
x.strokeStyle=GREEN;x.lineWidth=1;x.setLineDash([4,4]);x.stroke();x.setLineDash([]);
// band edges
x.beginPath();x.moveTo(pad.l,toY(target+band));x.lineTo(pad.l+pw,toY(target+band));
x.moveTo(pad.l,toY(target-band));x.lineTo(pad.l+pw,toY(target-band));
x.strokeStyle=RED+'60';x.lineWidth=1;x.setLineDash([3,3]);x.stroke();x.setLineDash([]);
// weight path
x.beginPath();weights.forEach((wv,i)=>{const px=toX(i),py=toY(wv);i===0?x.moveTo(px,py):x.lineTo(px,py);});
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// labels
x.font='11px sans-serif';x.fillStyle=GREEN;textOver(x, `Target: ${(target*100).toFixed(0)}%`,pad.l+5,toY(target+band)-8);
x.fillStyle=RED;x.fillText(`±${(band*100).toFixed(0)}% band`,pad.l+pw-90,toY(target+band)-8);
x.fillStyle=MUTED();x.font='10px sans-serif';x.fillText('Time →',pad.l+pw/2,h-8);
if(ctrl)ctrl.oninput=()=>DRAWS['rebalancing']();
};

/* ═══════════════════════════════════════
   10 — Diversification
   ═══════════════════════════════════════ */
DRAWS['diversification']=function(){
const s=setupCanvas('cvs-diversification');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="numAssets"]');
const N=ctrl?+ctrl.value:10;
const pad={l:60,r:30,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const sigma=20; // single asset vol
const maxN=50;
const toX=n=>pad.l+(n-1)/(maxN-1)*pw;
const toY=v=>pad.t+ph-v/sigma*ph;
// axes
x.strokeStyle=BORDER();x.lineWidth=1;
x.beginPath();x.moveTo(pad.l,pad.t);x.lineTo(pad.l,pad.t+ph);x.lineTo(pad.l+pw,pad.t+ph);x.stroke();
// curve: sigma/sqrt(n) for uncorrelated
x.beginPath();
for(let n=1;n<=maxN;n++){const vol=sigma/Math.sqrt(n);n===1?x.moveTo(toX(n),toY(vol)):x.lineTo(toX(n),toY(vol));}
x.strokeStyle=BLUE;x.lineWidth=2;x.stroke();
// correlated curve (with avg corr 0.3)
x.beginPath();
for(let n=1;n<=maxN;n++){const rho=0.3;const vol=sigma*Math.sqrt((1-rho)/n+rho);n===1?x.moveTo(toX(n),toY(vol)):x.lineTo(toX(n),toY(vol));}
x.strokeStyle=RED;x.lineWidth=2;x.setLineDash([4,3]);x.stroke();x.setLineDash([]);
// current N marker
const volN=sigma/Math.sqrt(N);
x.beginPath();x.arc(toX(N),toY(volN),5,0,Math.PI*2);x.fillStyle=ACCENT();x.fill();
// axis labels
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='center';
for(let n=1;n<=maxN;n+=10){x.fillText(n,toX(n),h-pad.b+16);}
x.textAlign='right';
for(let v=0;v<=sigma;v+=5){x.fillText(v+'%',pad.l-6,toY(v)+3);}
// legend
x.textAlign='left';x.font='11px sans-serif';
x.fillStyle=BLUE;x.fillText('Uncorrelated (ρ=0)',pad.l+pw-180,pad.t+15);
x.fillStyle=RED;x.fillText('Correlated (ρ=0.3)',pad.l+pw-180,pad.t+30);
x.fillStyle=ACCENT();const nText=`N=${N}: σ=${volN.toFixed(1)}%`;x.fillText(nText,Math.min(toX(N)+10,w-6-x.measureText(nText).width),toY(volN)-9);
x.fillStyle=MUTED();x.font='10px sans-serif';x.textAlign='center';
x.fillText('Number of assets',pad.l+pw/2,h-pad.b+34);
if(ctrl)ctrl.oninput=()=>DRAWS['diversification']();
};

/* ═══════════════════════════════════════
   11 — Kelly Criterion
   ═══════════════════════════════════════ */
DRAWS['kelly-criterion']=function(){
const s=setupCanvas('cvs-kelly-criterion');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="kellyWin"]');
const p=(ctrl?+ctrl.value:55)/100;
const pad={l:60,r:20,t:40,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const kelly=2*p-1; // even money, so f* = p − q
// growth per bet, g(f) = p·ln(1+f) + (1−p)·ln(1−f), out to past twice Kelly
const g=f=>p*Math.log(1+f)+(1-p)*Math.log(1-f);
const maxF=kelly>0?Math.min(0.98,2.5*kelly):0.3;
const top=kelly>0?g(kelly)*1.25:0.01,low=kelly>0?-g(kelly)*1.6:g(maxF);
const toX=f=>pad.l+f/maxF*pw,toY=v=>pad.t+(top-v)/(top-low)*ph;
x.save();x.beginPath();x.rect(pad.l,pad.t-20,pw,ph+20);x.clip();
x.beginPath();x.moveTo(pad.l,toY(0));x.lineTo(pad.l+pw,toY(0));
x.strokeStyle=MUTED();x.lineWidth=1;x.setLineDash([3,3]);x.stroke();x.setLineDash([]);
x.beginPath();for(let i=0;i<=200;i++){const f=i/200*maxF;i===0?x.moveTo(toX(f),toY(g(f))):x.lineTo(toX(f),toY(g(f)));}
x.strokeStyle=ACCENT();x.lineWidth=2.5;x.stroke();
x.restore();
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';x.fillText('no growth',pad.l-6,toY(0)+3);
x.textAlign='center';
const step=[0.01,0.02,0.05,0.1,0.2].find(d=>maxF/d<=6)||0.2;
for(let f=0;f<=maxF+1e-9;f+=step)x.fillText(Math.round(f*100)+'%',toX(f),pad.t+ph+16);
x.font='11px sans-serif';x.fillText('Share of your money on each bet',pad.l+pw/2,h-8);
x.textAlign='left';x.fillText(`Win ${Math.round(p*100)}% of even-money bets`,pad.l,18);
if(kelly>0.0001){
  const dot=(f,r,c,t,dy)=>{x.beginPath();x.arc(toX(f),toY(g(f)),r,0,Math.PI*2);x.fillStyle=c;x.fill();x.font='bold 10px sans-serif';textOver(x,t,toX(f)+8,toY(g(f))+dy);};
  dot(kelly/2,4,BLUE,`Half Kelly ${+(kelly*50).toFixed(1)}%`,16);
  dot(kelly,6,GREEN,`Full Kelly ${(kelly*100).toFixed(0)}%`,-10);
  if(2*kelly<maxF)dot(2*kelly,4,RED,`Twice Kelly ${(kelly*200).toFixed(0)}%`,-8);
}else{
  x.font='bold 11px sans-serif';x.fillStyle=RED;
  x.textAlign='right';textOver(x,p<0.4999?'No edge: every size loses, so bet nothing':'A fair bet: every size still loses, so bet nothing',w-pad.r,toY(0)+22);x.textAlign='left';
}
if(ctrl)ctrl.oninput=()=>DRAWS['kelly-criterion']();
};

/* ═══════════════════════════════════════
   12 — Fixed Fractional
   ═══════════════════════════════════════ */
DRAWS['fixed-fractional']=function(){
const s=setupCanvas('cvs-fixed-fractional');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="ffFrac"]');
const frac=(ctrl?+ctrl.value:2)/100;
const pad={l:60,r:20,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const N=80;
// simulate equity curve with 55% win, 1:1 payoff
let rng=13;function rand(){rng=(rng*1103515245+12345)&0x7fffffff;return rng/0x7fffffff;}
let equity=100;const curve=[equity];
for(let i=0;i<N;i++){
  const risk=equity*frac;
  equity+=rand()<0.55?risk:-risk;
  curve.push(Math.max(equity,1));
}
const maxE=Math.max(...curve)*1.1;
const toX=i=>pad.l+i/N*pw;
const toY=v=>pad.t+ph-v/maxE*ph;
// equity line
x.beginPath();curve.forEach((v,i)=>{i===0?x.moveTo(toX(i),toY(v)):x.lineTo(toX(i),toY(v));});
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// starting equity
x.beginPath();x.moveTo(pad.l,toY(100));x.lineTo(pad.l+pw,toY(100));
x.strokeStyle=MUTED()+'60';x.lineWidth=1;x.setLineDash([3,3]);x.stroke();x.setLineDash([]);
// labels
x.font='11px sans-serif';x.fillStyle=ACCENT();x.textAlign='left';
x.fillText(`Risk: ${(frac*100).toFixed(1)}% per trade`,w<440?12:pad.l+10,pad.t+15);
x.fillStyle=MUTED();x.font='10px sans-serif';
x.textAlign='right';textOver(x, `Final: $${curve[curve.length-1].toFixed(0)}`,pad.l+pw,pad.t+15);x.textAlign='left';
x.textAlign='center';x.fillText('Trades →',pad.l+pw/2,h-8);
if(ctrl)ctrl.oninput=()=>DRAWS['fixed-fractional']();
};

/* ═══════════════════════════════════════
   13 — Volatility Sizing
   ═══════════════════════════════════════ */
DRAWS['volatility-sizing']=function(){
const s=setupCanvas('cvs-volatility-sizing');if(!s)return;const{x,w,h}=s;
const pad={l:60,r:20,t:30,b:60};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const assets=[{name:'Low Vol Stock',atr:1.5,price:50},{name:'Med Vol Stock',atr:3,price:80},{name:'High Vol ETF',atr:5,price:120},{name:'Commodity',atr:8,price:200}];
const targetRisk=1000;
assets.forEach(a=>{a.shares=Math.round(targetRisk/(2*a.atr));a.dollarRisk=a.shares*2*a.atr;});
const barW=pw/assets.length*0.6;
const maxShares=Math.max(...assets.map(a=>a.shares));
assets.forEach((a,i)=>{
  const cx=pad.l+i*(pw/assets.length)+pw/assets.length/2;
  const bh=a.shares/maxShares*ph*0.7;
  x.fillStyle=[BLUE,GREEN,ORANGE,PURPLE][i]+'cc';
  roundRect(x,cx-barW/2,pad.t+ph-bh,barW,bh,4);x.fill();
  x.font='bold 11px sans-serif';x.fillStyle=[BLUE,GREEN,ORANGE,PURPLE][i];x.textAlign='center';
  x.fillText(`${a.shares} sh`,cx,pad.t+ph-bh-8);
  x.font='9px sans-serif';x.fillStyle=MUTED();
  x.fillText(`ATR=$${a.atr}`,cx,pad.t+ph-bh-22);
  x.fillText(pw/assets.length<80?a.name.replace(' Stock','').replace(' ETF',''):a.name,cx,h-20);
  x.fillText(`${w<440?'':'$risk≈'}$${a.dollarRisk}`,cx,h-8);
});
x.font='11px sans-serif';x.fillStyle=ACCENT();x.textAlign='right';
x.fillText(`Target risk: $${targetRisk} (2×ATR)`,w-pad.r,18);x.textAlign='left';
};

/* ═══════════════════════════════════════
   14 — Pyramiding
   ═══════════════════════════════════════ */
DRAWS['pyramiding']=function(){
const s=setupCanvas('cvs-pyramiding');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="pyramidTiers"]');
const tiers=ctrl?+ctrl.value:3;
const pad={l:44,r:20,t:24,b:44};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// the worked example carried on: half as many shares at each step up of 5, the stop 7 under the last buy
const buys=[100,50,25,12,6].slice(0,tiers).map((n,i)=>({n,price:100+5*i,stop:93+5*i}));
const lo=90,hi=buys[tiers-1].price+8;
const toX=i=>pad.l+i/(tiers+0.6)*pw,toY=p=>pad.t+ph-(p-lo)/(hi-lo)*ph;
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';
for(let p=lo;p<=hi;p+=5){x.fillText('$'+p,pad.l-6,toY(p)+3);x.beginPath();x.moveTo(pad.l,toY(p));x.lineTo(w-pad.r,toY(p));x.strokeStyle=BORDER();x.lineWidth=0.5;x.stroke();}
x.beginPath();x.moveTo(pad.l,toY(98.5));
buys.forEach((b,i)=>{x.lineTo(toX(i+0.5),toY(b.price));if(i<tiers-1)x.lineTo(toX(i+0.95),toY(b.price+1));});
x.lineTo(w-pad.r,toY(buys[tiers-1].price+4));
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// the stop is moved up at every buy
x.beginPath();buys.forEach((b,i)=>{const a=toX(i+0.5);i===0?x.moveTo(a,toY(b.stop)):x.lineTo(a,toY(b.stop));x.lineTo(i<tiers-1?toX(i+1.5):w-pad.r,toY(b.stop));});
x.strokeStyle=RED;x.lineWidth=1.5;x.setLineDash([4,4]);x.stroke();x.setLineDash([]);
buys.forEach((b,i)=>{
  x.beginPath();x.arc(toX(i+0.5),toY(b.price),6,0,Math.PI*2);x.fillStyle=GREEN;x.fill();
  x.font='bold 11px sans-serif';x.textAlign='center';textOver(x,`Buy ${b.n}`,toX(i+0.5),toY(b.price)-12);
});
const last=buys[tiers-1],n=buys.reduce((a,b)=>a+b.n,0),avg=buys.reduce((a,b)=>a+b.n*b.price,0)/n,out=buys.reduce((a,b)=>a+b.n*(last.stop-b.price),0);
x.font='11px sans-serif';x.fillStyle=RED;x.textAlign='right';textOver(x,`Stop $${last.stop}`,w-pad.r,toY(last.stop)+15);
x.fillStyle=MUTED();x.font='10px sans-serif';x.textAlign='left';
x.fillText(`${n} shares, average cost $${avg.toFixed(2)}. All sold at the stop: ${out<0?'−':'+'}$${Math.abs(out).toLocaleString('en-US')}`,10,h-10,w-20);
if(ctrl)ctrl.oninput=()=>DRAWS['pyramiding']();
};

/* ═══════════════════════════════════════
   15 — Max Position
   ═══════════════════════════════════════ */
DRAWS['max-position']=function(){
const s=setupCanvas('cvs-max-position');if(!s)return;const{x,w,h}=s;
const pad={l:40,r:20,t:30,b:30};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const cx=w<440?w*0.62:pad.l+pw/2,cy=pad.t+ph/2,radius=Math.min(pw,ph)*0.4;
const slices=[
  {name:'Stock A',pct:0.22,color:BLUE},{name:'Stock B',pct:0.18,color:GREEN},
  {name:'Stock C',pct:0.15,color:ORANGE},{name:'Stock D',pct:0.12,color:PURPLE},
  {name:'Others',pct:0.33,color:MUTED()+'80'}
];
let angle=-Math.PI/2;
slices.forEach(sl=>{
  const sweep=sl.pct*2*Math.PI;
  x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,radius,angle,angle+sweep);x.closePath();
  x.fillStyle=sl.color;x.fill();x.strokeStyle=BG();x.lineWidth=2;x.stroke();
  const mid=angle+sweep/2;
  const lx=cx+Math.cos(mid)*(radius*0.65);
  const ly=cy+Math.sin(mid)*(radius*0.65);
  x.font='bold 10px sans-serif';x.fillStyle='#fff';x.textAlign='center';
  x.fillText(`${(sl.pct*100).toFixed(0)}%`,lx,ly+4);
  angle+=sweep;
});
// limit line at 5% — conceptual ring
x.beginPath();x.arc(cx,cy,radius*0.22,0,Math.PI*2);x.strokeStyle=RED;x.lineWidth=2;x.setLineDash([4,3]);x.stroke();x.setLineDash([]);
// legend
x.font='10px sans-serif';x.textAlign='left';let ly=pad.t+5;
slices.forEach(sl=>{
  x.fillStyle=sl.color;x.fillRect(w<440?12:pad.l,ly,10,10);
  x.fillStyle=MUTED();x.fillText(sl.name,(w<440?12:pad.l)+14,ly+9);
  ly+=16;
});
x.fillStyle=RED;x.font='bold 11px sans-serif';
x.textAlign='center';x.fillText('Dashed circle: 5%, a limit for one name',w/2,h-10);x.textAlign='left';
};

/* ═══════════════════════════════════════
   16 — Options Hedging
   ═══════════════════════════════════════ */
DRAWS['options-hedging']=function(){
const s=setupCanvas('cvs-options-hedging');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="putStrike"]');
const K=ctrl?+ctrl.value:95;
const pad={l:44,r:20,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// Black–Scholes put for half a year at 23.5% volatility and no interest: the 90 put costs 2.5, as in the worked example
const cdf=z=>{const t=1/(1+0.2316419*Math.abs(z)),q=gaussian(z,0,1)*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>0?1-q:q;};
const sd=0.235*Math.sqrt(0.5),d1=Math.log(100/K)/sd+sd/2,premium=K*cdf(sd-d1)-100*cdf(-d1);
const toX=p=>pad.l+(p-70)/60*pw,toY=v=>pad.t+ph/2-v/34*ph/2;
x.font='10px sans-serif';x.textAlign='right';x.fillStyle=MUTED();
[-30,-15,0,15,30].forEach(v=>{x.beginPath();x.moveTo(pad.l,toY(v));x.lineTo(pad.l+pw,toY(v));x.strokeStyle=v?BORDER():MUTED();x.lineWidth=v?0.5:1;x.stroke();x.fillText((v>0?'+':v<0?'−':'')+Math.abs(v),pad.l-6,toY(v)+3);});
x.beginPath();x.moveTo(toX(70),toY(-30));x.lineTo(toX(130),toY(30));
x.strokeStyle=BLUE;x.lineWidth=1.5;x.setLineDash([4,3]);x.stroke();x.setLineDash([]);
const floor=K-100-premium;
x.beginPath();x.moveTo(toX(70),toY(floor));x.lineTo(toX(K),toY(floor));x.lineTo(toX(130),toY(30-premium));
x.strokeStyle=GREEN;x.lineWidth=2.5;x.stroke();
x.beginPath();x.moveTo(toX(K),pad.t);x.lineTo(toX(K),pad.t+ph);
x.strokeStyle=RED+'60';x.lineWidth=1;x.setLineDash([3,3]);x.stroke();x.setLineDash([]);
x.font='11px sans-serif';x.textAlign='left';
x.fillStyle=BLUE;textOver(x,'Stock only',pad.l+10,pad.t+12);
x.fillStyle=GREEN;textOver(x,`Stock + ${K} put: costs ${premium.toFixed(1)}, never worse than −${(-floor).toFixed(1)}`,pad.l+10,pad.t+28);
x.fillStyle=MUTED();x.font='10px sans-serif';x.textAlign='center';
[70,80,90,100,110,120,130].forEach(p=>x.fillText(p,toX(p),pad.t+ph+16));
x.fillText('Stock price at expiry (bought at 100)',pad.l+pw/2,h-8);x.textAlign='left';
if(ctrl)ctrl.oninput=()=>DRAWS['options-hedging']();
};

/* ═══════════════════════════════════════
   17 — Stop Losses
   ═══════════════════════════════════════ */
DRAWS['stop-losses']=function(){
const s=setupCanvas('cvs-stop-losses');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="atrMult"]');
const mult=(ctrl?+ctrl.value:20)/10;
const pad={l:44,r:20,t:20,b:36};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// daily highs, lows and closes from sixteen small moves a day; 14 days before the purchase feed the first ATR
const N=74,rand=seededNormal(1934),days=[];let p=100;
for(let d=0;d<N;d++){
  let hi=p,lo=p;const drift=d<50?0.045:-0.075;
  for(let k=0;k<16;k++){p+=drift/2+rand()*0.42;hi=Math.max(hi,p);lo=Math.min(lo,p);}
  days.push({hi,lo,c:p});
}
const tr=days.map((d,i)=>i?Math.max(d.hi,days[i-1].c)-Math.min(d.lo,days[i-1].c):d.hi-d.lo);
const atr=i=>tr.slice(i-13,i+1).reduce((a,b)=>a+b,0)/14;
// the stop follows the highest close up and never moves down; the first close under it ends the trade
const START=14,stops=[];let high=0,stop=0,exit=-1;
for(let i=START;i<N;i++){
  if(i>START&&days[i].c<stop){exit=i;break;}
  high=Math.max(high,days[i].c);stop=Math.max(stop,high-mult*atr(i));stops.push(stop);
}
const shown=days.slice(START),end=exit<0?N-1:exit;
const maxP=Math.max(...shown.map(d=>d.c))+1,minP=Math.min(...shown.map(d=>d.c),stops[0])-1;
const toX=i=>pad.l+(i-START)/(N-1-START)*pw,toY=v=>pad.t+(maxP-v)/(maxP-minP)*ph;
const line=(a,b)=>{x.beginPath();for(let i=a;i<=b;i++)i===a?x.moveTo(toX(i),toY(days[i].c)):x.lineTo(toX(i),toY(days[i].c));};
x.save();x.globalAlpha=0.35;line(end,N-1);x.strokeStyle=ACCENT();x.lineWidth=1.5;x.stroke();x.restore();
line(START,end);x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
x.beginPath();stops.forEach((v,i)=>{i===0?x.moveTo(toX(START),toY(v)):x.lineTo(toX(START+i),toY(v));});
if(exit>0)x.lineTo(toX(exit),toY(stops[stops.length-1]));
x.strokeStyle=RED;x.lineWidth=1.5;x.setLineDash([4,3]);x.stroke();x.setLineDash([]);
const buy=days[START].c,pct=v=>{const r=(v/buy-1)*100;return (r<0?'−':'+')+Math.abs(r).toFixed(1)+'%';};
x.beginPath();x.arc(toX(START),toY(buy),4,0,Math.PI*2);x.fillStyle=GREEN;x.fill();
if(exit>0){x.beginPath();x.arc(toX(exit),toY(days[exit].c),5,0,Math.PI*2);x.fillStyle=RED;x.fill();}
x.font='11px sans-serif';x.textAlign='left';
x.fillStyle=ACCENT();textOver(x,'Closing price',pad.l+5,pad.t);
x.fillStyle=RED;textOver(x,`Trailing stop, ${mult.toFixed(1)} × ATR under the highest close`,pad.l+5,pad.t+16);
x.fillStyle=MUTED();x.font='10px sans-serif';
x.fillText(exit>0?`Sold on day ${exit-START} at ${pct(days[exit].c)}. Held to day ${N-1-START}: ${pct(days[N-1].c)}`:`Never sold. Day ${N-1-START}: ${pct(days[N-1].c)}`,pad.l,h-10,w-pad.l-6);
if(ctrl)ctrl.oninput=()=>DRAWS['stop-losses']();
};

/* ═══════════════════════════════════════
   18 — Pairs Trading
   ═══════════════════════════════════════ */
DRAWS['pairs-trading']=function(){
const s=setupCanvas('cvs-pairs-trading');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="pairsZ"]');
const entryZ=(ctrl?+ctrl.value:20)/10;
const pad={l:44,r:20,t:24,b:36};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// a mean-reverting spread, in standard deviations from its own mean
const N=160,rand=seededNormal(8),raw=[0];
for(let i=1;i<N;i++)raw.push(raw[i-1]*0.88+rand());
const mean=raw.reduce((a,b)=>a+b,0)/N,sd=Math.sqrt(raw.reduce((a,b)=>a+(b-mean)**2,0)/N),z=raw.map(v=>(v-mean)/sd);
const maxS=Math.max(3.2,...z.map(Math.abs))*1.05;
const toX=i=>pad.l+i/(N-1)*pw,toY=v=>pad.t+ph/2-v/maxS*ph/2;
x.fillStyle=GREEN+'18';x.fillRect(pad.l,toY(0.5),pw,toY(-0.5)-toY(0.5));
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';
[-3,-2,-1,0,1,2,3].forEach(v=>x.fillText(v<0?'−'+-v:v,pad.l-6,toY(v)+3));
x.beginPath();x.moveTo(pad.l,toY(0));x.lineTo(pad.l+pw,toY(0));x.strokeStyle=BORDER();x.lineWidth=1;x.stroke();
[entryZ,-entryZ].forEach(v=>{x.beginPath();x.moveTo(pad.l,toY(v));x.lineTo(pad.l+pw,toY(v));x.strokeStyle=RED+'80';x.lineWidth=1;x.setLineDash([4,3]);x.stroke();x.setLineDash([]);});
x.beginPath();z.forEach((v,i)=>{i===0?x.moveTo(toX(i),toY(v)):x.lineTo(toX(i),toY(v));});
x.strokeStyle=BLUE;x.lineWidth=1.5;x.stroke();
// in beyond the entry level, out again inside ±0.5
let side=0,from=0,trades=0;
z.forEach((v,i)=>{
  if(!side&&i&&Math.abs(v)>=entryZ){side=Math.sign(v);from=i;trades++;x.beginPath();x.arc(toX(i),toY(v),4,0,Math.PI*2);x.fillStyle=RED;x.fill();}
  else if(side&&(v*side<0.5||i===N-1)){
    x.fillStyle=ORANGE+'22';x.fillRect(toX(from),pad.t,toX(i)-toX(from),ph);
    if(v*side<0.5){x.beginPath();x.arc(toX(i),toY(v),4,0,Math.PI*2);x.fillStyle=GREEN;x.fill();}
    side=0;
  }
});
x.font='11px sans-serif';x.textAlign='left';
x.fillStyle=BLUE;textOver(x,w<440?'Spread':'Spread (z-score)',pad.l+2,14);
x.textAlign='right';x.fillStyle=RED;textOver(x,`In at ±${entryZ.toFixed(1)}`,w-pad.r-96,14);
x.fillStyle=GREEN;textOver(x,'Out inside ±0.5',w-pad.r,14);
x.textAlign='left';x.fillStyle=MUTED();x.font='10px sans-serif';
x.fillText(`${trades} ${trades===1?'trade':'trades'} in ${N} days. Above the line: sell the spread. Below: buy it.`,pad.l,h-10,w-pad.l-6);
if(ctrl)ctrl.oninput=()=>DRAWS['pairs-trading']();
};

/* ═══════════════════════════════════════
   19 — Portfolio Insurance
   ═══════════════════════════════════════ */
DRAWS['portfolio-insurance']=function(){
const s=setupCanvas('cvs-portfolio-insurance');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="cppiMult"]');
const m=ctrl?+ctrl.value:4;
const pad={l:44,r:20,t:24,b:44};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// the same shares for every m: a rise, a slow fall, one day of −20%, a recovery
const N=120,GAP=80,floor=80,rand=seededNormal(5);
const rets=Array.from({length:N},(_,i)=>i===GAP?-0.2:(i<35?0.003:i<GAP?-0.0062:0.0075)+rand()*0.008);
let shares=100,value=100;const risky=[100],curve=[100];let min=100;
rets.forEach(r=>{
  const exposure=Math.min(Math.max(m*(value-floor),0),value);
  value+=exposure*r;shares*=1+r;min=Math.min(min,value);curve.push(value);risky.push(shares);
});
const maxV=Math.max(...risky,...curve)*1.03,minV=Math.min(...risky)*0.97;
const toX=i=>pad.l+i/N*pw,toY=v=>pad.t+ph-(v-minV)/(maxV-minV)*ph;
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';
for(let v=Math.ceil(minV/10)*10;v<=maxV;v+=10)x.fillText(v,pad.l-6,toY(v)+3);
x.beginPath();x.moveTo(pad.l,toY(floor));x.lineTo(pad.l+pw,toY(floor));
x.strokeStyle=RED;x.lineWidth=1.5;x.setLineDash([4,4]);x.stroke();x.setLineDash([]);
const line=(c,col,lw)=>{x.beginPath();c.forEach((v,i)=>{i===0?x.moveTo(toX(i),toY(v)):x.lineTo(toX(i),toY(v));});x.strokeStyle=col;x.lineWidth=lw;x.stroke();};
line(risky,MUTED(),1);line(curve,ACCENT(),2.5);
x.font='11px sans-serif';x.textAlign='left';
x.fillStyle=ACCENT();textOver(x,`CPPI, m = ${m}`,pad.l+4,14);
x.fillStyle=MUTED();textOver(x,'Shares alone',pad.l+92,14);
x.fillStyle=RED;textOver(x,'Floor 80',pad.l+4,toY(floor)+14);
x.textAlign='center';x.fillStyle=MUTED();x.font='10px sans-serif';textOver(x,'−20% in one day',toX(GAP),toY(risky[GAP+1])+16);
x.textAlign='left';
x.fillText(`A one-day fall over 1/m = ${(100/m).toFixed(m%2&&m!==5?1:0)}% can break the floor. ${min<floor?'It did: '+min.toFixed(1):'Lowest: '+min.toFixed(1)}. End: ${value.toFixed(1)}`,10,h-10,w-20);
if(ctrl)ctrl.oninput=()=>DRAWS['portfolio-insurance']();
};

/* ═══════════════════════════════════════
   20 — Currency Hedging
   ═══════════════════════════════════════ */
DRAWS['currency-hedging']=function(){
const s=setupCanvas('cvs-currency-hedging');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="hedgeRatio"]');
const ratio=(ctrl?+ctrl.value:50)/100;
const pad={l:60,r:20,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const N=60;
let rng=20;function rand(){rng=(rng*1103515245+12345)&0x7fffffff;return(rng/0x7fffffff-0.5)*2;}
// local equity return + fx return
const localReturns=[],fxReturns=[];
for(let i=0;i<N;i++){localReturns.push(rand()*0.015+0.001);fxReturns.push(rand()*0.01);}
// cumulative returns
function cumulate(rets,hedge){let eq=100;const c=[eq];rets.forEach((r,i)=>{eq*=(1+r+(1-hedge)*fxReturns[i]);c.push(eq);});return c;}
const unhedged=cumulate(localReturns,0);
const hedged=cumulate(localReturns,ratio);
const full=cumulate(localReturns,1);
const allVals=[...unhedged,...hedged,...full];
const maxV=Math.max(...allVals)*1.05,minV=Math.min(...allVals)*0.95;
const toX=i=>pad.l+i/N*pw;
const toY=v=>pad.t+ph-(v-minV)/(maxV-minV)*ph;
// lines
[[unhedged,BLUE+'80','Unhedged',true],[hedged,ACCENT(),'Hedged '+Math.round(ratio*100)+'%',false],[full,GREEN+'80','Fully hedged',true]].forEach(([data,color,label,dashed])=>{
  x.beginPath();data.forEach((v,i)=>{i===0?x.moveTo(toX(i),toY(v)):x.lineTo(toX(i),toY(v));});
  x.strokeStyle=color;x.lineWidth=dashed?1.5:2.5;if(dashed){x.setLineDash([4,3]);x.stroke();x.setLineDash([]);}else x.stroke();
});
// legend
x.font='11px sans-serif';x.textAlign='left';
x.fillStyle=BLUE;x.fillText('Unhedged',pad.l+5,pad.t+15);
x.fillStyle=ACCENT();x.fillText(`${Math.round(ratio*100)}% hedged`,pad.l+5,pad.t+30);
x.fillStyle=GREEN;x.fillText('Fully hedged',pad.l+5,pad.t+45);
x.fillStyle=MUTED();x.font='10px sans-serif';x.textAlign='center';x.fillText('Time →',pad.l+pw/2,h-8);
if(ctrl)ctrl.oninput=()=>DRAWS['currency-hedging']();
};

/* ═══════════════════════════════════════
   21 — Return Attribution
   ═══════════════════════════════════════ */
DRAWS['return-attribution']=function(){
const s=setupCanvas('cvs-return-attribution');if(!s)return;const{x,w,h}=s;
const pad={l:100,r:30,t:30,b:30};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const effects=[{name:'Allocation',val:0.45,color:BLUE},{name:'Selection',val:0.30,color:GREEN},{name:'Interaction',val:0.10,color:ORANGE},{name:'Total Active',val:0.85,color:ACCENT()}];
const maxVal=1;const barH=ph/effects.length*0.6;
effects.forEach((e,i)=>{
  const y=pad.t+i*(ph/effects.length)+ph/effects.length*0.2;
  const bw=e.val/maxVal*pw*0.8;
  x.fillStyle=e.color+'cc';
  roundRect(x,pad.l,y,bw,barH,4);x.fill();
  x.font='11px sans-serif';x.textAlign='right';x.fillStyle=MUTED();
  x.fillText(e.name,pad.l-8,y+barH/2+4);
  x.textAlign='left';x.fillStyle=e.color;
  x.fillText(`+${(e.val).toFixed(2)}%`,pad.l+bw+6,y+barH/2+4);
});
x.textAlign='left';
};

/* ═══════════════════════════════════════
   22 — Benchmark Tracking
   ═══════════════════════════════════════ */
DRAWS['benchmark-tracking']=function(){
const s=setupCanvas('cvs-benchmark-tracking');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="activeShare"]');
const as=(ctrl?+ctrl.value:50)/100;
const pad={l:60,r:20,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
const N=80;
let rng=22;function rand(){rng=(rng*1103515245+12345)&0x7fffffff;return(rng/0x7fffffff-0.5)*2;}
let bmk=100,port=100;const bCurve=[bmk],pCurve=[port];
for(let i=0;i<N;i++){
  const mr=rand()*0.012+0.0005;
  bmk*=(1+mr);bCurve.push(bmk);
  port*=(1+mr+rand()*as*0.008);pCurve.push(port);
}
const allV=[...bCurve,...pCurve];
const maxV=Math.max(...allV)*1.02,minV=Math.min(...allV)*0.98;
const toX=i=>pad.l+i/N*pw;
const toY=v=>pad.t+ph-(v-minV)/(maxV-minV)*ph;
// benchmark
x.beginPath();bCurve.forEach((v,i)=>{i===0?x.moveTo(toX(i),toY(v)):x.lineTo(toX(i),toY(v));});
x.strokeStyle=BLUE;x.lineWidth=2;x.stroke();
// portfolio
x.beginPath();pCurve.forEach((v,i)=>{i===0?x.moveTo(toX(i),toY(v)):x.lineTo(toX(i),toY(v));});
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// TE
const diffs=[];for(let i=1;i<=N;i++){diffs.push((pCurve[i]/pCurve[i-1])-(bCurve[i]/bCurve[i-1]));}
const teAnn=(Math.sqrt(diffs.reduce((s,d)=>s+d*d,0)/diffs.length)*Math.sqrt(252)*100).toFixed(2);
x.font='11px sans-serif';x.fillStyle=BLUE;x.textAlign='left';
x.fillText('Benchmark',pad.l+5,pad.t+15);
x.fillStyle=ACCENT();x.fillText('Portfolio',pad.l+5,pad.t+30);
x.fillStyle=MUTED();x.fillText(`TE ≈ ${teAnn}% | Active Share: ${Math.round(as*100)}%`,pad.l+5,h-12);
if(ctrl)ctrl.oninput=()=>DRAWS['benchmark-tracking']();
};

/* ═══════════════════════════════════════
   23 — Alpha Generation
   ═══════════════════════════════════════ */
DRAWS['alpha-generation']=function(){
const s=setupCanvas('cvs-alpha-generation');if(!s)return;const{x,w,h}=s;
const pad={l:60,r:20,t:20,b:50};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// scatter: factor return vs portfolio excess return
let rng=31;function rand(){rng=(rng*1103515245+12345)&0x7fffffff;return(rng/0x7fffffff-0.5)*2;}
const pts=[];const alpha=0.3;const beta=0.9;
for(let i=0;i<50;i++){const fm=rand()*4;const rp=alpha+beta*fm+rand()*1.5;pts.push({fm,rp});}
const maxX=6,minX=-6,maxY=8,minY=-8;
const toX=v=>pad.l+(v-minX)/(maxX-minX)*pw;
const toY=v=>pad.t+ph-(v-minY)/(maxY-minY)*ph;
// axes
x.strokeStyle=BORDER();x.lineWidth=1;
x.beginPath();x.moveTo(toX(0),pad.t);x.lineTo(toX(0),pad.t+ph);x.stroke();
x.beginPath();x.moveTo(pad.l,toY(0));x.lineTo(pad.l+pw,toY(0));x.stroke();
// regression line
x.beginPath();x.moveTo(toX(minX),toY(alpha+beta*minX));x.lineTo(toX(maxX),toY(alpha+beta*maxX));
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// points
pts.forEach(p=>{
  x.beginPath();x.arc(toX(p.fm),toY(p.rp),3,0,Math.PI*2);x.fillStyle=BLUE+'80';x.fill();
});
// alpha intercept
x.beginPath();x.arc(toX(0),toY(alpha),5,0,Math.PI*2);x.fillStyle=GREEN;x.fill();
x.font='bold 11px sans-serif';x.fillStyle=GREEN;x.textAlign='left';
textOver(x, `α = +${alpha.toFixed(1)}%`,toX(0)+8,toY(alpha)-6);
x.fillStyle=MUTED();x.font='10px sans-serif';x.textAlign='center';
x.fillText('Factor Return →',pad.l+pw/2,h-8);
x.save();x.translate(14,pad.t+ph/2);x.rotate(-Math.PI/2);x.fillText('Portfolio Excess Return',0,0);x.restore();
};

/* ═══════════════════════════════════════
   24 — Risk-Adjusted Performance
   ═══════════════════════════════════════ */
DRAWS['risk-adjusted-perf']=function(){
const s=setupCanvas('cvs-risk-adjusted-perf');if(!s)return;const{x,w,h}=s;
const pad={l:76,r:50,t:20,b:44};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// the twelve months of the worked example, a 3% risk-free rate
const r=[2.1,-1.0,3.2,0.5,-2.5,1.8,0.9,-0.4,2.6,-1.6,1.4,0.7].map(v=>v/100),ex=r.map(v=>v-0.0025);
const mean=ex.reduce((a,b)=>a+b,0)/12,sd=Math.sqrt(ex.reduce((a,b)=>a+(b-mean)**2,0)/11);
const down=Math.sqrt(ex.reduce((a,b)=>a+Math.min(b,0)**2,0)/12);
let wealth=1,peak=1,mdd=0;r.forEach(v=>{wealth*=1+v;peak=Math.max(peak,wealth);mdd=Math.max(mdd,1-wealth/peak);});
const ratios=[{name:'Sharpe',per:'return per unit of all swings',val:mean/sd*Math.sqrt(12),color:BLUE},{name:'Sortino',per:'return per unit of downward swings',val:mean/down*Math.sqrt(12),color:GREEN},{name:'Calmar',per:'return over the worst fall',val:(wealth-1)/mdd,color:ORANGE}];
const maxVal=Math.max(...ratios.map(q=>q.val)),barH=ph/ratios.length*0.4;
ratios.forEach((q,i)=>{
  const y=pad.t+(i+0.1)*ph/ratios.length,bw=q.val/maxVal*pw;
  x.fillStyle=q.color+'cc';roundRect(x,pad.l,y,bw,barH,4);x.fill();
  x.font='11px sans-serif';x.textAlign='right';x.fillStyle=MUTED();x.fillText(q.name,pad.l-8,y+barH/2+4);
  x.textAlign='left';x.fillStyle=q.color;x.font='bold 11px sans-serif';x.fillText(q.val.toFixed(2),pad.l+bw+6,y+barH/2+4);
  x.font='10px sans-serif';x.fillStyle=MUTED();x.fillText(q.per,pad.l,y+barH+13);
});
x.fillText('The twelve months of the worked example. Three scales, so compare funds, not bars.',10,h-10,w-20);
};

/* ═══════════════════════════════════════
   25 — Drawdown Analysis
   ═══════════════════════════════════════ */
DRAWS['drawdown-analysis']=function(){
const s=setupCanvas('cvs-drawdown-analysis');if(!s)return;const{x,w,h}=s;
const ctrl=document.querySelector('[data-ctrl="ddVol"]');
const vol=(ctrl?+ctrl.value:15)/100;
const pad={l:50,r:20,t:20,b:36};
const pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
// a year of days with this volatility: the same luck wherever the slider stands
const N=252,rand=seededNormal(139);
const eq=[100],dd=[0];let peak=100;
for(let i=0;i<N;i++){eq.push(eq[i]*(1+rand()*vol/Math.sqrt(252)+0.0004));peak=Math.max(peak,eq[i+1]);dd.push(eq[i+1]/peak-1);}
const minDD=Math.min(...dd),trough=dd.indexOf(minDD);
const toX=i=>pad.l+i/N*pw;
const eqH=ph*0.52,maxEq=Math.max(...eq),minEq=Math.min(...eq);
const toYeq=v=>pad.t+eqH-(v-minEq)/(maxEq-minEq)*eqH;
// the line of the highest value so far, which the fall is measured from
let top=0;x.beginPath();eq.forEach((v,i)=>{top=Math.max(top,v);i===0?x.moveTo(toX(i),toYeq(top)):x.lineTo(toX(i),toYeq(top));});
x.strokeStyle=MUTED();x.lineWidth=1;x.setLineDash([3,3]);x.stroke();x.setLineDash([]);
x.beginPath();eq.forEach((v,i)=>{i===0?x.moveTo(toX(i),toYeq(v)):x.lineTo(toX(i),toYeq(v));});
x.strokeStyle=ACCENT();x.lineWidth=2;x.stroke();
// how far below that line: zero at the top, the worst fall at the bottom
const ddTop=pad.t+eqH+24,ddH=ph-eqH-24;
const toYdd=v=>ddTop+v/minDD*ddH;
x.beginPath();x.moveTo(toX(0),toYdd(0));dd.forEach((v,i)=>x.lineTo(toX(i),toYdd(v)));x.lineTo(toX(N),toYdd(0));x.closePath();x.fillStyle=RED+'30';x.fill();
x.beginPath();dd.forEach((v,i)=>{i===0?x.moveTo(toX(i),toYdd(v)):x.lineTo(toX(i),toYdd(v));});x.strokeStyle=RED;x.lineWidth=1.5;x.stroke();
x.beginPath();x.moveTo(pad.l,ddTop);x.lineTo(pad.l+pw,ddTop);x.strokeStyle=BORDER();x.lineWidth=1;x.stroke();
x.beginPath();x.arc(toX(trough),toYdd(minDD),4,0,Math.PI*2);x.fillStyle=RED;x.fill();
const mdd='−'+(-minDD*100).toFixed(1)+'%';
x.font='10px sans-serif';x.fillStyle=MUTED();x.textAlign='right';
x.fillText('0%',pad.l-6,ddTop+4);x.fillText(mdd,pad.l-6,ddTop+ddH+3);x.fillText(maxEq.toFixed(0),pad.l-6,pad.t+4);x.fillText(minEq.toFixed(0),pad.l-6,pad.t+eqH+3);
x.font='bold 11px sans-serif';x.fillStyle=ACCENT();x.textAlign='left';textOver(x,'Equity curve, and its highest value so far',pad.l+5,12);
x.fillStyle=RED;textOver(x,`Drawdown. Maximum: ${mdd}`,pad.l+5,ddTop-7);
x.fillStyle=MUTED();x.font='10px sans-serif';x.textAlign='center';x.fillText('One year of trading days →',pad.l+pw/2,h-10);x.textAlign='left';
if(ctrl)ctrl.oninput=()=>DRAWS['drawdown-analysis']();
};

/* ── VaR Playground ── */
window.updateVaRPlayground = function() {
  const portfolio = +document.getElementById('varPortfolio').value;
  const vol = +document.getElementById('varVol').value;
  const conf = +document.getElementById('varConfPg').value;

  document.getElementById('varPortV').textContent = portfolio >= 1000000 ? '$' + (portfolio/1000000) + 'M' : '$' + (portfolio/1000) + 'K';
  document.getElementById('varVolV').textContent = vol + '%';
  document.getElementById('varConfV').textContent = conf + '%';

  // Z-scores for common confidence levels
  const zScores = {90:1.282, 91:1.341, 92:1.405, 93:1.476, 94:1.555, 95:1.645, 96:1.751, 97:1.881, 98:2.054, 99:2.326};
  const z = zScores[conf] || 1.645;
  const dailyVol = (vol / 100) / Math.sqrt(252);
  const var1d = portfolio * z * dailyVol;
  const var10d = var1d * Math.sqrt(10);

  const fmt = function(n) { return n >= 1000000 ? '$' + (n/1000000).toFixed(2) + 'M' : '$' + (n/1000).toFixed(1) + 'K'; };

  document.getElementById('varResult').innerHTML =
    '<strong>Parametric VaR (' + conf + '% confidence)</strong><br>' +
    '1-day VaR: <strong>' + fmt(var1d) + '</strong> — ' + (100 - conf) + '% of days lose more<br>' +
    '10-day VaR: <strong>' + fmt(var10d) + '</strong> — the 1-day figure × √10<br>' +
    '<span style="opacity:0.7">Daily vol: ' + (dailyVol * 100).toFixed(2) + '% | z-score: ' + z.toFixed(3) + '</span>';
};
