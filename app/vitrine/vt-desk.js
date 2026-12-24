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
  const zone=()=>{const W=innerWidth,Hh=innerHeight;return {W,H:Hh,L:84,R:W-84,T:232,B:Hh-136};};

  /* ——— «Писать» ——— */
  // the sheet's own box (as vitrine.js lays it): top 205, bottom 150 over the window's bottom
  const sheetBox=()=>{const avail=Math.max(380,innerHeight-355);let h=avail,w=Math.round(h*.707);if(w<540)w=Math.min(540,Math.round(h*.826));if(w>860){w=860;h=Math.round(860/.707);}
    return {w,h,t:205+Math.max(0,Math.round((avail-h)/2))};};
  const COLW=130,CAPH=34;
  let col=null,cap=null,ref=null;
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
    cap.querySelector('.vt-cap-pg').addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(!b)return;e.stopPropagation();$(`.wp-pg [data-pg="${b.dataset.pg}"]`)?.click();});
    return true;}
  // the column shows the open sheet's photographs (the same ones the sheet's card opens)
  let sig='';
  function fillCol(){if(!col)return;const o=OC();let list=[];try{list=o?.sheetPhotos?.()||[];}catch(_){}
    const can=!!FD()?.getElementById('activeSheet')?.classList.contains('oc-can-photo');
    const s=(can?1:0)+'|'+list.map(r=>(r.id||'')+':'+String(r.src).slice(-24)).join(',');if(s===sig)return;sig=s;
    col.classList.toggle('no-photo',!can);
    col.querySelector('.vt-col-list').innerHTML=list.map(r=>`<img data-id="${String(r.id||'').replace(/"/g,'&quot;')}" src="${String(r.src).replace(/"/g,'%22')}" alt="" draggable="false">`).join('');}
  // the caption row mirrors «Так ляжет»'s own caption, its ‹ 1 из 2 › and its «обновить» (stale = lit)
  function syncCap(){if(!cap)return;const t=$('.wp-cap')?.textContent?.trim()||'так ляжет в книге';const ct=cap.querySelector('.vt-cap-t');if(ct.textContent!==t)ct.textContent=t;
    const pg=$('.wp-pg'),pgs=cap.querySelector('.vt-cap-pg');pgs.classList.toggle('on',!!pg?.classList.contains('on'));const n=pg?.querySelector('span')?.textContent||'';const ps=pgs.querySelector('span');if(ps.textContent!==n)ps.textContent=n;
    pg?.querySelectorAll('[data-pg]').forEach(b=>{const m=pgs.querySelector(`[data-pg="${b.dataset.pg}"]`);if(m)m.disabled=b.disabled;});
    ref?.classList.toggle('stale',!!$('.wp-item.ref')?.classList.contains('is-stale'));}
  function layWrite(){const z=zone(),g=sheetBox();
    const colL=Math.round(z.W/2-COLW/2),capT=g.t+8,SB=g.t+g.h;
    // the sheet: in the middle of the left half (between the zone's left edge and the column)
    const f=$('#v35SheetFrame');let sx=0;if(f){const cur=parseFloat(H.style.getPropertyValue('--e-sx'))||0;const d=FD(),a=d?.getElementById('activeSheet');const fr=f.getBoundingClientRect(),ar=a?.getBoundingClientRect();
      if(ar&&ar.width>100){const cx=fr.left+ar.left+ar.width/2;sx=Math.round(cur+((z.L+colL)/2-cx));}else sx=cur;}
    // «Так ляжет»: in the middle of the right half, its bottom on the sheet's bottom
    // v357: «так ляжет в книге» on top, the page in the middle, «обновить» under it; the button's foot on the sheet's foot
    const rl=colL+COLW,cx=(rl+z.R)/2,pTop=capT+CAPH+14,RB=46,pBot=SB-RB-18;const S=Math.max(300,Math.min(pBot-pTop,z.R-rl-80)),P=S/.9,pT=Math.round(pTop+(pBot-pTop-S)/2);
    setv('--e-sx',sx+'px');setv('--e-cl',colL+'px');setv('--e-ct',capT+'px');setv('--e-ch',(SB-capT)+'px');
    setv('--e-pl',Math.round(cx-P/2)+'px');setv('--e-pt',pT+'px');setv('--e-ps',Math.round(P)+'px');
    setv('--e-capx',Math.round(cx)+'px');setv('--e-capt',Math.round(pT-CAPH-14)+'px');setv('--e-reft',Math.round(SB-RB)+'px');
    // the boy's plate (invisible): his soles on the page's top edge, in its middle
    const PW=200;setv('--e-kl',Math.round(cx-PW*.62)+'px');setv('--e-kt',pT+'px');setv('--e-kw',PW+'px');}

  /* ——— «Рукопись» ——— */
  // the clock stays above the mat (its colour, as everywhere); where its pendulum passes over the thumbnails' frame it is cut out by
  // the frame's own shape — it goes behind the thumbnails
  let clipK='';
  function clipClock(on){const clk=document.getElementById('vtClock');if(!clk)return;const l=on&&$('.rk-hy .hy-left');const r=l&&l.getBoundingClientRect();
    if(!r||r.width<50){if(clipK){clipK='';clk.style.removeProperty('clip-path');}return;}
    const t=getComputedStyle(clk).transform;const M=new DOMMatrix(t==='none'?undefined:t);const k=1/(M.a||1),I=M.inverse();
    const R=(parseFloat(getComputedStyle(l).borderTopLeftRadius)||18)*k,p0=I.transformPoint({x:r.left,y:r.top}),p1=I.transformPoint({x:r.right,y:r.bottom});
    const f=n=>n.toFixed(1);const d=`M-3000 -3000H3000V3000H-3000Z M${f(p0.x+R)} ${f(p0.y)}H${f(p1.x-R)}A${f(R)} ${f(R)} 0 0 1 ${f(p1.x)} ${f(p0.y+R)}V${f(p1.y-R)}A${f(R)} ${f(R)} 0 0 1 ${f(p1.x-R)} ${f(p1.y)}H${f(p0.x+R)}A${f(R)} ${f(R)} 0 0 1 ${f(p0.x)} ${f(p1.y-R)}V${f(p0.y+R)}A${f(R)} ${f(R)} 0 0 1 ${f(p0.x+R)} ${f(p0.y)}Z`;
    if(d!==clipK){clipK=d;clk.style.setProperty('clip-path',`path(evenodd,'${d}')`);}}
  // «+ фото» in the strip: as tall as the photographs and level with them
  function fitAdd(){const fs=$('.rk-hy .hy-fs'),add=fs?.querySelector('.hy-fs-add'),im=fs&&[...fs.querySelectorAll('img')].find(i=>i.getBoundingClientRect().width>20);if(!add||!im)return;
    const ir=im.getBoundingClientRect(),ar=add.getBoundingClientRect();const py=parseFloat(fs.style.getPropertyValue('--fs-py'))||parseFloat(getComputedStyle(add).top)||0;
    const ph=Math.round(ir.height),ny=Math.round(py+(ir.top-ar.top));if(Math.abs(ar.height-ph)>.5)fs.style.setProperty('--fs-ph',ph+'px');if(Math.abs(ir.top-ar.top)>.5)fs.style.setProperty('--fs-py',ny+'px');}

  /* ——— the evening light: the lamps' pools over the table and the LED strip inside the columns (CSS fades them with the view) ——— */
  function lights(){if(!document.querySelector('.vt-ldim')){['vt-lglow','vt-ldim'].forEach(c=>{const d=document.createElement('div');d.className=c;d.setAttribute('aria-hidden','true');document.body.appendChild(d);});}
    document.querySelectorAll('.rk-hy .hy-pl,.rk-hy .hy-left,.rk-hy .hy-fs,.vt-col,.bk-board .bk-keys,.bk-board .bk-vars,.vt-bktray').forEach(e=>{if(!e.querySelector(':scope>.vt-led')){const d=document.createElement('i');d.className='vt-led';d.setAttribute('aria-hidden','true');e.prepend(d);}});}

  // the menu of compositions stands as high as the book: its top on the book's top, its foot on the book's foot
  function fitVars(){const sp=$('.bk-board .bk-spread'),v=$('.bk-board .bk-vars');if(!sp||!v)return;const r=sp.getBoundingClientRect();if(r.height<100)return;
    const t=Math.round(r.top)+'px',h=Math.round(r.height)+'px';if(v.style.getPropertyValue('--vt-bkt')!==t)v.style.setProperty('--vt-bkt',t);if(v.style.getPropertyValue('--vt-bkh')!==h)v.style.setProperty('--vt-bkh',h);}
  /* the book's menus open beside their key; the keys stand at the right edge, so in the window the menu opens to their left */
  function fitMenus(){document.querySelectorAll('.bk-cmenu:not([hidden])').forEach(m=>{const r=m.getBoundingClientRect(),R=innerWidth-84;if(r.right<=R)return;
    const k=document.querySelector('.bk-board .bk-keys')?.getBoundingClientRect();const x=k&&k.width?k.left-r.width-16:R-r.width;m.style.left=Math.round(Math.max(84,x))+'px';});}
  const watchMenus=()=>document.querySelectorAll('.bk-cmenu').forEach(m=>{if(m._vtw)return;m._vtw=1;new MutationObserver(fitMenus).observe(m,{attributes:true,attributeFilter:['hidden','style']});});

  /* ——— the loop: cheap, only what changed ——— */
  let raf=0;const tick=()=>{raf=0;if(!H.classList.contains('vt'))return;if(!build())return;
    if(H.dataset.vtm==='write'){layWrite();fillCol();syncCap();}
    lights();watchMenus();
    const rk=H.dataset.vtm==='manuscript'&&H.classList.contains('rk-on');clipClock(rk);if(rk)fitAdd();
    if(H.dataset.vtm==='book')fitVars();
    /* while the camera flies the frame moves: the cut follows it every frame */if(rk&&window.OC_CAM?.flying?.())ask();};
  const ask=()=>{if(!raf)raf=requestAnimationFrame(tick);};
  addEventListener('resize',ask);setInterval(ask,700);
  new MutationObserver(ask).observe(H,{attributes:true,attributeFilter:['data-vtm','class']});
  ask();
  window.OC_VTDESK={zone,ask};
})();
