// v341/v342 — «Один стол»: the camera. The frame, the brass, the keys, the medallion, the tags and the clock stand still; the
// camera draws back from the sheet to the whole book («Рукопись») and comes down onto a spread («Книга»). A press anywhere during
// the flight lands it at once. The screens are laid out unseen while the camera hangs (their own motions run at once there).
(()=>{const H=document.documentElement,shell=document.querySelector('.shell');if(!shell||!document.startViewTransition)return;
  const ORD={write:0,manuscript:1,book:2};
  const mode=()=>{if(H.classList.contains('bk-on'))return 'book';if(shell.classList.contains('is-manuscript')||H.classList.contains('rk-on'))return 'manuscript';if(document.getElementById('bookPreviewModal')?.classList.contains('open'))return 'book';return 'write';};
  const still=()=>{try{if(localStorage.getItem('oc-cam-still')==='1')return true;}catch(_){}return matchMedia('(prefers-reduced-motion: reduce)').matches;};
  let flying=false,anims=[],queued=null,pend=0,restW=null;addEventListener('resize',()=>{restW=null;});

  // ——— time runs fast while the camera is in the air: the screens' own delays and motions are over almost at once ———
  const oST=window.setTimeout.bind(window),oCT=window.clearTimeout.bind(window),oRAF=window.requestAnimationFrame.bind(window),oCAF=window.cancelAnimationFrame.bind(window);
  /* v352: for the author's check — the address «…index.html?cam=250» makes every flight that many ms (what is left is the constructor thinking) */
  try{const m=/[?&]cam=(\d+)/.exec((window.top||window).location.search)||/[?&]cam=(\d+)/.exec(location.search);if(m)window.__ocCamMs=Math.max(60,+m[1]);}catch(_){}
  let fast=false;
  function fastOn(){if(fast)return;fast=true;
    window.setTimeout=function(fn,d,...a){if(typeof fn!=='function')return oST(fn,d,...a);return oST(fn,Math.min(+d||0,30000)/40,...a);};
    window.requestAnimationFrame=fn=>-oST(()=>fn(performance.now()),4);
    window.cancelAnimationFrame=id=>{if(id<0)oCT(-id);else oCAF(id);};}
  function fastOff(){if(!fast)return;fast=false;window.setTimeout=oST;window.requestAnimationFrame=oRAF;window.cancelAnimationFrame=id=>{if(id<0)oCT(-id);else oCAF(id);};}
  const keep=el=>!!(el&&el.closest&&el.closest('#vtTop,#vtClock,#vtFrame,[class*="oc-ball"]'));
  function finishAll(){let n=0;for(const a of document.getAnimations()){try{if(a.playState!=='running'&&a.playState!=='paused')continue;const t=a.effect?.getComputedTiming?.();if(!t||!isFinite(t.endTime))continue;const el=a.effect?.target;if(keep(el)||anims.includes(a)||String(a.effect?.pseudoElement||'').startsWith('::view-transition'))continue;a.finish();n++;}catch(_){}}return n;}
  // lay the new screen out while the old one stands frozen
  // the new table is shown live while the camera flies, so it need not be finished before the flight: once it is there (or after
  // a quarter of a second) the camera goes, and its last motions run out at once while the camera is still hovering
  // v342: the old table stands frozen (the clock too) only until the new one is there — not till it is calm: what is still coming
  // on it is finished at once while it is too faint to see (the first third of the flight)
  const settle=(need,cap)=>new Promise(res=>{const t0=performance.now();
    (function tick(){finishAll();const el=performance.now()-t0;if(need()||el>cap){res(true);return;}oST(tick,8);})();});

  // ——— v342: the camera comes closer and draws back. «Рукопись» is the whole book seen from above; «Писать» is the camera close
  // over one sheet, «Книга» close over one spread. Going up to «Рукопись» the sheet shrinks into its own cell (its other half
  // joins it — a spread), the cells round it come into view; going to «Книга» the camera comes down onto the spread of that cell.
  // The thing followed (the sheet, the spread) never leaves the eye: it is the same place on both tables ———
  /* v344: while the camera waits, a cell laid out but not yet shown counts (its fade-in runs out while the new table is faint) */let loose=false;
  const big=sel=>{let best=null,ba=0;document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(!loose&&(cs.visibility==='hidden'||+cs.opacity===0))return;const a=r.width*r.height;if(a>ba){ba=a;best=r;}});return best&&{x:best.left,y:best.top,w:best.width,h:best.height};};
  function spot(m,other){if(m==='write'){const r=big('#editorPaperWrap .editor-paper')||big('.editor-paper-wrap');if(!r)return null;const h=Math.min(r.h,r.w*1.42);return {x:r.x,y:r.y,w:r.w,h};}
    if(m==='book'){const sp=big('.bk-wrap .bk-spread')||big('.bk-spread');/* v349: to and from «Писать» the sheet's own page of the spread (the sheet lies down on it, the other page opens beside it) */if(sp&&other==='write'&&!document.querySelector('.bk-wrap .bk-spread.single')){const right=window.__ocherkiSpreadSide!=='left';return {x:right?sp.x+sp.w/2:sp.x,y:sp.y,w:sp.w/2,h:sp.h};}return sp;}
    // v342: to and from the book — the open little book on the right of «Рукопись» is the one that grows into the big one
    if(other==='book')return big('.rk-hy .hy-sp')||big('.rk-hy .hy-th.cur');
    const c=big('.rk-hy .hy-th.cur');if(!c)return null;
    // from the sheet: the page of the cell that holds it (the spread's other half joins it on the way)
    if(other==='write'){const right=window.__ocherkiSpreadSide!=='left';return {x:right?c.x+c.w/2:c.x,y:c.y,w:c.w/2,h:c.h};}
    return c;}
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,smooth=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
  // v344: the thing followed is never lost. Drawing back (to «Рукопись») all round the sheet (or the open book) goes dark first and
  // the sheet alone, still whole, comes down into its cell; coming down (from «Рукопись») the cell itself grows into the sheet and
  // the table round it comes in after. (The old way faded both whole pictures into each other: the sheet melted half way.)
  const F=36;
  function heroVars(r){if(!r){H.style.removeProperty('--cam-hx0');return;}const set=(k,v)=>H.style.setProperty(k,v.toFixed(1)+'px');set('--cam-hx0',r.x);set('--cam-hx1',r.x+r.w);set('--cam-hy0',r.y);set('--cam-hy1',r.y+r.h);}
  function zoom(src,dst,out,wb){const W=innerWidth,Hh=innerHeight;
    if(!src)src={x:W*.3,y:Hh*.3,w:W*.4,h:Hh*.4};if(!dst)dst={x:0,y:0,w:W,h:Hh};
    const r=Math.sqrt((src.w/dst.w)*(src.h/dst.h)),sc={x:src.x+src.w/2,y:src.y+src.h/2},dc={x:dst.x+dst.w/2,y:dst.y+dst.h/2};
    const o=[],n=[],oK=[],nK=[];
    for(let i=0;i<=60;i++){const t=i/60,p=out==null&&!wb?ease(t):.5-.5*Math.cos(Math.PI*t);/* v346: to and from «Писать» an even glide (the cubic one did most of its way at the very end: all came at the last moment) */const sn=Math.pow(r,1-p),so=sn/r;const P={x:sc.x+(dc.x-sc.x)*p,y:sc.y+(dc.y-sc.y)*p};
      /* v346: the two tables pass into each other while the sheet flies — never an empty table between them (the old went before the new came) */const oo=wb?1-smooth(.3,.75,p):out==null?1-smooth(.4,.85,p):out?1-smooth(.8,.97,p):1-smooth(.55,.92,p),no=wb?smooth(.1,.5,p):out==null?smooth(.12,.6,p):out?smooth(0,.12,p):smooth(0,.1,p);
      const ok=out?1-smooth(.02,.34,p):1,nk=out===false?smooth(.25,.68,p):1;
      /* v349: the sheet alone travels; the table it leaves or comes onto only breathes a little about the cell (it was blown up four,
         five times: a huge blurred page filled the screen before anything could be seen) */
      let oT=`translate(${(P.x-so*sc.x).toFixed(2)}px,${(P.y-so*sc.y).toFixed(2)}px) scale(${so.toFixed(5)})`,nT=`translate(${(P.x-sn*dc.x).toFixed(2)}px,${(P.y-sn*dc.y).toFixed(2)}px) scale(${sn.toFixed(5)})`,oO=oo,nO=no;
      if(out===true){const g=1+(Math.min(1.15,Math.max(1,r))-1)*(1-p);nT=`translate(${(dc.x*(1-g)).toFixed(2)}px,${(dc.y*(1-g)).toFixed(2)}px) scale(${g.toFixed(5)})`;nO=smooth(.05,.5,p);}
      if(out===false){const g=1+(Math.min(1.15,Math.max(1,1/r))-1)*p;oT=`translate(${(sc.x*(1-g)).toFixed(2)}px,${(sc.y*(1-g)).toFixed(2)}px) scale(${g.toFixed(5)})`;oO=1-smooth(.2,.7,p);}
      /* v349: the shading round the sheet is a motion of its own — mixed into the flight it kept the whole flight off the graphics
         card (on the main thread every busy moment there was a jerk in the air: v341 had no such shading and flew evenly) */
      o.push({offset:t,opacity:(+oO).toFixed(3),transform:oT});oK.push({offset:t,'--cam-k':ok.toFixed(3)});
      n.push({offset:t,opacity:(+nO).toFixed(3),transform:nT});nK.push({offset:t,'--cam-k':nk.toFixed(3)});}
    return {o,n,oK,nK};}
  try{CSS.registerProperty({name:'--cam-k',syntax:'<number>',inherits:false,initialValue:'1'});}catch(_){}

  // the key that was pressed lights at once (the next table is laid out while the camera hangs), and the balloon stays where it hangs
  const keysOf=()=>[...document.querySelectorAll('#vtTop .vk[data-k]')];
  function light(to){keysOf().forEach(k=>{if(k.dataset.k==='more')return;k.style.transition='none';k.classList.toggle('on',k.dataset.k===to);});}
  function unlight(){keysOf().forEach(k=>k.style.removeProperty('transition'));}
  const balls=()=>[document.querySelector('.oc-ball-cv'),document.querySelector('.oc-ball-hit')];
  function name(on){balls().forEach((el,i)=>{if(el)el.style.viewTransitionName=on?'cam-ball'+i:'';});}
  // and nothing on the new table slides into place after the camera has stopped («Так ляжет», its keys): they stand where they belong
  function calmOn(){clearTimeout(calmOn.t);H.classList.add('cam-calm');}
  function calmOff(){clearTimeout(calmOn.t);calmOn.t=oST(()=>H.classList.remove('cam-calm'),1000);}
  function fly(from,to,run,done,ms){flying=true;light(to);calmOn();oRAF(()=>oRAF(()=>fly2(from,to,run,done,ms)));}
  function fly2(from,to,run,done,ms){const dur=+(window.__ocCamMs||ms||800);/* v353: 1.1 s → 0.8 s (the author: a little quicker, but not the jerk of 0.25 s) */const src=spot(from,to);let dst=null;if(from==='write'&&src)restW=src;
    H.classList.add('cam-fly');H.dataset.camTo=to;name(true);
    /* v347: the old table is taken as a picture for one frame only — the new one is laid out afterwards, live, under that picture
       (it was laid out inside the picture-taking: the whole screen, the clock too, stood still until it was ready). While it is
       being laid out the picture stands still over it and the clock goes on; then the camera flies */
    /* v348: nothing of an earlier flight is left on the pictures */H.getAnimations().forEach(a=>{if(String(a.effect?.pseudoElement||'').startsWith('::view-transition'))try{a.cancel();}catch(_){}});
    let vt;try{vt=oSVT(()=>{});}catch(e){fastOff();window.__ocCam=false;flying=false;calmOff();H.classList.remove('cam-fly');name(false);unlight();run();done&&done();return;}
    let holds=[];const o={duration:dur,easing:'linear',fill:'both'};
    const go=()=>{/* v349: to and from «Книга» as to and from «Рукопись»: the sheet lies down on its page / the page grows into the sheet */const out=from==='write'?true:to==='write'?false:null;H.classList.toggle('cam-out',out===true);H.classList.toggle('cam-in',out===false);if(out!=null)heroVars(out?src:dst);
      const wb=(from==='write'&&to==='book')||(from==='book'&&to==='write');const z=zoom(src,dst,out,wb);anims=[H.animate(z.o,{...o,pseudoElement:'::view-transition-old(root)'}),H.animate(z.n,{...o,pseudoElement:'::view-transition-new(root)'})];if(out!=null)anims.push(H.animate(z.oK,{...o,pseudoElement:'::view-transition-old(root)'}),H.animate(z.nK,{...o,pseudoElement:'::view-transition-new(root)'}));holds.forEach(a=>{try{a.cancel();}catch(_){}});holds=[];
      /* the new table is live: while it is still faint the camera aims again at where its cell has really come to rest */
      [120].forEach(t=>oST(()=>{if(anims.length<2||(to==='write'&&restW))return;const d=spot(to,from);if(!d||!dst||Math.abs(d.x-dst.x)+Math.abs(d.y-dst.y)+Math.abs(d.w-dst.w)<2)return;dst=d;if(out===false)heroVars(dst);const z2=zoom(src,dst,out,wb);try{anims[0].effect.setKeyframes(z2.o);anims[1].effect.setKeyframes(z2.n);if(anims[3]){anims[2].effect.setKeyframes(z2.oK);anims[3].effect.setKeyframes(z2.nK);}}catch(_){}},t));
      if(rush){rush=false;hurry();}
      if(window.__ocCamPause)anims.forEach(a=>a.pause());};
    vt.ready.then(()=>{H.classList.add('cam-live');const ho={duration:60000,fill:'both'};
      holds=[H.animate([{opacity:1},{opacity:1}],{...ho,pseudoElement:'::view-transition-old(root)'}),H.animate([{opacity:0},{opacity:0}],{...ho,pseudoElement:'::view-transition-new(root)'})];
      oRAF(()=>{const T0=performance.now();window.__ocCam=true;fastOn();try{run();}catch(e){console.error(e);}const T1=performance.now();
        let Tm=0,last='';settle(()=>{if(mode()!==to)return false;if(!Tm)Tm=performance.now();loose=true;const d=spot(to,from);loose=false;if(!d)return false;const k=[d.x,d.y,d.w,d.h].map(Math.round).join();const ok=k===last;last=k;return ok;},260).then(()=>{loose=true;dst=spot(to,from);loose=false;/* v347: «Писать» is aimed at where its sheet rests (it may still be coming back from aside) */if(to==='write'&&restW)dst=restW;window.__ocCamT={run:Math.round(T1-T0),mode:Tm?Math.round(Tm-T1):-1,settle:Math.round(performance.now()-T1)};go();
          const t1=performance.now();(function fin(){finishAll();if(performance.now()-t1<320)oST(fin,16);else{fastOff();window.__ocCam=false;if(from==='write'||to==='write')(function hold(){if(!flying)return;finishAll();oST(hold,120);})();/* v349: looked at five times less often (each look went through every motion on the page, each frame) */}})();});});
    }).catch(e=>{window.__ocCamErr=String(e);});vt.finished.catch(e=>{window.__ocCamErr=String(e);});
    vt.finished.finally(()=>{holds.forEach(a=>{try{a.cancel();}catch(_){}});holds=[];/* v348: the flight's own motions go with it (they stayed on, held at their end: the next flight began from the last one's end — an empty table, a swollen book — and only then flew) */anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];flying=false;rush=false;H.classList.remove('cam-fly','cam-out','cam-in','cam-live');heroVars(null);calmOff();name(false);unlight();delete H.dataset.camTo;window.__ocCam=false;fastOff();
      /* the last press wins: a key pressed in flight replaces the rest of a long way */const q=queued;queued=null;if(q)whenCalm(q);else if(done)done();});}
  // v342: a press kept for after the flight waits till the book has finished opening or closing (else the book, still coming, won)
  const calm=()=>{const s=window.__ocBkState?.();return !s||(!s.busy&&!s.wait);};
  function whenCalm(f,t0=performance.now()){if(calm()||performance.now()-t0>4000){f();return;}oST(()=>whenCalm(f,t0),40);}
  // a press during the flight lands the camera at once
  // v342: … not with a jump: the rest of the flight runs out quickly (a fifth of a second), then the next one starts
  /* v344: a press while the new table is still being laid out (the camera not yet moving) hurries the flight once it starts */let rush=false;
  const hurry=()=>{if(flying&&!anims.length)rush=true;anims.forEach(a=>{try{const T=a.effect.getComputedTiming(),left=(T.endTime||0)-(a.currentTime||0);if(left>200)a.updatePlaybackRate(Math.max(a.playbackRate,left/180));}catch(_){}});};
  addEventListener('pointerdown',e=>{if(!flying)return;if(e.target?.closest?.('#vtTop .vk'))return;hurry();},true);

  // ——— every way of going from one table to another passes here ———
  function cam(target,run,ms){if(H.classList.contains('vt')&&!flying&&!calm()){const tok=++pend;whenCalm(()=>{if(tok!==pend)return;pend=0;cam(target,run,ms);});return;}if(pend)pend=0;const from=mode();
    if(!H.classList.contains('vt')||still())return run(target);
    /* v342: in flight every press is kept for the landing — even one for the table the camera is just leaving (it was lost) */
    if(flying){queued=()=>cam(target,run);hurry();return;}
    if(!(from in ORD)||!(target in ORD)||from===target)return run(target);
    // the long way, «Писать» ↔ «Книга», goes through «Рукопись» and hovers over it
    /* v347: «Писать» ↔ «Книга» in one flight, straight (it went through «Рукопись»: two flights, twice as long) */
    /* v347: «Писать» ↔ «Книга» straight: a shorter flight (the sheet and the spread are much of a size) */const wbms=(from==='write'||target==='write')&&(from==='book'||target==='book')?660:ms;/* v353: 0.9 → 0.66 s, in step with the 0.8 s flight */
    if(target==='book')return prep(()=>fly(from,target,()=>run(target),null,wbms));
    fly(from,target,()=>run(target),null,wbms);}
  // the book is laid out before the camera goes up to it (a book being laid out under a flying camera froze the flight); if that
  // takes longer than a moment the girl runs in the middle meanwhile
  function prep(go){let fresh=0;try{fresh=window.__ocherkiBook?.fresh?.()||0;}catch(_){}const steps=window.__ocherkiBookInSteps;
    if(fresh||!steps)return go();
    flying=true;light('book');let shown=false;const t=oST(()=>{shown=true;window.__ocherkiGirl?.(true);},1200);
    const t0=performance.now();let gone=false;const done=()=>{if(gone)return;gone=true;oCT(t);flying=false;
      if(!shown)return go();/* she stays a second at least, and has gone before the camera goes */oST(()=>{window.__ocherkiGirl?.(false);oST(go,460);},Math.max(0,1000-(performance.now()-t0-1200)));};
    try{steps(done,null,true);}catch(_){done();}oST(done,30000);}
  // another fade asked for while the camera is in the air (the room's light, a key's own fade) would cut the flight short: it is
  // done at once instead, without a fade of its own
  const oSVT=document.startViewTransition.bind(document);
  document.startViewTransition=function(cb){if(!flying)return oSVT(cb);let p;try{p=Promise.resolve(typeof cb==='function'?cb():undefined);}catch(e){p=Promise.reject(e);}
    const d=p.then(()=>{});d.catch(()=>{});return {ready:d,finished:d,updateCallbackDone:d,skipTransition(){}};};
  let raw=null;
  // v345: the book is laid out ahead — when the hand rests (no key, no click for 2.5 s on «Писать») or as it comes over «Рукопись» /
  // «Книга» — so that going there the camera does not wait for it (the first way to «Рукопись» stood still for most of a second)
  function warm(){try{const B=window.__ocherkiBook;if(!B||flying||!H.classList.contains('vt')||mode()!=='write'||B.fresh())return;B.ready();}catch(_){}}
  /* v346: no idle laying-out in the background any more (it ran every few seconds and slowed the leafing and the typing) — only when the hand goes to the key */
  addEventListener('pointerover',e=>{if(e.target?.closest?.('#vtTop .vk[data-k="manuscript"],#vtTop .vk[data-k="book"]'))oRAF(warm);},true);
  window.OC_CAM={raw:m=>raw?.(m),go:cam,mode,flying:()=>flying||pend>0,anims:()=>anims};
  const wrap=()=>{const f=window.OCHERKI_SET_MODE;if(!f||f._cam)return;const g=m=>cam(m,x=>f(x));g._cam=true;g._soon=true;window.OCHERKI_SET_MODE=g;raw=f;};
  wrap();setInterval(wrap,1000);
})();
