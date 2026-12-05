/* v291 — the black box: the last few dozen things done in the constructor (keys, pages, formats, errors), kept in the browser.
   When the page did not close by itself (Chrome's «Опаньки»: the tab ran out of memory), the next start says quietly after what
   it closed, and the record can be copied for the workshop. Nothing leaves the browser. */
(function(){'use strict';
  const KEY='ocherki_blackbox_v1',MAX=30;let log=[],dirty=0,T=0;
  try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&Array.isArray(o.log))log=o.log;var prev=o;}catch(_){var prev=null;}
  const mem=()=>{try{return Math.round((performance.memory?.usedJSHeapSize||0)/1048576)||undefined;}catch(_){return undefined;}};
  const save=(clean)=>{clearTimeout(T);T=0;dirty=0;try{localStorage.setItem(KEY,JSON.stringify({open:!clean,at:Date.now(),log}));}catch(_){}};
  function note(kind,what){what=String(what||'').replace(/\s+/g,' ').trim().slice(0,80);if(!what)return;const last=log[log.length-1];
    if(last&&last.k===kind&&last.w===what&&Date.now()-last.t<1500){last.n=(last.n||1)+1;last.t=Date.now();}else{log.push({t:Date.now(),k:kind,w:what,m:mem()});if(log.length>MAX)log.splice(0,log.length-MAX);}
    if(kind==='ошибка')save(false);else if(!T)T=setTimeout(()=>save(false),700);}
  // the previous run did not close by itself: say after what (once, quietly)
  const crashed=prev&&prev.open&&prev.log&&prev.log.length&&Date.now()-prev.at<7*864e5;
  log.push({t:Date.now(),k:'старт',w:crashed?'после закрытия':'конструктор открыт',m:mem()});if(log.length>MAX)log.splice(0,log.length-MAX);save(false);
  addEventListener('pagehide',()=>save(true));
  addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save(true);else save(false);});
  const label=el=>{const b=el.closest?.('button,[data-k],[data-set],[data-key],[data-a],a,[role=button],.rk-sh,.ws-pk,.bkv');if(!b)return '';
    return b.getAttribute('aria-label')||b.title||b.dataset.k||b.dataset.a||(b.textContent||'').trim()||b.dataset.set||b.dataset.key||b.className;};
  const watch=(doc,where)=>{try{doc.addEventListener('click',e=>{if(!e.isTrusted)return;const l=label(e.target);if(l)note('нажато',(where?where+': ':'')+l);},true);
    doc.addEventListener('keydown',e=>{if(e.isTrusted&&/^(Arrow|Page|Home|End|Escape)/.test(e.key)&&!/input|textarea/i.test(e.target.tagName||'')&&!e.target.isContentEditable)note('клавиша',e.key);},true);
    const w=doc.defaultView;w.addEventListener('error',e=>note('ошибка',(e.message||'')+(e.filename?' @'+String(e.filename).split('/').pop()+':'+e.lineno:'')));
    w.addEventListener('unhandledrejection',e=>note('ошибка',String(e.reason?.message||e.reason||'')));}catch(_){}};
  watch(document,'');
  const hookFrame=()=>{const f=document.getElementById('v35SheetFrame');if(!f||f.__ocBB)return;f.__ocBB=1;const on=()=>{try{watch(f.contentDocument,'лист');}catch(_){}};f.addEventListener('load',on);if(f.contentDocument?.readyState==='complete')on();};
  addEventListener('DOMContentLoaded',hookFrame);setTimeout(hookFrame,1500);
  addEventListener('oc-format',e=>note('формат',e.detail));
  window.OCHERKI_BLACKBOX={note,log:()=>log.slice(),text:()=>log.map(x=>new Date(x.t).toLocaleTimeString('ru-RU')+'  '+x.k+': '+x.w+(x.n>1?' ×'+x.n:'')+(x.m?'  ('+x.m+' МБ)':'')).join('\n')};
  if(!crashed)return;
  // the quiet card: after what it closed, the record to copy
  const show=()=>{const steps=prev.log.filter(x=>x.k!=='старт').slice(-3).map(x=>x.w+(x.n>1?' ×'+x.n:''));if(!steps.length)return;
    const c=document.createElement('div');c.className='oc-bb';c.setAttribute('role','status');
    c.innerHTML='<b>В прошлый раз конструктор закрылся</b><p>после: '+steps.map(s=>'«'+s.replace(/[<&>]/g,'')+'»').join(' → ')+'</p><p class="s">Всё написанное сохранено. Если повторится — скопируйте запись и пришлите в мастерскую.</p><div><button type="button" data-c>скопировать запись</button><button type="button" data-x>понятно</button></div>';
    document.body.appendChild(c);requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('on')));
    const txt=prev.log.map(x=>new Date(x.t).toLocaleString('ru-RU')+'  '+x.k+': '+x.w+(x.n>1?' ×'+x.n:'')+(x.m?'  ('+x.m+' МБ)':'')).join('\n')+'\n'+navigator.userAgent;
    const bye=()=>{c.classList.remove('on');setTimeout(()=>c.remove(),600);};let t=setTimeout(bye,20000);
    c.addEventListener('pointerenter',()=>clearTimeout(t));c.addEventListener('pointerleave',()=>{clearTimeout(t);t=setTimeout(bye,8000);});
    c.querySelector('[data-x]').onclick=bye;c.querySelector('[data-c]').onclick=e=>{const b=e.currentTarget;const ok=()=>{b.textContent='скопировано';};
      try{navigator.clipboard.writeText(txt).then(ok,()=>{});}catch(_){}};};
  const wait=()=>{if(document.documentElement.classList.contains('oc-shown'))setTimeout(show,1800);else setTimeout(wait,500);};wait();
})();
