// Kucing original digambar canvas: badan oranye, telinga, ekor melengkung, kaki animasi.
export function drawCat(c,x,y,dir,vx,vy,time,grounded,hurt,party=false){
 c.save();c.translate(x,y);c.scale(dir,1);
 if(hurt&&Math.floor(time*14)%2===0)c.globalAlpha=0.45;
 const stretch=grounded?1:Math.max(0.86,Math.min(1.16,1-Math.abs(vy)/2600));
 const squash=grounded&&Math.abs(vx)>20?1+Math.sin(time*18)*0.04:1;
 c.scale(2-stretch,stretch*squash);
 // ekor
 c.strokeStyle='#d95d26';c.lineWidth=7;c.lineCap='round';c.beginPath();
 c.moveTo(-17,2);c.quadraticCurveTo(-34,-4+Math.sin(time*7)*4,-30,-22+Math.sin(time*7+1)*5);c.stroke();
 c.strokeStyle='#fff3df';c.lineWidth=4;c.beginPath();c.moveTo(-31,-17);c.lineTo(-30,-23+Math.sin(time*7+1)*5);c.stroke();
 // kaki
 c.strokeStyle='#c94f20';c.lineWidth=6;
 const run=grounded?Math.sin(time*18)*7:5;
 c.beginPath();c.moveTo(-10,12);c.lineTo(-12+run,22);c.moveTo(10,12);c.lineTo(12-run,22);c.stroke();
 // badan
 c.fillStyle='#f07f35';c.beginPath();c.ellipse(0,2,22,16,0,0,6.29);c.fill();
 c.fillStyle='#fff3df';c.beginPath();c.ellipse(5,8,13,9,0,0,6.29);c.fill();
 // garis punggung
 c.strokeStyle='#c94f20';c.lineWidth=3;
 [-12,-4,4].forEach(dx=>{c.beginPath();c.moveTo(dx,-12);c.lineTo(dx+3,-5);c.stroke();});
 // kepala
 c.fillStyle='#f58a3c';c.beginPath();c.arc(17,-13,16,0,6.29);c.fill();
 // telinga
 c.fillStyle='#f07f35';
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
