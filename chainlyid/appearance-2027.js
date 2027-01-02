/* Independent appearance preference; intentionally does not touch ChainlySSO credentials. */
(function(){'use strict';var key='chainly_appearance_v1',root=document.documentElement;
function preferred(){try{var v=localStorage.getItem(key);if(v==='light'||v==='dark')return v}catch(e){}return window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
function apply(v){root.setAttribute('data-cx-theme',v);var b=document.getElementById('cx-theme-toggle');if(b){b.textContent=v==='dark'?'☀ Terang':'☾ Gelap';b.setAttribute('aria-label',v==='dark'?'Aktifkan mode terang':'Aktifkan mode gelap');b.setAttribute('aria-pressed',String(v==='dark'))}}
apply(preferred());function mount(){if(document.getElementById('cx-theme-toggle'))return;var header=document.querySelector('.shell header')||document.querySelector('header.top .top-in');if(!header)return;var b=document.createElement('button');b.type='button';b.id='cx-theme-toggle';b.addEventListener('click',function(){var v=root.getAttribute('data-cx-theme')==='dark'?'light':'dark';try{localStorage.setItem(key,v)}catch(e){}apply(v)});header.appendChild(b);apply(preferred())}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
window.ChainlyAppearance={set:apply,get:function(){return root.getAttribute('data-cx-theme')}};
})();