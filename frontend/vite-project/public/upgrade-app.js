/* AI-Bot upgrade 2026-12-22: prompt templates + export chat (frontend only) */
(function(){'use strict';if(window.__luAi)return;window.__luAi=1;
function luBtn(label,title){var b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.style.cssText='min-width:40px;height:40px;padding:0 12px;border-radius:20px;border:1px solid rgba(128,128,128,.45);background:rgba(20,20,28,.85);color:#fff;font-size:15px;cursor:pointer';return b;}
function luBar(){var d=document.createElement('div');d.setAttribute('data-upgrade-app','2026-12-22');d.style.cssText='position:fixed;right:10px;bottom:10px;z-index:99990;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:92vw';document.body.appendChild(d);return d;}
function luSet(el,val){var proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;var s=Object.getOwnPropertyDescriptor(proto,'value').set;s.call(el,val);el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();}
function luInput(){return document.querySelector('textarea:not([disabled]),input[type=text]:not([disabled]),input:not([type]):not([disabled])');}

var T=[['✍️ Summarise','Summarise this in simple words: '],['🌐 Translate','Translate to Burmese: '],['💻 Code help','Explain this code step by step: '],['📝 Write email','Write a polite email about: '],['💡 Ideas','Give me 5 ideas for: '],['❓ Explain','Explain like I am a beginner: ']];
function init(){var bar=luBar();
var panel=document.createElement('div');panel.style.cssText='position:fixed;right:10px;bottom:58px;z-index:99991;background:#16161f;border-radius:14px;padding:10px;display:none;box-shadow:0 8px 30px rgba(0,0,0,.4)';
T.forEach(function(t){var b=luBtn(t[0],'Prompt template: '+t[0]);b.style.cssText+=';display:block;width:100%;margin:4px 0;text-align:left';b.addEventListener('click',function(){var el=luInput2();if(el)luSet(el,t[1]);panel.style.display='none';});panel.appendChild(b);});
document.body.appendChild(panel);
var tb=luBtn('✍️ Templates','Prompt templates');tb.addEventListener('click',function(){panel.style.display=panel.style.display==='none'?'block':'none';});
var eb=luBtn('📥 Export','Export chat as text file');eb.addEventListener('click',function(){var text=document.body.innerText||'';var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download='ai-bot-chat.txt';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000);if(window.LinnUpgrade)LinnUpgrade.toast('Chat exported');});
bar.appendChild(tb);bar.appendChild(eb);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();

/* Round-2 2026-12-22 (round2-2026-12-22): custom templates + MD/JSON export */
(function(){'use strict';if(window.__luAi2)return;window.__luAi2=1;
var KEY='lu-aibot-templates';
function luInput2(){return document.querySelector('textarea:not([disabled]),input[type=text]:not([disabled]),input:not([type]):not([disabled])');}
function luSet2(el,val){var proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;var s=Object.getOwnPropertyDescriptor(proto,'value').set;s.call(el,val);el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
function save(t){try{localStorage.setItem(KEY,JSON.stringify(t.slice(0,50)))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function download(name,content,type){var a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([content],{type:type}));a.download=name;a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
 if(window.LinnUpgrade)LinnUpgrade.toast('Exported '+name);}
function chatText(){var main=document.querySelector('main')||document.body;
 return (main.innerText||'').trim();}
function init(){
 var bar=document.createElement('div');
 bar.style.cssText='position:fixed;left:10px;bottom:10px;z-index:99990;display:flex;gap:6px';
 function mk(label,title){var b=document.createElement('button');b.type='button';b.textContent=label;
  b.title=title;b.setAttribute('aria-label',title);
  b.style.cssText='min-width:40px;height:40px;padding:0 12px;border-radius:20px;border:1px solid rgba(128,128,128,.45);background:rgba(20,20,28,.85);color:#fff;font-size:15px;cursor:pointer';
  return b;}
 var panel=document.createElement('div');
 panel.style.cssText='display:none;position:fixed;left:10px;bottom:58px;z-index:99991;background:#16161f;color:#fff;border-radius:14px;padding:12px;width:min(92vw,360px);box-shadow:0 8px 30px rgba(0,0,0,.4)';
 panel.innerHTML='<strong>My templates / ကိုယ်ပိုင် ပုံစံများ</strong>'+
  '<div id="luTplList" style="max-height:32vh;overflow:auto;margin:8px 0;font-size:13px"></div>'+
  '<input id="luTplName" placeholder="Template name" aria-label="Template name" style="display:block;width:100%;margin-bottom:6px;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;box-sizing:border-box">'+
  '<textarea id="luTplText" rows="3" placeholder="Template text, e.g. Explain in Burmese: " aria-label="Template text" style="display:block;width:100%;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;box-sizing:border-box"></textarea>'+
  '<button type="button" id="luTplAdd" style="width:100%;margin-top:8px;padding:8px;border-radius:8px;cursor:pointer">➕ Save template</button>';
 document.body.appendChild(panel);
 function render(){var t=load();var list=panel.querySelector('#luTplList');
  list.innerHTML=t.length?'':'<div style="opacity:.7">No custom templates yet / မရှိသေးပါ</div>';
  t.forEach(function(item,i){var row=document.createElement('div');
   row.style.cssText='display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.12)';
   var use=document.createElement('button');use.type='button';use.textContent='✍️ '+item.name;
   use.title=item.text;use.style.cssText='flex:1;text-align:left;padding:7px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;cursor:pointer';
   use.addEventListener('click',function(){var el=luInput2();
    if(el)luSet2(el,item.text);panel.style.display='none';
    if(window.LinnUpgrade)LinnUpgrade.toast('Template inserted');});
   var del=document.createElement('button');del.type='button';del.textContent='🗑';
   del.setAttribute('aria-label','Delete template '+item.name);
   del.style.cssText='padding:7px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;cursor:pointer';
   del.addEventListener('click',function(){var all=load();all.splice(i,1);save(all);render();});
   row.appendChild(use);row.appendChild(del);list.appendChild(row);});}
 panel.querySelector('#luTplAdd').addEventListener('click',function(){
  var name=panel.querySelector('#luTplName').value.trim();
  var text=panel.querySelector('#luTplText').value.trim();
  if(!name||!text){if(window.LinnUpgrade)LinnUpgrade.toast('Enter name + text first');return;}
  var t=load();t.push({name:name,text:text});save(t);render();
  panel.querySelector('#luTplName').value='';panel.querySelector('#luTplText').value='';
  if(window.LinnUpgrade)LinnUpgrade.toast('Template saved');});
 var tb=mk('⭐ My templates','Custom prompt templates');
 tb.addEventListener('click',function(){
  panel.style.display=panel.style.display==='none'?'block':'none';
  if(panel.style.display==='block')render();});
 var mb=mk('⬇ .md','Export conversation as markdown');
 mb.addEventListener('click',function(){
  download('ai-bot-chat.md','# AI-Bot chat export\n\nExported: '+new Date().toISOString()+
   '\nSource: '+location.href+'\n\n---\n\n'+chatText()+'\n','text/markdown');});
 var jb=mk('⬇ JSON','Export conversation as JSON');
 jb.addEventListener('click',function(){
  download('ai-bot-chat.json',JSON.stringify({exportedAt:new Date().toISOString(),
   source:location.href,app:'AI-Bot',text:chatText()},null,2),'application/json');});
 bar.appendChild(tb);bar.appendChild(mb);bar.appendChild(jb);
 document.body.appendChild(bar);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
