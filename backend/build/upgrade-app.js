/* AI-Bot upgrade 2026-12-22: prompt templates + export chat (frontend only) */
(function(){'use strict';if(window.__luAi)return;window.__luAi=1;
function luBtn(label,title){var b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.style.cssText='min-width:40px;height:40px;padding:0 12px;border-radius:20px;border:1px solid rgba(128,128,128,.45);background:rgba(20,20,28,.85);color:#fff;font-size:15px;cursor:pointer';return b;}
function luBar(){var d=document.createElement('div');d.setAttribute('data-upgrade-app','2026-12-22');d.style.cssText='position:fixed;right:10px;bottom:10px;z-index:99990;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:92vw';document.body.appendChild(d);return d;}
function luSet(el,val){var proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;var s=Object.getOwnPropertyDescriptor(proto,'value').set;s.call(el,val);el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();}
function luInput(){return document.querySelector('textarea:not([disabled]),input[type=text]:not([disabled]),input:not([type]):not([disabled])');}

var T=[['✍️ Summarise','Summarise this in simple words: '],['🌐 Translate','Translate to Burmese: '],['💻 Code help','Explain this code step by step: '],['📝 Write email','Write a polite email about: '],['💡 Ideas','Give me 5 ideas for: '],['❓ Explain','Explain like I am a beginner: ']];
function init(){var bar=luBar();
var panel=document.createElement('div');panel.style.cssText='position:fixed;right:10px;bottom:58px;z-index:99991;background:#16161f;border-radius:14px;padding:10px;display:none;box-shadow:0 8px 30px rgba(0,0,0,.4)';
T.forEach(function(t){var b=luBtn(t[0],'Prompt template: '+t[0]);b.style.cssText+=';display:block;width:100%;margin:4px 0;text-align:left';b.addEventListener('click',function(){var el=luInput();if(el)luSet(el,t[1]);panel.style.display='none';});panel.appendChild(b);});
document.body.appendChild(panel);
var tb=luBtn('✍️ Templates','Prompt templates');tb.addEventListener('click',function(){panel.style.display=panel.style.display==='none'?'block':'none';});
var eb=luBtn('📥 Export','Export chat as text file');eb.addEventListener('click',function(){var text=document.body.innerText||'';var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download='ai-bot-chat.txt';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000);if(window.LinnUpgrade)LinnUpgrade.toast('Chat exported');});
bar.appendChild(tb);bar.appendChild(eb);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
