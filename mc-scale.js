/* mc-scale.js v1.0 — échelle curseur verticale d'un barème MultiConvert (même fichier dans MultiConvert et SuiviProf, à charger après mc-core.js).
   La meilleure performance est en haut ; les seuils de la table sont gradués avec leur note (couleur du rouge au vert).
   API : MCS.scale(modèle, table)  table = 'T' | 'G' | 'F' | 'A'  → échelle {R, lo, hi, st, top, sur} ou null
         MCS.html(modèle, échelle, x, note) → balisage (élément .mcs-track à lier avec MCS.bind)
         MCS.bind(élémentTrack, échelle, {get:()=>x, live:x=>…, commit:x=>…, next:()=>…})  souris / doigt / clavier (flèches, Pg↑/Pg↓, Entrée)
         MCS.move(élémentTrack, modèle, échelle, x, note) déplace le curseur sans redessiner ; MCS.busy() : glissement en cours. */
(function(){
const N=MC.N;
function niceStep(v){const p=10**Math.floor(Math.log10(v||1)),f=v/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p}
function scale(m,t){if(!m||m.kind!=='bareme'||!t)return null;const b=m.bareme;
 const R=MC.rowsOf(b,t==='A'?'A':t==='T'?'':t,t==='A').map(r=>[N(r[0]),N(r[1])]).filter(r=>r[0]!=null&&r[1]!=null).sort((a,c)=>a[0]-c[0]);
 if(!R.length)return null;let lo=R[0][0],hi=R[R.length-1][0];if(hi===lo){lo-=1;hi+=1}const pad=(hi-lo)*.07;lo-=pad;hi+=pad;if(R[0][0]>=0&&lo<0)lo=0;
 const ints=R.every(r=>Number.isInteger(r[0]));let st=Math.max(b.in==='temps'?0.1:0.01,niceStep((hi-lo)/320));if(ints&&b.in!=='temps'&&st<1&&hi-lo<=320)st=1;
 lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;return{R,lo,hi,st,top:b.dir==='min'?'lo':'hi',sur:N(b.sur)||20}}
const frac=(S,x)=>{const f=(x-S.lo)/(S.hi-S.lo);return Math.max(0,Math.min(1,S.top==='hi'?1-f:f))};
const val=(S,f)=>{f=Math.max(0,Math.min(1,f));const x=S.top==='hi'?S.hi-f*(S.hi-S.lo):S.lo+f*(S.hi-S.lo);return Math.round(Math.round(x/S.st)*S.st*1000)/1000};
const snap=(S,x)=>Math.round(Math.min(S.hi,Math.max(S.lo,Math.round(x/S.st)*S.st))*1000)/1000;
const noteCol=(y,sur)=>`hsl(${Math.round(Math.max(0,Math.min(1,y/sur))*125)} 78% 55%)`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short=(m,y)=>y==null?'':MC.fmt(m,y).replace(/ \/.*/,'');
function html(m,S,x,y){css();if(!S)return'<p class="mcs-empty">Table du barème vide pour cet élève.</p>';const b=m.bareme;let last=-99;
 const marks=S.R.slice().sort((a,c)=>frac(S,a[0])-frac(S,c[0])).map(r=>{const p=frac(S,r[0])*100,show=p-last>=4.2;if(show)last=p;
  return `<div class="mcs-mk${show?'':' mcs-h'}" style="top:${p.toFixed(2)}%"><span class="mcs-p">${esc(MC.fmtIn(b.in,r[0]))}</span><i style="background:${noteCol(r[1],S.sur)}"></i><span class="mcs-n" style="color:${noteCol(r[1],S.sur)}">${esc(String(r[1]).replace('.',','))}</span></div>`}).join('');
 const f=x==null?null:frac(S,x);
 return `<div class="mcs"><div class="mcs-cap">▲ meilleure performance</div>
  <div class="mcs-track" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Performance de l'élève" aria-valuemin="${S.lo}" aria-valuemax="${S.hi}" ${x!=null?`aria-valuenow="${x}" aria-valuetext="${esc(MC.fmtIn(b.in,x))}"`:''}>
   <div class="mcs-fill"></div>${marks}
   <div class="mcs-needle" ${f==null?'hidden':''} style="top:${f==null?50:(f*100).toFixed(2)}%"><span class="mcs-np">${x!=null?esc(MC.fmtIn(b.in,x)):''}</span><b class="mcs-nk"></b><span class="mcs-nn">${esc(short(m,y))}</span></div>
  </div><div class="mcs-cap">▼</div></div>`}
function move(tr,m,S,x,y){if(!tr||!S)return;const nd=tr.querySelector('.mcs-needle');if(nd){nd.hidden=x==null;if(x!=null){nd.style.top=(frac(S,x)*100).toFixed(2)+'%';nd.querySelector('.mcs-np').textContent=MC.fmtIn(m.bareme.in,x);nd.querySelector('.mcs-nn').textContent=short(m,y)}}
 if(x!=null){tr.setAttribute('aria-valuenow',x);tr.setAttribute('aria-valuetext',MC.fmtIn(m.bareme.in,x))}}
let busy=false;
function bind(tr,S,o){if(!tr||!S||tr._mcs)return;tr._mcs=1;let dr=null,kx=null,kt=null;
 const at=y=>{const b=tr.getBoundingClientRect();return val(S,(y-b.top)/b.height)};
 tr.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();try{tr.setPointerCapture(e.pointerId)}catch(_){}busy=true;dr=at(e.clientY);o.live(dr);tr.focus({preventScroll:true})});
 tr.addEventListener('pointermove',e=>{if(dr==null)return;dr=at(e.clientY);o.live(dr)});
 const end=()=>{if(dr==null)return;const x=dr;dr=null;busy=false;o.commit(x)};
 tr.addEventListener('pointerup',end);tr.addEventListener('pointercancel',end);tr.addEventListener('lostpointercapture',end);
 tr.addEventListener('keydown',e=>{const up=S.top==='hi'?1:-1,mul=e.key==='PageUp'||e.key==='PageDown'?10:1;let d=0;
  if(e.key==='ArrowUp'||e.key==='PageUp')d=up*mul;else if(e.key==='ArrowDown'||e.key==='PageDown')d=-up*mul;
  else if(e.key==='Enter'){e.preventDefault();if(kt){clearTimeout(kt);kt=null;o.commit(kx)}o.next&&o.next();return}else return;
  e.preventDefault();const x0=kx!=null?kx:(o.get()!=null?o.get():(S.lo+S.hi)/2);kx=snap(S,x0+d*S.st);o.live(kx);clearTimeout(kt);kt=setTimeout(()=>{kt=null;const x=kx;kx=null;o.commit(x)},450)})}
