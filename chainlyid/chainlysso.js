/* ChainlySSO client v1 — satu akun untuk semua project Chainly di zmsg.my.id.
   Pasang: <script src="/chainlyid/chainlysso.js" data-app="slug-app" defer></script>
   API: window.ChainlySSO = {version, user(), login(), logout(), logoutAll(),
        onChange(fn), updateProfile({name,photo}), renderChip(el)}
   Sesi bersama: localStorage "chainlysso.session.v1" (dicerminkan ke kunci lama
   "chainlyid_session" agar demo lama tetap jalan). Profil: "chainlysso.profile.v1"
   dicerminkan ke "chainlyid_profile". Semua app satu origin, jadi login sekali
   dikenali di mana-mana; perubahan profil & logout menyebar via event "storage". */
(function () {
  "use strict";
  var VERSION = "1.4.0";
  var K_SESS = "chainlysso.session.v1", K_PROF = "chainlysso.profile.v1",
      K_ACCESS = "chainlysso.access.v1", K_LOGOUT = "chainlysso.logout.v1";
  var L_SESS = "chainlyid_session", L_PROF = "chainlyid_profile",
      L_ACC = "chainlyid_account", L_ACT = "chainlyid_activity";
  var TTL = 7 * 24 * 3600 * 1000;
  var K_EPOCH = "chainlysso.epoch.v1", K_SEC = "chainlyid_security";
  var script = document.currentScript;
  var APP = (script && script.getAttribute("data-app")) ||
            (location.pathname.split("/").filter(Boolean)[0] || "portal");
  var APP_NAME = (script && script.getAttribute("data-app-name")) || APP;
  var listeners = [];

  function read(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function write(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function legacySession() { var s = read(L_SESS); return s && s.email ? s : null; }
  function account() { var a = read(L_ACC); return a && a.email ? a : null; }
  function profile() { return read(K_PROF) || read(L_PROF) || {}; }

  function djb2(str){var h=5381;for(var i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;return "djb2-"+h.toString(16)}
  function security(){ return read(K_SEC) || {}; }
  function sessionValid(s) {
    if (!s || !s.email) return false;
    var now = Date.now();
    if (s.expiresAt && now > s.expiresAt) return false;
    var epoch = read(K_EPOCH);
    if (epoch && s.epoch && s.epoch !== epoch) return false; // logout-all merotasi epoch
    var sec = security();
    if (s.sid && Array.isArray(sec.revokedSids) && sec.revokedSids.indexOf(s.sid) >= 0) return false;
    if (s.integrity && s.sid && s.expiresAt &&
        s.integrity !== djb2([s.email, s.sid, s.expiresAt, s.epoch].join("|"))) return false;
    var timeoutMin = sec.settings && sec.settings.timeoutMin;
    if (timeoutMin && timeoutMin < 10080 && s.lastActivity &&
        now - s.lastActivity > timeoutMin * 60000) return false; // idle timeout
    return true;
  }
  function currentUser() {
    var s = read(K_SESS);
    if (s && s.email && !sessionValid(s)) { expire(); return null; }
    if (!s || !s.email) { // adopsi sesi lama dari portal/demo lama
      var l = legacySession();
      if (l) { s = adopt(l); }
    }
    if (!s || !s.email) return null;
    var p = profile(), a = account();
    return {
      id: s.id || s.email, email: s.email,
      name: p.name || (a && a.email === s.email && a.name) || s.name || s.email,
      photo: p.photoDataUrl || p.photo || s.photo || null,
      provider: s.provider || s.via || "ChainlySSO",
      issuedAt: s.issuedAt || s.loginAt || null,
      expiresAt: s.expiresAt || null
    };
  }
  function adopt(l) {
    var now = Date.now();
    var sec = security();
    var timeoutMs = ((sec.settings && sec.settings.timeoutMin) || 10080) * 60000;
    var s = { id: l.email, sid: l.sid || null, epoch: l.epoch || read(K_EPOCH) || null,
      email: l.email, name: l.name || l.email, photo: l.photo || null,
      provider: l.via || "ChainlySSO", issuedAt: l.loginAt || new Date(now).toISOString(),
      expiresAt: l.expiresAt || now + Math.min(TTL, timeoutMs), lastActivity: now };
    if (s.sid && s.expiresAt)
      s.integrity = djb2([s.email, s.sid, s.expiresAt, s.epoch].join("|"));
    if (!sessionValid(s)) { expire(); return null; }
    write(K_SESS, s); return s;
  }
  function mirror(s) { // tulis balik ke kunci lama supaya demo lama sinkron
    if (!s) { write(L_SESS, null); return; }
    write(L_SESS, { email: s.email, name: s.name, loginAt: s.issuedAt, via: "ChainlySSO",
      sid: s.sid || null, epoch: s.epoch || null, expiresAt: s.expiresAt || null });
  }
  function expire() {
    write(K_SESS, null); write(L_SESS, null);
    toast("Sesi ChainlySSO kamu sudah kedaluwarsa. Silakan masuk lagi.");
    emit();
  }
  function login() {
    var back = location.pathname + location.search + location.hash;
    location.href = "/chainlyid/?authorize=" + encodeURIComponent(APP) +
      "&redirect=" + encodeURIComponent(back) + "&scope=openid%20profile%20email";
  }
  function logout() {
    var s = read(K_SESS);
    if (s && s.sid) { var sec = security();
      sec.revokedSids = (Array.isArray(sec.revokedSids) ? sec.revokedSids : []).concat([s.sid]).slice(-100);
      sec.sessions = (Array.isArray(sec.sessions) ? sec.sessions : []).filter(function (x) { return x.sid !== s.sid; });
      write(K_SEC, sec); }
    write(K_EPOCH, "ep_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
    write(K_SESS, null); write(L_SESS, null);
    write(K_LOGOUT, { at: Date.now(), from: APP }); // tab/app lain ikut keluar
    emit(); renderChip();
  }
  function updateProfile(patch) {
    var p = profile();
    if (patch.name) p.name = patch.name;
    if (patch.photo !== undefined) p.photoDataUrl = patch.photo;
    p.updatedAt = new Date().toISOString();
    write(K_PROF, p); write(L_PROF, p);
    var a = account(), u = currentUser();
    if (a && u && a.email === u.email && patch.name) { a.name = patch.name; write(L_ACC, a); }
    emit(); renderChip();
    return currentUser();
  }
  function reportAccess() {
    var u = currentUser(); if (!u) return;
    var log = read(K_ACCESS) || {}; if (typeof log !== "object" || Array.isArray(log)) log = {};
    log[APP] = { app: APP_NAME, path: location.pathname, email: u.email, lastAccess: new Date().toISOString() };
    write(K_ACCESS, log);
    var act = read(L_ACT) || []; if (!Array.isArray(act)) act = [];
    var now = Date.now();
    var dup = act.some(function (e) { return e && e.app === APP_NAME && e.email === u.email &&
      e.type === "visit" && now - Date.parse(e.at) < 60000 && now - Date.parse(e.at) >= 0; });
    if (!dup) { act.push({ app: APP_NAME, path: location.pathname, at: new Date(now).toISOString(), email: u.email, type: "visit" });
      write(L_ACT, act.slice(-100)); }
  }
  function emit() { var u = currentUser(); listeners.forEach(function (f) { try { f(u); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent("chainlysso:change", { detail: u })); } catch (e) {}
    syncDom(u); }
  function syncDom(u) {
    document.documentElement.setAttribute("data-chainlysso", u ? "in" : "out");
    document.querySelectorAll("[data-sso-name]").forEach(function (el) { el.textContent = u ? u.name : ""; });
    document.querySelectorAll("[data-sso-email]").forEach(function (el) { el.textContent = u ? u.email : ""; });
    document.querySelectorAll("[data-sso-photo]").forEach(function (el) {
      if (u && u.photo) { el.src = u.photo; el.style.display = ""; } else el.style.display = "none"; });
  }
  function toast(msg) {
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0B4FD6;color:#fff;" +
      "border:1px solid #0B6BFF;border-radius:999px;padding:12px 20px;font:700 14px system-ui;z-index:10002;max-width:92vw;text-align:center";
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200);
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var chipEl = null;
  function renderChip(host) {
    if (host) chipEl = host;
    if (!chipEl) {
      chipEl = document.getElementById("chainlysso-chip");
      if (!chipEl) {
        chipEl = document.createElement("span"); chipEl.id = "chainlysso-chip";
        var h = document.querySelector("header .nav-in") || document.querySelector("header .wrap") ||
                document.querySelector("header") || document.body;
        h.appendChild(chipEl);
      }
    }
    // sembunyikan chip lama agar tidak dobel
    var old = document.getElementById("cidWrap"); if (old) old.style.display = "none";
    var u = currentUser();
    /* Logo/pill profil simple: putih flat, border tipis, tanpa gradasi/shadow. */
    var btn = "display:inline-flex;align-items:center;gap:7px;background:#fff;color:#0B2A52;" +
      "border:1px solid #D6E4F5;border-radius:999px;padding:4px 12px 4px 4px;" +
      "font:600 13px system-ui;cursor:pointer;min-height:34px;max-width:min(72vw,300px);box-shadow:none";
    if (!u) {
      chipEl.innerHTML = '<button type="button" id="csso-login" style="' + btn + 'padding:6px 16px">' +
        '<span style="width:8px;height:8px;border-radius:50%;background:#0B6BFF;display:inline-block"></span>' +
        "Masuk dengan ChainlySSO</button>";
      chipEl.querySelector("#csso-login").onclick = login;
      return;
    }
    var ava = u.photo
      ? '<img src="' + esc(u.photo) + '" alt="" style="width:24px;height:24px;border-radius:50%;object-fit:cover">'
      : '<span style="width:24px;height:24px;border-radius:50%;background:#E8F0FE;color:#0B5ED7;font-size:12px;color:#fff;display:inline-flex;' +
        'align-items:center;justify-content:center;font-weight:800">' + esc((u.name || "C").trim().charAt(0).toUpperCase()) + "</span>";
    chipEl.innerHTML =
      '<span style="position:relative;display:inline-block"><button type="button" id="csso-chip" aria-haspopup="true" style="' + btn + '">' +
      ava + '<span data-sso-name style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">' + esc(u.name) + '</span>' +
      '<span style="color:#0B5ED7;font-size:11px;font-weight:600">ChainlySSO</span></button>' +
      '<span id="csso-menu" style="display:none;position:absolute;right:0;top:calc(100% + 8px);background:#fff;color:#0B4FD6;' +
      'border:1px solid #DCE9E0;border-radius:14px;box-shadow:0 18px 44px rgba(0,60,30,.25);padding:14px;min-width:230px;z-index:10001;text-align:left">' +
      '<span style="display:block;font-weight:800" data-sso-name>' + esc(u.name) + "</span>" +
      '<span style="display:block;font-size:12px;color:#5A5A5A;margin-bottom:10px" data-sso-email>' + esc(u.email) + "</span>" +
      '<a href="/chainlyid/" style="display:block;padding:8px 0;color:#0B4FD6;font-weight:700;text-decoration:none">Portal ChainlySSO</a>' +
      '<a href="/ecosystem/" style="display:block;padding:8px 0;color:#0B4FD6;font-weight:700;text-decoration:none">Ekosistem Chainly</a>' +
      '<button type="button" id="csso-out" style="margin-top:8px;width:100%;background:#7a1f1a;color:#fff;border:0;' +
      'border-radius:10px;padding:10px;font:700 13px system-ui;cursor:pointer;min-height:40px">Keluar dari semua aplikasi</button>' +
      "</span></span>";
    var menu = chipEl.querySelector("#csso-menu");
    chipEl.querySelector("#csso-chip").onclick = function (e) {
      e.stopPropagation(); menu.style.display = menu.style.display === "none" ? "block" : "none"; };
    chipEl.querySelector("#csso-out").onclick = function () { logout(); toast("Sudah keluar dari ChainlySSO di semua aplikasi."); };
    document.addEventListener("click", function (e) { if (!chipEl.contains(e.target)) menu.style.display = "none"; });
  }

  window.addEventListener("storage", function (e) {
    if ([K_SESS, K_PROF, K_LOGOUT, K_EPOCH, K_SEC, L_SESS, L_PROF, L_ACC].indexOf(e.key) >= 0) {
      // sesi lama berubah (login/logout di portal atau demo lama) -> cerminkan
      if (e.key === L_SESS) { var l = legacySession(); if (l) adopt(l); else write(K_SESS, null); }
      if (e.key === L_PROF && e.newValue) write(K_PROF, read(L_PROF));
      emit(); renderChip();
    }
  });

  window.ChainlySSO = {
    version: VERSION, app: APP, user: currentUser, login: login,
    logout: logout, logoutAll: logout, updateProfile: updateProfile,
    renderChip: renderChip,
    onChange: function (fn) { listeners.push(fn); fn(currentUser()); }
  };

  var lastTouch = 0;
  function touch() {
    var now = Date.now(); if (now - lastTouch < 30000) return; lastTouch = now;
    var s = read(K_SESS); if (!s || !s.email) return;
    if (!sessionValid(s)) { expire(); renderChip(); return; }
    s.lastActivity = now; write(K_SESS, s);
    var sec = security();
    if (s.sid && Array.isArray(sec.sessions)) {
      var changed = false;
      sec.sessions.forEach(function (x) { if (x.sid === s.sid) { x.lastActive = new Date(now).toISOString(); changed = true; } });
      if (changed) write(K_SEC, sec);
    }
  }
  ["click", "keydown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, touch, { passive: true }); });
  setInterval(function () {
    var s = read(K_SESS);
    if (s && s.email && !sessionValid(s)) { expire(); renderChip(); }
  }, 30000);
  function init() {
    var u = currentUser();
    if (u) { var s = read(K_SESS); mirror(s); reportAccess(); }
    if(!(script&&script.getAttribute("data-chip")==="off"))renderChip(); emit();
    // chip lama mungkin dirender belakangan oleh snippet lama
    setTimeout(function () { var old = document.getElementById("cidWrap"); if (old) old.style.display = "none"; }, 600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* ===== ChainlyDB: database Firebase chainlysso untuk SEMUA aplikasi Chainly =====
   Zico 29 Des 2026: "semua aplikasi pake database di firebase" + ChainlySocial juga sama.
   Config project baru "chainlysso" diisi saat browser task selesai:
   window.CHAINLYSSO_FIREBASE_CONFIG atau localStorage "chainlysso.firebase.config.v1".
   Selama config kosong: tidak ada config karangan, data lokal (localStorage) berlabel.
   Model: chainlysso_users/{uid} (profil+bank), .../apps/{appId} (state per aplikasi),
   chainlysso_directory/{uid} (nama/@username/no rekening/foto, tanpa email),
   chainlysso_transfers/{id} (transfer sesama user, status pending->claimed).
   Migrasi lokal naik saat login Firebase pertama; konflik updatedAt terbaru menang. */
(function () {
  "use strict";
  function read(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
  function config(){
    if(window.CHAINLYSSO_FIREBASE_CONFIG&&window.CHAINLYSSO_FIREBASE_CONFIG.apiKey)
      return window.CHAINLYSSO_FIREBASE_CONFIG;
    var c=read("chainlysso.firebase.config.v1");
    if(c&&c.apiKey&&c.projectId==="chainlysso")return c;
    return {"apiKey": "AIzaSyDxJ8oAAUghAzkqWeIPWq1eLz5vav7MClo", "authDomain": "chainlysso.firebaseapp.com", "projectId": "chainlysso", "storageBucket": "chainlysso.firebasestorage.app", "messagingSenderId": "595629141768", "appId": "1:595629141768:web:e7f8bb9e77601a360e46bd"};
  }
  var APP_KEYS={
    "chainly-superapp":["chainlyid_profile","chainly_wallet","chainly_points","chainlysuperapp_txs_v1","chainlysuperapp_settings_v1","chainlysuperapp_prefs_v1","chainlysuperapp_favs_v1","chainlysuperapp_hidden_v1","chainlysuperapp_missions_v1","chainlysuperapp_notif_v1"],
    "chainlybank":["chainlybank_state","chainlybank_notifications","chainly_points","chainly_wallet","chainlycard_state_v1","chainlymarketplace_state_v1","chainly_va_registry_v1"],
    "chainlypay":["chainlypay_state_v1","chainly_points"],
    "chainlymarketplace":["chainlymarketplace_state_v1","chainly_va_registry_v1","chainlymarketplace_qris_v1","chainly_wallet","chainly_points","chainlybank_state"],
    "chainlyfinance":["chainlyfinance_state_v1"],
    "chainlyjobs":["chainlyjobs_state_v1"],
    "chainlydocs":["chainlydocs_state_v1"],
    "chainlyverify":["chainlyverify_status_v1"],
    "chainlymusic":["chainlymusic_state_v1"],
    "chainlyvideo":["chainlyvideo_state_v1"],
    "chainlyedu":["chainlyedu_state_v1"],
    "chainlygo":["chainlygo_state_v1"],
    "chainlyglobal":["chainlyglobal_state_v1"],
    "chainlycard":["chainlycard_state_v1","chainlycard_summary_v1","chainly_wallet","chainly_points","chainlybank_state"],
    "chainlysocial":["chainlychat_v1"]
  };
  var state={status:config()?"menghubungkan":"menunggu-config",uid:null,app:null,ready:false};
  var fb=null,auth=null,db=null,saveTimer=null,currentKeys=[];
  function withTimeout(promise,ms,label){return new Promise(function(res,rej){
    var done=false,t=setTimeout(function(){if(!done){done=true;
      var e=new Error("timeout:"+(label||"firebase"));e.code="chainly/timeout";rej(e)}},ms||8000);
    Promise.resolve(promise).then(function(v){if(!done){done=true;clearTimeout(t);res(v)}},
      function(e){if(!done){done=true;clearTimeout(t);rej(e)}});});}
  function load(src){return withTimeout(new Promise(function(res,rej){
    var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;
    document.head.appendChild(s);}),8000,"muat-sdk-firebase");}
  var fbPromise=null;
  /* PENTING (akar norek tidak terdaftar): portal memuat SDK 10.12.2 dan login
     Google di instance itu. Versi lama ChainlyDB memuat ulang SDK 10.14.1,
     menimpa global firebase -> app baru yang sesi auth-nya belum ter-restore,
     sehingga tulis Firestore berjalan TANPA auth -> permission-denied yang
     ditelan fallback pending-sync. Sekarang: pakai ulang instance firebase
     yang sudah ada, muat komponen yang kurang dengan versi SDK yang sama. */
  function ensureFirebase(){
    if(fb)return Promise.resolve(fb);
    if(fbPromise)return fbPromise;
    var cfg=config();if(!cfg)return Promise.reject(new Error("config-pending"));
    function base(){var v=(window.firebase&&firebase.SDK_VERSION)||"10.12.2";
      return "https://www.gstatic.com/firebasejs/"+v+"/"}
    var chain=Promise.resolve();
    if(!window.firebase)chain=chain.then(function(){return load(base()+"firebase-app-compat.js")});
    chain=chain.then(function(){
      var app;try{app=firebase.app("chainlysso")}catch(e){app=firebase.initializeApp(cfg,"chainlysso")}
      var need=Promise.resolve();
      if(typeof app.auth!=="function")need=need.then(function(){return load(base()+"firebase-auth-compat.js")});
      if(typeof app.firestore!=="function")need=need.then(function(){return load(base()+"firebase-firestore-compat.js")});
      return need.then(function(){return app});
    }).then(function(app){
      auth=app.auth();db=app.firestore();fb={app:app,auth:auth,db:db};return fb;
    });
    fbPromise=chain.catch(function(e){fbPromise=null;throw e});
    return fbPromise;
  }
  function collect(keys){var d={};keys.forEach(function(k){var v=read(k);if(v!=null)d[k]=v});return d}
  function applyData(d){Object.keys(d||{}).forEach(function(k){
    try{localStorage.setItem(k,JSON.stringify(d[k]))}catch(e){}})}
  function appRef(){return db.collection("chainlysso_users").doc(state.uid)
    .collection("apps").doc(state.app)}
  function saveNow(){
    if(!state.ready||!state.uid)return Promise.resolve(false);
    var now=Date.now();lastWritten=now;
    try{localStorage.setItem("chainlydb."+state.app+".updatedAt",String(now))}catch(e){}
    try{var w=read("chainly_wallet"),pts=read("chainly_points"),prof=read("chainlyid_profile");
      var shared={updatedAt:now};
      if(pts!=null)shared.points=pts;
      if(prof)shared.profile=prof;
      var userRef=db.collection("chainlysso_users").doc(state.uid);
      var walletAt=w&&w.updatedAt?Date.parse(w.updatedAt)||0:0;
      userRef.get().then(function(snap){
        var d=snap.exists?snap.data():{};
        /* Kredit masuk (QRIS/transfer) menulis saldo+updatedAt di Firestore.
           Mirror wallet lokal yang lebih tua TIDAK boleh menimpanya kembali,
           itu penyebab "saldo tidak masuk" walau klaim berhasil. */
        if(w&&typeof w.balance==="number"&&
           !((+d.updatedAt||0)>walletAt&&d.bank&&typeof d.bank.balance==="number"&&d.bank.balance!==w.balance))
          shared.bank=Object.assign({},d.bank||{},{balance:w.balance});
        return userRef.set(shared,{merge:true});
      }).catch(function(){});
    }catch(e){}
    return appRef().set({data:collect(currentKeys),updatedAt:now},{merge:true})
      .then(function(){state.status="tersinkron";return true})
      .catch(function(){state.status="gagal-sinkron-lokal-aman";return false});
  }
  function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,1200)}
  function init(appId,keys){
    state.app=appId||state.app||"app";
    currentKeys=keys||APP_KEYS[state.app]||[];
    if(!config()){state.status="menunggu-config";return Promise.resolve(state)}
    return ensureFirebase().then(function(){
      return withTimeout(new Promise(function(resolve){
        auth.onAuthStateChanged(function(user){
          if(!user){state.uid=null;state.ready=false;state.status="belum-login-firebase";resolve(state);return}
          state.uid=user.uid;state.ready=true;provision(user);startRealtime();watchIncoming();
          withTimeout(appRef().get(),8000,"baca-state-aplikasi").then(function(snap){
            var remote=snap.exists?snap.data():null;
            var localAt=+(localStorage.getItem("chainlydb."+state.app+".updatedAt")||0);
            if(remote&&remote.data&&(+remote.updatedAt||0)>localAt){
              applyData(remote.data);state.status="tersinkron-dari-firebase";
              window.dispatchEvent(new CustomEvent("chainlydb:synced",{detail:{app:state.app}}));
            }else{
              saveNow();state.status="migrasi-lokal-ke-firebase";
            }
            resolve(state);
          }).catch(function(){state.status="gagal-sinkron-lokal-aman";resolve(state)});
        });
      }),8000,"sesi-firebase").catch(function(){state.status="firebase-lambat";return state});
    }).catch(function(){state.status="firebase-tidak-terjangkau";return state});
  }

  /* Provisioning rekening ChainlyBank: SETIAP login Firebase (Google/email/link/register)
     dan setiap app dibuka dengan sesi Firebase -> pastikan users/{uid} punya accountNumber
     dan chainlysso_directory/{uid} terdaftar, supaya nomor rekening bisa dicari penerima.
     Backfill otomatis untuk user lama yang datanya sudah masuk tapi belum punya nomor. */
  function luhnDigit(prefix){var sum=0,alt=true;
    for(var i=prefix.length-1;i>=0;i--){var d=+prefix[i];if(alt){d*=2;if(d>9)d-=9}sum+=d;alt=!alt}
    return String((10-(sum%10))%10)}
  function hashNum(str,seed){var h=2166136261^seed;
    for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
    return (h>>>0)}
  function candidateNumber(uid,attempt){
    var mid=String(hashNum(uid,attempt*7919)%1000000).padStart(6,"0");
    var base="101"+mid;return base+luhnDigit(base);
  }
  var provisioning=null;
  function provisionProgress(step,detail){
    state.provisionStep=step;
    try{window.dispatchEvent(new CustomEvent("chainlydb:provision-progress",
      {detail:{step:step,detail:detail||""}}))}catch(e){}
  }
  /* Tunggu sampai ada user Firebase (opsional uid tertentu). Callback pertama
     onAuthStateChanged bisa null saat sesi Google masih di-restore dari
     IndexedDB; versi lama langsung menyerah di situ. */
  function waitAuthUser(ms,wantUid){
    if(auth&&auth.currentUser&&(!wantUid||auth.currentUser.uid===wantUid))
      return Promise.resolve(auth.currentUser);
    return withTimeout(new Promise(function(res){
      var un=auth.onAuthStateChanged(function(u){
        if(u&&(!wantUid||u.uid===wantUid)){try{un()}catch(e){}res(u)}});
    }),ms||6000,"sesi-firebase").catch(function(){return null});
  }
  function localFallbackNumber(seed){
    var saved=read("chainlysso.bankAccount.v1");
    if(saved&&/^\d{10}$/.test(String(saved.accountNumber||"")))return String(saved.accountNumber);
    return candidateNumber(String(seed||"chainly"),0);
  }
  function provisionOnce(u){
    provisionProgress("membaca-data","Membaca data akun di Firebase…");
    var userRef=db.collection("chainlysso_users").doc(u.uid);
    var dirRef=db.collection("chainlysso_directory").doc(u.uid);
    return withTimeout(Promise.all([userRef.get(),dirRef.get()]),8000,"baca-firestore")
    .then(function(snaps){
      var d=snaps[0].exists?snaps[0].data():{};
      var dir=snaps[1].exists?snaps[1].data():{};
      var prof=d.profile||{},localProf=read("chainlyid_profile")||{};
      var name=u.displayName||prof.name||localProf.name||(u.email||"").split("@")[0]||"Pengguna Chainly";
      var photo=u.photoURL||prof.photo||localProf.photoDataUrl||"";
      if(photo&&photo.length>500)photo="";
      var username=(dir.username||prof.username||localProf.username||
        String(u.email||name).split("@")[0]).toLowerCase().replace(/[^a-z0-9._]/g,"").slice(0,24)||"chainly";
      var existing=(d.bank&&d.bank.accountNumber)||d.accountNumber||dir.accountNumber||"";
      function pickNumber(attempt){
        if(existing&&/^\d{10}$/.test(String(existing)))return Promise.resolve(String(existing));
        if(attempt>5)return Promise.resolve(candidateNumber(u.uid,attempt));
        var num=candidateNumber(u.uid,attempt);
        return withTimeout(db.collection("chainlysso_directory")
          .where("accountNumber","==",num).limit(1).get(),8000,"cek-nomor-rekening")
          .then(function(snap){
            if(snap.empty||snap.docs[0].id===u.uid)return num;
            return pickNumber(attempt+1);
          }).catch(function(){return num});
      }
      provisionProgress("membuat-nomor","Membuat nomor rekening ChainlyBank…");
      return pickNumber(0).then(function(num){
        var bank=Object.assign({},d.bank||{},{accountNumber:num});
        if(typeof bank.balance!=="number")bank.balance=5000000;
        if(bank.pinDefault===undefined)bank.pinDefault=!bank.pinHash;
        var userDoc={uid:u.uid,email:u.email||d.email||"",
          profile:Object.assign({},prof,{name:name,username:username,photo:photo}),
          bank:bank,accountNumber:num,updatedAt:Date.now()};
        /* Payload direktori persis whitelist rules: name, username,
           accountNumber, photo, uid, updatedAt. Tanpa email/saldo. */
        var dirDoc={name:name,username:username,accountNumber:num,photo:photo,
          uid:u.uid,updatedAt:Date.now()};
        provisionProgress("mendaftar-direktori","Mendaftarkan nomor rekening ke direktori…");
        return withTimeout(Promise.all([
          userRef.set(userDoc,{merge:true}),
          dirRef.set(dirDoc,{merge:true})
        ]),8000,"tulis-firestore").then(function(){
          state.accountNumber=num;state.username=username;state.pendingSync=false;
          try{localStorage.setItem("chainlysso.bankAccount.v1",
            JSON.stringify({accountNumber:num,username:username,uid:u.uid,name:name,pendingSync:false}))}catch(e){}
          try{var st=read("chainlybank_state");
            if(st&&st.account&&st.account.number!==num){
              st.account.number=num;if(!st.account.holder)st.account.holder=name;
              localStorage.setItem("chainlybank_state",JSON.stringify(st));}}catch(e){}
          /* Baca balik: badge "Terdaftar di Firebase" hanya kalau dokumen
             direktori benar-benar ada di Firestore dengan nomor yang sama. */
          return withTimeout(dirRef.get(),8000,"verifikasi-direktori").then(function(snap){
            var v=snap.exists?snap.data():{};
            if(String(v.accountNumber||"")!==num)
              throw new Error("direktori-belum-tertulis");
            state.registered=true;state.provisionError=null;
            provisionProgress("selesai","Rekening terdaftar di Firebase.");
            window.dispatchEvent(new CustomEvent("chainlydb:provisioned",
              {detail:{accountNumber:num,username:username,uid:u.uid,registered:true}}));
            return {accountNumber:num,username:username,uid:u.uid,balance:bank.balance,
              pendingSync:false,registered:true};
          });
        });
      });
    });
  }
  /* Tidak pernah menggantung: tiap langkah maks 8 detik, total dibatasi,
     2 percobaan dengan jeda, lalu fallback nomor lokal pending-sync
     supaya pengguna tetap masuk dashboard. Sinkron dicoba lagi saat
     aplikasi dibuka berikutnya (init -> provision). */
  function provision(user,opts){
    opts=opts||{};
    if(!config())return Promise.resolve(null);
    var deadline=Date.now()+10000;
    function fallback(u,err){
      var seed=(u&&u.uid)||opts.email||"chainly";
      var num=localFallbackNumber(seed);
      var name=(u&&u.displayName)||opts.name||String(opts.email||"Pengguna Chainly").split("@")[0];
      var username=String(opts.email||name).split("@")[0].toLowerCase()
        .replace(/[^a-z0-9._]/g,"").slice(0,24)||"chainly";
      state.accountNumber=num;state.username=username;state.pendingSync=true;
      state.registered=false;
      state.provisionError=String(err&&err.code||err&&err.message||err||"timeout");
      try{window.dispatchEvent(new CustomEvent("chainlydb:provision-error",
        {detail:{error:state.provisionError}}))}catch(e){}
      try{localStorage.setItem("chainlysso.bankAccount.v1",
        JSON.stringify({accountNumber:num,username:username,uid:(u&&u.uid)||"",
          name:name,pendingSync:true}))}catch(e){}
      provisionProgress("pending-sync",
        "Firebase belum terjangkau. Nomor rekening lokal dibuat, sinkron otomatis nanti.");
      return {accountNumber:num,username:username,uid:(u&&u.uid)||"",
        pendingSync:true,registered:false,
        error:String(err&&err.code||err&&err.message||err||"timeout")};
    }
    var promise=withTimeout(ensureFirebase(),8000,"muat-sdk-firebase")
    .then(function(){
      provisionProgress("sesi","Memeriksa sesi Firebase…");
      /* User dari popup Google portal harus sama dengan sesi auth instance
         ini; kalau belum ter-restore, tunggu. Tanpa sesi Firebase asli,
         tulis Firestore pasti ditolak rules (403) — jangan pura-pura sukses. */
      return waitAuthUser(6000,user&&user.uid);
    }).then(function(u){
      if(!u){var e=new Error("Sesi Google belum terhubung ke Firebase");
        e.code="chainly/no-firebase-session";throw e}
      if(provisioning&&provisioning.uid===u.uid&&provisioning.promise!==promise)
        return provisioning.promise;
      provisioning={uid:u.uid,promise:promise};
      var attempt=0;
      function tryOnce(){
        attempt++;
        return provisionOnce(u).catch(function(err){
          if(attempt<2&&Date.now()<deadline-1500){
            provisionProgress("coba-lagi","Koneksi lambat, mencoba lagi…");
            return new Promise(function(r){setTimeout(r,800)}).then(tryOnce);
          }
          throw err;
        });
      }
      return withTimeout(tryOnce(),Math.max(1000,deadline-Date.now()),"provisioning-total")
        .catch(function(err){return fallback(u,err)});
    }).catch(function(err){return fallback(user&&user.uid?user:null,err)});
    promise.catch(function(){provisioning=null});
    return promise;
  }
  function ensureEmailAccount(email,pw,name,mode){
    if(!config()||!email||!pw||email==="chainly@chainly.id")return Promise.resolve(null);
    return ensureFirebase().then(function(){
      var attempt=mode==="register"
        ?auth.createUserWithEmailAndPassword(email,pw)
        :auth.signInWithEmailAndPassword(email,pw);
      return attempt.catch(function(e){
        if(mode==="register"&&e&&e.code==="auth/email-already-in-use")
          return auth.signInWithEmailAndPassword(email,pw);
        if(mode!=="register"&&e&&(e.code==="auth/user-not-found"||e.code==="auth/invalid-credential"))
          return auth.createUserWithEmailAndPassword(email,pw);
        throw e;
      });
    }).then(function(res){
      var u=res.user;
      var upd=name&&u&&!u.displayName?u.updateProfile({displayName:name}):Promise.resolve();
      return upd.then(function(){return provision(u)});
    }).catch(function(){return null});
  }

  /* Direktori sesama user: cari no rekening / @username / nama */
  function lookupUser(query){
    if(!config())return Promise.resolve(null);
    return ensureFirebase().then(function(){
      var q=String(query||"").trim(),digits=q.replace(/\D/g,"");
      var col=db.collection("chainlysso_directory");
      var tries=[];
      if(digits.length>=8)tries.push(col.where("accountNumber","==",digits).limit(1).get());
      tries.push(col.where("username","==",q.replace(/^@/,"").toLowerCase()).limit(1).get());
      tries.push(col.limit(100).get().then(function(snap){var hit=null;
        snap.forEach(function(d){var v=d.data();
          if(!hit&&v.name&&v.name.toLowerCase().indexOf(q.toLowerCase())>=0)
            hit=Object.assign({uid:d.id},v)});return hit}));
      return tries.reduce(function(p,t){return p.then(function(found){
        if(found)return found;
        return t.then(function(s){if(!s)return null;
          if(s.uid)return s;
          return s.empty?null:Object.assign({uid:s.docs[0].id},s.docs[0].data())})
                .catch(function(){return null});
      })},Promise.resolve(null));
    });
  }
  function publishDirectory(entry){
    if(!state.uid||!db)return Promise.resolve(false);
    var e={};
    if(entry.name)e.name=String(entry.name);
    if(entry.username)e.username=String(entry.username).replace(/^@/,"").toLowerCase();
    if(entry.accountNumber)e.accountNumber=String(entry.accountNumber).replace(/\D/g,"");
    if(entry.photo)e.photo=String(entry.photo);
    return db.collection("chainlysso_directory").doc(state.uid).set(e,{merge:true})
      .then(function(){return true}).catch(function(){return false});
  }
  /* Transfer sesama user (uang demo): debit pengirim + dokumen transfer pending;
     penerima mengklaim (kredit saldo sendiri) saat online -> mutasi dua sisi. */
  function transfer(opts){
    if(!config())return Promise.reject(new Error("config-pending"));
    opts=opts||{};
    if(!(opts.amount>0))return Promise.reject(new Error("nominal-tidak-valid"));
    /* QRIS penerima (29 Des 2026): jalur scan QR penerima gagal "firebase
       error" seperti transfer kemarin. Dua penyebab tersisa setelah fix
       1.7.0: (1) state.uid bisa basi/belum ter-restore saat QR dibayar
       cepat setelah buka aplikasi -> fromUid tidak sama dengan auth.uid
       -> rules menolak permission-denied; (2) pemanggil Super App lama
       mengirim toAccount tanpa toUid -> toUid undefined ditolak SDK.
       Perbaikan: tunggu sesi Firebase asli dan pakai uid-nya, selesaikan
       penerima dari nomor rekening bila toUid kosong, semua field string. */
    return ensureFirebase().then(function(){
      return waitAuthUser(6000,state.uid||null);
    }).then(function(user){
      if(!user){var e=new Error("Sesi Firebase belum terhubung, masuk ulang dengan Google");
        e.code="chainly/no-firebase-session";throw e}
      state.uid=user.uid;state.ready=true;
      var resolveTo=opts.toUid?Promise.resolve({uid:opts.toUid,name:opts.toName||""})
        :lookupUser(opts.toAccount||opts.toUsername||"");
      return resolveTo.then(function(rec){
        if(!rec||!rec.uid){var e=new Error("Penerima belum terdaftar di Firebase");
          e.code="chainly/penerima-belum-terdaftar";throw e}
        if(rec.uid===state.uid){var e2=new Error("tidak-bisa-ke-sendiri");
          e2.code="chainly/ke-sendiri";throw e2}
        opts.toUid=rec.uid;if(!opts.toName)opts.toName=rec.name||"";
        var senderRef=db.collection("chainlysso_users").doc(state.uid);
        var txRef=opts.ref?db.collection("chainlysso_transfers")
          .doc(String(opts.ref).replace(/[^A-Za-z0-9_-]/g,"").slice(0,80))
          :db.collection("chainlysso_transfers").doc();
        function coded(msg,code){var e=new Error(msg);e.code=code;return e}
        /* Cek duplikat di luar transaksi; permission-denied pada dokumen
           yang belum ada = belum ada, lanjut buat (fix 1.7.0 dipertahankan). */
        return txRef.get().then(function(snap){return snap.exists})
        .catch(function(){return false})
        .then(function(exists){
          if(exists)return {id:txRef.id,duplicate:true,ok:true};
          return db.runTransaction(function(tx){
            return tx.get(senderRef).then(function(snap){
              var d=snap.exists?snap.data():{};
              var bal=d.bank&&typeof d.bank.balance==="number"?d.bank.balance:0;
              if(!opts.alreadyDebited){
                if(bal<opts.amount)throw coded("saldo-tidak-cukup","chainly/saldo-tidak-cukup");
                tx.set(senderRef,{bank:Object.assign({},d.bank,{balance:bal-opts.amount}),
                  updatedAt:Date.now()},{merge:true});
              }
              tx.set(txRef,{fromUid:String(state.uid),toUid:String(opts.toUid),
                amount:Math.round(opts.amount),
                kind:String(opts.kind||"transfer"),ref:String(opts.ref||txRef.id),
                note:String(opts.note||""),fromName:String(opts.fromName||""),
                fromAccount:String(opts.fromAccount||""),
                toName:String(opts.toName||""),toAccount:String(opts.toAccount||""),
                status:"pending",demo:true,createdAt:Date.now()});
              return {id:txRef.id,duplicate:false,ok:true};
            });
          }).catch(function(err){
            return txRef.get().then(function(snap){
              if(snap.exists)return {id:txRef.id,duplicate:true,ok:true};
              throw err;
            }).catch(function(){throw err});
          });
        });
      });
    });
  }
  var watchingIncoming=false;
  /* Kredit lokal generik (Bank/Super App/aplikasi apa pun yang membuka
     ChainlyDB): saldo+mutasi+notifikasi, idempoten per ref. Tanpa ini
     klaim Firestore berhasil tapi tampilan saldo tidak berubah. */
  function creditLocalIncoming(t){
    try{
      var ref=t.ref||t.id,txId=ref+"-IN";
      var st=read("chainlybank_state");
      if(st&&st.account&&(!t.toAccount||st.account.number===t.toAccount)){
        st.txs=st.txs||[];
        if(!st.txs.some(function(x){return x.id===txId})){
          st.account.balance=(st.account.balance||0)+t.amount;
          var isQris=t.kind==="qris";
          st.txs.unshift({id:txId,ref:ref,at:new Date(t.createdAt||Date.now()).toISOString(),
            icon:isQris?"▦":"💸",
            title:(isQris?"QRIS masuk dari ":"Transfer masuk dari ")+(t.fromName||"Pengguna Chainly"),
            type:"in",kind:isQris?"qris":"transfer",amount:t.amount,nominal:t.amount,fee:0,
            balance:st.account.balance,status:"success",
            senderName:t.fromName||"-",senderBank:"ChainlyBank",senderAcct:t.fromAccount||"-",
            recipientName:st.account.holder,recipientBank:"ChainlyBank",
            recipientAcct:st.account.number,channel:isQris?"QRIS":"ChainlyBank Mobile",
            note:t.note||""});
          localStorage.setItem("chainlybank_state",JSON.stringify(st));
          var notifs=read("chainlybank_notifications")||{};
          notifs[st.account.number]=notifs[st.account.number]||[];
          if(!notifs[st.account.number].some(function(n){return n.txId===txId})){
            notifs[st.account.number].unshift({id:ref+"-N",at:new Date().toISOString(),
              read:false,icon:isQris?"▦":"💸",
              title:(isQris?"QRIS masuk ":"Transfer masuk ")+
                "Rp"+Number(t.amount).toLocaleString("id-ID"),
              body:"Dari "+(t.fromName||"-"),txId:txId});
            localStorage.setItem("chainlybank_notifications",JSON.stringify(notifs));
          }
          var w=read("chainly_wallet")||{};
          w.balance=st.account.balance;w.bankBalance=st.account.balance;
          w.source="firebase-chainlysso";w.updatedAt=new Date().toISOString();
          localStorage.setItem("chainly_wallet",JSON.stringify(w));
        }
      }
      window.dispatchEvent(new CustomEvent("chainlydb:incoming",{detail:t}));
      window.dispatchEvent(new CustomEvent("chainlydb:synced",
        {detail:{app:state.app,source:"incoming"}}));
    }catch(e){}
  }
  function watchIncoming(onClaimed){
    if(!config()||!state.uid)return function(){};
    if(watchingIncoming&&!onClaimed)return function(){};
    watchingIncoming=true;
    var unsub=db.collection("chainlysso_transfers")
      .where("toUid","==",state.uid).where("status","==","pending")
      .onSnapshot(function(snap){
        snap.forEach(function(doc){
          var t=doc.data(),userRef=db.collection("chainlysso_users").doc(state.uid);
          db.runTransaction(function(tx){
            return tx.get(doc.ref).then(function(cur){
              if(!cur.exists||cur.data().status!=="pending")return null;
              return tx.get(userRef).then(function(u){
                var d=u.exists?u.data():{};
                var bal=d.bank&&typeof d.bank.balance==="number"?d.bank.balance:0;
                tx.set(userRef,{bank:Object.assign({},d.bank,{balance:bal+t.amount}),
                  updatedAt:Date.now()},{merge:true});
                tx.update(doc.ref,{status:"claimed",claimedAt:Date.now()});
                return Object.assign({id:doc.id},t);
              });
            });
          }).then(function(claimed){
            if(claimed){creditLocalIncoming(claimed);
              if(onClaimed)onClaimed(claimed)}
          }).catch(function(){});
        });
      },function(){});
    return unsub;
  }

  /* Realtime: perubahan di satu aplikasi tercermin di aplikasi lain tanpa refresh.
     User doc = sumber tunggal profil/saldo Bank/poin; app doc = state per aplikasi. */
  var lastWritten=0,unsubs=[];
  function mirrorShared(d){
    if(!d)return;var changed=false;
    function mergeKey(k,patch){var cur=read(k)||{};var nxt=Object.assign({},cur,patch);
      if(JSON.stringify(cur)!==JSON.stringify(nxt)){
        try{localStorage.setItem(k,JSON.stringify(nxt))}catch(e){}changed=true}}
    if(d.profile)mergeKey("chainlyid_profile",d.profile);
    if(d.bank&&typeof d.bank.balance==="number")
      mergeKey("chainly_wallet",{balance:d.bank.balance,bankBalance:d.bank.balance,source:"firebase-chainlysso"});
    if(d.points!=null)mergeKey("chainly_points",typeof d.points==="object"?d.points:{balance:d.points});
    if(changed)window.dispatchEvent(new CustomEvent("chainlydb:synced",{detail:{app:state.app,source:"user"}}));
  }
  function startRealtime(){
    unsubs.forEach(function(u){try{u()}catch(e){}});unsubs=[];
    var userRef=db.collection("chainlysso_users").doc(state.uid);
    unsubs.push(userRef.onSnapshot(function(snap){
      if(snap.exists)mirrorShared(snap.data());
    },function(){}));
    unsubs.push(appRef().onSnapshot(function(snap){
      if(!snap.exists)return;var remote=snap.data();
      var localAt=+(localStorage.getItem("chainlydb."+state.app+".updatedAt")||0);
      if(remote.data&&(+remote.updatedAt||0)>localAt&&(+remote.updatedAt||0)!==lastWritten){
        applyData(remote.data);
        try{localStorage.setItem("chainlydb."+state.app+".updatedAt",String(remote.updatedAt))}catch(e){}
        state.status="tersinkron-realtime";
        window.dispatchEvent(new CustomEvent("chainlydb:synced",{detail:{app:state.app,source:"app"}}));
      }
    },function(){}));
  }
  function signInGoogle(){
    return ensureFirebase().then(function(){
      var provider=new firebase.auth.GoogleAuthProvider();
      return auth.signInWithPopup(provider);
    }).then(function(res){return provision(res.user)});
  }
  /* Ganti PIN ChainlyBank: hash saja yang disimpan di Firestore. */
  function setBankPin(pinHash){
    if(!state.uid)return Promise.resolve(false);
    return ensureFirebase().then(function(){
      return db.collection("chainlysso_users").doc(state.uid).set(
        {bank:{pinHash:pinHash,pinDefault:false,pinChangedAt:Date.now()},
         updatedAt:Date.now()},{merge:true});
    }).then(function(){return true}).catch(function(){return false});
  }
  window.ChainlyDB={version:"1.8.0",state:state,init:init,save:saveNow,signInGoogle:signInGoogle,
    setBankPin:setBankPin,
    scheduleSave:scheduleSave,lookupUser:lookupUser,publishDirectory:publishDirectory,
    transfer:transfer,watchIncoming:watchIncoming,provision:provision,
    ensureEmailAccount:ensureEmailAccount,configReady:function(){return !!config()}};
  /* Auto-init untuk aplikasi yang memasang chainlysso.js dengan data-db="on" */
  var sc=document.currentScript;
  if(sc&&sc.getAttribute("data-db")==="on"){
    var appId=sc.getAttribute("data-app")||location.pathname.split("/").filter(Boolean)[0];
    if(document.readyState==="loading")
      document.addEventListener("DOMContentLoaded",function(){init(appId)});
    else init(appId);
    window.addEventListener("storage",function(e){
      if(currentKeys.indexOf(e.key)>=0)scheduleSave();
      if(["chainly_wallet","chainly_points","chainlyid_profile"].indexOf(e.key)>=0)
        window.dispatchEvent(new CustomEvent("chainlydb:synced",{detail:{app:state.app,source:"tab"}}));});
  }
})();
