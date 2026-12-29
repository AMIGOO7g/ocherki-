/* v378: the real timer, kept before the camera speeds the page's timers up behind the curtains */window.__vtOST=window.__vtOST||window.setTimeout.bind(window);
/* v357 — the desk's layout, the same on every monitor: everything is measured from the mat (60/60/60/96), not from the window's width.
   «Писать»: the sheet on the left half, «Фото листа» as a recessed column under the medallion, «Так ляжет» large on the right half.
   «Рукопись»: one top line and one bottom line for the thumbnails' frame, the middle column and the photo strip. */
(()=>{
  const H=document.documentElement,$=s=>document.querySelector(s);
  const mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
  const FW=()=>document.getElementById('v35SheetFrame')?.contentWindow,FD=()=>{try{return FW()?.document;}catch(_){return null;}};
  const OC=()=>{try{return FW()?.OC_SHEET;}catch(_){return null;}};
  const setv=(k,v)=>{const s=String(v);if(H.style.getPropertyValue(k)!==s)H.style.setProperty(k,s);};
  // the working zone: 24 px in from the mat on the left and right, ~40 px over the brass at the bottom, under the medallion at the top
  const zone=()=>{const W=innerWidth,Hh=innerHeight;const CW=W-240,L=Math.round((W-CW)/2);return {W,H:Hh,L,R:W-L,T:244,B:Hh-156};};

  /* ——— «Писать» ——— */
  // the sheet's own box (as vitrine.js lays it): top 205, bottom 150 over the window's bottom
  const sheetBox=()=>{const avail=Math.max(380,innerHeight-436);let h=avail,w=Math.round(h*.707);if(w<540)w=Math.min(540,Math.round(h*.826));if(w>1100){w=1100;h=Math.round(1100/.707);}
    return {w,h,t:244+Math.max(0,Math.round((avail-h)/2))};};
  const COLW=130,CAPH=34;let sedge=null;
  /* m15: the boy stands on «Так ляжет» when it is open, on the sheet's top edge (right) when it is hidden */
  window.__vtPlate=()=>H.dataset.vtm!=='write'?document.querySelector('.ws-ttl.on'):document.querySelector('.vt-sedge');
  let col=null,cap=null,ref=null,tab=null,hide=null;
  const ICAM='<svg viewBox="0 0 24 24"><path d="M4 8h3l1.6-2.2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.6"/></svg>';
  const IREF='<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4v4h-4"/></svg>';
  function build(){
    const shell=$('.shell');if(!shell||col)return !!col;
    col=mk('div','vt-col','<b class="vt-col-h">фото<br>листа</b><button type="button" class="vt-col-add" aria-label="Добавить фото на этот лист"><i>+</i>фото</button><div class="vt-col-list"></div>');
    shell.appendChild(col);
    col.querySelector('.vt-col-add').addEventListener('click',e=>{e.stopPropagation();const d=FD();(d?.getElementById('addPhotoBtn')||d?.querySelector('#activeSheet .oc-cam'))?.click();});
    col.querySelector('.vt-col-list').addEventListener('click',e=>{const im=e.target.closest('img[data-id]');if(!im)return;e.stopPropagation();
      const api=FW()?.OC_PHOTO_CARD;if(!api||api.isOpen())return;const r=im.getBoundingClientRect();
      im.style.visibility='hidden';const back=()=>{im.style.visibility='';sig='';};
      if(!api.open(im.dataset.id,r,{home:()=>im.getBoundingClientRect(),done:back}))back();});
    cap=mk('div','vt-cap','<span class="vt-cap-t">так ляжет в книге</span><span class="vt-cap-pg"><button type="button" data-pg="-1" aria-label="Предыдущая страница листа">‹</button><span></span><button type="button" data-pg="1" aria-label="Следующая страница листа">›</button></span>');
    shell.appendChild(cap);
    /* v357: «обновить» — a large capsule with its word, centred under «Так ляжет» (the small round sign was hard to see) */
    ref=mk('button','vt-cap-ref vt-ref','<span class="i">'+IREF+'</span><span>обновить</span>');ref.type='button';ref.setAttribute('aria-label','Обновить страницу книги');shell.appendChild(ref);
    ref.addEventListener('click',e=>{e.stopPropagation();$('.wp-item.ref button')?.click();});
    tab=mk('button','vt-wtab','<span class="a">‹</span><span class="t">так ляжет в книге</span><i class="ax" aria-hidden="true"></i>');tab.type='button';tab.setAttribute('aria-label','Показать, как лист ляжет в книге');shell.appendChild(tab);
    hide=mk('button','vt-whide','<span class="i"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6" transform="rotate(180 12 12)"/></svg></span><span>скрыть</span>');hide.type='button';hide.setAttribute('aria-label','Скрыть страницу книги');shell.appendChild(hide);
    /* v375: the tab opens and closes the page itself; «скрыть» is gone. Everything that moves — the page with its tab, the sheet, «фото
       листа» — is measured where it stands, laid in its new place at once and carried there by one movement on the compositor (no steps,
       nothing laid out again on the way); the page is renewed only once it stands, and only if it is out of date */
    const WE='cubic-bezier(.55,.05,.3,1)',WD=1100;
    const wpo=on=>{const els=[$('#v35SheetFrame'),col,tab,$('.shell .wp-pane'),cap,sedge].filter(Boolean),b0=els.map(e=>e.getBoundingClientRect().left);
      els.forEach(e=>e.getAnimations().forEach(a=>{if(a.__wp)a.cancel();}));
      H.classList.toggle('vt-wpo',on);H.classList.add('vt-wpm');clearTimeout(wpo.t);wpo.t=setTimeout(()=>H.classList.remove('vt-wpm'),WD+60);tab.setAttribute('aria-label',on?'Убрать страницу книги':'Показать, как лист ляжет в книге');try{layWrite();}catch(_){}wpAnim=performance.now()+WD+80;/* nothing is measured again while they move */
      els.forEach((e,i)=>{const sc=parseFloat(getComputedStyle(e).scale)||1,rr=e.getBoundingClientRect(),d=(b0[i]-rr.left)/sc;ledWith(e,rr,b0[i]-rr.left);/* the page is shown at 90 %: its own movement is drawn at that size too */if(Math.abs(d)<.5)return;/* v380: on the compositor (an added movement is played by the page itself, frame by frame, between its other work: it went in steps) */const own=getComputedStyle(e).transform;try{const a=e.animate([{transform:(own&&own!=='none'?own+' ':'')+'translateX('+d+'px)'},{transform:(own&&own!=='none'?own+' ':'')+'translateX(0px)'}],{duration:WD,easing:WE});a.__wp=1;/* one start for all, the light's too */const t0=document.timeline.currentTime;a.startTime=t0;e._vtLed?.getAnimations().forEach(x=>{x.startTime=t0;});}catch(_){}});
      ask();setTimeout(()=>{dirty=true;ask();},WD+100);if(on)setTimeout(()=>{if(H.classList.contains('vt-wpo')&&$('.wp-item.ref')?.classList.contains('is-stale'))$('.wp-item.ref button')?.click();},WD+150);};tab.addEventListener('click',e=>{e.stopPropagation();wpo(!H.classList.contains('vt-wpo'));});hide.addEventListener('click',e=>{e.stopPropagation();wpo(false);});
    cap.querySelector('.vt-cap-pg').addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(!b)return;e.stopPropagation();$(`.wp-pg [data-pg="${b.dataset.pg}"]`)?.click();});
    return true;}
  // the column shows the open sheet's photographs (the same ones the sheet's card opens)
  let sig='',unseen=false;
  {let t=0;window.addEventListener('oc-copy',()=>{clearTimeout(t);t=setTimeout(()=>{sig='';fillCol();},200);});}/* v388: a screen copy that comes later replaces the original in the column */
  function fillCol(){if(!col)return;const o=OC();let list=[];try{list=o?.sheetPhotos?.()||[];}catch(_){}
    const can=!!FD()?.getElementById('activeSheet')?.classList.contains('oc-can-photo');
    const s=(can?1:0)+'|'+list.map(r=>(r.id||'')+':'+String(r.src).slice(-24)).join(',');if(s===sig)return;sig=s;
    col.classList.toggle('no-photo',!can);
    /* v388: the column shows the photo's screen copy (the original was decoded whole for a little picture); the photo is known by its id */const scr=u=>{const O=window.OcScreen;if(!O)return u;const c=O.get(u);if(c)return c;O.want(u);return u;};
    const L=col.querySelector('.vt-col-list');L.innerHTML=list.map(r=>`<img data-id="${String(r.id||'').replace(/"/g,'&quot;')}" src="${String(scr(r.src)).replace(/"/g,'%22')}" alt="" draggable="false">`).join('');
    L.scrollTop=0;L.querySelectorAll('img').forEach(i=>{if(!i.complete)i.addEventListener('load',fitCol,{once:true});});fitCol();}
  /* v395: the column grows and shrinks smoothly with the number of photos (it jumped from sheet to sheet); its height is measured as it
     would stand and then eased to it (capped by the sheet's height; past four photos the list scrolls) */
  function fitCol(){if(!col)return;const h0=col.offsetHeight;/* read where it stands mid-way, then the old easing goes */col.getAnimations().forEach(a=>{if(a.effect?.getKeyframes?.().some(k=>k.height))a.cancel();});col.style.height='auto';const h1=col.offsetHeight;col.style.height=h1+'px';
    if(h0&&Math.abs(h1-h0)>=1){const T={duration:520,easing:'cubic-bezier(.22,.75,.25,1)'};col.animate([{height:h0+'px'},{height:h1+'px'}],T);
      /* v396: its evening ring grows with it in the same movement (it caught up only after the plate had stopped) */
      const o=col._vtLed;if(o&&H.dataset.vt==='g'){const r=col.getBoundingClientRect();o.getAnimations().forEach(a=>{if(a.effect?.getKeyframes?.().some(k=>k.height))a.cancel();});
        Object.assign(o.style,{left:Math.round(r.left)+'px',top:Math.round(r.top)+'px',width:Math.round(r.width)+'px',height:h1+'px'});o._k='';
        try{o.animate([{height:h0+'px'},{height:h1+'px'}],T);}catch(_){}col._ledHold=performance.now()+540;}}}
  // the caption row mirrors «Так ляжет»'s own caption, its ‹ 1 из 2 › and its «обновить» (stale = lit)
  function syncCap(){if(!cap)return;const t=$('.wp-cap')?.textContent?.trim()||'так ляжет в книге';const ct=cap.querySelector('.vt-cap-t');if(ct.textContent!==t)ct.textContent=t;
    const pg=$('.wp-pg'),pgs=cap.querySelector('.vt-cap-pg');pgs.classList.toggle('on',!!pg?.classList.contains('on'));const n=pg?.querySelector('span')?.textContent||'';const ps=pgs.querySelector('span');if(ps.textContent!==n)ps.textContent=n;
    pg?.querySelectorAll('[data-pg]').forEach(b=>{const m=pgs.querySelector(`[data-pg="${b.dataset.pg}"]`);if(m&&m.disabled!==b.disabled)m.disabled=b.disabled;});
    const st=!!$('.wp-item.ref')?.classList.contains('is-stale'),op=H.classList.contains('vt-wpo');ref?.classList.toggle('stale',st);/* v362: the tab breathes from the first change until the page is opened (the page refreshes itself in the background, so «stale» alone lasts only ~2 s) */if(op)unseen=false;else if(st)unseen=true;tab?.classList.toggle('vt-pulse',unseen&&!op);}
  /* v359: one sheet in the middle; «Фото листа» fixed at its left; «Так ляжет» hidden behind a tab at the right edge. The tab slides
     the sheet to the left and lays the page at its right, nearly as tall as the sheet; «скрыть» brings the sheet back to the middle */
  const M=50,TABS=92;let pgIn=0,pgTop=0,pgH=0,wpAnim=0;
  function layWrite(){const z=zone(),g=sheetBox(),open=H.classList.contains('vt-wpo');
    const capT=g.t/* v372: «фото листа» level with the sheet top */,SB=g.t+g.h,sw=g.w;
    const KEYH=40;/* m18: the keys reach 40 below the sheet's foot, into the cascade's room: the page is nearly as tall as the sheet */const P=Math.round(Math.min(g.h-KEYH,(z.R-z.L)-(COLW+M+sw+TABS+M+M)));/* m16: the round «скрыть» and «обновить» under the page, their bottom level with the sheet's */
    const grp=COLW+M+sw+(open?TABS+M+P:0),gL=open?Math.round(z.L+((z.R-z.L)-grp)/2):Math.round(z.W/2-sw/2)-M-COLW;
    const sL=gL+COLW+M,colL=gL;
    const f=$('#v35SheetFrame');let sx=0;if(f){const cur=parseFloat(H.style.getPropertyValue('--e-sx'))||0;const d=FD(),a=d?.getElementById('activeSheet');const fr=f.getBoundingClientRect(),ar=a?.getBoundingClientRect();
      /* v375: measured from where the frame stands without its shift (read mid-slide, the live position sent it the wrong way and made it tremble) */if(performance.now()<wpAnim)sx=cur;else if(ar&&ar.width>100){const live=parseFloat(getComputedStyle(f).translate)||0,x=fr.left-live+ar.left;sx=Math.round(sL-x);}else sx=cur;}
    /* v375: the page keeps its open place always; closed it only stands moved under the curtain (one movement, no jump of its place) */const grpO=COLW+M+sw+TABS+M+P,gLO=Math.round(z.L+((z.R-z.L)-grpO)/2),pl=gLO+COLW+M+sw+TABS+M,cx=pl+P/2,pT=g.t;/* m15: the page as tall as the sheet, level with it top and bottom */
    setv('--e-sx',sx+'px');setv('--e-cl',colL+'px');setv('--e-ct',capT+'px');setv('--e-ch',(SB-capT)+'px');
    const pd=Math.round((P/.9-P)/2);/* v365: the page keeps the book's shape — a tall format makes it narrower, centred in its place (it stayed square) */const bw=parseFloat(H.style.getPropertyValue('--book-page-w'))||1,bh=parseFloat(H.style.getPropertyValue('--book-page-h'))||1,ar=Math.min(1,bw/bh),PWd=Math.round(P/.9*ar);setv('--e-pl',Math.round(cx-PWd/2)+'px');setv('--e-pt',pT+'px');setv('--e-ps',Math.round(P/.9)+'px');setv('--e-pw',PWd+'px');/* the pane shows its page at 90 % */
    setv('--e-capx',Math.round(pl)+'px');setv('--e-capt',Math.round(pT-CAPH-14)+'px');setv('--e-reft',Math.round(pT+P+16)+'px');setv('--e-pcx',Math.round(cx)+'px');
    /* v382: written once a frame (it was written twice, two values, each a style pass of the whole page) */if(!pgH)setv('--e-tabt',Math.round(g.t+g.h/2)+'px');setv('--e-bb',Math.round(g.t+g.h)+'px');if(!sedge){sedge=document.createElement('i');sedge.className='vt-sedge';document.body.appendChild(sedge);}{const css=open?`left:${Math.round(pl+P-430)}px;top:${pT}px;width:300px`:`left:${Math.round(sL+sw-260)}px;top:${g.t}px;width:300px`;if(sedge._css!==css){sedge._css=css;sedge.style.cssText=css;}}
    /* v375: the tab is part of the page — flush on its left edge, at its middle; closed, the two stand moved together so that only the
       tab looks out from under the right curtain */{const pn=$('.shell .wp-pane'),pg=pn?.querySelector('.wp-page');if(pn&&pg&&performance.now()>=wpAnim){const A=pn.getBoundingClientRect(),B=pg.getBoundingClientRect();if(B.width>50){const cs=getComputedStyle(pn),mv=parseFloat(cs.translate)||0;/* the pane shows its page at 90 %: the page's seen edge, against the pane's own place */pgIn=(B.left-mv)-parseFloat(cs.left);pgTop=B.top-parseFloat(cs.top);pgH=B.height;}}
      const tw=tab?.offsetWidth||46,W=innerWidth,pageL=Math.round(cx-PWd/2)+pgIn,wpx=open?0:Math.round((W-246)-pageL);
      setv('--e-tabx',Math.round(pageL-tw+wpx)+'px');setv('--e-wpx',wpx+'px');if(pgH)setv('--e-tabt',Math.round(pT+pgTop+pgH/2)+'px');}
    const PW=200;setv('--e-kl',Math.round(cx-PW*.62)+'px');setv('--e-kt',pT+'px');setv('--e-kw',PW+'px');}

  /* ——— «Рукопись» ——— */
  // the clock stays above the mat (its colour, as everywhere); where its pendulum passes over the thumbnails' frame it is cut out by
  // the frame's own shape — it goes behind the thumbnails
  // «+ фото» in the strip: as tall as the photographs and level with them
  function fitAdd(){const fs=$('.rk-hy .hy-fs'),add=fs?.querySelector('.hy-fs-add'),im=fs&&[...fs.querySelectorAll('img')].find(i=>i.getBoundingClientRect().width>20);if(!add||!im)return;
    const ir=im.getBoundingClientRect(),ar=add.getBoundingClientRect();const py=parseFloat(fs.style.getPropertyValue('--fs-py'))||parseFloat(getComputedStyle(add).top)||0;
    const ph=Math.round(ir.height),ny=Math.round(py+(ir.top-ar.top));if(Math.abs(ar.height-ph)>.5)fs.style.setProperty('--fs-ph',ph+'px');if(Math.abs(ir.top-ar.top)>.5)fs.style.setProperty('--fs-py',ny+'px');}

  /* ——— the evening light: the lamps' pools over the table and the LED strip inside the columns (CSS fades them with the view) ——— */
  /* v359: the plates' light lies over the evening's shade (it was under it and the shade put it out): one glowing ring per plate,
     drawn above the dimming layer, following the plate */
  const LEDSEL='.rk-hy .hy-pl,.rk-hy .hy-left,.rk-hy .hy-fs,.vt-col,.bk-board .bk-keys,.bk-board .bk-vars,.rk-hy .hy-cp';
  // the plate's own visibility through its ancestors (a plate fading with its screen takes its light with it)
  const effOp=e=>{let o=1;for(let x=e;x&&x!==document.body;x=x.parentElement){const c=getComputedStyle(x);if(c.display==='none'||c.visibility==='hidden')return 0;o*=+c.opacity;if(o<.02)return 0;}return o;};
  let hot=0;
  /* v361: the book's strip tray lets the mouse through, so its hover is the strip's */
  const hov=e=>e.matches(':hover');
  /* v381: the evening light round a plate moves with the plate, by the same movement on the graphics card (it stood, then caught up
     in steps): when the plate is carried by «Так ляжет», and when it slides in or out by its own transition (the compositions) */
  function ledWith(e,rr,dx){const o=e._vtLed;if(!o||H.dataset.vt!=='g'||Math.abs(dx)<.5)return;o.getAnimations().forEach(a=>a.cancel());
    Object.assign(o.style,{left:Math.round(rr.left)+'px',top:Math.round(rr.top)+'px',width:Math.round(rr.width)+'px',height:Math.round(rr.height)+'px'});o._k='';
    try{o.animate([{translate:dx+'px 0px'},{translate:'0px 0px'}],{duration:1100,easing:'cubic-bezier(.55,.05,.3,1)'});}catch(_){}e._ledHold=performance.now()+1120;}
  /* v382: the lights live in one layer over the room; while the compositions' plate goes under the book (or comes out from under it),
     the layer is cut where the book lies — its light goes under the book with it (it ran over the page) */
  function ledBox(){let b=document.querySelector('body>.vt-ledbox');if(!b){b=document.createElement('div');b.className='vt-ledbox';b.setAttribute('aria-hidden','true');document.body.appendChild(b);}return b;}
  /* v410: while the book and the draft change places, the lights go under the curtains with their plates (they glowed over the cloth) */
  function ledHole(e,on){const b=ledBox();if(!on){b.style.clipPath='';return;}const sp=e.matches('.bk-board .bk-vars')&&document.querySelector('.bk-board .bk-spread');
    const cl=$('.vt-curt.l')?.getBoundingClientRect(),cr=$('.vt-curt.r')?.getBoundingClientRect(),dk=H.classList.contains('dk-move')&&cl&&cr&&cl.width>0&&cr.width>0;
    if(!sp&&!dk){b.style.clipPath='';return;}const X0=dk?Math.round(cl.right)+'px':'0',X1=dk?Math.round(cr.left)+'px':'100%';let hole='';
    if(sp){const r=sp.getBoundingClientRect(),L=Math.round(r.left),T=Math.round(r.top),R=Math.round(r.right),B=Math.round(r.bottom);hole=`,${L}px ${T}px,${R}px ${T}px,${R}px ${B}px,${L}px ${B}px,${L}px ${T}px`;}
    b.style.clipPath=`polygon(evenodd,${X0} 0,${X1} 0,${X1} 100%,${X0} 100%,${X0} 0${hole})`;}
  /* v400: a plate moved by a script's own motion (the compositions' plate sliding out in «Книга») takes its light with it, lit, as one
     moved by a transition does (the light stood where the plate would stop and came on only after it: its left part dark, then lighting) */
  const LEDP=['transform','clipPath','translate'],kfOf=a=>{try{return a.effect?.getKeyframes?.()||[];}catch(_){return [];}};
  function ledSlide(e,o){const tr=e.getAnimations().filter(a=>a.playState==='running'&&(a.transitionProperty?/^(transform|clip-path)$/.test(a.transitionProperty):kfOf(a).some(k=>LEDP.some(p=>p in k))));
    if(!tr.some(a=>a.transitionProperty?a.transitionProperty==='transform':kfOf(a).some(k=>'transform' in k||'translate' in k)))return false;if(o._mv&&tr.every(a=>o._mv.has(a)))return true;
    const cs=getComputedStyle(e),m=new DOMMatrixReadOnly(cs.transform==='none'?undefined:cs.transform),tl=cs.translate&&cs.translate!=='none'?cs.translate.split(' ').map(parseFloat):[0,0],r0=e.getBoundingClientRect(),r={left:r0.left-(tl[0]||0),top:r0.top-(tl[1]||0),width:r0.width,height:r0.height};
    o.getAnimations().forEach(a=>a.cancel());o._mv=new WeakSet(tr);o._k='';ledHole(e,true);
    const opT=e.getAnimations().find(a=>a.transitionProperty==='opacity'),opW=tr.find(a=>!a.transitionProperty&&kfOf(a).some(k=>'opacity' in k)),fin=opT?+(opT.effect.getKeyframes().slice(-1)[0]?.opacity??cs.opacity):opW?+(kfOf(opW).slice(-1)[0]?.opacity??1):+cs.opacity,op=(e.parentElement?effOp(e.parentElement):1)*fin;
    /* its light fades as the plate fades, in the same time (it took 1.6 s: a ring stood where the plate had gone); v410: a plate that only
       slides is lit at once, as it is (its light came 1.6 s late after the draft, rising from nothing) */if(opT){const t=opT.effect.getTiming();o.style.setProperty('transition-duration',t.duration+'ms','important');o.style.setProperty('transition-delay',Math.max(0,t.delay-(opT.currentTime||0))+'ms','important');}else{o.style.setProperty('transition-duration','0ms','important');o.style.setProperty('transition-delay','0ms','important');}
    Object.assign(o.style,{left:Math.round(r.left-m.m41)+'px',top:Math.round(r.top-m.m42)+'px',width:Math.round(r.width/(m.a||1))+'px',height:Math.round(r.height/(m.d||1))+'px',borderRadius:cs.borderTopLeftRadius,opacity:Math.max(0,Math.min(1,op)).toFixed(2)});
    tr.forEach(a=>{const pr=a.transitionProperty?[a.transitionProperty==='clip-path'?'clipPath':'transform']:[...LEDP,'opacity'];const kf=kfOf(a).map(k=>{const f={offset:k.offset,easing:k.easing};pr.forEach(p=>{if(p in k)f[p]=k[p];});return f;});const t=a.effect.getTiming();
      /* v410: a plate that stays where it slid (the book's plates behind the curtain while the draft is out) keeps its light there too —
         the light came back to the plate's old place and glowed there for seconds */
      try{const b=o.animate(kf,{duration:t.duration,delay:t.delay,easing:t.easing,fill:t.fill});b.currentTime=a.currentTime;b.onfinish=()=>{o._k='';o._mv=null;ledHole(e,false);o.style.removeProperty('transition-duration');o.style.removeProperty('transition-delay');dirty=true;ask();};}catch(_){}});
    hot=Math.max(hot,performance.now()+200);return true;}
  function ledRings(){if(H.dataset.vt!=='g'){document.querySelectorAll('.vt-ledo').forEach(e=>{e.style.opacity='0';e._k='';});return;}
    const els=[...document.querySelectorAll(LEDSEL)];els.forEach(e=>{let o=e._vtLed;if(!o){o=e._vtLed=document.createElement('i');o.className='vt-ledo';if(e.closest('.bk-board'))o.dataset.bk='1';o.setAttribute('aria-hidden','true');ledBox().appendChild(o);}
      if(e._ledHold>performance.now())return;if(ledSlide(e,o))return;
      const r=e.getBoundingClientRect(),cs=getComputedStyle(e),op=effOp(e),vis=r.width>20&&r.height>20&&op>.02;
      const k=[r.left,r.top,r.width,r.height].map(Math.round).join(',')+':'+op.toFixed(2)+(hov(e)?'h':'');if(o._k===k)return;o._k=k;o.getAnimations().forEach(a=>{if(a.effect?.getTiming?.().fill==='forwards')a.cancel();});
      if(!vis){o.style.opacity='0';return;}Object.assign(o.style,{left:Math.round(r.left)+'px',top:Math.round(r.top)+'px',width:Math.round(r.width)+'px',height:Math.round(r.height)+'px',borderRadius:cs.borderTopLeftRadius,opacity:op.toFixed(2)});o.classList.toggle('hot',hov(e));});
    document.querySelectorAll('.vt-ledo').forEach(o=>{if(!els.some(e=>e._vtLed===o))o.style.opacity='0';});}
  /* v359: the menus stand in the middle of the window; everything else dims and softens under them */
  function menuVeil(){const m=[...document.querySelectorAll('.oc-chpick.on,.vt-bkch.on,.oc-shelf.on')].find(x=>x.getBoundingClientRect().height>60);let v=$('.vt-mveil');
    if(!v){v=document.createElement('div');v.className='vt-mveil';v.setAttribute('aria-hidden','true');document.body.appendChild(v);}
    H.classList.toggle('vt-menu',!!m);}
  /* v359: «Книга» on one grid — the compositions' plate, the book, the keys' plates and the thumbnails' strip: the same air from the
     mat and between each other (M), the side plates from the book's top to the strip's foot */
  /* v359: «Книга» as in v358 (the compositions' plate at the left as tall as the book, the two plates at the right), with air:
     50 under the medallion, 60 over the mat; from the book to the thumbnails' strip the same gap as from the book to its side
     plates (G); the strip one caption line high */
  function layBook(){const sp=$('.bk-board .bk-spread'),st=$('.bk-stripv'),med=$('#vtTop .med'),kl=$('.bk-board .bk-kl');if(!sp||!st||!med)return;
    const z=zone(),SW=184,G=40,TH=150,CU=250+40,mb=med.getBoundingClientRect().bottom;let T=Math.round(mb+50);const B=innerHeight-96-60;
    const ow=sp.offsetWidth,oh=sp.offsetHeight;if(ow<100||oh<60)return;
    /* v365: 40 between the book, its side plates and the strip; the plates stay 40 clear of the curtains (250 deep in «Книга») */const aw=Math.min(z.R-z.L,z.W-2*CU)-2*(SW+G),ah=B-T-G-TH;const k=Math.min(1.8,aw/ow,ah/oh);/* m15: it may grow past its own size where the screen allows */const bw=Math.round(ow*k),bh=Math.round(oh*k);
    T+=Math.max(0,Math.round(((B-T)-(bh+G+TH))/2));/* a wide screen: the group stands in the middle of the height */
    /* v394: every size is read first and only then written — reading after each write made the browser lay the whole book out again
       several times a frame (the longest stall of the change to «Книга» on a slow computer) */
    const sl=Math.round(z.W/2-bw/2);const o=sp.offsetParent?sp.offsetParent.getBoundingClientRect():{left:0,top:0},spL=sp.offsetLeft,spT=sp.offsetTop;
    const so=st.offsetParent?st.offsetParent.getBoundingClientRect():{left:0,top:0},stT=st.offsetTop,klH=kl?kl.offsetHeight:0;
    setv('--bk-s',k.toFixed(4));setv('--bk-tx',Math.round(sl-(o.left+spL)-(ow-bw)/2)+'px');setv('--bk-ty',Math.round(T-(o.top+spT))+'px');
    setv('--bk-sty',Math.round(T+bh+G-(so.top+stT))+'px');/* v377: the strip stands exactly under the spread as it is seen — the spread is scaled, the strip kept its unscaled width (in the upright format it fell short of both edges) */st.style.setProperty('left',Math.round(sl-so.left)+'px','important');st.style.setProperty('width',bw+'px','important');setv('--bk-sth',TH+'px');
    setv('--bk-vl',(sl-G-SW)+'px');setv('--bk-kl',(sl+bw+G)+'px');setv('--bk-klt',T+'px');
    if(kl)setv('--bk-krt',(T+klH+14)+'px');}

  /* m19: the evening light as in the old constructor — not a white veil but the table's own cloth, brighter, seen only where the
     light falls (a soft, heavily blurred mask): pools under the lamps and the scallops of the hidden spots behind the mat's top edge */
  let litK='';
  function litMask(){const l=document.querySelector('.vt-lit');if(!l)return;const W=innerWidth,Hh=innerHeight,k=W+'x'+Hh;if(litK===k)return;litK=k;
    const y0=10,sh=Math.round(Hh*.30),xs=[.24,.38,.62,.76].map(f=>Math.round(W*f)),lamps=[250,W-295];
    const sc=x=>`<path d='M${x-10},${y0} C${x-44},${y0+40} ${x-92},${y0+sh*.45} ${x-104},${y0+sh} L${x+104},${y0+sh} C${x+92},${y0+sh*.45} ${x+44},${y0+40} ${x+10},${y0} Z' fill='url(#g)' filter='url(#b)'/>`;
    const lp=x=>`<ellipse cx='${x}' cy='230' rx='250' ry='240' fill='#fff' fill-opacity='1' filter='url(#c)'/><ellipse cx='${x}' cy='520' rx='200' ry='400' fill='#fff' fill-opacity='.45' filter='url(#c)'/>`;
    const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(W/4)}' height='${Math.round(Hh/4)}' viewBox='0 0 ${W} ${Hh}' preserveAspectRatio='none'><defs><filter id='b' x='-50%' y='-20%' width='200%' height='140%'><feGaussianBlur stdDeviation='22'/></filter><filter id='c' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='60'/></filter><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.78'/><stop offset='.3' stop-color='#fff' stop-opacity='.45'/><stop offset='.65' stop-color='#fff' stop-opacity='.14'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient></defs>${xs.map(sc).join('')}${lamps.map(lp).join('')}</svg>`;
    const u=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;l.style.webkitMaskImage=l.style.maskImage=u;
    const h=document.querySelector('.vt-hot');if(h)h.style.background=xs.map(x=>`radial-gradient(ellipse 34px 14px at ${x}px ${y0+4}px,rgba(255,252,242,.6),rgba(255,248,232,.15) 60%,transparent 100%)`).join(',');}
  addEventListener('resize',()=>{litK='';litMask();});
  function lights(){const sh=document.querySelector('.shell');if(sh&&!sh.querySelector(':scope>.vt-wall')){const w=document.createElement('div');w.className='vt-wall';w.setAttribute('aria-hidden','true');const dd=sh.querySelector(':scope>.desk-day');dd?dd.after(w):sh.prepend(w);}
    if(!document.querySelector('body>.vt-curt')){['l','r'].forEach(c=>{const d=document.createElement('div');d.className='vt-curt '+c;d.setAttribute('aria-hidden','true');/* v411: the dark-hall cloth of the cinema, faded in over the room's */d.innerHTML='<i class="nt"></i>';document.body.appendChild(d);});}
    if(sh&&!sh.querySelector(':scope>.vt-lit')){const w=sh.querySelector(':scope>.vt-wall');const l=document.createElement('div');l.className='vt-lit';l.setAttribute('aria-hidden','true');(w||sh.firstChild)?.after?.(l);const h=document.createElement('div');h.className='vt-hot';h.setAttribute('aria-hidden','true');l.after(h);}
    litMask();
    const fm=document.getElementById('vtFrame');if(fm&&!fm.querySelector('.vt-bevel')){const b=document.createElement('div');b.className='vt-bevel';fm.querySelector('.vt-brass')?.before(b);}
    if(!document.querySelector('.vt-ldim')){['vt-lglow','vt-ldim'].forEach(c=>{const d=document.createElement('div');d.className=c;d.setAttribute('aria-hidden','true');document.body.appendChild(d);});}
}

  // the menu of compositions stands as high as the book: its top on the book's top, its foot on the book's foot
  function fitVars(){const sp=$('.bk-board .bk-spread'),v=$('.bk-board .bk-vars');if(!sp||!v)return;const r=sp.getBoundingClientRect();if(r.height<100)return;
    const t=H.style.getPropertyValue('--bk-T')||Math.round(r.top)+'px',h=H.style.getPropertyValue('--bk-H')||Math.round(r.height)+'px';if(v.style.getPropertyValue('--vt-bkt')!==t)v.style.setProperty('--vt-bkt',t);if(v.style.getPropertyValue('--vt-bkh')!==h)v.style.setProperty('--vt-bkh',h);}
  /* the book's menus open beside their key; the keys stand at the right edge, so in the window the menu opens to their left */
  function fitMenus(){document.querySelectorAll('.bk-cmenu:not([hidden])').forEach(m=>{const r=m.getBoundingClientRect(),R=innerWidth-84;if(r.right<=R)return;
    const k=document.querySelector('.bk-board .bk-keys')?.getBoundingClientRect();const x=k&&k.width?k.left-r.width-16:R-r.width;m.style.left=Math.round(Math.max(84,x))+'px';});}
  const watchMenus=()=>{document.querySelectorAll('.bk-cmenu').forEach(m=>{if(m._vtw)return;m._vtw=1;new MutationObserver(fitMenus).observe(m,{attributes:true,attributeFilter:['hidden','style']});});
    /* v366: the blur under a menu starts the moment the menu opens (it waited for the next 0.7 s pass of the loop, so the menu unfolded first and only then everything softened) */
    document.querySelectorAll('.oc-chpick,.vt-bkch').forEach(m=>{if(m._vtv)return;m._vtv=1;new MutationObserver(menuVeil).observe(m,{attributes:true,attributeFilter:['class']});});};

  /* ——— the loop: cheap, only what changed ——— */
  /* v380: the room is laid out only when something it depends on has changed (a size, a class, a menu, the format) — the 0.7 s pass
     measured the whole page every time, though nothing had moved (a sixth of the editor's time at rest) */
  let dirty=true,lastFull=0;const RO=new ResizeObserver(()=>{dirty=true;ask();});const roSeen=new WeakSet();
  const roWatch=()=>{['#editorPaperWrap','.shell .wp-pane','.shell .wp-page','#v35SheetFrame','.bk-board .bk-spread','.bk-stripv','.rk-hy','#vtFrame','.ws-left'].forEach(q=>{const e=document.querySelector(q);if(e&&!roSeen.has(e)){roSeen.add(e);try{RO.observe(e);}catch(_){}}});};
  let raf=0;const tick=()=>{raf=0;if(!H.classList.contains('vt'))return;if(!build())return;
    {const now=performance.now();if(!dirty&&now>=hot&&!window.OC_CAM?.flying?.()&&now-lastFull<3000&&now>=wpAnim)return;dirty=false;lastFull=now;roWatch();}
    if(H.dataset.vtm==='write'){layWrite();fillCol();syncCap();}
    lights();ledRings();menuVeil();watchMenus();
    const rk=H.dataset.vtm==='manuscript'&&H.classList.contains('rk-on');if(rk)fitAdd();
    if(H.dataset.vtm==='book'){layBook();fitVars();}
    /* while the camera flies the frame moves: the cut follows it every frame */if(window.OC_CAM?.flying?.()||performance.now()<hot){/* v378: behind shut curtains nothing moves on the screen — laid out a few times a second, not every frame */if(H.classList.contains('vt-cu'))window.__vtOST(ask,120);else ask();}};
  const ask=()=>{if(!raf)raf=requestAnimationFrame(tick);};
  const dask=()=>{dirty=true;ask();};/* v381: a plate that begins to slide: its light goes with it from the first frame */addEventListener('transitionrun',e=>{if(H.dataset.vt==='g'&&(e.propertyName==='transform'||e.propertyName==='clip-path')&&e.target.matches?.(LEDSEL))dask();},true);addEventListener('resize',dask);addEventListener('oc-format',dask);setInterval(ask,700);
  document.addEventListener('click',()=>{dirty=true;requestAnimationFrame(()=>{watchMenus();menuVeil();ask();});},true);/* v366: a menu just made on this click is caught at once */
  /* v410: the thumbnails' strip lights its tray (it lies over it): the strip's hover counts too — the tray lit up and went out seconds late */
  const LEDH=LEDSEL+',.bk-stripv';document.addEventListener('mouseover',e=>{if(H.dataset.vt==='g'&&e.target.closest?.(LEDH))dask();},{passive:true});document.addEventListener('mouseout',e=>{if(H.dataset.vt==='g'&&e.target.closest?.(LEDH))dask();},{passive:true});
  /* v378: the room is laid out every frame for 1.6 s only when the screen itself changes — any class on the page used to start it (the page's classes change all the time, so it ran nearly always, measuring the whole layout every frame) */
  const HOTC=/^(rk-on|bk-on|bk-closing|vt-e0|vt-e1|vt-cu|vt-drape-go|oc-shown|vt-menu|cam-live|vt-swap)$/;
  new MutationObserver(l=>{let h=false;for(const m of l){if(m.attributeName!=='class'){h=true;break;}const a=new Set((m.oldValue||'').split(/\s+/)),b=new Set(H.className.split(/\s+/));for(const c of a)if(!b.has(c)&&HOTC.test(c)){h=true;break;}if(!h)for(const c of b)if(!a.has(c)&&HOTC.test(c)){h=true;break;}if(h)break;}if(h)hot=performance.now()+1600;dirty=true;ask();}).observe(H,{attributes:true,attributeOldValue:true,attributeFilter:['data-vtm','data-vt','class']});
  ask();
  window.OC_VTDESK={zone,ask};
})();
/* v367: «во весь экран» — a round key with the same arrow as «так ляжет», in the mat over the medallion. Arrow up = open to the whole
   screen, arrow down = fold back. The whole page (index.html) goes full screen, so the browser's tabs and white bar disappear; the
   size of everything stays the same (the scale comes from the screen). Entering the constructor («Продолжить книгу» / «Начать новую
   книгу») opens it to the whole screen at once. Esc (the browser's own) folds it, and the key turns its arrow by itself. */
(()=>{const H=document.documentElement;if(!H.classList.contains('vt'))return;
  let P;try{P=parent.document;}catch(_){P=document;}
  const isFull=()=>!!(P.fullscreenElement||P.webkitFullscreenElement);
  const go=on=>{try{if(on){const el=P.documentElement;(el.requestFullscreen||el.webkitRequestFullscreen)?.call(el,{navigationUI:'hide'})?.catch?.(()=>{});}
    else if(isFull())(P.exitFullscreen||P.webkitExitFullscreen)?.call(P)?.catch?.(()=>{});}catch(_){}};
  const b=document.createElement('button');b.type='button';b.className='vt-full';b.innerHTML='<i class="ax" aria-hidden="true"></i><span class="tip"></span>';
  const sync=()=>{const f=isFull();b.classList.toggle('is-full',f);const t=f?'Свернуть':'Во весь экран';b.setAttribute('aria-label',t);b.querySelector('.tip').textContent=t;};
  b.addEventListener('click',e=>{e.stopPropagation();go(!isFull());});
  document.body.appendChild(b);sync();
  P.addEventListener('fullscreenchange',sync);P.addEventListener('webkitfullscreenchange',sync);
  /* v373: entering the constructor: the screen goes quietly dark, the browser turns to the whole screen under the dark, the page
     settles to its new size, and the dark melts away (the jump of the size was seen) */
  /* v375: asked again while it is still going (the first press on the start page, then a button), the second waits for the first */let fsQ=null;
  window.OC_FSENTER=cb0=>{if(fsQ){fsQ.push(cb0);return;}if(isFull()||!(P.documentElement.requestFullscreen||P.documentElement.webkitRequestFullscreen)){cb0();return;}fsQ=[cb0];const cb=()=>{const q=fsQ;fsQ=null;q.forEach(f=>{try{f();}catch(e){console.error(e);}});};
    /* v377: each step goes to the journal, so where the jump comes from is seen on the author's own screen */const J=t=>{try{(window.OCHERKI_JOURNAL||P.defaultView?.OCHERKI_JOURNAL)?.add('весь экран',t+' · '+innerWidth+'×'+innerHeight);}catch(_){}};J('нажатие');
    const v=P.createElement('div');v.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#2b2c2a;opacity:0;pointer-events:none';P.body.appendChild(v);
    const E='cubic-bezier(.37,0,.63,1)',a=v.animate([{opacity:0},{opacity:1}],{duration:450,easing:E,fill:'forwards'});/* v375: softer — 0.45 s in, 1 s out */
    let done=false;const after=()=>{if(done)return;done=true;J(isFull()?'экран сменился':'экран не сменился');P.removeEventListener('fullscreenchange',after);P.removeEventListener('webkitfullscreenchange',after);
      /* v374: the veil stays until the window has stopped changing size (no resize for .35 s, at most 2.5 s), then the room is laid out
         under it, and only then does it lift */
      const pw=P.defaultView||window,t0=performance.now();let last=performance.now();const rs=()=>{last=performance.now();};pw.addEventListener('resize',rs);
      const calm=()=>{const n=performance.now();if(n-last<350&&n-t0<2500){setTimeout(calm,60);return;}pw.removeEventListener('resize',rs);
        J('размер устоялся');try{cb();}catch(e){console.error(e);}setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{J('вуаль уходит');const lr=()=>J('размер сменился после вуали');pw.addEventListener('resize',lr);setTimeout(()=>pw.removeEventListener('resize',lr),3000);v.animate([{opacity:1},{opacity:0}],{duration:1000,easing:E,fill:'forwards'}).onfinish=()=>v.remove();})),250);};
      setTimeout(calm,120);};
    a.onfinish=()=>{J('вуаль закрыла');P.addEventListener('fullscreenchange',after);P.addEventListener('webkitfullscreenchange',after);go(true);setTimeout(after,1200);};};
})();
/* v375: the first entry — the sheet, «фото листа» and the tab wait while the curtains come in; then the sheet with its plate rises
   from below and the tab looks out from under the right curtain */
(()=>{const H=document.documentElement;H.classList.add('vt-e0','vt-dark0','dk-enter');let gone=false;
  /* v377: in the evening the lamps light up last, slowly, once everything stands */const lit=()=>{if(!H.classList.contains('vt-dark0'))return;H.classList.add('vt-lampup');H.classList.remove('vt-dark0');setTimeout(()=>H.classList.remove('vt-lampup'),2200);};addEventListener('vt-entry-done',()=>setTimeout(lit,150),{once:true});
  /* v414: the room opens straight on the draft — behind it the book opens unseen (no camera, no sheet), then the draft comes out
     from under the left curtain and its tongues after it (the sheet «Пишу» used to rise here) */
  const go=()=>{if(gone)return;gone=true;
    if(!H.classList.contains('vt')){H.classList.remove('vt-e0');dispatchEvent(new Event('vt-entry-done'));return;}
    H.classList.remove('vt-e0');
    let ended=false;const end=()=>{if(ended)return;ended=true;H.classList.remove('dk-enter');dispatchEvent(new Event('vt-entry-done'));};
    const tryIn=()=>{if(!window.OC_DOCK){setTimeout(tryIn,60);return;}window.OC_DOCK.enter().then(end,end);};tryIn();setTimeout(end,16000);};
  addEventListener('vt-drape-in',()=>setTimeout(go,60),{once:true});
  /* v414: the book is opened unseen while the keys and the lamps come (after the logo has gone), so the draft can come at once after the curtains */
  /* v414: the book is laid out chapter by chapter from the start screen on (held while the room's pieces come in), then opened unseen behind the curtains */
  /* v414: the book is laid out in the background (camera.js, chapter by chapter, from the start screen on), then opened unseen behind the curtains */
  {let opened=false;const t0=performance.now();const openBook=()=>{if(opened)return;const B=window.__ocherkiBook;if(document.getElementById('vtStart')||window.__ocEntryBusy||!window.OC_CAM||!B||(!B.fresh?.()&&performance.now()-t0<30000)){setTimeout(openBook,120);return;}opened=true;window.__ocBookUnseen=true;try{if(H.dataset.vtm!=='book')window.OC_CAM.raw('book');}catch(e){console.warn('entry book',e);}setTimeout(()=>{window.__ocBookUnseen=false;},3000);};
    setTimeout(openBook,300);addEventListener('vt-drape-in',()=>{window.__ocEntryBusy=false;openBook();},{once:true});}
  /* without the curtains (no graphics card, or their pictures did not come) it goes as soon as the room is shown */
  /* v386: counted from leaving the start page */let t0=Date.now();(function wait(){if(gone)return;if(document.getElementById('vtStart'))t0=Date.now();const shown=H.classList.contains('oc-shown')&&!document.getElementById('vtStart');
    if(shown&&(!window.OC_DRAPE||(!window.OC_DRAPE.ok&&Date.now()-t0>8000)))setTimeout(go,600);else if(Date.now()-t0<90000)setTimeout(wait,200);else go();})();
})();
/* v384: the PDF girl's place — on the lower edge of the window, between the left curtain and the photographs' plate */
(function(){const H=document.documentElement;const put=()=>{const g=document.querySelector('.bk-girl');if(!g||!H.classList.contains('vt'))return;if(!g.classList.contains('pdf')){if(g.classList.contains('vt-gl'))g.classList.remove('vt-gl');g.style.removeProperty('left');g.style.removeProperty('top');return;}
  const w=document.querySelector('#vtFrame .win');if(!w)return;const W=w.getBoundingClientRect();
  if(!g.classList.contains('vt-gl'))g.classList.add('vt-gl');const im=g.querySelector('img'),ih=im?im.getBoundingClientRect().height||200*1.54:308,gr=g.getBoundingClientRect();
  /* v389: on the medallion's axis, above the book's name (the height as it was) */const md=document.querySelector('#vtTop .med'),M=md&&md.getClientRects().length?md.getBoundingClientRect():null,cx=M?M.left+M.width/2:W.left+W.width/2;g.style.setProperty('left',Math.round(cx-gr.width/2)+'px','important');g.style.setProperty('top',Math.round(W.bottom-gr.height+ih*(1-.834))+'px','important');};
  const go=()=>{const g=document.querySelector('.bk-girl');if(!g){setTimeout(go,500);return;}new MutationObserver(put).observe(g,{attributes:true,attributeFilter:['class']});addEventListener('resize',put);};go();})();
