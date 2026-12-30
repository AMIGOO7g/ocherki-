/* v292 — ВРЕМЕННО: «Журнал» — маленькая плашка вверху слева, куда пишется всё, что нужно мастерской: ошибки, долгие задачи
   (страница «замирала»), рывки кадров, память, сколько открывалась книга, листание, смена формата, срабатывания сторожей.
   Сама раскрывается при ошибке. «скопировать» — весь журнал в буфер, чтобы прислать. Убрать, когда всё будет ровно. */
(function(){'use strict';
  if(window.OCHERKI_JOURNAL)return;
  const MAX=300,rows=[],T0=Date.now();let errN=0,slowN=0,gapN=0,open=false,el=null,listEl=null,headEl=null,dirty=false;
  const mem=()=>{try{return Math.round((performance.memory?.usedJSHeapSize||0)/1048576)||0;}catch(_){return 0;}};
  const H=document.documentElement;
  const where=()=>{try{const D=window.OCHERKI_DESKBOOK,s=D?.state?.()||{};return H.classList.contains('bk-on')?('книга'+(s.flipping?' листает':'')+(s.busy?' занята':'')):H.classList.contains('rk-on')?'рукопись':'редактор';}catch(_){return '';}};
  const tm=t=>{const d=new Date(t);return d.toLocaleTimeString('ru-RU')+'.'+String(d.getMilliseconds()).padStart(3,'0');};
  function add(kind,text,lvl){text=String(text==null?'':text).replace(/\s+/g,' ').trim().slice(0,300);
    const last=rows[rows.length-1];if(last&&last.k===kind&&last.w===text&&Date.now()-last.t<2000){last.n=(last.n||1)+1;last.t=Date.now();}
    else{rows.push({t:Date.now(),k:kind,w:text,l:lvl||0,m:mem(),at:where()});if(rows.length>MAX)rows.splice(0,rows.length-MAX);}
    if(lvl===2){errN++;if(!open)show(true);}else if(kind==='долго')slowN++;else if(kind==='рывок')gapN++;
    dirty=true;paint();try{window.OCHERKI_BLACKBOX?.note?.(kind,text);}catch(_){}}
  const text=()=>'Журнал конструктора · '+new Date().toLocaleString('ru-RU')+' · '+navigator.userAgent+'\nэкран '+innerWidth+'×'+innerHeight+' · память '+mem()+' МБ · ошибок '+errN+' · долгих задач '+slowN+' · рывков '+gapN+'\n'
    +rows.map(r=>tm(r.t)+'  ['+r.at+']  '+r.k+': '+r.w+(r.n>1?' ×'+r.n:'')+(r.m?'  ('+r.m+' МБ)':'')).join('\n');
  // what the page does: errors (the shell and the sheet's frame), long tasks, frame gaps
  const watch=(w,where)=>{try{w.addEventListener('error',e=>{if(e.message)add('ошибка',(where?where+': ':'')+e.message+(e.filename?' @'+String(e.filename).split('/').pop().split('?')[0]+':'+e.lineno:''),2);});
    w.addEventListener('unhandledrejection',e=>add('ошибка',(where?where+': ':'')+String(e.reason?.message||e.reason||''),2));
    const ce=w.console.error.bind(w.console),cw=w.console.warn.bind(w.console);
    w.console.error=(...a)=>{try{add('ошибка',(where?where+': ':'')+a.map(x=>x?.message||String(x)).join(' '),2);}catch(_){}ce(...a);};
    w.console.warn=(...a)=>{try{const s=a.map(x=>x?.message||String(x)).join(' ');if(!/GL Driver|GPU stall/.test(s))add('предупреждение',(where?where+': ':'')+s,1);}catch(_){}cw(...a);};}catch(_){}};
  watch(window,'');
  const hookFrame=()=>{const f=document.getElementById('v35SheetFrame');if(!f||f.__ocJ)return;f.__ocJ=1;const on=()=>{try{watch(f.contentWindow,'лист');}catch(_){}};f.addEventListener('load',on);if(f.contentDocument?.readyState==='complete')on();};
  addEventListener('DOMContentLoaded',hookFrame);setTimeout(hookFrame,1500);setTimeout(hookFrame,5000);
  try{new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(e.duration>=180)add('долго','страница занята '+Math.round(e.duration)+' мс',e.duration>1500?1:0);})).observe({entryTypes:['longtask']});}catch(_){}
  {let last=0;const loop=now=>{if(last&&document.visibilityState==='visible'){const g=now-last;if(g>140)add('рывок','кадр '+Math.round(g)+' мс');}last=now;requestAnimationFrame(loop);};requestAnimationFrame(loop);
    document.addEventListener('visibilitychange',()=>{last=0;});}
  {let m0=0;setInterval(()=>{const m=mem();if(m&&Math.abs(m-m0)>=8){add('память',m+' МБ');m0=m;}},10000);}
  addEventListener('oc-format',e=>add('формат',e.detail));
  addEventListener('oc-bell',e=>add('колокольчик','звон ×'+(e.detail?.n||1)));
  // the plate
  function build(){if(el||!document.body)return;el=document.createElement('div');el.className='oc-journal';
    const st=document.createElement('style');st.textContent='.oc-journal{position:fixed;left:10px;top:6px;z-index:2147483600;max-width:min(560px,calc(100vw - 32px));font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#3a2a1a}.oc-journal .ojh{all:unset;cursor:pointer;display:block;margin-right:auto;padding:3px 9px;opacity:.85;border-radius:999px;background:rgba(250,244,232,.92);box-shadow:0 1px 4px rgba(40,25,10,.25);white-space:nowrap}.oc-journal .ojh b{font-weight:600}.oc-journal .ojh b.e{color:#b3261e}.oc-journal{display:flex;flex-direction:column;align-items:flex-start}.oc-journal .ojb{display:none;margin-top:6px;background:rgba(250,244,232,.97);border-radius:10px;box-shadow:0 6px 20px rgba(40,25,10,.3);padding:8px}.oc-journal.on .ojb{display:block}.oc-journal .ojl{max-height:38vh;overflow:auto;width:min(540px,calc(100vw - 48px))}.oc-journal .ojl div{padding:1px 0;border-bottom:1px solid rgba(60,40,20,.08);word-break:break-word}.oc-journal .ojl i{opacity:.6;font-style:normal}.oc-journal .ojl u{text-decoration:none;opacity:.6}.oc-journal .ojl .l2{color:#b3261e}.oc-journal .ojl .l1{color:#8a5a00}.oc-journal .oja{display:flex;gap:8px;margin-top:6px}.oc-journal .oja button{all:unset;cursor:pointer;padding:3px 10px;border-radius:6px;background:#ead9bb}html.sh-is-night .oc-journal{color:#f0e0c4}html.sh-is-night .oc-journal :is(.ojh,.ojb){background:rgba(40,28,18,.95)}html.sh-is-night .oc-journal .oja button{background:#5a4128}';document.head.appendChild(st);
    el.innerHTML='<button type="button" class="ojh"></button><div class="ojb"><div class="ojl"></div><div class="oja"><button type="button" data-a="copy">скопировать</button><button type="button" data-a="clear">очистить</button><button type="button" data-a="hide">свернуть</button><button type="button" data-a="t-letter" title="проверка: шарик с письмом">✉ шарик</button><button type="button" data-a="t-pen" title="проверка: шарик с пером">✎ шарик</button></div></div>';
    document.body.appendChild(el);headEl=el.querySelector('.ojh');listEl=el.querySelector('.ojl');
    headEl.onclick=()=>show(!open);
    el.querySelector('.oja').onclick=e=>{const a=e.target.dataset?.a;/* v298: for trying the letters' and the edits' balloons until real ones come */if(a==='t-letter'||a==='t-pen'){const B=window.OCHERKI_BELL;if(a==='t-letter')B?.send?.('letter',[{text:'<b>Аня</b> · «Бабушка рассказывала про этот дом совсем иначе…»'}]);else B?.send?.('pen',[{text:'<b>Мама</b> отметила 2 места в главе «Довоенное лето»',acts:[['open','показать'],['later','потом']]}]);return;}if(a==='copy'){const t=text(),b=e.target,ok=()=>{b.textContent='скопировано';setTimeout(()=>b.textContent='скопировать',1600);};
        try{navigator.clipboard.writeText(t).then(ok,()=>fallback(t,ok));}catch(_){fallback(t,ok);}}else if(a==='clear'){rows.length=0;errN=slowN=gapN=0;dirty=true;paint();}else if(a==='hide')show(false);};
    paint();}
  const fallback=(t,ok)=>{try{const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;left:-9999px';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();ok();}catch(_){}};
  let pT=0;function paint(){if(!el)return;if(pT)return;pT=setTimeout(()=>{pT=0;/* v420: a service plate — unseen while there are no errors */el.style.display=errN||open?'':'none';headEl.innerHTML='журнал <b class="'+(errN?'e':'')+'">'+errN+' ош</b> · '+slowN+' долг · '+gapN+' рывк'+(mem()?' · '+mem()+' МБ':'');
      if(open&&dirty){dirty=false;listEl.innerHTML=rows.slice(-80).map(r=>'<div class="l'+r.l+'"><i>'+tm(r.t).slice(0,8)+'</i> <u>'+r.at+'</u> <b>'+r.k+'</b> '+r.w.replace(/[<&>]/g,'')+(r.n>1?' ×'+r.n:'')+'</div>').join('');listEl.scrollTop=listEl.scrollHeight;}},250);}
  function show(v){open=!!v;if(el){el.classList.toggle('on',open);dirty=true;paint();}}
  const go=()=>{if(document.body)build();else setTimeout(go,100);};go();setInterval(paint,5000);
  window.OCHERKI_JOURNAL={add,text,show,since:()=>Date.now()-T0};
})();
