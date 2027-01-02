/* Replace decorative emoji only, without replacing button nodes or event handlers. */
(function(){'use strict';
var icons=[
'<svg viewBox="0 0 24 24"><path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/></svg>',
'<svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg>',
'<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/></svg>',
'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3M20 15v6h-5"/></svg>'
];
function refresh(){var hero=document.querySelector('.app-shell .hero-card');if(!hero)return;var pills=hero.querySelectorAll('.hero-actions .pill');for(var i=0;i<Math.min(4,pills.length);i++){var sp=pills[i].querySelector('span');if(sp&&sp.getAttribute('data-cb-icon')!=='4'){sp.innerHTML=icons[i];sp.setAttribute('data-cb-icon','4')}}}
var scheduled=false;function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(function(){scheduled=false;refresh()})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
function start(){refresh();var app=document.getElementById('app');if(app&&window.MutationObserver)new MutationObserver(queue).observe(app,{childList:true,subtree:true})}
})();