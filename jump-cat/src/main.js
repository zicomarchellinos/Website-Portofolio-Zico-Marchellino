import { Game } from './game.js';
import { isMuted, toggleMute, sfx } from './audio.js';

const $=s=>document.querySelector(s);
const canvas=$('#game'),overlay=$('#overlay'),endOverlay=$('#endOverlay');
let selected=0,paused=false;
const game=new Game(canvas,h=>{
 $('#hudLevel').textContent=`Lv ${h.level}`;
 $('#hudScore').textContent=`Skor ${h.score}`;
 $('#hudCoins').textContent=`¢ ${h.coins}`;
 $('#hudFish').textContent=`🐟 ${h.fish}`;
 $('#hudLives').textContent='♥'.repeat(Math.max(0,h.lives))+'♡'.repeat(Math.max(0,3-h.lives));
 $('#progressBar').style.width=`${Math.round(h.progress*100)}%`;
 $('#bestLine').textContent=h.best?`Skor terbaik: ${h.best}`:'';
 $('#jump2Btn').classList.toggle('spent',h.jumps>=2);
 if(h.state==='win'||h.state==='over')showEnd(h);
});
window.__jumpCat=game;

function refreshLevels(){
 document.querySelectorAll('.level-btn').forEach((b,i)=>{
  b.classList.toggle('selected',i===selected);
  b.disabled=i>game.unlocked;
  b.title=b.disabled?'Selesaikan level sebelumnya':'Pilih level';
 });
}
function showEnd(h){
 const win=h.state==='win';
 $('#endEyebrow').textContent=win?'Level selesai':'Nyawa habis';
 $('#endTitle').textContent=win?'Mochi kenyang!':'Mochi perlu istirahat';
 $('#endText').textContent=win?`Sampai di warung ikan level ${h.level}. Ikan segar untuk Mochi.`:'Coba lagi, platform cokelat rapuh dan duri mengurangi nyawa.';
 $('#endScore').textContent=h.score;$('#endCoins').textContent=h.coins;$('#endFish').textContent=h.fish;
 $('#endTime').textContent=`${Math.round(h.time)}s`;
 $('#nextBtn').style.display=win&&h.level<3?'block':'none';
 endOverlay.classList.remove('hidden');
}
function start(level=selected){
 selected=level;paused=false;$('#pauseBtn').textContent='Ⅱ';
 overlay.classList.add('hidden');endOverlay.classList.add('hidden');
 game.start(level);refreshLevels();canvas.focus?.();
}
document.querySelectorAll('.level-btn').forEach(b=>b.addEventListener('click',()=>{selected=Number(b.dataset.level);game.loadLevel(selected);game.resetRun();game.state='menu';refreshLevels();game.hud();sfx.coin();}));
$('#startBtn').addEventListener('click',()=>start());
$('#retryBtn').addEventListener('click',()=>start(game.levelIndex));
$('#nextBtn').addEventListener('click',()=>start(Math.min(2,game.levelIndex+1)));
$('#menuBtn').addEventListener('click',()=>{endOverlay.classList.add('hidden');overlay.classList.remove('hidden');game.state='menu';refreshLevels();});
function applyTheme(){document.body.classList.toggle('newyear',game.theme==='newyear');$('#themeBtn').textContent=game.theme==='newyear'?'🎆':'☀️';}
applyTheme();
$('#themeBtn').addEventListener('click',()=>{game.setTheme(game.theme==='newyear'?'classic':'newyear');applyTheme();sfx.coin();});
$('#soundBtn').textContent=isMuted()?'✕':'♪';
$('#soundBtn').addEventListener('click',e=>{e.currentTarget.textContent=toggleMute()?'✕':'♪';});
$('#pauseBtn').addEventListener('click',e=>{
 if(game.state!=='playing'&&!paused)return;
 paused=!paused;game.state=paused?'paused':'playing';e.currentTarget.textContent=paused?'▶':'Ⅱ';
 if(paused){overlay.classList.remove('hidden');$('#startBtn').textContent='Lanjut Main';}
 else{overlay.classList.add('hidden');$('#startBtn').textContent='Mulai Lompat';}
});
$('#startBtn').addEventListener('click',()=>{if(paused){paused=false;game.state='playing';overlay.classList.add('hidden');$('#pauseBtn').textContent='Ⅱ';$('#startBtn').textContent='Mulai Lompat';}});

const jumpKeys=new Set(['Space','ArrowUp','KeyW']);
addEventListener('keydown',e=>{
 if(['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 game.keys[e.code]=true;
 if(jumpKeys.has(e.code)){
  if(game.state==='menu')start();
  else game.pressJump();
 }
 if(e.code==='Enter'&&game.state!=='playing')start(game.state==='win'?Math.min(2,game.levelIndex+1):selected);
 if(e.code==='KeyX'){if(game.state==='menu')start();else game.pressDoubleJump();}
 if(e.code==='KeyP'||e.code==='Escape')$('#pauseBtn').click();
});
addEventListener('keyup',e=>{game.keys[e.code]=false;if(jumpKeys.has(e.code)||e.code==='KeyX')game.releaseJump();});

function bindHold(el,on,off){
 const startEv=e=>{e.preventDefault();el.classList.add('active');on();};
 const endEv=e=>{e.preventDefault();el.classList.remove('active');off();};
 el.addEventListener('pointerdown',startEv);
 el.addEventListener('pointerup',endEv);
 el.addEventListener('pointercancel',endEv);
 el.addEventListener('pointerleave',endEv);
 el.addEventListener('contextmenu',e=>e.preventDefault());
}
bindHold($('#leftBtn'),()=>game.touch.left=true,()=>game.touch.left=false);
bindHold($('#rightBtn'),()=>game.touch.right=true,()=>game.touch.right=false);
bindHold($('#jumpBtn'),()=>{if(game.state==='menu')start();else game.pressJump();},()=>game.releaseJump());
bindHold($('#jump2Btn'),()=>{if(game.state==='menu')start();else game.pressDoubleJump();},()=>game.releaseJump());
// geser di canvas untuk arah, ketuk untuk lompat
let swipeX=null;
canvas.addEventListener('pointerdown',e=>{swipeX=e.clientX;});
canvas.addEventListener('pointermove',e=>{
 if(swipeX===null||game.state!=='playing')return;
 const dx=e.clientX-swipeX;
 game.touch.left=dx<-18;game.touch.right=dx>18;
});
canvas.addEventListener('pointerup',e=>{
 if(swipeX!==null&&Math.abs(e.clientX-swipeX)<12&&game.state==='playing'){game.pressJump();setTimeout(()=>game.releaseJump(),140);}
 swipeX=null;game.touch.left=game.touch.right=false;
});

refreshLevels();game.hud();requestAnimationFrame(t=>game.frame(t));
