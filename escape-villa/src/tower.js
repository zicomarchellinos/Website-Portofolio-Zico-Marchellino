export const floors=['Basement','Grand Lobby','Suite 207','Keamanan','Ballroom','Presidential Suite','Helipad'];
export const code=f=>['B','1','2','3','4','5','R'][f];
export const tasks=[
 [0,4,4,'Nyalakan genset','Lampu darurat hidup. Di bodi genset tertempel foto Nara dari kamera 03.'],
 [3,21,3,'Putar rekaman CCTV','Nara menyelipkan sebuah kunci di bawah panggung ballroom. Di belakangnya ada aku.'],
 [4,9,3,'Ambil kunci panggung','Gantungan kunci bertuliskan “Presidential Suite · radio evakuasi”.'],
 [5,5,15,'Ambil radio','“Dua orang di atap? Kami segera datang.” Tapi aku belum menekan tombol bicara.'],
 [6,10,10,'Kirim sinyal evakuasi','']
].map(([floor,x,y,text,line])=>({floor,x:x+.5,y:y+.5,text,line}));
export const labels={
 0:[[5,4,'Genset'],[17,5,'Parkir'],[5,15,'Kamar jenazah']],
 3:[[5,4,'Arsip'],[20,4,'CCTV'],[13,15,'Lorong kosong']],
 4:[[9,4,'Panggung'],[9,11,'Ballroom'],[21,5,'Spa'],[21,16,'Ruang rahasia']],
 5:[[6,4,'Kamar utama'],[17,5,'Salon'],[6,16,'Ruang radio'],[19,16,'Teras']],
 6:[[10,10,'Helipad'],[21,5,'Antena']]
};
export const decks={};
for(const f of [0,3,4,5,6]){
 const a=Array.from({length:20},(_,y)=>Array.from({length:26},(_,x)=>!x||!y||x===25||y===19?'#':'.'));
 function wall(x,y,n,vertical,door){for(let i=0;i<n;i++)a[y+(vertical?i:0)][x+(vertical?0:i)]=i===door?'D':'#'}
 if(f===0){wall(9,1,18,true,10);wall(1,9,8,false,4);for(let x of [13,18,22])for(let y of [5,15])a[y][x]='#'}
 if(f===3){wall(1,8,24,false,19);wall(10,1,7,true,3);wall(16,1,7,true,4);wall(1,13,24,false,6)}
 if(f===4){wall(17,1,8,true,4);wall(18,8,7,false,3);wall(17,14,5,true,2);wall(18,14,7,false,2)}
 if(f===5){wall(11,1,18,true,10);wall(1,9,10,false,5);wall(12,13,13,false,5)}
 if(f===6){wall(19,1,6,true,3);wall(20,6,5,false,2)}
 decks[f]=a.map(r=>r.join(''));
}
export const props=[
 [0,'cabinet',2,2],[0,'shelf',2,16],[0,'bed',6,16],
 [3,'shelf',3,2],[3,'shelf',6,2],[3,'cabinet',24,2],[3,'rockingchair',19,5],[3,'shelf',4,17],
 [4,'dining',5,7],[4,'dining',13,7],[4,'dining',5,15],[4,'dining',13,15],[4,'plant',23,3],[4,'sofa',21,2],[4,'statue',23,17],
 [5,'bed',5,3],[5,'plant',2,2],[5,'sofa',16,4],[5,'coffeetable',16,6],[5,'shelf',2,14],[5,'plant',22,17],[5,'sofa',16,16]
].map(([floor,img,x,y])=>({floor,img,x,y,size:1.6}));
