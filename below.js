/* Below — code partagé par toutes les pages */
const $=(s,r=document)=>r.querySelector(s);
const CARDS=[['as','As de trèfle'],['bleu','Dos Bicycle bleu'],['rouge','Dos Bicycle rouge'],['p1','Carte perso 1'],['p2','Carte perso 2']];
const FIELDS=[
 ['name','Nom du tour','txt'],
 ['card','Carte qui passe','card'],
 ['ring','Durée du rond (la carte passe dès qu’il est terminé)','num','s',[3,5,8,10],.5,30],
 ['n','Nombre de passages','opt',[['1','1 passage'],['2','2 passages']]],
 ['dir','Sens du 1er passage','opt',[['g','Gauche → droite'],['d','Droite → gauche']]],
 ['dir2','Sens du 2e passage','opt',[['rev','Sens inverse'],['same','Même sens']]],
 ['pass','Vitesse : temps de traversée de la carte','num','s',[1,1.5,2,3],.3,10],
 ['gap','Pause entre les deux passages','num','s',[0,.5,1,2],0,10],
 ['vis','Partie visible de la carte','num','%',[30,40,50,60,70],10,95],
 ['size','Largeur de la carte','num','%',[35,40,46,55,65],20,90],
 ['tilt','Inclinaison','num','°',[-10,0,3,10,15,30,45],-60,60],
 ['rsize','Taille du rond en haut','num','px',[14,18,22,28],8,44]
];
const dflt=i=>({name:'Tour '+(i+1),card:'as',n:'1',dir:'g',dir2:'rev',ring:5,pass:1.6,gap:.5,vis:50,size:46,tilt:3,rsize:20});
const S={T:[0,1,2,3,4].map(dflt),cur:0,cam:'user'};
try{const s=JSON.parse(localStorage.getItem('below3'));if(s){S.cur=s.cur|0;S.cam=s.cam||'user';S.T=S.T.map((d,i)=>({...d,...(s.T[i]||{})}))}}catch(e){}
const save=()=>{try{localStorage.setItem('below3',JSON.stringify({T:S.T,cur:S.cur,cam:S.cam}))}catch(e){}};

/* Stockage des images (IndexedDB) */
const db=new Promise(r=>{const q=indexedDB.open('below',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>r(q.result)});
const idb=(m,k,v)=>db.then(d=>new Promise(r=>{const s=d.transaction('k',m==='get'?'readonly':'readwrite').objectStore('k');const q=m==='get'?s.get(k):m==='put'?s.put(v,k):s.delete(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}));
async function shrink(file,max){
  const b=await createImageBitmap(file),k=Math.min(1,max/Math.max(b.width,b.height));
  const c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
  c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.85));
}

/* Cartes par défaut (remplacées par tes photos dans « Mes cartes ») */
function club(g,x,y,s,col){
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=col;
  g.beginPath();g.arc(0,-34,28,0,6.3);g.arc(-30,10,28,0,6.3);g.arc(30,10,28,0,6.3);g.fill();
  g.beginPath();g.moveTo(0,-6);g.lineTo(26,8);g.lineTo(0,18);g.lineTo(-26,8);g.fill();
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(4,40,24,68);g.lineTo(-24,68);g.quadraticCurveTo(-4,40,0,0);g.fill();
  g.restore();
}
function base(){const c=document.createElement('canvas');c.width=500;c.height=700;const g=c.getContext('2d');
  g.fillStyle='#fbfaf6';g.beginPath();g.roundRect(0,0,500,700,28);g.fill();g.strokeStyle='#d2cfc6';g.lineWidth=3;g.stroke();return [c,g]}
function ace(){
  const [c,g]=base(),k='#16161a';
  g.fillStyle=k;g.textAlign='center';g.font='bold 96px Georgia,serif';
  const ix=()=>{g.fillText('A',58,112);club(g,58,150,.62,k)};
  ix();g.save();g.translate(500,700);g.rotate(Math.PI);ix();g.restore();
  club(g,250,330,2.5,k);return c;
}
function back(c1){
  const [c,g]=base(),F='#fbfaf6';
  g.save();g.beginPath();g.roundRect(34,34,432,632,14);g.clip();
  g.fillStyle=c1;g.fillRect(0,0,500,700);g.strokeStyle='rgba(255,255,255,.26)';g.lineWidth=2;
  for(let i=-700;i<1200;i+=26){g.beginPath();g.moveTo(i,0);g.lineTo(i+700,700);g.moveTo(i+700,0);g.lineTo(i,700);g.stroke()}
  g.translate(250,350);g.fillStyle=c1;g.strokeStyle=F;g.lineWidth=7;
  g.beginPath();g.ellipse(0,0,150,205,0,0,6.3);g.fill();g.stroke();
  g.lineWidth=3;g.beginPath();g.ellipse(0,0,128,183,0,0,6.3);g.stroke();g.fillStyle=F;
  for(let i=0;i<12;i++){g.save();g.rotate(i*Math.PI/6);g.beginPath();g.ellipse(0,-92,15,42,0,0,6.3);g.fill();g.restore()}
  g.beginPath();g.arc(0,0,36,0,6.3);g.fill();g.fillStyle=c1;g.beginPath();g.arc(0,0,21,0,6.3);g.fill();
  g.restore();g.strokeStyle=F;g.lineWidth=5;g.beginPath();g.roundRect(34,34,432,632,14);g.stroke();
  return c;
}
function blank(){const [c,g]=base();g.fillStyle='#bbb';g.font='bold 220px Georgia,serif';g.textAlign='center';g.fillText('?',250,420);return c}
const DEF={as:ace,bleu:()=>back('#14407f'),rouge:()=>back('#b5121b'),p1:blank,p2:blank};
function round(src){const c=document.createElement('canvas');c.width=500;c.height=700;const g=c.getContext('2d');
  g.beginPath();g.roundRect(0,0,500,700,26);g.clip();g.drawImage(src,0,0,500,700);return c}
const IMG={};
async function loadCard(id){const b=await idb('get','c_'+id);IMG[id]=round(b?await createImageBitmap(b):DEF[id]())}
async function loadAll(){for(const [id] of CARDS)await loadCard(id)}

const qs=new URLSearchParams(location.search);
const cardName=id=>(CARDS.find(c=>c[0]===id)||['',''])[1];
const cardURL=id=>new Promise(r=>IMG[id].toBlob(b=>r(URL.createObjectURL(b)),'image/png'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
