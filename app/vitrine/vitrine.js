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
  const KEYS=[['write','Пишу',-550],['manuscript','Раскладываю',-445],['book','Листаю',-340],['archive','Архив семьи',340],['shelf','Мои книги',445],['more','Ещё',550]];
  const IN_TOP=60; // the top edge of the window in the mat (the mat: 60 at the sides and top, 96 at the bottom with the signature)

  // ——— which screen is open: the old keys know (their glowing key) ———
  const modeNow=()=>{const g=$('.oct .row .k.glow[data-k]:not([data-k="more"])')||$('.oct .k.glow[data-k="logo"]');const k=g?.dataset.k;
    /* v402: «Мои книги» is a screen of its own: its key is the lit one */if(H.classList.contains('bks-on'))return 'shelf';
    if(H.classList.contains('bk-on'))return 'book';if($('.shell')?.classList.contains('is-manuscript'))return 'manuscript';
    return k==='logo'?'write':(k||'write');};

  // ——— the frame ———
  const frame=mk('div',null,'<div class="win"><i class="sh"></i><i class="mo"></i></div><div class="vt-lamp l"><img class="of" alt="" src="assets/vitrine/lamp-off.webp?v=3"><img class="on" alt="" src="assets/vitrine/lamp-on.webp?v=3"><img class="nt" alt="" src="assets/vitrine/lamp-night.webp?v=1" loading="lazy"><i class="halo"></i></div><div class="vt-lamp r"><img class="of" alt="" src="assets/vitrine/lamp-off.webp?v=3"><img class="on" alt="" src="assets/vitrine/lamp-on.webp?v=3"><img class="nt" alt="" src="assets/vitrine/lamp-night.webp?v=1" loading="lazy"><i class="halo"></i></div><div class="hole"></div><div class="vt-brass"></div><div class="line"></div><div class="line l2"></div><div class="leg"><div class="vt-cut"><div class="vt-plq"><b>Евстафиади</b><i>ИСТОРИЯ СЕМЬИ</i></div></div></div>');frame.id='vtFrame';
  // the window's own soft shadow lies on the desk, under the sheets
  // ——— the window's light (strength 2): it lies still over the whole inside — field and sheets alike — under the mat; the sheets move
  // under it. Its colour follows the view (warm shade by day, cool moonlight in Г)
  {const P=[];for(let c=0;c<3;c++)for(let r=0;r<2;r++)P.push(`<rect x="${70+c*300}" y="${60+r*290}" width="280" height="270"/>`);
    const g=`<g filter="url(#b)" transform="matrix(1,0.22,-0.42,1,0,0)">${P.join('')}</g>`,f='<filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="14"/></filter>';
    const u=x=>"url(\"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1546 820" preserveAspectRatio="none">'+x+'</svg>')+"\")";
    const shade=u(`<defs>${f}<radialGradient id="r" cx="0.22" cy="0.3" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="m"><rect width="1546" height="820" fill="#fff"/><g fill="#000">${g}</g></mask></defs><rect width="1546" height="820" fill="url(#r)" mask="url(#m)"/>`);
    const panes=u(`<defs>${f}</defs><g fill="#fff">${g}</g>`);
    H.style.setProperty('--vt-win-sh',shade);H.style.setProperty('--vt-win-mo',panes);}
  // the stack's tabs lie under the desk's own layer (their clicks are passed down by the old desk), so the hand never reaches them
  // as :hover — the tab under the hand is found by its place
  {let raf=0,mx=-1,my=-1;const hv=()=>{raf=0;document.querySelectorAll('.ws-tabs button').forEach(b=>{const r=b.getBoundingClientRect();const on=r.width>0&&mx>=r.left&&mx<=r.right&&my>=r.top&&my<=r.bottom;if(b.classList.contains('vh')!==on)b.classList.toggle('vh',on);});};
    addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;if(!raf)raf=requestAnimationFrame(hv);},{passive:true});
    /* the hand going onto the sheet (another page) or off the window: no tab is under it */document.addEventListener('pointerout',e=>{const t=e.relatedTarget;if(!t||t.tagName==='IFRAME'){mx=my=-1;if(!raf)raf=requestAnimationFrame(hv);}});}
  const putVig=()=>{const d=$('.desk-day');if(d&&!d.querySelector('.vt-vig'))mk('div','vt-vig',null,d);};

  // ——— the top ———
  const top=mk('div');top.id='vtTop';
  // each thing hangs in its own hanger from the mat's top edge; the hanger is what drops and sways
  const hang=(x,cls)=>{const g=mk('div','hg '+cls,null,top);g.style.left=x;return g;};
  const thr=(g,h)=>{const t=mk('i','th',null,g);t.style.height=h+'px';return t;};
  const keyEls={};
  for(const [k,lab,dx] of KEYS){
    const g=hang(`calc(50% + ${dx}px)`,'hk');g.dataset.k=k;thr(g,15);
    const b=mk('button','vk','<svg viewBox="0 0 24 24">'+IC[k]+'</svg>',g);b.type='button';b.dataset.k=k;b.setAttribute('aria-label',lab);
    const l=mk('span','lab',lab,g);l.dataset.k=k;keyEls[k]=b;}
  // the medallion hangs from a small ring on its own thread
  {const g=hang('50%','hm');thr(g,13);mk('i','ring',null,g);
   /* v395: the author's sign whole (thick ring, the girl touching it top and bottom) on a glazed porcelain disc — white by day, bottle-green at night */
   const m=mk('div','med','<div class="f fl"><img alt="" src="assets/vitrine/logo-ring.svg"></div><div class="f fd"><img alt="" src="assets/vitrine/logo-ring.svg"></div>',g);
   m.setAttribute('role','button');m.setAttribute('aria-label','Очерки жизни — к листу');}
  // two tags beside it: the sheet before, and the chapters
  const gL=hang('calc(50% - 140px)','ht'),gR=hang('calc(50% + 140px)','ht');thr(gL,61);thr(gR,61);
  const tagL=mk('div','tag','<span class="ar">‹</span><span class="tx">лист</span>',gL);tagL.dataset.t='back';
  const tagR=mk('div','tag','<span class="tx">главы</span><span class="ar">›</span>',gR);tagR.dataset.t='chapters';

  // ——— the sway: the old hanging keys' small pendulum (keys.js) ———
  function sway(el,trig,k=1){if(!el||el._push)return;let a=0,v=0,raf=0,hov=false,lx=0;const G=.0105,D=.992,M=1.12*k;
    const apply=()=>{el.style.transform=a?`rotate(${a.toFixed(3)}deg)`:'';};
    const step=()=>{v+=-G*a;v*=D;a+=v;if(a>M){a=M;v*=-.14;}if(a<-M){a=-M;v*=-.14;}apply();if(!hov&&Math.abs(a)<.01&&Math.abs(v)<.002){a=0;v=0;apply();raf=0;return;}raf=requestAnimationFrame(step);};
    const push=(dir,amp)=>{v=v*.35+amp*k*dir*.72;if(!raf)raf=requestAnimationFrame(step);};
    el._push=push;
    (trig||[el]).forEach(t=>{if(!t)return;
      t.addEventListener('pointerenter',e=>{hov=true;const d=lx?(e.clientX>lx?1:-1):1;lx=e.clientX;push(d,.15);});
      t.addEventListener('click',e=>{hov=true;push(e.clientX>lx?1:-1,.18);});
      t.addEventListener('pointermove',e=>{hov=true;if(Math.abs(e.clientX-lx)>16){const d=e.clientX>lx?1:-1;lx=e.clientX;push(d,.11);}});
      t.addEventListener('pointerleave',()=>{hov=false;lx=0;if(!raf)raf=requestAnimationFrame(step);});});}
  top.querySelectorAll('.hg').forEach(g=>sway(g,[...g.querySelectorAll('.vk,.lab,.tag,.med')],g.classList.contains('hm')?.6:1));

  // ——— what the new keys do: the old ones do it ———
  const oldKey=k=>$(`.oct button.k[data-k="${k}"]`);
  top.addEventListener('click',e=>{
    const b=e.target.closest('.vk,.lab,.med,.tag');if(!b)return;e.stopPropagation();
    if(b.classList.contains('med')){oldKey('logo')?.click();return;}
    if(b.classList.contains('tag')){
      const md=H.dataset.vtm,ar=e.target.closest('.ar[data-d]');/* v399: the whole left or right half of the tag turns (only the little arrow did) */let dir=ar?+ar.dataset.d:0;if(!dir&&b.querySelector('.ar[data-d]')){const r=b.getBoundingClientRect();dir=e.clientX<r.left+r.width/2?-1:1;}
      if(md==='manuscript'){if(b.dataset.t==='back'&&dir)window.OCHERKI_MANUSCRIPT?.chStep?.(dir);return;}
      if(md==='book'){const d=window.OC_NAV?.()||window.OCHERKI_DESKBOOK;if(b.dataset.t==='back'){if(dir)d?.turn?.(dir);}else bkchToggle();return;}
      if(b.dataset.t==='back'){const f=$('#v35SheetFrame');try{f.contentDocument.getElementById('backBtn')?.click();}catch(_){}}
      else{const p=$('.oc-chpick');/* it was closed by this very press (the old list closes itself on any press outside it) */if(!(p&&p._closedAt&&performance.now()-p._closedAt<600))$('.wc.wc-w .ch-pick')?.click();}
      return;}
    const k=b.dataset.k;if(k==='more'){showMore(!moreOn);return;}
    oldKey(k)?.click();});

  // ——— the sheet number on the left tag: the sheet the arrow goes to ———
  const sheetInfo=()=>{try{const w=$('#v35SheetFrame')?.contentWindow;if(!w||!w.currentPages)return null;return {n:w.currentPages().length,i:w.currentPageIndex()};}catch(_){return null;}};

  // ——— the sheet: under the medallion, above the bottom of the window; light paper, no window light on it ———
  const SHEET_TOP=244,SHEET_GAP=192;/* v359: air — 50 under the medallion, 60 over the mat */
  // the scale of the whole vitrine on big screens (the old desk grows with the screen; the vitrine grows with it)
  // the sheet: as on the old desk it keeps a sheet's proportion and grows with the screen (to 900 px wide); on a low screen it is
  // a little wider than a sheet, as before; it stands in the middle of the room under the medallion
  const sheetBox=()=>{const avail=Math.max(380,innerHeight-SHEET_TOP-SHEET_GAP);let h=avail,w=Math.round(h*.707);
    if(w<540)w=Math.min(540,Math.round(h*.826));if(w>1100){w=1100;h=Math.round(1100/.707);}
    return {w,h,t:SHEET_TOP+Math.max(0,Math.round((avail-h)/2))};};
  const fitSheet=()=>{const wrap=$('#editorPaperWrap'),st=$('#editorStage'),f=$('#v35SheetFrame');if(!wrap||!st||!f)return;
    const on=H.dataset.vtm==='write';
    if(!on){if(wrap.dataset.vt){['top','height','width'].forEach(k=>wrap.style.removeProperty(k));delete wrap.dataset.vt;}}
    else{const sr=st.getBoundingClientRect();/* v382: measured where the stage stands, not where its entry movement carries it (the sheet was re-placed at every frame of its rise: it «looked for its place» in steps) */const ty=parseFloat(String(getComputedStyle(st).translate||'').split(' ')[1])||0;const g=sheetBox(),h=g.h,w=g.w;const tp=Math.round((g.t-(sr.top-ty))*.4);const k=tp+','+h+','+w;if(wrap.dataset.vt!==k){wrap.dataset.vt=k;wrap.style.setProperty('top',tp+'px','important');wrap.style.setProperty('height',h+'px','important');wrap.style.setProperty('width',w+'px','important');}}
    let d;try{d=f.contentDocument;}catch(_){return;}if(!d||!d.head)return;
    if(!d.querySelector('link[href*="vitrine-sheet.css"]')){const l=d.createElement('link');l.rel='stylesheet';l.href='app/vitrine/vitrine-sheet.css?v=20261229-v411';d.head.appendChild(l);}
    d.documentElement.classList.toggle('vtf',true);
    // the microphone and the letters' size lie on the sheet itself, beside the camera
    {const pp=d.querySelector('#activeSheet>.paper');if(pp&&!pp.querySelector(':scope>.vt-tl')){
      for(const [c,id,lab] of [['mic','voiceBtn','Говорить вместо печати'],['fn','','Пояснение к слову'],['aa','textBtn','Шрифт и размер']]){
        const b=d.createElement('button');b.type='button';b.className='vt-tl '+c;b.setAttribute('aria-label',lab);b.title=lab;
        b.innerHTML=c==='fn'?'<b>¹</b>':'<svg viewBox="0 0 24 24">'+(c==='mic'?'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>':'<path d="M3 18l5-12 5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>')+'</svg>';b.addEventListener('click',e=>{e.stopPropagation();if(c==='fn'){/* v357: «пояснение» — the next word pressed gets the number; a quiet line on the sheet says what to do (or why not here) */const o=f.contentWindow?.OC_SHEET;const on=!b.classList.contains('on');
          const say=(t,ms)=>{let w=pp.querySelector(':scope>.vt-say');if(!w){w=d.createElement('div');w.className='vt-say';pp.appendChild(w);}w.textContent=t;w.classList.add('on');clearTimeout(w._t);if(ms)w._t=setTimeout(()=>w.classList.remove('on'),ms);};
          const off=()=>{b.classList.remove('on');pp.querySelector(':scope>.vt-say')?.classList.remove('on');};
          if(!on){o?.fnPick?.(false);off();return;}
          if(o?.fnPick?.(true,off)===false){say('Пояснение ставится в тексте главы или эпизода',3200);return;}
          b.classList.add('on');say('Нажмите на слово, к которому нужно пояснение · Esc — отмена');return;}d.getElementById(id)?.click();});pp.appendChild(b);if(c==='fn')continue;
        /* it shows that it is listening (or that its menu is open) */const src=d.getElementById(c==='mic'?'voiceBtn':'textMenu');if(src)new MutationObserver(()=>b.classList.toggle('on',src.classList.contains(c==='mic'?'is-listening':'open'))).observe(src,{attributes:true,attributeFilter:['class']});}}}
    const fr=f.getBoundingClientRect(),a=d.getElementById('activeSheet');if(!a)return;
    // the one shadow under the sheet lies on the sheet's own box (not while a turn runs)
    {const st=a.parentElement;if(st&&!d.querySelector('.section-scroll-viewport')&&a.offsetParent===st){const v=[a.offsetLeft,a.offsetTop,a.offsetWidth,a.offsetHeight].join(',');if(st.dataset.vtb!==v){st.dataset.vtb=v;const [l,t,w,h]=v.split(',');st.style.setProperty('--vtL',l+'px');st.style.setProperty('--vtT',t+'px');st.style.setProperty('--vtW',w+'px');st.style.setProperty('--vtH',h+'px');}}}
    // the shadow under the sheet goes on below the page's frame (the frame cut it off in a straight line): the same shadow, laid
    // outside on the sheet's place, shows only below the frame's edge
    {let sd=wrap.querySelector(':scope>.vt-shd');if(!sd){sd=mk('div','vt-shd');wrap.insertBefore(sd,wrap.firstChild);}
      const sb=a.getBoundingClientRect(),wr=wrap.getBoundingClientRect(),show=on&&!d.querySelector('.section-scroll-viewport')&&sb.width>50;
      if(show){const L=Math.round(fr.left+sb.left-wr.left),T=Math.round(fr.top+sb.top-wr.top),cut=Math.max(0,Math.round(fr.bottom-(fr.top+sb.top))),v=[L,T,Math.round(sb.width),Math.round(sb.height),cut].join(',');
        if(sd.dataset.v!==v){sd.dataset.v=v;Object.assign(sd.style,{left:L+'px',top:T+'px',width:Math.round(sb.width)+'px',height:Math.round(sb.height)+'px',clipPath:`inset(${cut}px -200px -200px -200px)`});}}
      sd.classList.toggle('on',show);}
    const cur=parseFloat(d.documentElement.style.getPropertyValue('--vt-dy'))||0;
    /* v339: to a hundredth of a pixel — whole pixels made the sheet tremble while its frame slid in */
    /* v375: while the sheet rises into place at the start it is not held to its place (it would be pulled back every frame and tremble) */if(H.classList.contains('vt-e1'))return;
    const want=on?Math.round((sheetBox().t-(fr.top+a.getBoundingClientRect().top-cur))*100)/100:0;
    if(Math.abs(want-cur)>.01)d.documentElement.style.setProperty('--vt-dy',want+'px');};

  // while the desk is still settling (its plates and panes slide in), the sheet is held in its place every frame: no jump at the end
  // the boy with the kite stands on «Так ляжет»'s plate: while the plate is still coming into its place he goes with it (he was
  // left standing where the plate was when he came)
  const kiteFollow=()=>{const k0=$('.bk-kite.on');let wait=false;if(k0&&!k0.classList.contains('plate')&&H.dataset.vtm==='write'&&!H.classList.contains('bk-on')&&window.__ocherkiKite&&$('.ws-ttl')){const pl=window.__vtPlate?window.__vtPlate():$('.ws-ttl.on'),r=pl?.getBoundingClientRect();if(r&&r.width>60&&+getComputedStyle(pl).opacity>.3)window.__ocherkiKite(true,k0.querySelector('span')?.textContent);wait=!k0.classList.contains('plate');}
    /* until «Так ляжет»'s plate is there he is not seen (he stood on the page itself) */H.classList.toggle('vt-kwait',wait);
    const k=$('.bk-kite.on.plate');if(!k||!window.__ocherkiKite)return;if(H.classList.contains('rk-on'))return;const pl=window.__vtPlate?window.__vtPlate():$('.ws-ttl.on');if(!pl)return;
    const r=pl.getBoundingClientRect(),key=Math.round(r.left)+','+Math.round(r.top)+','+Math.round(r.width);if(k._pk!==key){const first=!k._pk;k._pk=key;if(!first)window.__ocherkiKite(true,k.querySelector('span')?.textContent);}};
  let holdTill=0,holdRaf=0;const holdLoop=()=>{fitSheet();kiteFollow();if(performance.now()<holdTill)holdRaf=requestAnimationFrame(holdLoop);else holdRaf=0;};
  const holdSheet=ms=>{holdTill=Math.max(holdTill,performance.now()+ms);if(!holdRaf)holdRaf=requestAnimationFrame(holdLoop);};
  // ——— the clock ———
  const clock=mk('div',null,'<i class="pend"></i><i class="hd h"></i><i class="hd m"></i><i class="hd s"></i><div class="disc"></div>');clock.id='vtClock';
  // the old clock's size and height (measured on the old desk: screen height → pivot height, scale); it stays in the left corner
  const lerp=(t,pts)=>{if(t<=pts[0][0])return pts[0][1]*(t/pts[0][0]);for(let i=1;i<pts.length;i++)if(t<=pts[i][0]){const [a,x]=pts[i-1],[b,y]=pts[i];return x+(y-x)*(t-a)/(b-a);}const [a,x]=pts[pts.length-1];return x+(t-a);};
  /* v364: the clock lives inside the medallion's hanging group (behind the medallion, its pivot at the medallion's centre): it
     drops and sways with it as one piece — it used to be placed after it by polling and lagged in steps */
  // the hands turn by themselves (as in the old clock): an endless rotation started at the right place, set again every 10 minutes
  // and when the page is shown again — no correction every few seconds (the seconds hand jumped back)
  const handDeg=()=>{const d=new Date(),s=d.getSeconds()+d.getMilliseconds()/1000,m=d.getMinutes()+s/60,h=(d.getHours()%12)+m/60;return {h,m,s};};
  const tick=()=>{const {h,m,s}=handDeg();
    const turn=(el,from,to,period,phase)=>{if(!el)return;(el._ocRot||[]).forEach(a=>a.cancel());const a=el.animate([{transform:`rotate(${from}deg)`},{transform:`rotate(${to}deg)`}],{duration:period,iterations:Infinity,easing:'linear'});a.currentTime=phase*period;el._ocRot=[a];};
    turn(clock.querySelector('.h'),-90,270,43200000,h/12);turn(clock.querySelector('.m'),-90,270,3600000,m/60);
    /* the seconds hand runs counter-clockwise, as in the old clock */turn(clock.querySelector('.s'),-90,-450,60000,s/60);};

  /* v362: the clock tells «I am thinking»: while the constructor works (camera flight, book building, the boy or the girl out) the hands
     go round and a short line shows under the medallion; when it is done they return to the real time and the line fades */
  const think=document.createElement('div');think.id='vtThink';think.setAttribute('aria-live','polite');
  let thinkOn=false,thinkT0=0;
  const thinkWhat=()=>{const C=window.OC_CAM,D=window.OCHERKI_DESKBOOK,st=D?.state?.()||{};
    /* v366: the hands run exactly while the boy or the girl is out — one signal: they start and stop together (the clock waited 1.5 s and ran on its own while the book was busy) */
    if(document.querySelector('.bk-girl.on'))return 'собираю книгу';
    if(document.querySelector('.bk-kite.on'))return 'подбираю композиции';/* v365: a camera flight between screens is not «thinking» — the hands only run while the constructor really works */return null;};
  /* v364: the speed changes smoothly (the playback rate glides, the swing keeps its place — the duration was changed mid-swing and it
     jumped), and at the end the hands walk on to the real time instead of jumping to it */
  const rateTo=(an,to,ms)=>{if(!an)return;const fr=an.playbackRate||1,t0=performance.now();cancelAnimationFrame(an._ocRt);
    const st=()=>{const f=Math.min(1,(performance.now()-t0)/ms),e=f*f*(3-2*f);try{an.updatePlaybackRate?an.updatePlaybackRate(fr+(to-fr)*e):an.playbackRate=fr+(to-fr)*e;}catch(_){}if(f<1)an._ocRt=requestAnimationFrame(st);};st();};
  const pendAn=()=>clock.querySelector('.pend')?.getAnimations?.()[0];
  const angleOf=el=>{const t=getComputedStyle(el).transform;if(!t||t==='none')return 0;const M=new DOMMatrix(t);return Math.atan2(M.b,M.a)*180/Math.PI;};
  const homeHands=()=>{const t=handDeg();let left=0;[['.h',t.h*30-90],['.m',t.m*6-90]].forEach(([q,to])=>{const el=clock.querySelector(q);if(!el)return;
      const from=angleOf(el);let d=((to-from)%360+360)%360;(el._ocRot||[]).forEach(a=>a.cancel());el._ocRot=[];left++;
      const a=el.animate([{transform:`rotate(${from}deg)`},{transform:`rotate(${from+d}deg)`}],{duration:900+d*2,easing:'cubic-bezier(.3,0,.2,1)',fill:'forwards'});
      a.onfinish=()=>{if(--left===0&&!thinkOn)tick();};});};
  /* v366: the figures' own switch wakes the clock at once (not on the next 200 ms look) */
  const thinkWatch=()=>document.querySelectorAll('.bk-kite,.bk-girl').forEach(f=>{if(f._vtTw)return;f._vtTw=1;new MutationObserver(()=>thinkLoop()).observe(f,{attributes:true,attributeFilter:['class']});});
  const thinkLoop=()=>{thinkWatch();const w=thinkWhat(),now=performance.now();
    if(w!==null){if(!thinkT0)thinkT0=now;if(!thinkOn){thinkOn=true;H.classList.add('vt-think');
        [['.h',90],['.m',600]].forEach(([q,r])=>rateTo(clock.querySelector(q)?._ocRot?.[0],r,700));rateTo(pendAn(),1.7,700);}
      if(thinkOn&&w&&think.textContent!==w)think.textContent=w;
      const md=top.querySelector('.med'),mr=md&&md.getBoundingClientRect();if(mr&&mr.width>40){const k=mr.width/112;think.style.left=Math.round(mr.left+mr.width/2+30*k)+'px';think.style.top=Math.round(mr.top+mr.height/2+72*k)+'px';}}
    else{thinkT0=0;if(thinkOn){thinkOn=false;H.classList.remove('vt-think');rateTo(pendAn(),1,900);homeHands();}}};
  // ——— Г: the logo lights up in the evening (17:30→18:30) and goes out in the morning (6:30→7:30) ———
  /* v340: in Г the logo is always lit (it was lit only in the evening) */
  const litNow=()=>1;
  const glow=()=>{const m=top.querySelector('.med');if(!m)return;const v=litNow();m.style.setProperty('--vt-lit',v.toFixed(3));m.classList.toggle('lit',v>0);};

  // ——— keep the new keys in step with the screen ———
  // ——— v340: the tags speak for the screen: in «Рукопись» the chapter (‹ Глава N ›); in the book the spread
  // (‹ 12 из 31 ›) and «главы ▾» ———
  const tagSet=(el,kind,html)=>{if(el._k!==kind){const was=el._k;el._k=kind;el.innerHTML=html;if(was)try{el.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});}catch(_){}}};
  const tagTx=(el,s)=>{const t=el.querySelector('.tx');if(!t||(t._to??t.textContent)===s)return;t._to=s;if(window.__ocFadeHtml&&t.textContent)window.__ocFadeHtml(t,escH(s));else t.textContent=s;};
  const TWO='<span class="ar" data-d="-1">‹</span><span class="tx"></span><span class="ar" data-d="1">›</span>';
  const tagDim=(p,n)=>{tagL.querySelector('[data-d="-1"]')?.classList.toggle('dim',!p);tagL.querySelector('[data-d="1"]')?.classList.toggle('dim',!n);};
  function tagsFor(md){
    if(md==='manuscript'){const ms=window.OCHERKI_MANUSCRIPT;
      const c=ms?.chNow?.();tagSet(tagL,'ms',TWO);tagTx(tagL,c?.name||'');tagL.classList.toggle('off',!c);tagDim(c?.prev,c?.next);
      tagR.classList.remove('cur');tagR.classList.add('off');return;}
    const d=window.OC_NAV?.()||window.OCHERKI_DESKBOOK,n=d?.state?.().n||0,c=d?.cur?.()??0;
    tagSet(tagL,'bk',TWO);tagTx(tagL,n?`${c+1} из ${n}`:'');tagL.classList.toggle('off',!n);tagDim(c>0,c<n-1);
    tagSet(tagR,'bk','<span class="tx">главы</span><span class="ar dn">▾</span>');tagR.classList.toggle('cur',bkch.classList.contains('on'));tagR.classList.toggle('off',!(n&&d?.chapters?.().length));}
  // the book's strip of little spreads lies on a recessed tray of its own (the strip itself fades at its ends)
  let tray=null;function bkTray(){const v=$('.bk-stripv');if(!v||!v.parentElement){return;}if(!tray||tray.parentElement!==v.parentElement||tray.nextSibling!==v){tray=tray||mk('div','vt-bktray');v.parentElement.insertBefore(tray,v);}
    /* v344: the tray and the strip are as wide as the book's spread itself (whatever its format) — the little spreads no longer run out past it */
    /* v346: measured only when the strip's own place changes or now and then — never while a leaf turns (measured every frame it slowed the turning) */
    let cl=v._cl??20,cr=v._cr??20;const key=v.style.left+'|'+v.style.width+'|'+innerWidth;bkTray.n=(bkTray.n||0)+1;
    if((key!==v._key||bkTray.n%30===0)&&!window.__ocBkState?.()?.flipping){v._key=key;const spr=document.querySelector('.bk-board .bk-spread')?.getBoundingClientRect(),vr=v.getBoundingClientRect();if(spr&&spr.width>100&&vr.width>100){cl=Math.max(0,Math.round(spr.left-vr.left));cr=Math.max(0,Math.round(vr.right-spr.right));}}
    if(v._cl!==cl||v._cr!==cr){v._cl=cl;v._cr=cr;v.style.setProperty('--vt-cl',cl+'px');v.style.setProperty('--vt-cr2',cr+'px');}
    const st={left:(v.offsetLeft+cl)+'px',top:v.offsetTop+'px',width:Math.max(0,v.offsetWidth-cl-cr)+'px',height:v.offsetHeight+'px'};const cs=getComputedStyle(v);st.opacity=v.offsetParent?cs.opacity:'0';st.translate=cs.translate;for(const k in st)if(tray.style[k]!==st[k])tray.style[k]=st[k];}
  /* v340: the tray follows the strip every frame (it blinked and stood empty when it followed the 400 ms loop) */
  /* v350: only while the book is open or closing (and one look after): measured every frame in the editor too, it made the browser lay the page out anew each frame while one typed */
  /* v380: every frame only while the strip moves (its own motion running, its place or classes just changed); at rest once in half a second
     (it measured the strip every frame the book stood open: the page laid out anew sixty times a second for nothing) */
  let trayOn=false,trayHot=0,trayN=0,trayMO=null,trayV=null;(function trayLoop(){try{const open=H.classList.contains('bk-on')||H.classList.contains('bk-closing');if(!open&&!trayOn){requestAnimationFrame(trayLoop);return;}const v=trayV&&trayV.isConnected?trayV:$('.bk-stripv');
    if(v&&v!==trayV){trayV=v;try{trayMO?.disconnect();trayMO=new MutationObserver(()=>{trayHot=performance.now()+700;});trayMO.observe(v,{attributes:true,attributeFilter:['style','class','data-out']});}catch(_){}}
    trayN++;/* its motions asked for once in a few frames (asking flushes the page's styles) */const moving=v&&(performance.now()<trayHot||!open||(trayN%6===0&&v.getAnimations().length>0&&(trayHot=performance.now()+300)));
    if(H.classList.contains('vt')&&(open||trayOn)&&v&&(moving||trayN%30===0))bkTray();trayOn=open;}catch(_){}requestAnimationFrame(trayLoop);})();
  // the book's chapters drop from the tag as the editor's list does
  const bkch=mk('div','oc-chpick vt-bkch');bkch.setAttribute('role','menu');
  const escH=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function bkchShow(on){if(!on){if(bkch.classList.contains('on')){bkch.classList.remove('on');bkch._closedAt=performance.now();}return;}
    const d=window.OC_NAV?.()||window.OCHERKI_DESKBOOK,L=d?.chapters?.()||[];if(!L.length)return;const c=d.cur();let here=-1;L.forEach((x,q)=>{if(x.i<=c)here=q;});
    bkch.innerHTML=L.map((x,q)=>`<div class="cp-row ch${q===here?' cur':''}"><button type="button" class="cp-go" data-bi="${x.i}">${escH(x.word)}${x.name?' · '+escH(x.name):''}</button></div>`).join('');
    bkch.classList.add('on');let i=0;bkch.querySelectorAll('.cp-row').forEach(r=>{try{r.animate([{opacity:0,translate:'0px -8px'},{opacity:1,translate:'0px 0px'}],{duration:380,delay:Math.min(i++,16)*38,easing:'cubic-bezier(.3,.6,.4,1)',fill:'backwards'});}catch(_){}});}
  function bkchToggle(){if(bkch.classList.contains('on'))return bkchShow(false);if(bkch._closedAt&&performance.now()-bkch._closedAt<600)return;bkchShow(true);}
  bkch.addEventListener('click',e=>{const g=e.target.closest('.cp-go[data-bi]');if(!g)return;e.stopPropagation();bkchShow(false);(window.OC_NAV?.()||window.OCHERKI_DESKBOOK)?.turnTo?.(+g.dataset.bi);});
  addEventListener('pointerdown',e=>{if(bkch.classList.contains('on')&&!e.target.closest?.('.vt-bkch,#vtTop .tag[data-t="chapters"]'))bkchShow(false);},true);
  let lastSync='';
  const sync=()=>{kiteFollow();const md=modeNow();if(H.dataset.vtm!==md){H.dataset.vtm=md;holdSheet(3500);}fitSheet();
    const more=moreOn;
    for(const k in keyEls)keyEls[k].classList.toggle('on',k==='more'?more:k===md);
    if(md!=='book')bkchShow(false);
    bkTray();
    if(md==='manuscript'||md==='book'){tagsFor(md);}else{tagSet(tagL,'w','<span class="ar">‹</span><span class="tx">лист</span>');tagSet(tagR,'w','<span class="tx">главы</span><span class="ar">›</span>');tagR.classList.remove('cur','off');
    const si=sheetInfo();const lab=tagL.querySelector('.tx');
    if(si&&si.n>1){const to=((si.i-1+si.n)%si.n)+1;const s='лист '+to;if(lab.textContent!==s)lab.textContent=s;tagL.classList.remove('off');}
    else{if(lab.textContent!=='лист')lab.textContent='лист';tagL.classList.add('off');}}
    /* v340: a wide tag («‹ начало книги ›») moves out from the medallion instead of touching it */
    [[gL,tagL,-1],[gR,tagR,1]].forEach(([g,t,d])=>{const w=t.offsetWidth||0,off=Math.max(140,Math.ceil(56+18+w/2)),v=`calc(50% ${d<0?'-':'+'} ${off}px)`;if(g.style.left!==v){if(g._off&&Math.abs(g._off-off)>1)try{g.animate([{translate:`${(off-g._off)*-d}px 0`},{translate:'0 0'}],{duration:380,easing:'cubic-bezier(.3,.6,.4,1)'});}catch(_){}g._off=off;g.style.left=v;}});
    const key=md+more;if(key!==lastSync){lastSync=key;}};

  // ——— «Ещё»: a list that drops on a thread from the key ———
  const sv=d=>'<svg viewBox="0 0 24 24">'+d+'</svg>';
  const DROP=[{translate:'0px -150px',rotate:'0deg'},{offset:.42,translate:'0px 7px',rotate:'3.2deg'},{offset:.62,translate:'0px -3px',rotate:'-2.2deg'},{offset:.8,translate:'0px 1px',rotate:'1deg'},{offset:.92,translate:'0px 0px',rotate:'-.4deg'},{translate:'0px 0px',rotate:'0deg'}];
  const MI={
    music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3" style="fill:none"/><circle cx="17" cy="16" r="3" style="fill:none"/>',
    view:'<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M11 4v16M11 11h9"/>',
    big:'<path d="M3 18l5-12 5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>',
    cine:'<rect x="3" y="6" width="14" height="12" rx="1.5"/><path d="M17 10.5l4-2.5v8l-4-2.5"/>',
    tour:'<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2l-1.8 4.8-4.8 1.8 1.8-4.8z"/>',
    mail:'<rect x="3.5" y="6" width="17" height="12" rx="1.2"/><path d="M4 7l8 6 8-6"/>',
    letter:'<path d="M3.5 10.5L12 4l8.5 6.5V19h-17z"/><path d="M3.5 10.5L12 15l8.5-4.5"/>',
    file:'<path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14.5 3.5V8H19"/><path d="M9.8 12.5h6.4M9.8 15.5h6.4"/>'};
    // as in the old constructor: more keys drop on their own threads to the right of «Ещё», in the same row, and sway.
  // Where there is no room on the right, «Архив семьи» and «Мои книги» go up under the mat for the while, «Ещё» moves left to
  // where they were, and the keys come after it.
  /* v367: «Письмо» lives in the balloon now, «Крупно» belonged to the old constructor (the size is always one) — both gone from «Ещё» *//* v375: «Вид» is gone — the lamp changes the view, round and round */const ML=[['write','Пишу'],['manuscript','Раскладываю'],['music','Музыка'],['tour','Знакомство'],['cine','Как это работает'],['mail','Написать'],['file','Служебное']];
  const more=mk('div','vt-more','<div class="rod"><i class="rh l"></i><i class="rh r"></i><i class="rb"></i></div>'+ML.map(([k,l])=>`<div class="mi hg" data-m="${k}"><i class="th" style="height:15px"></i><button type="button" class="vk" data-m="${k}" aria-label="${l==='Вид'?'Вид мастерской':l}">${sv(MI[k]||IC[k])}</button>${k==='music'?`<span class="lab trk"><b data-t="prev" role="button" aria-label="Предыдущая мелодия"><svg viewBox="0 0 24 24"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg></b><span data-m="music">${l}</span><b data-t="next" role="button" aria-label="Следующая мелодия"><svg viewBox="0 0 24 24"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg></b></span><b class="pp" data-t="pp" role="button" aria-label="Пауза"><svg class="ps" viewBox="0 0 24 24"><path d="M9 7v10M15 7v10"/></svg><svg class="pl" viewBox="0 0 24 24"><path d="M9.5 7.2v9.6l7.4-4.8z"/></svg></b>`:`<span class="lab" data-m="${k}">${l}</span>`}</div>`).join(''));
  more.querySelectorAll('.mi').forEach(g=>sway(g,[...g.querySelectorAll('.vk,.lab')]));
  let moreOn=false,mT=[];const mAn=[];
  const musicOn=()=>/pause|❚|stop|пауза/i.test(document.getElementById('transportPlayBtn')?.getAttribute('aria-label')||'')||document.getElementById('musicBtn')?.getAttribute('aria-expanded')==='true';
  const markMusic=()=>{const on=musicOn();more.querySelector('.vk[data-m="music"]')?.classList.toggle('on',on);const pp=more.querySelector('.pp');if(pp){pp.classList.toggle('play',!on);pp.setAttribute('aria-label',on?'Пауза':'Играть');}};
  const hgOf=k=>top.querySelector(`.hk[data-k="${k}"]`);
  // the keys stand at one equal step from each other (the step the widest neighbours need)
  // «Ещё» opens a second row: a thin rod hung from the top on two threads, below the first row (it never crosses its keys or names);
  // its keys hang from it on short threads. It lies under «Ещё», reaching left as far as it needs (never over «главы»).
  // «Архив семьи» and «Мои книги» stay where they are.
  const RY=201;/* v367: the first row came down 40 px onto the medallion's axis, the rod hangs 40 px lower with it */
  const layoutMore=()=>{const mid=innerWidth/2,items=[...more.querySelectorAll('.mi')].filter(g=>getComputedStyle(g).display!=='none');
    const ws=items.map(g=>Math.max(44,g.querySelector('.lab')?.offsetWidth||44));
    // each neighbour pair is as far apart as their names need (close together, as the old row)
    const st=ws.map((w,i)=>i?Math.max(58,(ws[i-1]+w)/2+14):0),W=st.reduce((a,b)=>a+b,0);
    const edge=innerWidth-60-30,tg=tagR.getBoundingClientRect();
    // to the right of the sheet's stack (with its tabs), where the room is free; when there is not room enough there, against the
    // right edge, reaching left as far as it must (never over «главы»)
    const stR=mid+sheetBox().w/2+112;let xl=stR+16+ws[0]/2+W;if(xl>edge-ws[ws.length-1]/2)xl=edge-ws[ws.length-1]/2;
    if(xl-W-ws[0]/2<tg.right+40)xl=tg.right+40+W+ws[0]/2;
    /* v410: in «Листаю» there is no sheet: the row starts right after «главы» and ends before the right lamp */if(H.dataset.vtm==='book')xl=tg.right+24+W+ws[0]/2;
    /* v411: in «Листаю» the same keys stand up from the mat's lower edge — the row mirrored: two threads up from the edge to the bar,
       each key on its own short thread above it, its name above the key; centred under the book */
    const up=H.dataset.vtm==='book';more.classList.toggle('up',up);
    if(up){const sp=document.querySelector('.dk-on .bk-draft')||document.querySelector('.bk-board .bk-spread'),r=sp?.getBoundingClientRect(),c=r&&r.width?r.left+r.width/2:mid;xl=c+(W)/2;}
    let x=xl-W;const xs=st.map(d=>(x+=d));
    // each key hangs on its own thread, 24 px long, from the rod's bar itself (the thread starts on the bar, not under it)
    const TL=24,rod=more.querySelector('.rod'),L=Math.round(xs[0]),R=Math.round(xs[xs.length-1]);
    if(up){const edge=Math.round(document.querySelector('#vtFrame .win')?.getBoundingClientRect().bottom||innerHeight-60),BY=edge-40;more.style.clipPath=`inset(0 0 ${-edge}px 0)`;
      /* no bar from below: each key's own thread runs straight down and on behind the mat (cut at its edge) */
      items.forEach((g,i)=>{g.style.left=Math.round(xs[i])+'px';g.style.top=(BY-44-15)+'px';g.style.transformOrigin=`0 ${edge-BY+59}px`;const th=g.querySelector('.th');if(th)th.style.cssText=`top:${15+44-1}px;height:${edge-BY+12}px`;});
      return;}
    more.style.clipPath='';items.forEach((g,i)=>{g.style.left=Math.round(xs[i])+'px';g.style.top=(RY+TL-15)+'px';g.style.transformOrigin='';const th=g.querySelector('.th');if(th)th.style.cssText=`top:${-TL+15-1}px;height:${TL+1}px`;});
    // the bar is as long as the row: it ends where the first and last keys hang (it went on past them)
    Object.assign(rod.style,{left:L+'px',width:(R-L)+'px',top:'60px',height:(RY-60)+'px'});};
  const showMore=on=>{if(on===moreOn)return;moreOn=on;mT.forEach(clearTimeout);mT=[];mAn.splice(0).forEach(a=>{try{a.cancel();}catch(_){}});markMusic();
    const items=[...more.querySelectorAll('.mi')],rod=more.querySelector('.rod');
    /* from below (in «Листаю») the same fall, mirrored: they rise out from under the mat's edge and settle swaying */
    const up=H.dataset.vtm==='book',flip=kf=>kf.map(f=>Object.assign({},f,{translate:f.translate.replace(/0px (-?)(\d)/,(m,n,d)=>'0px '+(n?'':'-')+d)}));
    if(on){layoutMore();more.classList.add('on');H.classList.toggle('vt-moreup',up);const DR=up?flip(DROP):DROP;
      try{mAn.push(rod.animate(DR.map(f=>Object.assign({},f,{rotate:'0deg'})),{duration:1300,easing:'cubic-bezier(.3,.6,.4,1)',fill:'backwards'}));}catch(_){}
      items.forEach((g,i)=>{try{mAn.push(g.animate(DR,{duration:1500,delay:120+i*70,easing:'cubic-bezier(.3,.6,.4,1)',fill:'backwards'}));}catch(_){}
        mT.push(setTimeout(()=>g._push?.(i%2?-1:1,.16),280+i*90+900));});}
    else{H.classList.remove('vt-moreup');const sg=more.classList.contains('up')?'':'-';
      [...items].reverse().forEach((g,i)=>{try{mAn.push(g.animate([{translate:'0px 0px'},{translate:`0px ${sg}260px`}],{duration:420,delay:i*40,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'}));}catch(_){}});
      try{mAn.push(rod.animate([{translate:'0px 0px'},{translate:`0px ${sg}160px`}],{duration:420,delay:items.length*40,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'}));}catch(_){}
      mT.push(setTimeout(()=>{if(!moreOn){more.classList.remove('on');mAn.splice(0).forEach(a=>{try{a.cancel();}catch(_){}});}},440+items.length*40+40));}
    sync();};
  more.addEventListener('click',e=>{e.stopPropagation();const click=id=>document.getElementById(id)?.click();
    /* v368: the pause under «Музыка» — stops the music, a second press plays on */const pp=e.target.closest('[data-t="pp"]');if(pp){if(musicOn())click('transportPlayBtn');else if(document.getElementById('musicBtn')?.getAttribute('aria-expanded')!=='true'){click('musicBtn');setTimeout(()=>click('transportPlayBtn'),120);}else click('transportPlayBtn');setTimeout(markMusic,350);return;}
    const tb=e.target.closest('[data-t]');if(tb){if(document.getElementById('musicBtn')?.getAttribute('aria-expanded')!=='true')click('musicBtn');setTimeout(()=>{click(tb.dataset.t==='next'?'transportNextBtn':'transportBackBtn');setTimeout(markMusic,400);},120);return;}
    const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;
    if(m==='music'){if(document.getElementById('musicBtn')?.getAttribute('aria-expanded')!=='true'){click('musicBtn');setTimeout(()=>{click('transportPlayBtn');setTimeout(markMusic,300);},120);}else{click('transportPlayBtn');setTimeout(markMusic,300);}return;}
    showMore(false);
    /* v410: in «Листаю» the top keys are gone (tongues at the curtains): «Пишу» and «Раскладываю» wait in «Ещё» */if(m==='write'||m==='manuscript'){oldKey(m)?.click();return;}
    if(m==='cine'){window.OCHERKI_CINE?.play?.();return;}
    if(m==='view')openView();
    else if(m==='big')click('largeUiKey');
    else if(m==='mail')click('contactBtn');
    else if(m==='letter')window.OCHERKI_PAPER?.letter?.();
    else if(m==='file')window.OcherkiService?.open?.();
    else if(m==='tour'){const md=H.dataset.vtm;window.OCHERKI_TOUR?.start?.(md==='manuscript'?'manuscript':md==='book'?'book':'write',true);}});
  addEventListener('click',e=>{/* v367: only a real press outside closes «Ещё» — the music's own next/previous presses (made by the code) no longer fold it */if(!e.isTrusted)return;if(moreOn&&!more.contains(e.target)&&!e.target.closest('#vtTop .vk[data-k="more"],.vt-wtab.dk.more'))showMore(false);});
  addEventListener('keydown',e=>{if(e.key==='Escape'){if(moreOn)showMore(false);if(view.classList.contains('on'))closeView();}});
  // the second row goes away when the work goes on elsewhere: typing, scrolling, a click on the sheet (the sheet is a page of its own)
  {const away=e=>{if(!moreOn)return;if(e.type==='keydown'&&(e.key==='Escape'||['Shift','Control','Alt','Meta'].includes(e.key)))return;if(e.target&&more.contains(e.target))return;showMore(false);};
    ['keydown','wheel'].forEach(t=>addEventListener(t,away,{passive:true,capture:true}));
    const hookSheet=()=>{let d;try{d=$('#v35SheetFrame')?.contentDocument;}catch(_){}if(!d||d._vtAway)return;d._vtAway=1;['pointerdown','keydown','wheel'].forEach(t=>d.addEventListener(t,away,{passive:true,capture:true}));};
    setInterval(hookSheet,1500);hookSheet();}

  // ——— «Вид мастерской»: three views, chosen once and kept ———
  const VIEWS=[['b','Зелёная рама'],['v','Светлая'],['g','Тёмная'],['d','Тёмная целиком']];
  const mini=v=>`<span class="mini m-${v}"><i class="mat"></i><i class="inn"></i><i class="sh"></i><i class="md"></i><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="k k4"></i><i class="k k5"></i><i class="k k6"></i><i class="pl"></i><i class="pr"></i></span>`;
  const view=mk('div','vt-modal vt-view',`<div class="card"><div class="f1"><div class="f2">`
    +`<h3>ВИД МАСТЕРСКОЙ</h3><i class="rule"></i><p>Выберите, как будет выглядеть ваша мастерская.<br>Поменять можно в любой момент: «Ещё» → «Вид мастерской».</p>`
    +`<div class="opts">${VIEWS.map(([v,l])=>`<button type="button" class="opt" data-v="${v}">${mini(v)}<b>${l}</b><em>выбрано</em></button>`).join('')}</div>`
    +`<button type="button" class="ok">Готово</button></div></div></div>`);
  const markView=()=>view.querySelectorAll('.opt').forEach(o=>o.classList.toggle('on',o.dataset.v===(H.dataset.vtd?'d':H.dataset.vt)));
  function openView(){markView();view.classList.add('on');}
  /* v375: the first time in, instead of the «Вид мастерской» window, a quiet line by the left lamp: pressing it changes the view.
     It comes in softly, stays a while and goes (at once softly when the lamp is pressed); shown once */
  function lampHint(){let done=false;try{done=localStorage.getItem('ocLampHint')==='1';}catch(_){}if(done||document.querySelector('.vt-lhint'))return;const l=frame.querySelector('.vt-lamp');if(!l)return;
    const h=mk('div','vt-lhint','<i></i><span>нажмите на лампу —<br>сменится вид мастерской</span>');document.body.appendChild(h);
    const put=()=>{const r=l.getBoundingClientRect();h.style.left=Math.round(r.left+r.width/2)+'px';h.style.top=Math.round(r.bottom+12)+'px';};put();addEventListener('resize',put);
    /* v375: it waits for the curtains to come in, then stays until the lamp is first pressed — then fades and never comes again */
    const t0=Date.now();(function show(){const H2=document.documentElement;if((H2.classList.contains('vt-drape-go')||H2.classList.contains('vt-cu')||window.OC_DRAPE?.busy?.())&&Date.now()-t0<20000){setTimeout(show,300);return;}put();requestAnimationFrame(()=>requestAnimationFrame(()=>h.classList.add('on')));})();
    const onL=e=>{if(!e.target.closest('.vt-lamp'))return;try{localStorage.setItem('ocLampHint','1');}catch(_){}h.classList.remove('on');setTimeout(()=>h.remove(),900);frame.removeEventListener('click',onL);removeEventListener('resize',put);};
    frame.addEventListener('click',onL);}
  function closeView(){view.classList.remove('on');try{localStorage.setItem('ocVitrineSeen','1');}catch(_){}}
  view.addEventListener('click',e=>{const o=e.target.closest('.opt');if(o){window.OCHERKI_VITRINE.setView(o.dataset.v);markView();return;}
    if(e.target.closest('.ok')||e.target===view)closeView();});

  // «главы»: the list unfolds downwards, its rows come one after another
  /* v389: they only light up — the late rows slid 8 px down after the list had already unfolded (the text «moved once more» at the end) */
  const cascade=()=>{const p=$('.oc-chpick:not(.vt-bkch)');if(!p||p._vt)return;p._vt=1;let was=false;
    new MutationObserver(()=>{const on=p.classList.contains('on');if(!on&&was)p._closedAt=performance.now();if(on&&!was){let i=0;p.querySelectorAll('.cp-row').forEach(r=>{if(r.offsetParent===null)return;try{r.animate([{opacity:0},{opacity:1}],{duration:380,delay:Math.min(i++,16)*38,easing:'cubic-bezier(.3,.6,.4,1)',fill:'backwards'});}catch(_){}});}was=on;}).observe(p,{attributes:true,attributeFilter:['class']});};
  const boot=()=>{document.body.appendChild(frame);document.body.appendChild(bkch);document.body.appendChild(top);{const hm=top.querySelector('.hm');hm.insertBefore(clock,hm.querySelector('.med'));}document.body.appendChild(more);document.body.appendChild(view);putVig();tick();glow();sync();
    document.body.appendChild(think);setInterval(thinkLoop,200);setInterval(glow,20000);setInterval(tick,600000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});setInterval(sync,400);/* v399: the screen behind the curtains takes its place the moment they begin to part (it waited for the next 400 ms look: the editor's sheet settled with the curtains already open) */addEventListener('vt-drape-open',()=>{try{sync();}catch(_){}/* v400: as they part, the key of the screen behind grows a little, its neon flares and it settles */setTimeout(()=>{const k=$('#vtTop .vk.on');if(!k||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const g=getComputedStyle(k).getPropertyValue('--vt-rg').trim(),e='cubic-bezier(.37,0,.63,1)';try{k.animate([{scale:1},{scale:1.13,offset:.35},{scale:1}],{duration:1100,easing:e});if(g)k.animate([{boxShadow:'none'},{boxShadow:g,offset:.3},{boxShadow:'none'}],{duration:1600,easing:e,pseudoElement:'::after'});}catch(_){}},380);});addEventListener('resize',sync);holdSheet(15000);$('#v35SheetFrame')?.addEventListener('load',()=>holdSheet(6000));cascade();setTimeout(cascade,1500);
    // the light stays day: the views are chosen by the person, not by the hour
    try{if(window.OCHERKI_LIGHT?.()!=='day')window.OCHERKI_SET_LIGHT?.('day');}catch(_){}};
  // v354: a lamp is a switch — pressed, the evening comes (the dark view Г: lamps lit, the light round the mat's edge);
  // pressed again, the view that was before. The choice stays, as the one in «Ещё».
  frame.addEventListener('click',e=>{const l=e.target.closest('.vt-lamp');if(!l)return;const V=window.OCHERKI_VITRINE;let prev='b';try{prev=localStorage.getItem('ocVtBeforeEve')||'b';}catch(_){}
    /* v367: the lamp goes round all four looks, so the person chooses the design by the light itself: evening (light mat) → fully dark → day (dark mat) → fully light → evening … */void prev;const ring=['g','d','b','v'],cur=H.dataset.vtd?'d':(H.dataset.vt||'b');V.setView(ring[(ring.indexOf(cur)+1)%ring.length]);
    lampPush(l,e.clientX,5.6);});
  /* v396: the hand over a lamp, or a press on it: only that lamp swings, as a heavy pendulum — it moves at once, one swing flows into the next
     and dies away (the old keyframed sway stopped at every turn, so it seemed to hang, then jerk) */
  function lampPush(l,x,amp){const r=l.getBoundingClientRect(),dir=x<r.left+r.width/2?1:-1;let o=l._pend;
    if(!o){o=l._pend={a:0,v:0,raf:0,t:0};}o.v=Math.max(-7,Math.min(7,o.v+dir*amp));if(o.raf)return;
    /* by the clock, not by frames (deg, deg/s): one full swing 1.8 s, it dies away over about four */const W2=(2*Math.PI/1.8)**2,K=2*.32;
    const step=t=>{const dt=Math.min(.05,o.t?(t-o.t)/1000:1/60);o.t=t;for(let n=0;n<4;n++){const h=dt/4;o.v+=(-W2*o.a-K*o.v)*h;o.a+=o.v*h;}
      if(Math.abs(o.a)<.004&&Math.abs(o.v)<.02){o.a=0;o.v=0;o.t=0;l.style.rotate='';o.raf=0;return;}l.style.rotate=o.a.toFixed(3)+'deg';o.raf=requestAnimationFrame(step);};
    o.raf=requestAnimationFrame(step);}
  frame.addEventListener('pointerover',e=>{const l=e.target.closest('.vt-lamp');if(!l||l.contains(e.relatedTarget))return;lampPush(l,e.clientX,3.8);});
  if(document.body)boot();else addEventListener('DOMContentLoaded',boot);

  // ——— the entry ———
  // full (once a day): the blurred faces, the logo, the verse line by line, two buttons; then the photo melts into the vitrine, the
  // medallion drops and swings, the keys drop from under the mat (from the middle outwards), the clock comes and its hands run to the
  // hour, and the sheet comes last. Otherwise the short one (~1.2 s). A press skips. The first time, «Вид мастерской» is offered.
  const anims=[];const A=(el,kf,o)=>{if(!el)return;try{const a=el.animate(kf,Object.assign({fill:'backwards'},o));anims.push(a);return a;}catch(_){}};
  const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
  function assemble(fast,t0){
    const k=fast?.45:1,T0=fast?0:(t0??500);
    try{localStorage.setItem('ocVtDay',dayKey());}catch(_){}
    H.classList.add('vt-clip');H.classList.remove('vt-pre');
    // the old keys' drop (write.js bringIn): from under the mat's top edge, a bounce and a swing that settles; the medallion first,
    // then the others from the middle outwards
    const DROP0=[{translate:'0px -150px',rotate:'0deg'},{offset:.42,translate:'0px 7px',rotate:'3.2deg'},{offset:.62,translate:'0px -3px',rotate:'-2.2deg'},{offset:.8,translate:'0px 1px',rotate:'1deg'},{offset:.92,translate:'0px 0px',rotate:'-.4deg'},{translate:'0px 0px',rotate:'0deg'}];
    const hm=$('.hm',top);/* v364: the clock hangs in this group — it starts high enough for the pendulum to be hidden too */A(hm,DROP0.map((f,i)=>Object.assign({},f,{rotate:(parseFloat(f.rotate)*.7)+'deg'},i?{}:{translate:'0px -340px'})),{duration:1700*k,delay:T0,easing:'cubic-bezier(.3,.6,.4,1)'});
    const mid=innerWidth/2,items=[];
    top.querySelectorAll('.hk,.ht').forEach(e=>{const r=e.getBoundingClientRect();items.push({e,d:Math.abs(r.left-mid)});});
    items.sort((a,b)=>a.d-b.d).forEach(({e},i)=>A(e,DROP0,{duration:1500*k,delay:T0+(fast?150:700)+i*(fast?40:70),easing:'cubic-bezier(.3,.6,.4,1)'}));
    // v354: the lamps come after the keys (keys → lamps → clock), drop from under the mat and swing a few times, dying away
    {const E='cubic-bezier(.45,0,.55,1)';const LAMP=[{translate:'0px -260px',rotate:'0deg',easing:'cubic-bezier(.5,0,.75,.4)'},{offset:.13,translate:'0px 7px',rotate:'2.6deg',easing:E},{offset:.2,translate:'0px -3px',rotate:'-2.1deg',easing:E},{offset:.3,translate:'0px 0px',rotate:'1.6deg',easing:E},{offset:.42,rotate:'-1.15deg',easing:E},{offset:.54,rotate:'.8deg',easing:E},{offset:.66,rotate:'-.5deg',easing:E},{offset:.78,rotate:'.28deg',easing:E},{offset:.89,rotate:'-.12deg',easing:E},{translate:'0px 0px',rotate:'0deg'}];
     frame.querySelectorAll('.vt-lamp').forEach((e,i)=>A(e,LAMP,{duration:5400*k,delay:T0+(fast?450:1700)+i*(fast?60:160),easing:'linear'}));}
    // the clock: it comes, the hands run from noon to the hour, then the pendulum starts
    /* v364: the clock comes with the medallion (it hangs in its group): the hands run to the hour as it settles */const cd=T0;
    {const t=handDeg();[[clock.querySelector('.hd.h'),t.h*30-90],[clock.querySelector('.hd.m'),t.m*6-90]].forEach(([h,deg])=>{A(h,[{rotate:(-deg-90)+'deg'},{rotate:'0deg'}],{duration:1500*k,delay:cd+200,easing:'cubic-bezier(.4,0,.2,1)',composite:'add'});});}
    const pend=$('.pend',clock);if(pend){pend.style.animationPlayState='paused';setTimeout(()=>{pend.style.animationPlayState='';},cd+1500*k);}
    // the sheet and the plates: the old desk's own coming (its plates drop, its sheets slide out)
    holdSheet(T0+7000);setTimeout(()=>{H.classList.remove('oc-sw-hold');window.__ocSwEnd=performance.now();(window.__ocBringIn||(()=>H.classList.add('oc-shown')))();},T0+(fast?200:1500));
    /* v382: the curtains come as soon as the lamps have dropped in (they waited for the end of the whole entry, 4.6 s, then 0.6 s more) */setTimeout(()=>{window.__vtLampsIn=1;},T0+(fast?500:2400));
    setTimeout(()=>{H.classList.remove('vt-full','vt-quick','vt-clip');let seen=false;try{seen=localStorage.getItem('ocVitrineSeen')==='1';}catch(_){}setTimeout(lampHint,fast?600:1400);if(!seen)try{localStorage.setItem('ocVitrineSeen','1');}catch(_){}},T0+(fast?1400:4600));}
  function entry(){
    if(H.classList.contains('vt-quick')){/* the desk must be drawn first (its sheet came in as black tiles while it was still loading) */const t0=performance.now(),go=()=>(H.classList.contains('oc-desk')&&(H.classList.contains('oc-barready')||performance.now()-t0>7000))?setTimeout(()=>assemble(true),250):setTimeout(go,60);go();return;}
    if(!H.classList.contains('vt-full'))return;
    /* signed in, or «без входа» pressed in this visit (the old start page marks every visit a guest by itself since v206: not counted) */
    const authed=()=>{try{return !!(localStorage.getItem('ocherki_auth_email')||sessionStorage.getItem('ocVtGuest'));}catch(_){return true;}};
    const st=mk('div',null,'<div class="vs-in"><div class="vs-ph"></div><div class="vs-dim"></div><div class="vs-nz"></div><div class="vs-c"><div class="vs-lgw"><img class="vs-lg w" alt="" src="assets/vitrine/logo-white.svg"><img class="vs-lg gr" alt="" src="assets/vitrine/logo-green.svg"></div><div class="vs-nm">ОЧЕРКИ ЖИЗНИ</div><i class="vs-ln"></i><button type="button" class="vs-enter">Войти в мастерскую</button>'
      +'<div class="vs-q"><p>«Память — это тихая комната, где хранятся наши самые ценные дни.</p><p>Голоса близких, запах старых писем, запечатлённые мгновения…</p><p>Время уходит, но истории остаются. Давайте сохраним вашу.»</p></div>'
      +'<div class="vs-low"><form class="vs-au" novalidate><div class="vs-row"><input class="vs-em" type="email" autocomplete="email" placeholder="Ваша почта" aria-label="Ваша почта"><input class="vs-cd" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="Код из письма" aria-label="Код из письма" hidden><button type="submit" class="vs-sb">Получить код</button></div>'
      +'<label class="vs-ok"><input type="checkbox" class="vs-cb"> <span>Согласен на обработку персональных данных по <a href="privacy.html" target="_blank" rel="noopener">политике конфиденциальности</a></span></label>'
      +'<div class="vs-st" aria-live="polite"></div><button type="button" class="vs-gu">Продолжить без входа</button></form>'
      +'<div class="vs-bt"><button type="button" class="vs-go">Продолжить книгу</button><button type="button" class="vs-nw">Начать новую книгу</button></div></div></div></div>');
    st.id='vtStart';document.body.appendChild(st);H.classList.add('vs-up');
    /* v373: the verse only on the first visit; afterwards a short greeting */let back=false;try{back=localStorage.getItem('ocVsVerse')==='1';}catch(_){}
    if(back){$('.vs-q',st).innerHTML='<p>Рады, что вы вернулись.</p><p>Продолжим вашу историю.</p>';$('.vs-q',st).classList.add('back');}
    /* v386: first a dark screen with the logo and one button — its press takes the page to the whole screen (a browser allows that only on a press), and the whole start then plays there, at once (the jump came between two screens) */
    const P0=(()=>{try{return window.top.document;}catch(_){return document;}})(),isFull0=()=>!!(P0.fullscreenElement||P0.webkitFullscreenElement)||(window.top.innerHeight>=screen.height-2&&window.top.innerWidth>=screen.width-2);
    let gate=!!(P0.documentElement.requestFullscreen||P0.documentElement.webkitRequestFullscreen)&&!isFull0();if(gate)st.classList.add('gate');
    const ps=[...st.querySelectorAll('.vs-q p')],low=$('.vs-low',st),au=$('.vs-au',st),bt=$('.vs-bt',st),timers=[];let shown=false;
    // the verse comes out of the mist word by word, left to right (the old greeting's own way: a word every .14 s)
    let nw=0;ps.forEach(p=>{const w=p.textContent.split(/(\s+)/);p.textContent='';w.forEach(t=>{if(/^\s+$/.test(t)){p.appendChild(document.createTextNode(t));return;}const sp=document.createElement('span');sp.textContent=t;sp.style.animationDelay=(1.4+nw*0.14).toFixed(2)+'s';nw++;p.appendChild(sp);});});
    const verseEnd=Math.round((1.4+nw*0.14+1.4)*1000);
    const wantAuth=!authed();low.classList.toggle('auth',wantAuth);
    const showAll=()=>{if(shown)return;shown=true;timers.forEach(clearTimeout);st.querySelectorAll('.vs-q p span').forEach(sp=>{const a=sp.getAnimations()[0];if(!a||a.playState==='finished')return;const o=+getComputedStyle(sp).opacity||0;a.cancel();Object.assign(sp.style,{opacity:'1',translate:'0 0',scale:'1'});sp.animate([{opacity:o},{opacity:1}],{duration:Math.round(700*(1-o))+150,easing:'ease-out'});});low.classList.add('on');/* plan 6: the greeting now only waits for the press — the book and its little spreads are prepared meanwhile */setTimeout(()=>{try{dispatchEvent(new Event('vt-greet-idle'));}catch(_){}},900);setTimeout(()=>(wantAuth?$('.vs-em',st):$('.vs-go',st))?.focus({preventScroll:true}),500);};
    const start=()=>{/* v373: the logo, the words and the photo start together, from the dark, once the photo, the logo and the letters are loaded (the logo used to come before the photo) */
      /* the blurred photo comes only once it is wholly loaded and decoded (it came in steps) */const ld=src=>new Promise(r=>{const im=new Image();im.src=src;(im.decode?im.decode():Promise.reject()).then(r,()=>{if(im.complete)r();else{im.onload=r;im.onerror=r;}});});
      /* the old film's grain and threads come with it: both loaded first, then the photo develops as in a darkroom tray */let go1=false,loaded=false;const begin=()=>{loaded=true;if(gate){begin.wait=true;return;}if(go1)return;go1=true;requestAnimationFrame(()=>{st.classList.add('on','ph');timers.push(setTimeout(showAll,verseEnd));});};st._begin=()=>{if(loaded)begin();};setTimeout(begin,6000);Promise.all([ld('assets/vitrine/start-dev.jpg'),ld('assets/vitrine/start-wash.jpg'),ld('assets/vitrine/noise-tile.jpg'),ld('assets/vitrine/logo-white.svg'),ld('assets/vitrine/logo-green.svg'),document.fonts?.ready]).then(begin,begin);};
    const wait=()=>H.classList.contains('oc-desk')?requestAnimationFrame(start):setTimeout(wait,60);wait();
    if(gate){const eb=$('.vs-enter',st);requestAnimationFrame(()=>st.classList.add('gon'));eb.addEventListener('click',e=>{e.stopPropagation();if(!gate)return;try{eb.animate([{transform:'none'},{transform:'translateY(3px) scale(.965)',offset:.4},{transform:'none'}],{duration:420,easing:'cubic-bezier(.37,0,.63,1)'});}catch(_){}
      const fs=window.OC_FSENTER||(f=>f());fs(()=>{gate=false;st.classList.remove('gate');st.classList.add('gone1');setTimeout(()=>st._begin&&st._begin(),450);});});setTimeout(()=>eb.focus({preventScroll:true}),900);}
    // ——— the entry by e-mail: the same server as the old greeting (a code comes by letter; no password) ———
    const em=$('.vs-em',st),cd=$('.vs-cd',st),sb=$('.vs-sb',st),cb=$('.vs-cb',st),say=t=>{$('.vs-st',st).textContent=t;};let sentTo='';
    const call=async(path,body)=>{try{const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Ocherki':'1'},body:JSON.stringify(body)});let d={};try{d=await r.json();}catch(_){}return {ok:r.ok,status:r.status,data:d};}catch(_){return {ok:false,status:0,data:{}};}};
    const opened=()=>{low.classList.remove('auth');setTimeout(()=>$('.vs-go',st)?.focus({preventScroll:true}),450);};
    au.addEventListener('submit',async e=>{e.preventDefault();
      if(!sentTo){const v=em.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){say('Напишите почту полностью, например name@mail.ru');em.focus();return;}
        if(!cb.checked){say('Отметьте согласие — без него войти нельзя.');return;}
        say('Отправляем код…');sb.disabled=true;const r=await call('/api/auth/request',{email:v});sb.disabled=false;
        if([0,404,405,501].includes(r.status)){say('Вход сейчас недоступен (нет связи с сервером). Можно продолжить без входа — книга сохранится на этом компьютере.');return;}
        if(!r.ok){say(r.data.error||'Не удалось отправить код.');return;}
        sentTo=v;cd.hidden=false;em.hidden=true;sb.textContent='Войти';say('Код отправлен на '+v+'. Он придёт в течение минуты.');cd.focus();return;}
      const c=cd.value.replace(/\D/g,'');if(c.length<4){say('Введите код из письма.');cd.focus();return;}
      say('Проверяем…');sb.disabled=true;const r=await call('/api/auth/verify',{email:sentTo,code:c});sb.disabled=false;
      if(!r.ok){say(r.data.error||'Код не подошёл. Проверьте и попробуйте ещё раз.');return;}
      try{localStorage.setItem('ocherki_auth_email',sentTo);}catch(_){}say('Готово. Книга сохраняется в вашем аккаунте.');setTimeout(opened,600);});
    $('.vs-gu',st).addEventListener('click',e=>{e.stopPropagation();try{sessionStorage.setItem('ocherki_auth_guest','1');sessionStorage.setItem('ocVtGuest','1');}catch(_){}opened();});
    let left=false;
    const leave=nw=>{if(left)return;left=true;showAll();try{localStorage.setItem('ocVsVerse','1');}catch(_){}st.classList.add('out');
      const ease='cubic-bezier(.4,0,.2,1)';
      // the words and the buttons go first, quietly (v393: the thin line under «Очерки жизни» with them — it stayed on after the logo had gone)
      [$('.vs-q',st),low,$('.vs-nm',st),$('.vs-ln',st)].forEach(e=>e&&A(e,[{opacity:1},{opacity:0}],{duration:700,easing:ease,fill:'forwards'}));
      // the blurred faces melt into the vitrine
      [$('.vs-ph',st),$('.vs-dim',st),$('.vs-nz',st)].forEach(e=>A(e,[{opacity:getComputedStyle(e).opacity},{opacity:0}],{duration:1200,delay:300,easing:'ease-in-out',fill:'forwards'}));
      A($('.vs-in',st),[{backgroundColor:'#3b3c3a'},{backgroundColor:'rgba(59,60,58,0)'}],{duration:1200,delay:300,easing:'ease-in-out',fill:'forwards'});
      // on a light inside the logo turns green (white would vanish on it)
      if(H.dataset.vt!=='g'){A($('.vs-lg.w',st),[{opacity:1},{opacity:0}],{duration:1100,delay:300,easing:'ease-in-out',fill:'forwards'});A($('.vs-lg.gr',st),[{opacity:0},{opacity:1}],{duration:1100,delay:300,easing:'ease-in-out',fill:'forwards'});}
      // the logo rises and goes in under the mat's top edge; the medallion then drops from there
      const lw=$('.vs-lgw',st),r=lw.getBoundingClientRect(),up=Math.round(r.bottom-60+6);
      /* v374: the logo goes in under the mat's own edge (60), not 27 px above it, so it is never seen on the mat */A($('.vs-in',st),[{clipPath:'inset(0px 0 0 0)'},{clipPath:'inset(60px 0 0 0)'}],{duration:1050,delay:300,easing:'ease-in-out',fill:'forwards'});
      A(lw,[{translate:'0px 0px'},{translate:`0px ${-up}px`}],{duration:950,delay:1400,easing:'cubic-bezier(.55,0,.75,.2)',fill:'forwards'});
      setTimeout(()=>st.remove(),2600);assemble(false,2250);
      /* v407: while the room comes in (logo, keys, lamps, clock, curtains, the sheet) nothing heavy runs in the background — the book is laid out after */
      window.__ocEntryBusy=true;{const free=()=>{window.__ocEntryBusy=false;};setTimeout(()=>Promise.allSettled(anims.map(a=>a.finished)).then(free),2400);setTimeout(free,9000);}
      if(nw)setTimeout(()=>{oldKey('shelf')?.click();setTimeout(()=>$('.sh-new [data-new]')?.click(),900);},7000);};
    bt.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;/* v377: the button is pressed in and comes back, so the press is felt */try{b.animate([{transform:'none',boxShadow:getComputedStyle(b).boxShadow},{transform:'translateY(3px) scale(.965)',boxShadow:b.classList.contains('vs-go')?'0 2px 6px rgba(0,0,0,.32)':getComputedStyle(b).boxShadow,offset:.4},{transform:'none'}],{duration:460,easing:'cubic-bezier(.37,0,.63,1)'});}catch(_){}window.__ocEntryBusy=true;const nw=b.classList.contains('vs-nw');/* v373: going to the whole screen happens under a short dark veil, so the jump of the size is never seen */if(window.OC_FSENTER)window.OC_FSENTER(()=>leave(nw));else leave(nw);});
    st.addEventListener('click',e=>{if(gate||!st.classList.contains('on'))return;if(!e.target.closest('.vs-low'))showAll();});
    /* v375: the whole screen comes with the first press on the start page (only the dark photo and the logo are there, so the change of size is hardly seen), under the short veil */if(!gate)st.addEventListener('pointerdown',()=>{if(window.OC_FSENTER)window.OC_FSENTER(()=>{});},{capture:true,once:true});
    addEventListener('keydown',e=>{if(left||gate||!document.getElementById('vtStart'))return;if(e.key==='Escape'||(e.key===' '&&!e.target.closest?.('input'))){if(!shown)showAll();}},true);}
  // a press during the coming finishes it at once
  addEventListener('pointerdown',()=>{if(!document.getElementById('vtStart')&&anims.length){anims.splice(0).forEach(a=>{try{a.finish();}catch(_){}});}},true);
  if(document.body)entry();else addEventListener('DOMContentLoaded',entry);

  window.OCHERKI_VITRINE=Object.assign(window.OCHERKI_VITRINE||{},{
    view:()=>H.dataset.vt,
    setView(v){if(!/^[bvgd]$/.test(v))return;if((H.dataset.vtd?'d':H.dataset.vt)===v)return;/* v356: day ↔ evening as one: for the change every colour, line, shadow and glow goes over the same .8s together *//* v377: the sheet's own frame changes at the same pace too (its tabs and buttons went first) */const fd=()=>[...document.querySelectorAll('iframe')].map(f=>{try{return f.contentDocument?.documentElement;}catch(_){return null;}}).filter(Boolean);H.classList.add('vt-swap');fd().forEach(d=>d.classList.add('vt-swap'));void H.offsetWidth;clearTimeout(this._sw);this._sw=setTimeout(()=>{H.classList.remove('vt-swap');fd().forEach(d=>d.classList.remove('vt-swap'));},1000);/* v357: «Тёмная целиком» is the dark view with a dark mat as well — every rule of Г holds, only the mat goes dark */H.dataset.vt=v==='d'?'g':v;if(v==='d')H.dataset.vtd='1';else delete H.dataset.vtd;try{localStorage.setItem('ocVitrine',v);}catch(_){}glow();},
    sync,glow,openView});
})();