function css(){if(document.getElementById('mcs-css'))return;const st=document.createElement('style');st.id='mcs-css';st.textContent=`
.mcs{display:grid;gap:2px;user-select:none;-webkit-user-select:none;color:#eef3ff}
.mcs-cap{font-size:.64rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:rgba(238,243,255,.62);text-align:center}
.mcs-track{position:relative;height:clamp(340px,60vh,560px);margin:16px 0;cursor:ns-resize;touch-action:none;border-radius:12px;outline-offset:8px}
.mcs-fill{position:absolute;left:50%;top:-8px;bottom:-8px;width:16px;transform:translateX(-50%);border-radius:8px;background:linear-gradient(180deg,hsl(125 70% 46%),hsl(62 85% 52%) 50%,hsl(2 75% 56%));box-shadow:inset 0 0 0 1px rgba(255,255,255,.25),0 0 18px rgba(0,0,0,.35)}
.mcs-mk{position:absolute;left:0;right:0;height:0;display:grid;grid-template-columns:minmax(0,1fr) 30px minmax(0,1fr);align-items:center;column-gap:8px;pointer-events:none}
.mcs-mk i{height:3px;width:30px;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.35)}
.mcs-p{text-align:right;font:600 14px/1 'Barlow Condensed','Arial Narrow',Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcs-n{font:700 17px/1 'Barlow Condensed','Arial Narrow',Arial,sans-serif}
.mcs-h .mcs-p,.mcs-h .mcs-n{visibility:hidden}
.mcs-needle{position:absolute;left:-6px;right:-6px;height:0;display:grid;grid-template-columns:minmax(0,1fr) 40px minmax(0,1fr);align-items:center;column-gap:4px;pointer-events:none;z-index:2}
.mcs-nk{width:40px;height:40px;border-radius:50%;background:#fff;border:5px solid #3d8bff;box-shadow:0 0 0 4px rgba(61,139,255,.3),0 6px 16px rgba(0,0,0,.55)}
.mcs-np{justify-self:end;background:#3d8bff;color:#fff;font:700 17px/1.2 'Barlow Condensed','Arial Narrow',Arial,sans-serif;padding:3px 9px;border-radius:9px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45)}
.mcs-nn{justify-self:start;background:linear-gradient(135deg,#ffe14a,#ffb300);color:#0a1428;font:700 19px/1.2 'Barlow Condensed','Arial Narrow',Arial,sans-serif;padding:3px 9px;border-radius:9px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45)}
.mcs-np:empty,.mcs-nn:empty{display:none}
.mcs-track:focus-visible .mcs-nk{border-color:#ffcc1a}
.mcs-empty{color:#ffe58a;font-weight:700}
@media(max-width:600px){.mcs-p{font-size:12.5px}.mcs-n{font-size:15px}.mcs-np{font-size:15px;padding:2px 6px}.mcs-nn{font-size:16px;padding:2px 6px}}`;document.head.appendChild(st)}
window.MCS={scale,html,bind,move,frac,val,snap,noteCol,busy:()=>busy,css};
})();
