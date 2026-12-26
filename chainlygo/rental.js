/* ChainlyGo — modul Rental (mobil, motor, PS5, PS4, iPhone).
   Integrasi: <script src="rental.js"></script> lalu ChainlyRental.mount(document.getElementById('rentalTab'))
   State: localStorage chainlygo_rental_v1. Terhubung ChainlySSO, ChainlyBank,
   ChainlyFinance PayLater, Chainly Secure, Chainly Points. Semua demo fiktif. */
(function(){
"use strict";
var KEY="chainlygo_rental_v1";
function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function rp(n){return "Rp"+Math.round(n||0).toLocaleString("id-ID")}
function pinHash(secret){var h=5381,s="pin:"+secret;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return "djb2-"+h.toString(16)}
function identity(){var s=lsGet("chainlysso.session.v1",null)||lsGet("chainlyid_session",null);return s&&s.email?s:null}
function points(){var p=lsGet("chainly_points",0);return typeof p==="number"?p:(p&&p.balance)||0}
function setPoints(n){lsSet("chainly_points",Math.max(0,Math.round(n)))}

var CATS=[["mobil","Mobil"],["motor","Motor"],["ps5","PS5"],["ps4","PS4"],["iphone","iPhone"]];
var ITEMS=[
{id:"mb1",cat:"mobil",name:"Toyota Avanza 1.5 G 2023",city:"Jakarta",price:350000,deposit:1000000,rating:4.8,rented:214,owner:"Rental Berkah Jakarta",specs:["7 kursi","Matic","Bensin","AC double blower"],req:"KTP + SIM A",color:"#0b6b4f",tag:"Paling laris"},
{id:"mb2",cat:"mobil",name:"Toyota Innova Zenix Hybrid 2024",city:"Jakarta",price:750000,deposit:2000000,rating:4.9,rented:96,owner:"GoDrive Premium",specs:["7 kursi","Hybrid","Captain seat","Kamera 360"],req:"KTP + SIM A",color:"#14532d",tag:"Premium"},
{id:"mb3",cat:"mobil",name:"Honda Brio RS 2022",city:"Bandung",price:275000,deposit:750000,rating:4.7,rented:158,owner:"Bandung Rent Car",specs:["5 kursi","Matic","Irit BBM","Bluetooth"],req:"KTP + SIM A",color:"#166534"},
{id:"mb4",cat:"mobil",name:"Mitsubishi Pajero Sport 2023",city:"Surabaya",price:900000,deposit:3000000,rating:4.9,rented:61,owner:"Surabaya Adventure",specs:["7 kursi","4x2 Diesel","Sunroof","Cruise control"],req:"KTP + SIM A",color:"#3f3f46",tag:"SUV"},
{id:"mt1",cat:"motor",name:"Honda Beat CBS 2023",city:"Jakarta",price:75000,deposit:300000,rating:4.7,rented:402,owner:"MotorKita Jakarta",specs:["Matic 110cc","2 helm","Jas hujan","Box belakang"],req:"KTP + SIM C",color:"#b45309",tag:"Paling laris"},
{id:"mt2",cat:"motor",name:"Yamaha NMAX 155 2024",city:"Yogyakarta",price:150000,deposit:500000,rating:4.9,rented:187,owner:"Jogja Ride",specs:["Matic 155cc","ABS","2 helm premium","Phone holder"],req:"KTP + SIM C",color:"#1e3a5f"},
{id:"mt3",cat:"motor",name:"Vespa Sprint 150 2022",city:"Bali",price:250000,deposit:1000000,rating:4.8,rented:88,owner:"Bali Scooter Co.",specs:["Matic 150cc","Helm retro","Antar ke hotel"],req:"KTP + SIM C",color:"#7c2d12",tag:"Buat liburan"},
{id:"ps51",cat:"ps5",name:"PlayStation 5 Slim Disc + 2 Stick",city:"Jakarta",price:100000,deposit:1000000,rating:5.0,rented:326,owner:"GameRent ID",specs:["2 DualSense","SSD 1TB","10 game digital","Kabel HDMI"],req:"KTP",color:"#111827",tag:"Paling laris"},
{id:"ps52",cat:"ps5",name:"PlayStation 5 Pro + PS VR2",city:"Jakarta",price:200000,deposit:2000000,rating:4.9,rented:74,owner:"GameRent ID",specs:["PS VR2","2 DualSense","15 game","Charging dock"],req:"KTP",color:"#312e81",tag:"VR"},
{id:"ps53",cat:"ps5",name:"PlayStation 5 Digital + 1 Stick",city:"Bekasi",price:80000,deposit:750000,rating:4.8,rented:141,owner:"Bekasi Play",specs:["1 DualSense","8 game digital","Antar hari yang sama"],req:"KTP",color:"#1f2937"},
{id:"ps41",cat:"ps4",name:"PlayStation 4 Pro 1TB + 2 Stick",city:"Depok",price:60000,deposit:500000,rating:4.7,rented:203,owner:"Depok Gaming",specs:["2 DualShock 4","12 game","Kabel lengkap"],req:"KTP",color:"#374151"},
{id:"ps42",cat:"ps4",name:"PlayStation 4 Slim 500GB",city:"Tangerang",price:50000,deposit:400000,rating:4.6,rented:119,owner:"Tangerang Play",specs:["1 DualShock 4","8 game"],req:"KTP",color:"#4b5563"},
{id:"ip1",cat:"iphone",name:"iPhone 15 Pro 256GB",city:"Jakarta",price:150000,deposit:2000000,rating:4.9,rented:167,owner:"GadgetRent Jakarta",specs:["256GB","Battery health 96%","Casing + tempered glass","Kabel USB-C"],req:"KTP",color:"#57534e",tag:"Buat konten"},
{id:"ip2",cat:"iphone",name:"iPhone 16 Pro Max 512GB",city:"Jakarta",price:250000,deposit:3000000,rating:5.0,rented:58,owner:"GadgetRent Jakarta",specs:["512GB","Battery health 100%","Kamera 48MP","Casing MagSafe"],req:"KTP",color:"#292524",tag:"Terbaru"},
{id:"ip3",cat:"iphone",name:"iPhone 14 128GB",city:"Bandung",price:100000,deposit:1000000,rating:4.8,rented:231,owner:"Bandung Gadget",specs:["128GB","Battery health 91%","Casing + charger"],req:"KTP",color:"#1e40af"},
{id:"ip4",cat:"iphone",name:"iPhone 13 128GB",city:"Surabaya",price:80000,deposit:750000,rating:4.7,rented:194,owner:"Surabaya Gadget",specs:["128GB","Battery health 89%","Charger 20W"],req:"KTP",color:"#065f46"}
];
var ADDONS={
 mobil:[["driver","Sopir berpengalaman",200000,"/hari"],["insurance","Asuransi all-risk",50000,"/hari"],["delivery","Antar-jemput unit",75000,"sekali"]],
 motor:[["insurance","Asuransi kecelakaan",15000,"/hari"],["delivery","Antar-jemput unit",30000,"sekali"],["topbox","Box + helm tambahan",10000,"/hari"]],
 ps5:[["games","Bundle 5 game AAA terbaru",30000,"/hari"],["stick","Stick tambahan",20000,"/hari"],["delivery","Antar-jemput unit",25000,"sekali"]],
 ps4:[["games","Bundle 5 game AAA",20000,"/hari"],["stick","Stick tambahan",15000,"/hari"],["delivery","Antar-jemput unit",25000,"sekali"]],
 iphone:[["insurance","Proteksi layar & kerusakan",25000,"/hari"],["tripod","Tripod + mic konten",20000,"/hari"],["delivery","Antar-jemput unit",25000,"sekali"]]
};
function defaultState(){return{view:"home",cat:"mobil",q:"",city:"Semua kota",sort:"populer",days:1,start:new Date().toISOString().slice(0,10),
 itemId:null,addons:{},bookings:[],myListings:[],earnings:0,seq:1000,verified:false,payMethod:"bank",usePoints:false,lastBooking:null}}
var S=Object.assign(defaultState(),lsGet(KEY,{}));
if(!Array.isArray(S.bookings))S.bookings=[];
if(!Array.isArray(S.myListings))S.myListings=[];
function save(){lsSet(KEY,S)}
function allItems(){return ITEMS.concat(S.myListings)}
function itemById(id){return allItems().filter(function(x){return x.id===id})[0]}
function quote(item,days,addons){
 days=Math.max(1,days|0);
 var rent=item.price*days;
 var disc=days>=30?0.30:days>=7?0.15:0;
 var rentAfter=Math.round(rent*(1-disc));
 var add=0,addList=[];
 (ADDONS[item.cat]||[]).forEach(function(a){
  if(addons&&addons[a[0]]){var amt=a[3]==="/hari"?a[2]*days:a[2];add+=amt;addList.push({id:a[0],name:a[1],amount:amt})}});
 return{days:days,rent:rent,discount:Math.round(rent*disc),rentAfter:rentAfter,addons:add,addList:addList,
  total:rentAfter+add,deposit:item.deposit,grand:rentAfter+add+item.deposit,
  perWeek:Math.round(item.price*7*0.85),perMonth:Math.round(item.price*30*0.70)}}
function lateFee(item,lateDays){return Math.round(item.price*1.5*Math.max(0,lateDays|0))}
function availableOn(item,dateStr){
 var h=0,s=item.id+dateStr;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
 var booked=S.bookings.some(function(b){return b.itemId===item.id&&b.status==="aktif"&&dateStr>=b.start&&dateStr<b.end});
 return !booked&&(h%7!==0)}
var CSS=[
".cgr{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14201a;max-width:1100px;margin:0 auto;padding:0 14px 90px;overflow-x:hidden}",
".cgr *{box-sizing:border-box}.cgr button{font:inherit;cursor:pointer}",
".cgr-hero{background:#0b6b4f;color:#fff;border-radius:14px;padding:22px 20px;margin:14px 0}",
".cgr-hero h2{margin:0 0 6px;font-size:24px;letter-spacing:-.02em}.cgr-hero p{margin:0;opacity:.92;font-size:14px}",
".cgr-search{display:flex;gap:8px;flex-wrap:wrap;background:#fff;border:1px solid #d8e2dc;border-radius:12px;padding:10px;margin:12px 0}",
".cgr-search input,.cgr-search select,.cgr-field input,.cgr-field select,.cgr-field textarea{padding:10px;border:1px solid #c9d6cf;border-radius:8px;font:inherit;background:#fff;width:100%}",
".cgr-search>*{flex:1 1 140px;min-width:0}.cgr-tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 0 10px}",
".cgr-tab{border:1px solid #c9d6cf;background:#fff;border-radius:999px;padding:9px 16px;font-weight:600;white-space:nowrap}",
".cgr-tab.on{background:#0b6b4f;color:#fff;border-color:#0b6b4f}",
".cgr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}",
".cgr-card{background:#fff;border:1px solid #d8e2dc;border-radius:12px;overflow:hidden;text-align:left;padding:0;width:100%}",
".cgr-art{height:128px;color:#fff;display:flex;flex-direction:column;justify-content:flex-end;padding:12px;position:relative}",
".cgr-art .big{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1}",
".cgr-art .tag{position:absolute;top:10px;left:10px;background:#f59e0b;color:#1c1005;font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px}",
".cgr-body{padding:12px}.cgr-body h3{margin:0 0 4px;font-size:15px}.cgr-meta{font-size:12.5px;color:#5b6b62}",
".cgr-price{margin-top:8px;font-weight:800;color:#0b6b4f}.cgr-price small{color:#5b6b62;font-weight:500}",
".cgr-btn{background:#0b6b4f;color:#fff;border:0;border-radius:9px;padding:12px 18px;font-weight:700;width:100%}",
".cgr-btn2{background:#fff;color:#0b6b4f;border:1.5px solid #0b6b4f;border-radius:9px;padding:11px 18px;font-weight:700;width:100%}",
".cgr-btn:disabled{opacity:.5}.cgr-panel{background:#fff;border:1px solid #d8e2dc;border-radius:12px;padding:16px;margin:12px 0}",
".cgr-panel h3{margin:0 0 10px}.cgr-row{display:flex;justify-content:space-between;gap:12px;padding:6px 0;font-size:14px}",
".cgr-row.total{border-top:1px dashed #c9d6cf;font-weight:800;font-size:16px}",
".cgr-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}.cgr-day{border:1px solid #d8e2dc;border-radius:8px;padding:8px 2px;text-align:center;font-size:12px;background:#f2f8f4}",
".cgr-day.off{background:#f3f4f6;color:#9ca3af;text-decoration:line-through}.cgr-day.sel{background:#0b6b4f;color:#fff;font-weight:700}",
".cgr-check{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid #d8e2dc;border-radius:10px;margin:8px 0;background:#fff}",
".cgr-check input{width:18px;height:18px;margin-top:2px}.cgr-field{margin:10px 0}.cgr-field label{display:block;font-size:13px;font-weight:600;margin-bottom:5px}",
".cgr-err{color:#b91c1c;font-size:13px;min-height:18px}.cgr-ok{color:#0b6b4f;font-weight:700}",
".cgr-badge{display:inline-block;background:#e6f4ec;color:#0b6b4f;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px}",
".cgr-nav{display:flex;gap:8px;margin:12px 0}.cgr-nav button{flex:1}",
"@media(max-width:640px){.cgr-grid{grid-template-columns:1fr 1fr}.cgr-art{height:104px}.cgr-art .big{font-size:22px}.cgr-hero h2{font-size:20px}}"
].join("");
var root=null;
function toast(m){var d=document.createElement("div");d.textContent=m;
 d.style.cssText="position:fixed;left:50%;bottom:84px;transform:translateX(-50%);background:#14201a;color:#fff;padding:11px 18px;border-radius:10px;z-index:9999;font:14px system-ui;max-width:92vw;text-align:center";
 document.body.appendChild(d);setTimeout(function(){d.remove()},3600)}
function artLabel(item){return{mobil:"MOBIL",motor:"MOTOR",ps5:"PS5",ps4:"PS4",iphone:"iPhone"}[item.cat]||"RENTAL"}
function cardHtml(item){
 return '<button class="cgr-card" data-act="open" data-id="'+item.id+'">'
 +'<div class="cgr-art" style="background:'+item.color+'">'
 +(item.tag?'<span class="tag">'+esc(item.tag)+'</span>':"")
 +'<div class="big">'+artLabel(item)+'</div><div style="font-size:12px;opacity:.9">'+esc(item.city)+' · '+esc(item.owner)+'</div></div>'
 +'<div class="cgr-body"><h3>'+esc(item.name)+'</h3>'
 +'<div class="cgr-meta">★ '+item.rating.toFixed(1)+' · '+item.rented+'x disewa · '+esc(item.specs.slice(0,2).join(" · "))+'</div>'
 +'<div class="cgr-price">'+rp(item.price)+' <small>/hari · deposit '+rp(item.deposit)+'</small></div>'
 +'</div></button>'}

function navHtml(){
 return '<div class="cgr-nav">'
 +'<button class="cgr-tab'+(S.view==="home"||S.view==="detail"||S.view==="checkout"?" on":"")+'" data-act="nav" data-v="home">Sewa</button>'
 +'<button class="cgr-tab'+(S.view==="mine"?" on":"")+'" data-act="nav" data-v="mine">Sewa Saya ('+S.bookings.filter(function(b){return b.status==="aktif"}).length+')</button>'
 +'<button class="cgr-tab'+(S.view==="owner"?" on":"")+'" data-act="nav" data-v="owner">Sewakan Barang</button></div>'}
function homeHtml(){
 var cities=["Semua kota"].concat(Array.from(new Set(allItems().map(function(x){return x.city}))));
 var list=allItems().filter(function(x){return x.cat===S.cat
   &&(S.city==="Semua kota"||x.city===S.city)
   &&(!S.q||(x.name+" "+x.city+" "+x.specs.join(" ")).toLowerCase().indexOf(S.q.toLowerCase())>=0)});
 if(S.sort==="murah")list.sort(function(a,b){return a.price-b.price});
 else if(S.sort==="mahal")list.sort(function(a,b){return b.price-a.price});
 else if(S.sort==="rating")list.sort(function(a,b){return b.rating-a.rating});
 else list.sort(function(a,b){return b.rented-a.rented});
 var id=identity();
 return '<div class="cgr-hero"><h2>Rental di ChainlyGo</h2><p>Mobil, motor, PS5, PS4, dan iPhone — deposit jelas, kembali setelah unit balik. '
 +(id?("Masuk sebagai "+esc(id.name||id.email)+"."):"Masuk ChainlySSO biar booking tersimpan atas namamu.")+' Demo fiktif, bukan uang sungguhan.</p></div>'
 +navHtml()
 +'<div class="cgr-tabs">'+CATS.map(function(c){return '<button class="cgr-tab'+(S.cat===c[0]?" on":"")+'" data-act="cat" data-v="'+c[0]+'">'+c[1]+'</button>'}).join("")+'</div>'
 +'<div class="cgr-search">'
 +'<input id="cgr_q" placeholder="Cari unit…" value="'+esc(S.q)+'">'
 +'<select id="cgr_city">'+cities.map(function(c){return '<option'+(S.city===c?" selected":"")+'>'+esc(c)+'</option>'}).join("")+'</select>'
 +'<input id="cgr_start" type="date" value="'+S.start+'">'
 +'<select id="cgr_days">'+[1,2,3,5,7,14,30].map(function(d){return '<option value="'+d+'"'+(S.days===d?" selected":"")+'>'+d+' hari</option>'}).join("")+'</select>'
 +'<select id="cgr_sort"><option value="populer">Paling laris</option><option value="murah"'+(S.sort==="murah"?" selected":"")+'>Harga termurah</option><option value="mahal"'+(S.sort==="mahal"?" selected":"")+'>Harga termahal</option><option value="rating"'+(S.sort==="rating"?" selected":"")+'>Rating tertinggi</option></select>'
 +'</div>'
 +(list.length?'<div class="cgr-grid">'+list.map(cardHtml).join("")+'</div>'
   :'<div class="cgr-panel">Tidak ada unit cocok. Coba kota atau kata kunci lain.</div>')
 +'<div class="cgr-panel"><h3>Kenapa sewa di ChainlyGo</h3>'
 +'<div class="cgr-row"><span>Deposit</span><b>Ditahan, kembali setelah unit balik</b></div>'
 +'<div class="cgr-row"><span>Sewa 7 hari / 30 hari</span><b>Diskon 15% / 30%</b></div>'
 +'<div class="cgr-row"><span>Bayar</span><b>ChainlyBank · Kartu via Chainly Secure · PayLater · Poin</b></div>'
 +'<div class="cgr-row"><span>Verifikasi</span><b>KTP/SIM via ChainlyVerify (demo)</b></div></div>'}
function calHtml(item){
 var out="",base=new Date(S.start+"T00:00:00");
 for(var i=0;i<14;i++){var d=new Date(base);d.setDate(d.getDate()+i);
  var ds=d.toISOString().slice(0,10),ok=availableOn(item,ds);
  out+='<div class="cgr-day'+(ok?"":" off")+(i<S.days&&ok?" sel":"")+'">'+d.getDate()+'<br>'+["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"][d.getMonth()]+'</div>'}
 return '<div class="cgr-cal">'+out+'</div><p class="cgr-meta">Hijau = tanggal sewa kamu · coret = unit tidak tersedia.</p>'}
function detailHtml(){
 var item=itemById(S.itemId);if(!item){S.view="home";return homeHtml()}
 var q=quote(item,S.days,S.addons);
 return navHtml()
 +'<button class="cgr-tab" data-act="nav" data-v="home">← Kembali</button>'
 +'<div class="cgr-art" style="background:'+item.color+';border-radius:12px;height:170px;margin-top:10px">'
 +(item.tag?'<span class="tag">'+esc(item.tag)+'</span>':"")
 +'<div class="big" style="font-size:40px">'+artLabel(item)+'</div><div>'+esc(item.city)+' · '+esc(item.owner)+'</div></div>'
 +'<div class="cgr-panel"><h3>'+esc(item.name)+'</h3>'
 +'<div class="cgr-meta">★ '+item.rating.toFixed(1)+' · '+item.rented+'x disewa · Pemilik: '+esc(item.owner)+'</div>'
 +'<p>'+item.specs.map(function(s){return '<span class="cgr-badge">'+esc(s)+'</span> '}).join("")+'</p>'
 +'<div class="cgr-row"><span>Harga harian</span><b>'+rp(item.price)+'/hari</b></div>'
 +'<div class="cgr-row"><span>Paket mingguan (7 hari, -15%)</span><b>'+rp(q.perWeek)+'</b></div>'
 +'<div class="cgr-row"><span>Paket bulanan (30 hari, -30%)</span><b>'+rp(q.perMonth)+'</b></div>'
 +'<div class="cgr-row"><span>Deposit (ditahan, kembali)</span><b>'+rp(item.deposit)+'</b></div>'
 +'<div class="cgr-row"><span>Syarat</span><b>'+esc(item.req)+' · verifikasi ChainlyVerify</b></div></div>'
 +'<div class="cgr-panel"><h3>Tanggal &amp; durasi</h3>'
 +'<div class="cgr-search" style="margin:0 0 10px"><input id="cgr_start" type="date" value="'+S.start+'">'
 +'<select id="cgr_days">'+[1,2,3,5,7,14,30].map(function(d){return '<option value="'+d+'"'+(S.days===d?" selected":"")+'>'+d+' hari</option>'}).join("")+'</select></div>'
 +calHtml(item)+'</div>'
 +'<div class="cgr-panel"><h3>Tambahan</h3>'
 +(ADDONS[item.cat]||[]).map(function(a){
   return '<label class="cgr-check"><input type="checkbox" data-addon="'+a[0]+'"'+(S.addons[a[0]]?" checked":"")+'>'
   +'<span style="flex:1"><b>'+esc(a[1])+'</b><br><span class="cgr-meta">'+rp(a[2])+(a[3]==="/hari"?"/hari":" sekali bayar")+'</span></span></label>'}).join("")
 +'</div>'
 +'<div class="cgr-panel"><h3>Rincian</h3>'
 +'<div class="cgr-row"><span>Sewa '+q.days+' hari</span><span>'+rp(q.rent)+'</span></div>'
 +(q.discount?'<div class="cgr-row"><span>Diskon durasi</span><span class="cgr-ok">-'+rp(q.discount)+'</span></div>':"")
 +q.addList.map(function(a){return '<div class="cgr-row"><span>'+esc(a.name)+'</span><span>'+rp(a.amount)+'</span></div>'}).join("")
 +'<div class="cgr-row"><span>Deposit ditahan</span><span>'+rp(q.deposit)+'</span></div>'
 +'<div class="cgr-row total"><span>Total dibayar sekarang</span><span>'+rp(q.grand)+'</span></div>'
 +'<p class="cgr-meta">Deposit kembali penuh setelah unit dikembalikan tepat waktu dan tanpa kerusakan.</p>'
 +'<button class="cgr-btn" data-act="toCheckout">Lanjut booking</button></div>'}
function bankAcct(){var b=lsGet("chainlybank_state",null);return b&&b.account&&b.account.number?b.account:null}
function finState(){return lsGet("chainlyfinance_state_v1",null)}
function paylaterAvail(){var f=finState();if(!f||typeof f.paylaterLimit!=="number")return 0;
 var used=(f.paylaterOrders||[]).reduce(function(a,o){
  if(!o||o.status==="lunas"||o.status==="dibatalkan")return a;
  if(Array.isArray(o.schedule)&&o.schedule.length)return a+o.schedule.reduce(function(b,x){return b+((x.status==="lunas"||x.status==="paid"||x.status==="dibatalkan")?0:(+x.amount||0))},0);
  return a+(+o.total||0)},0);
 return Math.max(0,f.paylaterLimit-used)}
function checkoutHtml(){
 var item=itemById(S.itemId);if(!item){S.view="home";return homeHtml()}
 var q=quote(item,S.days,S.addons),id=identity(),acct=bankAcct(),pts=points();
 var ptsDisc=S.usePoints?Math.min(Math.floor(pts/100)*1000,Math.round(q.total*0.2/1000)*1000):0;
 var payNow=q.total-ptsDisc;
 return navHtml()
 +'<button class="cgr-tab" data-act="backDetail">← Kembali ke detail</button>'
 +'<div class="cgr-panel"><h3>Booking '+esc(item.name)+'</h3>'
 +'<div class="cgr-meta">'+esc(item.city)+' · mulai '+esc(S.start)+' · '+q.days+' hari · '+esc(item.owner)+'</div>'
 +'<div class="cgr-row"><span>Sewa + tambahan</span><span>'+rp(q.total)+'</span></div>'
 +(ptsDisc?'<div class="cgr-row"><span>Tukar poin ('+(ptsDisc/10)+' poin)</span><span class="cgr-ok">-'+rp(ptsDisc)+'</span></div>':"")
 +'<div class="cgr-row"><span>Deposit ditahan</span><span>'+rp(q.deposit)+'</span></div>'
 +'<div class="cgr-row total"><span>Dibayar + ditahan sekarang</span><span>'+rp(payNow+q.deposit)+'</span></div></div>'
 +'<div class="cgr-panel"><h3>Verifikasi penyewa</h3>'
 +(S.verified?'<p class="cgr-ok">✓ Identitas terverifikasi demo via ChainlyVerify.</p>'
  :'<div class="cgr-field"><label>Nomor KTP (demo, 16 digit)</label><input id="cgr_ktp" inputmode="numeric" maxlength="16" placeholder="3171xxxxxxxxxxxx"></div>'
   +((item.cat==="mobil"||item.cat==="motor")?'<div class="cgr-field"><label>Nomor SIM '+(item.cat==="mobil"?"A":"C")+' (demo)</label><input id="cgr_sim" inputmode="numeric" maxlength="14" placeholder="Nomor SIM"></div>':"")
   +'<button class="cgr-btn2" data-act="verify">Verifikasi via ChainlyVerify (demo)</button>')
 +'<p class="cgr-meta">Syarat unit: '+esc(item.req)+'. Nomor hanya dicek formatnya di browser, tidak dikirim ke mana pun.</p></div>'
 +'<div class="cgr-panel"><h3>Perjanjian sewa</h3>'
 +'<p class="cgr-meta" style="font-size:13.5px;line-height:1.55">Penyewa wajib mengembalikan unit tepat waktu dalam kondisi sama. '
 +'Keterlambatan dikenai 150% harga harian per hari. Kerusakan ditagih dari deposit sesuai bukti foto kondisi. '
 +'Deposit sisa dikembalikan ke sumber pembayaran setelah pemeriksaan. Ini perjanjian demo.</p>'
 +'<div class="cgr-field"><label>Nama lengkap untuk tanda tangan elektronik</label><input id="cgr_sign" value="'+esc(id?(id.name||""):"")+'" placeholder="Nama sesuai KTP"></div>'
 +'<label class="cgr-check"><input type="checkbox" id="cgr_agree"><span>Saya menyetujui perjanjian sewa dan tanda tangan elektronik demo ini.</span></label></div>'
 +'<div class="cgr-panel"><h3>Pembayaran</h3>'
 +'<label class="cgr-check"><input type="checkbox" id="cgr_pts"'+(S.usePoints?" checked":"")+'><span>Tukar poin Chainly ('+pts.toLocaleString("id-ID")+' poin, maks 20% biaya sewa, 100 poin = Rp1.000)</span></label>'
 +[["bank","Saldo ChainlyBank"+(acct?" · "+rp(acct.balance):" · belum ada rekening demo")],
   ["card","Kartu manual via Chainly Secure (3D Secure)"],
   ["paylater","Chainly PayLater · limit tersedia "+rp(paylaterAvail())]].map(function(m){
   return '<label class="cgr-check"><input type="radio" name="cgr_pay" value="'+m[0]+'"'+(S.payMethod===m[0]?" checked":"")+'><span><b>'+esc(m[1])+'</b></span></label>'}).join("")
 +'<div id="cgr_payextra"></div>'
 +'<div class="cgr-err" id="cgr_err"></div>'
 +'<button class="cgr-btn" data-act="pay">Bayar &amp; booking '+rp(payNow+q.deposit)+'</button>'
 +'<p class="cgr-meta">Termasuk deposit '+rp(q.deposit)+' yang ditahan dan kembali setelah unit balik.</p></div>'}
function payExtraHtml(){
 if(S.payMethod==="bank")return '<div class="cgr-field"><label>PIN ChainlyBank (demo)</label><input id="cgr_pin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN"></div>';
 if(S.payMethod==="card")return '<div class="cgr-field"><label>Nomor kartu</label><input id="cgr_card" inputmode="numeric" maxlength="19" placeholder="5xxx xxxx xxxx xxxx"></div>'
  +'<div style="display:flex;gap:8px"><div class="cgr-field" style="flex:1"><label>Expiry MM/YY</label><input id="cgr_exp" inputmode="numeric" maxlength="5" placeholder="12/28"></div>'
  +'<div class="cgr-field" style="flex:1"><label>CVV</label><input id="cgr_cvv" type="password" inputmode="numeric" maxlength="3" placeholder="123"></div></div>'
  +'<p class="cgr-meta">Kamu dialihkan ke Chainly Secure untuk verifikasi OTP. Nomor kartu penuh tidak disimpan.</p>';
 return '<p class="cgr-meta">Biaya sewa masuk tagihan PayLater 1 bulan. Deposit tetap ditahan dari saldo ChainlyBank.</p>'}

function bankTx(title,amount,kind,ref){
 var b=lsGet("chainlybank_state",null);if(!b||!b.account)return false;
 b.account.balance=(b.account.balance||0)+amount;b.txs=b.txs||[];
 b.txs.unshift({id:ref+"-"+Date.now().toString(36),ref:ref,at:new Date().toISOString(),icon:"🚗",
  title:title,type:amount<0?"out":"in",kind:kind,amount:amount,nominal:Math.abs(amount),fee:0,
  balance:b.account.balance,status:"success",channel:"ChainlyGo Rental"});
 lsSet("chainlybank_state",b);
 var dir=lsGet("chainlybank_directory",null);
 if(dir&&dir[b.account.number]){dir[b.account.number].balance=b.account.balance;lsSet("chainlybank_directory",dir)}
 return true}
function makeBooking(item,q,payNow,ptsDisc,method,ref){
 var end=new Date(S.start+"T00:00:00");end.setDate(end.getDate()+q.days);
 var bk={id:"CGR"+(++S.seq),ref:ref,itemId:item.id,itemName:item.name,cat:item.cat,city:item.city,owner:item.owner,
  start:S.start,end:end.toISOString().slice(0,10),days:q.days,rent:q.total,pointsDisc:ptsDisc,
  paid:payNow,deposit:q.deposit,method:method,status:"aktif",addons:q.addList,
  createdAt:new Date().toISOString(),depositStatus:"ditahan",claim:null,lateDays:0,refund:0};
 S.bookings.unshift(bk);S.lastBooking=bk.id;
 var earn=Math.floor(payNow/10000);
 if(earn>0)setPoints(points()+earn);
 save();return bk}
function err(m){var e=document.getElementById("cgr_err");if(e)e.textContent=m;else toast(m)}
function pay(){
 var item=itemById(S.itemId);if(!item)return;
 var q=quote(item,S.days,S.addons),pts=points();
 var ptsDisc=S.usePoints?Math.min(Math.floor(pts/100)*1000,Math.round(q.total*0.2/1000)*1000):0;
 var payNow=q.total-ptsDisc,ref="CGR-"+Date.now().toString(36).toUpperCase();
 if(!S.verified)return err("Verifikasi KTP/SIM dulu ya.");
 var sign=(document.getElementById("cgr_sign")||{}).value||"";
 if(sign.trim().length<3)return err("Isi nama untuk tanda tangan elektronik.");
 if(!(document.getElementById("cgr_agree")||{}).checked)return err("Centang persetujuan perjanjian sewa dulu.");
 if(ptsDisc>0&&pts<ptsDisc/10)return err("Poin tidak cukup.");
 if(S.payMethod==="bank"){
  var acct=bankAcct();if(!acct)return err("Belum ada rekening ChainlyBank demo. Buka ChainlyBank dulu atau bayar pakai kartu.");
  var pin=(document.getElementById("cgr_pin")||{}).value||"";
  if(acct.pinHash&&acct.pinHash!==pinHash(pin))return err("PIN ChainlyBank salah.");
  if((acct.balance||0)<payNow+q.deposit)return err("Saldo kurang. Perlu "+rp(payNow+q.deposit)+" termasuk deposit.");
  bankTx("Sewa "+item.name+" — ChainlyGo",-payNow,"rental",ref);
  bankTx("Deposit sewa ditahan — "+item.name,-q.deposit,"rental_deposit_hold",ref);
  if(ptsDisc>0)setPoints(pts-ptsDisc/10);
  var bk=makeBooking(item,q,payNow,ptsDisc,"Saldo ChainlyBank",ref);
  S.view="success";save();render();toast("Booking berhasil "+bk.id);
 }else if(S.payMethod==="paylater"){
  if(paylaterAvail()<payNow)return err("Limit PayLater kurang dari "+rp(payNow)+".");
  var acct2=bankAcct();
  if(!acct2||(acct2.balance||0)<q.deposit)return err("Deposit "+rp(q.deposit)+" ditahan dari saldo ChainlyBank, saldo tidak cukup.");
  var f=finState();f.paylaterOrders=f.paylaterOrders||[];
  var due=new Date();due.setDate(due.getDate()+30);
  f.paylaterOrders.unshift({id:"PL-"+ref,orderId:ref,merchant:"ChainlyGo Rental",total:payNow,status:"aktif",
   schedule:[{due:due.toISOString().slice(0,10),amount:payNow,status:"belum"}]});
  f.history=f.history||[];f.history.unshift({id:ref,at:new Date().toISOString(),icon:"🚗",
   title:"PayLater ChainlyGo Rental — "+item.name,amount:-payNow,kind:"paylater"});
  lsSet("chainlyfinance_state_v1",f);
  bankTx("Deposit sewa ditahan — "+item.name,-q.deposit,"rental_deposit_hold",ref);
  if(ptsDisc>0)setPoints(pts-ptsDisc/10);
  var bk2=makeBooking(item,q,payNow,ptsDisc,"Chainly PayLater",ref);
  S.view="success";save();render();toast("Booking berhasil "+bk2.id);
 }else{
  var num=((document.getElementById("cgr_card")||{}).value||"").replace(/\D/g,"");
  var exp=((document.getElementById("cgr_exp")||{}).value||"").replace(/\D/g,"");
  var cvv=((document.getElementById("cgr_cvv")||{}).value||"").replace(/\D/g,"");
  if(num.length<15||exp.length!==4||cvv.length!==3)return err("Lengkapi nomor kartu, expiry MM/YY, dan CVV.");
  var pending={ref:ref,merchant:"ChainlyGo Rental",total:payNow+q.deposit,last4:num.slice(-4),
   returnUrl:location.pathname+"?tab=rental",purpose:"chainlygo-rental",
   rental:{itemId:item.id,days:q.days,start:S.start,addons:S.addons,payNow:payNow,ptsDisc:ptsDisc,deposit:q.deposit}};
  try{sessionStorage.setItem("chainlysecure_pending_v1",JSON.stringify(pending));
      sessionStorage.removeItem("chainlysecure_result_v1")}catch(e){}
  toast("Mengalihkan ke Chainly Secure…");
  location.href="/chainlysecure/?ref="+encodeURIComponent(ref)
   +"&merchant="+encodeURIComponent("ChainlyGo Rental")
   +"&amount="+encodeURIComponent(pending.total)
   +"&card="+encodeURIComponent("••••"+pending.last4)
   +"&return="+encodeURIComponent(pending.returnUrl);
 }}
function handleSecureReturn(){
 var params;try{params=new URLSearchParams(location.search)}catch(e){return}
 var status=params.get("secure"),ref=params.get("ref");
 if(!status||!ref)return;
 var pending=null,result=null;
 try{pending=JSON.parse(sessionStorage.getItem("chainlysecure_pending_v1")||"null");
     result=JSON.parse(sessionStorage.getItem("chainlysecure_result_v1")||"null")}catch(e){}
 if(!pending||pending.purpose!=="chainlygo-rental"||pending.ref!==ref)return;
 try{sessionStorage.removeItem("chainlysecure_pending_v1");
     sessionStorage.removeItem("chainlysecure_result_v1")}catch(e){}
 history.replaceState(null,"",location.pathname+"?tab=rental");
 if(status!=="success"||!result||result.ref!==ref||result.status!==status){
  S.view="checkout";save();render();
  toast("Verifikasi Chainly Secure tidak berhasil. Tidak ada dana terdebit.");return}
 var r=pending.rental,item=itemById(r.itemId);if(!item)return;
 S.start=r.start;S.days=r.days;S.addons=r.addons||{};
 var q=quote(item,r.days,S.addons);
 if(r.ptsDisc>0)setPoints(points()-r.ptsDisc/10);
 var bk=makeBooking(item,q,r.payNow,r.ptsDisc,"Kartu ••••"+pending.last4+" via Chainly Secure",ref);
 S.view="success";save();render();toast("Booking berhasil "+bk.id)}
function successHtml(){
 var bk=S.bookings.filter(function(b){return b.id===S.lastBooking})[0];
 if(!bk){S.view="mine";return mineHtml()}
 return navHtml()+'<div class="cgr-panel" style="text-align:center"><div style="font-size:44px">✓</div>'
 +'<h3>Booking rental berhasil</h3><p class="cgr-meta">Kode booking</p>'
 +'<div style="font-size:26px;font-weight:800;letter-spacing:.04em">'+esc(bk.id)+'</div>'
 +'<p>'+esc(bk.itemName)+' · '+esc(bk.city)+'<br>'+esc(bk.start)+' s.d. '+esc(bk.end)+' ('+bk.days+' hari)</p>'
 +'<div class="cgr-row"><span>Dibayar ('+esc(bk.method)+')</span><b>'+rp(bk.paid)+'</b></div>'
 +'<div class="cgr-row"><span>Deposit ditahan</span><b>'+rp(bk.deposit)+'</b></div>'
 +'<p class="cgr-meta">Tunjukkan kode booking dan KTP saat serah terima unit. Deposit kembali setelah unit balik.</p>'
 +'<button class="cgr-btn" data-act="nav" data-v="mine">Lihat Sewa Saya</button></div>'}
function mineHtml(){
 if(!S.bookings.length)return navHtml()+'<div class="cgr-panel">Belum ada sewa. <button class="cgr-tab" data-act="nav" data-v="home">Cari unit</button></div>';
 return navHtml()+S.bookings.map(function(b){
  var item=itemById(b.itemId)||{price:Math.round(b.rent/b.days),name:b.itemName};
  var h='<div class="cgr-panel"><h3>'+esc(b.itemName)+' <span class="cgr-badge">'+esc(b.status)+'</span></h3>'
  +'<div class="cgr-meta">'+esc(b.id)+' · '+esc(b.city)+' · '+esc(b.start)+' s.d. '+esc(b.end)+' · '+esc(b.owner)+'</div>'
  +'<div class="cgr-row"><span>Dibayar</span><span>'+rp(b.paid)+' ('+esc(b.method)+')</span></div>'
  +'<div class="cgr-row"><span>Deposit</span><span>'+rp(b.deposit)+' · '+esc(b.depositStatus)+(b.refund?' · kembali '+rp(b.refund):"")+'</span></div>';
  if(b.claim)h+='<div class="cgr-row"><span>Klaim kerusakan</span><span>'+esc(b.claim.note)+' · '+rp(b.claim.amount)+'</span></div>';
  if(b.status==="aktif"){
   h+='<div class="cgr-field"><label>Perpanjang (hari)</label><select id="ext_'+b.id+'"><option>1</option><option>2</option><option>3</option><option>7</option></select></div>'
   +'<button class="cgr-btn2" data-act="extend" data-id="'+b.id+'">Perpanjang &amp; bayar dari ChainlyBank</button>'
   +'<div class="cgr-field"><label>Foto kondisi saat pengembalian (nama file demo)</label><input id="photo_'+b.id+'" placeholder="kondisi-unit.jpg"></div>'
   +'<label class="cgr-check"><input type="checkbox" id="chk1_'+b.id+'"><span>Unit lengkap, aksesori utuh</span></label>'
   +'<label class="cgr-check"><input type="checkbox" id="chk2_'+b.id+'"><span>Tidak ada kerusakan baru</span></label>'
   +'<div class="cgr-field"><label>Terlambat berapa hari? (0 = tepat waktu)</label><input id="late_'+b.id+'" type="number" min="0" max="30" value="0"></div>'
   +'<div class="cgr-field"><label>Biaya kerusakan bila ada (Rp, 0 bila tidak ada)</label><input id="dmg_'+b.id+'" type="number" min="0" value="0"></div>'
   +'<button class="cgr-btn" data-act="returnUnit" data-id="'+b.id+'">Kembalikan unit &amp; proses deposit</button>';
  }
  return h+'</div>'}).join("")}
function ownerHtml(){
 return navHtml()
 +'<div class="cgr-panel"><h3>Sewakan barangmu</h3>'
 +'<div class="cgr-row"><span>Total penghasilan demo</span><b>'+rp(S.earnings)+'</b></div>'
 +'<div class="cgr-field"><label>Kategori</label><select id="own_cat">'+CATS.map(function(c){return '<option value="'+c[0]+'">'+c[1]+'</option>'}).join("")+'</select></div>'
 +'<div class="cgr-field"><label>Nama unit</label><input id="own_name" placeholder="cth. Toyota Rush 2022 / PS5 Slim"></div>'
 +'<div class="cgr-field"><label>Kota</label><input id="own_city" placeholder="Jakarta"></div>'
 +'<div style="display:flex;gap:8px"><div class="cgr-field" style="flex:1"><label>Harga/hari (Rp)</label><input id="own_price" type="number" min="10000" placeholder="150000"></div>'
 +'<div class="cgr-field" style="flex:1"><label>Deposit (Rp)</label><input id="own_deposit" type="number" min="0" placeholder="500000"></div></div>'
 +'<div class="cgr-field"><label>Spesifikasi (pisahkan koma)</label><input id="own_specs" placeholder="Matic, 7 kursi, AC"></div>'
 +'<div class="cgr-err" id="cgr_err"></div>'
 +'<button class="cgr-btn" data-act="listItem">Tayangkan unit</button>'
 +'<p class="cgr-meta">Unit langsung tampil di katalog Rental ChainlyGo. Komisi demo 10% dari biaya sewa.</p></div>'
 +(S.myListings.length?'<div class="cgr-grid">'+S.myListings.map(cardHtml).join("")+'</div>':"")}
function render(){
 if(!root)return;
 var html=S.view==="detail"?detailHtml():S.view==="checkout"?checkoutHtml()
  :S.view==="success"?successHtml():S.view==="mine"?mineHtml()
  :S.view==="owner"?ownerHtml():homeHtml();
 root.innerHTML='<div class="cgr">'+html+'</div>';
 var pe=document.getElementById("cgr_payextra");if(pe)pe.innerHTML=payExtraHtml();
 bind()}
function bind(){
 root.querySelectorAll("[data-act]").forEach(function(el){
  el.addEventListener("click",function(){
   var act=el.getAttribute("data-act"),v=el.getAttribute("data-v"),id=el.getAttribute("data-id");
   if(act==="cat"){S.cat=v;save();render()}
   else if(act==="nav"){S.view=v;save();render();window.scrollTo(0,0)}
   else if(act==="open"){S.itemId=id;S.addons={};S.view="detail";save();render();window.scrollTo(0,0)}
   else if(act==="backDetail"){S.view="detail";save();render()}
   else if(act==="toCheckout"){S.view="checkout";save();render();window.scrollTo(0,0)}
   else if(act==="verify"){
    var ktp=((document.getElementById("cgr_ktp")||{}).value||"").replace(/\D/g,"");
    var simEl=document.getElementById("cgr_sim");
    if(ktp.length!==16)return err("Nomor KTP demo harus 16 digit.");
    if(simEl&&simEl.value.replace(/\D/g,"").length<8)return err("Nomor SIM demo minimal 8 digit.");
    S.verified=true;save();render();toast("Identitas terverifikasi demo via ChainlyVerify")}
   else if(act==="pay")pay();
   else if(act==="extend"){
    var bk=S.bookings.filter(function(b){return b.id===id})[0];if(!bk)return;
    var days=parseInt((document.getElementById("ext_"+id)||{}).value||"1",10);
    var item=itemById(bk.itemId);var cost=(item?item.price:0)*days;
    var acct=bankAcct();
    if(!acct||(acct.balance||0)<cost)return toast("Saldo ChainlyBank kurang untuk perpanjangan "+rp(cost));
    bankTx("Perpanjang sewa "+bk.itemName+" "+days+" hari",-cost,"rental_extend",bk.ref);
    var end=new Date(bk.end+"T00:00:00");end.setDate(end.getDate()+days);
    bk.end=end.toISOString().slice(0,10);bk.days+=days;bk.paid+=cost;save();render();
    toast("Diperpanjang "+days+" hari, sampai "+bk.end)}
   else if(act==="returnUnit"){
    var bk2=S.bookings.filter(function(b){return b.id===id})[0];if(!bk2)return;
    if(!(document.getElementById("chk1_"+id)||{}).checked)return toast("Centang checklist kelengkapan unit dulu.");
    var late=Math.max(0,parseInt((document.getElementById("late_"+id)||{}).value||"0",10)||0);
    var dmg=Math.max(0,parseInt((document.getElementById("dmg_"+id)||{}).value||"0",10)||0);
    var item2=itemById(bk2.itemId)||{price:Math.round(bk2.rent/bk2.days)};
    var fee=lateFee(item2,late),deduct=Math.min(bk2.deposit,fee+dmg);
    var refund=bk2.deposit-deduct,extra=Math.max(0,fee+dmg-bk2.deposit);
    bk2.status="selesai";bk2.lateDays=late;bk2.refund=refund;
    bk2.depositStatus=refund>0?"dikembalikan":"habis untuk denda/kerusakan";
    bk2.returnPhoto=(document.getElementById("photo_"+id)||{}).value||"";
    if(dmg>0)bk2.claim={amount:dmg,note:"Kerusakan dilaporkan saat pengembalian",at:new Date().toISOString()};
    if(bk2.method.indexOf("ChainlyBank")>=0||bk2.method.indexOf("PayLater")>=0){
     if(refund>0)bankTx("Refund deposit sewa — "+bk2.itemName,refund,"rental_deposit_refund",bk2.ref);
     if(extra>0)bankTx("Denda telat/kerusakan sewa — "+bk2.itemName,-extra,"rental_late_fee",bk2.ref);
    }
    var ownerItem=S.myListings.some(function(x){return x.id===bk2.itemId});
    if(ownerItem)S.earnings+=Math.round(bk2.rent*0.9);
    save();render();
    toast("Unit kembali. Deposit kembali "+rp(refund)+(fee?" · denda telat "+rp(fee):"")+(dmg?" · kerusakan "+rp(dmg):""))}
   else if(act==="listItem"){
    var name=((document.getElementById("own_name")||{}).value||"").trim();
    var price=parseInt((document.getElementById("own_price")||{}).value||"0",10);
    if(name.length<4||!(price>=10000))return err("Isi nama unit dan harga/hari minimal Rp10.000.");
    var cat=(document.getElementById("own_cat")||{}).value||"mobil";
    S.myListings.unshift({id:"own"+Date.now().toString(36),cat:cat,name:name,
     city:((document.getElementById("own_city")||{}).value||"Jakarta").trim()||"Jakarta",
     price:price,deposit:parseInt((document.getElementById("own_deposit")||{}).value||"0",10)||0,
     rating:5.0,rented:0,owner:"Kamu (pemilik demo)",
     specs:(((document.getElementById("own_specs")||{}).value||"").split(",").map(function(s){return s.trim()}).filter(Boolean).slice(0,4).length
       ?((document.getElementById("own_specs")||{}).value||"").split(",").map(function(s){return s.trim()}).filter(Boolean).slice(0,4)
       :["Unit pemilik demo"]),
     req:cat==="mobil"?"KTP + SIM A":cat==="motor"?"KTP + SIM C":"KTP",color:"#0b6b4f",tag:"Baru"});
    S.cat=cat;S.view="home";save();render();toast("Unit tayang di katalog Rental")}})});
 root.querySelectorAll("[data-addon]").forEach(function(el){
  el.addEventListener("change",function(){S.addons[el.getAttribute("data-addon")]=el.checked;save();render()})});
 [["cgr_q","input",function(el){S.q=el.value;save();var pos=el.selectionStart;render();
   var n=document.getElementById("cgr_q");if(n){n.focus();n.setSelectionRange(pos,pos)}}],
  ["cgr_city","change",function(el){S.city=el.value;save();render()}],
  ["cgr_start","change",function(el){if(el.value)S.start=el.value;save();render()}],
  ["cgr_days","change",function(el){S.days=parseInt(el.value,10)||1;save();render()}],
  ["cgr_sort","change",function(el){S.sort=el.value;save();render()}],
  ["cgr_pts","change",function(el){S.usePoints=el.checked;save();render()}]
 ].forEach(function(cfg){var el=document.getElementById(cfg[0]);if(el)el.addEventListener(cfg[1],function(){cfg[2](el)})});
 root.querySelectorAll("input[name=cgr_pay]").forEach(function(el){
  el.addEventListener("change",function(){S.payMethod=el.value;save();render()})});
 var exp=document.getElementById("cgr_exp");
 if(exp)exp.addEventListener("input",function(){
  var d=exp.value.replace(/\D/g,"").slice(0,4);
  exp.value=d.length>2?d.slice(0,2)+"/"+d.slice(2):d})}
window.ChainlyRental={
 mount:function(el){
  root=typeof el==="string"?document.querySelector(el):el;
  if(!document.getElementById("cgr-style")){
   var st=document.createElement("style");st.id="cgr-style";st.textContent=CSS;document.head.appendChild(st)}
  handleSecureReturn();render()},
 quote:quote,lateFee:lateFee,items:ITEMS,
 _state:function(){return S},_render:render};
if(typeof module!=="undefined"&&module.exports)module.exports={quote:quote,lateFee:lateFee,items:ITEMS};
})();
