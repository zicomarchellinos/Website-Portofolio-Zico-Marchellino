// Kucing original digambar canvas: badan oranye, telinga, ekor melengkung, kaki animasi.
export const SKINS=[
 {id:'pesta',name:'🎉 Pesta',body:'#f07f35',dark:'#c94f20',belly:'#fff3df',face:'#f58a3c'},
 {id:'emas',name:'👑 Emas',body:'#f2b544',dark:'#c9821e',belly:'#fff7d6',face:'#ffc95e'},
 {id:'es',name:'❄️ Biru Es',body:'#38bdf8',dark:'#0369a1',belly:'#e0f2fe',face:'#7dd3fc'},
 {id:'malam',name:'🌙 Malam',body:'#3f3f5a',dark:'#23233a',belly:'#d9d2ff',face:'#55557a'}
];
export function drawCat(c,x,y,dir,vx,vy,time,grounded,hurt,party=false,skin=SKINS[0]){
 c.save();c.translate(x,y);c.scale(dir,1);
 if(hurt&&Math.floor(time*14)%2===0)c.globalAlpha=0.45;
 const stretch=grounded?1:Math.max(0.86,Math.min(1.16,1-Math.abs(vy)/2600));
 const squash=grounded&&Math.abs(vx)>20?1+Math.sin(time*18)*0.04:1;
 c.scale(2-stretch,stretch*squash);
 // ekor
 c.strokeStyle=skin.dark;c.lineWidth=7;c.lineCap='round';c.beginPath();
 c.moveTo(-17,2);c.quadraticCurveTo(-34,-4+Math.sin(time*7)*4,-30,-22+Math.sin(time*7+1)*5);c.stroke();
 c.strokeStyle=skin.belly;c.lineWidth=4;c.beginPath();c.moveTo(-31,-17);c.lineTo(-30,-23+Math.sin(time*7+1)*5);c.stroke();
 // kaki
 c.strokeStyle=skin.dark;c.lineWidth=6;
 const run=grounded?Math.sin(time*18)*7:5;
 c.beginPath();c.moveTo(-10,12);c.lineTo(-12+run,22);c.moveTo(10,12);c.lineTo(12-run,22);c.stroke();
 // badan
 c.fillStyle=skin.body;c.beginPath();c.ellipse(0,2,22,16,0,0,6.29);c.fill();
 c.fillStyle=skin.belly;c.beginPath();c.ellipse(5,8,13,9,0,0,6.29);c.fill();
 // garis punggung
 c.strokeStyle=skin.dark;c.lineWidth=3;
 [-12,-4,4].forEach(dx=>{c.beginPath();c.moveTo(dx,-12);c.lineTo(dx+3,-5);c.stroke();});
 // kepala
 c.fillStyle=skin.face;c.beginPath();c.arc(17,-13,16,0,6.29);c.fill();
 // telinga
 c.fillStyle=skin.body;
 c.beginPath();c.moveTo(5,-24);c.lineTo(8,-39);c.lineTo(17,-27);c.closePath();c.fill();
 c.beginPath();c.moveTo(20,-28);c.lineTo(29,-40);c.lineTo(32,-24);c.closePath();c.fill();
 c.fillStyle='#ffb3a0';
 c.beginPath();c.moveTo(9,-27);c.lineTo(10,-34);c.lineTo(15,-27);c.closePath();c.fill();
 c.beginPath();c.moveTo(24,-28);c.lineTo(29,-35);c.lineTo(30,-25);c.closePath();c.fill();
 // wajah
 c.fillStyle='#fff7ea';c.beginPath();c.ellipse(22,-7,10,7,0,0,6.29);c.fill();
 c.fillStyle='#263238';
 if(vy<-500){c.beginPath();c.arc(21,-16,2.6,0,6.29);c.arc(29,-16,2.6,0,6.29);c.fill();}
 else{c.strokeStyle='#263238';c.lineWidth=2;c.beginPath();c.arc(21,-16,3,3.4,6);c.arc(29,-16,3,3.4,6);c.stroke();}
 c.fillStyle='#e85d75';c.beginPath();c.moveTo(23,-10);c.lineTo(27,-10);c.lineTo(25,-7);c.closePath();c.fill();
 c.strokeStyle='#8a4b32';c.lineWidth=1.4;c.beginPath();c.arc(25,-6,3,0.2,2.7);c.stroke();
 // kumis
 c.strokeStyle='rgba(38,50,56,.55)';c.lineWidth=1.2;
 c.beginPath();c.moveTo(30,-8);c.lineTo(40,-10);c.moveTo(30,-5);c.lineTo(40,-3);c.stroke();
 if(party){ // topi pesta Tahun Baru
  c.fillStyle='#7c3aed';c.beginPath();c.moveTo(8,-27);c.lineTo(19,-52);c.lineTo(30,-27);c.closePath();c.fill();
  c.strokeStyle='#f2b544';c.lineWidth=3;c.beginPath();c.moveTo(12,-36);c.lineTo(27,-36);c.moveTo(15,-44);c.lineTo(24,-44);c.stroke();
  c.fillStyle='#f2b544';c.beginPath();c.arc(19,-54,4.5,0,6.29);c.fill();
 }
 // kalung lonceng
 c.strokeStyle='#0e7c86';c.lineWidth=4;c.beginPath();c.arc(14,-3,11,0.5,2.5);c.stroke();
 c.fillStyle='#f2b544';c.beginPath();c.arc(20,7,4,0,6.29);c.fill();
 c.restore();
}
export function drawFish(c,x,y,s=1,color='#2a9db8'){
 c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=color;
 c.beginPath();c.ellipse(0,0,13,7,0,0,6.29);c.fill();
 c.beginPath();c.moveTo(-11,0);c.lineTo(-20,-8);c.lineTo(-20,8);c.closePath();c.fill();
 c.fillStyle='#fff';c.beginPath();c.arc(6,-2,2.4,0,6.29);c.fill();
 c.fillStyle='#263238';c.beginPath();c.arc(6.6,-2,1.2,0,6.29);c.fill();
 c.restore();
}

