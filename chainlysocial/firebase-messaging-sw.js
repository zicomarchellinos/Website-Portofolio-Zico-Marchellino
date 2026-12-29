importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey": "AIzaSyDxJ8oAAUghAzkqWeIPWq1eLz5vav7MClo", "authDomain": "chainlysso.firebaseapp.com", "projectId": "chainlysso", "storageBucket": "chainlysso.firebasestorage.app", "messagingSenderId": "595629141768", "appId": "1:595629141768:web:e7f8bb9e77601a360e46bd"});
var messaging=firebase.messaging();
messaging.onBackgroundMessage(function(p){var n=p.notification||{};self.registration.showNotification(n.title||'ChainlyChat',{body:n.body||'Pesan baru',icon:'icon.svg',data:{url:(p.data&&p.data.url)||'/chainlychat/'}})});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.openWindow((e.notification.data&&e.notification.data.url)||'/chainlychat/'))});
