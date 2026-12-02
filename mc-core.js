/* mc-core.js v1.1 — moteur de conversion partagé par MultiConvert et SuiviProf (même fichier dans les deux applis).
   Un modèle = objet JSON :
     {v:1, id, nom, desc, kind:'preset'|'bareme', preset, p:{paramètres}, in:'temps'|'distance'|'vitesse'|'nombre', bareme:{...}, maj}
   Valeurs d'entrée en unités de base : temps en secondes, distance en mètres, vitesse en km/h, nombre sans unité.
   Stockage partagé (même adresse vinztoc.github.io) : localStorage « multiconvert_v1 » = {v:1, maj, list:[modèles]}.
   Barème : rows.T (table unique) ou rows.G / rows.F (bareme.sexe) ; rows.A = barème adapté (bareme.adapte), commun filles et garçons.
   API : MC.apply(modèle, valeur, {sexe, adapte}) → nombre | null ; MC.fmt(modèle, résultat) → texte ; MC.out(modèle) → {u, dec, time, note, sur} ;
         MC.describe(modèle) ; MC.clean(objet) → modèle valide ou null ; MC.list() ; MC.parseT('3:56.2') ; MC.fmtT(236.2). */
(function(){
const KEY='multiconvert_v1';
const N=v=>{if(typeof v==='number')return isFinite(v)?v:null;const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:null};
function parseT(v){if(typeof v==='number')return isFinite(v)?v:null;let s=String(v??'').trim().replace(/[’′]/g,"'").replace(/″/g,'"');if(!s)return null;
 s=s.replace(/\s*(min|mn)\s*/gi,':').replace(/\s*s$/i,'').replace(/'/g,':').replace(/"/g,'.').replace(',','.').replace(/:$/,'');
 const p=s.split(':');if(p.length>3||p.some(x=>x===''||!/^\d+(\.\d+)?$/.test(x)))return null;return p.map(Number).reduce((a,x)=>a*60+x,0)}
function fmtT(sec,dec){if(sec==null||!isFinite(sec))return'';dec=dec??1;const neg=sec<0;sec=Math.abs(sec);let m=Math.floor(sec/60),s=+(sec-m*60).toFixed(dec);if(s>=60){m++;s=0}
 const h=Math.floor(m/60);m%=60;let ss=s.toFixed(dec).replace('.',',');if(dec&&/,0+$/.test(ss))ss=ss.replace(/,0+$/,'');const ip=ss.split(',')[0];if(ip.length<2&&(m||h))ss='0'+ss;
 return(neg?'−':'')+(h?h+'h'+String(m).padStart(2,'0')+':':m?m+':':'')+ss+(m||h?'':' s')}
const IN={temps:{l:'Temps',u:'s',ex:'3:56.2'},distance:{l:'Distance',u:'m',ex:'1450'},vitesse:{l:'Vitesse',u:'km/h',ex:'14,5'},nombre:{l:'Nombre',u:'',ex:'9'}};
const parseIn=(type,v)=>type==='temps'?parseT(v):N(v);
const fmtIn=(type,v)=>v==null?'':type==='temps'?fmtT(v):String(Math.round(v*100)/100).replace('.',',')+(IN[type]?.u?' '+IN[type].u:'');
const UNIT={kmh:'km/h',ms:'m/s'};
const spd=(m,s,u)=>s>0?m/s*(u==='ms'?1:3.6):null;
/* Conversions guidées : paramètres à remplir, pas de formule libre */
const PRESETS={
 t2v:{l:'Temps → vitesse',g:'Course',in:'temps',d:'Temps réalisé sur une distance fixe → vitesse moyenne.',
  ps:[{k:'d',l:'Distance parcourue (m)',v:1000},{k:'u',l:'Unité du résultat',v:'kmh',opt:UNIT}],
  f:(x,p)=>spd(N(p.d),x,p.u),out:p=>({u:UNIT[p.u]||'km/h',dec:2})},
 t2a:{l:'Temps → allure (min/km)',g:'Course',in:'temps',d:'Temps réalisé sur une distance fixe → temps moyen au kilomètre.',
  ps:[{k:'d',l:'Distance parcourue (m)',v:1000}],f:(x,p)=>N(p.d)>0?x/(N(p.d)/1000):null,out:()=>({u:'/km',time:true,dec:0})},
 d2v:{l:'Distance en un temps fixe → vitesse (VMA)',g:'Course',in:'distance',d:'Distance parcourue pendant une durée imposée (test 6 min, Cooper 12 min…) → vitesse moyenne.',
  ps:[{k:'t',l:"Durée de l'épreuve (m:ss)",v:'6:00',time:true},{k:'u',l:'Unité du résultat',v:'kmh',opt:UNIT}],f:(x,p)=>spd(x,parseT(p.t),p.u),out:p=>({u:UNIT[p.u]||'km/h',dec:2})},
 palier:{l:'Palier atteint → vitesse (VMA)',g:'Course',in:'nombre',d:'Dernier palier terminé d\'un test progressif → vitesse de ce palier.',
  ps:[{k:'v0',l:'Vitesse du palier 1 (km/h)',v:8.5},{k:'pas',l:'Augmentation par palier (km/h)',v:0.5}],f:(x,p)=>x>=1?N(p.v0)+(x-1)*N(p.pas):null,out:()=>({u:'km/h',dec:1})},
 v2a:{l:'Vitesse → allure (min/km)',g:'Course',in:'vitesse',d:'Vitesse en km/h → temps au kilomètre.',ps:[],f:x=>x>0?3600/x:null,out:()=>({u:'/km',time:true,dec:0})},
 pvma:{l:'VMA → temps de passage',g:'Course',in:'vitesse',d:'Pour courir une distance à un pourcentage de sa VMA : temps à réaliser.',
  ps:[{k:'pct',l:'Pourcentage de VMA (%)',v:80},{k:'d',l:'Distance (m)',v:400}],f:(x,p)=>{const v=x*N(p.pct)/100;return v>0?N(p.d)/(v/3.6):null},out:()=>({u:'',time:true,dec:0})},
 lin:{l:'Formule simple : a × valeur + b',g:'Général',in:'*',d:'Conversion proportionnelle (points, pourcentage, changement d\'unité…).',
  ps:[{k:'a',l:'Multiplier par (a)',v:1},{k:'b',l:'Puis ajouter (b)',v:0},{k:'u',l:'Unité du résultat',v:'',text:true},{k:'dec',l:'Décimales',v:2}],
  f:(x,p)=>N(p.a)*x+(N(p.b)||0),out:p=>({u:String(p.u||''),dec:Math.max(0,Math.min(4,N(p.dec)??2))})}};
const QUICK=[
 {nom:'Temps 1000 m → vitesse',preset:'t2v',p:{d:1000,u:'kmh'}},
 {nom:'Temps 1000 m → allure',preset:'t2a',p:{d:1000}},
 {nom:'Test 6 min → VMA',preset:'d2v',p:{t:'6:00',u:'kmh'}},
 {nom:'Cooper 12 min → VMA',preset:'d2v',p:{t:'12:00',u:'kmh'}},
 {nom:'Navette 20 m (Luc Léger) → VMA',preset:'palier',p:{v0:8.5,pas:0.5}},
 {nom:'VMA → temps au 400 m à 80 %',preset:'pvma',p:{pct:80,d:400}}];
/* Barème : tableau de seuils performance → note, par palier ou interpolé, éventuellement par sexe ;
   élève en barème adapté (adapt=true, ou sexe='A') : table A si le barème en a une, sinon table normale */
function rowsOf(b,sexe,adapt){if(!b)return[];if((adapt===true||sexe==='A')&&b.adapte&&b.rows?.A?.length)return b.rows.A;if(b.sexe){const k=/^f/i.test(sexe||'')?'F':/^(m|g|h)/i.test(sexe||'')?'G':null;return k?(b.rows?.[k]||[]):[]}return b.rows?.T||[]}
function noteOf(b,x,sexe,adapt){const R=rowsOf(b,sexe,adapt).filter(r=>r&&N(r[0])!=null&&N(r[1])!=null).map(r=>[N(r[0]),N(r[1])]).sort((a,c)=>a[0]-c[0]);if(!R.length||x==null)return null;
 const max=b.dir!=='min';let y;
 if(b.mode==='lin'){if(x<=R[0][0])y=R[0][1];else if(x>=R[R.length-1][0])y=R[R.length-1][1];else{for(let i=0;i<R.length-1;i++){const[a,na]=R[i],[c,nc]=R[i+1];if(x>=a&&x<=c){y=c===a?nc:na+(nc-na)*(x-a)/(c-a);break}}}}
 else{if(max){const hit=R.filter(r=>x>=r[0]);y=hit.length?hit[hit.length-1][1]:0}else{const hit=R.filter(r=>x<=r[0]);y=hit.length?hit[0][1]:0}}
 const st=N(b.pas)||0;if(st>0)y=Math.round(y/st)*st;return Math.max(0,Math.min(N(b.sur)||20,y))}
function out(m){if(!m)return{u:'',dec:2};if(m.kind==='bareme')return{u:'/'+(N(m.bareme?.sur)||20),dec:2,note:true,sur:N(m.bareme?.sur)||20};const P=PRESETS[m.preset];return P?P.out(m.p||{}):{u:'',dec:2}}
function inType(m){if(!m)return'nombre';if(m.kind==='bareme')return IN[m.bareme?.in]?m.bareme.in:'nombre';const P=PRESETS[m.preset];return P&&P.in!=='*'?P.in:(IN[m.in]?m.in:'nombre')}
function apply(m,x,ctx){if(!m)return null;const t=inType(m);x=typeof x==='number'?x:parseIn(t,x);if(x==null||!isFinite(x))return null;let y=null;
 try{if(m.kind==='bareme')y=noteOf(m.bareme,x,ctx&&ctx.sexe,!!(ctx&&ctx.adapte));else{const P=PRESETS[m.preset];y=P?P.f(x,m.p||{}):null}}catch(e){y=null}
 return typeof y==='number'&&isFinite(y)?y:null}
function fmt(m,y){if(y==null||!isFinite(y))return'';const o=out(m);if(o.time)return fmtT(y,o.dec??0)+(o.u?' '+o.u:'');const d=o.dec??2,n=Math.round(y*10**d)/10**d;return n.toLocaleString('fr-FR')+(o.u?(o.u[0]==='/'?' ':' ')+o.u:'')}
function describe(m){if(!m)return'';const t=inType(m);if(m.kind==='bareme'){const b=m.bareme||{};return `${IN[t].l} → note /${N(b.sur)||20} · barème ${b.mode==='lin'?'progressif':'par paliers'}${b.sexe?' · filles / garçons':''}${b.adapte?' · barème adapté':''}`}
 const P=PRESETS[m.preset];if(!P)return'';const o=out(m);return `${IN[t].l}${IN[t].u?' ('+IN[t].u+')':''} → ${P.l.split('→').pop().trim()}${o.u&&!o.time?' ('+o.u+')':''}`}
const str=(v,n)=>String(v??'').slice(0,n);
function clean(o){if(!o||typeof o!=='object')return null;const m={v:1,id:str(o.id||('mc'+Math.random().toString(36).slice(2,9)),40),nom:str(o.nom||'Modèle',80).trim()||'Modèle',desc:str(o.desc,600),maj:N(o.maj)||Date.now(),kind:o.kind==='bareme'?'bareme':'preset'};
 if(m.kind==='preset'){if(!PRESETS[o.preset])return null;m.preset=o.preset;m.p={};for(const q of PRESETS[o.preset].ps){const v=o.p?.[q.k];m.p[q.k]=q.opt?(q.opt[v]?v:q.v):q.text||q.time?str(v??q.v,40):(N(v)??q.v)}if(PRESETS[o.preset].in==='*')m.in=IN[o.in]?o.in:'nombre'}
 else{const b=o.bareme||{};const rows=k=>(Array.isArray(b.rows?.[k])?b.rows[k]:[]).slice(0,200).map(r=>[N(r?.[0]),N(r?.[1])]).filter(r=>r[0]!=null&&r[1]!=null);
  m.bareme={in:IN[b.in]?b.in:'nombre',dir:b.dir==='min'?'min':'max',mode:b.mode==='lin'?'lin':'palier',sur:N(b.sur)||20,pas:N(b.pas)??0.5,sexe:!!b.sexe,adapte:!!b.adapte,rows:{T:rows('T'),F:rows('F'),G:rows('G'),A:b.adapte?rows('A'):[]}}}
 return m}
function list(){try{const j=JSON.parse(localStorage.getItem(KEY)||'null');return j&&Array.isArray(j.list)?j.list.map(clean).filter(Boolean):[]}catch(e){return[]}}
window.MC={KEY,IN,PRESETS,QUICK,UNIT,N,parseT,fmtT,parseIn,fmtIn,apply,fmt,out,inType,describe,clean,list,noteOf,rowsOf};
})();
