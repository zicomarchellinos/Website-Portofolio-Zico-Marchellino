importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey": "AIzaSyD1pmbryPD2JVU_XJdDxLqlKyVy4sOBrqk", "authDomain": "chainlychat.firebaseapp.com", "projectId": "chainlychat", "storageBucket": "chainlychat.firebasestorage.app", "messagingSenderId": "14278573856", "appId": "1:14278573856:web:be9ede5c90ce775ab06145"});
var messaging=firebase.messaging();
messaging.onBackgroundMessage(function(p){var n=p.notification||{};self.registration.showNotification(n.title||'ChainlyChat',{body:n.body||'Pesan baru',icon:'icon.svg',data:{url:(p.data&&p.data.url)||'/chainlychat/'}})});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.openWindow((e.notification.data&&e.notification.data.url)||'/chainlychat/'))});
