/* Below — le tour */
const B=document.body,v=$('#v'),cv=$('#c'),ctx=cv.getContext('2d');
const VT=.11,VB=.74; /* zone de l’image : sous la barre du haut, au-dessus de la barre du bas */
let W=0,H=0,ph='idle',t0=0,k=0,wl=null;
const T=()=>S.T[S.cur];
function size(){const d=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);size();

/* Rond autour de l’icône (40 points qui se remplissent) */
$('#lv').innerHTML=Array.from({length:40},(_,i)=>{const a=i/40*6.2832-1.5708;
  return `<circle class="d" cx="${22+19*Math.cos(a)}" cy="${22+19*Math.sin(a)}" r="1.4" fill="#fff" opacity="0"/>`}).join('')+
 '<circle cx="22" cy="22" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="22" cy="22" r="3" fill="#fff"/><line x1="11" y1="14" x2="33" y2="30" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>';
const dots=[...document.querySelectorAll('.d')];
const setDots=(p,a)=>{const n=Math.round(p*40);dots.forEach((d,i)=>d.setAttribute('opacity',i<n?a:0))};

/* Préparation : cartes, fond d’écran, caméra (la demande d’autorisation arrive ici, avant le tour) */
(async()=>{
  await loadAll();
  const w=await idb('get','wall');
  $('#wall').style.backgroundImage=w?`url(${URL.createObjectURL(w)})`:'linear-gradient(#2b2d42,#0d0d12)';
  try{
    v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:S.cam},width:{ideal:1280}},audio:false});
    if(S.cam==='user')v.style.transform='scaleX(-1)';
  }catch(e){$('#msg').textContent='Caméra refusée : autorise-la dans le navigateur puis recharge la page.'}
  requestAnimationFrame(frame);
})();

/* Enchaînement des écrans : prêt → fond d’écran → appli photo */
addEventListener('pointerdown',async e=>{
  if(e.target.id==='exit'||e.target.id==='rback')return;
  const s=B.dataset.s;
  if(s==='ready'){
    B.dataset.s='wall';
    try{document.documentElement.requestFullscreen()}catch(x){}
    try{wl=await navigator.wakeLock.request('screen')}catch(x){}
  }else if(s==='wall'){B.dataset.s='cam';ph='idle';setDots(0,1)}
});
/* Appui en haut au milieu (sur la flèche) : le rond se lance */
$('#tapz').addEventListener('pointerdown',e=>{
  e.stopPropagation();
  if(ph==='idle'){ph='ring';t0=performance.now();k=0;if(navigator.vibrate)navigator.vibrate(15)}
});
/* Sortie : appui long de 2 secondes en bas à droite */
let hold=null;
$('#exit').addEventListener('pointerdown',()=>{hold=setTimeout(()=>{try{wl&&wl.release()}catch(x){}location.href='index.html'},2000)});
['pointerup','pointercancel','pointerleave'].forEach(n=>$('#exit').addEventListener(n,()=>clearTimeout(hold)));

function frame(now){
  const t=T(),el=(now-t0)/1000;
  if(ph==='ring'){setDots(Math.min(1,el/t.ring),1);if(el>=t.ring){ph='pass';t0=now;k=0}}
  else if(ph==='gap'){if(el>=t.gap){ph='pass';t0=now}}
  else if(ph==='done'){const f=Math.max(0,1-el/.7);setDots(1,f);if(f===0){setDots(0,1);ph='idle'}}
  ctx.clearRect(0,0,W,H);
  if(ph==='pass'){
    const w=W*t.size/100,h=w*1.4,vis=h*t.vis/100,vt=H*VT,vb=H*VB;
    const u=Math.min(1,el/t.pass),e=.5-.5*Math.cos(Math.PI*u);
    let left=t.dir==='g';if(k===1&&t.dir2==='rev')left=!left;
    const a=-.62*w,b=W+.62*w,x=left?a+(b-a)*e:b-(b-a)*e;
    ctx.save();ctx.beginPath();ctx.rect(0,vt,W,vb-vt);ctx.clip();
    /* la carte monte de derrière la barre du bas : seul le haut dépasse */
    ctx.translate(x,vb);ctx.rotate((+t.tilt+1.5*Math.sin(u*6.28))*Math.PI/180);
    ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=16;
    if('filter' in ctx)ctx.filter='blur(.6px)';
    ctx.drawImage(IMG[t.card],-w/2,-vis,w,h);
    ctx.restore();
    if(el>=t.pass){if(k+1<+t.n){k++;ph='gap';t0=now}else{ph='done';t0=now}}
  }
  requestAnimationFrame(frame);
}
