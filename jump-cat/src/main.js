import { Game, SKINS } from './game.js';
import { isMuted, toggleMute, sfx } from './audio.js';

const $=s=>document.querySelector(s);
const canvas=$('#game'),overlay=$('#overlay'),endOverlay=$('#endOverlay');
let selected=0,paused=false;
const game=new Game(canvas,h=>{
 $('#hudLevel').textContent=h.mode==='endless'?`♾️ ${h.height}`:h.mode==='race'?`🏁 ${h.raceTime}s`:`Lv ${h.level}`;
 $('#hudScore').textContent=`Skor ${h.score}`;
 $('#hudCoins').textContent=`¢ ${h.coins}`;
 $('#hudFish').textContent=`🐟 ${h.fish}`;
 $('#hudLives').textContent='♥'.repeat(Math.max(0,h.lives))+'♡'.repeat(Math.max(0,3-h.lives));
 $('#progressBar').style.width=`${Math.round(h.progress*100)}%`;
 $('#bestLine').textContent=h.best?`Skor terbaik: ${h.best}`:'';
 $('#jump2Btn').classList.toggle('spent',h.jumps>=2);
 if(h.state==='win'||h.state==='over'||h.state==='racewin')showEnd(h);
 renderMenuBoxes(h);
});
window.__jumpCat=game;