export function drawDog(c,x,y,dir,time,stun=0){
 c.save();c.translate(x,y);c.scale(dir,1);
 const run=Math.sin(time*14)*5;
 c.strokeStyle='#6b4a2f';c.lineWidth=6;c.lineCap='round';
 c.beginPath();c.moveTo(-18,-8);c.quadraticCurveTo(-30,-16,-28,-26+Math.sin(time*9)*4);c.stroke(); // ekor
 c.beginPath();c.moveTo(-11,-2);c.lineTo(-13+run,0);c.moveTo(11,-2);c.lineTo(13-run,0);c.stroke(); // kaki (y=platform)
 c.fillStyle='#8a5a3b';c.beginPath();c.ellipse(0,-14,21,13,0,0,6.29);c.fill(); // badan
 c.fillStyle='#a9744f';c.beginPath();c.arc(18,-24,13,0,6.29);c.fill(); // kepala
 c.fillStyle='#6b4a2f';c.beginPath();c.ellipse(11,-30,6,10,0.5,0,6.29);c.fill(); // telinga
 c.fillStyle='#c99b72';c.beginPath();c.ellipse(27,-19,8,6,0,0,6.29);c.fill(); // moncong
 c.fillStyle='#263238';c.beginPath();c.arc(33,-21,3,0,6.29);c.fill(); // hidung
 if(stun>0){c.strokeStyle='#263238';c.lineWidth=2;c.beginPath();c.moveTo(17,-29);c.lineTo(23,-23);c.moveTo(23,-29);c.lineTo(17,-23);c.stroke();}
 else{c.fillStyle='#263238';c.beginPath();c.arc(20,-27,2.6,0,6.29);c.fill();}
 c.strokeStyle='#db2777';c.lineWidth=4;c.beginPath();c.arc(13,-16,10,0.4,2.4);c.stroke(); // kalung
 c.restore();
}
