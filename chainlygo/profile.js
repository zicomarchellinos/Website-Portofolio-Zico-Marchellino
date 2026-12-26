/* ChainlyGo profile: 8 fitur menu Akun (26 Des 2026). Modul terpisah agar tidak bentrok checkout. */
(function(){
"use strict";
var KEY="chainlygo_profile_v1";
function P(){var p=lsGet(KEY,null)||{};
 p.travelers=p.travelers||[];p.wishlist=p.wishlist||[];
 p.favMethod=p.favMethod||"gobalance";p.oneTap=p.oneTap!==false;
 p.notif=p.notif||{price:true,schedule:true,promo:true,flash:true,quietFrom:"22:00",quietTo:"06:00"};
 p.lang=p.lang||"id";p.currency=p.currency||"IDR";
 p.security=p.security||{faceId:false,pinSet:false,devices:[]};
 return p}
function PS(p){lsSet(KEY,p);lsSet("chainlygo_favpay_v1",{method:p.favMethod,oneTap:p.oneTap});
 try{localStorage.setItem("chainlygo_fav_pay_v1",p.favMethod)}catch(e){}}
var RATES={IDR:{rate:1,sym:"Rp",dec:0},USD:{rate:16080,sym:"US$",dec:2},
 SGD:{rate:11950,sym:"S$",dec:2},MYR:{rate:3650,sym:"RM",dec:2}};
function money(idr){var p=P(),r=RATES[p.currency]||RATES.IDR;
 if(p.currency==="IDR")return rp(idr);
 return r.sym+(idr/r.rate).toLocaleString("en-US",{minimumFractionDigits:r.dec,maximumFractionDigits:r.dec})}
function T(id,en){return P().lang==="en"?en:id}
function sw(id,label,desc,on,fn){return '<div class="kv"><span><b>'+label+'</b>'+(desc?'<br><span class="note">'+desc+'</span>':'')
 +'</span><button class="btn btn-sm '+(on?"btn-blue":"btn-ghost")+'" id="'+id+'" aria-pressed="'+!!on+'" onclick="'+fn+'">'+(on?"Aktif":"Mati")+'</button></div>'}
function sec(id,title,body){return '<section class="panel" id="pf_'+id+'" style="margin-bottom:14px">'
 +'<h2 style="margin-top:0;font-size:18px">'+title+'</h2>'+body+'</section>'}

/* 1. Traveler tersimpan */
function travelersHtml(p){
 var list=p.travelers.map(function(t,i){
  return '<div class="kv"><span><b>'+esc(t.name)+'</b>'+(t.def?' <span class="badge ok">Utama</span>':'')
  +'<br><span class="note">'+esc(t.email||"-")+(t.phone?" · "+esc(t.phone):"")+(t.dob?" · lahir "+esc(t.dob):"")
  +" · "+esc(t.idType||"KTP")+'</span></span>'
  +'<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">'
  +(t.def?"":'<button class="btn btn-ghost btn-sm" onclick="pfTravelerDefault('+i+')">Jadikan utama</button>')
  +'<button class="btn btn-ghost btn-sm" onclick="pfTravelerDel('+i+')">Hapus</button></span></div>'}).join("");
 return (list||'<p class="note">Belum ada traveler. Simpan sekali, checkout berikutnya tinggal pilih.</p>')
 +'<div class="formgrid">'
 +fld("Nama lengkap",'<input id="pfTvName" placeholder="Sesuai KTP/paspor" autocomplete="name">',"c6")
 +fld("Email",'<input id="pfTvEmail" type="email" placeholder="nama@email.com" autocomplete="email">',"c6")
 +fld("No. HP",'<input id="pfTvPhone" type="tel" placeholder="08xxxxxxxxxx" autocomplete="tel">',"c4")
 +fld("Tanggal lahir",'<input id="pfTvDob" type="date">',"c4")
 +fld("Jenis ID",'<select id="pfTvId"><option>KTP</option><option>Paspor</option><option>SIM</option><option>KIA</option></select>',"c4")
 +'</div><div style="height:10px"></div><button class="btn btn-blue" onclick="pfTravelerAdd()">Simpan traveler</button>'}
window.pfTravelerAdd=function(){var p=P();
 var name=(document.getElementById("pfTvName")||{}).value||"";
 if(name.trim().length<3){toast("Isi nama traveler dulu (min. 3 huruf)");return}
 p.travelers.push({name:name.trim(),
  email:((document.getElementById("pfTvEmail")||{}).value||"").trim(),
  phone:((document.getElementById("pfTvPhone")||{}).value||"").trim(),
  dob:(document.getElementById("pfTvDob")||{}).value||"",
  idType:(document.getElementById("pfTvId")||{}).value||"KTP",
  def:p.travelers.length===0});
 PS(p);render();toast("Traveler tersimpan")};
window.pfTravelerDel=function(i){var p=P();p.travelers.splice(i,1);
 if(p.travelers.length&&!p.travelers.some(function(t){return t.def}))p.travelers[0].def=true;
 PS(p);render();toast("Traveler dihapus")};
window.pfTravelerDefault=function(i){var p=P();
 p.travelers.forEach(function(t,j){t.def=j===i});PS(p);render()};
window.pfUseTraveler=function(sel){var p=P();var t=p.travelers[+sel.value];if(!t)return;
 var n=document.getElementById("pax_name_0"),e=document.getElementById("pax_email_0");
 if(n)n.value=t.name;if(e&&t.email)e.value=t.email;
 if(UI.draft&&UI.draft.passengers&&UI.draft.passengers[0]){
  UI.draft.passengers[0].name=t.name;if(t.email)UI.draft.passengers[0].email=t.email}
 toast("Data "+t.name+" terisi di checkout")};

/* 2. Wishlist + price alert */
function wishKey(w){return (w.cat+"|"+w.title).toLowerCase()}
function wishlistHtml(p){
 var list=p.wishlist.map(function(w,i){
  var alerted=S.alerts.some(function(a){return a.label===w.title&&a.status==="aktif"});
  return '<div class="kv"><span><b>'+catIcon(w.cat)+" "+esc(w.title)+'</b>'
  +'<br><span class="note">'+catLabel(w.cat)+(w.line?" · "+esc(w.line):"")+'</span></span>'
  +'<span style="text-align:right"><b>'+money(w.price)+'</b><br>'
  +'<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;margin-top:6px">'
  +'<button class="btn btn-blue btn-sm" onclick="pfWishAlert('+i+')" '+(alerted?"disabled":"")+'>'
  +(alerted?"Dipantau":"Pantau harga -10%")+'</button>'
  +'<button class="btn btn-ghost btn-sm" onclick="pfWishDel('+i+')">Hapus</button></span></span></div>'}).join("");
 return (list||'<p class="note">Belum ada wishlist. Ketuk tombol Wishlist di halaman detail tiket/hotel, atau tambah manual di bawah.</p>')
 +'<div class="formgrid">'
 +fld("Rute / hotel favorit",'<input id="pfWishTitle" placeholder="Jakarta ke Tokyo">',"c6")
 +fld("Kategori",'<select id="pfWishCat"><option value="pesawat">Pesawat</option><option value="hotel">Hotel</option><option value="kereta">Kereta</option><option value="konser">Konser</option><option value="rental">Rental</option></select>',"c3")
 +fld("Harga sekarang (Rp)",'<input id="pfWishPrice" type="number" min="1" placeholder="1500000">',"c3")
 +'</div><div style="height:10px"></div><button class="btn btn-blue" onclick="pfWishAdd()">Tambah ke wishlist</button>'
 +' <button class="btn btn-ghost" onclick="go(\'alerts\')">Lihat price alert</button>'}
window.pfWishAdd=function(){var p=P();
 var title=((document.getElementById("pfWishTitle")||{}).value||"").trim();
 var price=+((document.getElementById("pfWishPrice")||{}).value||0);
 if(title.length<3||!(price>0)){toast("Isi nama dan harga wishlist dulu");return}
 var w={title:title,cat:(document.getElementById("pfWishCat")||{}).value||"pesawat",price:price,line:"",at:Date.now()};
 if(p.wishlist.some(function(x){return wishKey(x)===wishKey(w)})){toast("Sudah ada di wishlist");return}
 p.wishlist.unshift(w);PS(p);render();toast("Masuk wishlist")};
window.pfWishDel=function(i){var p=P();p.wishlist.splice(i,1);PS(p);render()};
window.pfWishAlert=function(i){var w=P().wishlist[i];if(!w)return;
 var a=createPriceAlert(w.title,w.cat,w.price,Math.round(w.price*0.9));
 if(a){render();toast("Price alert aktif, target "+rp(a.target))}};
window.pfWishFromDetail=function(){var d=UI.draft;if(!d||!d.item)return;var p=P();
 var w={title:d.item.title,cat:d.item.cat,price:unitPrice(),line:detailLine(d.item),at:Date.now()};
 if(p.wishlist.some(function(x){return wishKey(x)===wishKey(w)})){toast("Sudah ada di wishlist");return}
 p.wishlist.unshift(w);PS(p);toast("Masuk wishlist, pantau harganya di menu Akun");render()};

/* 3. Riwayat perjalanan + statistik */
function tripStats(){
 var act=S.bookings.filter(function(b){return b.status==="aktif"});
 var cities={},countries={},cats={},spend=0;
 act.forEach(function(b){spend+=b.total||0;cats[b.cat]=(cats[b.cat]||0)+1;
  var it=b.item||{};var dest=it.to||it.city||"";
  if(dest){cities[dest]=1;if(typeof INTL!=="undefined"&&INTL[dest])countries[dest]=1}});
 return{trips:act.length,cities:Object.keys(cities),countries:Object.keys(countries),
  cats:cats,spend:spend,recent:act.slice(0,5)}}
function historyHtml(){
 var s=tripStats();
 var bars=Object.keys(s.cats).map(function(c){
  var pct=s.trips?Math.round(s.cats[c]/s.trips*100):0;
  return '<div class="kv"><span>'+catIcon(c)+" "+catLabel(c)+'</span><b>'+s.cats[c]+' pesanan</b></div>'
  +'<div class="progress" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div>'}).join("");
 var recent=s.recent.map(function(b){
  return '<div class="kv"><span><b>'+esc(b.title)+'</b><br><span class="note">'
  +catLabel(b.cat)+" · "+esc(detailLine(b.item))+" · kode "+esc(b.code)+'</span></span><b>'+money(b.total)+'</b></div>'}).join("");
 return '<div class="formgrid" style="margin-top:0">'
 +'<div class="field c3"><label>Perjalanan</label><b style="font-size:22px">'+s.trips+'</b></div>'
 +'<div class="field c3"><label>Kota tujuan</label><b style="font-size:22px">'+s.cities.length+'</b></div>'
 +'<div class="field c3"><label>Negara</label><b style="font-size:22px">'+s.countries.length+'</b></div>'
 +'<div class="field c3"><label>Total belanja</label><b style="font-size:18px">'+money(s.spend)+'</b></div></div>'
 +(s.cities.length?'<p class="note">Tujuan: '+s.cities.map(esc).join(", ")+'</p>':"")
 +(bars||'<p class="note">Belum ada perjalanan. Pesanan aktifmu akan jadi statistik di sini.</p>')
 +(recent?'<h3 style="font-size:15px;margin:16px 0 4px">Terakhir</h3>'+recent:"")
 +'<div style="height:10px"></div><button class="btn btn-ghost" onclick="go(\'bookings\')">Semua pesanan</button>'}

/* 4. Level loyalty */
function loyaltyHtml(){
 var l=loyaltyTier(),pts=points();
 return '<div class="kv"><span>Tier GoPoints</span><b>'+l.name+(l.pct?" · diskon "+l.pct+"% maks "+rp(l.cap):"")+'</b></div>'
 +'<div class="kv"><span>Saldo poin Chainly</span><b>'+pts.balance.toLocaleString("id-ID")+' poin</b></div>'
 +'<div class="kv"><span>Belanja aktif terhitung</span><b>'+money(l.spend)+'</b></div>'
 +(l.next?'<p class="note">Belanja '+rp(l.toNext)+' lagi naik ke '+l.next.name+' (diskon '+l.next.pct+'%).</p>'
  +'<div class="progress" role="progressbar" aria-valuenow="'+l.progress+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+l.progress+'%"></i></div>'
  :'<p class="note">Tier tertinggi, diskon Platinum otomatis di checkout.</p>')
 +'<p class="note">Benefit: diskon tier otomatis, poin dari tiap pesanan, voucher poin, antrian prioritas flash sale untuk member Prime.</p>'
 +'<button class="btn btn-ghost" onclick="go(\'loyalty\')">Detail GoPoints</button>'}

/* 5. Metode favorit 1-tap */
var METHODS=[["gobalance","Saldo ChainlyGo","Debit saldo, PIN 6 digit"],
 ["chainlycard","Kartu ChainlyCard","Debit/kredit, verifikasi ChainlySecure"],
 ["qris","QRIS by ChainlySecure","Scan QR di ChainlyBank"]];
function favHtml(p){
 return METHODS.map(function(m){
  return '<label class="payopt'+(p.favMethod===m[0]?" sel":"")+'">'
  +'<input type="radio" name="pfFav" '+(p.favMethod===m[0]?"checked":"")
  +' onchange="pfFavSet(\''+m[0]+'\')"><span style="flex:1"><b>'+m[1]+'</b>'
  +'<br><span class="note">'+m[2]+'</span></span>'
  +(p.favMethod===m[0]?'<span class="badge ok">Favorit</span>':"")+'</label>'}).join("")
 +sw("pfOneTap","1-tap bayar","Metode favorit terpilih otomatis di checkout, konfirmasi Face ID/PIN",p.oneTap,"pfOneTapToggle()")
 +'<p class="note">Checkout tetap hanya 3 metode ini, bisa campur poin sebagian.</p>'}
window.pfFavSet=function(m){var p=P();p.favMethod=m;PS(p);render();toast("Metode favorit disimpan")};
window.pfOneTapToggle=function(){var p=P();p.oneTap=!p.oneTap;PS(p);render()};

/* 6. Notifikasi pintar */
function notifHtml(p){var n=p.notif;
 return sw("pfNPrice","Alert harga turun","Dari wishlist dan Pantau Harga",n.price,"pfNotifToggle('price')")
 +sw("pfNSched","Perubahan jadwal","Delay, gate, jam tayang, pengingat check-in",n.schedule,"pfNotifToggle('schedule')")
 +sw("pfNPromo","Promo dan voucher","Voucher baru dan yang mau kedaluwarsa",n.promo,"pfNotifToggle('promo')")
 +sw("pfNFlash","Flash sale","War tiket dan antrian dibuka",n.flash,"pfNotifToggle('flash')")
 +'<div class="formgrid">'
 +fld("Jam tenang mulai",'<input id="pfQuietFrom" type="time" value="'+esc(n.quietFrom)+'">',"c6")
 +fld("Jam tenang selesai",'<input id="pfQuietTo" type="time" value="'+esc(n.quietTo)+'">',"c6")
 +'</div><div style="height:10px"></div><button class="btn btn-blue" onclick="pfQuietSave()">Simpan jam tenang</button>'
 +' <button class="btn btn-ghost" onclick="go(\'notifs\')">Lihat notifikasi</button>'}
window.pfNotifToggle=function(k){var p=P();p.notif[k]=!p.notif[k];PS(p);render()};
window.pfQuietSave=function(){var p=P();
 p.notif.quietFrom=(document.getElementById("pfQuietFrom")||{}).value||"22:00";
 p.notif.quietTo=(document.getElementById("pfQuietTo")||{}).value||"06:00";
 PS(p);toast("Jam tenang "+p.notif.quietFrom+"-"+p.notif.quietTo+" disimpan")};

/* 7. Bahasa & mata uang */
function localeHtml(p){
 return '<div class="formgrid" style="margin-top:0">'
 +fld("Bahasa",'<select id="pfLang" onchange="pfLocaleSet()"><option value="id"'+(p.lang==="id"?" selected":"")+'>Bahasa Indonesia</option><option value="en"'+(p.lang==="en"?" selected":"")+'>English</option></select>',"c6")
 +fld("Mata uang tampilan",'<select id="pfCur" onchange="pfLocaleSet()">'
  +Object.keys(RATES).map(function(c){return '<option'+(p.currency===c?" selected":"")+'>'+c+'</option>'}).join("")
  +'</select>',"c6")+'</div>'
 +'<p class="note">'+T("Harga di profil dan wishlist tampil dalam mata uang pilihan (kurs demo). Checkout tetap ditagih Rupiah.",
   "Profile and wishlist prices use your display currency (demo rates). Checkout is still billed in Rupiah.")+'</p>'
 +'<div class="kv"><span>Contoh Rp1.000.000</span><b>'+money(1000000)+'</b></div>'}
window.pfLocaleSet=function(){var p=P();
 p.lang=(document.getElementById("pfLang")||{}).value||"id";
 p.currency=(document.getElementById("pfCur")||{}).value||"IDR";
 PS(p);document.documentElement.lang=p.lang;render();
 toast(p.lang==="en"?"Language and currency saved":"Bahasa dan mata uang disimpan")};

/* 8. Keamanan */
function securityHtml(p){
 var id=identityState();
 var dev=p.security.devices;
 return '<div class="kv"><span>ChainlyVerify</span><b>'
 +(id&&id.verified?"✓ "+esc(id.level||"Verified")+" · "+esc(id.nikMasked||""):"Belum terverifikasi")+'</b></div>'
 +'<button class="btn btn-ghost btn-sm" onclick="identityModal()">Verifikasi di ChainlyVerify</button>'
 +'<div class="kv" style="margin-top:12px"><span>PIN pembayaran</span><b>'+(p.security.pinSet?"Sudah diatur":"PIN demo bawaan")+'</b></div>'
 +'<div class="formgrid">'+fld("PIN baru 6 digit",'<input id="pfPinNew" type="password" inputmode="numeric" maxlength="6" placeholder="••••••">',"c6")
 +'<div class="field c6"><label>&nbsp;</label><button class="btn btn-blue" onclick="pfPinSave()">Ganti PIN</button></div></div>'
 +sw("pfFace","Face ID untuk 1-tap bayar","Konfirmasi wajah/biometrik sebelum bayar metode favorit",p.security.faceId,"pfFaceToggle()")
 +'<h3 style="font-size:15px;margin:16px 0 4px">Perangkat login</h3>'
 +(dev.length?dev.map(function(d,i){
   return '<div class="kv"><span><b>'+esc(d.name)+'</b>'+(d.current?' <span class="badge ok">Perangkat ini</span>':'')
   +'<br><span class="note">Terakhir aktif '+esc(d.last)+'</span></span>'
   +(d.current?"":'<button class="btn btn-ghost btn-sm" onclick="pfDeviceRevoke('+i+')">Keluarkan</button>')+'</div>'}).join("")
  :'<p class="note">Belum ada perangkat tercatat.</p>')
 +'<button class="btn btn-ghost btn-sm" onclick="pfDeviceAdd()">Catat perangkat ini</button>'
 +'<p class="note">Demo: jangan pakai PIN/NIK asli. Verifikasi asli hanya di ChainlyVerify.</p>'}
window.pfPinSave=function(){var v=((document.getElementById("pfPinNew")||{}).value||"").trim();
 if(!/^\d{6}$/.test(v)){toast("PIN harus 6 digit angka");return}
 var p=P();p.security.pinSet=true;p.security.pinHash=(typeof pinHash==="function")?pinHash(v):"djb2-set";
 PS(p);render();toast("PIN pembayaran diganti (demo)")};
window.pfFaceToggle=function(){var p=P();p.security.faceId=!p.security.faceId;PS(p);render();
 toast(p.security.faceId?"Face ID 1-tap aktif (demo)":"Face ID dimatikan")};
window.pfDeviceAdd=function(){var p=P();
 var ua=navigator.userAgent||"";
 var name=/Android/i.test(ua)?"HP Android":/iPhone|iPad/i.test(ua)?"iPhone/iPad":"Browser desktop";
 p.security.devices=p.security.devices.filter(function(d){return !d.current});
 p.security.devices.unshift({name:name,current:true,last:new Date().toLocaleString("id-ID")});
 if(p.security.devices.length<2)p.security.devices.push({name:"Browser lain (demo)",current:false,last:"kemarin"});
 PS(p);render();toast("Perangkat tercatat")};
window.pfDeviceRevoke=function(i){var p=P();p.security.devices.splice(i,1);PS(p);render();
 toast("Perangkat dikeluarkan dari akun (demo)")};

/* ---------- halaman profil ---------- */
function viewProfile(){
 var p=P(),id=identity(),pts=points();
 var chips=[["traveler","Traveler"],["wishlist","Wishlist"],["history","Riwayat"],
  ["loyalty","Loyalty"],["fav","Metode favorit"],["notif","Notifikasi"],
  ["locale","Bahasa & mata uang"],["security","Keamanan"]];
 return '<div class="wrap"><h1 class="page">'+T("Akun saya","My account")+'</h1>'
 +'<section class="panel" style="margin-bottom:14px"><div class="kv"><span><b style="font-size:18px">'
 +(id.name?esc(id.name):"Tamu demo")+'</b><br><span class="note">'
 +(id.email?esc(id.email):"Belum login ChainlySSO")+'</span></span>'
 +'<span style="text-align:right"><b>'+loyaltyTier().name+'</b><br><span class="note">'
 +pts.balance.toLocaleString("id-ID")+' poin · Saldo '+money(goWallet().balance)+'</span></span></div>'
 +(id.name?"":'<a href="/chainlyid/">Login ChainlySSO</a> ')
 +'<div class="toolbar" style="margin-bottom:0">'
 +chips.map(function(c){return '<button class="chip" onclick="document.getElementById(\'pf_'+c[0]+'\').scrollIntoView({behavior:\'smooth\'})">'+c[1]+'</button>'}).join("")
 +'</div></section>'
 +sec("traveler","1. Traveler tersimpan",travelersHtml(p))
 +sec("wishlist","2. Wishlist dan price alert",wishlistHtml(p))
 +sec("history","3. Riwayat perjalanan",historyHtml())
 +sec("loyalty","4. Level loyalty GoPoints",loyaltyHtml())
 +sec("fav","5. Metode favorit dan 1-tap bayar",favHtml(p))
 +sec("notif","6. Notifikasi pintar",notifHtml(p))
 +sec("locale","7. Bahasa dan mata uang",localeHtml(p))
 +sec("security","8. Keamanan",securityHtml(p))
 +'</div>'}

/* ---------- hooks ke app utama ---------- */
var origRender=window.render,origNotify=window.notify;
window.profileModal=function(){go("profile")};
window.render=function(){
 if(UI.view==="profile"){renderChrome();
  document.getElementById("app").innerHTML=viewProfile();return}
 origRender();
 try{
  var p=P();
  if(UI.view==="detail"&&UI.draft&&UI.draft.item){
   var aside=document.querySelector("#app aside.panel");
   if(aside&&!document.getElementById("pfWishBtn")){
    var b=document.createElement("button");
    b.id="pfWishBtn";b.className="btn btn-ghost";b.style.cssText="width:100%;margin-top:8px";
    b.textContent="♡ Tambah ke wishlist";b.onclick=window.pfWishFromDetail;
    aside.appendChild(b)}}
  if(UI.view==="checkout"&&UI.draft){
   if(p.oneTap&&!UI.draft._pfFavApplied){UI.draft._pfFavApplied=true;
    if(UI.draft.pay!==p.favMethod){UI.draft.pay=p.favMethod;origRender()}}
   var pax0=document.getElementById("pax_name_0");
   if(pax0&&p.travelers.length&&!document.getElementById("pfTravelerSel")){
    var wrap=document.createElement("div");wrap.className="field";wrap.style.marginBottom="12px";
    wrap.innerHTML='<label>Traveler tersimpan</label><select id="pfTravelerSel" onchange="pfUseTraveler(this)">'
     +'<option value="">Pilih traveler...</option>'
     +p.travelers.map(function(t,i){return '<option value="'+i+'">'+esc(t.name)+(t.def?" (utama)":"")+'</option>'}).join("")
     +'</select>';
    var secEl=pax0.closest("section")||pax0.parentNode;
    secEl.insertBefore(wrap,secEl.children[1]||null)}}}
 catch(e){}};
window.notify=function(title,body){
 var n=P().notif,t=(title+" "+body).toLowerCase();
 if(/harga turun|price/.test(t)&&!n.price)return;
 if(/jadwal|delay|gate|check-in/.test(t)&&!n.schedule)return;
 if(/voucher|promo/.test(t)&&!n.promo)return;
 if(/flash/.test(t)&&!n.flash)return;
 origNotify(title,body)};
document.documentElement.lang=P().lang;
window.ChainlyGoProfile={state:P,stats:tripStats,money:money};
})();
