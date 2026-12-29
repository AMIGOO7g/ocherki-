// «Писать» — its scripts in one place (v174), each in its own scope as before.

// ——— v35-keyboard-bridge
(function(){
 const frame=()=>document.getElementById('v35SheetFrame');
 function keyText(btn){
   const code=btn.dataset.code||'';
   if(code==='Backspace')return 'Backspace';
   if(code==='Enter')return 'Enter';
   if(code==='Tab')return 'Tab';
   if(code==='Space')return ' ';
   const cap=btn.querySelector('.editor-cap');
   if(!cap)return '';
   const raw=(cap.innerText||'').trim();
   // Caps on the key caps are only labels: letters are lowercase unless CAPS
   // is on or SHIFT was pressed for the next key.
   const upper=capsOn!==shiftOnce;
   if(/^Key/.test(code)) return upper?raw.charAt(0).toLocaleUpperCase('ru'):raw.charAt(0).toLocaleLowerCase('ru');
   if(/^Digit/.test(code)){const parts=raw.split(/\s+/);return (shiftOnce?parts[0]:parts.pop())||'';}
   if(code==='Comma')return ',';
   if(code==='Period')return '.';
   if(code==='Slash')return '/';
   if(code==='Semicolon')return ';';
   if(code==='Quote')return "'";
   if(code==='Minus')return '-';
   if(code==='Equal')return '=';
   return raw.charAt(0);
 }
 let capsOn=false,shiftOnce=false;
 const showModifiers=()=>{
   document.querySelectorAll('.editor-key[data-code="CapsLock"]').forEach(k=>k.classList.toggle('is-latched',capsOn));
   document.querySelectorAll('.editor-key[data-code^="Shift"]').forEach(k=>k.classList.toggle('is-latched',shiftOnce));
 };
 document.addEventListener('click',e=>{
   const b=e.target.closest('.editor-key'); if(!b)return;
   const code=b.dataset.code||'';
   if(code==='CapsLock'){capsOn=!capsOn;showModifiers();return;}
   if(/^Shift/.test(code)){shiftOnce=!shiftOnce;showModifiers();return;}
   const key=keyText(b); if(!key)return;
   try{frame()?.contentWindow?.postMessage({type:'ocherki-key',key},'*')}catch(_){}
   if(shiftOnce&&key.length===1){shiftOnce=false;showModifiers();}
 });
})();


// ——— keyboard-rests-controller
(()=>{
  const shell=document.querySelector('.shell');let timer=0;
  const rest=()=>{if(!document.querySelector('#editorKeyboardWrap:hover'))shell.classList.add('is-keyboard-resting');else timer=setTimeout(rest,2000);};
  const wake=()=>{shell.classList.remove('is-keyboard-resting');clearTimeout(timer);timer=setTimeout(rest,5000);};
  window.addEventListener('message',event=>{const d=event.data||{};if(d.type==='OCHERKI_PHYSICAL_KEY'&&d.phase==='down')wake();});
  document.addEventListener('keydown',wake);
  document.getElementById('editorKeyboardWrap')?.addEventListener('pointerdown',wake);
  // After the constructor has settled it rests until the first key.
  window.addEventListener('message',event=>{if((event.data||{}).type==='OCHERKI_BOOT_START'){clearTimeout(timer);timer=setTimeout(rest,6000);}});
})();


// ——— write-peek-v113-js
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const IB='<svg viewBox="0 0 24 24"><path d="M12 6c-2.6-1.8-5.6-1.9-8.5-1.3v13.5c2.9-.6 5.9-.5 8.5 1.3 2.6-1.8 5.6-1.9 8.5-1.3V4.7C17.6 4.1 14.6 4.2 12 6zM12 6v13.5"/></svg>';
  const IX='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  const IR='<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>';
  const pane=document.createElement('div');pane.className='wp-pane';pane.innerHTML='<div class="wp-cap">так ляжет в книге</div><div class="wp-page"><div class="wp-host"></div><div class="wp-wait"><span>собираю страницу…</span></div><i class="wp-lamp"></i></div><button type="button" class="wp-day" aria-pressed="false">☀ дневной свет</button>';
  // the page of the next sheet on its way longer than a moment: the caption says so and the boy with the kite stands over the page
  const kid=v=>{clearTimeout(kid.t);if(v&&(!shell.classList.contains('wp-on')||document.documentElement.classList.contains('rk-on')||document.documentElement.classList.contains('bk-on')))v=false;/* v286: only over «Так ляжет» while it lies on the desk (in «Рукопись» he stood for seconds saying the book was being made) */if(!v){if(!pane.classList.contains('kid'))return;/* v287: once come he stays at least .9 s (no blink) */const stay=900-(performance.now()-(kid.at||0));if(stay>0){kid.t=setTimeout(()=>kid(false),stay);return;}window.__ocherkiKite?.(false);pane.classList.remove('kid');return;}if(pane.classList.contains('kid'))return;kid.t=setTimeout(()=>{kid.at=performance.now();pane.classList.add('kid');window.__ocherkiKite?.(true,'Собирается страница');kid.t=setTimeout(()=>kid(false),9000);},400);};// v287: after .4 s of waiting // v285: the boy only after a second of waiting
  // v187: at night the page lies under the lamp too; «дневной свет» shows the true print colours while it is pressed in
  pane.querySelector('.wp-day').addEventListener('click',e=>{e.stopPropagation();const on=pane.classList.toggle('show-day');e.currentTarget.setAttribute('aria-pressed',String(on));});
  const keys=document.createElement('div');keys.className='wp-keys k-closed';
  keys.innerHTML=`<div class="wp-item tog"><button type="button" class="key" aria-label="Показать в книге"><span class="cap">${IB}</span></button><span class="lab">в книге</span></div>`;
  const keys2=document.createElement('div');keys2.className='wp-keys k-open';
  keys2.innerHTML=`<div class="wp-item back"><button type="button" class="key" aria-label="Вернуть один лист"><span class="cap">${IX}</span></button><span class="lab">вернуть</span></div>
    <div class="wp-pg"><button type="button" data-pg="-1" aria-label="Предыдущая страница листа">‹</button><span></span><button type="button" data-pg="1" aria-label="Следующая страница листа">›</button></div>
    <div class="wp-item ref"><button type="button" class="key" aria-label="Обновить страницу"><i class="wp-halo"></i><span class="cap">${IR}</span></button><span class="lab">обновить</span></div>`;
  const note=document.createElement('div');note.className='wp-note';note.setAttribute('role','status');note.innerHTML='<i></i><span>Собираю страницу книги… <small>несколько секунд</small></span>';
  shell.append(pane,keys,keys2,note);
  const wrap=()=>document.getElementById('editorPaperWrap');
  // where the sheet begins on screen: its top line in sight (the author reads the sheet from there)
  const topRatio=()=>{try{const d=document.getElementById('v35SheetFrame').contentDocument,ed=d.getElementById('editor');if(!ed)return 0;const total=ed.textContent.length;if(!total)return 0;
    const box=(ed.closest('.editor-scroll,.page-content,.paper')||ed.parentElement).getBoundingClientRect();let before=0;
    for(const n of ed.childNodes){const rr=n.nodeType===1?n.getBoundingClientRect():null;if(rr&&rr.bottom>box.top+8)break;before+=(n.textContent||'').length;}
    return Math.min(1,(before+1)/total);}catch(_){return 0;}};
  const tog=keys.querySelector('.tog'),ref=keys2.querySelector('.ref'),pg=keys2.querySelector('.wp-pg');
  let on=false,uid='',stale=false,busy=false,shown=-1,tAuto=0,pick=null,count=1;
  // the paper and the sheets of the chapter lying behind it, to its right
  const stackRight=()=>{let m=0;try{const f=document.getElementById('v35SheetFrame'),fr=f.getBoundingClientRect();f.contentDocument.querySelectorAll('.sheet-stack .sheet').forEach(el=>{const r=el.getBoundingClientRect();if(r.width>50)m=Math.max(m,fr.left+r.right);});}catch(_){}return m;};
  const usable=()=>shell.classList.contains('is-open')&&!['is-manuscript','is-book-preview','is-start-screen','is-ms-to-book'].some(c=>shell.classList.contains(c))&&!document.getElementById('bookPreviewModal')?.classList.contains('open');
  const shift=()=>{const w=wrap();return w?parseFloat(getComputedStyle(w).translate)||0:0;};
  function geo(){const w=wrap();if(!w)return null;const r=w.getBoundingClientRect();if(!r.width)return null;
    const sh=shift(),base={left:r.left-sh,top:r.top,width:r.width,height:r.height};
    const extra=Math.max(0,Math.min(160,(stackRight()-sh)-(base.left+base.width)));
    const [pw,ph]=window.__ocherkiPageSize?.()||[1,1];const G=64+extra,room=innerWidth-2*180;
    let H=base.height*.8,W=H*pw/ph;if(base.width+G+W>room){W=Math.max(0,room-base.width-G);H=W*ph/pw;}
    let d=(W+G)/2;
    // v119: the sheet stays where it is — the book's page comes out on its right.
    if(shell.classList.contains('oc-w')){const ws=window.__ocWsRoom?.();
      // v205: on the desk the page keeps clear of the chapter's sheets fanned out behind the open one (room for all three of them,
      // so it never moves when a sheet is added) and stands under the book's plate, level with the stack's tabs
      const G2=ws?84+24:G;const r2=innerWidth-(base.left+base.width)-G2-(ws?(document.documentElement.classList.contains("vt")?110:20):40);
      // v282: the tabs' place as laid out, not as seen this moment (while they rose or came down on their cords «Так ляжет» was
      // placed high and stayed under the book's plate)
      const tE=ws?document.querySelector('.ws-left .ws-tabs'):null,lE=tE?.parentElement,tb=tE&&tE.offsetHeight?{bottom:(parseFloat(lE.style.top)||lE.getBoundingClientRect().top)+tE.offsetTop+tE.offsetHeight,height:tE.offsetHeight}:null;
      const top0=tb&&tb.height?tb.bottom+16:0,bot0=innerHeight-150;
      const hMax=ws&&top0?Math.min(base.height*.8,bot0-top0):base.height*.8;H=hMax;W=H*pw/ph;if(W>r2){W=Math.max(0,r2);H=W*ph/pw;}d=0;
      if(ws)return {base,W,H,G:G2,d,extra:0,top0,ok:W>=200};}
    return {base,W,H,G,d,extra,ok:W>=260};}
  // v221: whole pixels — on a fractional edge the page's shade (::after) left a pale line at its left edge once it stopped
  function place(){const g=geo();if(!g)return;
    /* the stack's tabs not laid out yet (coming back from «Книга»): wait for them rather than centre the page under the book's plate */
    if(g.G!==undefined&&window.__ocWsRoom?.()&&shell.classList.contains('oc-w')&&!g.top0&&(place.tries=(place.tries||0)+1)<40){clearTimeout(place.t);place.t=setTimeout(place,150);return;}place.tries=0;
    /* «Так ляжет» stands level with the stack's tabs: when their row is moved (back from «Книга» it lands late), place the page again */
    {const lE=document.querySelector('.ws-left .ws-tabs')?.parentElement;if(lE&&place.obs!==lE){place.obs=lE;new MutationObserver(()=>{cancelAnimationFrame(place.raf);place.raf=requestAnimationFrame(place);}).observe(lE,{attributes:true,attributeFilter:['style','class']});}}
    g.W=Math.round(g.W);g.H=Math.round(g.H);const b=g.base,L=Math.round(b.left-g.d+b.width+g.G),T=Math.round(g.top0?g.top0:b.top+(b.height-g.H)/2-10);
    const css=on?`left:${L}px;top:${T}px;width:${g.W}px;height:${g.H}px`:`left:${b.left+b.width+g.extra-g.W*.7}px;top:${T}px;width:${g.W}px;height:${g.H}px`;
    if((on||!shell.classList.contains('wp-closing'))&&pane._css!==css){pane._css=css;pane.style.cssText=css;}
    keys2.style.left=(L+g.W/2)+'px';keys2.style.top=(T+g.H+(g.top0?50:22))+'px';
    keys.style.left=(b.left+b.width+g.extra+30)+'px';keys.style.top=(b.top+b.height-96)+'px';}
  function setOpen(v){const w=wrap();if(!w)return;
    if(v){const g=geo();if(!g||!g.ok){window.OCHERKI_SAY?.('Окно узковато для двух листов — откройте «Книгу»','открыть',()=>window.OCHERKI_SET_MODE?.('book'));return;}
      // the page is laid out first, while nothing moves — then everything glides without a stall
      if(!setOpen.ready){tog.classList.add('is-busy');{const k=document.querySelector('.wc.on [data-c="peek"]'),r=(k||w).getBoundingClientRect();note.style.left=Math.round(r.left+r.width/2)+'px';note.style.top=Math.round(r.bottom+(k?22:-60))+'px';}note.classList.add('on');try{document.getElementById('v35SheetFrame')?.contentWindow?.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',action:'flush'},'*');}catch(_){}const t0=Date.now();setTimeout(()=>{pick=null;try{paint(true);}catch(_){}setOpen.ready=true;setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{tog.classList.remove('is-busy');note.classList.remove('on');setOpen(true);setOpen.ready=false;})),Math.max(0,900-(Date.now()-t0)));},260);return;}}
    on=v;const g=geo();w.style.translate=on&&g?`${-g.d}px 0`:'';shell.classList.toggle('wp-on',on);
    clearTimeout(setOpen.u);shell.classList.remove('wp-up');if(on)setOpen.u=setTimeout(()=>{if(on)shell.classList.add('wp-up');},1600);
    clearTimeout(setOpen.c);if(!on){shell.classList.add('wp-closing');setOpen.c=setTimeout(()=>shell.classList.remove('wp-closing'),1500);}else shell.classList.remove('wp-closing');
    place();
  }
  // lays the page into the pane at once (the book is usually prepared in the background already)
  // v254: the next page is laid under the one shown and comes over it once its pictures are ready — the shown page never goes
  // blank in between (it blinked at every change of sheet: the cover's photo was loaded anew on an empty page)
  function swapHost(html){const host=pane.querySelector('.wp-host:not(.wp-next)');if(!host)return;
    // v288: the same page asked for again while it is still coming in is left to come (it was begun anew: the page blinked)
    {const pend=pane.querySelector('.wp-host.wp-next');if(pend&&pend.__html===html)return;}
    pane.querySelectorAll('.wp-host.wp-next').forEach(n=>n.remove());
    if(!host.firstElementChild||host.querySelector('.wp-none')&&/wp-none/.test(html)){/* v288: a page after the boy develops in as any other (it stood there at once) */if(host.innerHTML!==html){host.innerHTML=html;try{const C=window.__ocChg?.('peek');if(C&&host.querySelector('.page-canvas')){C.shown(C.mark(host.querySelector('.page-canvas'),'wp-chg'));}}catch(_){}}kid(false);return;}
    // v292: another page (another sheet, the next page, ‹ ›): the new one is laid under the shown one with all it holds, and the shown
    // one moves a little aside and fades off it (a blank page came down onto it: it blinked at the end)
    if(swapHost.turn&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const nx=host.cloneNode(false);nx.classList.add('wp-next','wp-under');nx.innerHTML=html;nx.__html=html;host.before(nx);window.__ocherkiScalePages?.();
      try{const C=window.__ocChg?.('peek');if(C){C.shown(C.mark(nx.querySelector('.page-canvas')||nx,'wp-chg'));}}catch(_){}
      const ims=[...nx.querySelectorAll('img')].map(i=>i.complete?(i.decode?i.decode().catch(()=>{}):null):new Promise(r=>{i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true});}));
      Promise.race([Promise.all(ims),new Promise(r=>setTimeout(r,900))]).then(()=>{if(!nx.isConnected)return;kid(false);
        const a=host.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translate(-14px,-6px) rotate(-.9deg)'}],{duration:560,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
        a.onfinish=()=>{host.remove();nx.classList.remove('wp-next','wp-under');};});return;}
    const nx=host.cloneNode(false);nx.classList.add('wp-next');nx.innerHTML=html;nx.__html=html;{const R=document.documentElement.classList;if(R.contains('oc-kite-over')||R.contains('oc-kite-keep'))host.classList.add('wp-old-dim');}host.after(nx);window.__ocherkiScalePages?.();
    // v286: the paragraphs changed since «Так ляжет» last showed them are lit softly for a few seconds wherever this page has them
    try{const C=window.__ocChg?.('peek');if(C){C.shown(C.mark(nx.querySelector('.page-canvas')||nx,'wp-chg'));}}catch(_){}
    const ims=[...nx.querySelectorAll('img')].map(i=>i.complete?(i.decode?i.decode().catch(()=>{}):null):new Promise(r=>{i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true});}));
    Promise.race([Promise.all(ims),new Promise(r=>setTimeout(r,900))]).then(()=>{if(!nx.isConnected)return;requestAnimationFrame(()=>{nx.classList.add('in');kid(false);
      setTimeout(()=>{if(!nx.isConnected)return;host.remove();nx.style.transition='none';nx.classList.remove('wp-next','in');void nx.offsetWidth;nx.style.transition='';},1300);});});}
  function paint(force){let res=null;const ratio=topRatio();try{res=(window.__ocherkiPeekLocal||window.__ocherkiPeekPage)?.(uid,ratio,pick,force);}catch(_){res=null;}
    // v290: the sheet grew onto a new page of the book: that page comes down onto the last one (живая бумага) and is shown
    let fresh=false;if(res&&paint.fresh===uid&&window.OCHERKI_PAPER){paint.fresh=null;fresh=true;}
    else if(res&&paint.cu===uid&&paint.cn>0&&res.n>paint.cn&&window.OCHERKI_PAPER){try{const r2=(window.__ocherkiPeekLocal||window.__ocherkiPeekPage)?.(uid,ratio,res.n-1,false);if(r2){res=r2;fresh=true;}}catch(_){}}
    if(res){paint.cu=uid;paint.cn=res.n||1;}
    const host=pane.querySelector('.wp-host');
    count=res?.n||1;pg.classList.toggle('on',count>1);if(res){pick=res.k;pg.querySelector('span').textContent=`${res.k+1} из ${count}`;{const p0=pg.querySelector('[data-pg="-1"]'),p1=pg.querySelector('[data-pg="1"]');if(p0.disabled!==(res.k<=0))p0.disabled=res.k<=0;if(p1.disabled!==(res.k>=count-1))p1.disabled=res.k>=count-1;}}
    if(!res)kid(false);
    if(res){const key=uid+'|'+(res.pageNo||'')+'|'+res.k;/* v291: every other page shown — another sheet, the sheet scrolled onto its next page, ‹ › — comes down onto the last one; the same page laid anew («обновить») does not */if(paint.key&&key!==paint.key&&window.OCHERKI_PAPER)fresh=true;swapHost.mark=key===paint.key;paint.key=key;swapHost.turn=fresh;swapHost(res.html);swapHost.mark=false;swapHost.turn=false;shown=res.spread;pane.querySelector('.wp-cap').textContent=res.sample?'образец · так ляжет, когда напишете':`так ляжет в книге${res.pageNo?' · страница '+res.pageNo:''}`;
}
    // v256: while the page is still being laid out (the book's structure has not come yet, or it is being put together) the boy
    // with the kite stands on the page; «появится в книге» only once the page has been asked for several times in vain
    else{const why=window.__ocherkiPeekWhy,hasPage=!!pane.querySelector('.wp-host:not(.wp-next) .page-canvas-host');
      // the boy stays only while the book is being laid out, and never takes the place of a page already shown (it blinked)
      const waiting=why!=='absent'&&(paint.n||0)<6;if(waiting&&hasPage){clearTimeout(paint.r);paint.n=(paint.n||0)+1;paint.r=setTimeout(()=>{if(on&&!busy)refresh(false);},900);return;}
      swapHost(waiting?(()=>{if(!paint.kid||!pane.querySelector('.wp-wait'))paint.kid=window.__ocKid?.()||'kite';return `<div class="wp-none wp-wait k-${paint.kid}"><img src="assets/book/${paint.kid==='kite'?'kite':paint.kid==='umbrella'?'girl-umbrella':'pier-jump'}.webp" alt="" draggable="false"><span>Собирается страница</span></div>`;})():'<div class="wp-none">'+(document.getElementById('v35SheetFrame')?.contentWindow?.__ocOrphanPart?.()?'Эта часть не попадёт в книгу:<br>за ней сразу идёт другая часть.<br>Удалите её или поставьте между ними главу':'Этот раздел появится в книге,<br>когда в нём будет текст или фото')+'</div>');pane.querySelector('.wp-cap').textContent='так ляжет в книге';}
    // v215: right after loading the book's structure may not have come yet: the page is asked for again a few times (it stayed
    // empty until «обновить» was pressed)
    clearTimeout(paint.r);if(res)paint.n=0;else if(window.__ocherkiPeekWhy!=='absent'&&(paint.n=(paint.n||0)+1)<=8)paint.r=setTimeout(function again(){if(!on||busy){paint.r=setTimeout(again,400);return;}refresh(false);},paint.n<4?700:1500);
    // v250: a page shown from a book laid out before the latest changes keeps «обновить» lit
    place();window.__ocherkiScalePages?.();stale=false;try{stale=!res?.local&&!window.__ocherkiBook?.fresh?.();}catch(_){}ref.classList.toggle('is-stale',stale);}
  // v202: the book's page is laid out again only once the hands rest a moment (a layout in the middle of taking the next sheet
  // made the desk stall); the picture of the old page stays meanwhile
  let lastHand=0;['pointerdown','pointermove','keydown','wheel'].forEach(t=>addEventListener(t,()=>{lastHand=performance.now();},{passive:true,capture:true}));
  // v258: the sheet's own frame tells of its wheel too (scrolling through the sheets laid the page out at every sheet: it stalled)
  {let hw=null;setInterval(()=>{try{const w=document.getElementById('v35SheetFrame')?.contentWindow;if(w&&w!==hw&&w.document?.readyState!=='loading'){hw=w;['wheel','keydown','pointerdown'].forEach(t=>w.addEventListener(t,()=>{lastHand=performance.now();},{passive:true,capture:true}));}}catch(_){}},1000);}
  const quietRefresh=()=>{const q=performance.now()-lastHand;if(q<1100){clearTimeout(tAuto);tAuto=setTimeout(quietRefresh,1150-q);return;}
    (window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>refresh(false),{timeout:900});};
  /* v390: while «Рукопись» or the book is on, the page is not seen — it is laid once on coming back to the sheet (under the
     curtains), not after every change made there (a fifth of a second each time on a big book) */
  const away=()=>{const H=document.documentElement.classList;return H.contains('rk-on')||H.contains('bk-on');};
  new MutationObserver(()=>{if(!away()&&refresh.later){refresh.later=false;refresh(false);}}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  function refresh(first,force){if(!on||busy)return;if(away()){refresh.later=true;return;}busy=true;if(force)pane.classList.add('is-busy');ref.classList.remove('is-stale');stale=false;
    ref.classList.remove('is-spin');void ref.offsetWidth;ref.classList.add('is-spin');clearTimeout(refresh.s);refresh.s=setTimeout(()=>ref.classList.remove('is-spin'),950);
    setTimeout(()=>{paint(force);requestAnimationFrame(()=>window.__ocherkiScalePages?.());
      setTimeout(()=>{pane.classList.remove('is-busy');busy=false;},160);},60);}
  tog.querySelector('button').addEventListener('click',()=>{if(!on){try{localStorage.removeItem('ocherkiPeekOff');}catch(_){}}setOpen(!on);});keys2.querySelector('.back button').addEventListener('click',()=>{try{localStorage.setItem('ocherkiPeekOff','1');}catch(_){}setOpen(false);});
  // v286: «обновить» on a page from a book laid out before the latest changes: the boy comes first, then the page is laid (laying it
  // held the page a second or more with nobody there)
  ref.querySelector('button').addEventListener('click',()=>{pick=null;clearTimeout(tAuto);if(!stale||busy){refresh(false,true);return;}
    window.__ocherkiKite?.(true,'Собирается страница');const t0=performance.now();
    setTimeout(()=>{refresh(false,true);setTimeout(()=>window.__ocherkiKite?.(false),Math.max(250,900-(performance.now()-t0)));},450);});
  pg.addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(!b||b.disabled)return;pick=Math.max(0,Math.min(count-1,(pick||0)+(+b.dataset.pg)));refresh(false);});
  addEventListener('message',e=>{const d=e.data||{};
    if(d.type==='OCHERKI_ACTIVE_STATE'&&d.payload?.pageUid){const u=d.payload.pageUid;if(u!==uid){if(paint.known?.size&&!paint.known.has(u))paint.fresh=u;uid=u;pick=null;if(on){kid(true);clearTimeout(tAuto);tAuto=setTimeout(quietRefresh,450);}}}
    else if(d.type==='OCHERKI_STRUCTURE_STATE'){let a='';const ks=new Set();(d.payload?.sections||[]).forEach(s=>(s.pages||[]).forEach(p=>{const k=p.uid||p.id||'';if(k)ks.add(k);if(p.active)a=k;}));
      // v290: a sheet just made (the text ran over, «+ лист»): its page comes down onto the last one in «Так ляжет» (живая бумага);
      // a whole new book loaded is not one new sheet
      {const pk=paint.known;if(pk?.size&&a&&!pk.has(a)&&ks.size-pk.size<=2&&[...pk].filter(k=>ks.has(k)).length>=pk.size-1)paint.fresh=a;paint.known=ks;}
      if(a&&a!==uid){uid=a;pick=null;if(on){kid(true);clearTimeout(tAuto);tAuto=setTimeout(quietRefresh,450);}}
      // v285: only a real change of the words or the photographs lights «обновить» (a photo's card opened and closed unchanged sent
      // the same structure again)
      else{let sig='';try{sig=JSON.stringify((d.payload?.sections||[]).map(s=>[s.id,s.title,s.included,(s.pages||[]).map(p=>[p.uid||p.id,p.type,p.text,p.episode,(p.footnotes||[]).map(f=>[f.word,f.occ,f.text]),(p.photos||[]).map(ph=>[/* v291: a photograph by its length and ends (the whole picture inline made this one string tens of megabytes) */(x=>x&&x.length>400?x.length+x.slice(0,64)+x.slice(-64):x)(String(ph.src||'')),ph.caption,ph.year,ph.story,ph.layoutPreference,ph.heroVariant])])]));}catch(_){}
        if(sig&&sig===paint.sig)return;const first=!paint.sig;paint.sig=sig;if(!first&&on&&!busy){stale=true;ref.classList.add('is-stale');
          // v288: the page is laid anew by itself once the hand has rested two seconds — what was changed lights there at once (it lit
          // only after «обновить» was pressed)
          clearTimeout(tAuto);tAuto=setTimeout(function rest(){const q=performance.now()-lastHand;if(q<1900){tAuto=setTimeout(rest,1950-q);return;}if(!on||!stale)return;if(busy){tAuto=setTimeout(rest,500);return;}
            (window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>{if(stale&&performance.now()-lastHand>=1900)refresh(false);},{timeout:900});},1950);}}}});
  const sync=()=>{const ok=usable();shell.classList.toggle('wp-ready',ok);
    // v202: leaving for the book the page, its keys, the book's name and the clock slide off to the left with the sheets
    if(!ok&&on&&!document.documentElement.classList.contains('rk-on')){on=false;const w=wrap();if(w){w.style.setProperty('transition','none','important');w.style.translate='';void w.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>w.style.removeProperty('transition')));}
      shell.classList.remove('wp-on','wp-up','wp-closing');}
    if(ok)place();};
  new MutationObserver(sync).observe(shell,{attributes:true,attributeFilter:['class']});
  const modal=document.getElementById('bookPreviewModal');if(modal)new MutationObserver(sync).observe(modal,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',()=>{if(on){const w=wrap(),g=geo();if(w&&g)w.style.translate=`${-g.d}px 0`;}place();requestAnimationFrame(()=>window.__ocherkiScalePages?.());});
  [1200,2600,4500].forEach(t=>setTimeout(sync,t));
  // v202: leaving for the book the page, its keys, the book's name and the clock slide off to the left with the sheets
  // The book is laid out in one go and holds the page for about a second: were it started at once, the move had no frames and
  // everything seemed to vanish. So the desk is cleared first — the sheets, the page, its keys go off to the left — and only
  // then the book is opened and slides in.
  let leaving=false;
  document.addEventListener('click',e=>{const k=e.target.closest?.('.oct .k[data-k="book"]');if(!k||k.__go||leaving||!shell.classList.contains('oc-ws'))return;
    e.stopImmediatePropagation();e.preventDefault();leaving=true;
    {const l=document.querySelector('.ws-left');if(l){l.style.animation='none';void l.offsetWidth;}}// its entrance holds no transform any more: the move starts from where it lies
    // v285: what goes off is first made a picture of its own (a layer), then moved — its small words no longer tremble on the way
    shell.classList.add('ws-prep');requestAnimationFrame(()=>requestAnimationFrame(()=>shell.classList.add('ws-leaving','ws-off')));
    setTimeout(()=>{k.__go=true;k.click();k.__go=false;},1040);
    setTimeout(()=>{shell.classList.remove('ws-leaving','ws-off','ws-prep');leaving=false;const l=document.querySelector('.ws-left');if(l)l.style.animation='';},2600);},true);
  // v195: the desk of three sheets reaches the page from outside
  // v260: a new format reshapes «Так ляжет» at once (it stayed square a second or two after the book went vertical)
  addEventListener('oc-format',()=>{pane._css='';place();if(on){pick=null;setTimeout(()=>refresh(false),60);}});
  window.__ocWp={open:()=>{if(!on)setOpen(true);},isOn:()=>on,geo,place,pane,keys2,usable};
})();


