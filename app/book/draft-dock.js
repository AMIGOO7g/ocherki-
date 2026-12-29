// v408 — «Черновик» и «Дизайн» на одном экране «Листаю». Книга открыта — у левой шторы язычок «Черновик»: нажал, и книга
// уезжает за правую штору, а из-за левой выезжает черновик — тот же разворот, где пишут прямо на странице. Под ним в том же
// лотке, где у книги миниатюры, — кнопки «Фото · Эпизод · Глава · Часть · Письмо · Герой · Пояснение». У правой шторы язычок
// «Дизайн»: нажал — черновик уходит влево, книга выезжает справа, открытая на том развороте, где стоял курсор.
// Слова из черновика уходят в книгу сами (через полторы-две секунды тишины и при каждом уходе из черновика): обложка,
// начальные и последние листы остаются как были; «назад» (Ctrl+Z) отменяет и это.
(()=>{const H=document.documentElement;if(!document.querySelector('.shell'))return;
  const $=s=>document.querySelector(s),D=()=>window.OCHERKI_DESKBOOK,BK=()=>window.__ocherkiBook;
  const CURT=250,DUR=680,EASE='cubic-bezier(.45,0,.25,1)';
  const ICON={photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.6"/>',ep:'<path d="M6 6h12M9 10h6M4 15h16M4 19h12"/>',
    chap:'<path d="M3 5.5c3.2-1.2 6.4-1 9 1 2.6-2 5.8-2.2 9-1v13c-3.2-1.2-6.4-1-9 1-2.6-2-5.8-2.2-9-1z"/><path d="M12 6.5v13"/>',part:'<path d="M7 3h10v18l-5-4-5 4z"/>',
    doc:'<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',hero:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1-4 3.8-6 7-6s6 2 7 6"/>',
    note:'<path d="M12 4v7M8.8 5.8l6.4 3.4M15.2 5.8l-6.4 3.4"/><path d="M5 15h14M5 19h9"/>'};
  const ROWS=[['photo','Фото'],['ep','Эпизод'],['chap','Глава'],['part','Часть'],['doc','Письмо'],['hero','Герой'],['note','Пояснение']];
  let frame=null,W=null,loadedFor=null,on=false,busy=false,saveT=0,anims=[],shift=0,dirty=false,prep=null;const T={};window.__ocDraftT=T;
  const tab=(side,word,arrow)=>{const b=document.createElement('button');b.type='button';b.className='vt-dtab '+side;b.innerHTML=`<span class="a">${arrow}</span><span class="t">${word}</span>`;document.body.appendChild(b);return b;};
  const tabL=tab('l','черновик','›'),tabR=tab('r','дизайн','‹');
  const bar=document.createElement('div');bar.className='bk-addbar';bar.innerHTML=ROWS.map(([k,t])=>`<button type="button" data-a="${k}"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${t}</button>`).join('');
  bar.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||!on||busy)return;try{frame.focus();W?.__draft?.add(b.dataset.a);}catch(_){}});
  const board=()=>$('.bk-board'),spreadEl=()=>$('.bk-board .bk-spread'),strip=()=>$('.bk-stripv'),tray=()=>$('.vt-bktray');
  const bookOpen=()=>H.classList.contains('bk-on')&&H.dataset.vtm==='book'&&!!D()?.isOpen?.();
  // the draft lies exactly where the book's spread lies; its buttons in the tray where the little spreads lie
  /* all measures are in the board's own pixels: on a smaller screen the whole stage stands scaled down */
  function place(){const bd=board(),sp=spreadEl();if(!bd||!sp||!frame)return null;const o=bd.getBoundingClientRect(),z=o.width/(bd.offsetWidth||o.width)||1,r=sp.getBoundingClientRect(),tr=tray();
    if(r.width<100)return null;const L=(r.left-o.left)/z-shift,Tp=(r.top-o.top)/z,Wd=r.width/z,Ht=r.height/z;
    const st={left:Math.round(L)+'px',top:Math.round(Tp)+'px',width:Math.round(Wd)+'px',height:Math.round(Ht)+'px'};for(const k in st)if(frame.style[k]!==st[k])frame.style[k]=st[k];
    if(tr&&tr.offsetWidth>100){const q=tr.getBoundingClientRect();Object.assign(bar.style,{left:Math.round((q.left-o.left)/z)+'px',top:Math.round((q.top-o.top)/z)+'px',width:Math.round(q.width/z)+'px',height:Math.round(q.height/z)+'px'});bar.classList.toggle('narrow',q.width/z<720);}
    return {left:L,right:L+Wd,top:Tp,width:Wd,height:Ht,iw:bd.offsetWidth||innerWidth};}
  function make(){if(frame)return;const bd=board();if(!bd)return;frame=document.createElement('iframe');frame.className='bk-draft';frame.title='Черновик';frame.src='proba/chernovik.html?embed=1&v=20261229-v408';
    bd.appendChild(frame);bd.appendChild(bar);place();frame.addEventListener('load',()=>{W=frame.contentWindow;loadedFor=BK()?.structure?.()||null;});}
  const waitReady=async ms=>{const t0=performance.now();while(!(W&&W.__draft&&W.__draft.ready())&&performance.now()-t0<ms)await new Promise(r=>setTimeout(r,40));return !!(W&&W.__draft&&W.__draft.ready());};
  const textOf=html=>{const t=document.createElement('template');t.innerHTML=html||'';return t.content.textContent||'';};
  const key=s=>String(s||'').replace(/[\u00AD\u200B-\u200D\uFEFF]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  // words written in the draft go to the book (the editor keeps the whole book)
  function save(){clearTimeout(saveT);if(!W?.__draft?.changed?.())return Promise.resolve(false);let secs=null;try{secs=W.__draft.sections();}catch(err){console.warn('draft save',err);return Promise.resolve(false);}
    const f=document.getElementById('v35SheetFrame');if(!f?.contentWindow||!secs)return Promise.resolve(false);
    return new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;removeEventListener('message',hear);try{if(v){W.__draft.saved();dirty=true;}}catch(_){}res(v);};
      const hear=e=>{if(e.data?.type==='OCHERKI_DRAFT_SAVED')setTimeout(()=>{loadedFor=BK()?.structure?.()||loadedFor;fin(true);},30);};addEventListener('message',hear);
      try{f.contentWindow.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',action:'draftReplace',sections:secs},'*');}catch(_){fin(false);}setTimeout(()=>fin(false),4000);});}
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OC_DRAFT'||e.source!==W)return;if(d.ev==='state'&&on){clearTimeout(saveT);saveT=setTimeout(()=>{if(on&&!busy)save();},1800);}});
  // the spread stands scaled (CSS `scale`), and a transform moves it in its own scaled measure: the move is divided by that scale
  const kOf=el=>{const v=getComputedStyle(el).scale;const k=v&&v!=='none'?parseFloat(v):1;return k>0?k:1;};
  const plates=()=>[...document.querySelectorAll('.bk-board .bk-keys,.bk-board .bk-vars,.bk-board .bk-notes')].filter(e=>!e.hidden);
  const stop=()=>{anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];};
  async function toDraft(){if(on||busy||!bookOpen())return;const st=D().state?.()||{};if(st.busy||st.flipping)return;busy=true;make();T.t0=performance.now();
    try{if(!await waitReady(6000)){busy=false;return;}
      T.ready=performance.now()-T.t0;const s=BK()?.structure?.();T.reload=0;if(s&&s!==loadedFor){const a=performance.now();W.__draft.reload(s.sections||[]);loadedFor=s;T.reload=performance.now()-a;}
      let txt='';try{const sp=(BK().spreadLite||BK().spread).call(BK(),D().cur());txt=textOf(sp?.left)+' '+textOf(sp?.right);}catch(_){}{const a=performance.now();W.__draft.goText(txt);T.go=performance.now()-a;}
      const r=place();if(!r){busy=false;return;}const iw=r.iw,inX=-(r.right-CURT+24),outX=(iw-CURT)-r.left+24;
      H.classList.add('dk-on','dk-move');stop();shift=outX;T.start=performance.now()-T.t0;
      anims.push(...[spreadEl(),strip()].filter(Boolean).map(el=>el.animate([{transform:'translateX(0)'},{transform:`translateX(${outX/kOf(el)}px)`}],{duration:DUR,easing:EASE,fill:'forwards'})));
      anims.push(...plates().map(el=>el.animate([{opacity:1},{opacity:0}],{duration:260,easing:'ease-out',fill:'forwards'})));
      frame.animate([{transform:`translateX(${inX}px)`},{transform:'translateX(0)'}],{duration:DUR,easing:EASE});
      bar.animate([{opacity:0},{opacity:0,offset:.45},{opacity:1}],{duration:DUR,easing:'ease-out'});
      await new Promise(r=>setTimeout(r,DUR));on=true;H.classList.remove('dk-move');try{frame.focus();W.__draft.focus();}catch(_){}
    }catch(err){console.warn('draft open',err);H.classList.remove('dk-on','dk-move');stop();on=false;}busy=false;}
  async function toBook(instant){if(!on||busy)return;busy=true;let changed=false,k='';T.b0=performance.now();
    try{k=W.__draft.caretText();if(prep)await prep;await save();changed=dirty;dirty=false;T.save=performance.now()-T.b0;}catch(err){console.warn('draft back',err);}
    if(instant){on=false;stop();shift=0;H.classList.remove('dk-on','dk-move');busy=false;return;}
    let at=D().cur();try{const n=changed?BK().ready():(D().state?.().n||0);
      if(k){const tries=[k.slice(0,40),k.slice(0,22)];outer:for(const q of tries){if(q.length<8)continue;for(let i=0;i<n;i++){let t='';try{const sp=(BK().spreadLite||BK().spread).call(BK(),i);t=key(textOf(sp?.left)+' '+textOf(sp?.right));}catch(_){}if(t.includes(q)){at=i;break outer;}}}}
      {const a=performance.now();D().jump(at,changed);T.jump=performance.now()-a;}}catch(err){console.warn('draft → book',err);}T.bstart=performance.now()-T.b0;
    const r=place();const iw=r?r.iw:innerWidth,inX=r?-(r.right-CURT+24):-900,outX=r?(iw-CURT)-r.left+24:900;
    H.classList.add('dk-move');H.classList.remove('dk-on');
    const back=[spreadEl(),strip()].filter(Boolean).map(el=>el.animate([{transform:`translateX(${outX/kOf(el)}px)`},{transform:'translateX(0)'}],{duration:DUR,easing:EASE}));stop();
    shift=0;plates().forEach(el=>el.animate([{opacity:0},{opacity:0,offset:.5},{opacity:1}],{duration:DUR,easing:'ease-out'}));
    frame.animate([{transform:'translateX(0)'},{transform:`translateX(${inX}px)`}],{duration:DUR,easing:EASE});
    bar.animate([{opacity:1},{opacity:0,offset:.5},{opacity:0}],{duration:DUR,easing:'ease-out'});
    await new Promise(r=>setTimeout(r,DUR));back.forEach(a=>{try{a.cancel();}catch(_){}});on=false;H.classList.remove('dk-move');busy=false;}
  tabL.addEventListener('click',()=>toDraft());tabR.addEventListener('click',()=>toBook(false));
  /* the hand on its way to «Дизайн»: the words go to the book and the book is laid out now, so that the press finds it ready */
  tabR.addEventListener('pointerenter',()=>{if(!on||busy||prep)return;prep=(async()=>{try{await save();if(dirty)BK().ready();}catch(_){}})().finally(()=>{prep=null;});});
  // the tags at the medallion turn the draft while it is out (‹ 3 из 12 ›, «главы ▾»)
  const nav={state:()=>({n:W?.__draft?.n?.()||0,busy:false,flipping:!!W?.__draft?.busy?.()}),cur:()=>W?.__draft?.cur?.()||0,turn:d=>W?.__draft?.turn?.(d),turnTo:i=>W?.__draft?.turnTo?.(i),chapters:()=>W?.__draft?.chapters?.()||[]};
  window.OC_NAV=()=>on?nav:null;
  // the tongues show only while the book stands open; leaving «Листаю» from the draft takes its words along
  let pre=0;(function loop(){try{const open=bookOpen();if(!open&&on)toBook(true);
      const showL=open&&!on&&!busy&&!H.classList.contains('dk-move'),showR=open&&on&&!busy;tabL.classList.toggle('on',showL);tabR.classList.toggle('on',showR);
      if(open&&!frame){if(!pre)pre=performance.now();else if(performance.now()-pre>1800){(window.requestIdleCallback||setTimeout)(make,{timeout:1500});pre=Infinity;}}
      if(on||busy)place();
      if(open){const sp=spreadEl();if(sp){const r=sp.getBoundingClientRect(),y=Math.round(r.top+r.height/2)+'px';if(tabL.style.top!==y){tabL.style.top=y;tabR.style.top=y;}}}}catch(_){}
    setTimeout(loop,on||busy?120:400);})();
})();