function refreshLevels(){
 document.querySelectorAll('.level-btn').forEach((b,i)=>{
  b.classList.toggle('selected',i===selected);
  b.disabled=i>game.unlocked;
  b.title=b.disabled?'Selesaikan level sebelumnya':'Pilih level';
 });
}
let menuSig='';
function renderMenuBoxes(h){
 const sig=JSON.stringify([game.missions.list.map(m=>[game.missionProgress(m),m.claimed]),
  game.scores,game.fishBank,game.skinId]);
 if(sig===menuSig)return;menuSig=sig;
 $('#fishBank').textContent=`🐟 Tabungan ikan: ${game.fishBank}`;
 $('#missionList').innerHTML=game.missions.list.map((m,i)=>{
  const prog=game.missionProgress(m),done=prog>=m.n;
  return `<li><span class="grow">${m.label.replace('{n}',m.n)}<br><small>${prog}/${m.n} · hadiah 🐟${m.reward}</small></span>`+
   `<button class="claim-btn" data-claim="${i}" ${done&&!m.claimed?'':'disabled'}>${m.claimed?'Sudah ✓':done?'Klaim':'Belum'}</button></li>`;
 }).join('');
 document.querySelectorAll('[data-claim]').forEach(b=>b.addEventListener('click',()=>{game.claimMission(Number(b.dataset.claim));menuSig='';renderMenuBoxes(h);}));
 $('#scoreList').innerHTML=game.scores.length?game.scores.slice(0,5).map((s,i)=>
  `<li><span>${i+1}. ${s.mode==='endless'?'♾️ Endless':s.mode==='race'?'🏁 Balapan':'Lv '+s.level} · ${s.date}</span><strong>${s.score}</strong></li>`).join('')
  :'<li>Belum ada skor. Main dulu yuk!</li>';
 document.querySelectorAll('.skin-btn').forEach(b=>b.classList.toggle('selected',b.dataset.skin===game.skinId));
}
function showEnd(h){
 const win=h.state==='win',race=h.state==='racewin';
 $('#raceTouch').classList.add('hidden');document.querySelector('.touch').style.display='';
 $('#endEyebrow').textContent=race?'Balapan selesai':win?'Level selesai':h.mode==='endless'?'Endless selesai':'Nyawa habis';
 $('#endTitle').textContent=race?`🏆 Pemain ${h.winner} menang!`:win?'Mochi kenyang!':'Mochi perlu istirahat';
 $('#endText').textContent=race?`Pemain ${h.winner} mencapai warung ikan duluan (atau tertinggi saat waktu habis).`
  :win?`Sampai di warung ikan level ${h.level}. Ikan segar untuk Mochi.`
  :h.mode==='endless'?`Ketinggian akhir ${h.height}. Skor masuk leaderboard perangkat ini.`
  :'Coba lagi, platform cokelat rapuh, duri, dan anjing penjaga mengurangi nyawa.';
 $('#endScore').textContent=h.score;$('#endCoins').textContent=h.coins;$('#endFish').textContent=h.fish;
 $('#endTime').textContent=`${Math.round(h.time)}s`;
 $('#nextBtn').style.display=win&&h.level<4?'block':'none';
 endOverlay.classList.remove('hidden');
}
function start(level=selected,mode='level'){
 if(mode!=='endless')selected=level;
 if(selected>game.unlocked)selected=game.unlocked;
 paused=false;$('#pauseBtn').textContent='Ⅱ';$('#startBtn').textContent='Mulai Lompat';
 overlay.classList.add('hidden');endOverlay.classList.add('hidden');
 $('#raceTouch').classList.toggle('hidden',mode!=='race');
 document.querySelector('.touch').style.display=mode==='race'?'none':'';
 game.start(level,mode);refreshLevels();
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
function resume(){
 if(!paused)return;
 paused=false;game.state='playing';overlay.classList.add('hidden');
 $('#pauseBtn').textContent='Ⅱ';$('#startBtn').textContent='Mulai Lompat';
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
$('.skin-row').innerHTML=SKINS.map(s=>`<button class="skin-btn" data-skin="${s.id}" type="button">${s.name}</button>`).join('');
document.querySelectorAll('.skin-btn').forEach(b=>b.addEventListener('click',()=>{game.setSkin(b.dataset.skin);menuSig='';renderMenuBoxes({});sfx.coin();}));
$('#endlessBtn').addEventListener('click',()=>start(3,'endless'));
$('#raceBtn').addEventListener('click',()=>start(selected,'race'));
document.querySelectorAll('.level-btn').forEach(b=>b.addEventListener('click',()=>{selected=Number(b.dataset.level);paused=false;$('#pauseBtn').textContent='Ⅱ';$('#startBtn').textContent='Mulai Lompat';game.mode='level';game.loadLevel(selected);game.resetRun();game.state='menu';refreshLevels();game.hud();sfx.coin();}));
$('#startBtn').addEventListener('click',()=>{if(paused)resume();else start();});
$('#retryBtn').addEventListener('click',()=>start(game.levelIndex,game.mode));
$('#nextBtn').addEventListener('click',()=>start(Math.min(3,game.levelIndex+1)));
$('#menuBtn').addEventListener('click',()=>{paused=false;$('#pauseBtn').textContent='Ⅱ';$('#startBtn').textContent='Mulai Lompat';endOverlay.classList.add('hidden');overlay.classList.remove('hidden');$('#raceTouch').classList.add('hidden');document.querySelector('.touch').style.display='';game.state='menu';game.mode='level';game.loadLevel(selected);game.resetRun();refreshLevels();menuSig='';game.hud();});
function applyTheme(){document.body.classList.toggle('newyear',game.theme==='newyear');$('#themeBtn').textContent=game.theme==='newyear'?'🎆':'☀️';}
applyTheme();
$('#themeBtn').addEventListener('click',()=>{game.setTheme(game.theme==='newyear'?'classic':'newyear');applyTheme();sfx.coin();});
$('#soundBtn').textContent=isMuted()?'✕':'♪';
$('#soundBtn').addEventListener('click',e=>{e.currentTarget.textContent=toggleMute()?'✕':'♪';});
$('#pauseBtn').addEventListener('click',e=>{
 if(paused){resume();return;}
 if(game.state!=='playing')return;
 paused=true;game.state='paused';e.currentTarget.textContent='▶';
 overlay.classList.remove('hidden');$('#startBtn').textContent='Lanjut Main';
});

const jumpKeys=new Set(['Space','ArrowUp','KeyW']);
addEventListener('keydown',e=>{
 if((e.code==='Space'||e.code==='Enter')&&e.target&&e.target.closest&&e.target.closest('button'))return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 game.keys[e.code]=true;
 if(game.mode==='race'&&game.state==='playing'){
  if(e.code==='KeyW')game.pressJumpFor(game.cat);
  if(e.code==='ArrowUp')game.pressJumpFor(game.cat2);
  if(e.code==='KeyX')game.pressDoubleFor(game.cat,true);
  if(e.code==='ArrowDown')game.pressDoubleFor(game.cat2);
 }else if(jumpKeys.has(e.code)){
  if(game.state==='menu')start();
  else game.pressJump();
 }
 if(e.code==='Enter'&&paused)resume();
 else if(e.code==='Enter'&&game.state!=='playing')start(game.state==='win'?Math.min(3,game.levelIndex+1):selected);
 if(e.code==='KeyX'&&game.mode!=='race'){if(game.state==='menu')start();else game.pressDoubleJump();}
 if(e.code==='KeyP'||e.code==='Escape')$('#pauseBtn').click();
});
addEventListener('keyup',e=>{game.keys[e.code]=false;
 if(game.mode==='race'&&e.code==='ArrowUp')game.releaseJumpFor(game.cat2);
 else if(jumpKeys.has(e.code)||e.code==='KeyX')game.releaseJump();});

function bindHold(el,on,off){
 const startEv=e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch{}el.classList.add('active');on();};
 const endEv=e=>{e.preventDefault();el.classList.remove('active');off();};
 el.addEventListener('pointerdown',startEv);
 el.addEventListener('pointerup',endEv);
 el.addEventListener('pointercancel',endEv);
 el.addEventListener('pointerleave',endEv);
 el.addEventListener('contextmenu',e=>e.preventDefault());
}
bindHold($('#leftBtn'),()=>game.touch.left=true,()=>game.touch.left=false);
bindHold($('#rightBtn'),()=>game.touch.right=true,()=>game.touch.right=false);
bindHold($('#jumpBtn'),()=>{game.touch.jump=true;if(game.state==='menu')start();else game.pressJump();},
 ()=>{game.touch.jump=false;game.releaseJump();});
bindHold($('#jump2Btn'),()=>{game.touch.jump=true;if(game.state==='menu')start();else game.pressDoubleJump();},
 ()=>{game.touch.jump=false;game.releaseJump();});
bindHold($('#p1Left'),()=>game.touch.left=true,()=>game.touch.left=false);
bindHold($('#p1Right'),()=>game.touch.right=true,()=>game.touch.right=false);
bindHold($('#p1Jump'),()=>{game.touch.jump=true;game.pressJumpFor(game.cat);},
 ()=>{game.touch.jump=false;game.releaseJumpFor(game.cat);});
bindHold($('#p2Left'),()=>game.touch2.left=true,()=>game.touch2.left=false);
bindHold($('#p2Right'),()=>game.touch2.right=true,()=>game.touch2.right=false);
bindHold($('#p2Jump'),()=>{game.touch2.jump=true;game.pressJumpFor(game.cat2);},
 ()=>{game.touch2.jump=false;game.releaseJumpFor(game.cat2);});
// geser di canvas untuk arah, ketuk untuk lompat
let swipeX=null;
canvas.addEventListener('pointerdown',e=>{swipeX=e.clientX;});
canvas.addEventListener('pointermove',e=>{
 if(swipeX===null||game.state!=='playing')return;
 const dx=e.clientX-swipeX;
 game.touch.left=dx<-18;game.touch.right=dx>18;
});
canvas.addEventListener('pointercancel',()=>{swipeX=null;game.touch.left=game.touch.right=false;});
canvas.addEventListener('pointerup',e=>{
 if(swipeX!==null&&Math.abs(e.clientX-swipeX)<12&&game.state==='playing'){game.pressJump();setTimeout(()=>game.releaseJump(),140);}
 swipeX=null;game.touch.left=game.touch.right=false;
});

refreshLevels();game.hud();requestAnimationFrame(t=>game.frame(t));