// ——— write-carriage
// v168 — «Писать»: the carriage on the sheet (what belongs to the sheet), the Keeper in the corner, the keyboard rising while one types
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const S='<svg viewBox="0 0 24 24">',E='</svg>';
  const IC={chapter:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M12 7v4M10 9h4"/>',back:'<path d="M15 5l-7 7 7 7"/>',book:'<path d="M12 6c-2.6-1.8-5.6-1.9-8.5-1.3v13.5c2.9-.6 5.9-.5 8.5 1.3 2.6-1.8 5.6-1.9 8.5-1.3V4.7C17.6 4.1 14.6 4.2 12 6zM12 6v13.5"/>',
    mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',aa:'<path d="M3 18l5-12 5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>',plus:'<path d="M12 5v14M5 12h14"/>',
    bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
    play:'<path d="M8 5l11 7-11 7z"/>',pause:'<path d="M9 5v14M15 5v14"/>',photo:'<rect x="3" y="6" width="18" height="13" rx="1.5"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',episode:'<path d="M7 3h10v18l-5-4-5 4z"/>',
    document:'<path d="M6 3h9l3 3v15H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>',quote:'<path d="M5 17c2.5-1 4-3 4-6V7H5v4h3M13 17c2.5-1 4-3 4-6V7h-4v4h3"/>',part:'<path d="M4 5h16M4 19h16"/><path d="M9 9v6M12 9v6M15 9v6"/>',note:'<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4"/><path d="M8 9h8M8 12.5h5"/>',
    date:'<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M8 3v4M16 3v4"/>',page:'<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4"/>',wrap:'<rect x="2.5" y="6" width="8" height="12" rx=".8"/><rect x="13.5" y="6" width="8" height="12" rx=".8"/><path d="M10.5 6.5h3v11h-3"/>',layout:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14M14.5 9h4M14.5 12h4M14.5 15h3"/><rect x="5" y="8" width="5" height="6"/>'};
  const sv=n=>S+IC[n]+E;
  const wc=document.createElement('div');wc.className='wc wc-w';
  const bt=(c,ic,tip,cls='')=>`<button class="${cls}" data-c="${c}" aria-label="${tip}" data-tip="${tip}">${sv(ic)}${c==='tips'?'<em></em>':''}</button>`;
  wc.innerHTML=`<i class="nf"></i>`+bt('back','back','Назад')
    +`<span class="grow"></span><span class="t"><b></b><span class="sv"></span></span>`
    +bt('mic','mic','Говорить вместо печати')+bt('aa','aa','Шрифт и размер')+bt('add','plus','Добавить')+bt('cprev','back','Предыдущая композиция','bkc')+bt('comp','layout','Композиция разворота','bkc')+bt('cnext','back','Следующая композиция','bkc bkn')+bt('wrap','wrap','Обложка с корешком — как книга будет переплетена (толщину корешка уточнит типография)','bkw')+bt('music','play','Музыка: играть / пауза');
  document.body.appendChild(wc);
  // v288 — the bar's name changes like a drum: only the words move — the old name rolls down past the plate's lower edge as the new
  // one comes in from above its upper edge; the plate, its arrows and its keys stand still. (v287 copied the whole bar and rolled
  // every key: the plate jerked, and the copy was kept by reading every key's look every three seconds.)
  {const DUR=460,EASE='cubic-bezier(.45,.05,.3,1)';
    window.__ocDrumBar=()=>{};
    window.__ocRollWords=(el,html)=>{const t=el.parentElement;const calm=wc.classList.contains('on')&&wc.getClientRects().length&&getComputedStyle(wc).opacity>.5&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(!calm||!t||el.innerHTML===''){el.innerHTML=html;return;}
      try{el._roll?.forEach(a=>a.finish());}catch(_){}el._ghost?.remove();
      const r=el.getBoundingClientRect(),q=t.getBoundingClientRect(),g=el.cloneNode(true);g.removeAttribute('id');g.setAttribute('aria-hidden','true');
      Object.assign(g.style,{position:'absolute',left:(r.left-q.left)+'px',top:(r.top-q.top)+'px',width:r.width+'px',height:r.height+'px',margin:'0',pointerEvents:'none'});
      el.innerHTML=html;t.appendChild(g);el._ghost=g;
      // the plate's own box clips the words (they go past its edge, not over its frame)
      const H=Math.max(24,q.height);t.style.clipPath='inset(3px round 15px)';
      const a1=g.animate([{transform:'translateY(0)'},{transform:`translateY(${H}px)`}],{duration:DUR,easing:EASE,fill:'forwards'});
      const a2=el.animate([{transform:`translateY(${-H}px)`},{transform:'translateY(0)'}],{duration:DUR,easing:EASE});
      el._roll=[a1,a2];a2.finished.catch(()=>{}).then(()=>{if(el._ghost===g){g.remove();el._ghost=null;t.style.clipPath='';}});};
    // the same drum for a small plate whose words change (the chapter's plate of «Рукопись»): a still copy rolls down, the new words
    // come from above
    window.__ocDrum=el=>{if(!el||el._drum)return;el._drum=1;let st=el.cloneNode(true),busy=0,q=0;
      const take=()=>{st=el.cloneNode(true);};
      new MutationObserver(()=>{if(!el.isConnected)return;const vis=el.getClientRects().length&&getComputedStyle(el).opacity>.3&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(!vis){clearTimeout(q);q=setTimeout(take,60);return;}
        if(!busy){busy=1;const g=st;g.classList.add('drum-ghost');g.setAttribute('aria-hidden','true');g.inert=true;g.style.pointerEvents='none';el.after(g);el._g=g;el.classList.add('drum-in');}
        clearTimeout(q);q=setTimeout(()=>{const g=el._g;el._g=null;el.classList.remove('drum-in');busy=0;
          [...el.children].forEach(k=>{try{k.animate([{translate:'0 -7px',opacity:0,filter:'blur(1.5px)'},{translate:'0 0',opacity:1,filter:'blur(0)'}],{duration:DUR,delay:60,easing:EASE,fill:'backwards'});}catch(_){}});
          if(g){[...g.children].forEach(k=>{try{k.animate([{translate:'0 0',opacity:1},{translate:'0 7px',opacity:0,filter:'blur(1.5px)'}],{duration:DUR-80,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'});}catch(_){}});setTimeout(()=>g.remove(),DUR);}
          setTimeout(take,DUR+60);},120);}).observe(el,{subtree:true,childList:true,characterData:true});};
    // the left plate as the room changes: the editor's kinds of sheet roll down and away as «Рукопись»'s chapter plate comes from
    // above in their place, and back again
    {const H=document.documentElement;let was=H.classList.contains('rk-on');
      const out=els=>els.forEach(k=>{try{const a=k.animate([{translate:'0 0'},{translate:'0 7px',filter:'blur(1.5px)'}],{duration:DUR-80,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'});setTimeout(()=>{try{a.cancel();}catch(_){}},1400);}catch(_){}});
      const inn=(els,d)=>els.forEach(k=>{try{k.animate([{translate:'0 -7px',opacity:0,filter:'blur(1.5px)'},{translate:'0 0',opacity:1,filter:'blur(0)'}],{duration:DUR,delay:d||0,easing:EASE,fill:'backwards'});}catch(_){}});
      // «Рукопись» lets go of the page a second after the editor is asked for (its sheets go first): the kinds of sheet come back as
      // soon as it is asked (the plate stood empty in between) — rk-out marks that second
      let hid=H.classList.contains('rk-hide');
      new MutationObserver(()=>{const on=H.classList.contains('rk-on'),h=H.classList.contains('rk-hide'),tabs=()=>[...document.querySelectorAll('.ws-left .ws-tabs button')];
        if(on&&hid&&!h&&!H.classList.contains('rk-out')&&!H.classList.contains('rk-leaving')){H.classList.add('rk-out');setTimeout(()=>{if(!H.classList.contains('rk-out'))return;H.classList.add('rk-out2');inn(tabs(),0);},200);}
        hid=h;if(on===was)return;was=on;
        if(on){H.classList.remove('rk-out','rk-out2');out(tabs());}else if(H.classList.contains('rk-out'))H.classList.remove('rk-out','rk-out2');else if(!H.classList.contains('bk-on')&&!H.classList.contains('rk-leaving'))inn(tabs(),140);}).observe(H,{attributes:true,attributeFilter:['class']});}
  }
  // v204: the music's key on the bar: play ▸ / pause ‖ as the music goes
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OCHERKI_AUDIO_STATE')return;const on=d.state==='playing'&&!d.muted;const k=wc.querySelector('[data-c="music"]');if(!k)return;
    k.classList.toggle('on',on);k.innerHTML=sv(on?'pause':'play');k.setAttribute('aria-label',on?'Музыка: пауза':'Музыка: играть');k.dataset.tip=k.getAttribute('aria-label');});
  const add=document.createElement('div');add.className='wc-add';
  add.innerHTML=[['photo','фото'],['page','новый лист'],['episode','эпизод'],['document','документ'],['note','примечание'],['part','часть'],['chapter','новая глава']].map(([a,l])=>`<button data-a="${a}">${sv(a)}${l}</button>`).join('');
  document.body.appendChild(add);
  const F=()=>document.getElementById('v35SheetFrame');const FD=()=>{try{return F()?.contentDocument;}catch(_){return null;}};const FW=()=>F()?.contentWindow;
  const isWrite=()=>shell.classList.contains('oc-w')&&shell.classList.contains('is-open')&&!shell.classList.contains('is-manuscript')&&!shell.classList.contains('is-book-preview')&&!document.documentElement.classList.contains('bk-on')&&!document.getElementById('bookPreviewModal')?.classList.contains('open')&&!window.OcherkiBookcase?.isOpen?.()&&!window.OcherkiArchive?.isOpen;
  // inside the sheet: its own top line and the light keys give way to the carriage; the foot reads in our italic
  const dress=()=>{const d=FD();if(!d||d.getElementById('wc-css'))return;const st=d.createElement('style');st.id='wc-css';
    st.textContent=`.topbar .tl>button,.topbar .tr>button,.topbar .chapter,.page-no{visibility:hidden!important;pointer-events:none!important}
      html body .footer #saveState,html body .footer .next-step .ns-label,html body .footer .next-step .ns-text,html body .footer #nsBook{font:italic 14px/1.3 Georgia,serif!important;letter-spacing:.01em!important}html body .footer #saveState{visibility:hidden!important}`;
    d.head.appendChild(st);
    // (v271: not while a footnote slip is being written — the paper stays where the slip is)
    d.addEventListener('keydown',e=>{if(e.target?.closest?.('.fn-card'))return;if(e.key.length===1||e.key==='Enter'||e.key==='Backspace')typing(true);},true);
    d.addEventListener('input',()=>feed());d.addEventListener('selectionchange',()=>feed());};
  wc.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;e.stopPropagation();const c=b.dataset.c,d=FD();
    // in «Рукопись» the back key goes from an opened chapter to all the chapters, and from there back to writing
    if(c==='back'){if(document.documentElement.classList.contains('rk-on')){if(!window.OCHERKI_MANUSCRIPT?.back?.())window.OCHERKI_SET_MODE?.('write');}else d?.getElementById('backBtn')?.click();}
    else if(c==='mic')d?.getElementById('voiceBtn')?.click();
    else if(c==='aa')d?.getElementById('textBtn')?.click();
    else if(c==='tips')document.querySelector('.bd-rail-key[data-rail="tips"]')?.click();
    // v180: the page as it will lie in the book slides out from under the sheet (and back)
    else if(c==='music'){try{(window.parent!==window?window.parent:window).postMessage({type:'OCHERKI_AUDIO_COMMAND',action:'toggle'},'*');}catch(_){}}
    else if(c==='peek'){if(shell.classList.contains('wp-on'))document.querySelector('.wp-keys.k-open .back button')?.click();else document.querySelector('.wp-keys.k-closed .tog button')?.click();}
    else if(c==='add'){const r=b.getBoundingClientRect();add.style.left=Math.round(r.left-60)+'px';add.style.top=Math.round(r.bottom+10)+'px';add.classList.toggle('on');}});
  add.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();add.classList.remove('on');
    try{FW()?.postMessage({type:'OCHERKI_SHEET_ACTION',act:b.dataset.a},'*');}catch(_){}});
  document.addEventListener('click',e=>{if(!add.contains(e.target)&&!wc.contains(e.target))add.classList.remove('on');});
  // it rides on the head of the sheet, wherever the sheet goes
  let lastKey='';
  // v220: in «Рукопись» the bar stays where it is (the sheet under it has gone off the screen; the bar does not follow it)
  // v260: it follows the sheet every frame only while something moves; at rest it sleeps (it measured the sheet's frame 60 times a
  // second, always — most of the work the page did while nothing happened)
  let fTill=0,fRun=false;const wakeF=()=>{fTill=performance.now()+1500;if(!fRun){fRun=true;requestAnimationFrame(follow);}};
  new MutationObserver(wakeF).observe(shell,{attributes:true,attributeFilter:['class']});new MutationObserver(wakeF).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  // (the pendulum, the clock and the years on the dial move all the time on their own: they do not wake it)
  const QUIET='.power-dock,.power-swing,.bottom-left,.oc-years,.okh-dot,.bk-kite';const wakeFe=e=>{if(e&&e.target&&e.target.closest&&e.target.closest(QUIET))return;wakeF();};
  ['transitionrun','animationstart'].forEach(e=>addEventListener(e,wakeFe,{passive:true,capture:true}));['resize','pointerdown','wheel','keydown'].forEach(e=>addEventListener(e,wakeF,{passive:true,capture:true}));
  {let hw=null;setInterval(()=>{try{const w=F()?.contentWindow;if(w&&w!==hw&&w.document?.body){hw=w;['transitionrun','animationstart','scroll','wheel','pointerdown','keydown','input'].forEach(e=>w.addEventListener(e,wakeF,{passive:true,capture:true}));}}catch(_){}if(!fRun)followNow();},400);}
  const follow=()=>{followNow();if(performance.now()<fTill)requestAnimationFrame(follow);else fRun=false;};
  const followNow=()=>{const rk=document.documentElement.classList.contains('rk-on')||document.documentElement.classList.contains('bk-on');const on=isWrite()||rk;wc.classList.toggle('on',on);if(rk){add.classList.remove('on');return;}if(!on){add.classList.remove('on');return;}
    const f=F(),d=FD();if(!f||!d)return;const sh=d.querySelector('.sheet.active');if(!sh)return;dress();if(shell.classList.contains('ws-off'))return;
    // while the desk is coming in the bar stays where it stands (the writing sheet slides in under it: the bar followed it, up and down)
    if((window.__ocBootBusy||0)>performance.now())return;
    const fr=f.getBoundingClientRect();
    // v192: the sheet's place in the layout, not its animated box — a sheet that is being laid or swapped must not drag the bar
    let x=sh.offsetLeft,y=sh.offsetTop,e=sh.offsetParent;while(e&&e!==d.body){x+=e.offsetLeft+e.clientLeft-e.scrollLeft;y+=e.offsetTop+e.clientTop-e.scrollTop;e=e.offsetParent;}
    const L=fr.left+f.clientLeft+x,T=fr.top+f.clientTop+y,W=sh.offsetWidth;
    const k=[L,T,W].map(Math.round).join();if(k!==lastKey){lastKey=k;wc.style.left=Math.round(L-96)+'px';wc.style.top=Math.round(T-19)+'px';wc.style.width=Math.round(W+192)+'px';
      const R=document.documentElement.style;R.setProperty('--bar-l',Math.round(L-96)+'px');R.setProperty('--bar-t',Math.round(T-19)+'px');R.setProperty('--bar-w',Math.round(W+192)+'px');}};
  wakeF();
  // v183 — the lamp under the bar: its beam starts at the bar's own ends and spreads a third of the bar's width each way by the
  // foot of the screen; it lights up last, a moment after the bar has come
  const cone=document.querySelector('.desk-cone'),beam=cone?.querySelector('i'),clk=document.querySelector('.master-clock');
  let lit=false;
  const isBookQ=()=>shell.classList.contains('is-book-preview')&&document.body.classList.contains('oct-book')&&!!document.querySelector('.bq-car');
  const lamp=()=>{const night=shell.classList.contains('is-night'),ms=isMsQ(),bk=!ms&&isBookQ(),on=isWrite()||ms||bk;
    // v265: at night the lamp is lit already under the verse (the verse stands in its pool, under the bar), warming up slowly; by day
    // and in the evening it lights last, once the things have come
    {const HH=document.documentElement,early=false;// v287: no lamp under the verse (its bar is not there yet)

      if(!lit&&on&&shell.classList.contains('oc-ready')&&(early||HH.classList.contains('oc-shown'))){lit=true;setTimeout(()=>shell.classList.add('oc-lit'),early?300:1300);}}// v213: the lamp lights last, once the things on the desk have come
    const bar=ms?document.querySelector('.mq-car'):bk?document.querySelector('.bq-car'):wc;const r=bar.getBoundingClientRect(),W=innerWidth,H=innerHeight;if(!r.width||!beam)return;
    const x0=r.left+(ms?20:44),x1=r.right-(ms?20:44),y=r.top+r.height*.9,sp=r.width*(ms?.6:.3),P=(x,h)=>`${(x/4).toFixed(1)}px ${(h/4).toFixed(1)}px`;// v261: the beam is drawn at a quarter of the screen and stretched (the same softness, a sixteenth of the blurring)
    {const cp=`polygon(${P(Math.round(x0),Math.round(y))},${P(Math.round(x1),Math.round(y))},${P(Math.round(x1+sp),Math.round(H*1.04))},${P(Math.round(x0-sp),Math.round(H*1.04))})`;if(beam._cp!==cp){beam._cp=cp;beam.style.clipPath=cp;}}
    // v205: under the beam the desk's own toile is seen, warm, fading to dusk at the foot: a soft (blurred) mask of the beam's shape
    {const dl=document.querySelector('.desk-lit');if(dl){const pts=[[x0,y],[x1,y],[x1+sp,H*1.04],[x0-sp,H*1.04]].map(([a,b])=>Math.round(a)+','+Math.round(b)).join(' ');
      const k=pts+'|'+W+'x'+H;
      if(dl._k!==k){dl._k=k;const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(W/4)}' height='${Math.round(H/4)}' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'><defs><filter id='b' x='-10%' y='-10%' width='120%' height='120%'><feGaussianBlur stdDeviation='26'/></filter><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='${(y/H).toFixed(3)}' stop-color='#fff' stop-opacity='.95'/><stop offset='.5' stop-color='#fff' stop-opacity='.55'/><stop offset='.78' stop-color='#fff' stop-opacity='.14'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs><polygon points='${pts}' fill='url(#g)' filter='url(#b)'/></svg>`;
        const u=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;dl.style.webkitMaskImage=dl.style.maskImage=u;}}}
    // v190: bright right under the bar, a short soft edge; the light falls on all that lies under it, the screen keys too
    const m=`linear-gradient(180deg,transparent ${Math.round(y-8)}px,#000 ${Math.round(y+26)}px)`;if(cone._m!==m){cone._m=m;cone.style.webkitMaskImage=cone.style.maskImage=m;}
    // «Как ляжет в книге»: the page is lit only where the beam falls — its right edge runs from the bar's end down and out
    const pg=document.querySelector('.wp-page'),lm=pg?.querySelector('.wp-lamp');
    if(lm&&shell.classList.contains('wp-on')){const q=pg.getBoundingClientRect();if(q.width){let dx=sp,dy=H*1.04-y;const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=dy,ny=-dx,A=Math.atan2(nx,-ny),
        L=Math.abs(q.width*Math.sin(A))+Math.abs(q.height*Math.cos(A)),t=50+((x1-(q.left+q.width/2))*nx+(y-(q.top+q.height/2))*ny)/L*100;
      const bg=`linear-gradient(${(A*180/Math.PI).toFixed(1)}deg,rgba(150,100,50,.14) ${(t-4).toFixed(1)}%,rgba(110,74,42,.5) ${(t+14).toFixed(1)}%,rgba(46,28,12,.66) ${(t+38).toFixed(1)}%),linear-gradient(180deg,rgba(160,105,50,.06) 0%,rgba(140,90,42,.26) 50%,rgba(95,60,28,.52) 100%)`;if(lm._bg!==bg){lm._bg=bg;lm.style.background=bg;}}}
    // v199: the book on the desk is lit by the same beam — its middle under the bar bright, both its sides beyond the beam's edges dusky
    const bq=document.querySelector('.bq-book'),bl=bq?.querySelector('.bq-lamp');
    if(bl&&night&&bk&&!bq.classList.contains('is-curling')){const q=bq.getBoundingClientRect();if(q.width){const edge=(ex,dxs)=>{let dx=dxs,dy=H*1.04-y;const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=dxs>0?dy:-dy,ny=dxs>0?-dx:dx,A=Math.atan2(nx,-ny),
          L=Math.abs(q.width*Math.sin(A))+Math.abs(q.height*Math.cos(A)),t=50+((ex-(q.left+q.width/2))*nx+(y-(q.top+q.height/2))*ny)/L*100;
          return `linear-gradient(${(A*180/Math.PI).toFixed(1)}deg,rgba(20,10,2,0) ${(t-6).toFixed(1)}%,rgba(20,10,2,.4) ${(t+8).toFixed(1)}%,rgba(14,7,2,.62) ${(t+26).toFixed(1)}%)`;};
        const bg=edge(x1,sp)+','+edge(x0,-sp)+',radial-gradient(ellipse 70% 95% at 50% 0%,rgba(20,10,2,0) 0%,rgba(20,10,2,.1) 45%,rgba(20,10,2,.36) 100%)';// the book lit by the beam itself: the sides beyond its diagonal edges in the dusk, the foot a little dimmer
       if(bl._bg!==bg){bl._bg=bg;bl.style.background=bg;}}}
    // v197: the clean stack on the left is lit the same way — only where the beam falls, its left edge running from the bar's
    // other end down and out (the same light as on the book's page, mirrored)
    const wl=document.querySelector('.ws-left');
    if(wl&&shell.classList.contains('oc-ws')){const q=wl.getBoundingClientRect();if(q.width){let dx=-sp,dy=H*1.04-y;const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=-dy,ny=dx,A=Math.atan2(nx,-ny),
        L=Math.abs(q.width*Math.sin(A))+Math.abs(q.height*Math.cos(A)),t=50+((x0-(q.left+q.width/2))*nx+(y-(q.top+q.height/2))*ny)/L*100;
      const bg=`linear-gradient(${(A*180/Math.PI).toFixed(1)}deg,rgba(150,100,50,.14) ${(t-4).toFixed(1)}%,rgba(110,74,42,.5) ${(t+14).toFixed(1)}%,rgba(46,28,12,.66) ${(t+38).toFixed(1)}%),linear-gradient(180deg,rgba(160,105,50,.06) 0%,rgba(140,90,42,.26) 50%,rgba(95,60,28,.52) 100%)`;if(wl._bg!==bg){wl._bg=bg;wl.style.setProperty('--ws-nbg',bg);}}}
    // v186: the clock keeps its own look at night (it hardly lies in the beam)
    if(clk&&clk.style.maskImage){clk.style.webkitMaskImage=clk.style.maskImage='';}};
  // every frame: the light keeps to the bar and to the page while they move (no steps, no blinking)
  // (every frame only while something moves — the bar, the page, the keys; otherwise a few times a second)
  // v260: the light is laid every frame only while something moves (the bar, the page, the stack, a change of mode); at rest the
  // loop sleeps and a quiet look four times a second wakes it (it measured three things and laid the light every frame, always)
  let busyTill=0,lampKey='',kick=true,running=false;
  const keyNow=()=>{const r=(isMsQ()?document.querySelector('.mq-car'):wc)?.getBoundingClientRect();
    // v221: the book's page and the stack count too — while either moves the beam on them is laid every frame (it caught up in steps)
    const pq=document.querySelector('.wp-page')?.getBoundingClientRect(),lq=document.querySelector('.ws-left')?.getBoundingClientRect();
    return (r?`${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}`:'')+(pq?`|${Math.round(pq.left)},${Math.round(pq.top)},${Math.round(pq.width)}`:'')+(lq?`|${Math.round(lq.left)},${Math.round(lq.top)}`:'');};
  const wakeLamp=()=>{busyTill=Math.max(busyTill,performance.now()+2200);if(!running){running=true;requestAnimationFrame(loop);}};
  /* v398: in Рукопись the editor's light sleeps — it measured the page every frame under it and shook its dragging; a change of screen
     wakes it */
  const away=()=>window.OC_CAM?.mode?.()==='manuscript'&&!window.OC_CAM.flying?.();
  function loop(t){if(away()){running=false;return;}const k=keyNow();if(k!==lampKey||kick){lampKey=k;kick=false;busyTill=t+2200;}lamp();if(t<busyTill)requestAnimationFrame(loop);else running=false;}
  new MutationObserver(()=>{kick=true;wakeLamp();}).observe(shell,{attributes:true,attributeFilter:['class']});
  ['transitionrun','animationstart'].forEach(e=>addEventListener(e,ev=>{if(ev.target?.closest?.('.power-dock,.power-swing,.bottom-left,.oc-years,.okh-dot,.bk-kite,.bk-board,.bq-curl,.bkv-kite,.bk-girl,.bk-cmenu'))return;/* v304: the book's own movements (a leaf turning, its strip, the boy) never wake the desk's light: it measured the page every frame while the book was read */if(document.documentElement.classList.contains('bk-on')&&!ev.target?.closest?.('.ws-left,.wp-page,.wc,.shell'))return;wakeLamp();},{passive:true,capture:true}));addEventListener('resize',wakeLamp,{passive:true});
  setInterval(()=>{if(running||document.documentElement.classList.contains('bk-on'))return;const k=keyNow();if(k!==lampKey)wakeLamp();},250);
  wakeLamp();
  // what it says: where we are, «до книги», saved
  // v211: the name over the sheet — the name written for a document or an episode; without one, «Эпизод N · документ» (the
  // empty «Архивный документ» / «Новый эпизод» read as mistakes)
  // v277: words on a plate change through a short fade — out, the new words, in (they changed at a jump)
  window.__ocFadeHtml=(el,html)=>{if(!el)return;if(el._fxTo===html||(!el._fxTo&&el.innerHTML===html))return;
    if(el.closest?.('.wc.wc-w')){try{el._fx?.cancel();}catch(_){}el._fxTo='';if(window.__ocRollWords)window.__ocRollWords(el,html);else el.innerHTML=html;return;}// v288: the bar's words roll like a drum
    el._fxTo=html;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!el.isConnected||!el.getClientRects().length){el.innerHTML=html;el._fxTo='';return;}
    try{el._fx?.cancel();}catch(_){}const a=el.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease-in',fill:'forwards'});el._fx=a;
    a.onfinish=()=>{if(el._fxTo!==html)return;el.innerHTML=html;el._fxTo='';try{a.cancel();}catch(_){}el._fx=el.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'});};};
  const barName=d=>{const raw=(d?.querySelector('.topbar .chapter')?.textContent||'').trim();try{const W=F()?.contentWindow,pg=W?.currentPage?.();if(!pg)return raw;
      const ep=String(pg.episode||'').match(/^Эпизод\s*\d+/)?.[0]||'',t=String(pg.title||'').trim();
      // v277: a document says where it lies — «Глава 2 · Эпизод 1 · документ»
      if(pg.type==='document'){const ch=(raw.match(/^Глава\s*\d+/)?.[0])||String(W?.currentSection?.()?.title||'').match(/^Глава\s*\d+/)?.[0]||'';return [ch,ep,t&&t!=='Архивный документ'?t:'документ'].filter(Boolean).join(' · ');}
      // v288: a chapter's sheet always says its chapter — «Глава 6 · Пока в доме идут часы» (an episode's own name, or «Новый эпизод»,
      // stood there instead)
      const sec=W?.currentSection?.();if(sec&&sec.type==='chapter'){const k=+W.chapterNumberFor?.(sec)||0;
        const name=String(sec.title||'').replace(/^Глава\s*\d+[.:]?\s*/i,'').trim();if(k>0){/* v304: a sheet inside an episode says so — «Глава 4 · Эпизод 2 · лист 5 из 12» (a plain sheet added there read as a new episode) */
          {const f=(sec.pages||[]).find(q=>q&&q.type!=='document'&&q.bookRole!=='document');/* v306: the chapter's own sheets are no episode */
          if(ep&&pg.type!=='document'&&String(pg.episode||'')!==String(f?.episode||''))return `Глава ${k} · ${ep}`;}
          return `Глава ${k}${name?'. '+name:''}`;}}
      if(t==='Новый эпизод')return ep||raw;}catch(_){}return raw;};
  // the bar follows day and night everywhere it stands (in «Рукопись» too); the rest only while writing
  const tick=()=>{wc.classList.toggle('night',shell.classList.contains('is-night'));if(!isWrite())return;wc.querySelector('[data-c="peek"]')?.classList.toggle('on',shell.classList.contains('wp-on'));const d=FD();
    // v257: «лист 3 из 12» within the chapter (or part) being written — «из 71» was the whole book's page count; a part of one sheet
    // shows no number
    const ch=barName(d);let n='',all='';try{const W=F()?.contentWindow,sec=W?.currentSection?.(),pg=W?.currentPage?.();const L=(sec?.pages||[]).length;if(L>1){n=String((sec.pages||[]).indexOf(pg)+1||'');all=String(L);}}catch(_){}
    // v212: names in italic, the rest upright — «Глава 5 · Какой он был человек · лист 3 из 36»
    const esc=x=>String(x).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));const cm=/·/.test(ch)?null:ch.match(/^(Глава\s+\d+)\.?\s*(.*)$/);
    const ED='<button type="button" class="ed" aria-label="Изменить название" data-tip="изменить название"><svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/></svg></button>';
    const nm=cm?`<span class="up">${esc(cm[1])}</span>${cm[2]?` · <i>${esc(cm[2])}</i>${ED}`:''}`:(/·/.test(ch)?`<span class="up">${esc(ch)}</span>`:(ch?`<i>${esc(ch)}</i>${ED}`:''));
    const t=[nm,n&&all?`<span class="up">лист ${n} из ${all}</span>`:''].filter(Boolean).join(' · ');const te=wc.querySelector('.t b');if(te._h!==t&&!te.querySelector('[contenteditable="true"]')){
      // v277: the bar's words change through a short fade (they changed at a jump between «Писать», «Рукопись» and «Книга»)
      const first=te._h==null;te._h=t;if(first)te.innerHTML=t;else window.__ocFadeHtml(te,t);}
    const tk=document.querySelector('.bd-rail-key[data-rail="tips"]');const m=(tk?.getAttribute('aria-label')||'').match(/(\d+)/);const em=wc.querySelector('[data-c="tips"] em');if(em){em.textContent=m?m[1]:'';em.parentElement.classList.toggle('on',!!m);}
    const ss=(d?.getElementById('saveState')?.textContent||'');const dot=wc.querySelector('.sv');dot.classList.toggle('busy',/Сохраня/i.test(ss));dot.title=ss||'Черновик сохранён';};
  setInterval(tick,500);
  // v213: the name lies between «назад» and the keys, never under them; too long, it ends in «…»
  {const room=()=>{const r=wc.getBoundingClientRect();if(!r.width)return;const bk=wc.querySelector('[data-c="back"]').getBoundingClientRect(),mic=wc.querySelector('[data-c="mic"]').getBoundingClientRect();
      const m=Math.round(Math.max(bk.right-r.left,r.right-mic.left)+10),L=m+'px',R=m+'px',pad=L+R;// v228: the same room on both sides — the title stands in the bar's middle (it stood left of it)
      const t=wc.querySelector('.t');if(t._p!==pad){t._p=pad;t.style.setProperty('left',L,'important');t.style.setProperty('right',R,'important');}};
    addEventListener('resize',room);setInterval(room,1000);room();}
  // v212: the name of the chapter (or of the sheet) is changed right in the bar — a press on it, Enter to keep, Esc to leave
  wc.querySelector('.t b').addEventListener('click',e=>{const ed=e.target.closest('.ed');const i=ed?ed.previousElementSibling:e.target.closest('i');if(!i||i.tagName!=='I'||i.isContentEditable)return;e.stopPropagation();
    i.contentEditable='true';i.spellcheck=false;i.focus();const r=document.createRange();r.selectNodeContents(i);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
    const done=keep=>{i.removeEventListener('blur',onBlur);i.removeAttribute('contenteditable');const v=i.textContent.trim();wc.querySelector('.t b')._h='';if(keep&&v)try{F()?.contentWindow?.OC_SHEET?.renameChapter(v);}catch(_){}tick();};
    const onBlur=()=>done(true);i.addEventListener('blur',onBlur);
    i.addEventListener('keydown',k=>{k.stopPropagation();if(k.key==='Enter'){k.preventDefault();i.blur();}if(k.key==='Escape'){k.preventDefault();i.removeEventListener('blur',onBlur);done(false);}});});
  // the keyboard: it comes up with the first key, the sheet steps up to make room, then all goes back after a pause
  const typing=on=>{if(on&&!isWrite())return;if(on&&!shell.classList.contains('wc-typing')){lift();requestAnimationFrame(()=>{if(isWrite())shell.classList.add('wc-typing');});return;}shell.classList.toggle('wc-typing',on);if(on)lift();};
  const lift=()=>{const kb=document.getElementById('editorKeyboardWrap'),f=F(),d=FD();if(!kb||!f||!d)return;const sh=d.querySelector('.sheet.active');if(!sh)return;
    const R=document.documentElement.style;
    const s=Math.max(.5,Math.min(1,(innerWidth*.72)/(kb.offsetWidth||1080),(innerHeight*.34)/(kb.offsetHeight||258)));R.setProperty('--wkb',s.toFixed(3));
    // where the keyboard really stands (its stage is transformed): measure it in place, then bring its foot to the bottom of the screen, centred
    const was=kb.style.transition;kb.style.setProperty('transition','none','important');kb.style.setProperty('translate','0px 0px','important');
    const r0=kb.getBoundingClientRect();kb.style.removeProperty('translate');void kb.offsetWidth;kb.style.transition=was;
    R.setProperty('--wkx',Math.round(innerWidth/2-(r0.left+r0.width/2))+'px');R.setProperty('--wky',Math.round(innerHeight-10-r0.bottom)+'px');
    kbTop=innerHeight-10-r0.height*1;feed();};
  // as on a typewriter: the line being typed stays at one height just above the keys, the paper rolls up
  let kbTop=0,feedRaf=0;
  const feed=()=>{if(feedRaf)return;feedRaf=requestAnimationFrame(()=>{feedRaf=0;if(!shell.classList.contains('wc-typing'))return;const f=F(),d=FD();if(!f||!d)return;
    const fr=f.getBoundingClientRect(),mt=parseFloat(getComputedStyle(f).marginTop)||0;let y=null;
    try{const sel=d.getSelection();if(sel&&sel.rangeCount){const rg=sel.getRangeAt(0).cloneRange();rg.collapse(true);const rc=rg.getClientRects()[0]||rg.startContainer.parentElement?.getBoundingClientRect?.();if(rc&&rc.height)y=rc.bottom;}}catch(_){}
    if(y==null){const sh=d.querySelector('.sheet.active');if(!sh)return;y=sh.getBoundingClientRect().top+120;}
    const natural=fr.top-mt+y,line=kbTop-28;document.documentElement.style.setProperty('--wlift',Math.round(Math.max(0,natural-line))+'px');});};
  addEventListener('message',e=>{const d=e.data||{};if(d.type==='OCHERKI_PHYSICAL_KEY'&&d.phase==='down'){typing(true);setTimeout(feed,30);}});
  document.addEventListener('keydown',e=>{if(e.key.length===1||e.key==='Enter'||e.key==='Backspace')typing(true);});
  new MutationObserver(()=>{if(shell.classList.contains('is-keyboard-resting')||!isWrite())typing(false);}).observe(shell,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',()=>{if(shell.classList.contains('wc-typing'))lift();});
  // the Keeper in the corner: once, he says what this place is for; a click on him says it again
  // v170: the same Keeper says one thing on «Писать» and one on «Рукопись», each once
  const isMsQ=()=>shell.classList.contains('is-manuscript')&&!!document.querySelector('.ms-screen.on');
  const where=()=>isWrite()&&!shell.classList.contains('wc-typing')?'w':isMsQ()?'m':window.OcherkiBookcase?.isOpen?.()?'b':'';
  const HKS={w:'ocherkiWriteHints',m:'ocherkiMsHints',b:'ocherkiShelfHints'},HINTS={w:'',m:'Крутите колёсико — пойдёте по главам дальше. Фото — на кнопке с фотоаппаратом',b:'Нажмите на книгу — откроется её карточка. Колёсико — листать полку'};
  let HK=HKS.w,HINT=HINTS.w;
  const wk=document.createElement('div');wk.className='wk';wk.innerHTML='<canvas></canvas>';document.body.appendChild(wk);
  const hint=document.createElement('div');hint.className='wk-hint';document.body.appendChild(hint);
  let K=null,ht=0;
  // v221: on «Писать» the Keeper says nothing (its line in the corner was in the way of the clock)
  const say=force=>{if(!HINT){rest();return;}let m={};try{m=JSON.parse(localStorage.getItem(HK)||'{}');}catch(_){}if(!force&&(m.off||m.seen))return;m.seen=1;try{localStorage.setItem(HK,JSON.stringify(m));}catch(_){}
    hint.innerHTML=HINT.split(' ').map((w,i)=>`<span style="--i:${i}">${w}</span>`).join(' ')+'<u data-off>больше не показывать</u>';hint.classList.remove('on');void hint.offsetWidth;hint.classList.add('on');
    try{K?.setMode('idle');setTimeout(()=>{K?.talk(2400);K?.mood?.('joy',2000);},400);}catch(_){}clearTimeout(ht);ht=setTimeout(()=>{hint.classList.remove('on');rest();},9000);};
  const rest=()=>{try{K?.flyAway(0,-.15);}catch(_){}};
  hint.addEventListener('click',e=>{if(e.target.closest('[data-off]')){try{localStorage.setItem(HK,JSON.stringify({off:1,seen:1}));}catch(_){}hint.classList.remove('on');}});
  wk.querySelector('canvas').addEventListener('click',()=>say(true));
  const show=()=>{const w=where(),on=!!w;wk.classList.toggle('on',on&&!!K);if(!on)hint.classList.remove('on');
    if(w&&w!==show.w){show.w=w;HK=HKS[w];HINT=HINTS[w];show.said=0;hint.classList.remove('on');}
    if(on&&K&&!show.said){show.said=1;setTimeout(()=>{let m={};try{m=JSON.parse(localStorage.getItem(HK)||'{}');}catch(_){}if(m.off||m.seen)rest();else say(false);},1800);}};
  setInterval(show,600);
  const boot=()=>{if(window.OCHERKI_NO_KEEPER||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const L=window.OcherkiTour?.loadKeeper;if(!L){setTimeout(boot,1500);return;}
    L().then(()=>{if(K||!window.OcherkiKeeper3D)return;K=OcherkiKeeper3D.create(wk.querySelector('canvas'),{size:1.05,dust:8,quick:1.6});if(K){K.start();K.resize?.();}}).catch(()=>{});};
  setTimeout(boot,4000);
})();


// ——— write-v119-js
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const modal=document.getElementById('bookPreviewModal');
  const qk=document.createElement('button');qk.type='button';qk.className='oc-qk';qk.setAttribute('aria-label','Другой вопрос');qk.innerHTML='<span>?</span>';
  const acts=document.querySelector('#writingPrompt .writing-prompt-actions');if(acts)acts.appendChild(qk);
  qk.addEventListener('click',e=>{e.stopPropagation();document.getElementById('writingPromptNext')?.click();});
  // v228: «Рукопись» lies on the same desk — the desk keeps its places (the clock, the signature) while it is open
  const isWrite=()=>shell.classList.contains('is-open')&&!shell.classList.contains('is-start-screen')&&(!shell.classList.contains('is-manuscript')||document.documentElement.classList.contains('rk-on'))&&!modal?.classList.contains('open');
  const root=document.documentElement.style;
  let last='';
  function layout(){const on=isWrite();shell.classList.toggle('oc-w',on);if(!on)return;
    const ed=document.querySelector('.editor-paper')?.getBoundingClientRect();if(!ed||ed.width<200)return;
    const sh=parseFloat(getComputedStyle(document.getElementById('editorPaperWrap')||document.body).translate)||0;
    const L=ed.left-sh,R=ed.right-sh,T=Math.max(ed.top,60),H=Math.min(ed.height,innerHeight-T);
    // one proportion for the whole desk: a laptop sees the same picture, only smaller
    const K=Math.max(.6,Math.min(1,innerHeight/1080,innerWidth/1920));root.setProperty('--oc-k',K.toFixed(3));
    const key=[L,R,T,H,innerWidth].map(Math.round).join();
    root.setProperty('--oc-qx',Math.round(L/2)+'px');root.setProperty('--oc-qy',Math.round(T+H/2)+'px');
    // the two keys over the sheet
    const mid=(L+R)/2;root.setProperty('--oc-ky','30px');// the three keys over the sheet share its free width evenly, clear of the top bar on a small screen
    {let r0=0;document.querySelectorAll('.oct[role="navigation"] .row .k,.oct[role="navigation"] .lbx').forEach(k=>{const r=k.getBoundingClientRect();if(r.width&&r.top<140)r0=Math.max(r0,r.right);});
     // v142: equal margins at both edges of the sheet and equal gaps between the three keys, measured with their labels
     const left=Math.max(L+46,r0+28),right=R-150,span=Math.max(240,right-left);
     {const l=document.querySelector('.wp-keys.k-closed .lab');if(l)l.textContent=span<560?'в книге':'показать в книге';}
     // each key with its label: beside it when the sheet is wide enough, under it when it is narrow
     const G=[['.wp-keys.k-closed','.wp-keys.k-closed .key','.wp-keys.k-closed .lab'],['.book-design-shell.is-rail','.bd-rail-key[data-rail="tips"]','.book-design-shell.is-rail .oc-klab'],['.oc-add2','.oc-add2 [data-a="add"]','.oc-add2 .it.main .lab']]
       .map(([g,k,l])=>{const ge=document.querySelector(g),ke=document.querySelector(k),le=document.querySelector(l);if(!ge||!ke||!le)return null;const kr=ke.getBoundingClientRect();
         return{off:kr.left-ge.getBoundingClientRect().left,kw:kr.width,lw:le.scrollWidth||le.getBoundingClientRect().width};});
     const fit=tight=>{const W=G.map(g=>tight?Math.max(g.kw,g.lw):g.kw+10+g.lw);const free=(R-L)-W.reduce((x,y)=>x+y,0);let side=free/4,gap=free/4;const need=r0+28-L;if(side<need){side=need;gap=(free-2*side)/2;}return{W,side,gap};};
     if(G.every(Boolean)){let tight=false,f=fit(false);if(f.gap<18){tight=true;f=fit(true);}
       shell.classList.toggle('oc-ktight',tight);
       if(f.gap>=10){let x=L+f.side;['--oc-k1x','--oc-k2x','--oc-k3x'].forEach((v,i)=>{const g=G[i],lead=tight?(f.W[i]-g.kw)/2:0;root.setProperty(v,Math.round(x+lead-g.off)+'px');x+=f.W[i]+f.gap;});}
       else{root.setProperty('--oc-k1x',Math.round(left)+'px');root.setProperty('--oc-k2x',Math.round(left+span*.46)+'px');root.setProperty('--oc-k3x',Math.round(left+span*.86)+'px');}}
     else{root.setProperty('--oc-k1x',Math.round(left)+'px');root.setProperty('--oc-k2x',Math.round(left+span*.46)+'px');root.setProperty('--oc-k3x',Math.round(left+span*.86)+'px');}}
    if(key!==last){last=key;}}
  const kick=()=>requestAnimationFrame(layout);
  new MutationObserver(kick).observe(shell,{attributes:true,attributeFilter:['class']});
  if(modal)new MutationObserver(kick).observe(modal,{attributes:true,attributeFilter:['class']});
  const pt=document.getElementById('projectTitle');if(pt)new MutationObserver(kick).observe(pt,{childList:true,characterData:true,subtree:true});
  const pc=document.getElementById('pageCount');if(pc)new MutationObserver(kick).observe(pc,{childList:true,characterData:true,subtree:true});
  addEventListener('resize',kick);setInterval(layout,1500);[400,1500,3500,7000].forEach(t=>setTimeout(layout,t));

})();


// ——— write-add-v141-js
// v141 — «добавить» is the third key over the sheet, made like «показать в книге» and «До книги» and hung at the same height;
// its choices open to the right, along the top edge, never over the white page
(()=>{const shell=document.querySelector('.shell');if(!shell)return;const T=()=>window.OCHERKI_TOPBAR;
  const S='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">',E='</svg>';
  const IC={chapter:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M12 7v4M10 9h4"/>',add:'<path d="M12 5v14M5 12h14"/>',photo:'<rect x="3" y="6" width="18" height="13" rx="1.5"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
    episode:'<path d="M7 3h10v18l-5-4-5 4z"/>',document:'<path d="M6 3h9l3 3v15H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>',quote:'<path d="M5 17c2.5-1 4-3 4-6V7H5v4h3M13 17c2.5-1 4-3 4-6V7h-4v4h3"/>',part:'<path d="M4 5h16M4 19h16"/><path d="M9 9v6M12 9v6M15 9v6"/>',note:'<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4"/><path d="M8 9h8M8 12.5h5"/>',
    date:'<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M8 3v4M16 3v4"/>',page:'<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4"/>'};
  const L=[['photo','фото'],['page','лист'],['episode','эпизод'],['document','документ'],['note','примечание'],['part','часть'],['chapter','глава']];
  const box=document.createElement('div');box.className='oc-add2';
  box.innerHTML=`<div class="it main"><button type="button" class="key" data-a="add" aria-label="Добавить"><i class="oc-thr"></i><span class="cap">${S}${IC.add}${E}</span></button><span class="lab">добавить</span></div><div class="row"></div>`;
  shell.appendChild(box);
  const row=box.querySelector('.row');let hidden={};
  const draw=()=>{row.innerHTML=L.filter(m=>!hidden[m[0]]).map((m,i)=>`<div class="it sm" style="--i:${i}"><button type="button" class="key" data-a="${m[0]}" aria-label="${m[1]}"><span class="cap">${S}${IC[m[0]]}${E}</span></button><span class="lab">${m[1]}</span></div>`).join('');};
  draw();
  const key=box.querySelector('[data-a="add"]');const hang=()=>{const a=T()?.attach;if(!a){setTimeout(hang,500);return;}key.style.transformOrigin='50% calc(-1 * var(--oc-ky,30px))';a(key);};hang();
  let closeT=0;const open=on=>{clearTimeout(closeT);if(on&&!box.classList.contains('open')){draw();void row.offsetWidth;document.dispatchEvent(new CustomEvent('oc-cascade',{detail:box}));}box.classList.toggle('open',on);};
  document.addEventListener('oc-cascade',e=>{if(e.detail!==box&&box.classList.contains('open')){clearTimeout(closeT);box.classList.remove('open');}});
  box.addEventListener('pointerenter',()=>open(true));
  box.addEventListener('pointerleave',()=>{clearTimeout(closeT);closeT=setTimeout(()=>open(false),700);});
  box.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();const a=b.dataset.a;
    if(a==='add'){open(!box.classList.contains('open'));return;}
    open(false);try{document.getElementById('v35SheetFrame')?.contentWindow?.postMessage({type:'OCHERKI_SHEET_ACTION',act:a},'*');}catch(_){}});
  document.addEventListener('click',e=>{if(!box.contains(e.target))open(false);});
  addEventListener('message',e=>{const d=e.data||{};if(d.type==='OCHERKI_SHEET_TOOLS'&&d.hidden){const k=JSON.stringify(d.hidden);if(k===box._hk)return;box._hk=k;hidden=d.hidden;if(!box.classList.contains('open'))draw();}});/* v143: the editor sends this on every key; redraw only on a real change */
})();


// ——— v125-js
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  // threads that belong to the keys
  const thr=()=>{let ok=0;[document.querySelector('.wp-keys.k-closed .key'),document.querySelector('.bd-rail-key[data-rail="tips"]')].forEach(k=>{if(k){ok++;if(!k.querySelector('.oc-thr')){const t=document.createElement('i');t.className='oc-thr';k.prepend(t);}}});if(ok<2)setTimeout(thr,700);};thr();
  // the first opening: one turn of the second hand backwards, the years dissolving behind it
  // v141: the years come out from under the second hand. Ahead of the hand there is nothing; as it passes a place,
  // a year shows through there, brightens, and fades again as the hand moves on — one full turn, the first time only.
  let done=false,wait=0;const years=()=>{if(done||!shell.classList.contains('oc-ready')||!shell.classList.contains('oc-w'))return;
    const pv=document.querySelector('.bottom-left .clock-pivot');const pr=pv?.getBoundingClientRect();
    const mc=document.querySelector('.bottom-left .master-clock');const vis=mc&&+getComputedStyle(mc).opacity>.9;
    if(!pr||!pr.width||!vis){clearTimeout(wait);wait=setTimeout(years,400);return;}done=true;
    const KS=+(mc.dataset.k||1),R=142*KS,N=12,Y0=new Date().getFullYear(),STEP=Math.max(1,Math.round((Y0-1950)/N));
    const box=document.createElement('div');box.className='oc-years';shell.after(box);
    /* v143: the pivot is measured once (and on resize), never in every frame: a measurement per frame forced a full layout of the page 60 times a second */
    let placed=0;const place=(force)=>{const now=performance.now();if(!force&&now-placed<1000)return;placed=now;const r=pv.getBoundingClientRect();box.style.left=(r.left+r.width/2)+'px';box.style.top=(r.top+r.height/2)+'px';};place(true);addEventListener('resize',()=>place(true));
    const handDeg=()=>{const d=new Date();const sec=d.getSeconds()+d.getMilliseconds()/1000;return -90-sec*6;};   // the real second hand, counter-clockwise
    const start=handDeg();
    // twelve places on the dial, from where the hand is now, in the direction it moves
    const marks=[...Array(N)].map((_,k)=>{const i=document.createElement('i');i.textContent=Y0-k*STEP;i.style.animation='none';i.style.opacity='0';box.appendChild(i);return{el:i,at:-(k+.5)*(360/N)};});
    const t0=performance.now();
    const step=now=>{place();const gone=Math.min(360,Math.max(0,start-handDeg()+(start-handDeg()<-1?360:0)));   // degrees the hand has travelled
      marks.forEach(m=>{const d=gone+m.at;   // >0: the hand has passed this place by d degrees
        const o=d<=0?0:d<8?d/8:Math.max(0,1-(d-8)/40);/* v142: a year lives ~48°, never more than two at once */const a=(start+m.at)*Math.PI/180;
        const op=o.toFixed(2);if(op==='0.00'&&m.o==='0.00')return;m.o=op;m.el.style.left=Math.round(Math.cos(a)*R)+'px';m.el.style.top=Math.round(Math.sin(a)*R)+'px';m.el.style.opacity=op;
        m.el.style.textShadow=o>.6?`0 0 ${Math.round(8*o)}px rgba(255,190,110,${(o*.8).toFixed(2)})`:'none';});
      if(now-t0<64000&&shell.classList.contains('oc-w'))requestAnimationFrame(step);else box.remove();};
    requestAnimationFrame(step);};
  new MutationObserver(years).observe(shell,{attributes:true,attributeFilter:['class']});
})();


// ——— clock-in-v140-js
(()=>{const shell=document.querySelector('.shell');if(!shell)return;let was=false;
  new MutationObserver(()=>{const on=shell.classList.contains('oc-w')&&shell.classList.contains('oc-ready');if(on&&!was){const mc=document.querySelector('.bottom-left .master-clock');if(mc){mc.classList.remove('oc-clk-in');void mc.offsetWidth;mc.classList.add('oc-clk-in');}}was=on;}).observe(shell,{attributes:true,attributeFilter:['class']});})();


// ——— write-desk
// v195 — the desk of three sheets: on the left a stack of clean sheets (the chapter's question written on the top one; it is
// taken by the hand and laid on the desk), in the middle the sheet being written, on the right the page as it will lie in the
// book. By day the window's sun falls from the left — on the clean sheets and the edge of the open one; the book's page lies
// in the room's shade. At night the lamp under the bar lights the middle; the stacks at the sides lie in its half-light.
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const F=()=>document.getElementById('v35SheetFrame');const FW=()=>F()?.contentWindow;const FD=()=>{try{return F()?.contentDocument;}catch(_){return null;}};
  const wrapEl=()=>document.getElementById('editorPaperWrap');
  // v207: a sheet taken from the stack rustles, and again, softly, as it is laid down (the start page's sound of paper, which
  // knows whether sounds are on; on its own the constructor plays the same file)
  const paperFx=v=>{try{const P=window.parent!==window?window.parent.OcherkiFX:null;if(P){P.play('page',v);return;}const a=new Audio('assets/audio/page.mp3');a.volume=v;a.play().catch(()=>{});}catch(_){}};
  // v205: where a sheet laid down comes to rest — the open sheet's own box (it lies under the bar's edge), not its wrapper's
  const sheetRect=()=>{try{const f=document.getElementById('v35SheetFrame'),fr=f.getBoundingClientRect(),a=f.contentDocument.getElementById('activeSheet'),q=a&&a.getBoundingClientRect();
      if(q&&q.width)return {left:fr.left+q.left,top:fr.top+q.top,width:q.width,height:q.height,right:fr.left+q.right,bottom:fr.top+q.bottom};}catch(_){}return wrapEl().getBoundingClientRect();};
  const RATIO=667/944;
  const isWrite=()=>shell.classList.contains('oc-w')&&shell.classList.contains('is-open')&&shell.classList.contains('oc-ready')&&(!shell.classList.contains('is-manuscript')||document.documentElement.classList.contains('rk-on'))&&!['is-book-preview','is-start-screen','is-ms-to-book'].some(c=>shell.classList.contains(c))&&!document.getElementById('bookPreviewModal')?.classList.contains('open')&&!window.OcherkiBookcase?.isOpen?.()&&!window.OcherkiArchive?.isOpen;
  // the place of the clean stack: as tall as the book's page, centred in the free room left of the sheet
  const leftBox=()=>{const w=wrapEl();if(!w)return null;const r=w.getBoundingClientRect();if(!r.width)return null;const sh=parseFloat(getComputedStyle(w).translate)||0;const L=r.left-sh;
    // v220: the stack lies as far from the sheet as the book's page does on the other side (it used to sit in the middle of the
    // free room: on a wide screen it went out of the lamp's beam); the clock stands under it, centred
    // v223: the stack's top (and so its tabs, and the book's plate on the right) stays where it always stood; it is a little
    // shorter than it was, so the clock under it has room
    const GAP=108;let h=r.height*.52,ww=h*RATIO;const avail=L-GAP-Math.max(20,L*.06);if(ww>avail){ww=avail;h=ww/RATIO;}if(ww<110)return null;
    return {left:Math.round(L-GAP-ww),top:Math.round(r.top+r.height*.21+14),w:Math.round(ww),h:Math.round(h)};};
  window.__ocWsRoom=()=>shell.classList.contains('oc-w')&&!!leftBox();

  // ——— the window's sun: one picture of the panes (the frame between them simply gets no sun — one even shade, no darker crossings)
  const PANES=()=>{const o=[];const W=300,H=330,G=26,x0=-130,y0=-300;for(let c=0;c<3;c++)for(let r=0;r<4;r++)o.push(`<rect x="${x0+c*(W+G)}" y="${y0+r*(H+G)}" width="${W}" height="${H}"/>`);return o.join('');};
  const SKEW='matrix(1,0.36,-0.13,1,0,0)';
  const svgUrl=s=>'url("data:image/svg+xml,'+encodeURIComponent(s).replace(/'/g,'%27')+'")';
  const SUN=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter></defs><g filter="url(#b)" fill="rgb(255,216,156)" fill-opacity=".74" transform="${SKEW}">${PANES()}</g></svg>`);
  // the same window as shade, for paper and ink (multiplied): the shade everywhere except where the sun falls
  const SHADE=col=>svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter><mask id="m"><rect width="1920" height="1080" fill="#fff"/><g filter="url(#b)" fill="#000" transform="${SKEW}">${PANES()}</g></mask></defs><rect width="1920" height="1080" fill="${col}" mask="url(#m)"/></svg>`);
  const SHADE_PAPER=SHADE('rgb(238,230,218)');
  document.documentElement.style.setProperty('--ws-sun',SUN);document.documentElement.style.setProperty('--ws-shade',SHADE_PAPER);
  // v243 — the evening's window: the same window and the same slant, the sun low — every pane drawn long across the desk; its light
  // warm and softer; the room outside it dimmer. It lies over the day's in its own layers (and fades in over them)
  const EK=2.0,PANES_E=()=>{const o=[];const W=300*EK,H=330,G=26,x0=-130-(EK-1)*120,y0=-300;for(let c=0;c<3;c++)for(let r=0;r<4;r++)o.push(`<rect x="${x0+c*(W+G*EK)}" y="${y0+r*(H+G)}" width="${W}" height="${H}"/>`);return o.join('');};
  const FALL='<linearGradient id="f" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".85"/><stop offset=".92" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="fm"><rect width="1920" height="1080" fill="url(#f)"/></mask>';
  const BLUR='<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>';
  const SUN_E=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs>${FALL}${BLUR}</defs><g mask="url(#fm)"><g filter="url(#b)" fill="rgb(255,160,70)" fill-opacity=".5" transform="${SKEW}">${PANES_E()}</g></g></svg>`);
  // (a pair of colours: the room grows dimmer towards its far side, away from the window — the paper there lies in the evening's dusk)
  const OUT_E=col=>{const g=Array.isArray(col)?`<linearGradient id="r" x1="0" x2="1" y1="0" y2="0"><stop offset=".42" stop-color="${col[0]}"/><stop offset="1" stop-color="${col[1]}"/></linearGradient>`:'';
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs>${FALL}${BLUR}${g}<mask id="m"><rect width="1920" height="1080" fill="#fff"/><g mask="url(#fm)"><g filter="url(#b)" fill="#000" transform="${SKEW}">${PANES_E()}</g></g></mask></defs><rect width="1920" height="1080" fill="${g?'url(#r)':col}" mask="url(#m)"/></svg>`);};
  const SHADE_E=OUT_E(['rgb(212,184,154)','rgb(164,130,100)']);
  // v297: the same, with the room's far tone carried on past the screen's right edge (for a page that comes in from there) — the tone
  // lies only outside the window's picture (v296 laid it as a colour under the whole layer, it filled the window's light: the evening turned inside out)
  const SHADE_E_WIDE=SHADE_E.replace('viewBox%3D%220%200%201920%201080%22','viewBox%3D%220%200%203840%201080%22').replace(/%3C%2Fsvg%3E"\)$/,'%3Crect%20x%3D%221920%22%20width%3D%221920%22%20height%3D%221080%22%20fill%3D%22rgb(164%2C130%2C100)%22%2F%3E%3C%2Fsvg%3E")');
  {const R=document.documentElement.style;R.setProperty('--ws-sun-e',SUN_E);R.setProperty('--ws-shade-e',SHADE_E);R.setProperty('--ws-shade-ew',SHADE_E_WIDE);R.setProperty('--ws-veil-e',OUT_E('rgb(166,128,94)'));
    // the desk's own evening layer, over the day's desk (it fades in over it)
    const dd=document.querySelector('.desk-day');if(dd&&!document.querySelector('.desk-eve')){const de=document.createElement('i');de.className='desk-eve';dd.after(de);}}
  // v213: the same shade as a veil (for what lies in its own 3D layer, where a multiplied shade cannot reach: the photograph's card)
  document.documentElement.style.setProperty('--ws-shade-a',SHADE('rgba(96,66,36,.16)'));

  // ——— the clean stack
  const left=document.createElement('div');left.className='ws-left';left.setAttribute('aria-label','Чистые листы');
  const TI={page:'<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4"/>',episode:'<path d="M7 3h10v18l-5-4-5 4z"/>',document:'<path d="M6 3h9l3 3v15H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>',photo:'<rect x="3" y="6" width="18" height="13" rx="1.5"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',fn:'<path d="M7 4.5h10v15.5l-5 1.5-5-1.5z"/><circle cx="12" cy="8" r="1.3"/><path d="M11 13.2l1.6-1.2v6"/>'};
  // v197: the kinds of a clean sheet are chosen on a small brass bar over the stack, the same make as the big one
  const tabs=`<div class="ws-tabs" role="tablist"><i class="nf"></i>${[['page','лист'],['episode','эпизод'],['document','документ'],['photo','фото'],['fn','пояснение']].map(([k,l],i)=>`<button type="button" role="tab" data-t="${k}" class="${i?'':'on'}"><svg viewBox="0 0 24 24">${TI[k]}</svg><span>${l}</span></button>`).join('')}<i class="ws-br"></i>${[['part','часть','<path d="M5 4h14M5 20h14"/><path d="M9 8h6v8H9z"/>'],['chapter','новая глава','<path d="M4 5c3-1 5-1 8 1v14c-3-2-5-2-8-1z"/><path d="M20 5c-3-1-5-1-8 1v14c3-2 5-2 8-1z"/>'],['order','вся книга','<rect x="3" y="4" width="8" height="7" rx="1"/><rect x="13" y="4" width="8" height="7" rx="1"/><rect x="3" y="13" width="8" height="7" rx="1"/><rect x="13" y="13" width="8" height="7" rx="1"/>']].map(([k,l,ic])=>`<button type="button" class="ws-x" data-x="${k}"><svg viewBox="0 0 24 24">${ic}</svg><span>${l}</span></button>`).join('')}</div>`;
  left.innerHTML=tabs+`<i class="ws-s ws-s3"><i class="ws-pk"></i><i class="ws-lt"><b class="ws-e"></b></i></i><i class="ws-s ws-s2"><i class="ws-pk"></i><i class="ws-lt"><b class="ws-e"></b></i></i>
    <div class="ws-s ws-top" title="Потяните лист на стол"><i class="ws-pk"></i><i class="ws-lt"><b class="ws-e"></b></i>
      <div class="ws-nav"><span class="ws-cnt"></span><button type="button" data-q="-1">‹ назад</button><button type="button" data-q="1">дальше ›</button></div>
      <div class="ws-q"></div>
      <div class="ws-hint">потяните лист на стол</div>
      <div class="ws-face ws-f-episode"><div class="ws-ft">Новый эпизод</div><div class="ws-fs">заполните — или потяните на стол</div>
        <label><span>название</span><input data-f="title" autocomplete="off" placeholder="например, Лето у бабушки"></label><label><span>когда</span><input data-f="when" autocomplete="off" placeholder="например, 1960-е"></label><label><span>где</span><input data-f="where" autocomplete="off" placeholder="например, у бабушки в деревне"></label>
        <div class="ws-fh">потяните на стол — начнётся новый эпизод</div></div>
      <div class="ws-face ws-f-document"><div class="ws-ft">Документ</div><div class="ws-fs">письмо, справка, грамота, билет…</div>
        <button type="button" class="ws-scan"><b>положите сюда скан или фото документа</b><small>с компьютера</small></button>
        <label><span>что это</span><input data-f="dtitle" autocomplete="off" placeholder="например, письмо отца"></label><label class="tx"><span>расшифровка</span><textarea data-f="dtext" rows="2" placeholder="что написано в документе"></textarea></label>
        <div class="ws-fh">потяните на стол — в главе появится страница документа</div></div>
      <div class="ws-face ws-f-photo"><div class="ws-pnav"><button type="button" class="ws-mine">‹ этот лист</button><span class="ws-pc"></span><button type="button" data-p="-1">‹ назад</button><button type="button" data-p="1">дальше ›</button></div>
        <div class="ws-grid"></div><div class="ws-fh">потяните фото на лист</div></div>
      <div class="ws-face ws-f-fn"><div class="ws-ft">Пояснение к&nbsp;слову</div><div class="ws-fs">для слов, которых внуки<br>могут не знать</div>
        <div class="ws-fn-slot"><button type="button" class="ws-fn-tag" aria-label="Потяните цифру на слово в тексте"><span>1</span></button></div>
        <div class="ws-fh">потяните <b>цифру</b> на слово в тексте —<br>в книге пояснение уйдёт в «Примечания»</div></div></div>`;
  document.body.appendChild(left);
  const top=left.querySelector('.ws-top'),qEl=left.querySelector('.ws-q'),cnt=left.querySelector('.ws-cnt');
  /* v320: the editor is for writing — new sheets, episodes, documents, parts and chapters are made in «Рукопись»; here the stack shows photographs (the sheet's, or all of them) and the explanation's number */
  let kind='photo';
  // the kind is chosen on the tabs
  left.querySelector('.ws-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;e.stopPropagation();if(b.dataset.t!==kind)turnTo(b.dataset.t);});
  /* v316: what the «+» held, plainly on the plate's second row — a part, a new chapter, and the book's order («Рукопись») */
  left.querySelector('.ws-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;e.stopPropagation();const x=b.dataset.x;if(x==='order'){window.OCHERKI_SET_MODE?.('manuscript');return;}document.querySelector(`.wc-add [data-a="${x}"]`)?.click();});
  // v209 — each kind of clean sheet has its own face on the stack: an episode's name / when / where, a document's scan and
  // transcript, the book's photographs as a contact sheet (taken one by one onto the open sheet)
  const OC=()=>{try{return FW2()?.OC_SHEET;}catch(_){return null;}};const FW2=()=>document.getElementById('v35SheetFrame')?.contentWindow;
  const fv=n=>left.querySelector(`[data-f="${n}"]`);let docSrc='';
  const scan=left.querySelector('.ws-scan');{const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.hidden=true;left.appendChild(inp);
    scan.addEventListener('click',e=>{e.stopPropagation();inp.click();});
    inp.addEventListener('change',()=>{const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{docSrc=r.result;scan.style.backgroundImage=`url("${docSrc}")`;scan.classList.add('has');};r.readAsDataURL(f);inp.value='';});}
  left.querySelectorAll('.ws-face input,.ws-face textarea').forEach(x=>{['pointerdown','keydown','keyup','input'].forEach(t=>x.addEventListener(t,e=>e.stopPropagation()));});
  const layKind=k=>{const o=OC();
    // v212: the episode and the document are made with what was written on the stack, in one step
    if(k==='episode'){o?.newEpisode({title:fv('title').value,when:fv('when').value,where:fv('where').value});['title','when','where'].forEach(n=>fv(n).value='');return;}
    if(k==='document'){o?.newDocument({title:fv('dtitle').value,text:fv('dtext').value,src:docSrc});fv('dtitle').value='';fv('dtext').value='';docSrc='';scan.style.backgroundImage='';scan.classList.remove('has');return;}
    act(k);};
  // the contact sheet: eight photographs a page and a cell to bring more from the computer
  const grid=left.querySelector('.ws-grid'),pc=left.querySelector('.ws-pc');let pgN=0,lastSig='';
  // v211: nine photographs a sheet; «+ добавить фото» only on the last sheet (a new sheet holds it when the last one is full)
  const fillGrid=()=>{if(grid._drag)return;/* v297: never while a print is in the hand (the grid laid anew under it took its pointer away: the photograph never came onto the sheet) */const o=OC();const all=o?(o.freePhotos?o.freePhotos():o.allPhotos()):[];const per=9,pages=Math.max(1,Math.ceil((all.length+1)/per));pgN=Math.min(pgN,pages-1);
    const sig=all.length+'|'+pgN+'|'+all.map(r=>r.id||r.src.slice(-24)).join(',');if(sig===lastSig)return;lastSig=sig;
    const part=all.slice(pgN*per,pgN*per+per);
    grid.innerHTML=part.map((r,i)=>`<i class="ws-ph" data-i="${pgN*per+i}" style="background-image:url('${String(r.src).replace(/'/g,'%27')}')"></i>`).join('')+(pgN===pages-1&&part.length<per?'<button type="button" class="ws-add">+ добавить<br>фото</button>':'');
    pc.textContent=`все фото · ${pgN+1} из ${pages}`;left.querySelector('.ws-pnav').classList.toggle('one',pages<2);grid._all=all;grid._pages=pages;};
  // v213: a new clean sheet slides onto the stack and settles (as the open sheets in the middle do); the contact sheet's pages the same
  const KINDS=['page','episode','document','photo','fn'];let turning=false;
  const setKind=k=>{kind=k;left.querySelectorAll('.ws-tabs button').forEach(x=>x.classList.toggle('on',x.dataset.t===k));left.dataset.kind=k;if(k==='photo'){lastSig='';fillGrid();}window.__ocPaintPile?.();};
  setKind(kind);
  const turnTo=(k,after)=>{if(turning)return;turning=true;(after||setKind)(k);top.classList.remove('ws-settle');void top.offsetWidth;top.classList.add('ws-settle');
    setTimeout(()=>{top.classList.remove('ws-settle');turning=false;},560);};
  const turnGrid=d=>{const pages=grid._pages||1,n=Math.max(0,Math.min(pages-1,pgN+d));if(n===pgN||turning)return;turnTo(kind,()=>{pgN=n;lastSig='';fillGrid();});};
  left.querySelector('.ws-pnav').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;e.stopPropagation();turnGrid(+b.dataset.p);});
  // «+ добавить фото» brings photographs into the album only — onto a sheet they go when taken there (v221: they went straight into the open chapter)
  {const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;inp.hidden=true;left.appendChild(inp);
    inp.addEventListener('change',()=>{OC()?.addAlbumFiles?.(inp.files);inp.value='';});
    grid.addEventListener('click',e=>{if(e.target.closest('.ws-add')){e.stopPropagation();inp.click();}});}
  setInterval(()=>{if(kind==='photo')fillGrid();},1500);
  // a photograph taken from the contact sheet: a small print in the hand, laid on the open sheet
  grid.addEventListener('pointerdown',e=>{const c=e.target.closest('.ws-ph');if(!c||e.button!==0)return;e.preventDefault();e.stopPropagation();
    const rec=grid._all?.[+c.dataset.i];if(!rec)return;const r=c.getBoundingClientRect();const pr=document.createElement('div');pr.className='ws-print';pr.style.backgroundImage=c.style.backgroundImage;
    Object.assign(pr.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(pr);paperFx(.35);
    const wr=wrapEl()?.getBoundingClientRect();let tx=0,ty=0,cx=0,cy=0,on=true,over=false;const x0=e.clientX,y0=e.clientY;
    const fr=()=>{if(!on)return;requestAnimationFrame(fr);cx+=(tx-cx)*.45;cy+=(ty-cy)*.45;pr.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) rotate(${Math.max(-6,Math.min(6,(tx-cx)/12)).toFixed(2)}deg) scale(1.6)`;};requestAnimationFrame(fr);
    const mv=ev=>{tx=ev.clientX-x0;ty=ev.clientY-y0;over=!!wr&&ev.clientX>wr.left&&ev.clientX<wr.right&&ev.clientY>wr.top&&ev.clientY<wr.bottom;pr.classList.toggle('over',over);};
    const up=ev=>{if(!on)return;on=false;grid._drag=false;{const w2=wrapEl()?.getBoundingClientRect();if(ev&&ev.type==='pointerup'&&w2)over=ev.clientX>w2.left&&ev.clientX<w2.right&&ev.clientY>w2.top&&ev.clientY<w2.bottom;}removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);
      // v212: a press without a pull opens the photograph's card (it turns over: its back to be written; back to the album or onto the sheet)
      if(ev&&ev.type==='pointerup'&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<6){pr.remove();const f=document.getElementById('v35SheetFrame'),fr=f.getBoundingClientRect(),cr=c.getBoundingClientRect();
        const W=f.contentWindow;if(W?.__ocAlbumCard){c.style.visibility='hidden';paperFx(.3);W.__ocAlbumCard(rec,{left:cr.left-fr.left,top:cr.top-fr.top,width:cr.width,height:cr.height},how=>{c.style.visibility='';if(how==='laid'){lastSig='';fillGrid();setTimeout(()=>window.__ocShowSheetPhoto?.(),300);}});}return;}
      if(over&&OC()?.addPhotoCopy(rec)){pr.classList.add('laid');paperFx(.25);setTimeout(()=>pr.remove(),420);/* v298: the stack goes back to this sheet's photographs, the new one on top (it stayed on all the photographs: the new one was not seen) */setTimeout(()=>window.__ocShowSheetPhoto?.(),460);}
      else{pr.classList.add('back');pr.style.transform='none';setTimeout(()=>pr.remove(),380);}};
    /* v297: the hand is followed on the window (the print's place in the grid can be laid anew under it: it lost the pointer, the photograph never came onto the sheet) */
    grid._drag=true;try{c.setPointerCapture(e.pointerId);}catch(_){}addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);});
  // v282 — the open sheet's own photographs lie in the stack (the pile over the sheet is gone): sheet-shaped prints, the picture
  // to the edges, the next two showing their edges under the top one. ‹ › and the wheel go through them (the top print slides
  // away with a tilt, with the paper's sound); a press opens its card (it turns over: its back to be written); «разложить все»
  // lays them all out over the desk and «собрать в стопку» brings them back here. On a sheet with photographs the stack opens
  // on them by itself; «фото семьи» shows the family's album as before.
  {const pbar=document.createElement('div');pbar.className='ws-pbar';pbar.innerHTML='<i class="nf"></i><button type="button" data-g="-1" aria-label="Предыдущее фото">‹</button><span class="ws-pn"></span><button type="button" data-g="1" aria-label="Следующее фото">›</button><button type="button" class="ws-sol">разложить все</button><button type="button" class="ws-fam">все фото</button><button type="button" class="ws-back">‹ фото этого листа</button>';
    /* v308: the order of the photographs in the book — a plank of its own under «разложить все», the same brass, the same night */
    const obar=document.createElement('div');obar.className='ws-pbar ws-obar';obar.innerHTML='<i class="nf"></i><button type="button" data-mv="-1" title="Это фото встанет в книге на одно место раньше">‹ фото раньше в книге</button><i class="ws-od"></i><button type="button" data-mv="1" title="Это фото встанет в книге на одно место позже">позже ›</button>';
    left.appendChild(pbar);left.appendChild(obar);const pn=pbar.querySelector('.ws-pn'),mine=left.querySelector('.ws-mine');
    const pks=[top,left.querySelector('.ws-s2'),left.querySelector('.ws-s3')].map(x=>x.querySelector('.ws-pk'));
    let mode='sheet',idx=0,auto=false,prevKind='photo',lastKey='',lastN=-1,flying=false,cardOut=false;
    const list=()=>OC()?.sheetPhotos?.()||[];
    const url=r=>`url('${String(r.src).replace(/'/g,'%27')}')`;
    // v290: the prints under the top one come out sideways from under it (as the hidden sheets of the editor's middle sheet do) when
    // they come into sight — the stack shown, a photograph added — and go back under it as they leave (they blinked in and out)
    const sides=[left.querySelector('.ws-s2'),left.querySelector('.ws-s3')],HOME='rotate(-.5deg)';let sideN=0;
    const slideSides=to=>{if(to===sideN)return;const from=sideN;sideN=to;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      sides.forEach((el,k)=>{if(!el)return;const at=getComputedStyle(el).transform;
        if(k>=from&&k<to){el.getAnimations().forEach(a=>a.cancel());el.animate([{transform:HOME},{transform:k?'translate(-12px,9px) rotate(-2.2deg)':'translate(7px,4px) rotate(1.5deg)'}],{duration:620,delay:(k-from)*110+(from?0:140),easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});}
        else if(k>=to&&k<from){el.getAnimations().forEach(a=>a.cancel());el.animate([{transform:at==='none'?'':at},{transform:HOME}],{duration:320,easing:'cubic-bezier(.4,0,.6,1)'});}});};
    window.__ocShowSheetPhoto=()=>{const n=list().length;if(!n)return;turnTo('photo',k=>{mode='sheet';setKind(k);idx=n-1;paint();});};
    window.__ocPbarIn=(x,delay)=>{if(!x||matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(performance.now()<(x.__pinTill||0))return;x.__pinTill=performance.now()+(delay||0)+760;try{x.animate([{opacity:0,translate:'-50% -46px',zIndex:-1},{opacity:1,translate:'-50% 0px',zIndex:-1,offset:.96},{opacity:1,translate:'-50% 0px',zIndex:'auto'}],{duration:760,delay:delay||0,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});}catch(_){}};
    const H0=document.documentElement;let pN=0,pS=[];const settle=el=>{if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches)return;try{el.animate([{transform:'translate(14px,-30px) rotate(-3.4deg) scale(1.04)',opacity:0},{opacity:1,offset:.3},{transform:'rotate(-.5deg)'}],{duration:640,easing:'cubic-bezier(.2,.75,.25,1)'});}catch(_){}};
    const paint=()=>{const L=list(),n=L.length,on=kind==='photo'&&mode==='sheet'&&n>0,was=left.classList.contains('ph-sheet');left.classList.toggle('ph-sheet',on);
      /* v297: the top print comes down onto the stack softly (as a sheet settles in the middle), not at once *//* v301: another sheet's photographs (none of these lay here a moment ago): its top print settles too (it stood there at once) */const sig=L.map(x=>String(x?.id||x?.src||'').slice(-80)),other=was&&pS.length&&sig.length&&!sig.some(x=>pS.includes(x));if(on&&!flying&&(!was||n>pN||other))settle(top);pS=on?sig:[];if(on&&!was&&H0.classList.contains('oc-shown'))window.__ocPbarIn(pbar,380);pN=on?n:0;left.classList.toggle('ph-has',n>0);
      left.classList.toggle('ph-fam',kind==='photo'&&mode==='family'&&n>0);
      // v286: as many prints in the stack as the sheet has photographs, three at most (the empty ones lay under them as grey paper)
      left.classList.toggle('ph-n1',n===1);left.classList.toggle('ph-n2',n===2);slideSides(on?Math.min(2,n-1):0);
      if(!n){pks.forEach(x=>x.style.backgroundImage='');return;}idx=Math.max(0,Math.min(n-1,idx));
      pks.forEach((x,k)=>{const r=L[(idx+k)%n];const v=k&&n<=k?'':url(r);if(x.style.backgroundImage!==v)x.style.backgroundImage=v;});
      pn.innerHTML=`<b>${idx+1}</b> из ${n}`;obar.querySelector('[data-mv="-1"]').disabled=idx===0;obar.querySelector('[data-mv="1"]').disabled=idx===n-1;pbar.classList.toggle('one',n<2);obar.classList.toggle('one',n<2);};
    // the place of the top print on the screen (the card flies from and back to it; the solitaire deals out of it)
    window.__ocPhotoPile=()=>{if(kind!=='photo'||!shell.classList.contains('oc-ws'))return null;const r=top.getBoundingClientRect(),w=top.offsetWidth||r.width,h=top.offsetHeight||r.height;let rot=0;try{const m=new DOMMatrix(getComputedStyle(top).transform);rot=Math.atan2(m.b,m.a)*180/Math.PI;}catch(_){}/* v287: its own size and tilt (the box around the tilted card was larger) */return {left:r.left+r.width/2-w/2,top:r.top+r.height/2-h/2,width:w,height:h,rot,src:String((list()[idx]||{}).src||''),shade:(()=>{/* v287: where the window's light on the top print has its origin on the screen, and its scale (the card coming home brings the same light) */const lt=top.querySelector('.ws-lt');if(!lt)return null;const cs=getComputedStyle(lt),ox=parseFloat(cs.getPropertyValue('--ox'))||0,oy=parseFloat(cs.getPropertyValue('--oy'))||0,k=r.width/Math.max(1,w)>1.05?1:r.width/Math.max(1,w),cx=r.left+r.width/2,cy=r.top+r.height/2;return {x:cx-w/2*k+ox*k,y:cy-h/2*k+oy*k,k};})()};};
    // v285: the top print slides aside, the one under it rises into its place, and the print that was on top goes under the stack
    // (back: the lowest comes out from under the stack, aside, and lies on top)
    const go=d=>{const L=list(),n=L.length;if(n<2||flying||cardOut)return;const to=(idx+d+n)%n;flying=true;paperFx(.3);
      const fl=document.createElement('div');fl.className='ws-s ws-pkfly2';fl.innerHTML='<i class="ws-pk"></i>';{/* v297: the flying print has the window's light on it too (it went clean, the light blinked off) */const lt=top.querySelector(':scope>.ws-lt');if(lt){const c=lt.cloneNode(true);fl.appendChild(c);}}top.after(fl);
      // v297: the light stays where the window throws it: while the prints move, each one's light is moved back by as much as the print
      // moved (it rode on the prints, and stood again only once they had come to rest)
      const pin=(()=>{const cards=[top,left.querySelector('.ws-s2'),left.querySelector('.ws-s3'),fl].filter(Boolean),rest=cards.map(c=>{const r=c.getBoundingClientRect(),lt=c.querySelector(':scope>.ws-lt');return {c,lt,x:r.left+r.width/2,y:r.top+r.height/2,ox:lt?.style.getPropertyValue('--ox')||'',oy:lt?.style.getPropertyValue('--oy')||''};});
        const tl=top.querySelector(':scope>.ws-lt');rest[rest.length-1].ox=tl?.style.getPropertyValue('--ox')||'';rest[rest.length-1].oy=tl?.style.getPropertyValue('--oy')||'';{const r=top.getBoundingClientRect();rest[rest.length-1].x=r.left+r.width/2;rest[rest.length-1].y=r.top+r.height/2;}
        let on=true;const tick=()=>{if(!on)return;rest.forEach(o=>{if(!o.lt||!o.ox)return;const r=o.c.getBoundingClientRect();if(!r.width)return;const dx=r.left+r.width/2-o.x,dy=r.top+r.height/2-o.y;o.lt.style.setProperty('--ox',(parseFloat(o.ox)-dx).toFixed(1)+'px');o.lt.style.setProperty('--oy',(parseFloat(o.oy)-dy).toFixed(1)+'px');});requestAnimationFrame(tick);};requestAnimationFrame(tick);
        return ()=>{on=false;rest.forEach(o=>{if(o.lt&&o.ox&&o.c!==fl){o.lt.style.setProperty('--ox',o.ox);o.lt.style.setProperty('--oy',o.oy);}});};})();
      const TOP='rotate(-.5deg)',S2='translate(7px,4px) rotate(1.5deg)',S3='translate(-12px,9px) rotate(-2.2deg)',OUT='translate(-58%,-3%) rotate(-10deg)',E='cubic-bezier(.45,.05,.3,1)',T=500;// v286: quicker (it was 720)
      const end=()=>{pin();fl.remove();flying=false;};
      if(d>0){fl.firstChild.style.backgroundImage=url(L[idx]);idx=to;paint();
        try{top.animate([{transform:S2},{transform:S2,offset:.25},{transform:TOP}],{duration:T*.8,easing:'cubic-bezier(.3,.7,.3,1)'});}catch(_){}
        fl.animate([{transform:TOP,zIndex:3},{transform:OUT,zIndex:3,offset:.48},{transform:OUT,zIndex:-1,offset:.48},{transform:S3,zIndex:-1,opacity:1,offset:.9},{transform:S3,zIndex:-1,opacity:0}],{duration:T,easing:E,fill:'forwards'}).finished.then(end,end);}
      else{fl.firstChild.style.backgroundImage=url(L[to]);
        // v286: the lowest print is the one that comes out (it goes from its place as the card leaves); the rest go down one place each
        // while it is on its way — the print under the top one no longer jumps from one side to the other when the card lies down
        const s2=left.querySelector('.ws-s2'),s3=left.querySelector('.ws-s3'),low=n>=3?s3:s2;
        try{low.animate([{opacity:1},{opacity:0,offset:.12},{opacity:0}],{duration:T,easing:'linear'});
          top.animate([{transform:TOP},{transform:TOP,offset:.45},{transform:S2}],{duration:T,easing:E});
          if(n>=3)s2.animate([{transform:S2},{transform:S2,offset:.45},{transform:S3}],{duration:T,easing:E});}catch(_){}
        fl.animate([{transform:S3,zIndex:-1,opacity:0},{transform:S3,zIndex:-1,opacity:1,offset:.1},{transform:OUT,zIndex:-1,offset:.52},{transform:OUT,zIndex:3,offset:.52},{transform:TOP,zIndex:3}],{duration:T,easing:E,fill:'forwards'}).finished.then(()=>{idx=to;paint();end();},()=>{idx=to;paint();end();});}};
    obar.addEventListener('click',e=>{const b=e.target.closest('button[data-mv]');if(!b||b.disabled)return;e.stopPropagation();const L=list(),r=L[idx];if(!r||flying)return;const j=OC()?.movePhoto?.(r.id,+b.dataset.mv);if(j>=0){/* v309: the stack changes softly — the prints under the top one fade, change and come back, the top one lifts a little (it all jumped) */const under=[...left.querySelectorAll('.ws-s2,.ws-s3')];try{top.animate([{transform:'rotate(-.5deg)'},{transform:'translateY(-6px) rotate(-1.2deg)',offset:.45},{transform:'rotate(-.5deg)'}],{duration:520,easing:'cubic-bezier(.3,.7,.3,1)'});}catch(_){}under.forEach(u=>{try{u.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-in',fill:'forwards'});}catch(_){}});setTimeout(()=>{idx=j;paint();under.forEach(u=>{try{u.getAnimations().forEach(a=>a.cancel());u.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});}catch(_){}});},230);}});
    pbar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
      if(b.dataset.mv){const L=list(),r=L[idx];if(!r||flying)return;const j=OC()?.movePhoto?.(r.id,+b.dataset.mv);if(j>=0){idx=j;setTimeout(paint,30);}return;}
      if(b.dataset.g)go(+b.dataset.g);
      else if(b.classList.contains('ws-sol')){if(!cardOut)FW2()?.__ocSolitaire?.();}
      else if(b.classList.contains('ws-fam'))turnTo('photo',k=>{mode='family';setKind(k);paint();});
      else if(b.classList.contains('ws-back')&&list().length)turnTo('photo',k=>{mode='sheet';setKind(k);paint();});});
    mine.addEventListener('click',e=>{e.stopPropagation();if(!list().length)return;turnTo('photo',k=>{mode='sheet';setKind(k);paint();});});
    {let acc=0,idleT=0,last=0;left.addEventListener('wheel',e=>{if(!left.classList.contains('ph-sheet'))return;e.preventDefault();e.stopPropagation();
      acc+=e.deltaMode===1?e.deltaY*33:e.deltaY;clearTimeout(idleT);idleT=setTimeout(()=>{acc=0;},220);const now=performance.now();if(Math.abs(acc)<36||flying||now-last<460)return;last=now;const d=acc>0?1:-1;acc=0;go(d);},{passive:false});}
    // a press on the top print: its card comes up from the stack and turns over
    top.addEventListener('pointerdown',e=>{if(!left.classList.contains('ph-sheet')||e.button!==0||e.target.closest('button'))return;e.preventDefault();e.stopPropagation();const x0=e.clientX,y0=e.clientY;
      const up=ev=>{removeEventListener('pointerup',up,true);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)>8||flying||cardOut)return;
        openTop();};
      addEventListener('pointerup',up,true);},true);
    function openTop(want){const W=FW2();if(!W?.__ocSheetCard||cardOut||flying)return;paperFx(.3);const shown=idx;
        cardOut=W.__ocSheetCard(shown,how=>{if(how==='taken'){const L=list();if(L.length>1)pks[0].style.backgroundImage=url(L[(shown+1)%L.length]);else pks[0].style.visibility='hidden';return;}pks[0].style.visibility='';cardOut=false;paint();},want);}
    // the sheet's photographs are looked at as the sheet changes: a sheet with photographs opens the stack on them, a sheet
    // without them gives the stack back to the kind it showed before
    const wantPile=()=>{const want=window.__ocPileWant;if(!want)return false;const at=list().findIndex(r=>String(r?.id||'')===String(want));if(at<0)return false;
      window.__ocPileWant=null;idx=at;/* v292: the note said «заменить»: the photograph's card comes up at once, «заменить фото» lit on it */const rep=window.__ocPileRep;window.__ocPileRep=false;
      /* v401: behind the curtains nothing is played: the card flies out once they have parted on «Пишу» (it stood there already when they opened) */
      const fire=()=>{if(document.documentElement.classList.contains('vt-cu')){addEventListener('vt-drape-open',()=>setTimeout(fire,rep?650:450),{once:true});return;}
        if(rep&&left.classList.contains('ph-sheet')){openTop('rep');return;}top.classList.remove('ws-want');void top.offsetWidth;top.classList.add('ws-want');setTimeout(()=>top.classList.remove('ws-want'),2600);};
      setTimeout(fire,rep?1100:700);return true;};
    setInterval(()=>{const o=OC();if(!o?.sheetKey)return;const key=o.sheetKey(),n=list().length;
      try{FW2().document.documentElement.classList.toggle('oc-pile-out',shell.classList.contains('oc-ws'));}catch(_){}
      if(key!==lastKey){const first=!lastKey;lastKey=key;lastN=n;idx=0;
        // v289: a note to the book asked for this photograph («заменить»): the stack opens on it, lit for a moment
        wantPile();
        if(n&&kind!=='photo'&&!turning){prevKind=kind;auto=true;mode='sheet';if(first)setKind('photo');else turnTo('photo');}
        else if(n&&kind==='photo')mode='sheet';
        else if(!n&&kind==='photo'&&auto){auto=false;if(prevKind==='fn'){mode='sheet';turnTo('fn');}else mode='family';}
        else if(!n){mode='sheet';}
        paint();return;}
      // v288: a photograph laid on the sheet comes into the stack at once, the stack turning to it (it came only once the sheet was left
      // and taken again)
      if(n!==lastN){const was=lastN,prevBg=pks[0].style.backgroundImage;if(n>lastN&&lastN>=0)idx=n-1;lastN=n;
        if(n>0&&was===0&&kind!=='photo'&&!turning){prevKind=kind;auto=true;mode='sheet';turnTo('photo');}else if(n>0&&kind==='photo'&&mode!=='sheet'&&was===0)mode='sheet';
        paint();
        // v292: a photograph just added lies down on the stack — no flight: the print settles into the top card in 0.42 s, the
        // window's light on the card staying where it is (it is the card's own layer, above the print)
        {const L=list(),nw=L[n-1],bi=window.__ocBackIn,add=n>was&&was>=0&&nw&&!(bi&&L.some(r=>r&&r.id===bi));window.__ocBackIn=null;L.forEach(r=>{if(r&&r._fall)r._fall=false;});
          if(add&&!cardOut&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const pk=pks[0];
            setTimeout(()=>{if(!left.classList.contains('ph-sheet'))return;pk.getAnimations().forEach(x=>x.cancel());
              pk.animate([{opacity:0,transform:'translate(-6px,-16px) rotate(-2deg) scale(1.05)',filter:'drop-shadow(0 14px 12px rgba(40,25,10,.28))'},{opacity:1,offset:.45},{opacity:1,transform:'none',filter:'drop-shadow(0 0 0 rgba(40,25,10,0))'}],{duration:420,easing:'cubic-bezier(.2,.7,.3,1)'});
              setTimeout(()=>paperFx(.25),330);},turning?560:0);}}}
      // the sheet asked for was already open: the stack still turns to the photograph
      else if(wantPile())paint();},400);
    // a kind chosen by hand is the author's: the stack does not take it back when the sheet changes
    left.querySelector('.ws-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;auto=false;if(b.dataset.t==='photo'&&kind!=='photo')mode=list().length?'sheet':'family';setTimeout(paint,0);},true);
    window.__ocPaintPile=paint;}
  // v285 — a gold ribbon under the stack for each chapter written through (from under its own sheet — the lowest, the middle, the
  // top one in turn); a ribbon is pressed to open its chapter. v287: laid by itself when the next chapter is begun
  {const LAYERS=['.ws-s3','.ws-s2','.ws-top'],AT=[.16,.3,.44,.23,.37,.51,.2,.34,.48];
    const key=()=>'ocherki_ch_done:'+String(window.OCHERKI_BOOK_META?.title||'book');
    const load=()=>{try{return JSON.parse(localStorage.getItem(key())||'{}')||{};}catch(_){return {};}};
    const save=o=>{try{localStorage.setItem(key(),JSON.stringify(o));}catch(_){}};
    let shown=-1;
    const paintRib=()=>{const o=OC();if(!o?.chapterStats)return;let st=[];try{st=o.chapterStats();}catch(_){return;}const mk=load().done||{};
      const done=st.filter(c=>mk[c.id]).slice(0,9),sig=done.map(c=>c.id+':'+c.no).join(',');if(left._ribSig===sig)return;left._ribSig=sig;
      const had=new Set([...left.querySelectorAll('.ws-rib')].map(x=>x.dataset.id));
      left.querySelectorAll('.ws-rib').forEach(x=>{if(!done.some(c=>c.id===x.dataset.id))x.remove();});
      done.forEach((c,k)=>{let r=left.querySelector(`.ws-rib[data-id="${CSS.escape(c.id)}"]`);
        if(!r){r=document.createElement('i');r.className='ws-rib';r.dataset.id=c.id;r.innerHTML='<b></b>';
          const sheet=left.querySelector(LAYERS[k%3]);sheet.before(r);r.classList.add(LAYERS[k%3].slice(1)+'-r');
          if(shown>=0&&!had.has(c.id)){r.classList.add('ws-rib-new');setTimeout(()=>r.classList.remove('ws-rib-new'),1600);paperFx(.2);}}
        r.style.setProperty('--x',(AT[k]*100).toFixed(0)+'%');r.style.setProperty('--len',(30+((k*7)%3)*7)+'px');
        r.querySelector('b').title=`Глава ${c.no}${c.title?' «'+c.title+'»':''} — дописана · открыть`;});
      shown=done.length;};
    left.addEventListener('click',e=>{const b=e.target.closest('.ws-rib b');if(!b)return;e.stopPropagation();const id=b.parentElement.dataset.id;
      try{FW2()?.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',action:'select',sectionId:id},'*');}catch(_){}},true);
    // v287: the ribbon is laid by itself — when the author begins a new chapter, the chapter before it is marked written through
    // (the line on the sheet's foot that asked, and that counted the words to cut or to add, is gone: it put too much on the author)
    const auto=()=>{const o=OC();if(!o?.chapterStats)return;let st=[];try{st=o.chapterStats();}catch(_){return;}const s=load(),ids=st.map(c=>c.id);
      if(!Array.isArray(s.known)){s.known=ids;save(s);return;}
      // one chapter added by the author (a book loaded or laid anew brings many at once — that marks nothing)
      const fresh=st.map((c,k)=>[c,k]).filter(([c])=>!s.known.includes(c.id));let ch=false;
      if(fresh.length===1&&ids.length===s.known.length+1){const prev=st[fresh[0][1]-1];if(prev&&prev.words>0&&!(s.done||{})[prev.id]){(s.done=s.done||{})[prev.id]=1;ch=true;}}
      if(ch||s.known.join()!==ids.join()){s.known=ids;save(s);if(ch){left._ribSig='';paintRib();}}};
    try{FW2()?.document?.querySelector('.oc-done')?.remove();}catch(_){}
    setInterval(()=>{try{auto();}catch(_){}paintRib();},2000);setTimeout(paintRib,1500);}
  // v271 — the footnote tag: pulled onto a word in the text (or pressed, and then the word clicked). The word under it lights up;
  // let go over a word, the tag flies to it and becomes its number, and the paper slip for the explanation opens on the sheet.
  {const slot=left.querySelector('.ws-fn-slot'),tag=left.querySelector('.ws-fn-tag'),num=tag.querySelector('span');
    const frameBox=()=>document.getElementById('v35SheetFrame')?.getBoundingClientRect();
    const refresh=()=>{try{const n=OC()?.fnNext?.();if(n)num.textContent=String(n);}catch(_){}};
    const can=()=>{try{return !!OC()?.fnCan?.();}catch(_){return false;}};
    // a new tag comes into the empty slot from below
    const refill=()=>{refresh();tag.classList.remove('gone','lifted');tag.classList.add('refill');setTimeout(()=>tag.classList.remove('refill'),520);};
    const say=t=>{slot.dataset.say=t;slot.classList.add('say');clearTimeout(slot._t);slot._t=setTimeout(()=>slot.classList.remove('say'),2400);};
    setInterval(()=>{if(kind==='fn'&&!tag.classList.contains('lifted'))refresh();},1500);
    tag.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();
      if(!can()){say('пояснения ставятся в тексте главы');return;}
      const r=tag.getBoundingClientRect(),fly=tag.cloneNode(true);fly.classList.add('ws-fn-fly');Object.assign(fly.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
      const x0=e.clientX,y0=e.clientY;let moved=false,on=true,tx=0,ty=0,cx=0,cy=0,hit=null;
      const frame=()=>{if(!on)return;requestAnimationFrame(frame);cx+=(tx-cx)*.42;cy+=(ty-cy)*.42;fly.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) rotate(${(hit?-12:Math.max(-10,Math.min(10,(tx-cx)/10))).toFixed(2)}deg) scale(${hit?.86:1.06})`;};
      const mv=ev=>{if(!moved&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>5){moved=true;document.body.appendChild(fly);tag.classList.add('gone');paperFx(.25);requestAnimationFrame(frame);}
        if(!moved)return;const fb=frameBox();hit=fb?OC()?.fnHover?.(ev.clientX-fb.left,ev.clientY-fb.top):null;
        // over a word the tag settles above its end, as if hung on it
        if(hit){tx=fb.left+hit.left+hit.width+2-r.left;ty=fb.top+hit.top-r.height+6-r.top;}else{tx=ev.clientX-x0;ty=ev.clientY-y0;}
        fly.classList.toggle('over',!!hit);};
      const up=ev=>{tag.removeEventListener('pointermove',mv);tag.removeEventListener('pointerup',up);tag.removeEventListener('pointercancel',up);
        if(!moved){// pressed: the tag lifts and waits for a word to be clicked
          tag.classList.add('lifted');say('нажмите на слово в тексте · Esc — отмена');
          OC()?.fnPick?.(true,ok=>{tag.classList.remove('lifted');if(ok){tag.classList.add('gone');setTimeout(refill,420);}});return;}
        on=false;const fb=frameBox();const ok=ev.type==='pointerup'&&fb&&OC()?.fnDrop?.(ev.clientX-fb.left,ev.clientY-fb.top);
        if(ok){fly.classList.add('laid');paperFx(.2);setTimeout(()=>{fly.remove();refill();},460);}
        else{fly.classList.add('back');fly.style.transform='none';setTimeout(()=>{fly.remove();tag.classList.remove('gone');},420);try{OC()?.fnHover?.(-1,-1);}catch(_){}}};
      try{tag.setPointerCapture(e.pointerId);}catch(_){}tag.addEventListener('pointermove',mv);tag.addEventListener('pointerup',up);tag.addEventListener('pointercancel',up);});
    // leaving the tab ends a waiting pick
    left.querySelector('.ws-tabs').addEventListener('click',()=>{if(tag.classList.contains('lifted')){OC()?.fnPick?.(false);tag.classList.remove('lifted');}});
    refresh();}
  left.querySelector('.ws-nav').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;e.stopPropagation();document.getElementById(b.dataset.q==='1'?'writingPromptNext':'writingPromptAgree')?.click();});
  // the chapter's question is written on the top clean sheet (the same question as beside the sheet, the same keys)
  // the chapter may have no questions (the family tree): the question beside the sheet is then hidden — the clean sheet is clean
  let goneT=0;const pe=document.getElementById('writingPrompt');
  const shown=()=>!pe||pe.classList.contains('is-visible')||pe.classList.contains('is-leaving');
  const mirror=()=>{if(!shown()){clearTimeout(goneT);goneT=setTimeout(()=>{if(!shown()){qEl.textContent='';cnt.textContent='';left.classList.add('no-q');left.querySelector('.ws-nav').classList.add('one');}},1700);return;}
    clearTimeout(goneT);const t=(document.getElementById('writingPromptText')?.textContent||'').trim();const c=(document.getElementById('writingPromptCount')?.textContent||'').trim();
    if(qEl.textContent!==t){qEl.classList.remove('in');void qEl.offsetWidth;qEl.textContent=t;qEl.style.setProperty('--qk',t.length<50?'.095':t.length<80?'.082':t.length<110?'.07':'.06');qEl.classList.add('in');}if(cnt.textContent!==c)cnt.textContent=c;
    left.classList.toggle('no-q',!t);left.querySelector('.ws-nav').classList.toggle('one',!c);};
  {const a=document.getElementById('writingPromptText'),b=document.getElementById('writingPromptCount');const mo=new MutationObserver(mirror);[a,b].forEach(x=>x&&mo.observe(x,{childList:true,characterData:true,subtree:true}));if(pe)mo.observe(pe,{attributes:true,attributeFilter:['class']});mirror();}

  // ——— taking a clean sheet to the desk
  const act=a=>{try{FW()?.postMessage({type:'OCHERKI_SHEET_ACTION',act:a},'*');}catch(_){}};
  let drag=null;
  top.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,input,textarea,label,.ws-grid')||kind==='photo'||kind==='fn'||turning)return;e.preventDefault();
    const r=top.getBoundingClientRect();const fl=top.cloneNode(true);fl.classList.add('ws-flyer');// the window's light stays on the stack: a sheet in the hand is lit as it is lifted, not as it lay
    fl.querySelectorAll(shell.classList.contains('is-night')?'.ws-tabs,.ws-nav':'.ws-tabs,.ws-nav,.ws-lt').forEach(x=>x.remove());{const nb=left.style.getPropertyValue('--ws-nbg');if(nb)fl.style.setProperty('--ws-nbg',nb);}fl.dataset.kind=kind;{const src=top.querySelectorAll('input,textarea'),dst=fl.querySelectorAll('input,textarea');src.forEach((x,i)=>{if(dst[i])dst[i].value=x.value;});}fl.querySelector('.ws-q')?.classList.remove('in');fl.style.setProperty('--ws-w',top.offsetWidth+'px');
    Object.assign(fl.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(fl);top.classList.add('ws-away');
    // v207: everything the move needs is measured once, here: where the open sheet lies and where it can be dropped
    const sr=sheetRect(),wr=wrapEl()?.getBoundingClientRect();
    // v212: the plate — a clean sheet in the open sheet's very size. Over the open sheet the small sheet in the hand gives way
    // to it: it is never stretched, it only moves (left/top), and the window's shade on it stays where it is on the screen
    const pl=document.createElement('div');pl.className='ws-plate';Object.assign(pl.style,{width:sr.width+'px',height:sr.height+'px',left:(r.left+r.width/2-sr.width/2)+'px',top:(r.top+r.height/2-sr.height/2)+'px'});document.body.appendChild(pl);
    drag={night:shell.classList.contains('is-night'),fl,pl,r,sr,wr,x0:e.clientX,y0:e.clientY,moved:false,lx:e.clientX,ly:e.clientY,tx:0,ty:0,cx:0,cy:0,vx:0,vy:0,svx:0,svy:0,k:0,carry:false};try{top.setPointerCapture(e.pointerId);}catch(_){}
    // v198 — a live sheet: it lifts off the stack, tilts towards the hand, its shadow grows and softens
    fl.style.transformOrigin='50% 50%';fl.classList.add('ws-lift');paperFx(.5);
    requestAnimationFrame(()=>{fl.style.transform='perspective(1100px) rotateX(9deg) rotateY(-10deg) rotateZ(-1.5deg) scale(1.04)';});
    // v207: it follows the hand frame by frame (not from one mouse event to the next): a short easing, so it glides
    const d0=drag;const frame=()=>{if(drag!==d0)return;requestAnimationFrame(frame);if(!d0.carry)return;
      d0.cx+=(d0.tx-d0.cx)*.42;d0.cy+=(d0.ty-d0.cy)*.42;d0.svx+=(d0.vx-d0.svx)*.18;d0.svy+=(d0.vy-d0.svy)*.18;d0.vx*=.85;d0.vy*=.85;
      d0.k+=((d0.over?1:0)-d0.k)*.18;const k=d0.k;
      const ry=Math.max(-16,Math.min(16,-6-d0.svx*.9)),rx=Math.max(-6,Math.min(16,8+d0.svy*.6)),rz=Math.max(-5,Math.min(5,d0.cx/90));
      d0.fl.style.transform=`translate(${d0.cx.toFixed(1)}px,${d0.cy.toFixed(1)}px) perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(1.06)`;d0.fl.style.opacity=(1-k).toFixed(3);
      const ccx=d0.r.left+d0.r.width/2+d0.cx,ccy=d0.r.top+d0.r.height/2+d0.cy;d0.pl.style.left=(ccx-d0.sr.width/2).toFixed(1)+'px';d0.pl.style.top=(ccy-d0.sr.height/2).toFixed(1)+'px';d0.pl.style.opacity=k.toFixed(3);
      // v215: at night the sheet is brought under the beam little by little: it brightens as it comes over the open sheet
      if(d0.night)d0.pl.style.filter=`brightness(${(.6+.4*k*k).toFixed(3)})`;};
    requestAnimationFrame(frame);});
  top.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;if(Math.hypot(dx,dy)>5)drag.moved=true;
    drag.vx=drag.vx*.6+(e.clientX-drag.lx)*.4;drag.vy=drag.vy*.6+(e.clientY-drag.ly)*.4;drag.lx=e.clientX;drag.ly=e.clientY;drag.tx=dx;drag.ty=dy;
    if(!drag.carry&&drag.moved){drag.carry=true;drag.fl.classList.remove('ws-lift');drag.fl.classList.add('ws-carry');}
    const w=drag.wr;const over=!!w&&e.clientX>w.left&&e.clientX<w.right&&e.clientY>w.top&&e.clientY<w.bottom;if(over!==drag.over){drag.over=over;shell.classList.toggle('ws-over',over);}});
  const finish=e=>{if(!drag)return;const d=drag;drag=null;shell.classList.remove('ws-over');const fl=d.fl,pl=d.pl;
    const lay=d.over||!d.moved;// a plain click lays it too: one press is enough for a hand that does not like to drag
    if(lay){const w=sheetRect();paperFx(.28);
      // it is laid down: the plate (the open sheet's very size) comes to rest exactly on the open sheet; the small sheet is gone
      fl.style.transition='opacity .2s ease';fl.style.opacity='0';setTimeout(()=>fl.remove(),240);
      pl.classList.add('landing');pl.style.opacity='1';pl.style.filter='';requestAnimationFrame(()=>{pl.style.left=w.left+'px';pl.style.top=w.top+'px';});
      top.classList.remove('ws-away');top.classList.add('ws-next');setTimeout(()=>top.classList.remove('ws-next'),700);// the next clean sheet lies there at once
      // v207: the new sheet is not laid a second time (it is the one in the hand): it is there, still, when the hand lets go
      try{FW().__ocNoLay=Date.now();}catch(_){}
      setTimeout(()=>layKind(kind),200);setTimeout(()=>{pl.classList.add('gone');setTimeout(()=>pl.remove(),340);},640);}
    else{pl.remove();fl.classList.add('ws-back');fl.style.opacity='1';fl.style.transform='none';setTimeout(()=>{fl.remove();top.classList.remove('ws-away');},420);}};
  top.addEventListener('pointerup',finish);top.addEventListener('pointercancel',finish);

  // ——— the day's icon among the page's keys (in place of the long «дневной свет» button)
  const IS='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
  const setupKeys=()=>{const W=window.__ocWp;if(!W||W.keys2.querySelector('.dl'))return;const it=document.createElement('div');it.className='wp-item dl';
    it.innerHTML=`<button type="button" class="key" aria-label="Дневной свет" aria-pressed="false"><span class="cap">${IS}</span></button><span class="lab">свет дня</span>`;
    W.keys2.appendChild(it);it.querySelector('button').addEventListener('click',e=>{e.stopPropagation();const on=W.pane.classList.toggle('show-day');e.currentTarget.setAttribute('aria-pressed',String(on));it.classList.toggle('on',on);});};

  // ——— keeping everything in its place
  let lastK='',autoTried=0;
  const clock=()=>document.querySelector('.bottom-left .master-clock');
  const tick=()=>{(window.__ocLoop||requestAnimationFrame)(tick);if(drag)return;/* v398: under Рукопись the desk's things keep still (measured every frame, they shook its dragging) */if(window.OC_CAM?.mode?.()==='manuscript'&&!window.OC_CAM.flying?.())return;
    // while the desk comes in, its things keep the places they were given (the sheet slides in: they followed it)
    if((window.__ocBootBusy||0)>performance.now()&&lastK)return;
    const ok=isWrite()&&!!leftBox();shell.classList.toggle('oc-ws',ok);
    const W=window.__ocWp;const peek=ok&&W?.isOn?.()&&shell.classList.contains('wp-on');shell.classList.toggle('oc-ws-peek',!!peek);
    if(!ok){if(lastK){lastK='';const c=clock();if(c){c.style.removeProperty('transform');}}return;}
    setupKeys();
    const b=leftBox();// v203: where the page and its keys come to rest (their set places, not their sliding boxes): the clock stands still
    const ps=W?.pane?.style,ks=W?.keys2;const pg=ps&&ps.width?{left:parseFloat(ps.left),top:parseFloat(ps.top),width:parseFloat(ps.width),height:parseFloat(ps.height)}:null;
    const k2=ks&&ks.style.top?{bottom:parseFloat(ks.style.top)+ks.offsetHeight,height:ks.offsetHeight}:null;
    const k=[b.left,b.top,b.w,b.h,peek?1:0,pg?Math.round(pg.left)+','+Math.round(pg.top)+','+Math.round(pg.width)+','+Math.round(pg.height):'',k2?Math.round(k2.bottom):''].join('|');
    if(k===lastK)return;lastK=k;
    Object.assign(left.style,{left:b.left+'px',top:b.top+'px',width:b.w+'px',height:b.h+'px'});left.style.setProperty('--ws-w',b.w+'px');// v227: the window's picture is laid from the stack's place on the desk, not from where it is seen this moment (coming back from
    // «Рукопись» it was measured while the stack was still off the screen, and the picture stayed off its place)
    // (from the layout, not from the screen: while the desk comes in its parts are moving)
    left.querySelectorAll('.ws-lt').forEach(l=>{let x=0,y=0,e=l;while(e&&e!==left){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent;}l.style.setProperty('--ox',(-(b.left+x)).toFixed(1)+'px');l.style.setProperty('--oy',(-(b.top+y)).toFixed(1)+'px');});document.documentElement.style.setProperty('--ws-bx',Math.round(b.left+b.w/2)+'px');document.documentElement.style.setProperty('--ws-by',Math.round(b.top+b.h+Math.max(26,b.h*.06))+'px');
    // the book's name above the page, the clock below its keys — the signature stays where it always is
    const c=clock();
    // v205: the book's name is a brass plate like the stack's tabs, level with them, over the page that is laid in the book;
    // it is as wide as the tabs, or as the page when the page is narrower (a tall format) — set from the page's resting place
    {let pl=document.querySelector('.ws-ttl');if(!pl){pl=document.createElement('div');pl.className='ws-ttl';pl.innerHTML='<i class="nf"></i><b>Очерки жизни</b><span>история семьи</span>';shell.after(pl);}
      // the tabs' resting place (their box on the screen moves while they drop in at the start: the name's plate landed on «Так ляжет»)
      const te=left.querySelector('.ws-tabs'),tb=te?{top:b.top+te.offsetTop,width:te.offsetWidth,height:te.offsetHeight}:null;
      {const n=(document.getElementById('projectTitle')?.textContent||'').trim()||'Очерки жизни',bb=pl.querySelector('b');if(bb.textContent!==n)bb.textContent=n;}
      pl.style.setProperty('--ws-w',b.w+'px');if(peek&&pg&&tb&&tb.width){const w=Math.round(Math.min(tb.width,pg.width)),h1=Math.round(Math.max(34,Math.min(46,b.w*.14)));/* v317: one row high, as it was (the stack's plate has two rows now), level with its lower edge */Object.assign(pl.style,{left:Math.round(pg.left+pg.width/2-w/2)+'px',top:Math.round(tb.top+tb.height-h1)+'px',width:w+'px',height:h1+'px'});pl.classList.add('on');}
      else pl.classList.remove('on');}
    // the clock stands under the stack: it does not wait for the book's page
    if(c){const pv=c.querySelector('.clock-pivot');
      // measured, not reckoned: the clock is set to its new size with no move, the pivot is found, then moved by the difference
      c.style.setProperty('transition','none','important');
      // v223: the clock is measured at its own size (scale 1: the hand's length above the pivot, the pendulum's reach below it),
      // then made in proportion to the stack (a little over half its height: on a tall screen it grew huge), hung in the middle of the
      // room under the stack, centred under it
      const k0=parseFloat(getComputedStyle(c).scale)||1;
      c.style.transform='scale(1)';const p0=pv.getBoundingClientRect(),bob=c.querySelector('.logo-bob')?.getBoundingClientRect();
      const reach=Math.max(60,(bob?bob.bottom:p0.bottom+140)-p0.top),hr=c.querySelector('.minute-hand')?.getBoundingClientRect(),hand=Math.max(40,hr?Math.hypot(hr.width,hr.height):90);
      const room=innerHeight-(b.top+b.h),T=Math.min(room*.88,b.h*.54),gap=(room-T)/2,sb=b.top+b.h+gap,sc=Math.max(.35,T/(hand+reach));
      c.style.transform=`scale(${sc.toFixed(3)})`;const p1=pv.getBoundingClientRect();
      const tx=b.left+b.w/2,ty=sb+hand*sc;
      c.style.transform=`translate(${((tx-(p1.left+p1.width/2))/k0).toFixed(1)}px,${((ty-(p1.top+p1.height/2))/k0).toFixed(1)}px) scale(${sc.toFixed(3)})`;
      void c.offsetWidth;c.style.removeProperty('transition');}
    else if(c)c.style.removeProperty('transform');};
  requestAnimationFrame(tick);
  // the iframe learns where the screen's window lies over it (its sun and shade are laid from the screen's corner) — every
  // frame, only written when it changed (twice a second, the light on the sheet caught up with a jump after the sheet moved)
  requestAnimationFrame(function sun(){(window.__ocLoop||requestAnimationFrame)(sun);/* v398: the editor's sun sleeps under Рукопись */if(window.OC_CAM?.mode?.()==='manuscript'&&!window.OC_CAM.flying?.())return;const f=F(),d=FD();if(!f||!d?.body)return;const r=f.getBoundingClientRect();const st=d.body.style;const v=[-r.left,-r.top,innerWidth,innerHeight].map(Math.round).join();if(st._ws===v)return;st._ws=v;
    st.setProperty('--sun-x',Math.round(-r.left)+'px');st.setProperty('--sun-y',Math.round(-r.top)+'px');st.setProperty('--sun-w',innerWidth+'px');st.setProperty('--sun-h',innerHeight+'px');st.setProperty('--ws-shade',SHADE_PAPER);st.setProperty('--ws-shade-e',SHADE_E);});
  // the book's page opens by itself once the book is ready in the background (unless the hand closed it)
  setInterval(()=>{const W=window.__ocWp;if(!W||W.isOn()||!shell.classList.contains('oc-ws'))return;let off=false;try{off=localStorage.getItem('ocherkiPeekOff')==='1';}catch(_){}
    if(!W.usable())return;void off;if(Date.now()-autoTried<4000)return;autoTried=Date.now();W.open();},1000);
})();


// ——— book-desk
// v199 — «Книга» lies on the same desk: the same bar in the same place, the same lamp (or window), the sheets of «Писать» pushed
// aside to the left edge (a press on them brings «Писать» back); the book lit only where the beam falls; «свет дня» shows its
// true colours at any hour.
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const IS='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
  const isBook=()=>shell.classList.contains('is-book-preview')&&document.body.classList.contains('oct-book');
  const dress=()=>{const bq=document.querySelector('.bq-book');if(bq&&!bq.querySelector('.bq-lamp')){const l=document.createElement('i');l.className='bq-lamp';bq.appendChild(l);}
    const car=document.querySelector('.bq-car');if(car&&!car.querySelector('.bq-day')){const b=document.createElement('button');b.type='button';b.className='bq-day';b.setAttribute('aria-label','Дневной свет');b.setAttribute('aria-pressed','false');b.dataset.tip='Дневной свет — книга в настоящих цветах';b.innerHTML=IS;
      b.addEventListener('click',e=>{e.stopPropagation();const on=document.body.classList.toggle('bq-true');b.setAttribute('aria-pressed',String(on));b.classList.toggle('on',on);});car.appendChild(b);}
    const left=document.querySelector('.ws-left');if(left){const a=isBook();left.classList.toggle('ws-aside',a);
      if(!left._aside){left._aside=true;left.addEventListener('click',e=>{if(!left.classList.contains('ws-aside'))return;e.stopPropagation();e.preventDefault();(window.__ocLeaveBook||(f=>f()))(()=>window.OCHERKI_SET_MODE?.('write'));},true);}}};
  setInterval(dress,400);new MutationObserver(dress).observe(shell,{attributes:true,attributeFilter:['class']});
})();


// ——— book-leave
// v203 — from «Книга» back to «Писать» the same way round: first the book slides off to the right and the strip of spreads
// fades, then the sheets come back in from the left (nothing overlaps, nothing just vanishes)
(()=>{const shell=document.querySelector('.shell');if(!shell)return;const H=document.documentElement;let busy=false;
  const inBook=()=>shell.classList.contains('is-book-preview')&&document.body.classList.contains('oct-book');
  window.__ocLeaveBook=go=>{if(busy)return;if(!inBook())return go();busy=true;H.classList.add('bk-out');
    setTimeout(()=>{go();setTimeout(()=>{H.classList.remove('bk-out');busy=false;},1700);},850);};
  document.addEventListener('click',e=>{const k=e.target.closest?.('.oct .k');if(!k||k.__go||!inBook()||k.dataset.k==='book')return;
    e.stopImmediatePropagation();e.preventDefault();window.__ocLeaveBook(()=>{k.__go=true;k.click();k.__go=false;});},true);
})();

// v206 — for now only the editor, «Рукопись» and (v234) «Книга» work: «Архив семьи», «Мои книги», the Keeper's tour and the return to
// the start are «скоро». Their keys stay in their places (the design is kept); a press only says so. The book is still made
// in the background for «Так ляжет».
(()=>{const SOON=['tour'];const sel=SOON.map(k=>`.oct .k[data-k="${k}"],.oct .k[data-a="${k}"]`).join(',');
  let tip=null,tT=0;const say=k=>{const r=k.getBoundingClientRect();if(!tip){tip=document.createElement('div');tip.className='oc-soon-tip';document.body.appendChild(tip);}
    tip.textContent='скоро';tip.style.left=Math.round(r.left+r.width/2)+'px';tip.style.top=Math.round(r.bottom+30)+'px';tip.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>tip.classList.remove('on'),1300);};
  // v264: the logo only sways and lights under the hand — a press does nothing (it said «скоро»)
  const stop=e=>{if(e.target.closest?.('.oct .k[data-k="logo"]')){e.preventDefault();e.stopImmediatePropagation();return;}const k=e.target.closest?.(sel);if(!k)return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='click')say(k);};
  ['pointerdown','mousedown','click'].forEach(t=>document.addEventListener(t,stop,true));
  const mark=()=>document.querySelectorAll(sel).forEach(k=>k.classList.add('oc-soon'));mark();setInterval(mark,1500);
  const wrapMode=()=>{const f=window.OCHERKI_SET_MODE;if(!f||f._soon)return;const B=()=>window.OCHERKI_DESKBOOK;const g=t=>{if(t==='book')return B()?.open();if(t!=='write'&&t!=='manuscript')return undefined;if(B()?.isOpen())return B().close(t,()=>{if(t==='manuscript')f(t);});return f(t);};g._soon=true;window.OCHERKI_SET_MODE=g;};wrapMode();setInterval(wrapMode,1000);})();

// v207 — at night the desk comes in dark: until the lamp is lit everything on it (the sheets, the stack, the page) lies in the
// dusk, and as the lamp lights up the dusk lifts with it, slowly
(()=>{const sh=document.querySelector('.shell');if(!sh)return;const d=document.createElement('div');d.className='oc-dusk';document.body.appendChild(d);
  const up=()=>d.classList.toggle('on',sh.classList.contains('is-night')&&!sh.classList.contains('oc-lit'));new MutationObserver(up).observe(sh,{attributes:true,attributeFilter:['class']});up();})();

// v212 — the desk comes into view when it lies in its place: the stack, the page and the clock laid out (or after 6 s at most)
(()=>{const H=document.documentElement,sh=document.querySelector('.shell');let t0=performance.now();
  {/* v394: in the vitrine the old toile is never seen — it is not fetched and the desk does not wait for it (up to 2.5 s) */let img=H.classList.contains('vt');if(!img){const im=new Image();im.onload=im.onerror=()=>{img=true;};im.src='assets/toile/desk-toile.png';}const t1=performance.now();
    const veil=()=>{if(H.classList.contains('oc-desk'))return;if(img||performance.now()-t1>2500){H.classList.add('oc-desk');return;}requestAnimationFrame(veil);};veil();}
  // the bar stands in its place once it has not moved for four looks in a row (the night's lamp is lit from it, under the verse)
  {let last='',same=0;const look=()=>{if(H.classList.contains('oc-barready'))return;const b=document.querySelector('.wc.wc-w:not(.bq-car)'),r=b?.getBoundingClientRect();
      const k=r&&r.width>100?`${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}`:'';if(k&&k===last&&sh?.classList.contains('oc-ready'))same++;else same=0;last=k;
      if(same>=4){H.classList.add('oc-barready');return;}setTimeout(look,100);};look();}
  const ready=()=>sh&&sh.classList.contains('oc-ready')&&document.querySelector('.ws-left')?.style.left&&document.querySelector('.bottom-left .master-clock')?.style.transform;
  // v256: as in a film — the lines come one by one, the verse stays a few seconds, melts away, and only then the veil lifts and
  // the things come in (the time counts from the page's very start: the verse is drawn from the first frame)
  // v256: the things on the desk come in one after another, from the top down, once the verse has gone (the desk under them has
  // been there all along, in its own light)
  const BG=/^(start-light|screen-vignette|night-|desk-)/;
  const things=()=>[...document.querySelectorAll('.shell>*,body>*')].filter(e=>e.id!=='ocVerse'&&!/^vt[A-Z]/.test(e.id)&&e.id!=='shell'&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)&&!BG.test(String(e.className||''))&&/* v384: the curtains slide in by themselves (faded in here, their slide was not seen) */!/\bvt-(drape|ledbox|cublock)\b/.test(String(e.className||''))&&e.getClientRects().length);
  // the desk comes in as one piece of music, conducted: the keys drop from above one after another and swing on their cords; then
  // the plates drop on theirs; then the sheets slide down out from under the plates (the stack from under its plate, «Так ляжет»
  // from under the book's name, the writing sheet from under the bar); last the clock and the small things. Only
  // place and opacity move (no shadows, no filters), and nothing heavy is done meanwhile (__ocBootBusy holds the layouts back).
  const bringIn=()=>{const list=things().map(e=>({e,r:e.getBoundingClientRect()})).filter(o=>o.r.width>4&&o.r.height>4&&o.r.bottom>0&&o.r.top<innerHeight);
    // (their opacity is read with their own transitions held: «Так ляжет» faded in alone by its transition, before its turn)
    const held=list.map(o=>{const v=o.e.style.getPropertyValue('transition'),pr=o.e.style.getPropertyPriority('transition');o.e.style.setProperty('transition','none','important');return [o.e,v,pr];});
    H.classList.add('oc-shown');list.forEach(o=>{o.to=+getComputedStyle(o.e).opacity;});held.forEach(([e,v,pr])=>{if(v)e.style.setProperty('transition',v,pr);else e.style.removeProperty('transition');});
    window.__ocBootBusy=performance.now()+3200;const night=H.classList.contains('oc-night0');
    // the other lights' pictures are decoded once the desk has come, quietly (the first change of the light decoded them on the spot:
    // the screen blinked)
    // and the other lights' layers are drawn once, unseen (at a whisper of opacity for a moment), so the first change of the light does
    // not have to draw them on the spot (the screen blinked)
    setTimeout(()=>{const sel='.shell>.night-base,.shell>.night-artwork,.shell>.night-main,.shell>.night-warm,.shell>.night-shadow,.shell>.night-artwork-ink,.shell>.night-vignette,.shell>.desk-day,.shell>.desk-eve,.shell>.desk-shade,.shell>.desk-cone,.shell>.desk-lit,.shell>.start-light';
      const quiet=[...document.querySelectorAll(sel)].filter(e=>+getComputedStyle(e).opacity<.01);
      quiet.forEach(e=>{e.style.setProperty('transition','none','important');e.style.setProperty('opacity','.004','important');});
      setTimeout(()=>quiet.forEach(e=>{e.style.removeProperty('opacity');requestAnimationFrame(()=>e.style.removeProperty('transition'));}),900);},3600);
    const ease='cubic-bezier(.2,.75,.25,1)',fade=(el,to,delay,dur)=>{try{el.animate([{opacity:0},{opacity:to}],{duration:dur||700,delay,easing:'ease-out',fill:'backwards'});}catch(_){}},
      slide=(el,from,delay,dur)=>{try{el.animate([{translate:from},{translate:'0px 0px'}],{duration:dur||1150,delay,easing:ease,fill:'backwards',composite:'add'});}catch(_){}};
    const T={keys:0,plates:700,sheets:1150,rest:1600};
    // a plate drops on its cords from above and settles with a little bounce, as the keys do
    const drop=(el,delay)=>{try{el.animate([{translate:'0px -130px'},{offset:.5,translate:'2.5px 7px'},{offset:.66,translate:'-2px -3px'},{offset:.8,translate:'1.2px 1px'},{offset:.92,translate:'-.5px 0px'},{translate:'0px 0px'}],{duration:1700,delay,easing:'cubic-bezier(.3,.6,.4,1)',fill:'backwards',composite:'add'});}catch(_){}};
    // a sheet slides down out from under its plate
    const under=(el,delay)=>{fade(el,+getComputedStyle(el).opacity||1,delay,520);slide(el,'0px -80px',delay,1150);};
    list.forEach(o=>{const el=o.e,to=o.to;if(!(to>0))return;const c=String(el.className||'');
      // the keys: each hanger drops on its cord and swings to rest, from the middle outwards
      if(c.split(' ').includes('oct')){fade(el,to,T.keys,500);const sws=[...el.querySelectorAll(':scope .sw')],mid=innerWidth/2;
        sws.map(sw=>({sw,d:Math.abs(sw.getBoundingClientRect().left+sw.getBoundingClientRect().width/2-mid)})).sort((a,b)=>a.d-b.d).forEach(({sw},k)=>{const dl=T.keys+k*70;
          try{sw.animate([{translate:'0px -150px',rotate:'0deg'},{offset:.42,translate:'0px 7px',rotate:'3.2deg'},{offset:.62,translate:'0px -3px',rotate:'-2.2deg'},{offset:.8,translate:'0px 1px',rotate:'1deg'},{offset:.92,translate:'0px 0px',rotate:'-.4deg'},{translate:'0px 0px',rotate:'0deg'}],{duration:1500,delay:dl,easing:'cubic-bezier(.3,.6,.4,1)',fill:'backwards',composite:'add'});}catch(_){}});return;}
      // the bar (at night it hangs there already, under the lamp)
      if(c.includes('wc-w')){fade(el,to,T.plates,450);drop(el,T.plates);return;}
      // the plates beside: they drop too
      if(/ws-ttl|mode-switch|project-key|book-design-shell/.test(c)){fade(el,to,T.plates+140,450);drop(el,T.plates+140);return;}
      // the stack: its plate drops with the others, its sheets slide out from under it
      if(c.includes('ws-left')){fade(el,to,T.plates+80,300);el.querySelectorAll(':scope>.ws-tabs').forEach(x=>drop(x,T.plates+80));// v277: its sheets come out from behind the left edge of the screen and lie down under the plate (as «Так ляжет» comes in on
        // the right) — they slid down from under it, fading, and seemed only to appear
        {const r=el.getBoundingClientRect(),dx=-Math.round(r.right+40);el.querySelectorAll(':scope>.ws-s').forEach((x,k)=>{fade(x,+getComputedStyle(x).opacity||1,T.sheets+k*60,260);slide(x,dx+'px 0px',T.sheets+k*60,1250);});/* v304: the ribbons come in with the sheets they lie under (they showed first, on an empty desk) */el.querySelectorAll(':scope>.ws-rib').forEach(x=>{fade(x,1,T.sheets,260);slide(x,dx+'px 0px',T.sheets,1250);});}
          /* v298: the photographs' bar comes out from under the stack once its prints lie there (it was there at once) */el.querySelectorAll(':scope>.ws-pbar').forEach(x=>{/* v304: only if the stack has its prints already — else it came out, went, and came out again once they lay there */if(el.matches('.ph-sheet,.ph-fam'))window.__ocPbarIn?.(x,T.sheets+1100+(x.classList.contains('ws-obar')?520:0));});return;}
      // «Так ляжет» slides out from under the book's name, the writing sheet from under the bar
      if(c.includes('wp-pane')){fade(el,to,T.sheets,300);el.querySelectorAll(':scope>.wp-page').forEach(x=>under(x,T.sheets+80));return;}
      /* v375: in the vitrine the sheet is laid under the curtains and stands still — its old slide from above was pulled back every frame by the vitrine's own placing, and the sheet trembled */
      if(c.includes('editor-stage')){if(document.documentElement.classList.contains('vt'))return;fade(el,to,T.sheets,520);slide(el,'0px -80px',T.sheets,1150);return;}
      // v297: the clock last of all, coming up from below the screen's edge (as the keys come down from above)
      if(el.querySelector?.(':scope .master-clock')||c.includes('master-clock')){const r=el.getBoundingClientRect(),dy=Math.max(60,Math.round(innerHeight-r.top+24));fade(el,to,T.rest+600,380);slide(el,'0px '+dy+'px',T.rest+600,1500);return;}
      // the rest — the small keys — last, from below
      fade(el,to,T.rest,700);slide(el,'0px 30px',T.rest,1000);});
    // v297: the clock itself, last of all, up from below the screen's edge (its corner is not among the things above: it showed at once)
    {const mc=document.querySelector('.bottom-left .master-clock');if(mc){const r=mc.getBoundingClientRect(),dy=Math.max(80,Math.round(innerHeight-r.top+30));
      try{mc.animate([{opacity:0},{opacity:1}],{duration:420,delay:T.rest+600,easing:'ease-out',fill:'backwards'});mc.animate([{translate:'0px '+dy+'px'},{translate:'0px 0px'}],{duration:1500,delay:T.rest+600,easing:ease,fill:'backwards',composite:'add'});}catch(_){}}}
    // the photographs on the sheet come last of all, softly, once everything lies in its place
    setTimeout(()=>{try{document.getElementById('v35SheetFrame')?.contentDocument?.body?.classList.add('oc-photos-in');}catch(_){}},T.rest+700);};
  const show=()=>{H.classList.add('oc-verse-out');setTimeout(bringIn,1900);setTimeout(()=>document.getElementById('ocVerse')?.remove(),4200);};
  /* «Витрина»: its own entry brings the things in at its own moment (no verse) */window.__ocBringIn=()=>{if(H.classList.contains('oc-verse-out'))return;H.classList.add('oc-verse-out');bringIn();setTimeout(()=>document.getElementById('ocVerse')?.remove(),600);};
  // the veil goes as soon as the desk lies in its light (its toile loaded, the day or the night set)
  const bg=()=>{if(H.classList.contains('oc-bg'))return;if((H.classList.contains('oc-desk')&&sh?.classList.contains('oc-ready'))||performance.now()>4000){H.classList.add('oc-bg');return;}requestAnimationFrame(bg);};bg();
  let tDesk=0;const go=()=>{if(H.classList.contains('oc-verse-out'))return;/* v308: the verse's time counts from when the man has turned the light on */const hold=H.classList.contains('oc-sw-hold');if(!tDesk&&!hold&&H.classList.contains('oc-desk'))tDesk=Math.max(performance.now(),0);const el=tDesk?performance.now()-tDesk:0;if((ready()&&el>8800)||(!hold&&performance.now()-Math.max(0,window.__ocSwEnd||0)>15000)){show();return;}requestAnimationFrame(go);};go();})();/* v255: the quatrain on the boot is given time to be read */

// v246 — «Так ляжет» learns where it lies on the screen (its evening light is the room's picture laid from that place)
(()=>{let k='';const go=()=>{(window.__ocLoop||requestAnimationFrame)(go);const p=document.querySelector('.wp-pane .wp-page');if(!p||document.documentElement.classList.contains('oc-wp-still'))return;const r=p.getBoundingClientRect();
  const v=Math.round(r.left)+','+Math.round(r.top);if(v===k)return;k=v;p.style.setProperty('--wpx',(2-Math.round(r.left))+'px');p.style.setProperty('--wpy',(2-Math.round(r.top))+'px');};requestAnimationFrame(go);})();
// v256: the children who wait with the author take turns — the boy with the kite, the girl under the umbrella, the boy on the pier
window.__ocKid=()=>'kite';// v257: always the boy with the kite (the girl and the boy on the pier will live elsewhere)
// v260 — the smoothness meter (Ctrl+Shift+P): frames per second, the longest frame and the long stalls of the last seconds, and
// for every press of a top key (Писать, Рукопись, Книга…) a line of how the next three seconds went. «скопировать» puts the lines
// on the clipboard, to be sent as they are.
(()=>{let box=null,on=false,raf=0,last=0,frames=[],stalls=[],log=[],rec=null;
  try{new PerformanceObserver(l=>{for(const e of l.getEntries()){stalls.push({t:e.startTime,d:e.duration});if(rec)rec.long=Math.max(rec.long,e.duration);}}).observe({type:'longtask',buffered:false});}catch(_){}
  const loop=t=>{if(!on)return;raf=requestAnimationFrame(loop);if(last){const d=t-last;frames.push({t,d});if(rec){rec.n++;rec.worst=Math.max(rec.worst,d);if(d>34)rec.slow++;}}last=t;
    const now=t;frames=frames.filter(f=>now-f.t<3000);stalls=stalls.filter(s=>now-s.t<5000);
    if(rec&&now-rec.t0>3000){log.push(`${rec.name}: кадров ${rec.n} за 3 с (${Math.round(rec.n/3)}/с), медленных ${rec.slow}, худший кадр ${Math.round(rec.worst)} мс, долгая работа ${Math.round(rec.long)} мс`);rec=null;paintLog();}
    if(!(frames.length%10)){const fps=frames.length/3,worst=Math.max(0,...frames.map(f=>f.d));box.querySelector('.pm-now').textContent=`${fps.toFixed(0)} кадр/с · худший кадр ${worst.toFixed(0)} мс · подвисаний за 5 с: ${stalls.length}${stalls.length?` (самое долгое ${Math.round(Math.max(...stalls.map(s=>s.d)))} мс)`:''}`;}};
  const paintLog=()=>{box.querySelector('.pm-log').textContent=log.slice(-8).join('\n');};
  const toggle=()=>{on=!on;if(on){if(!box){box=document.createElement('div');box.className='oc-pm';box.innerHTML='<b>плавность</b><div class="pm-now">…</div><pre class="pm-log"></pre><button type="button">скопировать</button>';document.body.appendChild(box);
      box.querySelector('button').addEventListener('click',()=>{const t=[navigator.userAgent,`экран ${innerWidth}×${innerHeight}, devicePixelRatio ${devicePixelRatio}`,...log].join('\n');try{navigator.clipboard.writeText(t);box.querySelector('button').textContent='скопировано';}catch(_){}});}
      box.style.display='';last=0;frames=[];raf=requestAnimationFrame(loop);}else{cancelAnimationFrame(raf);if(box)box.style.display='none';}};
  const key=e=>{if(((e.altKey&&e.shiftKey)||(e.ctrlKey&&e.shiftKey&&e.altKey))&&(e.code==='KeyP')){e.preventDefault();toggle();try{localStorage.setItem('ocherkiPerf',on?'1':'0');}catch(_){}}};addEventListener('keydown',key,true);
  // once turned on it stays on (also after a reload) until turned off again; «?perf=1» in the address turns it on too
  try{if(/[?&]perf=1/.test(location.search+(window.parent!==window?window.parent.location.search:''))||localStorage.getItem('ocherkiPerf')==='1')setTimeout(()=>{if(!on)toggle();},3000);}catch(_){}
  setInterval(()=>{try{const w=document.getElementById('v35SheetFrame')?.contentWindow;if(w&&!w.__ocPmHooked){w.__ocPmHooked=1;w.addEventListener('keydown',key,true);}}catch(_){}},1500);
  document.addEventListener('click',e=>{if(!on)return;const k=e.target.closest?.('.oct .k[data-k],.wc [data-c],.bk-strip>*');if(!k)return;const name=k.dataset.k||k.dataset.c||k.textContent.trim().slice(0,20);rec={name,t0:performance.now(),n:0,worst:0,slow:0,long:0};},true);})();

// v266 — the chapters and their episodes from the bar of «Писать»: a press on «▾ главы» beside the name lets down the book's parts
// as a column of plates (the chapters, each with its episodes under it); a press on one opens it in the editor (it was reached only
// through «Рукопись»)
(()=>{const shell=document.querySelector('.shell');if(!shell)return;const FW=()=>document.getElementById('v35SheetFrame')?.contentWindow;
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const panel=document.createElement('div');panel.className='oc-chpick';panel.setAttribute('role','menu');document.body.appendChild(panel);
  const writing=()=>shell.classList.contains('oc-ws')&&!shell.classList.contains('is-manuscript')&&!shell.classList.contains('is-book-preview')&&!document.documentElement.classList.contains('rk-on')&&!document.documentElement.classList.contains('bk-on');
  const bar=()=>document.querySelector('.wc.wc-w:not(.bq-car)');
  const key=()=>{const b=bar(),t=b?.querySelector('.t');if(!t)return null;let k=t.querySelector(':scope>.ch-pick');
    if(!k){k=document.createElement('button');k.type='button';k.className='ch-pick';k.title='Все главы и эпизоды — открыть нужное';k.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h9"/></svg>главы ▾';t.appendChild(k);}return k;};
  setInterval(()=>{const w=writing();const k=w?key():bar()?.querySelector('.t>.ch-pick');if(k)k.hidden=!w;if(!w&&panel.classList.contains('on'))close();},700);
  const close=()=>{panel.classList.remove('on');};
  // the chapters fold: the chapter being written is open, the others show only their names (a ▸ opens one)
  const openCh=new Set();
  const draw=()=>{const W=FW();let secs=[],cur=null,curPg=null;try{secs=W.eval('sections');cur=W.currentSection?.();curPg=W.currentPage?.();}catch(_){}if(!secs?.length)return false;
    /* v313: the list goes in the book's own order — the first pages stand where the book prints them */
    {const ORD=['cover','endpaper','title','about','intro','author','dedication','thanks','contents','epigraph'];const key=(x,i)=>{const k=ORD.indexOf(x.id);return k>=0?k:100+i;};secs=secs.map((x,i)=>[key(x,i),x]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);}
    const rows=[];const smp=x=>(x.pages||[]).every(q=>q&&q.sample===true),ownPart=secs.some(x=>x.type==='part'&&!smp(x));const DEF={about:'Об этой книге',intro:'Вступление',author:'От автора',thanks:'Благодарности',dedication:'Посвящение',epigraph:'Эпиграф',contents:'Оглавление',afterword:'Послесловие',sources:'Источники и архив'};secs.forEach(s=>{const off=s.included===false||(s.pages||[]).length>0&&(s.pages||[]).every(q=>q&&q.included===false);if(s.type==='part'&&ownPart&&smp(s))return;const isCh=s.type==='chapter';const pages=s.pages||[],first=pages[0];
      const eps=isCh?pages.filter((p,i)=>i>0&&p.isEpisodeStart===true):[];const here=s===cur,epHere=here&&eps.includes(curPg),shown=openCh.has(s.id);
      /* v312: «+ часть» between the chapters — the part stands exactly there */
      rows.push(`<div class="cp-row${off?' off':''}${isCh?' ch':''}${here&&!epHere?' cur':''}${here?' here':''}" data-sec="${esc(s.id)}">${eps.length?`<button type="button" class="cp-fold" data-fold="${esc(s.id)}" aria-label="${shown?'Свернуть':'Показать эпизоды'}">${shown?'▾':'▸'}</button>`:'<i class="cp-sp"></i>'}<button type="button" class="cp-go" data-s="${esc(s.id)}" data-p="${esc(first?.uid||first?.id||'')}">${DEF[s.id]&&String(s.title||'').trim()&&String(s.title).trim()!==DEF[s.id]?`<s class="cp-was">${esc(DEF[s.id])}</s> `:''}${esc(s.title||s.id)}</button></div>`);
      if(shown)eps.forEach(p=>rows.push(`<div class="cp-row ep${p===curPg?' cur':''}" data-of="${esc(s.id)}"><button type="button" class="cp-go" data-s="${esc(s.id)}" data-p="${esc(p.uid||p.id||'')}">${esc(String(p.episode||p.title||'Эпизод').trim())}</button></div>`));});
    panel.innerHTML=rows.join('');return true;};
  const open=()=>{const W=FW();let cur=null;try{cur=W.currentSection?.();}catch(_){}openCh.clear();if(cur)openCh.add(cur.id);if(!draw())return;
    const b=bar().getBoundingClientRect();panel.style.left=Math.round(b.left+b.width/2)+'px';panel.style.top=Math.round(b.bottom+10)+'px';panel.style.maxHeight=Math.round(innerHeight-b.bottom-30)+'px';
    panel.classList.add('on');panel.querySelector('.cur')?.scrollIntoView({block:'center'});
    // a press in the editor (another document) closes it too
    try{const d=document.getElementById('v35SheetFrame')?.contentDocument;if(d&&!d.__ocChpick){d.__ocChpick=1;d.addEventListener('pointerdown',close,true);}}catch(_){}};
  document.addEventListener('click',e=>{const ap=e.target.closest?.('.oc-chpick [data-addpart]');if(ap){e.preventDefault();e.stopPropagation();const id=ap.dataset.addpart;close();try{FW()?.__ocAddPartBefore?.(id);}catch(_){}return;}
    const k=e.target.closest?.('.ch-pick');if(k){e.preventDefault();e.stopPropagation();panel.classList.contains('on')?close():open();return;}
    // a chapter's episodes fold away and unfold softly (the rest of the list moves with them)
    const f=e.target.closest?.('.oc-chpick [data-fold]');if(f){e.preventDefault();e.stopPropagation();const id=f.dataset.fold,sel=`.cp-row[data-of="${CSS.escape(id)}"]`;
      if(openCh.has(id)){openCh.delete(id);const rows=[...panel.querySelectorAll(sel)];rows.forEach(r=>{r.style.height=r.offsetHeight+'px';r.style.overflow='hidden';});
        requestAnimationFrame(()=>rows.forEach(r=>{r.style.transition='height .26s ease,opacity .2s ease';r.style.height='0px';r.style.opacity='0';}));setTimeout(draw,270);}
      else{openCh.add(id);draw();panel.querySelectorAll(sel).forEach(r=>{const h=r.offsetHeight;try{r.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:280,easing:'ease-out'});}catch(_){}});}
      return;}
    const it=e.target.closest?.('.oc-chpick [data-s]');if(it){e.preventDefault();try{FW()?.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',action:'select',sectionId:it.dataset.s,pageUid:it.dataset.p},'*');}catch(_){}close();return;}
    if(panel.classList.contains('on')&&!e.target.closest?.('.oc-chpick'))close();},true);
  addEventListener('pointerdown',e=>{if(panel.classList.contains('on')&&!e.target.closest?.('.oc-chpick,.ch-pick'))close();},true);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('on'))close();});})();

// v267 — the melodies: under the bar's ▶/❚❚, as the hand comes, a small plate drops with the melody's name and ‹ › to the one before
// or after (only the first melody was ever heard: there are eleven)
(()=>{const tune=document.createElement('div');tune.className='oc-tune';tune.innerHTML='<button type="button" data-t="prev" aria-label="Предыдущая мелодия">‹</button><span><b>Мелодия</b><i></i></span><button type="button" data-t="next" aria-label="Следующая мелодия">›</button>';document.body.appendChild(tune);
  let st={};const paint=()=>{tune.querySelector('b').textContent=st.trackName||'Мелодия';tune.querySelector('i').textContent=st.tracks?`${(st.track||0)+1} из ${st.tracks}${st.state==='playing'&&!st.muted?'':' · пауза'}`:'';};
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OCHERKI_AUDIO_STATE')return;st=d;paint();});
  const send=a=>{try{(window.parent!==window?window.parent:window).postMessage({type:'OCHERKI_AUDIO_COMMAND',action:a},'*');}catch(_){}};
  let hideT=0;const show=k=>{clearTimeout(hideT);const r=k.getBoundingClientRect();tune.style.left=Math.round(r.left+r.width/2)+'px';tune.style.top=Math.round(r.bottom+14)+'px';paint();tune.classList.add('on');};
  const hide=()=>{clearTimeout(hideT);hideT=setTimeout(()=>tune.classList.remove('on'),650);};
  document.addEventListener('pointerover',e=>{const k=e.target.closest?.('.wc [data-c="music"]');if(k)show(k);else if(e.target.closest?.('.oc-tune'))clearTimeout(hideT);},true);
  document.addEventListener('pointerout',e=>{if(e.target.closest?.('.wc [data-c="music"],.oc-tune')&&!e.relatedTarget?.closest?.('.wc [data-c="music"],.oc-tune'))hide();},true);
  tune.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;e.stopPropagation();send(b.dataset.t==='next'?'nextTrack':'prevTrack');});})();


// v397 — «Мои книги»; v402: its own screen behind the curtains, as the other three (it was a window in a frame): the curtains close,
// the books stand in the middle of the workshop, each with its real cover and, over it, its top edge lying flat — as thick as the
// book has pages; the open one is lit; the hand lights each book; under each other book the key «убрать», all on one line (asked once
// more). The wheel and the arrows move the row when there are more books than the window holds. Any key leaves it the same way —
// the curtains close once, the next screen stands behind them, they part on it. Another book opens behind the curtains too.
// The file of the book lives in «Ещё» → «Служебное».
(()=>{const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));const H=document.documentElement;
  const S=()=>window.OcherkiStore;const active=()=>{try{return localStorage.getItem('ocherkiActiveBook')||'current';}catch(_){return 'current';}};
  const when=t=>{if(!t)return'';try{const d=new Date(t),n=new Date(),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),dd=(day(n)-day(d))/864e5;
    if(dd===0)return'сегодня';if(dd===1)return'вчера';return d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});}catch(_){return'';}};
  // the cover: the book's own first page in little (a few kilobytes — its photograph is already a small copy); the pages: counted by the book
  const CK=id=>'ocherkiCover:'+id,PK=id=>'ocherkiPages:'+id;
  const coverNow=()=>{try{const t=window.__ocherkiBook?.thumb?.(0);return t?(t.right||t.left||''):'';}catch(_){return'';}};
  const pagesNow=()=>{const n=parseInt(document.getElementById('pageCount')?.textContent||'',10);return n>0?n:0;};
  const keepCover=()=>{const h=coverNow(),n=pagesNow();if(h&&h.length<200000)try{localStorage.setItem(CK(active()),h);}catch(_){}if(n)try{localStorage.setItem(PK(active()),String(n));}catch(_){}};
  const coverOf=id=>{if(id===active()){const h=coverNow();if(h)return h;}try{return localStorage.getItem(CK(id))||'';}catch(_){return'';}};
  const pagesOf=id=>{if(id===active()){const n=pagesNow();if(n)return n;}try{return +localStorage.getItem(PK(id))||0;}catch(_){return 0;}};
  const BIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 10.5v6M13.5 10.5v6"/></svg>';
  const box=document.createElement('div');box.className='oc-bks';box.setAttribute('role','region');box.setAttribute('aria-label','Мои книги');
  box.innerHTML='<h3>Мои книги</h3><div class="sh-win"><div class="sh-row"></div></div><button type="button" class="sh-ar l" aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg></button><button type="button" class="sh-ar r" aria-label="Дальше"><svg viewBox="0 0 24 24"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg></button>';
  document.body.append(box);
  const win=box.querySelector('.sh-win'),row=box.querySelector('.sh-row'),arL=box.querySelector('.sh-ar.l'),arR=box.querySelector('.sh-ar.r');
  /* v413: the arrows stand at the height of the covers' middle */
  const arrows=()=>{const cv=row.querySelector('.sh-cov');if(cv){const a=cv.getBoundingClientRect(),o=box.getBoundingClientRect(),k=o.height/(box.offsetHeight||o.height)||1;box.style.setProperty('--ar-y',((a.top+a.height/2-o.top)/k)+'px');}const m=win.scrollWidth-win.clientWidth;win.classList.toggle('ovf',m>4);arL.classList.toggle('on',m>4&&win.scrollLeft>4);arR.classList.toggle('on',m>4&&win.scrollLeft<m-4);};
  win.addEventListener('scroll',arrows,{passive:true});
  /* v413: one gliding motion — each turn of the wheel moves where the row is going, the row eases there (it went in steps) */
  let goal=0,glide=0;const glideTo=x=>{const m=Math.max(0,win.scrollWidth-win.clientWidth);goal=Math.max(0,Math.min(m,x));if(glide)return;const tick=()=>{const d=goal-win.scrollLeft;if(Math.abs(d)<.6){win.scrollLeft=goal;glide=0;return;}win.scrollLeft+=d*.14;glide=requestAnimationFrame(tick);};glide=requestAnimationFrame(tick);};
  const step=d=>{const bk=row.querySelector('.sh-bk');glideTo((glide?goal:win.scrollLeft)+d*((bk?.offsetWidth||200)+36)*2);};
  arL.addEventListener('click',()=>step(-1));arR.addEventListener('click',()=>step(1));
  // the wheel turns the row sideways, softly
  win.addEventListener('wheel',e=>{if(win.scrollWidth<=win.clientWidth+4)return;const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(!d)return;e.preventDefault();glideTo((glide?goal:win.scrollLeft)+d*(e.deltaMode===1?40:1));},{passive:false});
  // ——— coming and going behind the curtains ———
  let shown=false,busy=false;const D=()=>window.OC_DRAPE,C=()=>window.OC_CAM,md=()=>C()?.mode?.()||'write';
  const show=on=>{shown=on;H.classList.toggle('bks-on',on);box.classList.toggle('on',on);if(on){cancelAnimationFrame(glide);glide=0;goal=0;win.scrollLeft=0;requestAnimationFrame(arrows);}};
  /* a press while the cloth is still moving is kept for when it rests (it was lost) */let queued=null;const free=()=>{if(!busy)return;busy=false;const q=queued;queued=null;q?.();};
  const curtains=(from,mid,to)=>{const d=D();if(!d?.ok||!H.classList.contains('vt')){Promise.resolve(mid()).then(free);return;}busy=true;H.classList.add('vt-cu');
    let shut=false;const f=()=>{if(shut)return;shut=true;Promise.resolve(mid()).then(()=>{H.classList.remove('vt-cu');d.open(to(),free);setTimeout(free,4000);});};d.close(from,f);setTimeout(f,3000);};
  // the next screen stands still behind the cloth before it parts (as the camera waits for its own)
  const busyAnims=()=>document.getAnimations().some(a=>a.playState==='running'&&isFinite(a.effect?.getComputedTiming?.().endTime));
  const settle=t=>new Promise(r=>{const t0=performance.now();let q=0;(function w(){const late=performance.now()-t0>2500;if(md()===t&&!C()?.flying?.()&&!busyAnims())q++;else q=0;if(q>=4||late)return r();setTimeout(w,80);})();});
  const enter=()=>{if(busy){queued=enter;return;}if(shown)return;busy=true;fill().then(()=>curtains(md(),()=>show(true),md));};
  const leave=(t,after)=>{if(busy){queued=()=>leave(t,after);return;}if(!shown)return;const from=md();curtains(from,async()=>{show(false);if(t&&t!==from){C()?.raw?.(t);await settle(t);}after?.();},()=>t||from);};
  // another book opens behind the curtains: the open one is saved (and its cover and pages kept), the editor's sheet is loaded anew with
  // the other book (the constructor itself stays), and the curtains part on it
  const go=id=>{if(busy){queued=()=>go(id);return;}keepCover();const fr=document.getElementById('v35SheetFrame'),F=fr?.contentWindow;
    const load=()=>new Promise(res=>{Promise.resolve(F?.__ocherkiPersistNow?.()).catch(()=>{}).then(()=>{try{localStorage.setItem('ocherkiActiveBook',id);}catch(_){}
      let ok=false;const part=()=>{if(ok)return;ok=true;removeEventListener('message',done);res();};
      /* the book takes the other book's pages from the same word: wait till it has them and they stand still (laid out before, it showed the old book's or a half-made one) */
      const old=window.__ocherkiBook?.structure?.(),t1=performance.now();const done=e=>{if(e.data?.type!=='OCHERKI_STRUCTURE_STATE')return;let seen=old,still=0;(function w(){const now=window.__ocherkiBook?.structure?.();if(now!==seen){seen=now;still=performance.now();}if((seen!==old&&performance.now()-still>250)||performance.now()-t1>3000)return part();setTimeout(w,20);})();};
      /* v417: only the reloaded editor's word counts (the old one's came first: the book was opened on the old pages, then laid out again) */fr.addEventListener('load',()=>addEventListener('message',done),{once:true});try{F.location.reload();}catch(_){location.reload();}setTimeout(part,12000);});});
    /* v414: the room is the draft — behind the cloth the other book is laid out and opened, and its draft stands out on it */
    /* v417: behind the closed cloth nothing is seen — the book is shut without waiting for the room to rest, and laid out at once (in
       steps it took seconds: the curtains move in their own worker, a long step does not stop them) */
    curtains(md(),async()=>{show(false);const D=window.OCHERKI_DESKBOOK;const kept=!!D?.isOpen?.();await load();
      /* v417: the open book is not shut and opened again (seconds of its going and coming, unseen behind the cloth): the other book is laid
         out at once and put in its place; only a shut book is opened */
      {const B=window.__ocherkiBook;try{if(B&&!B.fresh?.())B.ready();}catch(_){}}
      if(!(kept&&D.isOpen()&&D.jump(0,true))){window.__ocBookUnseen=true;C()?.raw?.('book');setTimeout(()=>{window.__ocBookUnseen=false;},3000);}
      await window.OC_DOCK?.enter?.({instant:true});},()=>'book');};
  async function fill(){let books=[];try{books=await S()?.list()||[];}catch(_){}const cur=active();
    if(!books.some(b=>b.id===cur))books.unshift({id:cur,title:'Эта книга',savedAt:Date.now()});
    books.sort((a,b)=>(b.id===cur)-(a.id===cur)||(b.savedAt||0)-(a.savedAt||0));
    row.innerHTML=books.map(b=>{const c=coverOf(b.id),me=b.id===cur,n=pagesOf(b.id);return `<div class="sh-bk${me?' cur':''}" data-id="${esc(b.id)}">
      <button type="button" class="sh-cov" data-open="${esc(b.id)}" aria-label="${esc(b.title||'Книга без названия')}">${c?`<span class="sh-cv">${c}</span>`:`<strong>${esc(b.title||'Книга без названия')}</strong>`}</button>
      <div class="sh-t">${esc(b.title||'Книга без названия')}</div><div class="sh-d">${me?'открыта сейчас':esc(when(b.savedAt)||'')}${n?` · ${n} с.`:''}</div>
      ${me?'<div class="sh-hk sh-none"></div>':`<div class="sh-hk"><i class="th"></i><button type="button" class="sh-del" data-del="${esc(b.id)}" aria-label="Убрать книгу">${BIN}</button><span>убрать</span></div>
      <div class="sh-sure" hidden><p>Убрать «${esc(b.title||'книгу')}» навсегда?</p><button type="button" class="op" data-yes="${esc(b.id)}">Убрать</button><button type="button" class="op" data-no>Оставить</button></div>`}</div>`;}).join('')+
      '<div class="sh-bk sh-new"><button type="button" class="sh-cov" data-new><span>+</span><em>новая книга</em></button><form class="sh-ask" hidden><input type="text" maxlength="80" placeholder="Название книги" aria-label="Название новой книги"><button type="submit" class="op">Начать</button><button type="button" class="op" data-cancel>Отмена</button></form><div class="sh-t">&nbsp;</div><div class="sh-d">&nbsp;</div><div class="sh-hk sh-none"></div></div>';
    // each cover is the book's page in little: scaled to the cover's width, the cover as tall as the book's page is
    // (a book with no cover kept yet, the new one and the name's form stand as tall as the open book's)
    let hNow=0;row.querySelectorAll('.sh-cv').forEach(cv=>{const pc=cv.querySelector('.page-canvas'),cov=cv.parentElement;if(!pc)return;const W=pc.offsetWidth||1000,Hh=pc.offsetHeight||1000,w=Wc(),h=Math.round(Math.max(w*.72,Math.min(w*1.5,w*Hh/W)));
      cov.style.height=h+'px';pc.style.transform=`scale(${w/W})`;if(cov.closest('.sh-bk.cur')||!hNow)hNow=h;});
    if(hNow)row.querySelectorAll('.sh-cov:not(:has(.sh-cv)),.sh-ask').forEach(c=>{c.style.height=hNow+'px';});
    // every book stands on one line along its lower edge, whatever its shape (square, upright); the keys under them on one line too
    const covs=[...row.querySelectorAll('.sh-cov,.sh-ask')],hOf=c=>parseFloat(c.style.height)||c.offsetHeight||212,top=Math.max(...covs.map(hOf));covs.forEach(c=>{c.style.marginTop=Math.max(0,top-hOf(c))+'px';});}
  // the cover's width follows the window: large on a big screen, still whole on a small one
  const Wc=()=>Math.round(Math.max(130,Math.min(220,innerHeight*.19)));
  box.addEventListener('click',async e=>{const t=e.target;
    if(t.closest('[data-new]')){const f=box.querySelector('.sh-ask');f.hidden=false;box.querySelector('[data-new]').hidden=true;f.querySelector('input').focus();return;}
    if(t.closest('[data-cancel]')){box.querySelector('.sh-ask').hidden=true;box.querySelector('[data-new]').hidden=false;return;}
    const o=t.closest('[data-open]');if(o){if(o.dataset.open===active()){leave();return;}go(o.dataset.open);return;}
    const d=t.closest('[data-del]');if(d){const bk=d.closest('.sh-bk');bk.querySelector('.sh-sure').hidden=false;bk.classList.add('asking');return;}
    if(t.closest('[data-no]')){const bk=t.closest('.sh-bk');bk.querySelector('.sh-sure').hidden=true;bk.classList.remove('asking');return;}
    const y=t.closest('[data-yes]');if(y){const bk=y.closest('.sh-bk');bk.classList.add('gone');try{await S()?.remove(y.dataset.yes);localStorage.removeItem(CK(y.dataset.yes));localStorage.removeItem(PK(y.dataset.yes));}catch(_){}
      // the books after it close up softly
      const w=bk.offsetWidth+36;setTimeout(()=>{const after=[];for(let n=bk.nextElementSibling;n;n=n.nextElementSibling)after.push(n);bk.remove();after.forEach(n=>{try{n.animate([{translate:w+'px 0'},{translate:'0 0'}],{duration:520,easing:'cubic-bezier(.22,.75,.25,1)'});}catch(_){}});arrows();},420);}});
  box.addEventListener('submit',e=>{e.preventDefault();const title=box.querySelector('.sh-ask input').value.trim()||'Новая книга';const id='book-'+Date.now().toString(36);
    // the new book is born with its name on the cover and the title page (the constructor's own way of starting a book)
    try{localStorage.setItem('ocherkiLifeProjectDraft',JSON.stringify({setupId:'shelf-'+id,title,subtitle:'',author:''}));}catch(_){}go(id);});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&shown&&!e.target.closest?.('.sh-ask'))leave();});
  // the key «Мои книги» (top row and the editor's row) opens the shelf; on the shelf every key leaves it through the curtains
  document.addEventListener('click',e=>{const k=e.target.closest?.('.oct .k[data-k],.oct .k[data-a="shelf"]');if(!k||k.__bksGo)return;const key=k.dataset.k||k.dataset.a;
    if(key==='shelf'){e.preventDefault();e.stopImmediatePropagation();shown?leave():enter();return;}
    if(!shown)return;e.preventDefault();e.stopImmediatePropagation();
    if(['write','manuscript','book'].includes(key)){leave(key);return;}
    leave(null,()=>{k.__bksGo=true;try{k.click();}finally{k.__bksGo=false;}});},true);
  window.OcherkiBookcase={open:enter,close:()=>leave(),isOpen:()=>shown,go};})();

// v397 — «Служебное» (from «Ещё»): the open book as one file (text and every photo) — a spare copy, and the way to send the book to be
// looked at; and a book opened from such a file. For the while of testing only.
(()=>{const S=()=>window.OcherkiStore;const active=()=>{try{return localStorage.getItem('ocherkiActiveBook')||'current';}catch(_){return 'current';}};
  const veil=document.createElement('div');veil.className='oc-shelf-veil';const box=document.createElement('div');box.className='oc-shelf oc-svc';box.setAttribute('role','dialog');box.setAttribute('aria-label','Служебное');
  box.innerHTML='<h3>Служебное</h3><button type="button" class="sh-x" aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="sh-file"><button type="button" class="op" data-export>Сохранить книгу в файл</button><button type="button" class="op" data-export-light title="Фото уменьшены — файл небольшой, его можно прислать для проверки">Лёгкая копия для проверки</button><button type="button" class="op" data-export-check title="Вся книга с крошечными копиями фото — меньше мегабайта, чтобы прислать для проверки">Файл для проверки</button><button type="button" class="op" data-import>Открыть книгу из файла</button><input type="file" accept=".json,.ocherki,application/json" hidden></div><p class="sh-fnote" hidden></p>';
  document.body.append(veil,box);
  const close=()=>{box.classList.remove('on');veil.classList.remove('on');};
  const open=()=>{note('');veil.classList.add('on');box.classList.add('on');};
  const note=(m,ok)=>{const n=box.querySelector('.sh-fnote');n.hidden=!m;n.textContent=m||'';n.classList.toggle('bad',ok===false);};
  async function exportBook(light){const id=active();note(light==='check'?'Собираю файл для проверки…':light?'Уменьшаю фото и собираю лёгкую копию…':'Собираю книгу в файл…');
    try{await document.getElementById('v35SheetFrame')?.contentWindow?.__ocherkiPersistNow?.();}catch(_){}
    try{let rec=await S()?.load(id,{originals:true});/* v389: the file holds the originals, not the screen copies */if(!rec)throw 0;if(light&&window.OcScreen)rec=light==='check'?await window.OcScreen.lighten(rec,64,.6):await window.OcScreen.lighten(rec);
      const title=String(rec.book?.title||'книга').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'книга',d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const blob=new Blob([JSON.stringify({ocherkiBook:1,exportedAt:Date.now(),id,record:rec})],{type:'application/json'});
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title+' '+day+(light==='check'?' проверка':light?' лёгкая':'')+'.ocherki.json';document.body.append(a);a.click();
      setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);note('Файл сохранён в «Загрузки»: '+a.download+' · '+(blob.size<1048576?Math.max(1,Math.round(blob.size/1024))+' КБ':Math.round(blob.size/1048576)+' МБ')+(light&&window.OcScreen?.lastLight?' · фото уменьшено: '+window.OcScreen.lastLight.photos+(window.OcScreen.lastLight.dropped?' · музыка и видео не вошли: '+window.OcScreen.lastLight.dropped:''):''),true);
    }catch(_){note('Не удалось собрать файл книги',false);}}
  box.addEventListener('click',e=>{const t=e.target;
    if(t.closest('.sh-x')){close();return;}
    if(t.closest('[data-export-check]')){exportBook('check');return;}
    if(t.closest('[data-export-light]')){exportBook(true);return;}
    if(t.closest('[data-export]')){exportBook();return;}
    if(t.closest('[data-import]')){box.querySelector('.sh-file input')?.click();return;}});
  box.addEventListener('change',e=>{const inp=e.target.closest('.sh-file input');if(!inp?.files?.[0])return;const f=inp.files[0];inp.value='';note('Открываю «'+f.name+'»…');
    f.text().then(async txt=>{const data=JSON.parse(txt),rec=data?.record||data;if(!rec||!Array.isArray(rec.sections)||!rec.sections.length)throw 0;
      const id='book-'+Date.now().toString(36);const {savedAt,...clean}=rec;await S()?.save(id,clean);close();window.OcherkiBookcase?.go?.(id);}).catch(()=>note('Это не файл книги или он повреждён',false));});
  veil.addEventListener('click',close);addEventListener('keydown',e=>{if(e.key==='Escape'&&box.classList.contains('on'))close();});
  window.OcherkiService={open,close,isOpen:()=>box.classList.contains('on')};})();

// v277 — the stack's small sheets slip under the writing sheet when the editor gives way (to «Рукопись», to «Книга») and come
// out from under it when it comes back, as «Так ляжет» does on the right (they faded where they lay). The stack lies over the whole
// desk, so «under» is drawn: each sheet is cut off frame by frame at the writing sheet's left edge as it passes it. With the book
// the writing sheet itself goes off to the left (shift): the stack goes with it, already under it.
(()=>{let run=[];
  const bez=(x1,y1,x2,y2)=>t=>{let lo=0,hi=1,u=t;for(let k=0;k<24;k++){u=(lo+hi)/2;const x=3*(1-u)*(1-u)*u*x1+3*(1-u)*u*u*x2+u*u*u;if(x<t)lo=u;else hi=u;}return 3*(1-u)*(1-u)*u*y1+3*(1-u)*u*u*y2+u*u*u;};
  const EASE=bez(.45,.05,.55,.95);
  window.__ocStackUnder=(on,ms=760,shift=0)=>{run.forEach(a=>{try{a.cancel();}catch(_){}});run=[];
    const paper=document.querySelector('#editorPaperWrap .editor-paper')?.getBoundingClientRect();if(!paper||!paper.width)return run;
    document.querySelectorAll('.ws-left>:not(.ws-tabs)').forEach(el=>{const r=el.getBoundingClientRect();if(!r.width)return;
      const dx=Math.round(paper.left-r.left+12),frames=[];
      for(let k=0;k<=16;k++){const t=k/16,e=EASE(t),mv=dx*e+shift*e,edge=paper.left+shift*e,over=Math.max(0,Math.min(r.width,r.left+mv+r.width-edge));
        // v282: the shadow stays whole while nothing passes under the writing sheet (cut at the end, it came back in a blink)
        frames.push({offset:t,translate:`${mv.toFixed(1)}px 0px`,clipPath:`inset(-70px ${over>0.5?over.toFixed(1)+'px':'-70px'} -70px -70px)`});}
      if(!on){frames.reverse();frames.forEach(f=>{f.offset=1-f.offset;});}
      try{run.push(el.animate(frames,{duration:ms,easing:'linear',fill:on?'forwards':'backwards',composite:'add'}));}catch(_){}});
    return run;};
  window.__ocStackBack=()=>{run.forEach(a=>{try{a.cancel();}catch(_){}});run=[];};})();
// v288 — the plates' cords on whole pixels (see write.css): each plate is measured now and then while the desk is still (four rects,
// read only when nothing has changed the page since); the offsets are written only when they change
(()=>{const SEL='.wc.wc-w,.ws-ttl,.ws-left .ws-tabs';
  const snap=()=>{if(document.hidden)return;const d=window.devicePixelRatio||1,R=v=>Math.round(v*d)/d;
    document.querySelectorAll(SEL).forEach(e=>{if(!e.isConnected||!e.offsetWidth)return;const r=e.getBoundingClientRect();if(!r.width)return;const k=r.width/e.offsetWidth||1,w=Math.max(1,Math.round(d))/d;
      const x0=r.left+e.clientLeft*k,xl=x0+28*k,xr=x0+(e.clientWidth-28)*k-w,top=r.top+e.clientTop*k-3*k;
      const vals={'--oc-thl':((R(xl)-xl)/k).toFixed(3)+'px','--oc-thr':((R(xr)-xr)/k).toFixed(3)+'px','--oc-thw':(w/k).toFixed(4)+'px','--oc-thh':Math.max(0,top/k).toFixed(2)+'px'};
      for(const n in vals)if(e.style.getPropertyValue(n)!==vals[n])e.style.setProperty(n,vals[n]);});};
  let t=0;const later=()=>{clearTimeout(t);t=setTimeout(snap,120);};addEventListener('resize',later,{passive:true});
  document.addEventListener('transitionend',later,{passive:true,capture:true});document.addEventListener('animationend',later,{passive:true,capture:true});
  setInterval(snap,1500);setTimeout(snap,600);})();

// ——— v383: in the book the left stack is out of reach — made inert as a whole (a rule on its every child restyled the whole page)
(()=>{const H=document.documentElement;let was=null;const sync=()=>{const on=H.classList.contains('bk-on');if(on===was)return;const w=document.querySelector('.ws-left');if(!w)return;was=on;w.inert=on;};
  new MutationObserver(sync).observe(H,{attributes:true,attributeFilter:['class']});sync();})();
