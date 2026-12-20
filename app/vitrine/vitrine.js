/* «Витрина» — новый вид мастерской (сборка 1): рама и паспарту, ключи на нитках, медальон, бирки, часы.
   Старые ключи (.oct) и полоса редактора (.wc) остаются под ним и делают работу: новые кнопки нажимают их. */
(()=>{
  const H=document.documentElement;if(!H.classList.contains('vt'))return;
  const $=(s,r=document)=>r.querySelector(s);
  const mk=(tag,cls,html,par)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(par)par.appendChild(e);return e;};
  const IC={
    write:'<path d="M5 19l1.2-4.2L16.5 4.5a2 2 0 0 1 2.9 2.9L9.1 17.8z"/><path d="M14.8 6.2l3 3"/><path d="M5 19h14"/>',
    manuscript:'<path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14.5 3.5V8H19"/><path d="M9.8 11.5h6.4M9.8 14.5h6.4M9.8 17.5h4"/>',
    book:'<path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5z"/><path d="M12 6.5v13"/>',
    archive:'<rect x="3.5" y="5" width="17" height="4.5" rx="1"/><path d="M5 9.5v9.5h14V9.5"/><path d="M10 13h4"/>',
    shelf:'<path d="M4.5 4.5h3.5v15H4.5zM9.5 4.5H13v15H9.5z"/><path d="M14.6 5.6l3.3-.9 3.1 14.1-3.3.8z"/><path d="M4.5 8h3.5M9.5 8H13"/>',
    more:'<circle cx="6" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="18" cy="12" r="1.1"/>'};
  const KEYS=[['write','Писать',-550],['manuscript','Рукопись',-445],['book','Книга',-340],['archive','Архив семьи',340],['shelf','Мои книги',445],['more','Ещё',550]];
  const IN_TOP=27; // the top edge of the window in the mat

  // ——— which screen is open: the old keys know (their glowing key) ———
  const modeNow=()=>{const g=$('.oct .row .k.glow[data-k]:not([data-k="more"])')||$('.oct .k.glow[data-k="logo"]');const k=g?.dataset.k;
    if(H.classList.contains('bk-on'))return 'book';if($('.shell')?.classList.contains('is-manuscript'))return 'manuscript';
    return k==='logo'?'write':(k||'write');};

  // ——— the frame ———
  const frame=mk('div',null,'<div class="hole"></div><div class="line"></div><div class="leg"><b>Евстафиади</b><i>ИСТОРИЯ СЕМЬИ</i></div>');frame.id='vtFrame';
  // the window's own soft shadow lies on the desk, under the sheets
  const putVig=()=>{const d=$('.desk-day');if(d&&!d.querySelector('.vt-vig'))mk('div','vt-vig',null,d);};

  // ——— the top ———
  const top=mk('div');top.id='vtTop';
  const th=(x,y0,y1)=>{const t=mk('i','th',null,top);t.style.cssText=`left:${x};top:${y0}px;height:${y1-y0}px`;return t;};
  const keyEls={};
  for(const [k,lab,dx] of KEYS){
    const x=`calc(50% + ${dx}px)`;
    const t=mk('i','th',null,top);t.style.cssText=`left:${x};top:${IN_TOP}px;height:${42-IN_TOP}px`;
    const b=mk('button','vk','<svg viewBox="0 0 24 24">'+IC[k]+'</svg>',top);b.type='button';b.dataset.k=k;b.setAttribute('aria-label',lab);b.style.left=x;
    const l=mk('span','lab',lab,top);l.dataset.k=k;l.style.left=x;keyEls[k]=b;}
  // the medallion hangs from a small ring on its own thread
  {const t=mk('i','th',null,top);t.style.cssText=`left:50%;top:${IN_TOP}px;height:13px`;
   const r=mk('i','ring',null,top);r.style.left='50%';
   const R=46.5,M=56;const arc=id=>`<svg width="112" height="112"><defs><path id="${id}" d="M${M-R},${M} A${R},${R} 0 0 0 ${M+R},${M}"/></defs><text text-anchor="middle"><textPath href="#${id}" startOffset="50%">ОЧЕРКИ ЖИЗНИ</textPath></text></svg>`;
   const m=mk('div','med',`<div class="f fl"><div class="rg"></div><img alt="" src="assets/vitrine/logo-green.svg">${arc('vtArcL')}</div>`
     +`<div class="f fd"><div class="gloss"></div><div class="rg"></div><img alt="" src="assets/vitrine/logo-white.svg">${arc('vtArcD')}</div>`,top);
   m.style.left='50%';m.setAttribute('role','button');m.setAttribute('aria-label','Очерки жизни — к листу');
   m.querySelector('.fl text').setAttribute('fill','#173A2B');m.querySelector('.fd text').setAttribute('fill','#FBF6EA');}
  // two tags beside it: the sheet before, and the chapters
  const tagL=mk('div','tag','<span class="ar">‹</span><span class="tx">лист</span>',top);tagL.style.left='calc(50% - 140px)';tagL.dataset.t='back';
  const tagR=mk('div','tag','<span class="tx">главы</span><span class="ar">›</span>',top);tagR.style.left='calc(50% + 140px)';tagR.dataset.t='chapters';
  th('calc(50% - 140px)',IN_TOP,88);th('calc(50% + 140px)',IN_TOP,88);

  // ——— what the new keys do: the old ones do it ———
  const oldKey=k=>$(`.oct button.k[data-k="${k}"]`);
  top.addEventListener('click',e=>{
    const b=e.target.closest('.vk,.lab,.med,.tag');if(!b)return;e.stopPropagation();
    if(b.classList.contains('med')){oldKey('logo')?.click();return;}
    if(b.classList.contains('tag')){
      if(b.dataset.t==='back'){const f=$('#v35SheetFrame');try{f.contentDocument.getElementById('backBtn')?.click();}catch(_){}}
      else $('.wc.wc-w .ch-pick')?.click();
      return;}
    const k=b.dataset.k;if(k==='more'){showMore(!moreOn);return;}
    oldKey(k)?.click();});

  // ——— the sheet number on the left tag: the sheet the arrow goes to ———
  const sheetInfo=()=>{try{const w=$('#v35SheetFrame')?.contentWindow;if(!w||!w.currentPages)return null;return {n:w.currentPages().length,i:w.currentPageIndex()};}catch(_){return null;}};

  // ——— the sheet: under the medallion, above the bottom of the window; light paper, no window light on it ———
  const SHEET_TOP=172,SHEET_GAP=74;
  const IFR_CSS='.lt,.lt-dm{display:none!important}'
    +'html.vtf .sheet.active,html.vtf .sheet.active.oc-can-photo{background:#FBF8F1!important;background-image:none!important}'
    +'html.vtf .sheet.ghost{background:#F2EDE3!important;background-image:none!important}'
    +'html.vtf .sheet-stack{translate:0 var(--vt-dy,0px)}'
    +'#activeSheet .paper>.vt-tl{all:unset;position:absolute;bottom:17px;width:22px;height:22px;color:#4a3628;cursor:pointer;z-index:4;display:grid;place-items:center;opacity:.9;transition:opacity .3s}'
    +'#activeSheet .paper>.vt-tl:hover{opacity:1}#activeSheet .paper>.vt-tl svg{width:100%;height:100%;display:block;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}'
    +'#activeSheet .paper>.vt-tl.mic{left:97px}#activeSheet .paper>.vt-tl.aa{left:131px}'
    +'#activeSheet .paper .footer .ns-book{margin-left:110px}'
    +'html.vtf #textMenu.popover{left:112px!important;right:auto!important;top:auto!important;bottom:50px!important;transform-origin:20px 100%!important;background:#F7F3EB!important;border:1px solid rgba(23,58,43,.55)!important;box-shadow:0 14px 34px rgba(20,40,30,.22)!important}'
    +'html.vtf #textMenu.popover *{color:#22332b!important}html.vtf #textMenu.popover .sz-cap{color:rgba(34,51,43,.6)!important}'
    +'html.vtf #textMenu button.is-on{background:rgba(23,58,43,.08)!important;box-shadow:inset 3px 0 0 #173A2B!important}';
  // the scale of the whole vitrine on big screens (the old desk grows with the screen; the vitrine grows with it)
  const VS=()=>Math.max(1,Math.min(2,innerWidth/1600,innerHeight/900));const setVS=()=>H.style.setProperty('--vs',VS().toFixed(3));setVS();addEventListener('resize',setVS);
  const fitSheet=()=>{const wrap=$('#editorPaperWrap'),st=$('#editorStage'),f=$('#v35SheetFrame');if(!wrap||!st||!f)return;
    const on=H.dataset.vtm==='write';
    if(!on){if(wrap.dataset.vt){['top','height','width'].forEach(k=>wrap.style.removeProperty(k));delete wrap.dataset.vt;}}
    else{const sr=st.getBoundingClientRect();const vs=VS(),h=Math.max(380,Math.round(innerHeight-SHEET_GAP*vs-SHEET_TOP*vs)),w=Math.min(540*vs,Math.round(h*.783));const tp=Math.round((SHEET_TOP*vs-sr.top)*.4);const k=tp+','+h+','+w;if(wrap.dataset.vt!==k){wrap.dataset.vt=k;wrap.style.setProperty('top',tp+'px','important');wrap.style.setProperty('height',h+'px','important');wrap.style.setProperty('width',w+'px','important');}}
    let d;try{d=f.contentDocument;}catch(_){return;}if(!d||!d.head)return;
    if(!d.getElementById('vtIfr')){const s=d.createElement('style');s.id='vtIfr';s.textContent=IFR_CSS;d.head.appendChild(s);}
    d.documentElement.classList.toggle('vtf',true);
    // the microphone and the letters' size lie on the sheet itself, beside the camera
    {const pp=d.querySelector('#activeSheet>.paper');if(pp&&!pp.querySelector(':scope>.vt-tl')){
      for(const [c,id,lab] of [['mic','voiceBtn','Говорить вместо печати'],['aa','textBtn','Шрифт и размер']]){
        const b=d.createElement('button');b.type='button';b.className='vt-tl '+c;b.setAttribute('aria-label',lab);b.title=lab;
        b.innerHTML='<svg viewBox="0 0 24 24">'+(c==='mic'?'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>':'<path d="M3 18l5-12 5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>')+'</svg>';b.addEventListener('click',e=>{e.stopPropagation();d.getElementById(id)?.click();});pp.appendChild(b);}}}
    const fr=f.getBoundingClientRect(),a=d.getElementById('activeSheet');if(!a)return;
    const cur=parseFloat(d.documentElement.style.getPropertyValue('--vt-dy'))||0;
    const want=on?Math.round(SHEET_TOP*VS()-(fr.top+a.getBoundingClientRect().top-cur)):0;
    if(want!==cur)d.documentElement.style.setProperty('--vt-dy',want+'px');};

  // ——— the clock ———
  const clock=mk('div',null,'<i class="pend"></i><div class="disc"></div><i class="hd h"></i><i class="hd m"></i><i class="pv"></i>');clock.id='vtClock';
  const tick=()=>{const d=new Date(),m=d.getMinutes()+d.getSeconds()/60,h=(d.getHours()%12)+m/60;
    clock.querySelector('.h').style.transform=`rotate(${h*30-90}deg)`;clock.querySelector('.m').style.transform=`rotate(${m*6-90}deg)`;};

  // ——— Г: the logo lights up in the evening (17:30→18:30) and goes out in the morning (6:30→7:30) ———
  const litNow=()=>{const d=new Date(),t=d.getHours()*60+d.getMinutes();
    if(t>=18*60+30||t<6*60+30)return 1;if(t>=17*60+30)return (t-(17*60+30))/60;if(t<7*60+30)return 1-(t-(6*60+30))/60;return 0;};
  const glow=()=>{const m=top.querySelector('.med');if(!m)return;const v=litNow();m.style.setProperty('--vt-lit',v.toFixed(3));m.classList.toggle('lit',v>0);};

  // ——— keep the new keys in step with the screen ———
  let lastSync='';
  const sync=()=>{const md=modeNow();if(H.dataset.vtm!==md)H.dataset.vtm=md;fitSheet();
    const more=moreOn;
    for(const k in keyEls)keyEls[k].classList.toggle('on',k==='more'?more:k===md);
    const si=sheetInfo();const lab=tagL.querySelector('.tx');
    if(si&&si.n>1){const to=((si.i-1+si.n)%si.n)+1;const s='лист '+to;if(lab.textContent!==s)lab.textContent=s;tagL.classList.remove('off');}
    else tagL.classList.add('off');
    const key=md+more;if(key!==lastSync){lastSync=key;}};

  // ——— «Ещё»: a list that drops on a thread from the key ———
  const MI={
    music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3" style="fill:none"/><circle cx="17" cy="16" r="3" style="fill:none"/>',
    view:'<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M11 4v16M11 11h9"/>',
    big:'<path d="M3 18l5-12 5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>',
    tour:'<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2l-1.8 4.8-4.8 1.8 1.8-4.8z"/>',
    mail:'<rect x="3.5" y="6" width="17" height="12" rx="1.2"/><path d="M4 7l8 6 8-6"/>',
    letter:'<path d="M3.5 10.5L12 4l8.5 6.5V19h-17z"/><path d="M3.5 10.5L12 15l8.5-4.5"/>',
    file:'<path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14.5 3.5V8H19"/><path d="M9.8 12.5h6.4M9.8 15.5h6.4"/>'};
  const sv=d=>'<svg viewBox="0 0 24 24">'+d+'</svg>';
  const more=mk('div','vt-more',
    `<i class="mth"></i><div class="box"><div class="in">`
    +`<div class="row mus" data-m="music"><span class="ic">${sv(MI.music)}</span><b>Музыка</b><span class="tr"><button type="button" data-t="back" aria-label="Предыдущая">‹</button><button type="button" data-t="play" class="pl" aria-label="Играть или пауза"><svg viewBox="0 0 24 24"><path class="p1" d="M9 6.5v11l9-5.5z"/><path class="p2" d="M8.5 6h2.6v12H8.5zM13 6h2.6v12H13z"/></svg></button><button type="button" data-t="next" aria-label="Следующая">›</button></span></div>`
    +[['view','Вид мастерской'],['big','Крупно'],['tour','Знакомство'],['mail','Написать'],['letter','Письмо'],['file','Файл книги']].map(([k,l])=>`<div class="row" data-m="${k}" role="button" tabindex="0"><span class="ic">${sv(MI[k])}</span><b>${l}</b></div>`).join('')
    +`</div></div>`);
  let moreOn=false;
  const musicOn=()=>/pause|❚|stop|пауза/i.test(document.getElementById('transportPlayBtn')?.getAttribute('aria-label')||'')||document.getElementById('musicBtn')?.getAttribute('aria-expanded')==='true';
  const showMore=on=>{moreOn=on;more.classList.toggle('on',on);more.querySelector('.mus').classList.toggle('playing',musicOn());sync();};
  more.addEventListener('click',e=>{e.stopPropagation();const click=id=>document.getElementById(id)?.click();
    const t=e.target.closest('[data-t]');
    if(t){const k=t.dataset.t;
      if(k==='play'){if(document.getElementById('musicBtn')?.getAttribute('aria-expanded')!=='true'){click('musicBtn');setTimeout(()=>click('transportPlayBtn'),120);}else click('transportPlayBtn');}
      else click(k==='back'?'transportBackBtn':'transportNextBtn');
      setTimeout(()=>more.querySelector('.mus').classList.toggle('playing',musicOn()),300);return;}
    const r=e.target.closest('.row[data-m]');if(!r||r.dataset.m==='music')return;const m=r.dataset.m;showMore(false);
    if(m==='view')openView();
    else if(m==='big')click('largeUiKey');
    else if(m==='mail')click('contactBtn');
    else if(m==='letter')window.OCHERKI_PAPER?.letter?.();
    else if(m==='file')window.OcherkiBookcase?.open?.();
    else if(m==='tour'){const md=H.dataset.vtm;window.OCHERKI_TOUR?.start?.(md==='manuscript'?'manuscript':md==='book'?'book':'write',true);}});
  addEventListener('click',e=>{if(moreOn&&!more.contains(e.target)&&!e.target.closest('#vtTop .vk[data-k="more"]'))showMore(false);});
  addEventListener('keydown',e=>{if(e.key==='Escape'){if(moreOn)showMore(false);if(view.classList.contains('on'))closeView();}});

  // ——— «Вид мастерской»: three views, chosen once and kept ———
  const VIEWS=[['b','Зелёная рама'],['v','Светлая'],['g','Тёмная']];
  const mini=v=>`<span class="mini m-${v}"><i class="mat"></i><i class="inn"></i><i class="sh"></i><i class="md"></i><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="k k4"></i><i class="k k5"></i><i class="k k6"></i><i class="pl"></i><i class="pr"></i></span>`;
  const view=mk('div','vt-modal vt-view',`<div class="card"><div class="f1"><div class="f2">`
    +`<h3>ВИД МАСТЕРСКОЙ</h3><i class="rule"></i><p>Выберите, как будет выглядеть ваша мастерская.<br>Поменять можно в любой момент: «Ещё» → «Вид мастерской».</p>`
    +`<div class="opts">${VIEWS.map(([v,l])=>`<button type="button" class="opt" data-v="${v}">${mini(v)}<b>${l}</b><em>выбрано</em></button>`).join('')}</div>`
    +`<button type="button" class="ok">Готово</button></div></div></div>`);
  const markView=()=>view.querySelectorAll('.opt').forEach(o=>o.classList.toggle('on',o.dataset.v===H.dataset.vt));
  function openView(){markView();view.classList.add('on');}
  function closeView(){view.classList.remove('on');try{localStorage.setItem('ocVitrineSeen','1');}catch(_){}}
  view.addEventListener('click',e=>{const o=e.target.closest('.opt');if(o){window.OCHERKI_VITRINE.setView(o.dataset.v);markView();return;}
    if(e.target.closest('.ok')||e.target===view)closeView();});

  const boot=()=>{document.body.appendChild(frame);document.body.appendChild(top);document.body.appendChild(clock);document.body.appendChild(more);document.body.appendChild(view);putVig();tick();glow();sync();
    setInterval(()=>{tick();glow();},20000);setInterval(sync,400);
    // the light stays day: the views are chosen by the person, not by the hour
    try{if(window.OCHERKI_LIGHT?.()!=='day')window.OCHERKI_SET_LIGHT?.('day');}catch(_){}};
  if(document.body)boot();else addEventListener('DOMContentLoaded',boot);

  // ——— the entry ———
  // full (once a day): the blurred faces, the logo, the verse line by line, two buttons; then the photo melts into the vitrine, the
  // medallion drops and swings, the keys drop from under the mat (from the middle outwards), the clock comes and its hands run to the
  // hour, and the sheet comes last. Otherwise the short one (~1.2 s). A press skips. The first time, «Вид мастерской» is offered.
  const anims=[];const A=(el,kf,o)=>{if(!el)return;try{const a=el.animate(kf,Object.assign({fill:'backwards'},o));anims.push(a);return a;}catch(_){}};
  const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
  function assemble(fast){
    const k=fast?.45:1,T0=fast?0:500;
    try{localStorage.setItem('ocVtDay',dayKey());}catch(_){}
    H.classList.add('vt-clip');H.classList.remove('vt-pre');
    const med=$('.med',top),ring=$('.ring',top),mth=[...top.querySelectorAll('.th')].find(t=>t.style.left==='50%');
    // the medallion: from behind the mat's top edge, down on its thread, a swing that settles
    [mth,ring].forEach(e=>A(e,[{opacity:0},{opacity:1}],{duration:300*k,delay:T0}));
    A(med,[{opacity:0,translate:'0px -150px',rotate:'0deg'},{opacity:1,offset:.25},{translate:'0px 8px',rotate:'4deg',offset:.45},{translate:'0px -3px',rotate:'-3deg',offset:.62},{translate:'0px 1px',rotate:'1.6deg',offset:.78},{translate:'0px 0px',rotate:'-.6deg',offset:.9},{opacity:1,translate:'0px 0px',rotate:'0deg'}],{duration:1700*k,delay:T0,easing:'cubic-bezier(.3,.6,.4,1)'});
    // the keys and the tags: from the middle outwards, each from under the mat
    const mid=innerWidth/2,items=[];
    top.querySelectorAll('.vk,.tag').forEach(e=>{const r=e.getBoundingClientRect();items.push({e,d:Math.abs(r.left+r.width/2-mid)});});
    items.sort((a,b)=>a.d-b.d).forEach(({e},i)=>{const dl=T0+(fast?150:800)+i*(fast?40:110),x=e.style.left;
      const lab=e.classList.contains('vk')?top.querySelector('.lab[data-k="'+e.dataset.k+'"]'):null;
      const thr=[...top.querySelectorAll('.th')].find(t=>t.style.left===x);
      A(e,[{translate:'0px -120px'},{translate:'0px 6px',offset:.5},{translate:'0px -2px',offset:.7},{translate:'0px 0px',offset:.86},{translate:'0px 0px'}],{duration:1300*k,delay:dl,easing:'cubic-bezier(.3,.6,.4,1)'});
      if(thr)A(thr,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:500*k,delay:dl,easing:'ease-out'});
      if(lab)A(lab,[{opacity:0},{opacity:1}],{duration:500*k,delay:dl+700*k});});
    // the clock: it comes, the hands run from noon to the hour, then the pendulum starts
    const cd=T0+(fast?350:2000);
    [...clock.children].forEach(e=>A(e,[{opacity:0},{opacity:1}],{duration:700*k,delay:cd}));
    clock.querySelectorAll('.hd').forEach(h=>{const m=/rotate\(([-\d.]+)deg\)/.exec(h.style.transform||'');const deg=m?+m[1]:0;A(h,[{rotate:(-deg-90)+'deg'},{rotate:'0deg'}],{duration:1500*k,delay:cd+200,easing:'cubic-bezier(.4,0,.2,1)',composite:'add'});});
    const pend=$('.pend',clock);if(pend){pend.style.animationPlayState='paused';setTimeout(()=>{pend.style.animationPlayState='';},cd+1500*k);}
    // the sheet and the plates: the old desk's own coming (its plates drop, its sheets slide out)
    setTimeout(()=>{H.classList.remove('oc-sw-hold');window.__ocSwEnd=performance.now();(window.__ocBringIn||(()=>H.classList.add('oc-shown')))();},T0+(fast?200:1500));
    setTimeout(()=>{H.classList.remove('vt-full','vt-quick','vt-clip');let seen=false;try{seen=localStorage.getItem('ocVitrineSeen')==='1';}catch(_){}if(!seen)setTimeout(openView,fast?300:900);},T0+(fast?1400:4600));}
  function entry(){
    if(H.classList.contains('vt-quick')){/* the desk must be drawn first (its sheet came in as black tiles while it was still loading) */const t0=performance.now(),go=()=>(H.classList.contains('oc-desk')&&(H.classList.contains('oc-barready')||performance.now()-t0>7000))?setTimeout(()=>assemble(true),250):setTimeout(go,60);go();return;}
    if(!H.classList.contains('vt-full'))return;
    const st=mk('div',null,'<div class="vs-in"><div class="vs-ph"></div><div class="vs-dim"></div><div class="vs-c"><img class="vs-lg" alt="" src="assets/vitrine/logo-white.svg"><div class="vs-nm">ОЧЕРКИ ЖИЗНИ</div>'
      +'<div class="vs-q"><p>«Память — это тихая комната, где хранятся наши самые ценные дни.</p><p>Голоса близких, запах старых писем, запечатлённые мгновения…</p><p>Время уходит, но истории остаются. Давайте сохраним вашу.»</p></div>'
      +'<div class="vs-bt"><button type="button" class="vs-go">Продолжить книгу</button><button type="button" class="vs-nw">Начать новую книгу</button></div></div></div>');
    st.id='vtStart';document.body.appendChild(st);
    const ps=[...st.querySelectorAll('.vs-q p')],bt=$('.vs-bt',st),timers=[];let shown=false;
    const showAll=()=>{if(shown)return;shown=true;timers.forEach(clearTimeout);ps.forEach(p=>p.classList.add('on'));bt.classList.add('on');setTimeout(()=>$('.vs-go',st)?.focus({preventScroll:true}),400);};
    const start=()=>{st.classList.add('on');ps.forEach((p,i)=>timers.push(setTimeout(()=>p.classList.add('on'),1500+i*1700)));timers.push(setTimeout(showAll,1500+3*1700+300));};
    const wait=()=>H.classList.contains('oc-desk')?requestAnimationFrame(start):setTimeout(wait,60);wait();
    let left=false;
    const leave=nw=>{if(left)return;left=true;showAll();st.classList.add('out');
      A($('.vs-c',st),[{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -70px'}],{duration:900,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
      A($('.vs-in',st),[{opacity:1},{opacity:0}],{duration:1200,delay:250,easing:'ease-in-out',fill:'forwards'});
      setTimeout(()=>st.remove(),1600);assemble(false);
      if(nw)setTimeout(()=>{oldKey('shelf')?.click();setTimeout(()=>$('.sh-new [data-new]')?.click(),900);},5200);};
    st.addEventListener('click',e=>{const b=e.target.closest('button');if(b){leave(b.classList.contains('vs-nw'));return;}showAll();});
    addEventListener('keydown',e=>{if(left||!document.getElementById('vtStart'))return;if(e.key==='Escape'||e.key===' '){if(!shown)showAll();}},true);}
  // a press during the coming finishes it at once
  addEventListener('pointerdown',()=>{if(!document.getElementById('vtStart')&&anims.length){anims.splice(0).forEach(a=>{try{a.finish();}catch(_){}});}},true);
  if(document.body)entry();else addEventListener('DOMContentLoaded',entry);

  window.OCHERKI_VITRINE=Object.assign(window.OCHERKI_VITRINE||{},{
    view:()=>H.dataset.vt,
    setView(v){if(!/^[bvg]$/.test(v))return;H.dataset.vt=v;try{localStorage.setItem('ocVitrine',v);}catch(_){}glow();},
    sync,glow,openView});
})();
