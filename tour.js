/* Below — le tour
   La carte est une image déplacée par le processeur graphique (animations du navigateur) :
   le mouvement reste fluide même si le téléphone est occupé par la caméra. */
const B=document.body,v=$('#v');
const sim=qs.has('sim');
if(qs.has('i'))S.cur=Math.min(4,Math.max(0,+qs.get('i')||0));
const T=()=>S.T[S.cur];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let busy=false,wl=null;

/* Rond autour de l’icône : 40 petits points qui apparaissent un à un */
$('#lv').innerHTML=Array.from({length:40},(_,i)=>{const a=i/40*6.2832-1.5708;
  return `<circle class="d" cx="${22+19*Math.cos(a)}" cy="${22+19*Math.sin(a)}" r="1.5" fill="#fff" opacity="0"/>`}).join('')+
 '<circle cx="22" cy="22" r="7" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="22" cy="22" r="3" fill="#fff"/><line x1="11" y1="14" x2="33" y2="30" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>';
const dots=[...document.querySelectorAll('.d')];
const clearAnims=()=>{dots.forEach(d=>d.getAnimations().forEach(a=>a.cancel()));$('#mover').getAnimations().forEach(a=>a.cancel());$('#rot').getAnimations().forEach(a=>a.cancel())};

/* Taille de la carte et du rond selon les réglages du tour */
function layout(){
  const t=T(),w=innerWidth*t.size/100,h=w*1.4,vis=h*t.vis/100,c=$('#card');
  c.style.width=w+'px';c.style.height=h+'px';c.style.left=-w/2+'px';c.style.top=-vis+'px';
  $('#lv').setAttribute('width',t.rsize);$('#lv').setAttribute('height',t.rsize);
}
addEventListener('resize',layout);

/* Un tour complet : le rond se remplit, puis la carte passe (une ou deux fois) */
async function run(){
  if(busy)return;busy=true;
  const t=T(),W=innerWidth,w=W*t.size/100,n=+t.n;
  clearAnims();
  const step=t.ring*1000/40;
  await Promise.all(dots.map((d,i)=>d.animate([{opacity:0},{opacity:.85}],{duration:90,delay:i*step,fill:'forwards'}).finished));
  for(let k=0;k<n;k++){
    let left=t.dir==='g';if(k===1&&t.dir2==='rev')left=!left;
    const a=-.62*w,b=W+.62*w,from=left?a:b,to=left?b:a,dur=t.pass*1000;
    $('#rot').animate([{transform:`rotate(${+t.tilt-1.2}deg)`},{transform:`rotate(${+t.tilt+1.2}deg)`}],{duration:dur,easing:'ease-in-out',fill:'forwards'});
    await $('#mover').animate([{transform:`translate3d(${from}px,0,0)`},{transform:`translate3d(${to}px,0,0)`}],{duration:dur,easing:'cubic-bezier(.37,0,.63,1)',fill:'forwards'}).finished;
    if(k+1<n)await wait(t.gap*1000);
  }
  await Promise.all(dots.map(d=>d.animate([{opacity:.85},{opacity:0}],{duration:700,fill:'forwards'}).finished));
  clearAnims();busy=false;
}

async function prep(){
  await loadAll();
  $('#card').src=await cardURL(T().card);
  layout();
}

if(sim){
  /* Mode simulation (utilisé dans l’éditeur) : pas de caméra, le tour tourne en boucle */
  B.classList.add('sim');B.dataset.s='cam';
  prep().then(async()=>{for(;;){await wait(1200);await run()}});
}else{
  (async()=>{
    await prep();
    const w=await idb('get','wall');
    $('#wall').style.backgroundImage=w?`url(${URL.createObjectURL(w)})`:'linear-gradient(#2b2d42,#0d0d12)';
    try{
      v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:S.cam},width:{ideal:1280}},audio:false});
      if(S.cam==='user')v.style.transform='scaleX(-1)';
    }catch(e){$('#msg').textContent='Caméra refusée : autorise-la dans le navigateur puis recharge la page.'}
  })();

  /* prêt → fond d’écran → appli photo */
  addEventListener('pointerdown',async e=>{
    if(e.target.id==='exit'||e.target.id==='rback')return;
    const s=B.dataset.s;
    if(s==='ready'){
      B.dataset.s='wall';
      try{document.documentElement.requestFullscreen()}catch(x){}
      try{wl=await navigator.wakeLock.request('screen')}catch(x){}
    }else if(s==='wall'){B.dataset.s='cam'}
  });
  /* appui en haut au milieu (sur la flèche) : le rond se lance */
  $('#tapz').addEventListener('pointerdown',e=>{e.stopPropagation();if(!busy){if(navigator.vibrate)navigator.vibrate(15);run()}});
  /* sortie : appui long de 2 secondes en bas à droite */
  let hold=null;
  $('#exit').addEventListener('pointerdown',()=>{hold=setTimeout(()=>{try{wl&&wl.release()}catch(x){}location.href='index.html'},2000)});
  ['pointerup','pointercancel','pointerleave'].forEach(n=>$('#exit').addEventListener(n,()=>clearTimeout(hold
                                                                                                        )));
}
