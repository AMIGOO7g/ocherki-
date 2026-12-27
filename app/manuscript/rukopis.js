// «Рукопись» (v236) — the chapter's sheets on the same desk, as little changed as can be.
// The writing sheet stays where it is: the sheet in the middle IS it (its size, its place, its shadow). The clean stack at the left
// becomes the pile of the sheets already passed (the one just before on top); its plate names the chapter — «Глава 1 · Карс · 3 из 9»
// (a press on it shows all the chapters). «Так ляжет» goes off to the right and the sheets still to come fan out there from under the
// middle one, each smaller and lying deeper than the one before; after the last one lies a dashed empty sheet: «+ лист», «+ эпизод».
// The chapters stand as brass plates along the right edge; a plate is carried up or down to put its chapter elsewhere.
// The wheel (or the arrows) moves one sheet: the middle one goes onto the pile, the next comes to the middle. A press on a sheet in
// the fan brings it to the middle; a press on the middle one opens it for writing (the desk simply comes back round it).
// Everything is moved by the hand, nothing by lists: a sheet is carried — the neighbours part where it would go; held over the pile
// or the fan's far end, the sheets turn under it; held over a chapter's plate the chapter opens under the hand; let go on a plate,
// the sheet flies into that chapter's end. Every move can be taken back («вернуть») for a few seconds.
// By day the window's picture lies on every sheet as on the desk, the deeper sheets darker; at night the lamp's beam — the same
// edges and tones as on «Так ляжет» — lights them by where they lie. Everything comes and goes by fading, never at once.
// All is done by the sheet's own commands (OCHERKI_STRUCTURE_COMMAND).
(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const H=document.documentElement;
  const frame=()=>document.getElementById('v35SheetFrame');
  const send=cmd=>{try{frame()?.contentWindow?.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',...cmd},'*');}catch(_){}};
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c;};
  const sheetsWord=n=>`${n} ${plural(n,'лист','листа','листов')}`;
  const sel=u=>`.rk-sh[data-u="${CSS.escape(u)}"]`;
  const rustle=()=>{try{window.OCHERKI_PLAY_PAGE_FX?.(.45);}catch(_){}};
  const words=t=>String(t||'').replace(/\s+/g,' ').trim();
  let st=null,isOpen=false,busy=false,activeUid='',view=null,drag=null,tabDrag=null,lit='',litTab='',desk=null,scroll=0,want=0;
  addEventListener('message',e=>{const d=e.data||{};
    if(d.type==='OCHERKI_STRUCTURE_STATE'){st=d.payload||st;if(isOpen&&!drag&&!tabDrag&&!busy)render();}
    if(d.type==='OCHERKI_ACTIVE_STATE'&&d.payload?.pageUid)activeUid=d.payload.pageUid;});

  const board=document.createElement('div');board.className='rk-board';
  board.innerHTML='<div class="rk-all"></div><div class="rk-ch"><div class="rk-plate" role="button"></div><div class="rk-fan"></div><div class="rk-tabs"></div></div>'+
    '<div class="rk-undo"><span></span><button type="button">вернуть</button></div>';
  document.body.append(board);
  const $=s=>board.querySelector(s);
  const all=$('.rk-all'),chEl=$('.rk-ch'),fan=$('.rk-fan'),plate=$('.rk-plate'),tabs=$('.rk-tabs'),undoEl=$('.rk-undo');
  // the empty sheet after the chapter's last one
  const blank=document.createElement('div');blank.className='rk-blank';
  blank.innerHTML='<button type="button" data-a="page"><span>+ лист</span></button><button type="button" data-a="episode"><i class="rk-rib"></i><span>+ эпизод</span></button>';

  // ——— the book in groups: «Начало книги», each chapter, «Конец книги»
  const groups=()=>{const S=(st?.sections||[]).filter(s=>s.included!==false);const first=S.findIndex(s=>s.type==='chapter');let last=-1;S.forEach((s,i)=>{if(s.type==='chapter')last=i;});
    const sheets=list=>list.flatMap(s=>(s.pages||[]).filter(p=>p.included!==false).map(p=>({s,p})));
    const out=[],before=first<0?S:S.slice(0,first),after=last<0?[]:S.slice(last+1);let n=0;
    if(before.length)out.push({key:'begin',kind:'part',word:'Начало книги',name:'',note:before.map(s=>s.title).join(' · '),sheets:sheets(before)});
    S.forEach(s=>{if(s.type!=='chapter')return;n++;out.push({key:s.id,kind:'chapter',sec:s,word:`Глава ${n}`,name:String(s.title||'').replace(/^Глава\s*\d+\.?\s*/i,''),sheets:sheets([s])});});
    if(after.length)out.push({key:'end',kind:'part',word:'Конец книги',name:'',note:after.map(s=>s.title).join(' · '),sheets:sheets(after)});
    out.forEach(g=>{g.photos=g.sheets.flatMap(x=>(x.p.photos||[]).filter(q=>q&&q.src&&!q.isDocument)).slice(0,3);g.nph=g.sheets.reduce((a,x)=>a+(x.p.photos||[]).filter(q=>q&&q.src).length,0);
      g.first=words(g.sheets.find(x=>words(x.p.text))?.p.text).slice(0,110);});
    return out;};
  const gOf=uid=>groups().find(g=>g.sheets.some(x=>x.p.uid===uid));

  // ——— the desk's places, measured on the desk itself (the same on every screen). The middle sheet is the writing sheet as it is
  // seen: the editor's own sheet inside its frame (the frame's box is taller and starts higher)
  const bar=()=>document.querySelector('.wc.wc-w:not(.bq-car)');
  function measureDesk(){const w=document.getElementById('editorPaperWrap');const sh=w?parseFloat(getComputedStyle(w).translate)||0:0;
    let r=null;try{const f=frame(),a=f?.contentDocument?.getElementById('activeSheet');if(a){const q=a.getBoundingClientRect(),fr=f.getBoundingClientRect();if(q.width)r={left:fr.left+q.left,top:fr.top+q.top,width:q.width,height:q.height};}}catch(_){}
    if(!r){const q=w?.querySelector('.editor-paper')?.getBoundingClientRect();if(q&&q.width)r={left:q.left,top:q.top,width:q.width,height:q.height};}
    const L=document.querySelector('.ws-left'),T=document.querySelector('.ws-tabs'),b=bar()?.getBoundingClientRect();
    const box=el=>{if(!el)return null;const q=el.getBoundingClientRect(),t=parseFloat(getComputedStyle(el).translate)||0;return q.width?{left:q.left-t,top:q.top,width:q.width,height:q.height}:null;};
    desk={paper:r?{left:r.left-sh,top:r.top,width:r.width,height:r.height}:{left:innerWidth/2-330,top:110,width:660,height:900},
      pile:box(L),plate:box(T),bar:b&&b.width?{left:b.left,right:b.right,top:b.top,bottom:b.bottom,height:b.height,width:b.width}:null};
    const P=desk.paper;if(!desk.pile){const w=P.width*.52;desk.pile={left:P.left-w-108,top:P.top+P.height*.22,width:w,height:w/.707};}
    if(!desk.plate){const pl=desk.pile;desk.plate={left:pl.left-10,top:pl.top-62,width:pl.width+20,height:46};}
    try{if(!lookEl.textContent)lookEl.textContent=localStorage.getItem(lookKey())||'';}catch(_){}readLook();
    // the plates' column at the right edge, and how much of the fan fits before it
    const tw=Math.round(Math.max(130,Math.min(190,innerWidth*.09)));desk.tabs={left:innerWidth-tw-18,width:tw};
    // the sheets go under the bar's lower edge, as the writing sheet does
    board.style.setProperty('--rk-top',Math.round(desk.bar?desk.bar.bottom-14:0)+'px');
    // the lamp's beam is one picture of the whole screen, laid under every sheet from where it lies (as the window's picture is),
    // so a sheet moving carries its light with it frame by frame
    board.style.setProperty('--rk-beam',beamOf({x:0,y:0,w:innerWidth,h:innerHeight},{x:P.left,y:P.top,w:P.width,h:P.height}));return desk;}

  // the writing sheet's own look (its paper, episode line, text, number, its photographs' place), read off the editor's sheet and
  // given to the sheets here, so that the middle sheet is the writing sheet to the pixel, on any screen
  const lookEl=document.createElement('style');lookEl.id='rkLook';document.head.appendChild(lookEl);
  // (kept for this screen's size, so it is there before a chapter's sheet has been open this time)
  const lookKey=()=>'ocherkiRkLook:'+innerWidth+'x'+innerHeight;try{lookEl.textContent=localStorage.getItem(lookKey())||'';}catch(_){}
  // it is read off a chapter's sheet only (a cover or a title sheet is set otherwise), and kept till the next one
  function readLook(){try{const d=frame()?.contentDocument,a=d?.getElementById('activeSheet');if(!a)return;const W=d.defaultView,cs=e=>W.getComputedStyle(e),R=a.getBoundingClientRect();
    const sec=W.currentSection?.(),pg=W.currentPage?.();if(!sec||sec.type!=='chapter'||pg?.type==='document'||pg?.bookRole==='document')return;
    const rel=e=>{const r=e?.getBoundingClientRect();return r&&r.width?{l:r.left-R.left,t:r.top-R.top,w:r.width,h:r.height}:null;};
    const font=c=>`font-family:${c.fontFamily};font-size:${c.fontSize};line-height:${c.lineHeight};font-weight:${c.fontWeight};color:${c.color};letter-spacing:${c.letterSpacing};word-spacing:${c.wordSpacing};text-align:${c.textAlign};text-indent:${c.textIndent};hyphens:${c.hyphens}`;
    const S=cs(a),pa=a.querySelector('.paper'),ed=a.querySelector('.editor'),ep=a.querySelector('.episode-row'),en=a.querySelector('.episode'),pn=a.querySelector('.page-no');let css='';
    // v282: the sheets' paper is the writing sheet's by day and night alike (it is the same; read only by day, kept at night)
    if(!document.querySelector('.shell')?.classList.contains('is-night'))css+=`.rk-board .rk-in{background-image:${S.backgroundImage};background-color:${S.backgroundColor}}`;
    else{const k=lookEl.textContent.match(/\.rk-board \.rk-in\{[^}]*\}/);if(k)css+=k[0];}
    if(pa){const c=cs(pa),r=rel(pa);if(r)css+=`.rk-board .rk-paper{left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px;inset:auto;background-image:${c.backgroundImage};background-color:${c.backgroundColor};border:${c.border};box-shadow:${c.boxShadow}}`;}
    {const r=rel(ed);if(r)css+=`.rk-board .rk-txt{left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px;bottom:auto;${font(cs(ed))}}`;
      const pp=ed?.querySelector('p');if(pp){const c=cs(pp);css+=`.rk-board .rk-txt p{margin:${c.marginTop} 0 ${c.marginBottom};text-indent:${c.textIndent}}`;}}
    {const r=rel(ep);if(r&&en){const lc=W.getComputedStyle(ep,'::before');css+=`.rk-board .rk-epr{left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px;gap:${cs(ep).columnGap};${font(cs(en))};text-align:center}.rk-board .rk-epr::before,.rk-board .rk-epr::after{background:${lc.backgroundColor};max-width:${lc.width}}`;}}
    {const r=rel(pn);if(r)css+=`.rk-board .rk-pno{left:${r.l}px;top:${r.t}px;right:auto;${font(cs(pn))}}`;}
    // v256: the print as the writing sheet shows it — the whole card with its white margins (only the picture was measured: the
    // print in the manuscript came out smaller)
    {const pc=d.querySelector('.photo-stack .photo-card'),r=rel(pc);if(r&&pc.offsetWidth){const w=pc.offsetWidth,h=pc.offsetHeight,cs0=cs(pc);
      css+=`.rk-board .rk-ph{left:${(r.l+r.w/2-w/2).toFixed(1)}px;top:${(r.t+r.h/2-h/2).toFixed(1)}px;width:${w}px;height:${h}px;border-width:${cs0.paddingTop} ${cs0.paddingRight} ${cs0.paddingBottom} ${cs0.paddingLeft}}`;}}
    if(lookEl.textContent!==css){lookEl.textContent=css;try{localStorage.setItem(lookKey(),css);}catch(_){}}}catch(_){}}

  // ——— a sheet's place: d steps from the middle (0 the middle; below 0 — on the pile; above — the fan, each smaller and deeper)
  const SC=[1,.86,.75,.66,.58,.52],VIS=[0,.225,.177,.138,.108,.09],PILE=[[0,0,-.5],[-12,9,-2.2],[7,4,1.5]];
  let fanN=4;
  const slot=d=>{const P=desk.paper;
    if(d===0)return{x:P.left,y:P.top,s:1,r:0,z:50,o:1};
    // the pile lies as the desk's clean stack did: the top sheet, one under it turned left, one turned right (each about its middle)
    if(d<0){const L=desk.pile,a=-d,s=L.width/P.width,[ox,oy,r]=PILE[Math.min(a,3)-1],q=r*Math.PI/180,w=P.width*s/2,h=P.height*s/2;
      return{x:L.left+ox+w-(Math.cos(q)*w-Math.sin(q)*h),y:L.top+oy+h-(Math.sin(q)*w+Math.cos(q)*h),s,r,z:30-Math.min(a,9),o:a>3?0:1};}
    const a=Math.min(d,fanN+1);let edge=P.left+P.width,x=0,y=0,s=1;
    for(let k=1;k<=a;k++){s=SC[Math.min(k,5)];const w=P.width*s,h=P.height*s;x=edge+P.width*VIS[Math.min(k,5)]-w;y=P.top+(P.height-h)*.45+k*10*(P.height/944);edge=x+w;}
    return{x,y,s,r:Math.min(d,fanN)*1.2,z:50-d,o:d>fanN?0:1,depth:d};};
  const tr=p=>`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r}deg) scale(${p.s})`;
  /* v315: the chapter is laid out on the desk as a solitaire — every sheet of it at once, in rows, in its order (the fan showed a few
     and hid the rest). The sheets are the same paper, light and shadow; a sheet is carried to another place, a photo to another sheet */
  let gridOff=0,gridMax=0;
  function gridGeom(n){const P=desk.paper,top=(desk.bar?desk.bar.bottom:110)+34,left=Math.max(70,innerWidth*.055,desk.plate?desk.plate.left+desk.plate.width+28:0),right=desk.tabs.left-30,bottom=innerHeight-34,W=right-left,Hh=bottom-top,gap=Math.max(18,W*.018);
    let best=null;for(let cols=1;cols<=Math.max(1,n);cols++){const rows=Math.ceil(n/cols),s=Math.min((W-gap*(cols-1))/cols/P.width,(Hh-gap*(rows-1))/rows/P.height,.46);if(!best||s>best.s+1e-4)best={cols,rows,s};}
    if(best.s<.2){const s=.2,cols=Math.max(1,Math.floor((W+gap)/(P.width*s+gap)));best={cols,rows:Math.ceil(n/cols),s};}
    const cw=P.width*best.s,ch=P.height*best.s,used=best.cols*cw+(best.cols-1)*gap,full=best.rows*ch+(best.rows-1)*gap;
    gridMax=Math.max(0,full-Hh);gridOff=Math.max(0,Math.min(gridMax,gridOff));
    return {...best,cw,ch,gap,x0:left+(W-used)/2,y0:top+(full<Hh?(Hh-full)*.38:0)};}
  function gslot(k,n){const g=gridGeom(n),c=k%g.cols,r=Math.floor(k/g.cols),tilt=[-.6,.4,-.2,.7,-.5,.3][k%6];
    return {x:g.x0+c*(g.cw+g.gap),y:g.y0+r*(g.ch+g.gap)-gridOff,s:g.s,r:tilt,z:20+k,o:1,depth:0};}
  const gridN=ids=>(typeof ids==='number'?ids:ids.length)+(G?.kind==='chapter'?1:0);
  // a sheet as the editor draws it: its paper, the episode line (in a chapter), the text with its own line breaks, the little number;
  // its first photograph at its left edge; the large number for the pile and the fan; the light as a layer of its own
  const sheetHtml=(x,k)=>{const p=x.p,doc=p.type==='document'||p.bookRole==='document',ph=(p.photos||[]).find(q=>q&&q.src);
    // over the text: the episode's name in a chapter; elsewhere the sheet's own name (Обложка, От автора…), so each is known
    const ep=x.s.type==='chapter'?String(p.episode||'').trim():String(p.title||x.s.title||'').trim();
    return `${p.isEpisodeStart||doc?'<i class="rk-rib"></i>':''}<div class="rk-in"><i class="rk-paper"></i><i class="rk-nshade"></i><div class="rk-pno">${k+1}</div>${ep?`<div class="rk-epr"><span>${esc(ep)}</span></div>`:''}`+
      `<div class="rk-txt">${textHtml(p)}</div>${phStrip(p)}<i class="rk-lt"><i class="rk-room"><b class="rk-sun"></b><b class="rk-eve"></b><b class="rk-beam"></b></i><b class="rk-pool"></b></i><b class="rk-big">${k+1}</b></div>${ph?`<img class="rk-ph${ph.photoMode==='bw'||ph.photoMode==='grayscale'?' bw':''}" src="${esc(ph.src)}" alt="">`:''}`;};
  // the sheet's text as the editor sets it: its own marked-up text when it has one, else paragraph by paragraph (an empty line
  // between them), the editor's space after each
  /* v315: the sheet's photographs at its foot, large enough to take with the hand: to another sheet, or another place among them */
  const phStrip=p=>{const ph=(p.photos||[]).filter(q=>q&&q.src);if(!ph.length)return '';const max=6,more=ph.length-max;
    return `<div class="rk-phs">${ph.slice(0,more>0?max-1:max).map((q,i)=>`<img data-ph="${esc(q.id||'')}" data-i="${i}" class="${q.portraitHero?'hero':''}${q.photoMode==='bw'||q.photoMode==='grayscale'?' bw':''}" src="${esc(q.src)}" alt="" draggable="false">`).join('')}${more>0?`<span class="rk-phmore">+${more+1}</span>`:''}</div>`;};
  const textHtml=p=>{if(p.semanticHtml)return String(p.semanticHtml).replace(/\scontenteditable="[^"]*"/g,'');
    const parts=String(p.text||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean).slice(0,40);return parts.map(t=>`<p>${esc(t)}</p>`).join('');};
  // a sheet that is no longer of the view fades where it lies, then goes
  const retire=el=>{el.dataset.u='';el.classList.add('gone');el.style.opacity=0;el.style.pointerEvents='none';setTimeout(()=>el.remove(),520);};
  const live=()=>[...fan.children].filter(el=>el.dataset.u);

  // ——— the light. By day the window's picture laid from where the sheet lies (scaled back with it) and the deeper sheets darker;
  // at night the lamp's beam: its edges run from the bar's ends down and out, as on «Так ляжет» and the stack
  // r — the box the picture is drawn for; ref — the box whose size sets how soft the beam's edges are (the writing sheet's, as on «Так
  // ляжет» and the stack); without ref, the box itself
  function beamOf(r,ref){const b=desk.bar;if(!b)return'';ref=ref||r;const x0=b.left+44,x1=b.right-44,y=b.top+b.height*.9,sp=b.width*.3,Hh=innerHeight*1.04;
    const edge=(ex,dxs)=>{let dx=dxs,dy=Hh-y;const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=dxs>0?dy:-dy,ny=dxs>0?-dx:dx,A=Math.atan2(nx,-ny),
      L=Math.abs(r.w*Math.sin(A))+Math.abs(r.h*Math.cos(A)),Lr=Math.abs(ref.w*Math.sin(A))+Math.abs(ref.h*Math.cos(A)),k=Lr/L,t=50+((ex-(r.x+r.w/2))*nx+(y-(r.y+r.h/2))*ny)/L*100;
      return `linear-gradient(${(A*180/Math.PI).toFixed(1)}deg,rgba(150,100,50,0) ${(t-4*k).toFixed(2)}%,rgba(110,74,42,.5) ${(t+14*k).toFixed(2)}%,rgba(46,28,12,.7) ${(t+38*k).toFixed(2)}%)`;};
    // the lamp's falling off downwards, from the writing sheet's top to its foot
    const v=q=>((ref.y+ref.h*q-r.y)/r.h*100).toFixed(2)+'%';
    return edge(x1,sp)+','+edge(x0,-sp)+`,linear-gradient(180deg,rgba(160,105,50,.04) ${v(0)},rgba(140,90,42,.2) ${v(.55)},rgba(95,60,28,.46) ${v(1)})`;}
  // v268 — one mover for the sheets: each frame it lays the sheet where it is on its way and, inside it, the room's picture of light
  // by the very opposite of that place — the same numbers, the same frame — so the light stays in the room while the sheets move
  // (the sheet's own transition and the light's were two clocks: the light shook and lagged)
  const tweens=new Map();let twRaf=0;
  const easeOut=t=>1-Math.pow(1-t,3),easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const lerp=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,r:a.r+(b.r-a.r)*k,s:a.s+(b.s-a.s)*k});
  // v277: the room's light inside a sheet is drawn only over the sheet's own place on the screen (it was the whole screen's picture
  // in every sheet: a dozen screen-sized layers changed together at a change of light, and the screen blinked white)
  function apply(el,q){el._pc=q;el.style.transform=tr(q);const room=el.querySelector('.rk-room');
    if(room){room.style.transform=`translate(2px,2px) scale(${(1/q.s).toFixed(5)}) rotate(${-q.r}deg) translate(${(-q.x).toFixed(1)}px,${(-q.y).toFixed(1)}px)`;
      const W=(desk?.paper?.width||660)*q.s,Hh=(desk?.paper?.height||940)*q.s,a=Math.abs(q.r||0)*Math.PI/180,pad=Math.ceil(Math.max(W,Hh)*Math.sin(a))+8;
      const L=Math.round(q.x-pad),T=Math.round(q.y-pad);
      Object.assign(room.style,{left:L+'px',top:T+'px',width:Math.round(W+2*pad)+'px',height:Math.round(Hh+2*pad)+'px',transformOrigin:`${-L}px ${-T}px`});room.style.setProperty('--rbx',(-L)+'px');room.style.setProperty('--rby',(-T)+'px');}}
  // while a sheet moves, it and its light (the sheet's size) are layers of their own: the graphics side moves the drawn sheet (its
  // words drawn once — drawn anew at every step they shimmered) and only the light is drawn anew; at rest all is drawn sharp again
  const layer=(el,on)=>{const v=on?'transform':'';el.style.willChange=v;const lt=el.querySelector('.rk-lt');if(lt)lt.style.willChange=v;};
  function twStep(now){twRaf=0;tweens.forEach((t,el)=>{if(!el.isConnected){tweens.delete(el);return;}const k=Math.max(0,Math.min(1,(now-t.t0)/t.dur));
      if(now<t.t0)return;apply(el,k>=1?t.to:lerp(t.from,t.to,t.ease(k)));if(k>=1){tweens.delete(el);layer(el,false);}});if(tweens.size)twRaf=requestAnimationFrame(twStep);}
  function place(el,p,o={}){el.style.setProperty('--sc',p.s);el.style.setProperty('--dim',p.depth?Math.max(.8,1-.05*p.depth).toFixed(3):1);el.style.setProperty('--dep',String(p.depth||0));
    if(o.now||!el._pc||matchMedia('(prefers-reduced-motion: reduce)').matches){tweens.delete(el);apply(el,p);return;}
    const cur=tweens.get(el),from=el._pc;if(cur&&cur.to.x===p.x&&cur.to.y===p.y&&cur.to.s===p.s&&cur.to.r===p.r)return;
    if(!cur&&from.x===p.x&&from.y===p.y&&from.s===p.s&&from.r===p.r)return;
    layer(el,true);tweens.set(el,{from,to:p,t0:performance.now()+(o.delay||0),dur:o.dur||550,ease:o.ease||easeOut});if(!twRaf)twRaf=requestAnimationFrame(twStep);}

  // ——— the open chapter
  let G=null,center=0,order=[];
  function renderFan(keepCenter,fromMiddle,instant,from){const gs=groups();G=gs.find(g=>g.key===view.key)||null;if(!G){view=null;return renderAll();}
    /* v316: the book's spreads instead of the fan */order=G.sheets.map(x=>x.p.uid);if(!HY.isOn()||view.focus)HY.show(view.focus||'',view.from||undefined);view.focus=null;view.from=null;setBarTitle();return;
    const n=G.sheets.length;order=G.sheets.map(x=>x.p.uid);
    {const i=view.focus?order.indexOf(view.focus):-1;if(i>=0){center=i;view.focus=null;}else if(!keepCenter){const j=order.indexOf(activeUid);center=j>=0?j:0;}}center=Math.max(0,Math.min(n-1,center));
    // how many sheets of the fan fit before the plates
    {const P=desk.paper;let edge=P.left+P.width;fanN=0;for(let k=1;k<=5;k++){edge+=P.width*VIS[k];if(edge>desk.tabs.left-16)break;fanN=k;}fanN=Math.max(1,fanN);}
    fan.style.setProperty('--w',desk.paper.width+'px');fan.style.setProperty('--h',desk.paper.height+'px');
    const have=new Map(live().map(el=>[el.dataset.u,el]));let fresh=false;
    G.sheets.forEach((x,k)=>{let el=have.get(x.p.uid);have.delete(x.p.uid);
      if(!el){el=document.createElement('div');el.className='rk-sh'+(k===center&&!keepCenter?' mid':'');el.dataset.u=x.p.uid;fan.appendChild(el);fresh=true;
        // new sheets come out from under the middle sheet (or in from the right edge), fading in; only on the way in from the
        // editor is the middle one there at once (it lies over the writing sheet)
        // (from all the chapters they come out of the chapter's stack, its top sheet growing into the middle one)
        const p0=from||(fromMiddle?slot(0):gslot(k,gridN(G.sheets.map(x=>x.p.uid))));el.style.opacity=(instant||from)&&k===center?1:0;el._p0=p0;}
      el.dataset.s=x.s.id;el.dataset.k=k;el.classList.toggle('doc',x.p.type==='document'||x.p.bookRole==='document');el.classList.toggle('rib',k>0&&G.kind==='chapter'&&x.p.isEpisodeStart===true);
      const html=sheetHtml(x,k);if(el._h!==html){el._h=html;el.innerHTML=html;if(el._pc)apply(el,el._pc);}if(el._p0){place(el,el._p0,{now:true});el._p0=null;}});
    have.forEach(retire);
    if(blank.parentNode!==fan){blank.style.transform=tr(slot(0));blank.style.opacity=0;fan.appendChild(blank);fresh=true;}
    if(fresh)fan.getBoundingClientRect();
    layFan();renderPlate();renderTabs();setBarTitle();}
  let fanHold=false;
  function layFan(){if(HY.isOn())return;if(fanHold){renderPlate();return;}const ids=drag?.fan||order,c=drag?.fan?drag.c:center;
    const gn=gridN(ids.filter(u=>u!=='__gap').length+(drag?.fan?1:0));
    ids.forEach((u,k)=>{if(u==='__gap')return;const el=fan.querySelector(sel(u));if(!el||el===drag?.el)return;const p=gslot(k,gn);
      el._p=p;el.style.zIndex=p.z;el.style.opacity=p.o;el.style.pointerEvents=p.o?'':'none';el.classList.toggle('mid',k===c);el.classList.toggle('near',false);el.classList.toggle('past',false);place(el,p);});
    // v290: in the pile only its lowest sheet in sight casts the soft shadow — each casting its own, they stepped darker and darker
    {let lo=null;ids.forEach((u,k)=>{if(u==='__gap'||true)return;const el=fan.querySelector(sel(u));if(el&&el!==drag?.el&&+el.style.opacity>0&&!lo)lo=el;});fan.querySelectorAll('.rk-sh.pbot').forEach(e=>{if(e!==lo)e.classList.remove('pbot');});if(lo)lo.classList.add('pbot');}
    // the empty sheet lies after the last one (only in a chapter, and only once the fan reaches it)
    const p=gslot(ids.length,gn),on=G?.kind==='chapter'&&!drag&&p.o;
    blank.style.transform=tr(p);blank.style.zIndex=p.z;blank.style.opacity=on?1:0;blank.style.pointerEvents=on?'':'none';blank.style.setProperty('--sc',p.s);
    renderPlate();}
  function go(to){if(!G)return;to=Math.max(0,Math.min(order.length-1,to));if(to===center)return;center=to;H.classList.add('rk-mv');clearTimeout(go.t);go.t=setTimeout(()=>H.classList.remove('rk-mv'),900);rustle();layFan();}
  // the plate over the pile: the chapter, where we are in it; a press shows all the chapters
  function renderPlate(){if(!G)return;const pl=desk.plate;Object.assign(plate.style,{left:pl.left+'px',top:pl.top+'px',width:pl.width+'px',height:pl.height+'px'});
    /* v315: in the solitaire the plate names the chapter and how many sheets it has (‹ › and × were for the fan's middle sheet) */
    const h=`<b>${esc(G.word)}</b>${G.name?`<i>${esc(G.name)}</i>`:''}<span class="rk-mv">${order.length} ${plural(order.length,'лист','листа','листов')}</span>`;if(plate._h!==h){plate._h=h;plate.innerHTML=h;}}
  function renderTabs(){const gs=groups();{const tp=desk.bar?desk.bar.bottom+24:140;Object.assign(tabs.style,{left:desk.tabs.left+'px',width:desk.tabs.width+'px',top:tp+'px',maxHeight:Math.max(200,innerHeight-tp-36)+'px'});}
    /* v297: from chapter to chapter the plates stay where they are — only the lit one changes, smoothly (they were laid anew and
       cascaded in again: they went away with the middle sheet) */
    const base=gs.map(g=>g.key+'|'+g.kind+'|'+g.word+'|'+g.sheets.length+'|'+(g.name||'')).join('\n');
    if(!tabsCascade&&tabs._base===base&&tabs.children.length===gs.length+2){[...tabs.querySelectorAll('.rk-tab[data-g]')].forEach(t=>{t.classList.toggle('cur',t.dataset.g===G?.key);t.classList.toggle('lit',t.dataset.g===litTab);});}
    else{tabs._base=base;
    tabs.innerHTML='<div class="rk-tab rk-taball" role="button"><b>все главы</b></div>'+gs.map(g=>`<div class="rk-tab${g.key===G?.key?' cur':''}${g.kind==='chapter'?' ch':''}${g.key===litTab?' lit':''}" data-g="${esc(g.key)}"><b>${esc(g.word)}<span> · ${g.sheets.length}</span></b>${g.name?`<i>${esc(g.name)}</i>`:''}</div>`).join('')+'<div class="rk-tab rk-tabnew" role="button">+ глава</div>';}fadeTabs();if(tabsCascade){tabsCascade=false;cascadeTabs();}}
  // v256: the chapters' plates unfold one under another when the manuscript opens; the list fades out at its foot (and at its head
  // once scrolled) so that the plates below the screen's edge are seen to go on, not cut
  let tabsCascade=false;
  // v258: the plates fold away one after another from the lowest in sight up — leaving for «Писать» and going back to all the
  // chapters alike (back to the chapters they vanished at once, and a new unfolding could start over a folding: they blinked)
  function foldTabs(){tabs.getAnimations({subtree:true}).forEach(a=>{try{a.finish();}catch(_){}});const tb=tabs.getBoundingClientRect(),vis=[...tabs.querySelectorAll('.rk-tab')].filter(t=>{const r=t.getBoundingClientRect();return r.bottom>tb.top&&r.top<tb.bottom;}).reverse();
    vis.forEach((t,i)=>{try{t.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -14px'}],{duration:260,delay:Math.min(i,12)*28,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});}catch(_){}});
    return 260+Math.min(vis.length,12)*28;}
  function cascadeTabs(){tabs.getAnimations({subtree:true}).forEach(a=>{try{a.cancel();}catch(_){}});[...tabs.querySelectorAll('.rk-tab')].forEach((t,i)=>{try{t.animate([{opacity:0,translate:'0 -16px'},{opacity:1,translate:'0 0'}],{duration:520,delay:180+Math.min(i,14)*60,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'});}catch(_){}});}
  function fadeTabs(){const more=tabs.scrollHeight-tabs.clientHeight-tabs.scrollTop>4,up=tabs.scrollTop>4;tabs.classList.toggle('rk-more',more);tabs.classList.toggle('rk-up',up);}
  tabs.addEventListener('scroll',fadeTabs,{passive:true});

  // ——— all the chapters as stacks (the bar's back key, or the plate)
  const PH=[[16,6,-5],[92,12,4],[50,44,-2]];
  const stackHtml=(g,cur)=>{const nEp=g.kind==='chapter'?g.sheets.filter((x,i)=>i>0&&x.p?.isEpisodeStart===true&&x.p?.type!=='document').length:0,n=g.sheets.length,layers=Math.max(1,Math.min(6,1+Math.ceil(n/3)));let h='';
    for(let k=layers;k>0;k--)h+=`<i class="rk-ly" style="--k:${k};--sg:${k%2?1:-1}"><b class="rk-nk"></b><b class="rk-ely"></b></i>`;
    h+=`<div class="rk-top"><i class="rk-etop"></i><b>${esc(g.word)}</b>${g.name?`<h3>${esc(g.name)}</h3>`:''}<i class="rk-orn"></i>`+
      (g.photos.length?`<div class="rk-phs">${g.photos.map((q,k)=>`<img src="${esc(q.src)}" alt="" style="left:${PH[k][0]}px;top:${PH[k][1]}px;transform:rotate(${PH[k][2]}deg)">`).join('')}</div>`
        :`<div class="rk-first">${esc(g.kind==='part'?g.note:(g.first?`«${g.first}…»`:'пока пусто'))}</div>`)+`<span>${sheetsWord(n)}${nEp?` · ${nEp} ${epWord(nEp)}`:''}${g.nph?` · ${g.nph} фото`:''}</span><i class="rk-lamp"></i></div>`;
    // v266: a chapter's episodes show on its stack — a red ribbon for each, put in between the sheets as bookmarks, and in the count
    if(nEp)h+=`<i class="rk-ribs">${Array.from({length:Math.min(nEp,5)},(_,k)=>`<b style="left:${(62+k*7)}%;--d:${k%2?6:0}px"></b>`).join('')}</i>`;
    return `<div class="rk-st${cur?' cur':''}${g.kind==='chapter'?' ch':''}" data-g="${esc(g.key)}">${h}</div>`;};
  const epWord=n=>n%10===1&&n%100!==11?'эпизод':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'эпизода':'эпизодов';
  function renderAll(){const gs=groups(),curKey=gOf(activeUid)?.key;
    // the stacks stand in the middle of the whole desk
    Object.assign(all.style,{left:'40px',right:'40px'});
    all.innerHTML=gs.map(g=>stackHtml(g,g.key===curKey)).join('')+'<div class="rk-st rk-new" role="button">+ глава</div>';glideAll(true);lightAll();watchFar();setBarTitle();
    // a chapter just added comes into its place from «+ глава», growing out of it (it appeared at once)
    if(newFrom){const from=all.querySelector('.rk-new')?.getBoundingClientRect();all.querySelectorAll('.rk-st[data-g]').forEach(st=>{if(newFrom.has(st.dataset.g))return;const r=st.getBoundingClientRect();
        const dx=from?from.left+from.width/2-(r.left+r.width/2):0,dy=from?from.top+from.height/2-(r.top+r.height/2):0;
        try{st.animate([{scale:.55,translate:`${dx.toFixed(0)}px ${dy.toFixed(0)}px`},{scale:1,translate:'0px 0px'}],{duration:760,easing:'cubic-bezier(.2,.8,.3,1)',composite:'add'});st.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-out'});}catch(_){}});newFrom=null;}}
  let newFrom=null;
  // v247: the stacks' view glides by one number (its translate); the room's light on every stack follows from it in the style itself
  // (each stack keeps its place within the view, measured once) — nothing is measured while it glides. (It measured all the stacks
  // every frame: with forty chapters the page stuck and the stacks moved in steps.)
  let baseTop=0,ty=0;
  function glideAll(now){const t=desk.bar?desk.bar.bottom:120,max=Math.max(0,all.scrollHeight-(innerHeight-t-60));want=Math.max(0,Math.min(max,want));if(now)scroll=want;
    ty=Math.round(t+34-scroll);all.style.transform=`translateY(${ty}px)`;all.style.setProperty('--ay',(baseTop+ty)+'px');}
  let gl=0;const glide=()=>{if(gl)return;const step=()=>{const d=want-scroll;if(Math.abs(d)<.5){scroll=want;gl=0;glideAll();return;}scroll+=d*.18;glideAll();gl=requestAnimationFrame(step);};gl=requestAnimationFrame(step);};
  // v247: a stack out of sight is not drawn (forty stacks with their light layers made every frame of the glide heavy)
  const farIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('rk-far',!e.isIntersecting)),{rootMargin:'240px 0px'}):null;
  const watchFar=()=>{if(!farIO)return;farIO.disconnect();all.querySelectorAll('.rk-st').forEach(el=>farIO.observe(el));};
  function lightAll(){const r0=all.getBoundingClientRect();baseTop=r0.top-ty;all.style.setProperty('--ax',r0.left+'px');all.style.setProperty('--ay',(baseTop+ty)+'px');
    const els=[...all.querySelectorAll('.rk-st:not(.rk-new)')],rs=els.map(el=>[el,el.getBoundingClientRect(),parseFloat(el.style.translate?.split(' ')[1])||0]);
    rs.forEach(([el,r,t])=>{if(!r.width)return;const bx=(r.left-r0.left).toFixed(1),by=(r.top-t-r0.top).toFixed(1);
      el.style.setProperty('--ox',`calc(-1 * (var(--ax) + ${bx}px))`);el.style.setProperty('--oy',`calc(-1 * (var(--ay) + ${by}px))`);el.style.setProperty('--sc',1);});}
  // the day turning to night (and back): the light crosses over slowly, as on the desk
  let wasNight=shell.classList.contains('is-night')+'|'+shell.classList.contains('is-evening'),ltxT=0;
  new MutationObserver(()=>{const nt=shell.classList.contains('is-night')+'|'+shell.classList.contains('is-evening');if(nt!==wasNight){wasNight=nt;H.classList.add('rk-ltx');clearTimeout(ltxT);ltxT=setTimeout(()=>H.classList.remove('rk-ltx'),2700);}if(isOpen&&G)layFan();}).observe(shell,{attributes:true,attributeFilter:['class']});
  // v286: the page's own night mark may turn a moment before or after the shell's — either one starts the slow crossing (the middle
  // sheet's shadow changed at once when the page's mark came first)
  {let was=H.classList.contains('sh-is-night')+'|'+H.classList.contains('sh-is-evening');new MutationObserver(()=>{const nt=H.classList.contains('sh-is-night')+'|'+H.classList.contains('sh-is-evening');if(nt===was)return;was=nt;H.classList.add('rk-ltx');clearTimeout(ltxT);ltxT=setTimeout(()=>H.classList.remove('rk-ltx'),2700);}).observe(H,{attributes:true,attributeFilter:['class']});}

  setInterval(()=>H.classList.toggle('rk-all-on',isOpen&&!view),250);
  function render(){if(view?.key==='__newch'){const gs=groups().filter(g=>g.kind==='chapter');const g=gs[gs.length-1];view=g?{key:g.key}:null;}
    if(view?.focus==='__last'){const g=groups().find(x=>x.key===view.key);if(g){view.focus=g.sheets[g.sheets.length-1]?.p.uid;lit=view.focus;}}
    if(!view){chEl.classList.remove('on');all.classList.add('on');renderAll();}else{all.classList.remove('on');chEl.classList.add('on');renderFan(true);}
    if(lit)fan.querySelector(sel(lit))?.classList.add('lit');}
  // into a chapter: the sheets of the one before fade where they lie, the new ones come out from under the middle and fade in;
  // back to all chapters: they go back under the middle and fade, and the stacks come
  // a stack's place as a sheet's place (the stack is a small sheet)
  const stackSlot=q=>({x:q.left,y:q.top,s:q.width/desk.paper.width,r:0,z:60,o:1});
  // v317: the chapters' stacks, where they lie — the little spreads fly into them and out of them
  const stackRects=()=>{const m={};all.querySelectorAll('.rk-st[data-g]').forEach(s=>{m[s.dataset.g]=s.getBoundingClientRect();});return (sid,i)=>m[sid]||((i==null||i<HY.firstCh())?m.begin:m.end)||null;};
  function openChapter(key,focus){tabsCascade=!chEl.classList.contains('on');const st=all.querySelector(`.rk-st[data-g="${CSS.escape(key)}"]`),q=all.classList.contains('on')&&st?st.getBoundingClientRect():null;
    view={key,focus,from:q?stackRects():null};
    if(!q){all.classList.remove('on');chEl.classList.add('on');renderFan(false,true);rustle();return;}
    // from all the chapters: the stack's top sheet grows into the middle sheet, the others come out from under it
    busy=true;st.classList.add('rk-wait');all.classList.remove('on');chEl.classList.add('on');renderFan(false,false,false,stackSlot(q));rustle();
    setTimeout(()=>{st.classList.remove('rk-wait');busy=false;},600);}
  function back(){if(!isOpen||busy)return false;if(!view)return false;
    /* v316: the spreads fade and the chapters' stacks come */if(HY.isOn()){busy=true;view=null;G=null;all.classList.add('on');renderAll();all.style.opacity=0;const f=stackRects();HY.toStacks(f,680);HY.hide(760);/* v317: the little spreads fly into their chapters' stacks, which then come up under them */setTimeout(()=>{chEl.classList.remove('on');all.style.opacity='';try{all.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});}catch(_){}setBarTitle();busy=false;},420);return true;}
    busy=true;const key=G?.key;
    // the sheets lie down on the pile one after another, the pile goes to its chapter's place among the stacks and becomes its stack
    // (the middle sheet is the one that becomes the stack's top: it stays seen all the way, and the stack is shown under it before it goes)
    const els=live(),c=center,midEl=els.find(el=>+el.dataset.k===c);/* v291: on their way into the stack the sheets keep a hairline each and the lowest seen one soft shadow under them all (each its own deep shadow, stacked, made the pile very dark — at night most) */els.forEach(el=>{el.style.transition='opacity .5s ease,filter .45s ease';el.classList.add('rk-piling');el.classList.remove('rk-pb');});{const lo=els.filter(el=>+el.style.opacity!==0).sort((a,b)=>Math.abs(+b.dataset.k-c)-Math.abs(+a.dataset.k-c))[0];lo?.classList.add('rk-pb');}els.forEach(el=>{el.classList.remove('mid');const k=+el.dataset.k;el.style.transitionDelay=Math.min(Math.abs(k-c),6)*25+'ms';const p=slot(Math.min(-1,k-c-1));el.style.opacity=p.o;el.style.zIndex=30-Math.abs(k-c);place(el,p,{delay:Math.min(Math.abs(k-c),6)*35,dur:560,ease:easeInOut});});
    blank.style.opacity=0;foldTabs();chEl.classList.add('folding');rustle();
    setTimeout(()=>{view=null;G=null;renderAll();const st=all.querySelector(`.rk-st[data-g="${CSS.escape(key||'')}"]`);
      if(st){glideTo(st);st.classList.add('rk-wait');}
      const q=st?.getBoundingClientRect();chEl.classList.remove('on');all.classList.add('on');
      const E='.85s cubic-bezier(.45,0,.2,1)';
      els.forEach(el=>el.classList.toggle('rk-pb',el===midEl));
      els.forEach(el=>{el.style.transitionDelay='';el.style.transition='opacity .5s ease .55s';if(q)place(el,stackSlot(q),{dur:1050,ease:t=>(1-Math.cos(Math.PI*t))/2});/* v311: a sine glide — half the peak speed of the cubic one */el.style.opacity=q&&el===midEl?1:0;});
      setTimeout(()=>{st?.classList.remove('rk-wait');
        // the sheet that came down becomes the stack's top: the top's own face comes over it softly (no blink as one is swapped for the other)
        const top=st?.querySelector('.rk-top');if(top&&midEl){top.animate([{opacity:0},{opacity:1}],{duration:340,easing:'ease-out'});midEl.style.transition='opacity .34s ease-out';midEl.style.opacity=0;}
        setTimeout(()=>{els.forEach(el=>el.remove());chEl.classList.remove('folding');busy=false;},top&&midEl?360:30);},1070);},580+Math.min(els.length,7)*35);return true;}/* v310: ~1.5× slower than v300, a soft ease — between the old slow one and the abrupt one */
  // (the pile is gathered whole first — every sheet down on it — and only then the pile goes to its stack: the last sheets were still on
  // their way when it left)
  // the stacks' view scrolls (at once) so that the chapter's stack stands in sight
  function glideTo(st){const t=desk.bar?desk.bar.bottom:120,r=st.getBoundingClientRect(),y=r.top-(t+34);if(r.bottom>innerHeight-40||r.top<t){want=scroll+y-40;glideAll(true);}}

  // ——— the wheel: one sheet at a time — while a sheet is still on its way the wheel's further notches are let go (a quick flick of
  // several notches turns one sheet); in all the chapters it glides
  let acc=0,lastTurn=0;
  board.addEventListener('wheel',e=>{if(!isOpen)return;if(e.target.closest('.rk-tabs'))return;e.preventDefault();const dy=e.deltaMode===1?e.deltaY*33:e.deltaY;
    if(!view){want+=dy;glide();return;}
    /* v315: the solitaire scrolls when the chapter has more sheets than the desk holds */
    if(gridMax>0&&!drag){gridOff=Math.max(0,Math.min(gridMax,gridOff+dy));layFan();}},{passive:false});
  addEventListener('keydown',e=>{if(!isOpen||!view||drag||tabDrag)return;if(e.key==='ArrowRight'||e.key==='ArrowDown')go(center+1);else if(e.key==='ArrowLeft'||e.key==='ArrowUp')go(center-1);else if(e.key==='Escape')back();});
  addEventListener('resize',()=>{if(isOpen){const wasOn=H.classList.contains('rk-on');H.classList.remove('rk-hide');measureDesk();if(wasOn)H.classList.add('rk-hide');render();}});
  // v256: ‹ › by the sheet's number lay the middle sheet one place earlier or later (moving a sheet was found only by carrying it and
  // holding it over the pile)
  plate.addEventListener('click',e=>{if(e.target.closest?.('[data-del]')){e.stopPropagation();if(!G||drag)return;const uid=order[center];if(uid)removeSheet(uid,fan.querySelector(sel(uid)));return;}const mv=e.target.closest?.('[data-mv]');if(mv){e.stopPropagation();if(mv.disabled||!G||drag)return;const uid=order[center],to=center+(+mv.dataset.mv);if(!uid||to<0||to>=order.length)return;
    const ids=order.slice();ids.splice(center,1);ids.splice(to,0,uid);rustle();commitOrder(ids,uid);renderPlate();return;}back();});

  // ——— «вернуть»: every move can be taken back for a few seconds
  let undoFn=null,undoT=0;
  function offerUndo(text,fn,ms){undoFn=fn;undoEl.querySelector('span').textContent=text;undoEl.classList.add('on');clearTimeout(undoT);undoT=setTimeout(()=>{undoEl.classList.remove('on');undoFn=null;},ms||7000);}
  undoEl.querySelector('button').addEventListener('click',()=>{const f=undoFn;undoFn=null;undoEl.classList.remove('on');f?.();});
  // v257: a sheet taken away — by × on the plate, or let fall into the basket at the desk's foot while carried; it goes down and
  // fades, the others close up, and «вернуть» brings it back for a few seconds
  function removeSheet(uid,el){const sec=G?.sec;if(!sec||!uid)return;
    // v292: it dissolves into dust where it lies (it folded and went into the basket); «вернуть лист» by it gathers the dust back
    const PP=window.OCHERKI_PAPER;let dusted=false;
    if(el&&PP?.dust&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const r=el.getBoundingClientRect(),pc=el._pc;let tx=null;try{tx=PP.sheetTex(el,el.offsetWidth||r.width,el.offsetHeight||r.height);}catch(_){}
      const th=Math.abs((pc?.r||0)*Math.PI/180),W0=el.offsetWidth||r.width,H0=el.offsetHeight||r.height,k=r.width/Math.max(1,W0*Math.cos(th)+H0*Math.sin(th)),w=W0*k,h=H0*k;dusted=true;
      el.dataset.u='';el.classList.add('gone');el.style.transition='none';el.style.opacity=0;setTimeout(()=>el.remove(),60);
      PP.dust({label:'вернуть лист',hold:120,tex:tx,rect:{left:r.left+r.width/2-w/2,top:r.top+r.height/2-h/2,width:w,height:h},rot:pc?.r||0,
        undo:()=>{view={key:G?.key||view?.key,focus:uid};send({action:'undoDelete'});}});}
    else if(el){el.dataset.u='';el.classList.add('gone');el.style.transition='transform .5s cubic-bezier(.4,0,.2,1),opacity .45s ease';
      const r=el.getBoundingClientRect(),pc=el._pc;if(pc)place(el,{x:pc.x,y:pc.y+60,r:pc.r,s:pc.s*.92},{dur:500});el.style.opacity=0;setTimeout(()=>el.remove(),520);}
    send({action:'deletePage',sectionId:sec.id,pageUid:uid});order=order.filter(u=>u!==uid);center=Math.min(center,Math.max(0,order.length-1));layFan();renderPlate();
    if(!dusted)offerUndo('Лист убран',()=>{view={key:G?.key||view?.key,focus:uid};send({action:'undoDelete'});});}
  const trash=document.createElement('div');trash.className='rk-trash';trash.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg><span>убрать лист</span>';board.appendChild(trash);
  function commitOrder(ids,uid){const prev=order.slice(),sec=G.sec;if(!sec)return;order=ids;center=ids.indexOf(uid);layFan();send({action:'reorderPages',sectionId:sec.id,ids});
    shine(uid);offerUndo('Лист переставлен',()=>{view.focus=uid;send({action:'reorderPages',sectionId:sec.id,ids:prev});});}
  // a sheet into another chapter: «follow» — the view goes with it (it was laid among that chapter's sheets); otherwise the view
  // stays and the chapter's plate lights up (it was dropped on the plate)
  function carryOver(uid,fromG,toG,at,follow){const was=fromG.sheets.findIndex(x=>x.p.uid===uid);
    send({action:'movePage',sectionId:fromG.sec.id,toSectionId:toG.sec.id,pageUid:uid,...(at>=0?{toIndex:at}:{})});
    if(follow){view={key:toG.key,focus:uid};shine(uid);}else{view={key:fromG.key};center=Math.min(center,Math.max(0,fromG.sheets.length-2));litTab=toG.key;setTimeout(()=>{if(litTab===toG.key){litTab='';tabs.querySelector('.rk-tab.lit')?.classList.remove('lit');}},1800);}
    offerUndo(`Лист перенесён в «${toG.word}${toG.name?' · '+toG.name:''}»`,()=>{view={key:fromG.key,focus:uid};lit=uid;send({action:'movePage',sectionId:toG.sec.id,toSectionId:fromG.sec.id,pageUid:uid,toIndex:was});});}
  const shine=uid=>{lit=uid;setTimeout(()=>{if(lit===uid){lit='';fan.querySelector(sel(uid))?.classList.remove('lit');}},1800);requestAnimationFrame(()=>fan.querySelector(sel(uid))?.classList.add('lit'));};

  // ——— presses and carrying
  blank.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!G?.sec)return;view.focus='__last';
    if(b.dataset.a==='page')send({action:'addPageAt',sectionId:G.sec.id});else send({action:'addEpisode',sectionId:G.sec.id,atEnd:true});});
  all.addEventListener('click',e=>{if(e.target.closest('.rk-new')){newFrom=new Set(groups().map(g=>g.key));send({action:'addChapter'});want=1e9;}});
  board.addEventListener('pointerdown',e=>{if(e.button!==0||busy)return;
    {const im=e.target.closest?.('.rk-sh:not(.gone) .rk-phs img');if(im&&G){e.preventDefault();e.stopPropagation();photoDrag(e,im);return;}}
    const sh=e.target.closest('.rk-sh:not(.gone)'),stack=e.target.closest('.rk-all .rk-st:not(.rk-new)');if(!sh&&!stack)return;e.preventDefault();const el=sh||stack;
    drag={el,sheet:!!sh,x0:e.clientX,y0:e.clientY,r:el.getBoundingClientRect(),moved:false};
    const mv=ev=>{const d=drag;if(!d)return;if(!d.moved&&Math.hypot(ev.clientX-d.x0,ev.clientY-d.y0)<7)return;
      if(!d.moved){d.moved=true;if(d.sheet?(G?.kind!=='chapter'||+el.dataset.k===0):!el.classList.contains('ch')){d.dead=true;if(d.sheet&&+el.dataset.k===0)window.OCHERKI_SAY?.('Начало главы всегда стоит первым');return;}startCarry();}
      if(!d.dead){d.ev=ev;if(!d.raf)d.raf=requestAnimationFrame(()=>{d.raf=0;if(drag===d)carry(d.ev);});}};
    const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);const d=drag;
      if(!d.moved){drag=null;if(ev.type!=='pointerup')return;if(d.sheet){openSheet(el);}else openChapter(el.dataset.g);return;}
      if(d.dead){drag=null;return;}drop(ev);};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);});
  function startCarry(){const d=drag;
    if(d.sheet){d.el.classList.add('rk-carried');trash.classList.add('on');d.uid=d.el.dataset.u;d.fromKey=G.key;d.was=order.indexOf(d.uid);d.fan=order.filter(u=>u!==d.uid);d.c=0;d.at=Math.max(G?.kind==='chapter'?1:0,d.was);d.fan.splice(d.at,0,'__gap');layFan();tabs.classList.add('drop');
      // held over the pile or the fan's far end, the sheets turn under the hand, one at a time
      d.turn=setInterval(()=>{if(true)return;const ids=d.fan.filter(u=>u!=='__gap');
        if(d.zone==='pile'&&d.c>0){d.c--;rustle();carry(d.ev);}else if(d.zone==='far'&&ids.length-d.c>fanN){d.c++;rustle();carry(d.ev);}},520);}
    else{d.keys=[...all.querySelectorAll('.rk-st.ch')].map(x=>x.dataset.g);d.fly=d.el.cloneNode(true);d.fly.classList.add('rk-fly');Object.assign(d.fly.style,{left:d.r.left+'px',top:d.r.top+'px',width:d.r.width+'px',height:d.r.height+'px'});
      board.appendChild(d.fly);d.el.classList.add('rk-place');d.rects=null;}}
  function carry(ev){const d=drag,dx=ev.clientX-d.x0,dy=ev.clientY-d.y0;if(d.sheet){const tr=trash.getBoundingClientRect();trash.classList.toggle('over',ev.clientX>=tr.left-20&&ev.clientX<=tr.right+20&&ev.clientY>=tr.top-30&&ev.clientY<=tr.bottom+20);}
    if(!d.sheet){d.fly.style.transform=`translate(${dx}px,${dy}px) rotate(2deg) scale(1.04)`;d.fly.style.setProperty('--ox',(-(d.r.left+dx)).toFixed(1)+'px');d.fly.style.setProperty('--oy',(-(d.r.top+dy)).toFixed(1)+'px');
      // the stacks' places are measured once per change, not on every move (it lagged)
      if(!d.rects)d.rects=[...all.querySelectorAll('.rk-st.ch')].filter(x=>x!==d.el).map(x=>({x,r:x.getBoundingClientRect()}));
      const t=d.rects.find(o=>ev.clientX>=o.r.left&&ev.clientX<=o.r.right&&ev.clientY>=o.r.top&&ev.clientY<=o.r.bottom);if(!t)return;
      const after=ev.clientX>t.r.left+t.r.width/2,ref=after?t.x.nextSibling:t.x;if(ref===d.el||ref===d.el.nextSibling)return;flip([...all.querySelectorAll('.rk-st')],()=>all.insertBefore(d.el,ref));d.rects=null;return;}
    const s=d.r.width/desk.paper.width*1.04;d.el.style.transformOrigin='0 0';place(d.el,{x:d.r.left+dx,y:d.r.top+dy,r:3,s},{now:true});
    const tab=document.elementsFromPoint(ev.clientX,ev.clientY).find(x=>x.classList?.contains('rk-tab'));tabs.querySelectorAll('.rk-tab.over').forEach(x=>{if(x!==tab)x.classList.remove('over');});
    d.overTab=!!tab;if(tab){d.zone='';if(tab.classList.contains('ch')&&tab.dataset.g!==G.key&&!tab.classList.contains('over')){tab.classList.add('over');clearTimeout(d.dwell);d.dwell=setTimeout(()=>switchUnderHand(tab.dataset.g),650);}return;}
    clearTimeout(d.dwell);
    const ids=d.fan.filter(u=>u!=='__gap'),P=desk.paper;let best=d.at,bd=1e9;d.zone='';
    /* v315: the nearest place in the solitaire (the chapter's opening stays first) */
    const gn=gridN(ids.length+1);for(let k=G?.kind==='chapter'?1:0;k<=ids.length;k++){const p=gslot(k,gn),cx=p.x+P.width*p.s/2,cy=p.y+P.height*p.s/2,dd=Math.hypot(cx-ev.clientX,(cy-ev.clientY)*1.2);if(dd<bd){bd=dd;best=k;}}
    if(best!==d.at||d.fan.indexOf('__gap')!==best){d.at=best;ids.splice(best,0,'__gap');d.fan=ids;layFan();}}
  function switchUnderHand(key){const d=drag;if(!d)return;const g=groups().find(x=>x.key===key);if(!g)return;rustle();
    live().forEach(el=>{if(el!==d.el)retire(el);});view={key};G=g;order=g.sheets.map(x=>x.p.uid);
    g.sheets.forEach((x,k)=>{const el=document.createElement('div');el.className='rk-sh';el.dataset.u=x.p.uid;el.dataset.s=x.s.id;el.dataset.k=k;el.innerHTML=sheetHtml(x,k);el.style.opacity=0;fan.appendChild(el);place(el,slot(fanN+1),{now:true});});
    fan.getBoundingClientRect();d.fan=[...order,'__gap'];d.at=order.length;d.c=Math.max(0,order.length-1);renderTabs();setBarTitle();layFan();}
  function drop(ev){const d=drag;clearTimeout(d.dwell);clearInterval(d.turn);tabs.classList.remove('drop');trash.classList.remove('on','over');
    if(d.sheet&&G&&G.key===d.fromKey){const tr=trash.getBoundingClientRect();if(ev.clientX>=tr.left-20&&ev.clientX<=tr.right+20&&ev.clientY>=tr.top-30&&ev.clientY<=tr.bottom+20){drag=null;d.el.classList.remove('rk-carried');d.el.style.transformOrigin='';
      order=d.fan.filter(u=>u!=='__gap');order.splice(Math.max(0,d.fan.indexOf('__gap')),0,d.uid);removeSheet(d.uid,d.el);return;}}
    if(!d.sheet){const r=d.el.getBoundingClientRect();d.fly.style.transition='transform .32s cubic-bezier(.2,.8,.3,1)';d.fly.style.transform=`translate(${r.left-d.r.left}px,${r.top-d.r.top}px)`;
      setTimeout(()=>{d.fly.remove();d.el.classList.remove('rk-place');lightAll();drag=null;const keys=[...all.querySelectorAll('.rk-st.ch')].map(x=>x.dataset.g);
        if(keys.join()!==d.keys.join())reorderChapters(keys,d.keys);},330);return;}
    const tab=document.elementsFromPoint(ev.clientX,ev.clientY).find(x=>x.classList?.contains('rk-tab')&&x.classList.contains('ch'));
    const fromG=groups().find(g=>g.key===d.fromKey),uid=d.uid;let at=d.fan.indexOf('__gap');drag=null;d.el.classList.remove('rk-carried');
    if(tab&&tab.dataset.g!==G.key){
      // let go on a chapter's plate: the sheet flies into it, small, and fades
      const q=tab.getBoundingClientRect(),el=d.el,toG=groups().find(g=>g.key===tab.dataset.g);tab.classList.remove('over');
      // v292: no folding (v290 folded it in two and in two again): it goes small into the plate and fades
      const PP=null;if(PP){const r=el.getBoundingClientRect();let tx=null;try{tx=PP.sheetTex(el,r.width,r.height);}catch(_){}
        el.dataset.u='';el.classList.add('gone');el.style.transition='none';el.style.opacity=0;setTimeout(()=>el.remove(),60);
        PP.fold({tex:tx,rect:{left:r.left,top:r.top,width:r.width,height:r.height},to:q,bump:tab});}
      else{el.dataset.u='';el.classList.add('gone');el.style.transition='transform .45s cubic-bezier(.4,0,.2,1),opacity .45s ease';
        place(el,{x:q.left+q.width*.2,y:q.top+4,r:0,s:.06},{dur:460});el.style.opacity=0;setTimeout(()=>el.remove(),480);}
      carryOver(uid,fromG,toG,-1,false);order=order.filter(u=>u!==uid);center=Math.min(center,Math.max(0,order.length-1));layFan();return;}
    d.el.style.transformOrigin='';
    if(G.key===d.fromKey){const ids=d.fan.filter(u=>u!=='__gap');ids.splice(at,0,uid);if(ids.join()===order.join()){layFan();return;}commitOrder(ids,uid);}
    else carryOver(uid,fromG,G,at,true);}
  const flip=(els,fn)=>{const r0=new Map(els.map(x=>[x,x.getBoundingClientRect()]));fn();if(els[0]?.classList.contains('rk-st')){all.classList.add('flipping');lightAll();clearTimeout(flip.t);flip.t=setTimeout(()=>all.classList.remove('flipping'),340);}
    els.forEach(x=>{const a=r0.get(x),b=x.getBoundingClientRect();if(!a)return;const dx=a.left-b.left,dy=a.top-b.top;if(!dx&&!dy)return;x.animate([{translate:`${dx}px ${dy}px`},{translate:'0px 0px'}],{duration:320,easing:'cubic-bezier(.2,.8,.3,1)',composite:'add'});});};
  function reorderChapters(keys,prev){send({action:'reorderChapters',ids:keys});offerUndo('Главы переставлены',()=>send({action:'reorderChapters',ids:prev}));}

  // ——— the chapters' plates: a press opens the chapter; a plate carried up or down puts its chapter there
  tabs.addEventListener('pointerdown',e=>{if(e.button!==0||busy||drag)return;const t=e.target.closest('.rk-tab');if(!t)return;e.preventDefault();
    if(t.classList.contains('rk-tabnew')){view={key:'__newch'};send({action:'addChapter'});return;}
    if(t.classList.contains('rk-taball')){back();return;}
    tabDrag={t,y0:e.clientY,grab:e.clientY-t.getBoundingClientRect().top,moved:false,keys:[...tabs.querySelectorAll('.rk-tab.ch')].map(x=>x.dataset.g)};
    const mv=ev=>{const d=tabDrag;if(!d||d.dead)return;if(!d.moved){if(Math.abs(ev.clientY-d.y0)<6)return;if(!t.classList.contains('ch')){d.dead=true;return;}d.moved=true;t.classList.add('held');tabs.classList.add('sorting');}
      d.ev=ev;if(!d.raf)d.raf=requestAnimationFrame(()=>{d.raf=0;if(tabDrag===d)sortTab(d.ev);});};
    const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);const d=tabDrag;tabDrag=null;if(!d)return;
      if(!d.moved){if(ev.type==='pointerup'&&!d.dead&&t.dataset.g!==G?.key)openChapter(t.dataset.g);return;}
      // the plate settles into its new place
      const now=parseFloat(String(t.style.translate).split(' ')[1])||0;t.style.translate='';t.classList.remove('held');tabs.classList.remove('sorting');
      t.animate([{translate:`0px ${now}px`},{translate:'0px 0px'}],{duration:280,easing:'cubic-bezier(.2,.8,.3,1)'});
      const keys=[...tabs.querySelectorAll('.rk-tab.ch')].map(x=>x.dataset.g);
      if(keys.join()!==d.keys.join()){reorderChapters(keys,d.keys);const k=t.dataset.g;litTab=k;t.classList.add('lit');setTimeout(()=>{if(litTab===k){litTab='';tabs.querySelector('.rk-tab.lit')?.classList.remove('lit');}},1400);}};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);});
  function sortTab(ev){const d=tabDrag,t=d.t,box=tabs.getBoundingClientRect(),y=ev.clientY-d.grab;
    // past the middle of which plate the carried one's middle has gone, it goes there; the others make way
    const others=[...tabs.querySelectorAll('.rk-tab.ch')].filter(x=>x!==t);let ref=null;
    for(const x of others){const r=x.getBoundingClientRect();if(y+t.offsetHeight/2<r.top+r.height/2){ref=x;break;}}
    if(!ref)ref=others.length?others[others.length-1].nextElementSibling:null;
    if(ref!==t&&ref!==t.nextElementSibling)flip(others,()=>tabs.insertBefore(t,ref));
    t.style.translate=`0px ${(y-(box.top+t.offsetTop-tabs.scrollTop)).toFixed(1)}px`;}
  // a press on the middle sheet: it is the writing sheet — the desk comes back round it
  /* v315: a photo carried: let go over another sheet it goes there (at its end, or before the photo it is let go on); over a photo of
     its own sheet it takes that place */
  function photoDrag(e,im){const from=im.closest('.rk-sh'),r=im.getBoundingClientRect(),x0=e.clientX,y0=e.clientY;let fly=null,over=null,overIm=null;
    const mv=ev=>{if(!fly){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<6)return;fly=im.cloneNode();fly.className='rk-phfly';Object.assign(fly.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(fly);im.classList.add('rk-phaway');rustle();}
      fly.style.transform=`translate(${ev.clientX-x0}px,${ev.clientY-y0}px) rotate(3deg) scale(1.6)`;
      const hit=document.elementsFromPoint(ev.clientX,ev.clientY);const sh=hit.find(x=>x.classList?.contains('rk-sh')&&!x.classList.contains('gone'));const oi=hit.find(x=>x.tagName==='IMG'&&x.closest?.('.rk-phs')&&x!==im);
      if(over!==sh){over?.classList.remove('rk-phover');over=sh||null;if(over&&over!==from)over.classList.add('rk-phover');}
      if(overIm!==oi){overIm?.classList.remove('rk-phat');overIm=oi||null;overIm?.classList.add('rk-phat');}};
    const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);over?.classList.remove('rk-phover');overIm?.classList.remove('rk-phat');im.classList.remove('rk-phaway');
      if(!fly){openSheet(from);return;}fly.remove();if(ev.type!=='pointerup'||!over)return;
      const toIndex=overIm&&overIm.closest('.rk-sh')===over?+overIm.dataset.i:undefined;
      if(over===from&&toIndex==null)return;
      send({action:'movePhoto',fromPageUid:from.dataset.u,toPageUid:over.dataset.u,photoId:im.dataset.ph,...(toIndex!=null?{toIndex}:{})});shine(over.dataset.u);};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);}
  function openSheet(el){activeUid=el.dataset.u;send({action:'select',sectionId:el.dataset.s,pageUid:el.dataset.u});setTimeout(()=>window.OCHERKI_SET_MODE?.('write'),60);}

  // ——— coming and going, with as little change as can be: the writing sheet stays (the middle sheet is laid over it), the clean
  // stack turns into the pile, «Так ляжет» and its keys go off to the right, the clock and the signature stay
  // v256: one long soft glide, fading as it goes (it went in steps: an animation «added» to the element's own place cannot run on
  // the graphics side, so every busy moment of the page stopped it); only the keys, which hold a place of their own, still add
  // v277: the book's name plate rises up on its cords (it went off to the right) and comes down again on the way back
  const away=[['.wp-pane',1,false],['.wp-keys',1,true],['.ws-ttl','up',false]];let anims=[];
  function aside(on,ms){anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];
    away.forEach(([s,dx,add])=>document.querySelectorAll(s).forEach(el=>{const to=dx==='up'?'0px -190px':`${dx*42}vw 0px`,o=Math.min(1,+getComputedStyle(el).opacity||0);const kf=on?[{translate:'0px 0px',opacity:o},{translate:to,opacity:0}]:[{translate:to,opacity:0},{translate:'0px 0px',opacity:o}];
      try{anims.push(el.animate(kf,{duration:ms,easing:on?'cubic-bezier(.4,0,.6,1)':'cubic-bezier(.22,.7,.3,1)',fill:on?'forwards':'none',...(add?{composite:'add'}:{})}));}catch(_){}
      // v296: the evening window's light on «Так ляжет» stays where it is in the room as the sheet goes and comes (it went with the
      // sheet, and showed a white edge as it came): the same move backwards, on the compositor, and its follower rests meanwhile
      if(s==='.wp-pane'){const pg=el.querySelector('.wp-page');if(pg){const x=parseFloat(pg.style.getPropertyValue('--wpx'))||0,y=parseFloat(pg.style.getPropertyValue('--wpy'))||0,D=dx*.42*innerWidth,a0=`${x}px ${y}px`,a1=`${x-D}px ${y}px`;
        try{anims.push(pg.animate(on?[{backgroundPosition:a0},{backgroundPosition:a1}]:[{backgroundPosition:a1},{backgroundPosition:a0}],{duration:ms,easing:on?'cubic-bezier(.4,0,.6,1)':'cubic-bezier(.22,.7,.3,1)',fill:on?'forwards':'none',pseudoElement:'::before'}));}catch(_){}
        /* it rests all the while the sheet is away, so it is where it was when the sheet comes back */H.classList.add('oc-wp-still');clearTimeout(aside.t);if(!on)aside.t=setTimeout(()=>H.classList.remove('oc-wp-still'),ms+60);}}}));}
  function setBarTitle(){const t=bar()?.querySelector('.t b');if(!t)return;t._h='';
    // short, so it stands whole in the bar's middle (the plate over the pile says where we are in the chapter)
    // v266: in a chapter the bar also offers the way up to all the chapters, plainly (it was found only by «‹» or the plate): a key
    // of its own beside the name (inside the name it was cut off with it)
    const h=HY.isOn()?`<span class="up">Рукопись</span>`:view&&G?`<span class="up">Рукопись</span> · <i>${esc(G.kind==='chapter'?`${G.word} · ${G.name}`:G.word)}</i>`:`<span class="up">Рукопись</span> · <i>все главы</i>`;if(window.__ocFadeHtml)window.__ocFadeHtml(t,h);else if(t.innerHTML!==h)t.innerHTML=h;
    const box=t.parentElement;let k=box.querySelector(':scope>.rk-allk');
    if(view&&G){if(!k){k=document.createElement('button');k.type='button';k.className='rk-allk';k.title='Все главы рукописи стопками';
        k.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7" height="7" rx="1"/><rect x="13.5" y="4" width="7" height="7" rx="1"/><rect x="3.5" y="14" width="7" height="7" rx="1"/><rect x="13.5" y="14" width="7" height="7" rx="1"/></svg>все главы';box.appendChild(k);
        let seen=false;try{seen=localStorage.getItem('ocherkiAllSeen')==='1';}catch(_){}if(!seen)k.classList.add('rk-hint');}}
    else k?.remove();}
  // the key «все главы» in the bar (pressed — the chapter goes into its stack among all the others)
  document.addEventListener('click',e=>{const k=e.target.closest?.('.rk-allk');if(!k||!isOpen)return;e.preventDefault();e.stopPropagation();try{localStorage.setItem('ocherkiAllSeen','1');}catch(_){}back();},true);
  function open(){if(isOpen||busy)return;busy=true;isOpen=true;fanHold=false;want=0;scroll=0;measureDesk();
    send({action:'flush'});send({action:'requestState'});
    // the sheet being written is asked of the editor itself (the message about it may not have come yet)
    try{const u=frame()?.contentWindow?.currentPage?.()?.uid;if(u)activeUid=u;}catch(_){}
    // (or the sheet the book was open on, given just before)
    if(preset){activeUid=preset;preset='';}
    const g=gOf(activeUid);view=g?{key:g.key,focus:activeUid}:null;
    // v288: the editor's sheets fanned at the right of its sheet fold back under it as «Рукопись» opens (they vanished at once)
    try{const W=frame()?.contentWindow;W?.foldSectionStack?.(()=>{});}catch(_){}
    tabsCascade=true;document.querySelectorAll('#editorPaperWrap .editor-paper').forEach(pp=>{try{pp.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in',fill:'forwards'}).onfinish=a=>setTimeout(()=>{try{a.target?.cancel?.();}catch(_){}},400);}catch(_){}});H.classList.add('rk-on');aside(true,950);window.__ocStackUnder?.(true,620);
    // v277: on the stack's plate (it stays) the chapter's words come in softly as the stack's words go
    try{plate.animate([{opacity:0},{opacity:1}],{duration:520,delay:180,easing:'ease-out',fill:'backwards'});}catch(_){}
    
    if(view){chEl.classList.add('on');all.classList.remove('on');fanHold=true;renderFan(false,true,true);setTimeout(()=>{fanHold=false;if(isOpen&&G)layFan();},620);}else{chEl.classList.remove('on');all.classList.add('on');renderAll();}
    H.classList.add('rk-shown');
    // the desk's own sheet and stack are put away once the middle sheet and the pile lie over them
    setTimeout(()=>{H.classList.add('rk-hide');shell.classList.add('is-manuscript');busy=false;},380);}
  // v277: closed for the book (toBook), the desk's things stay away — the book takes them on (they came back for a moment and went
  // again: the left plate lingered, the move jerked)
  // v287: on the way to the book the fan gathers under the middle sheet and the chapters' plates fold away first; the middle sheet
  // stays, and goes off to the left as the book comes in (close(true) then) — as the editor's desk does (it faded out whole, its
  // middle sheet blinking)
  // v290: from all the chapters to the book: the stacks come together in the middle, one under another, as a book is gathered —
  // each a moment after the one before — and the pile goes up under the bar; the book then comes in from the right as it does.
  // It returns how long that takes (the book waits for it)
  let allGone=[];
  // v291: the stacks of all the chapters seen are lifted out of their scrolling place (it cut them off at its edge) into a layer of
  // their own over the desk; they come together in the middle of where they lay, one after another, rest there a moment as one pile,
  // and go up slowly under the bar
  let gLayer=null;
  function gatherAll(){const AR=all.getBoundingClientRect(),st=[...all.querySelectorAll('.rk-st')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&r.bottom>Math.max(0,AR.top)&&r.top<Math.min(innerHeight,AR.bottom);});if(!st.length)return 0;
    const t=desk.bar?desk.bar.bottom:120,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const R=st.map(el=>el.getBoundingClientRect()),x0=Math.min(...R.map(r=>r.left)),x1=Math.max(...R.map(r=>r.right)),y0=Math.min(...R.map(r=>r.top)),y1=Math.max(...R.map(r=>r.bottom));
    const cx=(x0+x1)/2,cy=Math.max(t+R[0].height*.45+30,(y0+y1)/2);
    gLayer?.remove();gLayer=document.createElement('div');gLayer.className='rk-glayer';gLayer.setAttribute('aria-hidden','true');
    gLayer.style.cssText=`position:fixed;inset:0;pointer-events:none;z-index:2147483000;-webkit-mask-image:linear-gradient(to bottom,transparent ${t-6}px,#000 ${t+14}px);mask-image:linear-gradient(to bottom,transparent ${t-6}px,#000 ${t+14}px)`;
    document.body.appendChild(gLayer);
    const T1=still?0:430,gap=still?0:30,hold=still?0:220,T2=still?0:640;/* v300: about half as long (it went on for up to three seconds) */let k=0;const items=[];
    st.forEach((el,n)=>{if(el.classList.contains('rk-new'))return;const r=R[n],c=el.cloneNode(true);c.classList.add('rk-gcl');
      Object.assign(c.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0',transform:'none',translate:'none',zIndex:String(200-k)});/* v297: its evening light read from where it lay (the copy is out of the stacks' room: it took the screen's corner, bright) */{const cs=getComputedStyle(el);/* v301: and the night lamp's picture, which the stacks' room gives them (without it the copy came up bright at night) */['--ox','--oy','--ax','--ay','--rk-beam','--ws-shade'].forEach(v=>{const x=cs.getPropertyValue(v);if(x)c.style.setProperty(v,x.trim());});}gLayer.appendChild(c);items.push([c,r,k++]);el.style.visibility='hidden';});
    try{allGone.push(all.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-in',fill:'forwards'}));}catch(_){}
    const n=items.length,T=T1+gap*Math.max(0,n-1)+hold+T2;
    items.forEach(([c,r,i])=>{const dx=cx-(r.left+r.width/2),dy=cy-(r.top+r.height/2),rot=((i*37)%7-3)*.7,ey=t-r.height*.5-60-(r.top+r.height/2);
      const a0=i*gap/T,a1=(i*gap+T1)/T,b0=(T-T2)/T,mid=`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot}deg) scale(.8)`;
      try{c.animate([{transform:'none',offset:0},{transform:'none',offset:a0,easing:'cubic-bezier(.45,.05,.3,1)'},{transform:mid,offset:a1},{transform:mid,offset:b0,easing:'cubic-bezier(.5,0,.4,1)'},
        {transform:`translate(${dx.toFixed(1)}px,${ey.toFixed(1)}px) rotate(${(rot*.3).toFixed(2)}deg) scale(.72)`,offset:1}],{duration:T,fill:'forwards'});}catch(_){}
      /* v302: the room's light stays in the room as the stack flies (it carried the light of where it lay: the front one from the dark
         corner came to the lamp still dark) */
      try{const cs=getComputedStyle(c),ox=parseFloat(cs.getPropertyValue('--ox'))||0,oy=parseFloat(cs.getPropertyValue('--oy'))||0,O=(x,y)=>({'--ox':(ox-x).toFixed(1)+'px','--oy':(oy-y).toFixed(1)+'px'});
        c.animate([{...O(0,0),offset:0},{...O(0,0),offset:a0,easing:'cubic-bezier(.45,.05,.3,1)'},{...O(dx,dy),offset:a1},{...O(dx,dy),offset:b0,easing:'cubic-bezier(.5,0,.4,1)'},{...O(dx,ey),offset:1}],{duration:T,fill:'forwards'});}catch(_){}});
    return T+60;}
  function ungatherAll(){allGone.forEach(a=>{try{a.cancel();}catch(_){}});allGone=[];gLayer?.remove();gLayer=null;all.querySelectorAll('.rk-st').forEach(el=>{el.style.visibility='';el.style.zIndex='';el.style.transformOrigin='';});all.style.removeProperty('mask-image');all.style.removeProperty('-webkit-mask-image');}
  function gather(){if(!isOpen)return 0;let gd=HY.gather()||0;if(!view&&all.classList.contains('on'))gd=gatherAll();fanHold=true;live().forEach(el=>{if(!el.classList.contains('mid')){place(el,slot(0));el.style.opacity=0;}});blank.style.opacity=0;
    {const tb=tabs.getBoundingClientRect(),vis=[...tabs.querySelectorAll('.rk-tab')].filter(t=>{const r=t.getBoundingClientRect();return r.bottom>tb.top&&r.top<tb.bottom;}).reverse();
      vis.forEach((t,i)=>{try{t.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -14px'}],{duration:260,delay:Math.min(i,12)*28,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});}catch(_){}});}
    try{plate.animate([{opacity:1},{opacity:0}],{duration:300,easing:'ease-in',fill:'forwards'});}catch(_){}return gd;}
  function ungather(){if(!isOpen)return;ungatherAll();fanHold=false;[...tabs.querySelectorAll('.rk-tab'),plate].forEach(t=>t.getAnimations().forEach(x=>{try{x.cancel();}catch(_){}}));live().forEach(el=>{el.style.opacity='';});blank.style.opacity='';layFan();}
  // and the middle sheet goes off to the left (the book coming in from the right meanwhile)
  function slideAway(ms){HY.slide(ms);try{const a=fan.animate([{translate:'0px 0px'},{translate:'-100vw 0px'}],{duration:ms||760,easing:'cubic-bezier(.45,.05,.55,.95)',fill:'forwards',composite:'add'});setTimeout(()=>{try{a.cancel();}catch(_){}},(ms||760)+1400);}catch(_){}}
  /* v325: a sheet opened by name (an empty episode, a blank) is the one the editor shows — not the spread chosen at the right */
  let pickAt=0;
  function close(toBook){window.__msFlying=false;if(!isOpen)return;isOpen=false;/* v317: the spread chosen in «Рукопись» is the editor's sheet */if(toBook!==true&&HY.isOn()&&HY.moved()&&performance.now()-presetAt>4000&&performance.now()-pickAt>3000){/* v346: only when another spread was chosen here (a part's spread gave the editor the chapter's sheet beside it) */const o=HY.sheet();if(o?.pageUid&&o.pageUid!==activeUid){activeUid=o.pageUid;send({action:'select',sectionId:o.sectionId,pageUid:o.pageUid});}}let hgD=0;(()=>{/* v318: to the editor too the little spreads gather into one pile and go up *//* v379: behind the shut curtains nothing is played — the little spreads are not gathered (it measured every one of them, unseen) */const hg=toBook===true||window.__ocDrapeShut?0:HY.gather();hgD=Math.max(0,(hg||0)-300);HY.hide(toBook===true?1150:Math.max(420,hg+80));})();const gone=fanHold&&toBook===true;/* v287: gathered already (gather): its plates are not shown again to fade */document.querySelectorAll('.rk-allk').forEach(k=>{try{const a=k.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-in',fill:'forwards'});a.onfinish=()=>k.remove();}catch(_){k.remove();}});undoEl.classList.remove('on');
    if(!view&&all.classList.contains('on')&&!gone){all.animate([{opacity:1,translate:'0px 0px',scale:1},{opacity:0,translate:'0px 40px',scale:.97}],{duration:520,easing:'cubic-bezier(.45,.05,.55,.95)',fill:'forwards'});
      setTimeout(()=>all.getAnimations().forEach(a=>a.cancel()),1100);}
    // the fan goes back under the middle sheet, the desk's sheet and stack come back under the middle sheet and the pile, then
    // these fade, and «Так ляжет» comes back from the right
    live().forEach(el=>{if(!el.classList.contains('mid')){place(el,slot(0));el.style.opacity=0;}});blank.style.opacity=0;
    // v291: on the way to the book the writing desk stays hidden until the book has taken the screen (its sheet and its left plate
    // stood there a moment as the book came in)
    shell.classList.remove('is-manuscript');if(toBook===true){const t0=performance.now();const unhide=()=>{if(isOpen)return;const D=window.OCHERKI_DESKBOOK;let up=false;try{up=D?.isOpen?.()&&!D.state?.().busy;}catch(_){}if(!up&&H.classList.contains('bk-on')&&performance.now()-t0<30000){setTimeout(unhide,250);return;}setTimeout(()=>{if(!isOpen)H.classList.remove('rk-hide');},1300);};setTimeout(unhide,400);}else{/* v320: the writing sheet comes only once all has gone in under the plate */const pps=[...document.querySelectorAll('#editorPaperWrap .editor-paper')];pps.forEach(pp=>{try{pp.animate([{opacity:0,translate:'0 -40px'},{opacity:1,translate:'0 0'}],{duration:620,delay:hgD+120,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards'});}catch(_){}});H.classList.remove('rk-hide');}
    // v256: the chapters' plates fold away as they came, one after another, from the lowest seen up
    if(!gone){const tb=tabs.getBoundingClientRect(),vis=[...tabs.querySelectorAll('.rk-tab')].filter(t=>{const r=t.getBoundingClientRect();return r.bottom>tb.top&&r.top<tb.bottom;}).reverse();
      vis.forEach((t,i)=>{try{t.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -14px'}],{duration:260,delay:Math.min(i,12)*28,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});}catch(_){}});}
      {setTimeout(()=>tabs.querySelectorAll('.rk-tab').forEach(t=>t.getAnimations().forEach(a=>a.cancel())),1400);}
    if(gone)setTimeout(()=>{try{plate.getAnimations().forEach(x=>x.cancel());}catch(_){}},1700);else try{plate.animate([{opacity:1},{opacity:0}],{duration:300,easing:'ease-in',fill:'forwards'}).onfinish=()=>{setTimeout(()=>{try{plate.getAnimations().forEach(x=>x.cancel());}catch(_){}},1400);};}catch(_){}
    setTimeout(()=>{H.classList.remove('rk-shown');if(toBook!==true){aside(false,950);window.__ocStackBack?.();window.__ocStackUnder?.(false,900);/* v288: and come out again as they went */setTimeout(()=>{try{frame()?.contentWindow?.revealSectionStackCascade?.();}catch(_){}},380);}setTimeout(()=>{if(toBook===true){anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];/* v288: the editor's sheets are back in their fan under the book (unseen) */setTimeout(()=>{try{frame()?.contentWindow?.revealSectionStackCascade?.();}catch(_){}},900);}H.classList.remove('rk-on');live().forEach(el=>el.remove());view=null;G=null;setTimeout(ungatherAll,700);},520);},420+hgD);}
  // ——— v316/v317: «Рукопись» as the book's own pages (the fan and the solitaire are gone). At the left every spread of the book in
  // little, three or four in a row, scrolled by the wheel (no bar: the edge that has more fades by as much as is hidden there); at the
  // right the chosen spread, large, as the book lays it. Over a little spread the hand chooses by where it rests: its left third — the
  // left page, its middle — the whole spread, its right third — the right page. A sheet's words are never taken alone: the sheet goes
  // with its words and its opening photograph; its other photographs stay where they lie. Carried between two spreads the neighbours
  // part to make room; held over a photograph the two change places. What the author puts somewhere stays there (the director only
  // chooses how each spread is laid). A chapter still empty stands as a dashed spread: a sheet can be put into it, or it can be removed.
  // The room's light lies over everything, from where each thing lies.
  const HY=(()=>{const BKo=()=>window.__ocherkiBook,PAD=22;
    const el=document.createElement('div');el.className='rk-hy';el.innerHTML='<div class="hy-left"><div class="hy-grid"></div><i class="hy-ring"></i><i class="hy-line"></i></div><div class="hy-right"><div class="hy-cap"></div><div class="hy-sp"><div class="bk-pg hy-L"><div class="bk-in"></div><i class="bk-lt"><b class="bk-sun"></b><b class="bk-eve"></b><b class="bk-beam"></b></i></div><div class="bk-pg hy-R"><div class="bk-in"></div><i class="bk-lt"><b class="bk-sun"></b><b class="bk-eve"></b><b class="bk-beam"></b></i></div><i class="bk-gutter"></i></div><button type="button" class="hy-open">открыть в редакторе ›</button></div>';
    board.appendChild(el);
    // v320: the plate of making — under the logo, as far from the bar as from the screen's foot; the keys of the top row
    const KI={photo:'<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.6"/><path d="M8 6l1.5-2.5h5L16 6"/>',episode:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 15.5h7M9 9h4"/>',page:'<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>',document:'<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 11h8M8 14h5"/><circle cx="16" cy="16.5" r="2"/>',part:'<path d="M4 5h16v14H4z"/><path d="M9 9.5h6M12 9.5v5"/>',chapter:'<path d="M4 5c3-1 5-1 8 1 3-2 5-2 8-1v14c-3-1-5-1-8 1-3-2-5-2-8-1z"/><path d="M12 6v14"/>',del:'<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>'};
    /* v392: the column holds «собрать красиво», «добавить», «назад / вперёд» and «удалить»; the five new kinds sit in the little plate «добавить» opens (the editor is reached by the top key «Писать» or a double press) */
    const KL=[['nice','собрать<br>красиво'],['add','добавить'],['episode','эпизод'],['page','лист'],['document','документ'],['part','часть'],['chapter','глава'],['-'],['del','удалить']],FOLD=['episode','page','document','part','chapter'];
    KI.add='<path d="M12 5v14M5 12h14"/>';KI.nice='<path d="M4 20 15 9"/><path d="m14 6 1-3 1 3 3 1-3 1-1 3-1-3-3-1z"/><path d="M19 13v3M17.5 14.5h3"/><path d="M8 4v2M7 5h2"/>';KI.ok='<path d="M5 12.5l4.5 4.5L19 7.5"/>';
    const keyHtml=(k,l)=>`<button type="button" class="k" tabindex="-1" aria-hidden="true"><i class="gl"></i><i class="nf"></i><span class="c"><svg viewBox="0 0 24 24">${KI[k]}</svg></span></button><b>${l}</b>`;
    const plate=document.createElement('div');plate.className='hy-pl';plate.innerHTML='<span class="hy-kick">собрать<br>книгу</span><div class="hy-keys">'+KL.map(([k,l])=>k==='-'?'<div class="hy-hist"><button type="button" data-h="histUndo" title="Назад — отменить последнее действие (Ctrl+Z)" disabled><svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><b>назад</b></button><button type="button" data-h="histRedo" title="Вперёд — вернуть отменённое (Ctrl+Shift+Z)" disabled><svg viewBox="0 0 24 24"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg><b>вперёд</b></button></div><i class="hy-hr"></i>':`<div class="hy-kc" data-a="${k}" role="button" tabindex="0" title="${{photo:'Добавить фото на выбранный лист — или перетащите на нужную миниатюру',episode:'Новый эпизод после выбранного разворота — или перетащите между миниатюрами',page:'Новый лист после выбранного разворота — или перетащите между миниатюрами',document:'Страница документа после выбранного разворота — или перетащите между миниатюрами',part:'Часть (век, эпоха) — после выбранного разворота или перетащите между миниатюрами',chapter:'Новая глава',add:'Добавить эпизод, лист, документ, часть или главу',nice:'Режиссёр покажет, какие развороты собрать красивее — вы выберете, что поменять',del:'Убрать выбранное в корзину (можно вернуть) — или перетащите миниатюру сюда'}[k]}">${keyHtml(k,l)}</div>`).join('')+'</div>';
    const fold=document.createElement('div');fold.className='hy-fold';FOLD.forEach(k=>{const kc=plate.querySelector(`.hy-kc[data-a="${k}"]`);if(kc)fold.appendChild(kc);});plate.appendChild(fold);
    el.appendChild(plate);
    const foldKey=()=>plate.querySelector('.hy-kc[data-a="add"]');
    /* v393: «добавить» lays its five keys down the plate itself, one after another, under it; «назад / вперёд» and «удалить» fade while
       they lie there and come back when they are gathered up again (the little plate at the side went off over the miniatures) */
    /* v395: «удалить» stays where it is when the five fit above it at full size (only «назад / вперёд» step aside); on a low screen they
       need its place too and it steps aside as before */
    function foldOpen(){const a=foldKey();if(!a)return;const top=a.offsetTop+a.offsetHeight+10,ks=[...fold.children],kh=ks.reduce((m,k)=>Math.max(m,k.offsetHeight),0)||60,n=ks.length,del=plate.querySelector('.hy-keys>.hy-kc[data-a="del"]');
      const need=n*kh+(n-1)*10,above=del?del.offsetTop-top-10:0,keepDel=above>=need,room=keepDel?above:plate.clientHeight-top-14;
      const g=Math.max(10,Math.min(18,(room-n*kh)/Math.max(1,n-1))),fit=Math.min(1,room/(n*kh+(n-1)*g));fold.style.top=top+'px';fold.style.setProperty('--fg',g+'px');fold.style.scale=fit<1?String(fit):'';
      fold.classList.add('on');plate.classList.add('hy-folded');plate.classList.toggle('hy-folded-all',!keepDel);a.classList.add('hy-on');}
    function foldClose(){fold.classList.remove('on');plate.classList.remove('hy-folded','hy-folded-all');foldKey()?.classList.remove('hy-on');}
    addEventListener('pointerdown',e=>{if(fold.classList.contains('on')&&!fold.contains(e.target)&&!foldKey()?.contains(e.target))foldClose();},true);
    addEventListener('keydown',e=>{if(e.key==='Escape'&&fold.classList.contains('on'))foldClose();});
    /* v330: the night look of the plate follows the page's own night mark too (the top bar is made after the Рукопись: the plate stayed white at night) */
    /* v331: the plate's icons follow the very same signal as the top keys (the keys' own class), at the same moment */
    let octSeen=null;const nightSync=()=>{const o=document.querySelector('body>.oct');if(o&&o!==octSeen){octSeen=o;new MutationObserver(nightSync).observe(o,{attributes:true,attributeFilter:['class']});}
      const n=o?o.classList.contains('is-night'):document.documentElement.classList.contains('sh-is-night');plate.classList.toggle('is-night',n);el.querySelector('.hy-kfly')?.classList.toggle('is-night',n);el.querySelector('.hy-phx')?.classList.toggle('is-night',n);};
    {new MutationObserver(nightSync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});new MutationObserver(nightSync).observe(document.body,{childList:true});nightSync();}
    const left=el.querySelector('.hy-left'),ring=el.querySelector('.hy-ring'),grid=el.querySelector('.hy-grid'),line=el.querySelector('.hy-line'),right=el.querySelector('.hy-right'),cap=el.querySelector('.hy-cap'),spEl=el.querySelector('.hy-sp'),Lp=el.querySelector('.hy-L'),Rp=el.querySelector('.hy-R'),openB=el.querySelector('.hy-open');
    // v321: «Фото книги» — every photograph of the book in one row under the big spread; from here a photograph is carried onto a page
    const fs=document.createElement('div');fs.className='hy-fs';fs.innerHTML='<span class="hy-fs-k">фото<br>книги</span><button type="button" class="hy-fs-add" title="Добавить фото на выбранный лист"><b>+</b>фото</button><div class="hy-fs-rail"><div class="hy-fs-in"></div></div>';el.appendChild(fs);
    const fsIn=fs.querySelector('.hy-fs-in'),fsRail=fs.querySelector('.hy-fs-rail');const fsFly=new Set();let fsHoldTo=0,fsGapAt=null,fsList=[],fsSig='',fsX=0,fsGoal=0,fsMax=0,fsRaf=0;
    // v322: «Композиции разворота» over the big spread — thin while at rest (its name and «показать»), it opens on the press and lays
    // out the spread's other compositions one by one (the boy with the kite stands on its edge meanwhile); a press shows one on the
    // spread, «оставить» keeps it for the book
    const cp=document.createElement('div');cp.className='hy-cp';cp.innerHTML='<span class="hy-cp-k">композиции разворота</span><div class="hy-cp-rail"><div class="hy-cp-in"></div></div><span class="hy-cp-say"></span><span class="hy-cp-col"><button type="button" class="hy-cp-ask">показать композиции</button><span class="hy-cp-acts"><button type="button" class="hy-cp-ok">оставить</button><button type="button" class="hy-cp-no">не надо</button><small class="hy-cp-ch"></small></span><button type="button" class="hy-cp-back">вернуть как было</button></span><button type="button" class="hy-cp-x" title="Свернуть" aria-label="Свернуть">⌃</button>';el.appendChild(cp);
    const cpIn=cp.querySelector('.hy-cp-in'),cpSay=cp.querySelector('.hy-cp-say');let cpOpen=false,cpAt=-1,cpNow='',cpPick=null,cpT=0,cpN=0;
    /* v340: in the vitrine the compositions are chosen under the spread — «‹ вариант i из n ›» and «все варианты»; the variants come up
       inside the photographs' plate while the photographs sink (the plate itself stays where it is) */
    const VT=()=>H.classList.contains('vt');
    const kite=document.createElement('div');kite.className='hy-kite';kite.setAttribute('aria-hidden','true');kite.innerHTML='<img data-late="assets/book/kite.webp" alt="" draggable="false">';el.appendChild(kite);window.ocLate?.(kite);
    // v322: the spread is leafed like the book — ‹ › at its foot with its line between them (the wheel over it leafs too)
    const lfL=document.createElement('button'),lfR=document.createElement('button');[[lfL,-1,'‹','Предыдущий разворот'],[lfR,1,'›','Следующий разворот']].forEach(([b,d,t,a])=>{b.type='button';b.className='hy-lf';b.dataset.d=d;b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(d<0?'M14.5 6 8.5 12l6 6':'M9.5 6l6 6-6 6')+'"/></svg>';b.setAttribute('aria-label',a);right.appendChild(b);});
    spEl.title='Двойной щелчок — открыть в редакторе';
    let shownK=-1,on=false,n=0,cur=0,info=[],items=[],kOf=[],geo=null,off=0,offMax=0,hov=null,carryD=null,pend=null,fillT=0,sliding=false;
    const lt='<i class="bk-lt"><b class="bk-sun"></b><b class="bk-eve"></b><b class="bk-beam"></b></i>';
    const secs=()=>BKo()?.structure?.()?.sections||[];
    // what each spread is: its section, its pages (a photograph, a sheet's words, a pause of the director's), the sheet it belongs to
    function readInfo(){const S=window.__ocherkiSpreads||[],ss=secs();
      const phOwner=new Map();ss.forEach(s=>(s.pages||[]).forEach(p=>(p.photos||[]).forEach(q=>{if(q&&q.id!=null)phOwner.set(String(q.id),{sectionId:s.id,pageUid:p.uid||p.id});})));
      const secOf=id=>ss.find(s=>s.id===id);
      info=S.map((sp,i)=>{const pg=(sp.right||!sp.left?[sp.left,sp.right]:[null,sp.left]).map(p=>{if(!p)return null;let sid=p.source?.sectionId||p.sectionId||'';/* v319: the first and last pages of the book carry no sheet — found by what they are */if(!sid){const k0=String(p.kind||'').replace(/^contents-.*/,'contents').replace(/^half-title$/,'title');const h=ss.find(x=>x.id===k0&&x.included!==false)||ss.find(x=>x.type===k0&&x.included!==false);if(h)sid=h.id;}/* v318: a part inside a chapter is found by its sheet */if(p.sourcePageUid&&!ss.some(x=>x.id===sid&&(x.pages||[]).some(q=>(q.uid||q.id)===p.sourcePageUid))){const h=ss.find(x=>(x.pages||[]).some(q=>(q.uid||q.id)===p.sourcePageUid));if(h)sid=h.id;}const sec=secOf(sid),ch=sec?.type==='chapter';
          const ph=p.photoIndex!=null?(p.source?.photos||[])[p.photoIndex]:/* v332: the contents' and the cover's photograph are in the book too */p.tocSource&&/^contents/.test(String(p.kind||''))?(p.tocSource.photos||[])[0]||null:String(p.kind||'')==='cover'?(p.source?.photos||[]).find(q=>q&&(q.src||q.screen))||null:(/* v329: a document's scan is in the book too (its card read «не в книге», pale) */String(p.kind||'')==='document'&&p.noScan!==true?(p.source?.photos||[])[0]||null:null),phId=ph&&ph.id!=null?String(ph.id):'',kind=String(p.kind||'');
          /* v327: a document's pages are its sheet's (it stood as an empty card beside its own written spread, and did not open) */const du=/^document/.test(kind)&&!phId?String(p.source?.uid||p.source?.id||''):'';const dsec=du?ss.find(x=>(x.pages||[]).some(q=>(q.uid||q.id)===du)):null;
          const t=du&&dsec?'text':p.sourcePageUid&&ch?(kind==='chapter'?'open':'text'):phId&&ch?(sp.beat==='p01'||/^p01/.test(kind)?'hero':p.panorama?'pano':'photo'):'still';
          const owner=du&&dsec?{sectionId:dsec.id,pageUid:du}:p.sourcePageUid&&ch?{sectionId:sid,pageUid:p.sourcePageUid}:phId?phOwner.get(phId)||null:null;
          const any=sid?{sectionId:sid,pageUid:p.sourcePageUid||(sec?.pages?.[0]?.uid||sec?.pages?.[0]?.id||''),type:sec?.type||''}:null;
          return {t,phId,owner,sid,ch,any,kind};});
        const tx=pg.find(x=>x&&(x.t==='text'||x.t==='open')),ch=pg.some(x=>x&&x.ch),own=(tx||pg.find(x=>x&&x.owner))?.owner||null;
        const any=(pg.find(x=>x&&x.any)||{}).any||null;return {i,pg,ch,own,tx:tx?.owner||null,any,sid:(pg.find(x=>x&&x.sid)||{}).sid||'',open:pg.some(x=>x&&x.t==='open')};});
      // the little spreads and the chapters still empty, in the book's order
      items=info.map(x=>({t:'sp',i:x.i}));const ord=new Map(ss.map((s,k)=>[s.id,k]));
      ss.forEach(s=>{if(s.type!=='chapter'||s.included===false||info.some(x=>x.sid===s.id))return;const e=ord.get(s.id);
        let k=items.findIndex(it=>it.t==='sp'&&info[it.i].ch&&ord.get(info[it.i].sid)>e);if(k<0){let last=-1;items.forEach((it,q)=>{if(it.t==='sp'?info[it.i].ch:true)last=q;});k=last+1;}
        items.splice(k,0,{t:'empty',sec:s});});
      /* v320: a sheet that lays nothing in the book yet (a new episode, a new sheet — still empty) stands as a dashed card in its place */
      const shows=u=>info.some(x=>x.pg.some(q=>q&&(q.owner?.pageUid===u)));
      ss.forEach(s=>{if(s.type!=='chapter'||s.included===false)return;const pgs=s.pages||[];if(!items.some(it=>it.t==='sp'&&info[it.i].sid===s.id))return;
        pgs.forEach((p,j)=>{const u=p.uid||p.id;if(!u||j===0||p.included===false||shows(u))return;let k=-1;
          for(let jj=j-1;jj>=0&&k<0;jj--){const uu=pgs[jj].uid||pgs[jj].id;items.forEach((it,q)=>{if((it.t==='sp'&&info[it.i].pg.some(z=>z&&z.owner?.pageUid===uu))||(it.t==='blank'&&it.uid===uu))k=q;});}
          if(k<0)items.forEach((it,q)=>{if(it.t==='sp'&&info[it.i].sid===s.id&&k<0)k=q;});
          items.splice(k+1,0,{t:'blank',sec:s,uid:u,page:p});});});
      kOf=[];items.forEach((it,k)=>{if(it.t==='sp')kOf[it.i]=k;});}
    const sheetSpreads=uid=>info.filter(x=>x.pg.some(p=>p&&(p.t==='text'||p.t==='open')&&p.owner?.pageUid===uid)).map(x=>x.i);
    const thOf=i=>grid.children[kOf[i]];
    // the places
    function measure(){measureDesk();const W=innerWidth,Hh=innerHeight,barB=desk.bar?desk.bar.bottom:110,top=barB+30,/* v320: the rows go down to the foot again — the clock lies under them */bot=Hh-64,lbot=bot,air=Math.max(36,Math.round(W*.035));
      /* v320: the plate stands under the logo, the rows at its left, the spread at its right */const lg=document.querySelector('body>.oct .k[data-k="logo"]')?.getBoundingClientRect(),PW=Hh<900?94:Hh<1200?102:112,PG=Math.round(Math.max(26,Hh*.034)),ks=Hh<900?38:Hh<1200?44:50;
      const mid=lg&&lg.width?Math.round(lg.left+lg.width/2):Math.round(W*.5),side=Math.round(PW/2+Math.max(24,W*.016));
      const lw=mid-side-air,[pw,ph]=BKo()?.size?.()||[148,210],cols=lw>=560?3:2,gap=Math.max(22,Math.round(lw*.034)),tw=Math.floor((lw-gap*(cols-1))/cols),th=Math.round(tw*ph/(2*pw)),rh=th+56;
      const rw=W-mid-side-air,fsH=Math.round(Math.max(Hh<900?98:118,Math.min(168,Hh*.15))),fsTop=Hh-PG-fsH,rbot=fsTop-12;Object.assign(plate.style,{left:(mid-PW/2)+'px',width:PW+'px',top:(barB+PG)+'px',height:(Hh-barB-2*PG)+'px'});plate.style.setProperty('--s',ks+'px');plate.querySelectorAll('.k').forEach(b=>b.style.setProperty('--s',ks+'px'));/* v322: the compositions' plate over it (thin at rest), its line and the leaf keys at its foot *//* v323: the compositions' plate is as tall as the photographs' one, always open; the spread stands right between them, the leaf keys at its sides */const cpTop=barB+PG,cpC=fsH,cpO=fsH,rtop=cpTop+cpC+12,foot=0,AW=58;let h=Math.min(rbot-rtop-24,(rw-2*AW)/2*ph/pw);h=Math.max(140,Math.round(h));const w=Math.round(h*pw/ph);
      geo={top,bot:lbot,rbot:bot,air,mid,lw,cols,gap,tw,th,rh,rw,w,h,cpTop,cpC,cpO,rtop,pr:pw/ph};
      /* v318: room at the sides — the frame of the outer little spreads and the neighbours that part were cut by the edge */Object.assign(left.style,{left:(air-PAD)+'px',top:top+'px',width:(lw+2*PAD)+'px',height:(lbot-top)+'px'});Object.assign(grid.style,{left:PAD+'px',width:lw+'px'});
      Object.assign(right.style,{left:(mid+side)+'px',top:rtop+'px',width:rw+'px',height:(rbot-rtop)+'px'});Object.assign(cp.style,{left:(mid+side)+'px',width:rw+'px',top:(VT()?fsTop:cpTop)+'px',height:(cpOpen?cpO:cpC)+'px'});cp.style.setProperty('--ch',Math.round(cpO-34)+'px');cp.style.setProperty('--sar',String(2*pw/ph));Object.assign(fs.style,{left:(mid+side)+'px',width:rw+'px',top:fsTop+'px',height:fsH+'px'});fs.style.setProperty('--fh',Math.round(fsH-52)+'px');
      const st=Math.round(Math.max(0,(rbot-rtop-h)/2));Object.assign(spEl.style,{width:2*w+'px',height:h+'px',left:Math.round((rw-2*w)/2)+'px',top:st+'px'});geo.st=st;
      cap.style.top=(st+h+14)+'px';openB.style.top=(st+h+16)+'px';const sl=Math.round((rw-2*w)/2);lfL.style.left=(sl-52)+'px';lfR.style.left=(sl+2*w+14)+'px';lfL.style.top=lfR.style.top=Math.round(st+h/2-20)+'px';
      /* v357: in the vitrine the zone is measured from the mat, the same on every monitor: one top line (under the medallion) and one
         bottom line (~40 px over the brass) for the thumbnails' frame, the middle column and the photo strip; the spread as large as the
         right half allows (no arrows at its sides: it is leafed with ← → or a press on its halves) */
      if(VT()){const M=60,L=60+M,T=244,B=Hh-96-M,PV=104,G=50,ksv=46;
        Object.assign(plate.style,{left:(mid-PV/2)+'px',width:PV+'px',top:T+'px',height:(B-T)+'px'});plate.style.setProperty('--s',ksv+'px');plate.querySelectorAll('.k').forEach(b=>b.style.setProperty('--s',ksv+'px'));
        const bw=mid-PV/2-G-L,lw2=bw-2*PAD,cols2=lw2>=560?3:2,gap2=Math.max(22,Math.round(lw2*.034)),tw2=Math.floor((lw2-gap2*(cols2-1))/cols2),th2=Math.round(tw2*ph/(2*pw));
        Object.assign(left.style,{left:L+'px',top:T+'px',width:bw+'px',height:(B-T)+'px'});Object.assign(grid.style,{left:PAD+'px',width:lw2+'px'});
        const rx=mid+PV/2+G,rw2=innerWidth-L-rx,fsT=B-fsH;
        Object.assign(fs.style,{left:rx+'px',width:rw2+'px',top:fsT+'px',height:fsH+'px'});
        /* v357: the spread, its caption and the variants as one group in the middle between the zone's top and the photo strip
           (on a wide screen the spread is held by the width, and it used to hang high over a large empty field) */
        /* v364: the compositions have a plate of their own, the photo strip's twin (same width, height and look), 40 above it */
        const VG=40,cpT=fsT-VG-fsH;Object.assign(cp.style,{left:rx+'px',width:rw2+'px',top:cpT+'px',height:fsH+'px'});cp.style.setProperty('--ch',Math.max(50,fsH-40)+'px');
        let h2=Math.min(cpT-VG-T-34,rw2/2*ph/pw);h2=Math.max(140,Math.round(h2));const w2=Math.round(h2*pw/ph);
        const rt=T;/* m17: the spread's top level with the thumbnails' top */
        Object.assign(right.style,{left:rx+'px',top:rt+'px',width:rw2+'px',height:(cpT-rt)+'px'});
        Object.assign(spEl.style,{width:2*w2+'px',height:h2+'px',left:Math.round((rw2-2*w2)/2)+'px',top:'0px'});
        cap.style.top=(h2+10)+'px';openB.style.top=(h2+VG)+'px';
        lfL.style.display=lfR.style.display='none';
        Object.assign(geo,{top:T,bot:B,rbot:B,air:L,lw:lw2,cols:cols2,gap:gap2,tw:tw2,th:th2,rh:th2+56,rw:rw2,w:w2,h:h2,rtop:rt,st:0});}
      cpFit(true);}
    const N=()=>items.length;
    const slotOf=k=>{const c=k%geo.cols,r=Math.floor(k/geo.cols),m=Math.min(N(),geo.cols),used=m*geo.tw+(m-1)*geo.gap;return {x:Math.round((geo.lw-used)/2)+c*(geo.tw+geo.gap),y:26+r*geo.rh};};
    function layout(){if(!geo)return;const rows=Math.ceil(N()/geo.cols);offMax=Math.max(0,26+rows*geo.rh-(geo.bot-geo.top)+10);off=goal=Math.max(0,Math.min(offMax,off));
      grid.style.height=(26+rows*geo.rh)+'px';[...grid.children].forEach((t,k)=>{const s=slotOf(k);Object.assign(t.style,{left:s.x+'px',top:s.y+'px',width:geo.tw+'px',height:geo.th+'px'});
        // the room's light over it, from where it lies (the wheel only moves it by --off)
        t.style.setProperty('--tx',(geo.air+s.x+(t.classList.contains('single')?geo.tw/2:0))+'px');t.style.setProperty('--ty',(geo.top+s.y)+'px');});
      el.style.setProperty('--rk-beam',window.OCHERKI_DESK_LIGHT?.beam?.()||'none');paintScroll();ringSync();}
    // the wheel glides the rows; each edge fades by as much as is hidden beyond it (nothing switches at once)
    let goal=0,raf=0;function scrollTo_(y,now){goal=Math.max(0,Math.min(offMax,y));if(now){off=goal;paintScroll();return;}if(!raf)raf=requestAnimationFrame(stepS);}
    function stepS(){raf=0;off+=(goal-off)*.2;if(Math.abs(goal-off)<.4)off=goal;paintScroll();if(off!==goal)raf=requestAnimationFrame(stepS);else if(carryD)carryAt(carryD.ev);}
    let arrKids=null;/* v332: while «Рукопись» arrives each little spread carries its share of the faded edges — and follows the scroll, so the hand-over to the common mask is not seen (the top row jumped) */
    /* v355: every place read first, then every mask written (read, write, read… laid the page out again for each little spread: 0.4–0.6 s on arrival) */function kidMasks(){const f=Math.round(geo.rh*.75),ft=Math.min(f,off),fb=Math.min(f,offMax-off),H=left.clientHeight,gT=grid.offsetTop,geoK=arrKids.map(t=>[t.offsetTop,t.offsetHeight]);arrKids.forEach((t,ix)=>{const y0=gT+geoK[ix][0]-off,h=geoK[ix][1];if(y0>=ft&&y0+h<=H-fb){if(t.style.maskImage){t.style.webkitMaskImage='';t.style.maskImage='';}return;}const m=`linear-gradient(to bottom,transparent ${(-y0).toFixed(1)}px,#000 ${(ft-y0).toFixed(1)}px,#000 ${(H-fb-y0).toFixed(1)}px,transparent ${(H-y0).toFixed(1)}px)`;t.style.webkitMaskImage=m;t.style.maskImage=m;t.dataset.am='1';});}
    function paintScroll(){grid.style.transform=`translate3d(0,${-off}px,0)`;ring.style.transform=`translate3d(0,${-off}px,0)`;grid.style.setProperty('--off',off+'px');if(arrKids){kidMasks();return;}const f=Math.round(geo.rh*.75),ft=Math.min(f,off),fb=Math.min(f,offMax-off);
      const m=`linear-gradient(to bottom,transparent 0,#000 ${ft.toFixed(1)}px,#000 calc(100% - ${fb.toFixed(1)}px),transparent 100%)`;left.style.webkitMaskImage=m;left.style.maskImage=m;}
    /* v326: the big spread changes softly — its old look stays over the new one and melts away (the new composition came at once) */
    function spVeil(ms){if(!on||turning)return()=>{};const v=document.createElement('div');v.className='hy-hold hy-veil';v.style.cssText='position:absolute;inset:0;z-index:20;pointer-events:none';
      /* v396: a page that was empty comes up softly as well (only the filled ones were held: a page that had been empty appeared at once) */const was0=new Set([Lp,Rp].filter(P=>P.classList.contains('blank')));
      [Lp,Rp].forEach(P=>{if(getComputedStyle(P).visibility==='hidden'||P.classList.contains('blank'))return;const h=P.cloneNode(true);h.classList.remove('hy-L','hy-R');Object.assign(h.style,{position:'absolute',left:P.offsetLeft+'px',top:P.offsetTop+'px',width:P.offsetWidth+'px',height:P.offsetHeight+'px',margin:'0'});v.appendChild(h);});
      /* v353: the spine's shade lies on the held pages too (they covered the real one: the gutter went flat for a moment) */{const g=spEl.querySelector(':scope>.bk-gutter');if(g)v.appendChild(g.cloneNode(true));}
      spEl.appendChild(v);return()=>{const ims=[...Lp.querySelectorAll('img'),...Rp.querySelectorAll('img')];const up=[...was0].filter(P=>!P.classList.contains('blank'));up.forEach(P=>{P.style.opacity='0';});Promise.race([Promise.all(ims.map(im=>im.decode?im.decode().catch(()=>{}):0)),new Promise(r=>setTimeout(r,220))]).then(()=>{up.forEach(P=>{P.style.opacity='';P.animate([{opacity:0},{opacity:1}],{duration:ms||650,easing:'ease-in-out'});});v.animate([{opacity:1},{opacity:0}],{duration:ms||650,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>v.remove();});};}
    /* v325: one frame for the chosen little spread — it glides from the old one to the new, as in the book's row */
    function ringSync(now){const t=thOf(cur);if(!t||!geo){ring.style.opacity='0';return;}const sg=t.classList.contains('single'),x=grid.offsetLeft+t.offsetLeft+(sg?t.offsetWidth/2:0),y=grid.offsetTop+t.offsetTop,w=sg?t.offsetWidth/2:t.offsetWidth,h=t.offsetHeight;
      if(now||ring.style.opacity!=='1'){ring.style.transition='none';Object.assign(ring.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});void ring.offsetWidth;ring.style.transition='';}else Object.assign(ring.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});ring.style.opacity='1';}
    function lightBig(){[Lp,Rp].forEach(p=>{const r=p.getBoundingClientRect();p.querySelector('.bk-lt').style.backgroundPosition=`${2-r.left}px ${2-r.top}px`;});clearTimeout(lightBig.t);lightBig.t=setTimeout(()=>{try{lockMarks();}catch(_){}},420);}
    // the little spreads: drawn nearest the chosen one first, the rest while the hands rest
    /* v324: each little spread is known by what stands on it — a front page, a quote, a part by its sheet and kind (they all were «still:» told apart only by count: one sheet put before them and the cards flew to each other's places) */const sigOf=i=>(info[i]?.pg||[]).map(p=>p?p.t+':'+(p.phId||p.owner?.pageUid||((p.sid||'')+'/'+(p.kind||'')+'/'+(p.any?.pageUid||''))):'-').join('|');
    // v319: what the book is made of now (its sheets and their photographs) — when it changed while «Рукопись» stood open (a sheet
    // taken away in the editor), a press on a little spread first lays the rows anew, softly, instead of showing a spread that is gone
    const structSig=()=>secs().map(s=>s.id+(s.included===false?'-':'')+':'+(s.pages||[]).map(p=>(p.uid||p.id)+'/'+(p.photos||[]).length).join(',')).join('|');let builtSig='';
    function build(old,was){const B=BKo();n=B?.ready?.()||0;builtSig=structSig();readInfo();/* v323: a little spread whose look did not change is the same node — moved, never drawn again (no blink, no cost) */const pool=new Map();/* v355: their motions stopped here, all at once, before anything is moved (asked for one by one between the moves, each asking laid the page out again: half a second on the big book) */[...grid.children].forEach(t=>{if(t._sig&&!t.classList.contains('hy-empty')){pool.set(t._sig,t);t.getAnimations().forEach(a=>a.cancel());}});grid.innerHTML='';const seen=new Map(),uSig=i=>{const g=sigOf(i),c=(seen.get(g)||0)+1;seen.set(g,c);return g+'#'+c;};
      items.forEach((it,k)=>{let t=document.createElement('div');if(it.t==='sp'){const sg=uSig(it.i),re=pool.get(sg);if(re){pool.delete(sg);t=re;t._a=anchorOf(it.i);const sgl=t.classList.contains('single'),fl=t.classList.contains('hy-fill'),wc=t.classList.contains('cur');/* v386: a drawn one stays drawn (losing the mark hid every little spread at once until it was filled again: the whole row blinked) *//* v396: the chosen one keeps its mark too — its neon went out and lit again when a sheet was added */t.className='hy-th'+(sgl?' single':'')+(fl?' hy-fill':'')+(wc?' cur':'');t.dataset.i=it.i;t.style.removeProperty('opacity');t.style.removeProperty('translate');t.style.removeProperty('rotate');t._pre=true;grid.appendChild(t);return;}t.className='hy-th'+(it.i===cur?' cur':'');/* v396: drawn anew in the chosen place, it is born chosen (its neon lit up again from nothing) */t.dataset.i=it.i;t._a=anchorOf(it.i);t.innerHTML=`<div class="hy-p hy-tl"></div><div class="hy-p hy-tr"></div>${lt}<i class="hy-hz"></i><u class="hy-chn"></u><em></em>`;t._sig=sg;const o=old?.get(t._sig);if(o){const xl=tinyOf(o.l),xr=tinyOf(o.r);t.children[0].innerHTML=xl.html;t.children[1].innerHTML=xr.html;t._lm0=xl.miss>0;t._lm1=xr.miss>0;t._lh=o.l;t._rh=o.r;t.classList.add('hy-fill');t.classList.toggle('single',o.single);t.querySelector('.hy-chn').innerHTML=o.c;t.querySelector('em').innerHTML=o.e;t._pre=true;o.used=(o.used||0)+1;}}
        else if(it.t==='blank'){t.className='hy-th hy-empty hy-blank';t.dataset.b=it.uid;t.dataset.s=it.sec.id;t._sig='b:'+it.uid;const ep=!!it.page?.isEpisodeStart,dc=it.page?.type==='document',pt=it.page?.type==='part';const nm=String(it.page?.title||'').replace(/^Глава\s*\d+\.?\s*/i,'');
          t.innerHTML=`<div class="hy-eb"><b>${pt?'Часть':dc?'Документ':ep?'Новый эпизод':'Новый лист'}</b><span>${esc(ep&&nm&&nm!=='Новый эпизод'?nm:'')}</span><small>пока пусто — двойной щелчок, чтобы написать</small></div><button type="button" class="hy-del" title="Убрать пустой лист"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg></button><em><small>${esc(String(it.sec.title||'').replace(/\.\s.*$/,''))}</small></em>`;}
        else{t.className='hy-th hy-empty';t.dataset.e=it.sec.id;t._sig='e:'+it.sec.id;const m=String(it.sec.title||'').match(/^(Глава\s*\d+)\.?\s*(.*)$/i);t.innerHTML=`<div class="hy-eb"><b>${esc(m?m[1]:it.sec.title||'Глава')}</b><span>${esc(m&&m[2]?m[2]:'')}</span><small>пока пусто — перенесите сюда лист</small></div><button type="button" class="hy-del" title="Удалить пустую главу"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg></button><em><small>новая глава</small></em>`;}
        grid.appendChild(t);});
      if(was)pool.forEach(t=>was.appendChild(t));
      layout();const order=[...Array(n).keys()].sort((a,b)=>Math.abs(a-cur)-Math.abs(b-cur));clearTimeout(fillT);let q=0;
      /* v355: only the little spreads drawn in this slice are fitted (the whole book was, every slice) */if(!grid._cvs){grid._cvs=1;/* v355: a little page fitted when it comes into sight */grid.addEventListener('contentvisibilityautostatechange',e=>{if(!e.skipped&&e.target?.classList?.contains('hy-p'))BKo()?.scale?.(e.target);},true);}const step=()=>{const t0=performance.now(),q0=q;while(q<order.length&&performance.now()-t0<14){fillThumb(order[q++]);}{const ts=[];for(let j=q0;j<q;j++){const t=thOf(order[j]);if(t)ts.push(t);}if(ts.length)BKo()?.scale?.(ts);}if(q<order.length)fillT=setTimeout(step,16);else{fsLabels();sheetMarks();/* v389: the advice marks stand again as they stood */try{if(advList.length)markAdv();}catch(_){}fillDone=true;if(kiteLoad){kiteLoad=false;const wait=Math.max(0,900-(performance.now()-kiteAt));setTimeout(()=>kitePlace(false),kiteAt?wait:0);kiteAt=0;}}};step();fsFill();}
    function fillThumb(i){const t=thOf(i),th0=BKo()?.thumb?.(i);if(!t||!th0)return;/* v319: a single page set on the left (the back cover) is shown where a single page stands */const th=th0.single&&!th0.right&&th0.left?{...th0,left:'',right:th0.left}:th0;const pre=t._pre;t._pre=false;const hs=h=>String(h||'').replace(/(?:blob:|data:image\/)[^"')&]+/g,'');/* v325: the same page with its photos under new links (the book linked them anew after a copy came) is not drawn again: it blinked */const nl=t._lh!==th.left&&(t._lh==null||hs(t._lh)!==hs(th.left)),nr=t._rh!==th.right&&(t._rh==null||hs(t._rh)!==hs(th.right));/* v324: the little pages carry tiny copies of the photos (the originals cost hundreds of MB) *//* v390: a little page that was drawn and changes melts from its old look into the new one (it went blank and came up again: a blink) */const melt=c=>{if(pre||t._tinyFill||!c.innerHTML||!t.isConnected)return;const o=c.cloneNode(true);o.classList.add('hy-xf');Object.assign(o.style,{position:'absolute',left:c.offsetLeft+'px',top:c.offsetTop+'px',width:c.offsetWidth+'px',height:c.offsetHeight+'px',flex:'none',margin:'0',pointerEvents:'none',contentVisibility:'visible'});t.appendChild(o);o.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>o.remove();};if(nl){const x=tinyOf(th.left);melt(t.children[0]);t.children[0].innerHTML=x.html;t._lh=th.left;t._lm0=x.miss>0;}if(nr){const x=tinyOf(th.right);melt(t.children[1]);t.children[1].innerHTML=x.html;t._rh=th.right;t._lm1=x.miss>0;}/* v355: drawn — only now it is seen (an empty place showed where it would come) */t.classList.add('hy-fill');t.classList.toggle('single',!!th.single);if(th.single&&geo){const s=slotOf(kOf[i]);t.style.setProperty('--tx',(geo.air+s.x+geo.tw/2)+'px');}
      const prev=i>0?info[i-1]:null,x=info[i],m=String(th.title||'').match(/^(Глава\s*\d+)\.?\s*(.*)$/i);const first=x?.sid&&(!prev||prev.sid!==x.sid)&&m;
      t.querySelector('.hy-chn').innerHTML=first?`${esc(m[1])}${m[2]?' · '+esc(m[2]):''}`:'';{const em=t.querySelector('em'),eh=`<small>${th.label?'с. '+esc(th.label):(i===0?'обложка':'')}</small>${VT()&&first?`<b class="hy-chc"> · ${esc(m[1])}${m[2]?' · '+esc(m[2]):''}</b>`:''}<span class="hy-what"></span>`;/* v357: in the vitrine the chapter's name stands in the caption's own line *//* v392: only the words that changed change, and softly — the old words melt where they stood while the new come up (the whole caption was written anew: every number under the row blinked); the advice mark in it stays */
          const sm=th.label?'с. '+esc(th.label):(i===0?'обложка':''),ch=VT()&&first?` · ${esc(m[1])}${m[2]?' · '+esc(m[2]):''}`:'';
          if(!em.querySelector(':scope>small')){em.innerHTML=eh;if(!t._pre)em.animate([{opacity:0},{opacity:1}],{duration:520,easing:'ease-out'});}
          else{const swap=(el,html,make)=>{if(!el&&!html)return;if(el&&el.innerHTML===html)return;if(!el){el=make();el.innerHTML=html;el.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});return;}
              if(!t._pre&&el.textContent.trim()&&t.isConnected){const g=el.cloneNode(true);g.classList.add('hy-capx');Object.assign(g.style,{position:'absolute',left:el.offsetLeft+'px',top:el.offsetTop+'px',width:el.offsetWidth+'px',whiteSpace:'nowrap',pointerEvents:'none',margin:'0'});
                (el.offsetParent||t).appendChild(g);g.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>g.remove();}
              if(html){el.innerHTML=html;if(!t._pre)el.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-in-out'});}else el.remove();};
            swap(em.querySelector(':scope>small'),sm,()=>em.insertBefore(document.createElement('small'),em.firstChild));
            swap(em.querySelector(':scope>.hy-chc'),ch,()=>{const b=document.createElement('b');b.className='hy-chc';em.querySelector(':scope>small').after(b);return b;});}}
      if((nl||nr)&&i===cur&&!cpOpen)cpRest();}
    // the chosen spread at the right (the editor will open on its sheet)
    function choose(i,soft){if(soft!=='after'&&!pend&&!settling&&on&&builtSig&&structSig()!==builtSig){cur=Math.max(0,Math.min(n-1,i));pend={keep:null,t0:performance.now(),old:null,g:null};relaid();return;}
      i=Math.max(0,Math.min(n-1,i));const was=cur;cur=i;grid.querySelectorAll('.hy-th.cur').forEach(t=>t.classList.remove('cur'));thOf(i)?.classList.add('cur');ringSync();
      const sp0=(BKo()?.spreadLite||BKo()?.spread)?.call(BKo(),i);if(!sp0)return;const sp=sp0.single&&!sp0.right&&sp0.left?{...sp0,left:'',right:sp0.left}:sp0;const put=()=>{spMiss=0;[[Lp,sp.left],[Rp,sp.right]].forEach(([p,h])=>{/* v324: the big spread shows copies about 1400 px long (the originals were decoded on every turn: the leaf jerked) */const x=tinyOf(h,1400);spMiss+=x.miss;p.querySelector('.bk-in').innerHTML=h?`<div class="bk-host">${x.html}</div>`:'';p.classList.toggle('blank',!h);});/* v324: the book's page changed its shape (another format) — the spread takes it (a light band stayed under the page) */{const [pw2,ph2]=BKo()?.size?.()||[0,0];if(geo&&pw2&&ph2&&Math.abs(pw2/ph2-geo.pr)>.01){measure();layout();}}spEl.classList.toggle('single',!!sp.single);BKo()?.scale?.();lightBig();};
      const m=String(sp.title||'').match(/^(Глава\s*\d+)\.?\s*(.*)$/i),no=[sp.leftNo,sp.rightNo].filter(Boolean).join('–');
      const c=(m?`${esc(m[1])}${m[2]?' · <i>'+esc(m[2])+'</i>':''}`:esc(sp.title||(i===0?'Обложка':'Книга')))+(no?` · с. ${esc(no)}`:'');
      /* v327: an episode's opening says whether it opens with a photograph — «без фото» / «с фото» */const c2=c+epFlag(i);
      /* v393: the big spread always changes by melting — its old look stays over the new one and fades (it dipped to nothing and came
         back on a press, and changed at once when the little spreads were laid again: a blink) */{const melt=spVeil(soft&&was!==i?420:520);put();cap.innerHTML=c2;cpRest();melt();}
      openB.style.visibility=info[i]?.own||info[i]?.tx?'visible':'hidden';if(was!==i){cpPick=null;cpClose();cpProbe();/* v332: the director looks around the spread the author opened */if(soft!=='after')advise();}else cpSync();lfL.classList.toggle('off',i<=0);lfR.classList.toggle('off',i>=n-1);
      fsCur(i);const s=slotOf(kOf[i]??0);if(s.y-goal<0)scrollTo_(s.y-26);else if(s.y+geo.th+40-goal>geo.bot-geo.top)scrollTo_(s.y+geo.th+50-(geo.bot-geo.top));}
    function epPage(i){const S=window.__ocherkiSpreads||[],sp=S[i];if(!sp||sp.master!=='D01-SPREAD-EPISODE-OPENING')return null;const u=sp.right?.sourcePageUid||sp.right?.source?.pageUid;if(!u)return null;
      for(const s of secs())for(const p of (s.pages||[]))if((p.uid||p.id)===u)return {s,p};return null;}
    function epFlag(i){const e=epPage(i);if(!e)return '';const off=e.p.noPhotoOpen===true,has=(e.p.photos||[]).some(q=>q&&(q.src||q.screen)&&!q.portraitHero);if(!off&&!has)return '';
      return ` <button type="button" class="hy-epf" data-s="${esc(e.s.id)}" data-u="${esc(e.p.uid||e.p.id)}" data-v="${off?'':'1'}" title="${off?'Открыть эпизод фотографией этого листа':'Открыть эпизод без фотографии — фото листа встанет в текст эпизода'}">${off?'открыть с фото':'открыть без фото'}</button>`;}
    [cap,cp].forEach(h=>h.addEventListener('click',e=>{const b=e.target.closest('.hy-epf');if(!b||busy||pend)return;e.stopPropagation();rebuild({action:'setPageFlag',sectionId:b.dataset.s,pageUid:b.dataset.u,key:'noPhotoOpen',value:b.dataset.v?true:false},null,null);},true));
    const sheetOfCur=()=>{const f=info[cur];return f?.tx||f?.own||(f?.any?.pageUid?f.any:null);};
    function toEditor(oo){const o=oo||sheetOfCur();if(!o)return;activeUid=o.pageUid;if(oo)pickAt=performance.now();send({action:'select',sectionId:o.sectionId,pageUid:o.pageUid});setTimeout(()=>window.OCHERKI_SET_MODE?.('write'),60);}
    // where the hand rests: which page (or the whole spread), and what would be carried
    function zoneOf(i,x){const f=info[i];if(!f)return null;const single=!!thOf(i)?.classList.contains('single');
      let side=single?'r':x<.36?'l':x>.64?'r':'s';const P=side==='l'?f.pg[0]:side==='r'?f.pg[1]:null;
      if(!f.ch){if(f.any?.type==='part')return {i,side:'s',what:'section',sec:f.sid,say:'часть'};return {i,side:single?'r':side,what:'still',say:'встанет сама'};}
      if(P&&(P.t==='hero'||P.t==='pano'))side='s';
      const sheetZ=o=>({i,side:'sheet',what:f.open&&o?.pageUid===f.tx?.pageUid&&f.open?'open':'sheet',uid:o?.pageUid,sec:o?.sectionId,say:f.open?'Начало главы стоит первым':'лист — слова и его первое фото'});
      if(P&&(P.t==='text'||P.t==='open'))return sheetZ(P.owner);
      if(P&&P.t==='photo')return {i,side,what:'photo',ph:[P.phId],say:side==='l'?'левая страница':'правая страница'};
      if(P&&P.t==='still')return {i,side,what:'still',say:'встанет сама'};
      if(f.tx)return sheetZ(f.tx);
      const ph=[...new Set(f.pg.filter(p=>p&&p.phId&&p.t!=='still').map(p=>p.phId))];const hero=f.pg.some(p=>p&&p.t==='hero');
      return ph.length?{i,side:'s',what:'photo',ph,hero,say:hero?'портрет':'разворот'}:{i,side:'s',what:'still',say:'встанет сама'};}
    function showZone(z){grid.querySelectorAll('.hy-th.zl,.hy-th.zr,.hy-th.zs').forEach(t=>t.classList.remove('zl','zr','zs'));grid.querySelectorAll('.hy-what').forEach(w=>w.textContent='');if(!z)return;
      const lit=z.side==='sheet'?sheetSpreads(z.uid):z.what==='section'?info.filter(x=>x.sid===z.sec).map(x=>x.i):[z.i];lit.forEach(k=>thOf(k)?.classList.add(z.side==='l'?'zl':z.side==='r'?'zr':'zs'));
      const w=thOf(z.i)?.querySelector('.hy-what');if(w)w.textContent=z.say||'';}
    grid.addEventListener('pointermove',e=>{if(carryD)return;/* v355: over the caption (the «совет» mark lives there) no halves: the zone's words went into that same centred line, the mark slid
      under the pointer, the half flipped, the words changed — it shook as if electrified */const t=e.target.closest('.hy-th>em')?null:e.target.closest('.hy-th[data-i]');if(!t){if(hov){hov=null;showZone(null);}return;}const r=t.getBoundingClientRect(),z=zoneOf(+t.dataset.i,(e.clientX-r.left)/r.width);
      const k=z&&(z.i+'|'+z.side+'|'+z.uid);if(k!==hov){hov=k;showZone(z);}});
    grid.addEventListener('pointerleave',()=>{if(carryD)return;hov=null;showZone(null);});
    left.addEventListener('wheel',e=>{if(!on)return;e.preventDefault();e.stopPropagation();const dy=e.deltaMode===1?e.deltaY*33:e.deltaY;scrollTo_(goal+dy);},{passive:false});
    spEl.addEventListener('dblclick',e=>{if(e.target.closest('[data-oc-quote]'))return;/* v327: a photograph of the big spread opens too — its own sheet, itself on top of the stack */const im=e.target.closest('img[data-frame-photo]');if(im){const id=String(im.dataset.framePhoto),o=fromOf(id);if(o?.pageUid){window.__ocPileWant=id;setTimeout(()=>{if(window.__ocPileWant===id)window.__ocPileWant=null;},9000);toEditor(o);return;}}
      /* the half pressed opens its own sheet (a document, a page of words) */{const r=spEl.getBoundingClientRect(),f=info[cur],P=f?.pg?.[(e.clientX-r.left)/r.width<.5?0:1],a=P?.owner||P?.any;if(a?.pageUid){toEditor(a);return;}}toEditor();});openB.addEventListener('click',toEditor);
    grid.addEventListener('dblclick',e=>{if(performance.now()-(grid._edAt||0)<800)return;{const b=e.target.closest('.hy-blank');if(b){toEditor({sectionId:b.dataset.s,pageUid:b.dataset.b});return;}const ec=e.target.closest('.hy-empty[data-e]');if(ec){const sec=secs().find(x=>x.id===ec.dataset.e),pg=sec?.pages?.[0];if(pg)toEditor({sectionId:sec.id,pageUid:pg.uid||pg.id});return;}}
      const t=e.target.closest('.hy-th[data-i]');if(!t)return;const i=+t.dataset.i,r=t.getBoundingClientRect(),z=zoneOf(i,(e.clientX-r.left)/r.width);choose(i,false);
      /* v318: a photograph pressed twice opens in the editor on its own sheet, itself at the top of the stack at the left */if(z?.what==='photo'&&z.ph.length===1){const P=info[i].pg.find(p=>p&&p.phId===z.ph[0]);if(P?.owner){window.__ocPileWant=z.ph[0];setTimeout(()=>{if(window.__ocPileWant===z.ph[0])window.__ocPileWant=null;},9000);toEditor(P.owner);return;}}
      /* v319: any sheet the editor writes opens from its little spread — the first pages, the part, the back cover too */if(!info[i].ch||z?.what==='section'||z?.what==='still'){const fx=(e.clientX-r.left)/r.width,P=info[i].pg[t.classList.contains('single')?1:fx<.5?0:1]||info[i].pg.find(Boolean),a=P?.owner||P?.any||info[i].any;if(a?.pageUid){toEditor(a);return;}}
      /* v321: the half pressed opens its own sheet (an inner part with photographs on it too) */{const fx=(e.clientX-r.left)/r.width,P=info[i].pg[t.classList.contains('single')?1:fx<.5?0:1],a=P?.owner||P?.any;if(a?.pageUid){toEditor(a);return;}}
      toEditor();});
    grid.addEventListener('click',e=>{const b=e.target.closest('.hy-del');if(!b){/* v326: an empty sheet has nothing to show at the right — one press opens it to be written */if(performance.now()-(grid._edAt||0)<800)return;const bl=e.target.closest('.hy-blank');if(bl){grid._edAt=performance.now();toEditor({sectionId:bl.dataset.s,pageUid:bl.dataset.b});return;}
        const ec=e.target.closest('.hy-empty[data-e]');if(ec){const sec=secs().find(x=>x.id===ec.dataset.e),pg=sec?.pages?.[0];if(pg){grid._edAt=performance.now();toEditor({sectionId:sec.id,pageUid:pg.uid||pg.id});}}return;}e.stopPropagation();{const bl=b.closest('.hy-blank');if(bl){/* v321: it goes at once, softly (it stood some seconds) */bl.style.pointerEvents='none';bl.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.9)'}],{duration:320,easing:'ease-in',fill:'forwards'}).onfinish=()=>{/* v325: the others close up at once, softly (they waited for the book and then jumped) */if(!bl.isConnected)return;const R=new Map([...grid.children].map(t=>[t,t.getBoundingClientRect()]));bl.remove();layout();[...grid.children].forEach(t=>{const o=R.get(t),r=t.getBoundingClientRect();if(!o)return;const dx=o.left-r.left,dy=o.top-r.top;if(Math.abs(dx)+Math.abs(dy)>1)t.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:520,easing:'cubic-bezier(.22,.75,.25,1)'});});};rebuild({action:'deletePage',sectionId:bl.dataset.s,pageUid:bl.dataset.b},null,()=>send({action:'undoDelete'}));return;}}const id=b.closest('.hy-empty')?.dataset.e;if(!id)return;
      rebuild({action:'deleteSection',sectionId:id},null,null);window.OCHERKI_SAY?.('Пустая глава удалена — её можно вернуть из корзины в «Ещё»');});
    // carrying: a little copy of what is taken follows the hand; the neighbours part where it will go, or a photograph it is held
    // over makes ready to change places with it
    grid.addEventListener('pointerdown',e=>{if(e.button!==0||busy||pend||e.target.closest('.hy-del'))return;{const eb=e.target.closest('.hy-empty');if(eb){eb.classList.add('pressed');addEventListener('pointerup',()=>eb.classList.remove('pressed'),{once:true});}}const t=e.target.closest('.hy-th[data-i]');if(!t)return;e.preventDefault();e.stopPropagation();t.classList.add('pressed');addEventListener('pointerup',()=>t.classList.remove('pressed'),{once:true});
      const i=+t.dataset.i,r=t.getBoundingClientRect(),z=zoneOf(i,(e.clientX-r.left)/r.width),x0=e.clientX,y0=e.clientY;let moved=false;
      const mv=ev=>{if(!moved){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<7)return;moved=true;/* v324: a spread of photographs is carried as any other (its photos go where it is put) */if(!z||z.what==='still'||z.what==='open'||(z.what==='sheet'&&!z.uid)){window.OCHERKI_SAY?.(z?.what==='open'?'Начало главы всегда стоит первым — переносите листы после него':'Эти страницы раскладываются сами — переносить можно листы и фотографии глав');carryD={dead:true};return;}startCarryHy(t,z,ev);}
        if(carryD&&!carryD.dead){carryD.ev=ev;if(!carryD.raf)carryD.raf=requestAnimationFrame(()=>{if(!carryD)return;carryD.raf=0;carryAt(carryD.ev);});}};
      const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
        if(!moved){if(ev.type==='pointerup'){/* v326: the book turns to the chosen spread with one leaf, as the book does (it only changed) */if(i!==cur&&!turning&&!pend&&!pc&&window.OCHERKI_CURL){lastLeaf=performance.now();turnTo(i);}else choose(i,true);}return;}const d=carryD;carryD=null;if(!d||d.dead)return;dropHy(d,ev);};
      addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);});
    function startCarryHy(t,z,ev){hintDone(1);const r=t.getBoundingClientRect(),half=z.side==='l'||z.side==='r',w=half?r.width/2:r.width,x=z.side==='r'?r.left+r.width/2:r.left;
      const g=t.cloneNode(true);g.className='hy-th hy-fly'+(half?' half '+z.side:'');g.querySelector('em')?.remove();g.querySelector('.hy-hz')?.remove();g.querySelector('.hy-chn')?.remove();g.querySelector('.bk-lt')?.remove();
      Object.assign(g.style,{position:'fixed',left:x+'px',top:r.top+'px',width:w+'px',height:r.height+'px',transform:'none'});el.appendChild(g);
      document.documentElement.classList.add('hy-carry');carryD={z,g,dx:ev.clientX-x,dy:ev.clientY-r.top,ev,gap:-1,swap:null,into:null};const lit=z.side==='sheet'?sheetSpreads(z.uid):z.what==='section'?info.filter(x=>x.sid===z.sec).map(x=>x.i):[z.i];carryD.lit=lit;lit.forEach(k=>thOf(k)?.classList.add('taken'));showZone(null);rustle();carryAt(ev);}
    // the gap before item k: is it a place for what is carried?
    /* v393: the keys are pressed, never carried — the gap for a carried new key went with them */
    function gapOk(k,z){const it=items[k],pv=items[k-1];if(z.what==='section'){const b=it?.t==='sp'?info[it.i]:it?.t==='empty'?{sid:it.sec.id}:null,a=pv?.t==='sp'?info[pv.i]:null;/* v326: a part may also go inside a chapter */if(a&&a.ch&&b&&b.ch&&a.sid===b.sid&&!b.open&&b.sid!==z.sec)return true;return !!b&&b.sid!==z.sec&&(!a||(a.sid!==b.sid&&a.sid!==z.sec))&&(it?.t==='empty'||b.open||(a&&a.ch&&!b.ch));}
      if(it?.t==='empty')return false;const b=it?.t==='sp'?info[it.i]:null,a=pv?.t==='sp'?info[pv.i]:null;
      if(!(a&&a.ch)&&!(b&&b.ch))return false;if(b&&b.open&&!(a&&a.ch))return false;
      if(z.what==='sheet'){if(b&&b.open)return !!(a&&a.ch);const lit=carryD?.lit||[];if(b&&a&&lit.includes(b.i)&&lit.includes(a.i))return false;}
      if(z.what==='photo'&&b&&a&&z.ph.every(id=>b.pg.some(p=>p&&p.phId===id))&&z.ph.length===b.pg.filter(p=>p&&p.phId).length)return false;
      return true;}
    function carryAt(ev){const d=carryD;if(!d||d.dead)return;d.g.style.left=(ev.clientX-d.dx)+'px';d.g.style.top=(ev.clientY-d.dy)+'px';
      const L=left.getBoundingClientRect();/* only at the very edge (the top row was carried away under the hand) */if(ev.clientY<L.top+12)scrollTo_(goal-Math.min(18,(L.top+12-ev.clientY)*.5+4));else if(ev.clientY>L.bottom-14)scrollTo_(goal+Math.min(18,(ev.clientY-L.bottom+14)*.5+4));
      // held over a photograph's page — the two change places; over an empty chapter — the sheet goes into it
      let swap=null,into=null;const over=document.elementsFromPoint(ev.clientX,ev.clientY).find(e=>e.classList?.contains('hy-th')&&!e.classList.contains('hy-fly'));
      const deny0=d.deny;d.deny=null;if(d.z.what==='photo'&&d.z.ph.length===1){const u=photoUnder(ev,d);if(u)swap=u;}
      if(over&&!swap){const r=over.getBoundingClientRect(),fx=(ev.clientX-r.left)/r.width,fy=(ev.clientY-r.top)/r.height;
        if(over.classList.contains('hy-empty')){if(d.z.what==='sheet')into=over.dataset.e;}
        else if(d.z.what==='photo'&&d.z.ph.length===1&&fy>.15&&fy<.85){const f=info[+over.dataset.i],single=over.classList.contains('single'),side=single?1:fx<.5?0:1,inner=single?true:(side===0?fx>.1&&fx<.42:fx>.58&&fx<.9);
          const P=f?.pg[side];/* v319: the hero's portrait and a part are never swapped — they move only whole */const me=info.flatMap(x=>x.pg).find(x=>x&&x.phId===d.z.ph[0]);
          if(inner&&P&&P.phId&&P.phId!==d.z.ph[0]&&f.ch&&(P.t==='photo'||P.t==='pano')&&!isPartUid(P.owner?.pageUid)&&(me?me.t!=='hero'&&!isPartUid(me.owner?.pageUid):d.z.strip&&!d.z.hero)&&!d.z.hero)swap={i:f.i,side,id:P.phId,el:over};
          /* v389: told only when the photo is held over the portrait (or the part) for a moment, as if to be put there — passing over it on
             the way somewhere else says nothing (it was told at every pass) */
          else if(inner&&P&&(P.t==='hero'||isPartUid(P.owner?.pageUid))&&(d.blockAt=Date.now())){const k=f.i+':'+side;if(d.denyK!==k){d.denyK=k;d.denyT=Date.now();}
            if(!d.warned&&Date.now()-d.denyT>900){d.warned=true;window.OCHERKI_SAY?.(P.t==='hero'?'Портрет героя не заменяется — его можно только переставить целиком':'Часть не заменяется фото — её фон меняется в редакторе');}}
          else d.denyK='';}}
      let best=-1,bd=1e9,at=null,pgT=null;
      if(d.z.strip&&!d.z.hero&&!into){const T=stripTarget(ev,d,swap);if(T?.kind==='swap')swap=T;else if(T)pgT=T;}
      if(!swap&&!into&&!pgT){const NN=N();for(let k=0;k<=NN;k++){const s=k<NN?slotOf(k):slotOf(NN-1),x=L.left+PAD+(k<NN?s.x-geo.gap/2:s.x+geo.tw+geo.gap/2),y=L.top+s.y-off+geo.th/2;
          const cand=[[x,y]];if(k>0&&k<NN&&k%geo.cols===0){const p=slotOf(k-1);cand.push([L.left+PAD+p.x+geo.tw+geo.gap/2,L.top+p.y-off+geo.th/2]);}
          cand.forEach(([cx,cy])=>{const dd=Math.hypot(ev.clientX-cx,(ev.clientY-cy)*1.6);if(dd<bd&&gapOk(k,d.z)){bd=dd;best=k;at={x:cx,y:cy};}});}
        if(bd>geo.tw*1.1||Date.now()-(d.blockAt||0)<60)best=-1;
        /* v318: the gap stays until the hand has clearly gone to another one (it jumped to and fro at the smallest move) */if(d.gap>=0&&best!==d.gap&&d.at&&gapOk(d.gap,d.z)&&Date.now()-(d.blockAt||0)>=60){const cd=Math.hypot(ev.clientX-d.at.x,(ev.clientY-d.at.y)*1.6);if(cd<geo.tw*.95&&(best<0||bd>cd-26)){best=d.gap;at=d.at;}}}
      {const fr=fs.getBoundingClientRect(),overFs=d.z.what==='photo'&&d.z.fromBig&&ev.clientX>fr.left&&ev.clientX<fr.right&&ev.clientY>fr.top-6&&ev.clientY<fr.bottom;const inBk=overFs&&fsList.some(x=>String(x.q.id)===String(d.z.ph[0])&&x.i!=null);d.out=inBk;fs.classList.toggle('hy-fs-out',!!d.out);if(d.out){swap=null;pgT=null;best=-1;fsPartOut(d);}else fsUnpartOut();
        /* v390: a card of the strip carried along the strip — the cards part where it will go, and it takes that place in the book's order */
        const along=d.z.what==='photo'&&d.z.strip&&!d.z.fromBig&&!d.z.hero&&ev.clientX>fr.left&&ev.clientX<fr.right&&ev.clientY>fr.top-6&&ev.clientY<fr.bottom;
        if(along){swap=null;pgT=null;best=-1;fsPartAt(d,ev.clientX);}else if(d.reord)fsUnpartAt(d);}
      {const dk=plate.querySelector('.hy-kc[data-a="del"]'),r=dk?.getBoundingClientRect(),onDel=r&&ev.clientX>r.left-14&&ev.clientX<r.right+14&&ev.clientY>r.top-10&&ev.clientY<r.bottom+10;dk?.classList.toggle('hy-act',!!onDel);d.del=!!onDel;if(onDel){best=-1;swap=null;into=null;}}
      d.gap=best;d.at=at;
      if(d.pg?.el!==pgT?.el||d.pg?.side!==pgT?.side){d.pg?.el.classList.remove('hy-tgt','tg0','tg1');if(pgT)pgT.el.classList.add('hy-tgt','tg'+pgT.side);}d.pg=pgT;
      if(d.swap?.el!==swap?.el||d.swap?.side!==swap?.side||d.swap?.img!==swap?.img){d.swap?.el.classList.remove('sw0','sw1');d.swap?.img?.classList.remove('hy-slot');d.swap?.host?.classList.remove('hy-slotpg');if(swap){if(swap.img){swap.img.classList.add('hy-slot');swap.host?.classList.add('hy-slotpg');}/* v326: the whole half where it goes is lit, not only a thin line round the photo */swap.el.classList.add('sw'+swap.side);}}d.swap=swap;
      /* v330: over the strip a photo of the book goes out of it; over a locked photo or the hero's portrait — a soft red «no» */
      if(deny0?.img!==d.deny?.img){deny0?.img&&(deny0.img.closest('figure,.dpk-x-bg')||deny0.img).classList.remove('hy-denyon');heroFrame(null);if(d.deny?.why==='hero')heroFrame(d.deny.img);else d.deny?.img&&(d.deny.img.closest('figure,.dpk-x-bg')||d.deny.img).classList.add('hy-denyon');}
      {let cue=el.querySelector('.hy-cue');if(!cue){cue=document.createElement('div');cue.className='hy-cue';el.appendChild(cue);}cue.classList.toggle('no',!!d.deny);const t=d.z.what==='photo'?(d.out?'убрать из книги':d.deny?(d.deny.why==='locked'?'закреплено — нельзя':'портрет героя — заменить?'):swap?'заменить':pgT?.part?'фон части':pgT?'добавить к листу':''):'';cue.textContent=t;cue.classList.toggle('on',!!t);if(t)Object.assign(cue.style,{left:(ev.clientX+16)+'px',top:(ev.clientY+18)+'px'});}
      if(d.into!==into){grid.querySelector('.hy-empty.into')?.classList.remove('into');if(into)grid.querySelector(`.hy-empty[data-e="${CSS.escape(into)}"]`)?.classList.add('into');}d.into=into;
      part(best,at);
      line.classList.toggle('on',best>=0);if(best>=0)Object.assign(line.style,{left:Math.max(3,Math.min(L.width-8,at.x-L.left-2.5))+'px',top:(at.y-L.top-geo.th/2-6)+'px',height:(geo.th+12)+'px'});}
    // the neighbours part to make room: those before the gap lean back, those after it lean on (the row's last and the next row's
    // first when the gap is at a row's end)
    let parted=-1;function part(k,at){if(k===parted)return;parted=k;const NN=N(),sh=Math.round(geo.gap*.5+10);
      [...grid.children].forEach((t,q)=>{let dx=0,rot=0;if(k>=0){const rowK=Math.floor((k<NN?k:NN-1)/geo.cols),rowQ=Math.floor(q/geo.cols),atEnd=at&&k<NN&&k%geo.cols===0&&Math.abs(at.x-(left.getBoundingClientRect().left+PAD+slotOf(k).x-geo.gap/2))>4;
          if(atEnd){if(q===k-1){dx=-sh;rot=-1.4;}else if(q===k){dx=sh;rot=1.4;}}
          else if(rowQ===rowK||(k===NN&&rowQ===Math.floor((NN-1)/geo.cols))){if(q===k-1){dx=-sh;rot=-1.4;}else if(q===k){dx=sh;rot=1.4;}else if(q<k&&q>=k-2&&rowQ===rowK){dx=-sh*.45;}else if(q>k&&q<=k+1&&rowQ===rowK){dx=sh*.45;}}}
        t.style.translate=dx?`${dx}px 0`:'';t.style.rotate=rot?rot+'deg':'';});}
    function unpart(){parted=-2;[...grid.children].forEach(t=>{t.style.translate='';t.style.rotate='';});}
    function dropHy(d,ev){if(d.z.strip)return dropStrip(d,ev);document.documentElement.classList.remove('hy-carry');line.classList.remove('on');grid.querySelectorAll('.taken').forEach(t=>t.classList.remove('taken'));d.swap?.el.classList.remove('sw0','sw1');d.swap?.img?.classList.remove('hy-slot');d.swap?.host?.classList.remove('hy-slotpg');el.querySelector('.hy-cue')?.classList.remove('on');grid.querySelector('.hy-empty.into')?.classList.remove('into');const z=d.z;
      const home=()=>{unpart();const t=thOf(z.i),r=t?.getBoundingClientRect();if(r)d.g.animate([{},{left:(z.side==='r'?r.left+r.width/2:r.left)+'px',top:r.top+'px',opacity:.2}],{duration:320,easing:'cubic-bezier(.3,.1,.2,1)',fill:'forwards'}).onfinish=()=>d.g.remove();else d.g.remove();};
      let ok=false,land=null;plate.querySelector('.hy-kc[data-a="del"]')?.classList.remove('hy-act');
      if(d.del){unpart();if(delZone(z)){d.g.animate([{},{opacity:0,scale:.4}],{duration:380,easing:'ease-in',fill:'forwards'}).onfinish=()=>d.g.remove();}else home();return;}
      if(d.swap){ok=true;{const sid=d.swap.id,a0=z.ph[0];const gg=d.g;flyOut(sid,d.swap.img?.getBoundingClientRect()||d.swap.el.getBoundingClientRect(),()=>rebuild({action:'swapPhotos',a:a0,b:sid},{ph:a0},()=>send({action:'swapPhotos',a:a0,b:sid}),gg.isConnected?gg:undefined),d.swap.img,placeOf(a0));}const r=d.swap.el.getBoundingClientRect();land={x:r.left+(d.swap.side?r.width/2:0),y:r.top};}
      else if(d.into){ok=intoEmpty(z,d.into);const r=grid.querySelector(`.hy-empty[data-e="${CSS.escape(d.into)}"]`)?.getBoundingClientRect();if(r)land={x:r.left,y:r.top};}
      else if(d.gap>=0){ok=z.what==='section'?moveSec(z,d.gap):z.what==='sheet'?moveSheet(z,d.gap):movePhotos(z,d.gap);if(d.at)land={x:d.at.x-8,y:d.at.y-geo.th/2};}
      if(!ok){home();return;}
      // v318: it glides to where it goes and waits there, the neighbours still parted; the book is laid anew under it
      const g=d.g;if(pend)pend.g=g;
      // v319: a moved spread takes its place at once — the others close up round it, the carried card settles onto it and is gone;
      // the book is laid anew meanwhile and only what changed in it changes softly (no waiting with the card in the air)
      const tEl=d.gap>=0&&!d.swap&&!d.into?thOf(z.i):null;
      if(tEl&&pend){settling=true;settle(tEl,d.gap,g).then(()=>{settling=false;if(pend)pend.g=null;});return;}
      if(land)g.animate([{},{left:land.x+'px',top:land.y+'px',rotate:'0deg',boxShadow:'0 6px 14px rgba(40,25,10,.3)'}],{duration:420,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'});}
    let settling=false;
    function settle(el,k,g){const kids=[...grid.children],E='cubic-bezier(.22,.75,.25,1)',R=new Map(kids.map(t=>[t,t.getBoundingClientRect()]));
      kids.forEach(t=>{t.style.transition='none';t.style.translate='';t.style.rotate='';});parted=-2;
      const ref=kids[k]||null;if(ref!==el)grid.insertBefore(el,ref);layout();
      [...grid.children].forEach(t=>{const o=R.get(t),r=t.getBoundingClientRect();if(!o)return;const dx=o.left-r.left,dy=o.top-r.top;
        if(t!==el&&Math.abs(dx)+Math.abs(dy)>1)t.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:520,easing:E});});
      requestAnimationFrame(()=>kids.forEach(t=>{t.style.transition='';}));
      el.classList.remove('taken');el.style.opacity='0';
      return new Promise(res=>{const r=el.getBoundingClientRect(),gr=g.getBoundingClientRect();g.getAnimations().forEach(a=>{try{a.commitStyles();}catch(_){}a.cancel();});
        const half=g.classList.contains('half')&&!el.classList.contains('single');
        const a=g.animate([{left:gr.left+'px',top:gr.top+'px',width:gr.width+'px',rotate:getComputedStyle(g).rotate},{left:r.left+'px',top:r.top+'px',width:(half?r.width/2:r.width)+'px',rotate:'0deg'}],{duration:480,easing:E,fill:'forwards'});
        /* v332: the little spread stands under the landed one at once and the carried one melts off it (both were half-seen a moment — a dip) */a.onfinish=()=>{el.style.opacity='';g.animate([{opacity:1},{opacity:0}],{duration:320,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>{g.remove();res();};};});}
    const pagesOf=sid=>(secs().find(s=>s.id===sid)?.pages||[]).map(p=>p.uid||p.id);
    const photosOf=uid=>{let out=[];secs().forEach(s=>(s.pages||[]).forEach(p=>{if((p.uid||p.id)===uid)out=(p.photos||[]).map(q=>String(q?.id));}));return out;};
    const spreadAt=k=>{const it=items[k];return it?.t==='sp'?info[it.i]:null;};
    // a sheet's other photographs (not on its own spreads) stay where they lie
    const stayOf=uid=>{const mine=new Set(sheetSpreads(uid));return photosOf(uid).filter(id=>!info.some(x=>mine.has(x.i)&&x.pg.some(p=>p&&p.phId===id)));};
    function moveSheet(z,k){const a=spreadAt(k-1),b=spreadAt(k),sid=(b&&b.ch?b:a).sid;const ids=pagesOf(sid);if(!ids.length)return false;
      let at;if(b&&b.ch&&b.sid===sid&&b.tx)at=ids.indexOf(b.tx.pageUid);
      else{/* v318: the spread after the place shows a photograph of a sheet whose words come later (its hero before its episode) — the
           carried sheet goes before that sheet */const bo=b&&b.ch&&b.sid===sid&&!b.tx?b.pg.find(p=>p&&p.owner&&p.t!=='still')?.owner:null,bm=bo?Math.min(...sheetSpreads(bo.pageUid).map(q=>kOf[q])):-1;
        if(bo&&bm>k&&bo.pageUid!==z.uid)at=ids.indexOf(bo.pageUid);
        else{const r=(a&&a.ch&&a.sid===sid)?a:b;const o=r?.tx||r?.own;at=o&&o.sectionId===sid?ids.indexOf(o.pageUid)+1:ids.length;}}
      if(at<1)at=1;/* the chapter's opening sheet stays first */
      const same=z.sec===sid,from=same?ids.indexOf(z.uid):-1;let list=null;
      if(same){if(from<0)return false;list=ids.slice();list.splice(from,1);list.splice(at>from?at-1:at,0,z.uid);}
      const prevUid=same?list[list.indexOf(z.uid)-1]:ids[at-1],moved=same?list.join()!==ids.join():true;
      /* v326: two parts never stand one after another */if(isPartUid(z.uid)){const nextUid=same?list[list.indexOf(z.uid)+1]:ids[at];if(isPartUid(prevUid)||isPartUid(nextUid)){window.OCHERKI_SAY?.('Две части не ставятся подряд — между ними должен быть хотя бы один лист');return false;}}
      // what lies after the place and belongs to the sheet it will follow stays after it: it goes to the carried sheet, just after its
      // opening photograph (the director lays it there, as it lies now)
      const tail=prevUid&&prevUid!==z.uid?[...new Set(items.slice(k).filter(it=>it.t==='sp').flatMap(it=>info[it.i].pg.filter(p=>p&&p.phId&&p.t!=='still'&&p.owner?.pageUid===prevUid&&!(p.t==='text'||p.t==='open')).map(p=>p.phId)))]:[];
      const own=photosOf(z.uid),mine=sheetSpreads(z.uid),firstMine=Math.min(...mine.map(q=>kOf[q]));
      // the carried sheet's own photographs that lie after the place and before its words go on lying there (after its opening)
      const ownAfter=[...new Set(items.slice(k,firstMine>=k?firstMine:k).filter(it=>it.t==='sp').flatMap(it=>info[it.i].pg.filter(p=>p&&p.phId&&p.t!=='still'&&p.owner?.pageUid===z.uid).map(p=>p.phId)))].filter(id=>own.includes(id));
      if(!moved&&!tail.length&&!ownAfter.length)return false;
      const stay=moved?stayOf(z.uid).filter(id=>!ownAfter.includes(id)):[],keepOwn=own.filter(id=>!stay.includes(id));const openId=keepOwn.find(id=>mine.some(q=>info[q].pg.some(p=>p&&p.phId===id)));
      const cmds=[];if(moved){if(same)cmds.push({action:'reorderPages',sectionId:sid,ids:list,keepPhotos:{pageUid:z.uid,stay}});
        else{if(pagesOf(z.sec).length<2&&!secs().some(s=>s.id===z.sec&&s.type==='part')){window.OCHERKI_SAY?.('Это единственный лист главы — глава не может остаться пустой');return false;}cmds.push({action:'movePage',sectionId:z.sec,toSectionId:sid,pageUid:z.uid,toIndex:at,keepPhotos:{pageUid:z.uid,stay}});}}
      // in the order they lie now: what was the sheet before's, then its own; each is marked as put by hand
      const arr=keepOwn.slice();let ti=openId?arr.indexOf(openId)+1:0;const ord=[];items.slice(k).forEach(it=>{if(it.t!=='sp')return;info[it.i].pg.forEach(p=>{if(p&&p.phId&&(tail.includes(p.phId)||ownAfter.includes(p.phId))&&!ord.includes(p.phId))ord.push(p.phId);});});
      ord.forEach(id=>{const i=arr.indexOf(id);if(i>=0){if(i<ti)ti--;arr.splice(i,1);arr.splice(ti,0,id);cmds.push({action:'movePhoto',fromSectionId:z.sec===sid||!moved?z.sec:sid,fromPageUid:z.uid,toSectionId:sid,toPageUid:z.uid,photoId:id,toIndex:ti>i?ti+1:ti});}
        else{arr.splice(ti,0,id);cmds.push({action:'movePhoto',fromSectionId:sid,fromPageUid:prevUid,toSectionId:sid,toPageUid:z.uid,photoId:id,toIndex:ti,noOpen:true});}ti++;});
      /* v333: the sheet's opening carried before its own portrait — the portrait stays after the opening from now on */
      if(same&&!moved){const heroes=new Set(info.flatMap(x=>x.pg.filter(p=>p&&p.t==='hero'&&p.phId).map(p=>p.phId)));ownAfter.filter(id=>heroes.has(id)).forEach(id=>cmds.push({action:'setPhotoProps',photoId:id,props:{heroAfter:true}}));}
      /* v326: a part carried keeps no photographs of the place it left (they were put onto it) */if(isPartUid(z.uid)){const c2=cmds.filter(c=>c.action!=='movePhoto');if(!c2.length)return false;rebuild(c2,{uid:z.uid},null);return true;}
      rebuild(cmds,{uid:z.uid},null);return true;}
    function moveSec(z,k){{const A=spreadAt(k-1),B=spreadAt(k);if(A&&A.ch&&B&&B.ch&&A.sid===B.sid&&!B.open){const u=pagesOf(z.sec)[0];if(u)return moveSheet({...z,what:'sheet',uid:u},k);}}const it=items[k],b=it?.t==='sp'?info[it.i].sid:it?.sec?.id;if(!b)return false;rebuild({action:'moveSection',sectionId:z.sec,beforeId:b},{sec:z.sec},null);return true;}
    function intoEmpty(z,secId){if(z.what!=='sheet')return false;if(pagesOf(z.sec).length<2){window.OCHERKI_SAY?.('Это единственный лист главы — глава не может остаться пустой');return false;}
      rebuild({action:'movePage',sectionId:z.sec,toSectionId:secId,pageUid:z.uid,toIndex:0,keepPhotos:{pageUid:z.uid,stay:stayOf(z.uid)}},{uid:z.uid},null);return true;}
    // where a photograph put before item k goes: before the photograph that spread shows (on that one's sheet); before a sheet's words —
    // at the end of the sheet before it (its photographs are laid just before the next sheet begins); else after the spread before
    // v319: a photograph never goes into a part (it became the part's own picture, joined to it)
    const isPartUid=uid=>!!uid&&secs().some(s=>(s.pages||[]).some(p=>(p.uid||p.id)===uid&&(p.type==='part'||s.type==='part')));
    function photoTarget(k){const T=photoTarget0(k);if(!T||!isPartUid(T.to.pageUid))return T;const b=spreadAt(k);
      if(b&&b.ch&&b.tx&&!isPartUid(b.tx.pageUid)){const list=photosOf(b.tx.pageUid);return {to:b.tx,before:list[0]||null};}return null;}
    function photoTarget0(k){const a=spreadAt(k-1),b=spreadAt(k);
      if(b&&b.ch&&!b.tx){const p=b.pg.find(x=>x&&x.phId&&x.owner&&x.t!=='still');if(p)return {to:p.owner,before:p.phId};}
      if(b&&b.ch&&b.tx&&!b.open){const ids=pagesOf(b.tx.sectionId),q=ids.indexOf(b.tx.pageUid);if(q>0)return {to:{sectionId:b.tx.sectionId,pageUid:ids[q-1]},before:null};}
      if(a&&a.ch){if(!a.tx){const p=[...a.pg].reverse().find(x=>x&&x.phId&&x.owner&&x.t!=='still');if(p){const list=photosOf(p.owner.pageUid),q=list.indexOf(p.phId);return {to:p.owner,before:list[q+1]||null};}}
        const o=a.tx||a.own;if(o)return {to:o,before:null};}
      return null;}
    function movePhotos(z,k){
      /* v333: a portrait carried just before or just after its own sheet's opening — it stands there from now on */
      if(z.hero&&z.ph.length===1){const id=z.ph[0];let o=null;secs().forEach(s=>(s.pages||[]).forEach(p=>{if((p.photos||[]).some(x=>String(x?.id)===id))o={sectionId:s.id,pageUid:p.uid||p.id};}));
        const op=o?sheetSpreads(o.pageUid)[0]:null,b=spreadAt(k),a=spreadAt(k-1);
        if(op!=null&&b&&b.i===op){rebuild({action:'setPhotoProps',photoId:id,props:{heroAfter:false}},{ph:id},null);return true;}
        if(op!=null&&a&&a.i===op){rebuild({action:'setPhotoProps',photoId:id,props:{heroAfter:true}},{ph:id},null);return true;}}
      const T=photoTarget(k);if(!T)return false;const list=photosOf(T.to.pageUid);let idx=T.before?list.indexOf(T.before):list.length;if(idx<0)idx=list.length;
      const ss=secs(),cmds=[];z.ph.forEach((id,q)=>{let from=null;ss.forEach(s=>(s.pages||[]).forEach(p=>{if((p.photos||[]).some(x=>String(x?.id)===id))from={sectionId:s.id,pageUid:p.uid||p.id};}));if(!from)return;
        cmds.push({action:'movePhoto',fromSectionId:from.sectionId,fromPageUid:from.pageUid,toSectionId:T.to.sectionId,toPageUid:T.to.pageUid,photoId:id,toIndex:idx+q});});
      if(!cmds.length)return false;rebuild(cmds,{ph:z.ph[0]},null);return true;}
    // the book laid out anew after a move: the spreads soften a moment, come back, and the carried one stays chosen
    /* v326: what a little spread is about (its sheets and photographs) — it is followed to its new place even when its look changed */
    const anchorOf=i=>{const f=info[i];return f?(f.pg||[]).map(p=>p?(p.owner?.pageUid||'')+':'+(p.phId||''):'').join('|'):'';};
    function snapshot(){const m=new Map();m.byA=new Map();[...grid.children].forEach(t=>{if(!t._sig)return;const r=t.getBoundingClientRect();if(t._a&&!m.byA.has(t._a))m.byA.set(t._a,{x:r.left,y:r.top});
        m.set(t._sig,{x:r.left,y:r.top,w:r.width,h:r.height,l:t._lh??(t.children[0]?.innerHTML||''),r:t._rh??(t.children[1]?.innerHTML||''),single:t.classList.contains('single'),c:t.querySelector('.hy-chn')?.innerHTML||'',e:t.querySelector('em')?.innerHTML||''});});return m;}
    /* v333: the director's advice — he never changes the book himself. What matters (one composition twice running or one apart, a portrait
       without a name) he says on the composition plate and shows «так станет» on the big spread: «сделать» or «оставить как есть»
       (remembered). A smaller thing (a photo without its caption) is a mark in the line of page numbers. */
    const ADV_NO=(()=>{try{return new Set(JSON.parse(localStorage.getItem('oc-adv-no')||'[]'));}catch(_){return new Set();}})();
    const advNoSave=()=>{try{localStorage.setItem('oc-adv-no',JSON.stringify([...ADV_NO].slice(-400)));}catch(_){}};
    let advList=[],advCur=null,advGo=0;
    function review(i0,i1,acc,cheap){const B=BKo(),S=window.__ocherkiSpreads||[],out=acc||[];if(!B?.compositions||!S.length)return out;
      const ph=i=>{const s=S[i];return !!s&&[s.left,s.right].some(p=>p&&(p.photoIndex!=null||(p.photoIndices||[]).length));},full=i=>{const s=S[i];return !!s&&[s.left,s.right].filter(Boolean).every(p=>p.photoIndex!=null||(p.photoIndices||[]).length);};
      const look=i=>{try{return B.shapeNow?.(i)||'';}catch(_){return '';}};const near=(a,b)=>info[a]&&info[b]&&info[a].ch&&info[a].sid===info[b].sid;
      const mine=i=>{try{return (B.own?.(i)||'auto')==='auto';}catch(_){return false;}};/* v333: what the author chose himself is not the director's to advise on */
      const many=i=>{try{return (B.compositions(i)?.list||[]).length>1;}catch(_){return false;}};
      const photosOf=sp=>[sp.left,sp.right].flatMap(p=>!p?[]:p.photoIndex!=null?[p.source?.photos?.[p.photoIndex]]:(p.photoIndices||[]).map(k=>p.source?.photos?.[k])).filter(Boolean);
      for(let i=i0??0;i<Math.min(S.length,i1??S.length);i++){if(!info[i]?.ch)continue;const sp=S[i];
        if(sp.beat==='p01'){const q=photosOf(sp)[0],nm=String(q?.heroName||q?.people||'').trim(),cap=String(q?.caption||'').trim();
          if(q&&!nm&&(!cap||/^фото\b/iu.test(cap)))out.push({i,kind:'hero',major:true,id:String(q.id),key:'hero|'+q.id,text:cap?`Портрет без имени героя — вместо имени под ним стоит «${cap.length>44?cap.slice(0,42)+'…':cap}». Снять отметку «портрет героя», чтобы фото встало обычным?`:'Портрет без имени героя — страница с именем остаётся пустой. Снять отметку «портрет героя», чтобы фото встало обычным?'});}
        if(i>0&&near(i,i-1)&&ph(i)&&many(i)&&mine(i)){let why='';
          if(ph(i-1)&&look(i)&&look(i)===look(i-1))why='два разворота подряд в одной композиции';
          else if(i>=2&&near(i-1,i-2)&&ph(i-2)&&look(i)&&look(i)===look(i-2))why='через разворот снова та же композиция';
          else if(i>=2&&near(i-1,i-2)&&full(i)&&full(i-1)&&full(i-2))why='три больших фото-разворота подряд';
          /* v354: in the background the other compositions are not drawn (each look drew every one of them: 0.7 s a spread on a real book) — whether one fits is seen when the advice is opened */if(why&&(cheap||altFor(i)))out.push({i,kind:'shape',major:true,key:'shape|'+(B.refId?.(i)||i)+'|'+why,text:why});}
        if(ph(i)&&sp.beat!=='p01'){const none=photosOf(sp).filter(q=>!String(q.caption||'').trim()&&q.isDocument!==true);if(none.length)out.push({i,kind:'cap',major:false,id:String(none[0].id),key:'cap|'+none.map(q=>q.id).join(','),text:none.length>1?'Фото на этом развороте без подписей — подпишите, кто на них и когда':'Фото на этом развороте без подписи — подпишите, кто на нём и когда'});}}
      return acc?out:out.filter(x=>!ADV_NO.has(x.key));}
    /* v353: the advice is looked for one spread at a time, in the pauses — it was one long piece (the other compositions of every spread
       drawn at once): «Рукопись» stood deaf to a press for half a second just after it came. A press or a turn waits for nothing now */
    let revTok=0;function reviewSoon(done){const tok=++revTok,out=[];let i=0;const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:400}):f=>setTimeout(f,30);
      const slice=dl=>{if(tok!==revTok||!on)return;if(carryD||pend||cpOpen||turning||settling){setTimeout(()=>idle(slice),250);return;}const S=window.__ocherkiSpreads||[],t0=performance.now();
        do{review(i,i+1,out,true);i++;}while(i<S.length&&performance.now()-t0<8&&(!dl||dl.timeRemaining?.()>4));
        if(i<S.length)idle(slice);else done(out.filter(x=>!ADV_NO.has(x.key)));};idle(slice);}
    const pagesOfTh=i=>thOf(i)?.querySelector('em small')?.textContent?.trim()||'';
    /* v389: a mark that stays as it was is not drawn again — all were taken off and lit anew at every look (the «совет» blinked behind the
       photo card and after each change); only a new one lights up, only a gone one fades */
    /* v395: a mark follows its little spread, not its number — after a sheet went the numbers shifted, the marks stood a moment on
       the wrong spreads, then went out and lit again on the right ones (they jumped and blinked) */
    function markAdv(){const bySig=new Map();[...grid.children].forEach(t=>{if(t._sig&&t.dataset.i!=null)bySig.set(t._sig,+t.dataset.i);});
      advList.forEach(x=>{if(x.sig==null)x.sig=thOf(x.i)?._sig||'';const ni=x.sig?bySig.get(x.sig):undefined;if(ni!=null)x.i=ni;else if(x.sig)x.i=-1;});
      const by=new Map(),wasK=new Map();advList.forEach(x=>{if(x.i>=0)by.set(x.i,(by.get(x.i)||0)+1);});
      grid.querySelectorAll('.hy-adm').forEach(m=>{const th=m.closest('.hy-th');if(th&&th.dataset.i!=null)m.dataset.i=th.dataset.i;const k=by.get(+m.dataset.i),em=thOf(+m.dataset.i)?.querySelector(':scope>em');if(k&&m.dataset.k===String(k)&&m.parentNode===em&&!m.dataset.gone)return;if(m.dataset.gone)return;m.dataset.gone='1';m.classList.remove('on');setTimeout(()=>m.remove(),520);});
      by.forEach((k,i)=>{const t=thOf(i),em=t?.querySelector(':scope>em');if(!em)return;if(em.querySelector(':scope>.hy-adm:not([data-gone])'))return;const m=document.createElement('span');m.className='hy-adm';m.dataset.i=i;m.dataset.k=k;m.innerHTML=`<b>${k}</b>${k===1?'совет':k<5?'совета':'советов'}`;
        /* the little spreads drawn anew (after a change) carry their mark over as it stood — it does not go out and light again */if(markAdv.was?.get(t._sig)===k){m.style.transition='none';m.classList.add('on');em.appendChild(m);void m.offsetWidth;m.style.transition='';}else{em.appendChild(m);requestAnimationFrame(()=>m.classList.add('on'));}});
      by.forEach((k,i)=>{const sg=thOf(i)?._sig;if(sg)wasK.set(sg,k);});markAdv.was=wasK;
      const n=advList.filter(x=>x.kind==='shape').length,kc=plate.querySelector('.hy-kc[data-a="nice"]');if(kc){/* v396: no number on it — its ring breathes in the usual light while it has something to offer, as «так ляжет» does */kc.classList.toggle('hy-has',!!n);}}
    grid.addEventListener('pointerdown',e=>{const m=e.target.closest?.('.hy-adm');if(!m)return;e.stopPropagation();e.preventDefault();const i=+m.dataset.i,x=advList.find(a=>a.i===i&&a.major)||advList.find(a=>a.i===i);if(x)advShow(x);},true);
    const advEl=document.createElement('div');advEl.className='hy-adv';advEl.innerHTML='<p></p><div class="hy-adv-k"><button type="button" class="hy-adv-do">сделать</button><button type="button" class="hy-adv-no">оставить как есть</button></div>';cp.appendChild(advEl);
    const advTag=document.createElement('div');advTag.className='hy-advtag';advTag.textContent='так станет';
    function advHide(restore){if(!advCur)return;const was=advCur;advCur=null;cp.classList.remove('adv');const k=cp.querySelector('.hy-cp-k');if(k&&k.dataset.was){k.textContent=k.dataset.was;delete k.dataset.was;}
      spEl.classList.remove('hy-advpv');advTag.classList.remove('on');if(restore&&was.pv)choose(cur,'after');}
    function altFor(i){const B=BKo(),look=j=>{try{return B.shapeNow?.(j)||'';}catch(_){return '';}};let c=null;try{c=B.compositions(i);}catch(_){}
      const nImg=w=>((w?.full?.left||'')+(w?.full?.right||'')).split('<img').length-1;let base=-1;try{base=nImg(c?.now?B.variant(i,c.now):null);}catch(_){}
      for(const o of (c?.list||[])){if(o.id===c.now)continue;let w=null;try{w=B.variant(i,o.id);}catch(_){}const vs=w?.shape||'';if(vs&&nImg(w)>=base&&vs!==look(i)&&[i-2,i-1,i+1,i+2].every(j=>look(j)!==vs))return {alt:o,v:w};}return null;}
    function advShow(x){if(!on||!x)return;if(cpOpen)cpClose(true);advHide(true);
      if(cur!==x.i){const n0=++advGo;choose(x.i,false);setTimeout(()=>{if(n0===advGo)advShow(x);},900);return;}
      const B=BKo();let alt=null,v=null;
      if(x.kind==='shape'){const f=altFor(x.i);if(!f){/* v354: no other composition fits here after all — the mark goes */advList=advList.filter(a=>a.key!==x.key);markAdv();return;}alt=f.alt;v=f.v;}
      advCur={...x,alt,pv:!!v};const pg=pagesOfTh(x.i);
      advEl.querySelector('p').textContent=x.kind==='shape'?`${x.text[0].toUpperCase()+x.text.slice(1)}${pg?' ('+pg+')':''}. Предлагаю: ${String(alt.label||'').toLowerCase()}.`:x.text;
      advEl.querySelector('.hy-adv-do').textContent=x.kind==='cap'?'подписать':x.kind==='hero'?'снять отметку':'сделать';
      const k=cp.querySelector('.hy-cp-k');if(k&&!k.dataset.was){k.dataset.was=k.textContent;k.textContent='совет режиссёра';}cp.classList.add('adv');
      if(v){[[Lp,v.full.left],[Rp,v.full.right]].forEach(([p,h])=>{p.querySelector('.bk-in').innerHTML=h?`<div class="bk-host">${h}</div>`:'';p.classList.toggle('blank',!h);});spEl.classList.toggle('single',!!v.single);B?.scale?.();
        spEl.classList.add('hy-advpv');if(advTag.parentNode!==spEl)spEl.appendChild(advTag);advTag.textContent='так станет'+(pg?' — '+pg:'');requestAnimationFrame(()=>advTag.classList.add('on'));spEl.animate([{opacity:.5},{opacity:1}],{duration:320,easing:'ease-out'});}}
    advEl.addEventListener('click',e=>{e.stopPropagation();const x=advCur;if(!x)return;
      if(e.target.closest('.hy-adv-no')){ADV_NO.add(x.key);advNoSave();advHide(true);advList=advList.filter(a=>a.key!==x.key);markAdv();return;}
      if(!e.target.closest('.hy-adv-do'))return;const B=BKo();
      if(x.kind==='cap'){advHide(true);/* v392: «подписать» opens the card of the first photo without a caption, its «кто на фото» ready; «готово» opens the next one */
        const ids=String(x.key||'').replace(/^cap\|/,'').split(',').filter(Boolean);if(+x.i!==cur)choose(+x.i,true);
        const unsigned=id=>{const q=phRec(id);return !!q&&!String(q.caption||'').trim();};
        const go=(k,tries=0)=>{while(k<ids.length&&!unsigned(ids[k]))k++;if(k>=ids.length)return false;const c=fsIn.querySelector(`.hy-fc[data-id="${CSS.escape(ids[k])}"]`);
          if(!c){if(tries<20)setTimeout(()=>go(k,tries+1),120);return true;}setTimeout(()=>openPc(c,null,{focus:true,next:()=>{const n=k+1;return go(n);}}),tries?0:360);return true;};
        if(!go(0)){const o=info[x.i]?.pg?.find(p=>p&&p.phId===x.id)?.owner||info[x.i]?.own;if(o)toEditor(o);}return;}
      if(x.kind==='hero'){advHide(false);rebuild({action:'setPhotoFlag',photoId:x.id,key:'portraitHero',value:false},{ph:x.id},()=>send({action:'setPhotoFlag',photoId:x.id,key:'portraitHero',value:true}),null,16000);return;}
      const id=B?.refId?.(x.i),a=x.alt.id;if(!id){advHide(true);return;}const pin=/^hero-/.test(a)?{autoHero:(/^hero-light/.test(a)?'A':'C')+(/-r$/.test(a)?'R':'L')}:{autoLayout:a};const old=B.pinsOf?.([id])||[];
      advHide(false);rebuild({action:'setAutoPins',pins:[{id,...pin}]},{i:x.i},()=>send({action:'setAutoPins',pins:old.length?old:[{id,autoLayout:'',autoHero:''}]}),null,16000);});
    const advSeen=new Set();let advT=0;
    function advise(tries=0){clearTimeout(advT);advT=setTimeout(()=>{if(!on)return;if(carryD||pend||cpOpen||turning||settling){if(tries<12)advise(tries+1);return;}
        if(advCur&&advCur.i!==cur)advHide(false);reviewSoon(list=>{if(!on)return;advList=list;markAdv();if(advCur)return;
        const x=advList.find(a=>a.major&&a.i===cur&&!advSeen.has(a.key));/* only the open spread's own advice comes by itself — the book never turns away from where the author is */if(!x)return;advSeen.add(x.key);advShow(x);});},1600);}
    /* «собрать красиво» — the book as the director would lay it afresh, spread by spread: what was, what will be; the author chooses */
    function niceOpen(){const B=BKo();if(!B?.ideal||pend||!on)return;advHide(true);if(cpOpen)cpClose(true);spEl.classList.add('hy-relay');
      /* v355: while the director looks the whole book through the girl runs in the middle (the screen stood still, dimmed, for seconds);
         she has come before the looking starts and stays a second at least — never a flash */const G0=performance.now();/* over the big spread, not over the keys */{const g=document.querySelector('.bk-girl'),r=spEl.getBoundingClientRect();if(g&&r.width){clearTimeout(g._ocPos);g.style.left=Math.round(r.left+r.width/2)+'px';g.classList.add('over');/* v357: in the vitrine she runs on the spread's top edge: the line right under her puddle (83.9% of the picture) on the edge */{const ih=g.querySelector('img')?.offsetHeight||0;g.style.top=Math.round(VT()&&ih?r.top-(.839-.5)*ih:r.top+r.height/2)+'px';}}}window.__ocherkiGirl?.(true,'Режиссёр смотрит книгу');
      const girlOff=()=>setTimeout(()=>{window.__ocherkiGirl?.(false);const g=document.querySelector('.bk-girl');if(g)g._ocPos=setTimeout(()=>{g.style.left='';g.style.top='';g.classList.remove('over');},600);},Math.max(0,1100-(performance.now()-G0)));
      setTimeout(function look(){/* she is seen before the looking begins */if(performance.now()-G0<520){setTimeout(look,40);return;}let rows=[];try{rows=B.ideal();}catch(_){}
         /* v333: the repeats the gold key counts are in the list too (the fresh lay alone may repeat them) */
         try{const gone=new Set();review(0,undefined,null,true).filter(x=>x.kind==='shape'&&!rows.some(r=>r.i===x.i)).forEach(x=>{const f=altFor(x.i),id=B.refId?.(x.i);if(!f){gone.add(x.i);return;}if(!id)return;const a=f.alt.id;rows.push({i:x.i,id,want:a,pin:/^hero-/.test(a)?{autoHero:(/^hero-light/.test(a)?'A':'C')+(/-r$/.test(a)?'R':'L')}:{autoLayout:a}});});rows.sort((p,q)=>p.i-q.i);/* v355: a mark whose spread has in truth no other look goes now (the count said 2, the director then said «nothing to change») */if(gone.size){for(let q=advList.length-1;q>=0;q--)if(advList[q].kind==='shape'&&gone.has(advList[q].i))advList.splice(q,1);markAdv();}}catch(_){}spEl.classList.remove('hy-relay');girlOff();
        if(!rows.length){window.OCHERKI_SAY?.('Режиссёр доволен: менять нечего — книга собрана красиво');return;}
        const veil=document.createElement('div');veil.className='hy-nice-veil';const box=document.createElement('div');box.className='hy-nice';box.style.setProperty('--s',getComputedStyle(plate).getPropertyValue('--s'));
        const label=(i,id)=>{if(/^hero-/.test(id))return 'Портрет '+(/-r$/.test(id)?'справа':'слева')+', на '+(/light/.test(id)?'светлом':'тёмном');let c=null;try{c=B.compositions(i);}catch(_){}return (c?.list||[]).find(o=>o.id===id)?.label||'Другая композиция';};
        /* v366: each advice says why — the reason the director sees (a repeat of the neighbour's look, three big photo spreads in a row …) */
        const whyOf=(()=>{let rv=[];try{rv=review(0,undefined,null,true);}catch(_){}const lk=i=>{try{return B.shapeNow?.(i)||'';}catch(_){return '';}};
          return r=>{const x=rv.find(a=>a.kind==='shape'&&a.i===r.i);if(x)return 'Сейчас '+x.text+' — так разворот не повторит соседей.';
            if(/^hero-/.test(r.want))return 'Светлые и тёмные развороты будут чередоваться ровнее.';
            const n=lk(r.i);if(n&&(n===lk(r.i-1)||n===lk(r.i+1)))return 'Сейчас так же, как соседний разворот — глава станет разнообразнее.';
            return 'Так композиции в главе чередуются ровнее, без повторов подряд.';};})();
        const w=n=>n%10===1&&n%100!==11?'совет':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'совета':'советов';
        box.innerHTML=`<div class="hy-nice-h">Собрать книгу красиво · ${rows.length} ${w(rows.length)}</div><p class="hy-nice-p">Отметьте, что поменять. Порядок листов не меняется, ваши замки и выбранные вами композиции не трогаю.</p><div class="hy-nice-sc">${rows.map((r,k)=>`<div class="hy-nice-r on" data-k="${k}"><div class="hy-kc hy-nice-ck" role="button" tabindex="0" aria-label="Выбрать">${keyHtml('ok','')}</div><figure>${cpCard('w','',false)}<small>было${pagesOfTh(r.i)?' · '+esc(pagesOfTh(r.i)):''}</small></figure><span class="hy-nice-ar">→</span><figure class="nw">${cpCard('n','',false)}<small>станет</small></figure><span class="hy-nice-t">${esc(label(r.i,r.want))}<i class="hy-nice-why">${esc(whyOf(r))}</i></span></div>`).join('')}</div><div class="hy-nice-k"><button type="button" class="hy-adv-no" data-n="x">отмена</button><button type="button" class="hy-adv-no" data-n="all">применить все</button><button type="button" class="hy-adv-do" data-n="sel">применить выбранные · <b>${rows.length}</b></button></div>`;
        /* v356: the window lies above the whole workshop (frame, keys, the window's light) — never under the frame's light; the veil blurs all of it */const topL=document.createElement('div');topL.className='rk-hy hy-nice-top';topL.append(veil,box);document.body.appendChild(topL);requestAnimationFrame(()=>{veil.classList.add('on');box.classList.add('on');});
        const sc=box.querySelector('.hy-nice-sc'),fade=()=>{sc.classList.toggle('more',sc.scrollTop+sc.clientHeight<sc.scrollHeight-4);sc.classList.toggle('less',sc.scrollTop>4);};sc.addEventListener('scroll',fade,{passive:true});setTimeout(fade,60);
        /* the little spreads are drawn one after another (each «станет» is the spread laid with that composition) */
        let q=0;const fill=()=>{if(!box.isConnected||q>=rows.length){B.scale?.();return;}const r=rows[q],row=box.querySelector(`.hy-nice-r[data-k="${q}"]`);q++;
          try{let now=null;try{now=B.compositions(r.i)?.now;}catch(_){}const a=now?B.variant(r.i,now):null,b=B.variant(r.i,r.want),[cw,cn]=row.querySelectorAll('.hy-cv');if(a)cpMini(cw,a.mini,true);if(b)cpMini(cn,b.mini,true);}catch(_){}
          B.scale?.();setTimeout(fill,30);};setTimeout(fill,40);
        const count=()=>{const n=box.querySelectorAll('.hy-nice-r.on').length;box.querySelector('[data-n="sel"] b').textContent=n;box.querySelector('[data-n="sel"]').disabled=!n;};
        const close=()=>{veil.classList.remove('on');box.classList.remove('on');setTimeout(()=>{topL.remove();},340);};
        veil.addEventListener('click',close);
        box.addEventListener('click',e=>{const ck=e.target.closest('.hy-nice-ck');if(ck){ck.closest('.hy-nice-r').classList.toggle('on');count();return;}
          const b=e.target.closest('[data-n]');if(!b||b.disabled)return;if(b.dataset.n==='x')return close();
          const pick=b.dataset.n==='all'?rows:rows.filter((r,k)=>box.querySelector(`.hy-nice-r[data-k="${k}"]`)?.classList.contains('on'));if(!pick.length)return;close();
          const ids=pick.map(r=>r.id),old=B.pinsOf?.(ids)||[];const back=ids.map(id=>old.find(o=>o.id===id)||{id,autoLayout:'',autoHero:''});
          rebuild({action:'setAutoPins',pins:pick.map(r=>({id:r.id,...r.pin}))},{i:cur},null);
          offerUndo('Собрано красиво',()=>{send({action:'setAutoPins',pins:back});pend={keep:{i:cur},t0:performance.now(),old:snapshot()};busyShow();send({action:'requestState'});},16000);});},60);}
    function rebuild(cmd,keep,undo,g,ms){pend={keep,t0:performance.now(),old:snapshot(),g};advise();busyShow();(Array.isArray(cmd)?cmd:[cmd]).forEach(c=>send(c));send({action:'requestState'});
      if(undo)offerUndo('Перенесено',()=>{undo();pend={keep,t0:performance.now(),old:snapshot()};busyShow();send({action:'requestState'});},ms);
      clearTimeout(rebuild.t);rebuild.t=setTimeout(()=>{if(pend)relaid();},1800);}
    // v318: the book laid anew — no veil and no blank: each little spread goes from where it stood to its new place, the carried one
    // settles into its own (it waited there), the new ones come up softly
    /* v328: while the director re-lays the book, the big spread dims softly and the boy with the kite stands on the plate (only if it takes longer than a moment) */
    let busyT=0;function busyShow(){clearTimeout(busyT);busyT=setTimeout(()=>{if(!pend||!on)return;spEl.classList.add('hy-relay');/* v329: the thinking is seen where the eye is — three dots on the open spread and its little one */[spEl,thOf(cur)].forEach(h=>{if(!h||h.querySelector(':scope>.hy-dots'))return;const d=document.createElement('i');d.className='hy-dots hy-thread';d.innerHTML='';h.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));});if(!cpOpen)kitePlace(true);busyHide.k=1;},160);}
    function busyHide(){clearTimeout(busyT);document.querySelectorAll('.rk-hy .hy-dots').forEach(d=>{d.classList.remove('on');setTimeout(()=>d.remove(),350);});document.querySelectorAll('.hy-relay').forEach(x=>x.classList.remove('hy-relay'));const k0=busyHide.k;busyHide.k=0;if(k0)kitePlace(false);}
    /* v329: the sheets are seen in «Рукопись»: under the little spreads of one sheet a thin band of one tone, its name under the first of them;
       pointing at a spread lights all the spreads of its sheet */
    function sheetName(o){if(!o)return '';const sc=secs().find(x=>x.id===o.sectionId),pages=sc?.pages||[],k=pages.findIndex(q=>(q.uid||q.id)===o.pageUid),g=pages[k];if(!g)return '';
      const cut=t=>{t=String(t||'').replace(/^\s*(Эпизод|Глава)\s*\d+[.:]?\s*/iu,'').replace(/^["«]|["»]$/g,'').trim();return t.length>26?t.slice(0,25).trim()+'…':t;};
      if(g.type==='part')return 'Часть'+(cut(g.title)&&cut(g.title)!=='Часть'?' · '+cut(g.title):'');if(g.type==='document'||g.bookRole==='document')return 'Документ';
      const ep=cut(g.episode)||(g.isEpisodeStart?cut(g.title):'');if(ep&&ep!=='Новый эпизод')return (k===0?'':'Эп. · ')+ep;return k===0?'Начало главы':'Лист '+(k+1);}
    function sheetMarks(){if(!on)return;let prev=null,tone=0;[...grid.children].forEach(t=>{const i=t.dataset.i;if(i==null||t.classList.contains('hy-empty'))return;const x=info[+i],key=x?.ch&&x.own?.pageUid?x.own.pageUid:'';
        /* v330: no coloured bands under the little spreads; the sheet's name stands in the line of its page numbers (it stood under them, over the next row) */
        t.querySelector(':scope>.hy-shb')?.remove();t.querySelector(':scope>.hy-shn')?.remove();const em=t.querySelector(':scope>em');
        if(!key){em?.querySelector('.hy-shn')?.remove();delete t.dataset.sh;prev=null;return;}
        const first=key!==prev;prev=key;t.dataset.sh=key;
        let nm=em?.querySelector('.hy-shn');const tx=first&&!t.querySelector('.hy-chn')?.textContent?sheetName(x.own):'';if(tx&&em){if(!nm){nm=document.createElement('span');nm.className='hy-shn';em.querySelector('small')?.after(nm);}if(nm.textContent!==' · '+tx)nm.textContent=' · '+tx;}else nm?.remove();});}
    grid.addEventListener('pointerover',e=>{const t=e.target.closest('.hy-th');const k=t?.dataset.sh||'';if(k===sheetMarks.lit)return;sheetMarks.lit=k;grid.querySelectorAll('.hy-same').forEach(x=>x.classList.remove('hy-same'));if(k)grid.querySelectorAll(`.hy-th[data-sh="${CSS.escape(k)}"]`).forEach(x=>x.classList.add('hy-same'));});
    grid.addEventListener('pointerleave',()=>{sheetMarks.lit='';grid.querySelectorAll('.hy-same').forEach(x=>x.classList.remove('hy-same'));});
    /* v329: the place a carried photo would take on the big spread is framed clearly (the outline under the book's leaves was hardly seen) */
    const bigTg=document.createElement('div');bigTg.className='hy-bigtg';bigTg.innerHTML='<b></b>';document.body.appendChild(bigTg);
    (function watchTg(){requestAnimationFrame(watchTg);const carrying=document.documentElement.classList.contains('hy-carry');if(!carrying||!on){if(bigTg.classList.contains('on')){bigTg.classList.remove('on');document.documentElement.classList.remove('hy-bigon');}return;}
      const im=spEl.querySelector('img.hy-slot'),pg=spEl.querySelector(':scope>.hy-tgt,:scope>.sw0,:scope>.sw1');const t=im||pg;document.documentElement.classList.toggle('hy-bigon',!!t);if(!t){bigTg.classList.remove('on');return;}
      const r=t.getBoundingClientRect();Object.assign(bigTg.style,{left:r.left-3+'px',top:r.top-3+'px',width:r.width+6+'px',height:r.height+6+'px'});const w=im?'заменит это фото':'встанет на эту страницу';const b=bigTg.firstChild;if(b.textContent!==w)b.textContent=w;bigTg.classList.add('on');})();
    function relaid(){if(!pend)return;busyHide();if(settling){setTimeout(relaid,90);return;}const {keep,g}=pend;const old0=pend.g?pend.old:null;pend=null;setTimeout(()=>{/* v392: where the little spreads stand is read now, just before they are laid — read when the book answered, they had only begun to part round the new card and every one moved twice */const old=old0||snapshot();parted=-2;
        /* v319: the old little spreads stay over the new ones a moment and fade — what is the same does not blink, what changed changes softly */
        const cl=grid.cloneNode(false);cl.style.pointerEvents='none';cl.classList.add('hy-was');grid.after(cl);
        build(old,cl);
        /* v390: the old look stays whole over the new until the new one's pictures are ready, then melts away — the new little spreads
           stand at full strength under it (both fading at once let the table show through: the neighbours blinked) */
        const melt=[];const meltAway=()=>{const ims=[];melt.forEach(t=>t.querySelectorAll('img').forEach(i=>ims.push(i.decode?i.decode().catch(()=>{}):0)));
          Promise.race([Promise.all(ims),new Promise(r=>setTimeout(r,260))]).then(()=>{if(!cl.isConnected)return;cl.animate([{opacity:1},{opacity:0}],{duration:460,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>cl.remove();});};
        const leftR=[...cl.children].map(x=>x.getBoundingClientRect());let ix=-1;const nearOld=r=>{let best=-1,bd=1e9;leftR.forEach((q,j)=>{if(cl.children[j]?._went)return;const d=Math.hypot(q.left-r.left,q.top-r.top);if(d<bd){bd=d;best=j;}});return bd<Math.max(r.width,r.height)*2.6?best:-1;};const under=r=>leftR.some(q=>Math.min(q.right,r.right)-Math.max(q.left,r.left)>r.width*.4&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>r.height*.4);let k=cur;
        let fresh=null;if(keep?.fresh){const nu=[];secs().forEach(x=>(x.pages||[]).forEach(p=>{const u=p.uid||p.id;if(!keep.fresh.has(u))nu.push({u,sid:x.id});}));fresh=nu[0]||null;
          if(fresh){const sp=sheetSpreads(fresh.u);const elx=sp.length?thOf(sp[0]):grid.querySelector(`.hy-blank[data-b="${CSS.escape(fresh.u)}"]`)||grid.querySelector(`.hy-empty[data-e="${CSS.escape(fresh.sid)}"]`);if(sp.length)k=sp[0];
            if(elx){elx._quiet=true;landIn(elx);elx.classList.add('hy-new');setTimeout(()=>elx.classList.remove('hy-new'),3200);const q=[...grid.children].indexOf(elx),sl=slotOf(q);if(sl.y-goal<0||sl.y+geo.th+40-goal>geo.bot-geo.top)scrollTo_(sl.y-geo.rh*.6);}}}
        if(keep?.uid){const s=sheetSpreads(keep.uid);if(s.length)k=s[0];}else if(keep?.ph){const f=info.find(x=>x.pg.some(p=>p&&p.phId===keep.ph));if(f)k=f.i;}else if(keep?.sec){const f=info.find(x=>x.sid===keep.sec);if(f)k=f.i;}
        const target=thOf(k),E='cubic-bezier(.22,.75,.25,1)';
        const chg=[];[...grid.children].forEach((t,q)=>{const o=old?.get(t._sig),r=t.getBoundingClientRect();if(!o&&t._sig&&t.dataset.i!=null&&!t.classList.contains('hy-empty'))chg.push(t);
          if(o&&!(g&&t===target)){const dx=o.x-r.left,dy=o.y-r.top;if(Math.abs(dx)+Math.abs(dy)>1)t.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:620,easing:E});}
          else if((t!==target||!g)&&!t._quiet){const oa=t._a&&old?.byA?.get(t._a);
            if(oa){const dx=oa.x-r.left,dy=oa.y-r.top;t.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:620,easing:E});melt.push(t);
              const gh=[...cl.children].find(x=>x._a===t._a);if(gh&&!gh._went){gh._went=true;gh.animate([{transform:'none'},{transform:`translate(${-dx}px,${-dy}px)`}],{duration:620,easing:E,fill:'forwards'});}}
            else if(under(r))melt.push(t);
            /* v390: a changed little spread that moved to the next place: its old look glides there with it and melts off it (the old
               one faded at its old place while the new one came up out of nothing at the next: it looked like a blink) */
            else if((ix=nearOld(r))>=0){const q=leftR[ix],gh=cl.children[ix];gh._went=true;const dx=q.left-r.left,dy=q.top-r.top;
              t.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:620,easing:E});gh.animate([{transform:'none'},{transform:`translate(${-dx}px,${-dy}px)`}],{duration:620,easing:E,fill:'forwards'});melt.push(t);}/* the old one at its place melts off it */
            else t.animate([{opacity:0},{opacity:1}],{duration:460,easing:'ease-in-out',fill:'backwards'});}t._quiet=false;});
        /* the changed ones are drawn now, before the old look melts off them (they were filled a slice later: an empty frame) */melt.forEach(t=>{const i=+t.dataset.i;t.style.transition='none';if(Number.isInteger(i))fillThumb(i);t.getAnimations().forEach(a=>{if(window.CSSTransition&&a instanceof CSSTransition&&/opacity|all/.test(a.transitionProperty))a.finish();});});void grid.offsetWidth;melt.forEach(t=>{t.style.transition='';});meltAway();
        /* v329: what the change touched glows softly a moment (what only moved along does not) — v396: its neon ring lights and fades softly */if(chg.length&&chg.length<grid.children.length*.6)setTimeout(()=>{chg.forEach(t=>t.classList.add('hy-here'));setTimeout(()=>chg.forEach(t=>t.classList.remove('hy-here')),2000);},560);
        setTimeout(sheetMarks,700);
        if(g&&target){const r=target.getBoundingClientRect(),gr=g.getBoundingClientRect();g.getAnimations().forEach(a=>{try{a.commitStyles();}catch(_){}a.cancel();});
          const sx=gr.width/r.width;g.animate([{left:gr.left+'px',top:gr.top+'px',width:gr.width+'px',opacity:1},{left:r.left+(g.classList.contains('half')&&!target.classList.contains('single')?0:0)+'px',top:r.top+'px',width:(g.classList.contains('half')?r.width/2:r.width)+'px',opacity:.9,offset:.8},{left:r.left+'px',top:r.top+'px',width:r.width+'px',opacity:0}],{duration:560,easing:E,fill:'forwards'}).onfinish=()=>g.remove();
          target.animate([{opacity:0},{opacity:0,offset:.45},{opacity:1}],{duration:560,easing:'ease-out'});}
        else g?.remove();
        {const fd=spVeil();choose(k,'after');fd();}},30);}
    // ——— coming and going
    // the rows come in one after another — from the right when the book was open (it goes off to the left), else rising softly
    function arrive(fromBook,fromStacks){/* v355: back from the book — the little spread the book was open at rises a little and settles back once the camera has landed (a
       frame alone was hardly seen, on the dark table above all) */if(fromBook){const t0=performance.now();(function wait(){if(!on)return;if(window.OC_CAM?.flying?.()&&performance.now()-t0<5000){setTimeout(wait,60);return;}setTimeout(()=>{const t=grid.querySelector('.hy-th.cur');if(!t||!on)return;t.style.zIndex='6';const a=t.animate([{scale:'1'},{scale:'1.1',offset:.42},{scale:'1'}],{duration:1300,easing:'cubic-bezier(.45,.05,.55,.95)'});a.finished.then(()=>{t.style.zIndex='';},()=>{t.style.zIndex='';});},180);})();}/* v354: the director looks round once «Рукопись» has come (its marks came only by chance, with a second laying-out of the book that is gone now) */advise();/* v340: the tray with the little spreads, the row under the spread once the spread has come */{const pre0=arrive.pre;setTimeout(()=>{if(on)el.classList.add('hy-tron');},fromStacks?300:pre0?0:380);setTimeout(()=>{if(on)el.classList.add('hy-vron');},fromStacks?900:pre0?900:1240);}const kids=[...grid.children];ring.style.visibility='hidden';setTimeout(()=>{ring.style.visibility='';ringSync(true);ring.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-out'});},1500);[plate,grid,fs,cp,spEl,cap,openB,lfL,lfR].forEach(x=>x.style.visibility='');
      if(fromStacks){kids.forEach((t,k)=>{const it=items[k],x=it?.t==='sp'?info[it.i]:null,g=fromStacks(x?.sid||'',x?.i);if(!g){t.animate([{opacity:0},{opacity:1}],{duration:500,delay:300,easing:'ease-out',fill:'backwards'});return;}
          const r=t.getBoundingClientRect(),dx=g.left+g.width/2-(r.left+r.width/2),dy=g.top+g.height/2-(r.top+r.height/2),s=Math.min(1,g.width/r.width);
          t.animate([{transform:`translate(${dx}px,${dy}px) scale(${s})`,opacity:0},{opacity:1,offset:.25},{transform:'none',opacity:1}],{duration:720,delay:Math.min(k,24)*18,easing:'cubic-bezier(.22,.7,.3,1)',fill:'backwards'});});
        right.animate([{opacity:0},{opacity:1}],{duration:560,delay:420,easing:'ease-out',fill:'backwards'});return;}
      // v320: the plate comes down from under the bar; then the little spreads come out from under it one after another, each to
      // its place, and the big spread slides out from under it to the right
      const PR=plate.getBoundingClientRect(),P={x:PR.left+PR.width/2,y:PR.top+PR.height*.45},L=left.getBoundingClientRect(),E='cubic-bezier(.22,.75,.25,1)';let n0=0;
      const pre=arrive.pre;arrive.pre=false;if(!pre)plateMove(false,0,460);
      left.style.webkitMaskImage='none';left.style.maskImage='none';left.style.overflow='visible';/* v324: open at the sides only (the rows scrolled away above showed over the bar) */left.style.clipPath='inset(0 -3000px 0 -3000px)';
      /* v325: each little spread carries its own share of the faded edge rows from the first frame (they showed full, then faded) */
      arrKids=kids;kidMasks();
      setTimeout(()=>{arrKids=null;left.style.overflow='';left.style.clipPath='';paintScroll();kids.forEach(t=>{if(!t.dataset.am)return;delete t.dataset.am;const had=!!t.style.maskImage;t.style.webkitMaskImage='';t.style.maskImage='';if(!had)return;/* v327: what the mask hid (the number under it, its shadow) comes up softly */const em=t.querySelector('em');em?.animate([{opacity:0},{opacity:1}],{duration:700,easing:'ease-out'});t.animate([{boxShadow:'none'},{}],{duration:700,easing:'ease-out'});});},1700);
      kids.forEach((t,k)=>{const r=t.getBoundingClientRect();if(r.bottom<L.top-10||r.top>L.bottom+10)return;const dx=P.x-(r.left+r.width/2),dy=P.y-(r.top+r.height/2),rot=((k*53)%7-3)*1.2,q=n0++;
        t.animate([{transform:`translate(${dx}px,${dy}px) rotate(${rot}deg) scale(.32)`,opacity:0},{opacity:1,offset:.18},{transform:'none',opacity:1}],{duration:760,delay:(pre?60:380)+q*40,easing:E,fill:'backwards'});});
      const R2=spEl.getBoundingClientRect(),sdx=P.x-(R2.left+R2.width/2),sdy=P.y-(R2.top+R2.height/2);
      if(pre){const tx=P.x-R2.left-R2.width*.3;spEl.animate([{transform:`translateX(${tx}px) scale(.55)`,opacity:0},{opacity:1,offset:.25},{transform:'none',opacity:1}],{duration:820,delay:80,easing:E,fill:'backwards'});}
      else spEl.animate([{transform:`translate(${sdx}px,${sdy}px) scale(.16)`,opacity:0},{opacity:1,offset:.2},{transform:'none',opacity:1}],{duration:820,delay:420,easing:E,fill:'backwards'});
      [cap,openB,lfL,lfR].forEach(x=>{/* v327: what was faded out when leaving stays faded no more (the arrows showed and went) */x.getAnimations().forEach(a=>a.cancel());if(x===lfL||x===lfR){const dx=x===lfL?46:-46;x.animate([{opacity:0,translate:`${dx}px 0`},{opacity:0,translate:`${dx}px 0`,offset:.55},{opacity:1,translate:'0 0'}],{duration:1500,delay:300,easing:'cubic-bezier(.22,.75,.25,1)',fill:'backwards'});return;}x.animate([{opacity:0},{opacity:0,offset:.6},{opacity:1}],{duration:1100,delay:200,easing:'ease-out',fill:'backwards'});});
      if(!pre){fs.animate([{transform:'translateY(40px)',opacity:0},{transform:'none',opacity:1}],{duration:700,delay:700,easing:E,fill:'backwards'});
      cp.animate([{transform:'translateY(-30px)',opacity:0},{transform:'none',opacity:1}],{duration:700,delay:620,easing:E,fill:'backwards'});}frameOn();setTimeout(hintNext,2600);}
    // v320: the plate goes up under the bar (up) or comes down from under it — its part above the bar's lower edge is never seen
    function plateMove(up,delay,dur){const PR=plate.getBoundingClientRect(),barB=desk.bar?desk.bar.bottom:110,g=Math.max(0,PR.top-barB),dy=PR.height+g+6,e=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,F=[];
      for(let i=0;i<=12;i++){const k=e(i/12),sft=(up?k:1-k)*dy;F.push({transform:`translateY(${-sft}px)`,clipPath:`inset(${Math.max(0,sft-g).toFixed(1)}px -30px -30px -30px)`});}
      return plate.animate(F,{duration:dur,delay,easing:'linear',fill:up?'forwards':'backwards'});}
    /* v395: «я здесь» — as the curtains part onto the Рукопись, the chosen little spread lights in bordo and melts back to the usual neon */
    addEventListener('vt-drape-open',()=>{if(!on)return;const t=thOf(cur);if(!t)return;t.classList.add('hy-here');setTimeout(()=>t.classList.remove('hy-here'),2600);});
    function show(focusUid,how){clearTimeout(hide.gc);const was=on;on=true;/* v347: the column of little spreads keeps to its frame again (going into all the chapters left it open: the rows ran out over the mats until another way back closed it) */if(!arrKids){left.style.overflow='';left.style.clipPath='';}if(!was)[cap,openB,lfL,lfR].forEach(x=>x.getAnimations().forEach(a=>a.cancel()));/* v321: nothing of it is seen before it comes (the plate showed, went, and came again; the rows stood up by the keys) */if(!was)[plate,grid,fs,cp,spEl,cap,openB,lfL,lfR].forEach(x=>x.style.visibility='hidden');el.classList.add('on');measure();
      const early=!was&&typeof how!=='function'&&!(H.classList.contains('bk-on')||H.classList.contains('bk-closing')||how==='book');if(early)comeEarly();
      const fromBook=!was&&(H.classList.contains('bk-on')||H.classList.contains('bk-closing')||how==='book');
      const go=()=>{if(!on)return;build();/* v329: the book not laid out yet (its fonts still coming) — try again shortly (the Рукопись stayed empty, «пока пусто») */if(!n&&secs().some(x=>x.type==='chapter'&&(x.pages||[]).some(q=>String(q.text||'').trim()||(q.photos||[]).length))&&(go.t=(go.t||0)+1)<25){setTimeout(go,600);return;}go.t=0;let k=0;if(focusUid){const s=sheetSpreads(focusUid);if(s.length)k=s[0];else{/* v324: any sheet — the title, the dedication, a part — is found too (from the title page the Рукопись opened on the cover) */const sec=secs().find(x=>(x.pages||[]).some(q=>(q.uid||q.id)===focusUid));const f=info.find(x=>x.pg.some(p=>p&&p.owner?.pageUid===focusUid))||(sec?info.find(x=>x.pg.some(p=>p&&p.sid===sec.id&&p.kind===sec.type)):null)||info.find(x=>x.pg.some(p=>p&&p.any?.pageUid===focusUid))||(sec?info.find(x=>x.pg.some(p=>p&&p.sid===sec.id)):null);if(f)k=f.i;/* v346: the sheet not in the laid-out book yet (it was just chosen in the editor) — look again shortly, not open on the cover */else if((go.f=(go.f||0)+1)<8){setTimeout(go,250);return;}}}else if(view?.key){const f=info.find(x=>x.sid===view.key);if(f)k=f.i;}go.f=0;
        /* v329: back from the book — the spread the book was open at (it opened the sheet's first spread, an old one) */if(fromBook&&Number.isInteger(window.__ocherkiBookAt)&&window.__ocherkiBookAt<n){k=window.__ocherkiBookAt;}window.__ocherkiBookAt=null;
        if(typeof how==='number')k=how;choose(k,false);shownK=k;const s=slotOf(kOf[k]??0);off=goal=Math.max(0,Math.min(offMax,s.y-geo.rh));paintScroll();
        if(!was)arrive(fromBook,typeof how==='function'?how:null);
        let seen=false;try{seen=localStorage.getItem('ocherkiHySeen2')==='1';localStorage.setItem('ocherkiHySeen2','1');}catch(_){}if(!seen)setTimeout(()=>window.OCHERKI_SAY?.('Наведите на миниатюру: слева — левая страница, по центру — разворот, справа — правая. Перетащите между другими — они раздвинутся; на фото — поменяются местами. Двойной щелчок — открыть в редакторе'),1300);};
      /* v355: the laying-out a moment later, in a task of its own — the screen is drawn between (the pendulum went on; in one task with the
         measuring all stood still a quarter of a second) */if(early)setTimeout(go,880);else if(BKo()?.fresh?.())setTimeout(go,0);else{left.style.opacity=0;right.style.opacity=0;setTimeout(()=>{left.style.opacity='';right.style.opacity='';go();},was?0:420);}}
    // v323: from the editor — the plate comes down from under the bar at once, then the two plates slide out from under it to the
    // right; the little spreads and the big one follow once the book is read (nothing waits on an empty desk)
    function comeEarly(){/* v340: the rows' tray comes as a plate does */setTimeout(()=>{if(on)el.classList.add('hy-tron');},620);plate.style.visibility='';/* v324: slower — the plate comes down softly, then the plates slide out from under it */plateMove(false,60,820);arrive.pre=true;const PR=plate.getBoundingClientRect(),cx=PR.left+PR.width/2,E='cubic-bezier(.22,.75,.25,1)';
      [[cp,620],[fs,720]].forEach(([x,dl])=>{x.style.visibility='';const r=x.getBoundingClientRect(),tx=cx-r.left-r.width*.25;
        x.animate([{transform:`translateX(${tx}px) scaleX(.5)`,opacity:0},{opacity:1,offset:.22},{transform:'none',opacity:1}],{duration:820,delay:dl,easing:E,fill:'backwards'});});
      /* v324: while the book is read the boy with the kite stands on the compositions' plate */kiteLoad=true;fillDone=false;setTimeout(()=>{if(on&&kiteLoad&&!fillDone&&!cpOpen){kitePlace(true);kiteAt=performance.now();}},1250);}
    function hide(ms){el.classList.remove('hy-tron','hy-vron');if(!on)return;on=false;try{lockClear();}catch(_){}try{carryClean();}catch(_){}clearTimeout(fillT);ms=ms||420;unpart();if(!sliding&&!gathered)[left,right,plate,fs,cp].forEach(x=>{try{x.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-in',fill:'forwards'});}catch(_){}});
      setTimeout(()=>{if(on)return;el.classList.remove('on');closePc();cpClose(true);kite.classList.remove('on');if(hintEl){hintEl.remove();hintEl=null;}[left,right,plate,fs,cp,spEl,cap,openB,...grid.children].forEach(x=>x.getAnimations().forEach(a=>a.cancel()));/* v342: the little spreads stay (hidden) for a while: back within a minute and a half nothing is drawn again — the build takes the same nodes */clearTimeout(hide.gc);hide.gc=setTimeout(()=>{if(!on)grid.innerHTML='';},90000);/* v325: nothing of it stays held while the editor works (it went slow after «Рукопись») */fsIn.innerHTML='';fsSig='';fsFly.clear();[Lp,Rp].forEach(p=>{const i=p.querySelector('.bk-in');if(i)i.innerHTML='';});document.querySelectorAll('.hy-xfly,.bq-curl.hy-curl').forEach(x=>x.remove());sliding=false;gathered=false;},ms+30);}
    // on the way to the book: the little spreads come together into the big one (as a book is gathered), then it goes off to the left
    // v318: to the editor and to the book alike — the little spreads and the big one come together into one pile, as a book, and it
    // goes up under the bar
    // v320: to the editor and to the book alike — the little spreads, one after another, and the big spread fly in under the plate;
    // then the plate goes up under the bar
    let gathered=false;function gather(){el.classList.remove('hy-tron','hy-vron');if(!on)return 0;if(gathered)return 0;gathered=true;/* v331: the lock marks and plates go at once with the leaving */try{lockClear();carryClean();}catch(_){}ring.style.opacity='0';ring.style.visibility='hidden';const PR=plate.getBoundingClientRect(),P={x:PR.left+PR.width/2,y:PR.top+PR.height*.45},L=left.getBoundingClientRect(),E='cubic-bezier(.5,.05,.35,1)';
      const kids=[...grid.children].filter(t=>{const r=t.getBoundingClientRect();if(r.bottom<L.top-10||r.top>L.bottom+10){t.style.opacity=0;return false;}return true;});
      {const f=Math.round(geo.rh*.75),ft=Math.min(f,off),fb=Math.min(f,offMax-off),H=L.height;kids.forEach(t=>{const r=t.getBoundingClientRect(),y0=r.top-L.top;if(y0>=ft&&y0+r.height<=H-fb)return;const m=`linear-gradient(to bottom,transparent ${(-y0).toFixed(1)}px,#000 ${(ft-y0).toFixed(1)}px,#000 ${(H-fb-y0).toFixed(1)}px,transparent ${(H-y0).toFixed(1)}px)`;t.style.webkitMaskImage=m;t.style.maskImage=m;});}
      left.style.webkitMaskImage='none';left.style.maskImage='none';left.style.overflow='visible';/* v324: open at the sides only (the rows scrolled away above showed over the bar) */left.style.clipPath='inset(0 -3000px 0 -3000px)';right.style.overflow='visible';
      let T=0;kids.forEach((t,q)=>{const r=t.getBoundingClientRect(),dx=P.x-(r.left+r.width/2),dy=P.y-(r.top+r.height/2),rot=((q*53)%7-3)*1.2,delay=Math.min(q,16)*22;
        t.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px) rotate(${rot}deg) scale(.32)`,opacity:1,offset:.88},{transform:`translate(${dx}px,${dy}px) rotate(${rot}deg) scale(.3)`,opacity:0}],{duration:600,delay,easing:E,fill:'forwards'});T=Math.max(T,delay+600);});
      const R2=spEl.getBoundingClientRect(),sdx=P.x-(R2.left+R2.width/2),sdy=P.y-(R2.top+R2.height/2);
      spEl.animate([{transform:'none',opacity:1},{transform:`translate(${sdx}px,${sdy}px) scale(.16)`,opacity:1,offset:.88},{transform:`translate(${sdx}px,${sdy}px) scale(.15)`,opacity:0}],{duration:640,delay:40,easing:E,fill:'forwards'});
      [cap,openB,lfL,lfR].forEach(x=>{x.getAnimations().forEach(a=>a.cancel());x.animate([{opacity:getComputedStyle(x).opacity},{opacity:0}],{duration:240,fill:'forwards'});});fs.animate([{transform:'none',opacity:1},{transform:'translateY(40px)',opacity:0}],{duration:420,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'});cp.animate([{transform:'none',opacity:1},{transform:'translateY(-30px)',opacity:0}],{duration:380,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'});kite.classList.remove('on');if(hintEl)hintEl.animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'});if(pc)closePc(true);
      const up=Math.max(T,680)-80;plateMove(true,up,420);
      setTimeout(()=>{left.style.overflow='';left.style.clipPath='';right.style.overflow='';},up+1400);
      return Math.min(up+420,1100);}
    // v320: to the book the same way as to the editor — everything goes in under the plate, and the plate up under the bar
    function slide(ms){el.classList.remove('hy-tron','hy-vron');if(!on||gathered)return 0;sliding=true;return gather();}
    // into all the chapters: each little spread flies into its chapter's stack (the stacks' places are given)
    function toStacks(rectOf,ms){el.classList.remove('hy-tron','hy-vron');if(!on)return;gathered=true;const kids=[...grid.children],L=left.getBoundingClientRect();
      kids.forEach((t,k)=>{const it=items[k],x=it?.t==='sp'?info[it.i]:null,g=rectOf(x?.sid||(it?.sec?.id)||'',x?.i),r=t.getBoundingClientRect();if(!g||r.bottom<L.top-20||r.top>L.bottom+20){t.animate([{opacity:1},{opacity:0}],{duration:300,easing:'ease-in',fill:'forwards'});return;}
        const dx=g.left+g.width/2-(r.left+r.width/2),dy=g.top+g.height/2-(r.top+r.height/2),s=Math.min(1,g.width/r.width);
        t.animate([{transform:'none',opacity:1},{opacity:1,offset:.75},{transform:`translate(${dx}px,${dy}px) scale(${s})`,opacity:0}],{duration:ms||680,delay:Math.min(k,24)*14,easing:'cubic-bezier(.45,.05,.3,1)',fill:'forwards'});});
      left.style.webkitMaskImage='none';left.style.maskImage='none';left.style.overflow='visible';right.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in',fill:'forwards'});plate.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in',fill:'forwards'});fs.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in',fill:'forwards'});cp.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in',fill:'forwards'});kite.classList.remove('on');if(hintEl)hintEl.animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'});}
    addEventListener('message',e=>{const d=e.data||{};if(d.type==='OCHERKI_STRUCTURE_STATE'&&pend){clearTimeout(relaid.t);relaid.t=setTimeout(relaid,80);}});
    addEventListener('resize',()=>{if(on){measure();layout();lightBig();}});
    addEventListener('keydown',e=>{if(!on||carryD||pc||/^(INPUT|TEXTAREA)$/.test(e.target?.tagName||''))return;if(e.key==='ArrowRight')leaf(1);else if(e.key==='ArrowLeft')leaf(-1);else if(e.key==='Enter')toEditor();});
    // ——— v320: the plate's keys. Pressed — the new thing goes after the chosen spread; carried — where it is let go between the
    // little spreads (they part for it, as for a sheet carried); the bin takes what is chosen, or a little spread carried onto it
    const allUids=()=>{const u=new Set();secs().forEach(x=>(x.pages||[]).forEach(p=>u.add(p.uid||p.id)));return u;};
    const FWn=()=>frame()?.contentWindow;
    const sheetOfItem=it=>it?.t==='blank'?{sectionId:it.sec.id,pageUid:it.uid}:it?.t==='sp'&&info[it.i].ch?(info[it.i].tx||info[it.i].own):null;
    function afterOf(k){for(let q=k-1;q>=0;q--){const o=sheetOfItem(items[q]);if(o)return o;if(items[q]?.t==='sp'&&!info[items[q].i].ch)break;}return null;}
    function beforeOf(k){for(let q=k;q<items.length;q++){const it=items[q];if(it?.t==='sp'&&info[it.i].open)return {chapter:info[it.i].sid};const o=sheetOfItem(it);if(o)return o;}return null;}
    const firstSheet=()=>{const c=secs().find(x=>x.type==='chapter'&&x.included!==false&&(x.pages||[]).length);const p=c?.pages?.[0];return p?{sectionId:c.id,pageUid:p.uid||p.id}:null;};
    /* v395: a document's spread belongs to its sheet too (it is not marked as in the chapter): the new goes after that sheet, not to the chapter's start */
    function curAfter(){const f=info[cur];if(f?.ch||f?.tx||f?.own)return f.tx||f.own||afterOf((kOf[cur]??0)+1);return null;}
    let photoIn=null;
    function pickPhotos(to){if(!to){window.OCHERKI_SAY?.('Фото ложится на лист главы — выберите разворот главы или перетащите «фото» на нужную миниатюру');return;}
      if(!photoIn){photoIn=document.createElement('input');photoIn.type='file';photoIn.accept='image/*';photoIn.multiple=true;photoIn.hidden=true;el.appendChild(photoIn);}
      photoIn.onchange=()=>{const fs=[...(photoIn.files||[])];photoIn.value='';if(!fs.length)return;
        Promise.all(fs.map(f=>new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>res({src:r.result,width:im.naturalWidth,height:im.naturalHeight});im.onerror=()=>res({src:r.result});im.src=r.result;};r.onerror=()=>res(null);r.readAsDataURL(f);}))).then(list=>{list=list.filter(Boolean);if(!list.length)return;
          rebuild({action:'addPhotos',sectionId:to.sectionId,pageUid:to.pageUid,photos:list},{uid:to.pageUid},null);});};
      photoIn.click();}
    function addKind(kind,after,before){const fresh=allUids();
      if(kind==='photo')return pickPhotos(after);
      if(kind==='part'){const gk=(kOf[cur]??0)+1,b=before||(after?beforeOf(gk):null);if(!b){window.OCHERKI_SAY?.('Часть встаёт перед листом главы — выберите разворот, после которого она встанет');return;}
        /* v323: «two parts in a row» is told by the spreads as they lie in the book (the sheets' list missed photo spreads between) */
        const isPart=x=>!!x&&x.any?.type==='part';if(isPart(spreadAt(gk-1))||isPart(spreadAt(gk))){window.OCHERKI_SAY?.('Рядом уже стоит часть. Между двумя частями нужен хотя бы один разворот — текст или фото.');return;}
        rebuild(b.chapter?{action:'addPart',beforeId:b.chapter,force:true}:{action:'addBefore',kind:'part',sectionId:b.sectionId,pageUid:b.pageUid,force:true},{fresh},null);return;}
      const a=after||firstSheet();if(!a){window.OCHERKI_SAY?.('Сначала нужна глава');return;}
      if(!after&&kind!=='chapter')window.OCHERKI_SAY?.('Выбран разворот не из главы — новое встанет в начало первой главы');
      rebuild({action:'addAfter',kind,sectionId:a.sectionId,pageUid:a.pageUid},{fresh},null);}
    /* v395: no flying star — the new card grows in its place and its own neon ring lights round it (it moves with the card as the
       neighbours part; a ring laid over the screen was measured while the card was still shrunk and sliding: it came small and off) */
    function landIn(t){t.animate([{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'none'}],{duration:440,easing:'cubic-bezier(.22,.75,.25,1)'});
      t.classList.add('hy-lit');setTimeout(()=>t.classList.remove('hy-lit'),1500);}
    function delZone(z){const f=z?info[z.i]:info[cur];if(!z){const o=f?.tx;z=o?{what:'sheet',uid:o.pageUid,sec:o.sectionId}:f?.ch?{what:'photo',ph:[...new Set(f.pg.filter(p=>p&&p.phId&&p.t!=='still').map(p=>p.phId))]}:null;}
      if(!z||z.what==='still'||z.what==='open'||z.what==='section'&&!z.sec){window.OCHERKI_SAY?.(z?.what==='open'?'Начало главы убирается вместе с главой — в «Ещё» → корзина':'Эти страницы раскладываются сами — их не нужно убирать');return false;}
      if(z.what==='section'){rebuild({action:'deleteSection',sectionId:z.sec},null,()=>send({action:'undoDelete'}));return true;}
      if(z.what==='sheet'){rebuild({action:'deletePage',sectionId:z.sec,pageUid:z.uid},null,()=>send({action:'undoDelete'}));return true;}
      if(z.what==='photo'&&z.ph?.length){rebuild({action:'removePhotos',ids:z.ph},null,()=>send({action:'restorePhotos'}));return true;}return false;}
    /* v392: the plate's keys are pressed, not carried — where the new sheet goes is shown by its ring (carrying them was hard to see and to aim) */
    plate.addEventListener('pointerdown',e=>{const kc=e.target.closest('.hy-kc');if(!kc||e.button!==0||busy||pend||!on)return;e.preventDefault();e.stopPropagation();const kind=kc.dataset.a;kc.classList.add('hy-act');
      const up=ev=>{removeEventListener('pointerup',up);removeEventListener('pointercancel',up);kc.classList.remove('hy-act');if(ev.type!=='pointerup')return;
        if(kind==='add')return void(fold.classList.contains('on')?foldClose():foldOpen());foldClose();if(kind==='nice')return niceOpen();if(kind==='del')return void delZone(null);if(kind==='photo')return pickPhotos(curAfter());return addKind(kind,curAfter());};
      addEventListener('pointerup',up);addEventListener('pointercancel',up);});
    /* v326: «назад / вперёд» — every change of the book's order can be taken back and given again */
    const hist=d=>{if(busy||pend||!on||carryD)return;rebuild({action:d},null,null);};
    plate.addEventListener('click',e=>{const b=e.target.closest('.hy-hist button');if(!b||b.disabled)return;e.preventDefault();e.stopPropagation();hist(b.dataset.h);});
    addEventListener('message',e=>{const d=e.data;if(!d||d.type!=='OCHERKI_HISTORY')return;const [u,r]=plate.querySelectorAll('.hy-hist button');if(u)u.disabled=!d.back;if(r)r.disabled=!d.fwd;
      if(d.none&&on)window.OCHERKI_SAY?.(d.none==='histUndo'?'Отменять больше нечего':'Возвращать больше нечего');});
    addEventListener('keydown',e=>{if(!on||pc||!(e.ctrlKey||e.metaKey)||/^(INPUT|TEXTAREA)$/.test(e.target?.tagName||'')||e.target?.isContentEditable)return;const k=e.key.toLowerCase();
      if(k==='z'||k==='я'){e.preventDefault();hist(e.shiftKey?'histRedo':'histUndo');}else if(k==='y'||k==='н'){e.preventDefault();hist('histRedo');}},true);
    plate.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const kc=e.target.closest('.hy-kc');if(!kc)return;e.preventDefault();const kind=kc.dataset.a;if(kind==='add'){fold.classList.contains('on')?foldClose():foldOpen();return;}foldClose();if(kind==='nice')niceOpen();else if(kind==='del')delZone(null);else if(kind==='photo')pickPhotos(curAfter());else addKind(kind,curAfter());});
    // ——— v321: «Фото книги». The row is in the book's order (those not in the book after); the chosen spread's photographs are
    // marked and the row glides to them. A press — the spread opens at the right and the card comes out to be filled; carried —
    // onto a page (a page of words: the photograph goes onto that sheet; a photograph: the two change places), a portrait only
    // between spreads (it has its own spread)
    let spMiss=0,kiteLoad=false,fillDone=true,kiteAt=0;const TRANSP='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',tinyOf=(h,l)=>window.OcScreen?.tinyHtml?window.OcScreen.tinyHtml(h,l):{html:h,miss:0};const photoFull=q=>q?.screen||q?.src||'';const photoSrc=q=>{const u=photoFull(q);return u?(window.OcScreen?.tiny?.(u)||TRANSP):'';};
    /* v324: when tiny copies get ready, the little pages and the strip that waited for them take them */
    addEventListener('oc-tiny',()=>{if(!on)return;/* v325: the copies take their places where they wait — nothing is drawn anew (the pages blinked) */{const U=window.OcScreen?.upgrade;if(U){U(grid);spMiss=U(spEl);document.querySelectorAll('.bk-curl,.hy-hold').forEach(e=>U(e));}}
      fsIn.querySelectorAll('.hy-fc img').forEach(im=>{if(!im.src.startsWith('data:image/gif'))return;const x=fsList.find(y=>y.q.id===im.closest('.hy-fc').dataset.id);const u=x&&window.OcScreen?.tiny?.(photoFull(x.q));if(u)im.src=u;});BKo()?.scale?.();});
    function fsFill(){const map=new Map();info.forEach(f=>(f.pg||[]).forEach(p=>{if(p?.phId&&!map.has(p.phId))map.set(p.phId,f.i);}));
      const list=[];secs().forEach(s=>{if(s.included===false)return;(s.pages||[]).forEach(p=>(p.photos||[]).forEach(q=>{if(q&&q.id&&photoFull(q))list.push({q,sid:s.id,uid:p.uid||p.id});}));});
      list.forEach((x,k)=>{x.i=map.has(x.q.id)?map.get(x.q.id):null;x.k=k;});list.sort((a,b)=>(a.i??1e6)-(b.i??1e6)||a.k-b.k);
      const sig=list.map(x=>x.q.id+':'+(x.i??'')+':'+(x.q.portraitHero?1:0)+':'+(x.q.locked?1:0)+':'+photoFull(x.q).length).join('|');fsList=list;if(sig===fsSig){fsLabels();fsCur(cur,true);return;}fsSig=sig;
      /* v325: the cards that stay are the same cards — they glide to their new places (the strip was laid anew and everything jumped) */
      const old=new Map([...fsIn.children].map(c=>[c.dataset.id,c])),R0=new Map([...fsIn.children].map(c=>[c,c.getBoundingClientRect().left])),tmp=document.createElement('div');fsUnpartOut(true);
      list.forEach(x=>{const id=String(x.q.id),src=photoSrc(x.q),tt=`${String(x.q.people||x.q.caption||'').trim()||'фото'} — щелчок: открыть, перетащите — на страницу`;let c=old.get(id);
        if(!c){tmp.innerHTML=`<div class="hy-fc" data-id="${esc(id)}"><img alt="" draggable="false" src="${esc(src)}"><span></span></div>`;c=tmp.firstElementChild;}else{old.delete(id);const im=c.querySelector('img');if(im&&im.getAttribute('src')!==src)im.src=src;}
        c.classList.toggle('off',x.i==null);c.classList.toggle('hero',!!x.q.portraitHero);c.classList.toggle('locked',!!x.q.locked);c.classList.toggle('fly',fsFly.has(id));if(x.i!=null)c.dataset.i=x.i;else delete c.dataset.i;if(c.title)c.removeAttribute('title');
        if(fsIn.lastElementChild!==c||c.parentNode!==fsIn)fsIn.appendChild(c);});
      old.forEach(c=>c.remove());
      [...fsIn.children].forEach(c=>{const o=R0.get(c);if(o==null||c.classList.contains('fly'))return;const dx=o-c.getBoundingClientRect().left;if(Math.abs(dx)>1)c.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:560,easing:'cubic-bezier(.22,.75,.25,1)'});});
      fsLabels();requestAnimationFrame(()=>{fsMax=Math.max(0,fsIn.scrollWidth-fsRail.clientWidth+8);fsCur(cur,true);});}
    function fsLabels(){fsIn.querySelectorAll('.hy-fc').forEach(c=>{const i=c.dataset.i;let t='не в книге';if(i!=null){t=thOf(+i)?.querySelector('em small')?.textContent||'в книге';}const sp=c.querySelector('span');if(sp.textContent===t)return;
      /* v393: the numbers under the photographs change softly too — the old melts where it stood while the new comes up (they jumped) */
      if(sp.textContent.trim()&&c.isConnected&&sp.offsetWidth){const g=sp.cloneNode(true);Object.assign(g.style,{position:'absolute',left:sp.offsetLeft+'px',top:sp.offsetTop+'px',width:sp.offsetWidth+'px',margin:'0',pointerEvents:'none',whiteSpace:'nowrap'});(sp.offsetParent||c).appendChild(g);
        g.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>g.remove();sp.textContent=t;sp.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-in-out'});}else sp.textContent=t;});}
    function fsPaint(){fsIn.style.transform=`translate3d(${-fsX}px,0,0)`;fs.classList.toggle('more-l',fsX>2);fs.classList.toggle('more-r',fsX<fsMax-2);}
    function fsTo(x,now){/* v327: the strip's length is measured where it is moved (it was measured once while hidden — the strip stood still) */fsMax=Math.max(0,fsIn.scrollWidth-fsRail.clientWidth+8);fsGoal=Math.max(0,Math.min(fsMax,x));if(now){fsX=fsGoal;fsPaint();return;}if(!fsRaf)fsRaf=requestAnimationFrame(fsStep);}
    function fsStep(){fsRaf=0;fsX+=(fsGoal-fsX)*.18;if(Math.abs(fsGoal-fsX)<.4)fsX=fsGoal;fsPaint();if(fsX!==fsGoal)fsRaf=requestAnimationFrame(fsStep);}
    function fsCur(i,now){let first=null;const held=performance.now()<fsHoldTo;fsIn.querySelectorAll('.hy-fc').forEach(c=>{const m=c.dataset.i!=null&&+c.dataset.i===i;c.classList.toggle('cur',m);if(m&&!first)first=c;});
      if(first&&!held){const x=first.offsetLeft+first.offsetWidth/2-fsRail.clientWidth/2;fsTo(x,now);}}
    /* v331: carried out of the book over the strip — the cards «не в книге» part where it will lie, the strip glides there */
    function fsPartOut(d){if(fsGapAt)return;const cs=[...fsIn.children].filter(c=>c!==d.card),k=cs.findIndex(c=>c.classList.contains('off')),w=(d.card.offsetWidth||80)+12;
      cs.forEach((c,q)=>{c.style.transition='translate .38s cubic-bezier(.22,.75,.25,1)';c.style.translate=(k>=0&&q>=k)?w+'px 0':'';});fsIn.style.paddingRight=(k<0?w:0)+4+'px';
      const ref=k>=0?cs[k]:cs[cs.length-1],x=ref?(k>=0?ref.offsetLeft:ref.offsetLeft+ref.offsetWidth+12):0;fsGapAt={x,w:w-12};fsTo(x+w/2-fsRail.clientWidth/2);}
    function fsPartAt(d,x){const all=[...fsIn.children].filter(c=>c!==d.card),cs=all.filter(c=>c.dataset.i!=null),w=(d.card.offsetWidth||80)+12;
      let k=cs.findIndex(c=>{const r=c.getBoundingClientRect(),t=parseFloat(c.style.translate)||0;return x<r.left-t+r.width/2;});if(k<0)k=cs.length;if(d.reord&&d.reord.k===k)return;
      const from=k<cs.length?all.indexOf(cs[k]):(cs.length?all.indexOf(cs[cs.length-1])+1:0);
      all.forEach((c,q)=>{c.style.transition='translate .38s cubic-bezier(.22,.75,.25,1)';c.style.translate=q>=from?w+'px 0':'';});fsIn.style.paddingRight=w+4+'px';d.reord={k,before:cs[k]||null,after:cs[k-1]||null,w};}
    function fsUnpartAt(d,now){d.reord=null;[...fsIn.children].forEach(c=>{if(now)c.style.transition='none';c.style.translate='';if(now)requestAnimationFrame(()=>c.style.transition='');});fsIn.style.paddingRight='';}
    function fsUnpartOut(now){if(!fsGapAt&&!now)return;fsGapAt=null;[...fsIn.children].forEach(c=>{if(now)c.style.transition='none';c.style.translate='';if(now)requestAnimationFrame(()=>c.style.transition='');});fsIn.style.paddingRight='';}
    function fsGapRect(){if(!fsGapAt)return null;const r=fsIn.getBoundingClientRect(),ih=fsIn.querySelector('.hy-fc:not(.gone) img')?.getBoundingClientRect();return{left:r.left+(fsX-fsGoal)+fsGapAt.x,top:ih?ih.top:r.top,width:fsGapAt.w,height:ih?ih.height:80};}
    fsRail.addEventListener('wheel',e=>{if(!on)return;e.preventDefault();e.stopPropagation();const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?33:1);fsTo(fsGoal+d);},{passive:false});
    fs.querySelector('.hy-fs-add').addEventListener('click',()=>pickPhotos(curAfter()||firstSheet()));
    // where a carried photograph of the row would go: a page of the little spread under the hand, or of the big spread
    /* v324: the very photograph under the hand — on a little spread or on the big one; a page with two photos: the one pointed at */
    function photoUnder(ev,d){const im=document.elementsFromPoint(ev.clientX,ev.clientY).find(e=>e.tagName==='IMG'&&e.dataset?.framePhoto&&e.closest('.rk-hy')&&!e.closest('.hy-fly,.hy-was'));if(!im)return null;const id=String(im.dataset.framePhoto);if(id===String(d.z.ph[0]))return null;
      const P=info.flatMap(x=>x.pg).find(x=>x&&x.phId===id),own=fromOf(id);/* v330: a locked photo or the hero's portrait is not replaced — it says so where it lies */if(own&&!d.z.hero&&(phRec(id)?.locked||P?.t==='hero'||phRec(id)?.portraitHero)){d.deny={img:im,id,why:phRec(id)?.locked?'locked':'hero'};return null;}if(!own||isPartUid(own.pageUid)||P?.t==='hero'||d.z.hero)return null;if(!secs().some(s=>s.id===own.sectionId&&s.type==='chapter'))return null;
      const th=im.closest('.hy-th[data-i]'),host=im.closest('.hy-p,.bk-page,.hy-pg')||th||im.parentElement;const i=th?+th.dataset.i:cur;const side=th?(im.closest('.hy-tl')?0:1):(im.closest('.bk-page')===Lp?0:1);return {i,side,id,el:th||(side?Rp:Lp),img:im,host};}
    function stripTarget(ev,d,swap){if(swap)return null;const pages=[];
      const over=document.elementsFromPoint(ev.clientX,ev.clientY);const th=over.find(e=>e.classList?.contains('hy-th')&&e.dataset?.i&&!e.classList.contains('hy-fly'));
      if(th){const r=th.getBoundingClientRect(),fx=(ev.clientX-r.left)/r.width,fy=(ev.clientY-r.top)/r.height;if(fy<.12||fy>.88)return null;const f=info[+th.dataset.i],single=th.classList.contains('single'),side=single?1:fx<.5?0:1;pages.push({f,side,el:th});}
      else{for(const [p,side] of [[Lp,0],[Rp,1]]){const r=p.getBoundingClientRect();if(ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom){const f=info[cur];const single=spEl.classList.contains('single');pages.push({f,side:single?1:side,el:p,big:true});}}}
      const o=pages[0];if(!o||!o.f)return null;
      /* v328: a part's spread (either half) takes the photograph as the part's background */{const PP=o.f.pg.find(x=>x&&isPartUid(x.owner?.pageUid));if(PP)return d.z.hero?null:{kind:'pg',owner:PP.owner,side:o.f.pg.indexOf(PP),el:o.el,part:true};}
      /* v332: the cover, the contents and the back cover take the photograph (a copy: it stays in its chapter too) */{const S0=o.f.pg[o.side]||o.f.pg.find(Boolean),sec=S0&&secs().find(s=>s.id===S0.sid);if(sec&&['cover','contents','back-cover'].includes(sec.type))return {kind:'still',sectionId:sec.id,side:o.side,el:o.el,i:o.big?cur:+o.el.dataset.i};}
      if(!o.f.ch)return null;
      /* v333: an episode's opening without its photograph (a quote stands where it was) takes one again on either half */
      {const ix=o.big?cur:+o.el.dataset.i,ms=String((window.__ocherkiSpreads||[])[ix]?.master||'');const T=o.f.pg.find(x=>x&&x.t==='text'&&x.owner?.pageUid);
        if(/EPISODE-OPENING/.test(ms)&&T&&!o.f.pg.some(x=>x&&x.phId&&x.t!=='still')&&!d.z.hero)return {kind:'pg',owner:T.owner,side:o.side,el:o.el,i:ix};}
      const P=o.f.pg[o.side];if(!P)return null;
      if(P.t==='hero')return null;
      /* v328: a part takes the photograph as its background */if(isPartUid(P.owner?.pageUid))return d.z.hero?null:{kind:'pg',owner:P.owner,side:o.side,el:o.el,part:true};
      /* v325: a page that already has photographs — the nearest one is replaced (a new spread only for an empty page) */
      {const ims=[...o.el.querySelectorAll('img[data-frame-photo]')].filter(im=>!im.closest('.hy-fly,.hy-was')&&(o.big||(o.el.classList.contains('single')?true:(im.closest('.hy-tl')?0:1)===o.side))&&String(im.dataset.framePhoto)!==String(d.z.ph[0]));
        let best=null,bd=1e9;ims.forEach(im=>{const r=im.getBoundingClientRect();if(!(r.width>2))return;const dx=Math.max(r.left-ev.clientX,0,ev.clientX-r.right),dy=Math.max(r.top-ev.clientY,0,ev.clientY-r.bottom),dd=Math.hypot(dx,dy);if(dd<bd){bd=dd;best=im;}});
        if(best){const id=String(best.dataset.framePhoto),own=fromOf(id),Q=info.flatMap(x=>x.pg).find(x=>x&&x.phId===id);
          if(own&&!isPartUid(own.pageUid)&&Q?.t!=='hero'&&!d.z.hero&&secs().some(s=>s.id===own.sectionId&&s.type==='chapter')){const host=best.closest('.hy-p,.bk-page,.hy-pg')||o.el;return {kind:'swap',i:o.big?cur:+o.el.dataset.i,side:o.side,id,el:o.el,img:best,host};}
          return null;}}
      if((P.t==='photo'||P.t==='pano')&&P.phId)return null;
      if((P.t==='text'||P.t==='open')&&P.owner?.pageUid)return {kind:'pg',owner:P.owner,side:o.side,el:o.el,i:o.big?cur:+o.el.dataset.i};
      /* v328: the opening's empty half (a quote where a photo would stand) takes the photo too */if(o.f.pg.some(x=>x&&x.t==='open'&&x.owner?.pageUid)){const Q=o.f.pg.find(x=>x&&x.t==='open'&&x.owner?.pageUid);return {kind:'pg',owner:Q.owner,side:o.side,el:o.el,i:o.big?cur:+o.el.dataset.i};}return null;}
    // carrying out of the row
    fsIn.addEventListener('pointerdown',e=>{if(e.button!==0||busy||pend)return;const c=e.target.closest('.hy-fc');if(!c)return;e.preventDefault();const x0=e.clientX,y0=e.clientY;let moved=false;c.classList.add('pressed');
      const mv=ev=>{if(!moved){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<7)return;moved=true;startStrip(c,ev);}
        if(carryD&&!carryD.dead){carryD.ev=ev;if(!carryD.raf)carryD.raf=requestAnimationFrame(()=>{if(!carryD)return;carryD.raf=0;carryAt(carryD.ev);});}};
      const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);c.classList.remove('pressed');
        if(!moved){if(ev.type==='pointerup')fsPress(c);return;}const d=carryD;carryD=null;if(!d||d.dead)return;dropHy(d,ev);};
      addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);});
    /* v330: a photograph of the big spread carried out of its frame (the shift ends at the frame's edge) goes on as the strip's card:
       let go on the strip — out of the book; on another photo — the two change; on a page — it goes there. A locked one stays and says why. */
    spEl.addEventListener('pointerdown',e=>{if(e.button!==0||busy||pend||!on)return;const im=e.target.closest?.('img[data-frame-photo]');if(!im||!spEl.contains(im))return;const id=String(im.dataset.framePhoto);
      const c=fsIn.querySelector(`.hy-fc[data-id="${CSS.escape(id)}"]`);if(!c)return;
      /* v331: press and drag carries the photograph at once (it waited until the hand left the photo — the shift inside the frame took the drag);
         the shift inside the frame is turned on by «Сдвинуть» on its plate */
      if(window.__ocherkiFrameShift?.()===id)return;e.preventDefault();const x0=e.clientX,y0=e.clientY;let done=false;
      const mv=ev=>{if(done)return;if(Math.abs(ev.clientX-x0)+Math.abs(ev.clientY-y0)<6)return;done=true;off();
        window.__ocherkiFrameDragAbort?.();window.__ocherkiHideFrameTools?.();
        if(phRec(id)?.locked){denyShake(im);window.OCHERKI_SAY?.('Фото закреплено замочком на своём листе — откройте замочек, чтобы его перенести');return;}
        phxHide(true);startStrip(c,ev,{fromBig:true,img:im,home:im.getBoundingClientRect()});
        const mv2=ev2=>{if(carryD&&!carryD.dead){carryD.ev=ev2;if(!carryD.raf)carryD.raf=requestAnimationFrame(()=>{if(!carryD)return;carryD.raf=0;carryAt(carryD.ev);});}};
        const up2=ev2=>{removeEventListener('pointermove',mv2);removeEventListener('pointerup',up2);removeEventListener('pointercancel',up2);const d=carryD;carryD=null;if(!d||d.dead)return;dropHy(d,ev2);};
        addEventListener('pointermove',mv2);addEventListener('pointerup',up2);addEventListener('pointercancel',up2);};
      const off=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',off);removeEventListener('pointercancel',off);};
      addEventListener('pointermove',mv);addEventListener('pointerup',off);addEventListener('pointercancel',off);});
    /* v330: «no» is shown, not only said — the photograph shivers in a soft red frame */
    /* v331: a carry broken off (the hand let go elsewhere, the window lost, another screen opened) leaves nothing behind:
       no ghost card hanging over the book, no card missing in the strip, no pale photo on the spread */
    function carryClean(){const d=carryD;carryD=null;if(d){d.dead=true;try{d.g?.remove();}catch(_){}}
      document.querySelectorAll('.hy-fs-ghost,.hy-xfly').forEach(x=>x.remove());fsIn.querySelectorAll('.hy-fc.gone,.hy-fc.fly').forEach(x=>x.classList.remove('gone','fly'));
      spEl.querySelectorAll('img.hy-lifted').forEach(x=>x.classList.remove('hy-lifted'));document.documentElement.classList.remove('hy-carry');fs.classList.remove('hy-fs-out');
      el.querySelectorAll('.hy-denyon').forEach(x=>x.classList.remove('hy-denyon'));el.querySelector('.hy-cue')?.classList.remove('on');try{unpart();fsUnpartOut(!!d?.reord);heroAskClose(true);}catch(_){}}
    addEventListener('blur',()=>{if(carryD&&on){const d=carryD;if(!d.z?.strip){carryClean();return;}try{dropStrip(Object.assign(d,{swap:null,pg:null,out:false,deny:null,gap:-1}),{});}catch(_){carryClean();}carryD=null;}});
    function denyShake(img){if(!img)return;const host=img.closest('figure,.dpk-x-bg,.hy-fc')||img;host.classList.remove('hy-deny');void host.offsetWidth;host.classList.add('hy-deny');setTimeout(()=>host.classList.remove('hy-deny'),1300);
      host.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(-3px)'},{transform:'translateX(2px)'},{transform:'translateX(0)'}],{duration:420,easing:'ease-in-out'});}
    function startStrip(c,ev,big){hintDone(2);const id=c.dataset.id,x=fsList.find(y=>y.q.id===id),im=c.querySelector('img'),r=im.getBoundingClientRect();
      const g=document.createElement('img');g.className='hy-fs-ghost';g.src=im.src;const hh=Math.round(r.height*1.35);Object.assign(g.style,{left:r.left+'px',top:r.top+'px',height:hh+'px'});el.appendChild(g);
      document.documentElement.classList.add('hy-carry');c.classList.add('gone');if(big?.img)big.img.classList.add('hy-lifted');
      carryD={z:{what:'photo',ph:[id],strip:true,hero:x?.q?.portraitHero===true,fromBig:!!big},g,dx:Math.min(r.width*.5,40),dy:Math.min(hh*.5,40),ev,gap:-1,swap:null,into:null,pg:null,lit:[],home:big?.home||r,card:c,big};
      if(carryD.z.hero&&!big)window.OCHERKI_SAY?.('Портрет героя встаёт отдельным разворотом — отпустите его между миниатюрами');rustle();carryAt(ev);}
    function fromOf(id){let o=null;secs().forEach(s=>(s.pages||[]).forEach(p=>{if((p.photos||[]).some(q=>String(q?.id)===String(id)))o={sectionId:s.id,pageUid:p.uid||p.id};}));return o;}
    // v323: an exchange is seen — the photograph put out of its place flies to where the other one came from
    /* v325: the photograph put out flies down into the strip; its place there opens (the neighbours part) and it lands softly on it —
       it follows its card live, wherever the strip lays it anew or glides meanwhile */
    /* v326: the photograph put out flies down into the strip in one smooth flight (a compositor animation — the book's work does not
       shake it) and lies down on its own card; the book is laid anew only after it has landed (it was laid during the flight: it jumped) */
    /* v327: where a photograph that leaves its place goes — if the one put there came from another page of the book, it takes that
       page (the two change places) and flies there, not into the strip */
    function placeOf(id){if(!fromOf(String(id))||!info.some(x=>x.pg.some(p=>p&&p.phId===String(id))))return null;const L=left.getBoundingClientRect();
      const ims=[...el.querySelectorAll(`.hy-th img[data-frame-photo="${CSS.escape(String(id))}"],.hy-sp img[data-frame-photo="${CSS.escape(String(id))}"]`)].filter(i=>!i.closest('.hy-was,.hy-fly'));
      const vis=ims.map(i=>[i,i.getBoundingClientRect()]).filter(([i,r])=>r.width>4&&(i.closest('.hy-sp')||(r.bottom>L.top&&r.top<L.bottom)));return vis.length?vis[0][1]:null;}
    function flyOut(id,from,after,srcImg,to){id=String(id);const card=fsIn.querySelector(`.hy-fc[data-id="${CSS.escape(id)}"]`),ci=card?.querySelector('img');if((!ci&&!to)||!from){after?.();return;}
      if(!to){fsFly.add(id);card.classList.add('fly');}if(srcImg)srcImg.style.visibility='hidden';
      let x1,y1,w1,h1;if(to){x1=to.left;y1=to.top;w1=to.width||60;h1=to.height||45;}else{const rr=fsRail.getBoundingClientRect();let q=ci.getBoundingClientRect();if(q.left<rr.left+20||q.right>rr.right-20){fsTo(fsGoal+(q.left-rr.left)-rr.width/2+q.width/2);}
      const sh=fsGoal-fsX;x1=q.left-sh;y1=q.top;w1=q.width||60;h1=q.height||45;}
      const im=document.createElement('img');im.src=to?(srcImg?.currentSrc||srcImg?.src||ci?.src||''):(ci.currentSrc||ci.src);im.className='hy-xfly';const w=Math.min(Math.max(from.width,w1),260),h=w*h1/w1,x0=from.left+from.width/2-w/2,y0=from.top+from.height/2-h/2;
      Object.assign(im.style,{left:'0px',top:'0px',width:w+'px',height:h+'px',transformOrigin:'0 0',transform:`translate(${x0}px,${y0}px)`,willChange:'transform'});/* v390: it flies as the card it becomes — with the card's light border */if(!to)Object.assign(im.style,{border:'3px solid #FBF8F1',boxSizing:'border-box',borderRadius:'2px',objectFit:'cover'});document.body.appendChild(im);
      const k=w1/w,N=24,fr=[];for(let n=0;n<=N;n++){const t=n/N,e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,mx=(x0+x1)/2,my=(y0+y1)/2-Math.min(40,Math.abs(y1-y0)*.15);/* v328: a soft arc towards where it goes (it went up first) */
        const x=(1-e)*(1-e)*x0+2*(1-e)*e*mx+e*e*x1,y=(1-e)*(1-e)*y0+2*(1-e)*e*my+e*e*y1,sc=1+(k-1)*e,rot=Math.sin(Math.PI*e)*-5,lift=Math.sin(Math.PI*e);
        fr.push({transform:`translate(${x}px,${y}px) rotate(${rot}deg) scale(${sc})`,boxShadow:`0 ${4+16*lift}px ${10+26*lift}px rgba(40,25,10,${.22+.16*lift})`,offset:t});}
      const T=to?820:1000;im.animate(fr,{duration:T,easing:'linear',fill:'forwards'}).onfinish=()=>{const c2=fsIn.querySelector(`.hy-fc[data-id="${CSS.escape(id)}"]`),ci2=c2?.querySelector('img');
        /* v390: it lands exactly on its card (the strip may have glided meanwhile), the card takes it in the same frame and settles
           under it with a small press — it melted into the card before */
        const land=()=>{fsFly.delete(id);[c2,card].forEach(c=>{const g=c?.querySelector('img');if(g)g.style.transition='none';c?.classList.remove('fly');});void c2?.offsetWidth;[c2,card].forEach(c=>{const g=c?.querySelector('img');if(g)requestAnimationFrame(()=>{g.style.transition='';});});im.remove();
          if(!to&&c2&&!matchMedia('(prefers-reduced-motion: reduce)').matches)c2.animate([{transform:'translateY(-5px) scale(1.06)'},{transform:'translateY(1px) scale(.985)',offset:.55},{transform:'none'}],{duration:440,easing:'cubic-bezier(.22,.75,.25,1)'});after?.();};
        if(!to&&ci2){/* it follows its card until the strip has come to rest, then lies down in it */const q1=im.getBoundingClientRect();let x=q1.left,y=q1.top,sw=q1.width,px=null;const tEnd=performance.now()+700;im.getAnimations().forEach(a=>{try{a.commitStyles();}catch(_){}a.cancel();});
          (function chase(){const q2=ci2.getBoundingClientRect();if(!q2.width){land();return;}x+=(q2.left-x)*.38;y+=(q2.top-y)*.38;sw+=(q2.width-sw)*.38;im.style.transform=`translate(${x}px,${y}px) scale(${sw/w})`;
            const still=px!=null&&Math.abs(q2.left-px)<.4;px=q2.left;if((still&&Math.abs(q2.left-x)+Math.abs(q2.top-y)<1.2)||performance.now()>tEnd){land();return;}requestAnimationFrame(chase);})();return;}
        if(to){fsFly.delete(id);c2?.classList.remove('fly');card?.classList.remove('fly');/* it lies down and stays — nothing more happens to it */requestAnimationFrame(()=>requestAnimationFrame(()=>im.remove()));after?.();return;}
        land();};}
    /* v331: dropped on the hero's portrait — the red frame stays and a plate beside it asks; «Заменить портрет» puts the photo there
       (the old portrait goes back to the strip), «Отмена» — nothing changes */
    /* v332: the hero's portrait answers right on itself — a red frame outside the photo while a photo is carried over it; let go, the
       portrait darkens, says «Это портрет героя» and offers two brass keys «Заменить» / «Оставить» (the plate beside it is gone) */
    let heroQ=null,heroF=null;
    function heroBox(img){const host=img.closest('figure,.dpk-x-bg')||img,r=host.getBoundingClientRect(),sp=spEl.getBoundingClientRect(),mid=sp.left+sp.width/2,c=(Math.max(r.left,sp.left)+Math.min(r.right,sp.right))/2,
      L=Math.max(r.left,c<mid?sp.left:mid),R=Math.min(r.right,c<mid?mid:sp.right),T=Math.max(r.top,sp.top),B=Math.min(r.bottom,sp.bottom);return {L,T,W:Math.max(0,R-L),H:Math.max(0,B-T)};}
    function heroFrame(img){if(!img){const f=heroF;heroF=null;if(f&&!f.classList.contains('ask')){f.classList.remove('on');setTimeout(()=>f.remove(),260);}return heroF;}
      if(heroF?._img===img)return heroF;heroFrame(null);const f=document.createElement('div');f.className='hy-hf';f._img=img;const b=heroBox(img);Object.assign(f.style,{left:b.L+'px',top:b.T+'px',width:b.W+'px',height:b.H+'px'});
      el.appendChild(f);heroF=f;requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.add('on')));return f;}
    function heroAskClose(now){const q=heroQ;if(!q){if(now&&heroF){heroF.remove();heroF=null;}return;}heroQ=null;if(heroF===q.f)heroF=null;if(now){q.f.remove();return;}q.f.classList.remove('on');setTimeout(()=>q.f.remove(),320);}
    function heroAsk(dn,id){heroAskClose(true);const f=heroFrame(dn.img);f.classList.add('ask');
      const key=(svg)=>{const k=el.querySelector('.hy-pl .hy-kc .k');const h=k?k.outerHTML.replace(/<svg[^>]*>[\s\S]*?<\/svg>/,'<svg viewBox="0 0 24 24">'+svg+'</svg>'):'<button class="k"></button>';return h;};
      const SW='<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/>',OK='<path d="M5 12.5l4.5 4.5L19 7.5"/>';
      f.innerHTML='<div class="hf-in"><div class="hf-t">Это портрет героя</div><div class="hf-k"><div class="hf-b go">'+key(SW)+'<b>Заменить</b></div><div class="hf-b no">'+key(OK)+'<b>Оставить</b></div></div></div>';
      if(el.querySelector('.hy-pl')?.classList.contains('is-night'))f.classList.add('is-night');
      f.querySelectorAll('.k').forEach(k=>{k.classList.remove('glow');k.removeAttribute('disabled');});
      heroQ={f};
      f.querySelector('.no').onclick=e=>{e.stopPropagation();heroAskClose();};
      f.querySelector('.go').onclick=e=>{e.stopPropagation();heroAskClose();if(!on)return;
        rebuild({action:'replaceHero',a:id,b:dn.id},{ph:id},()=>send({action:'histUndo'}));
        /* the boy with the kite comes at once (not after the usual moment) */clearTimeout(busyT);spEl.classList.add('hy-relay');if(!cpOpen)kitePlace(true);busyHide.k=1;};}
    function dropStrip(d,ev){document.documentElement.classList.remove('hy-carry');line.classList.remove('on');d.swap?.el.classList.remove('sw0','sw1');d.swap?.img?.classList.remove('hy-slot');d.swap?.host?.classList.remove('hy-slotpg');el.querySelector('.hy-cue')?.classList.remove('on');d.pg?.el.classList.remove('hy-tgt','tg0','tg1');
      fs.classList.remove('hy-fs-out');const dn=d.deny;if(dn?.img)(dn.img.closest('figure,.dpk-x-bg')||dn.img).classList.remove('hy-denyon');if(dn?.why!=='hero'||d.swap||d.pg)heroFrame(null);
      const z=d.z,id=z.ph[0],back=()=>{unpart();const r=d.home;d.g.animate([{},{left:r.left+'px',top:r.top+'px',height:r.height+'px',opacity:.4,rotate:'0deg'}],{duration:360,easing:'cubic-bezier(.3,.1,.2,1)',fill:'forwards'}).onfinish=()=>{d.g.remove();d.card.classList.remove('gone');d.big?.img?.classList.remove('hy-lifted');};};
      /* v390: let go among the cards of the strip — it takes that place in the book: on its neighbour's sheet, next to it */
      if(d.reord){const R=d.reord,nb=R.before||R.after,fr0=fromOf(id),to=nb?fromOf(nb.dataset.id):null;
        const pg=to?secs().find(x=>x.id===to.sectionId)?.pages?.find(q=>(q.uid||q.id)===to.pageUid):null,ix=pg?(pg.photos||[]).findIndex(q=>String(q?.id)===String(nb.dataset.id)):-1;
        const same=nb&&((R.before&&R.before.previousElementSibling===d.card)||(!R.before&&R.after&&R.after.nextElementSibling===d.card));
        if(!fr0||!to||ix<0||same){fsUnpartAt(d);back();return;}
        const toIndex=R.before?ix:ix+1,g=d.g,cr=d.card.querySelector('img'),nr=(R.before||R.after).querySelector('img').getBoundingClientRect(),gx=R.before?nr.left-R.w:nr.right+12;
        g.animate([{},{left:gx+'px',top:nr.top+'px',height:nr.height+'px',opacity:1,rotate:'0deg'}],{duration:380,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'});fsHoldTo=performance.now()+2600;
        const t0=performance.now(),fin=()=>{if((pend||settling)&&performance.now()-t0<5000){setTimeout(fin,100);return;}requestAnimationFrame(()=>{const q=d.card.querySelector('img')?.getBoundingClientRect(),gr=g.getBoundingClientRect();
            const end=()=>{const ci=d.card.querySelector('img');if(ci)ci.style.transition='none';d.card.classList.remove('gone');g.remove();if(ci)requestAnimationFrame(()=>{ci.style.transition='';});d.card.animate([{transform:'translateY(-5px) scale(1.06)'},{transform:'translateY(1px) scale(.985)',offset:.55},{transform:'none'}],{duration:440,easing:'cubic-bezier(.22,.75,.25,1)'});};
            if(q&&q.width>4&&(Math.abs(q.left-gr.left)>1.5||Math.abs(q.top-gr.top)>1.5))g.animate([{left:gr.left+'px',top:gr.top+'px',height:gr.height+'px'},{left:q.left+'px',top:q.top+'px',height:q.height+'px'}],{duration:320,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'}).onfinish=end;else end();});};setTimeout(fin,400);
        rebuild({action:'movePhoto',fromSectionId:fr0.sectionId,fromPageUid:fr0.pageUid,toSectionId:to.sectionId,toPageUid:to.pageUid,photoId:id,toIndex,noOpen:true},{ph:id},()=>send({action:'histUndo'}));return;}
      /* v330: let go on the strip — out of the book: it lies down on its own card, the book is laid anew */
      if(d.out){unpart();/* v331: it lies down into the parted gap; the strip waits there; when the strip is laid anew it settles onto its own card */
        const g=d.g,cr=d.card.querySelector('img'),r=fsGapRect()||cr.getBoundingClientRect();fsHoldTo=performance.now()+2600;
        g.animate([{},{left:r.left+'px',top:r.top+'px',height:r.height+'px',opacity:1,rotate:'0deg'}],{duration:420,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'});
        const t0=performance.now(),fin=()=>{if((pend||settling)&&performance.now()-t0<5000){setTimeout(fin,100);return;}setTimeout(()=>{const q=d.card.querySelector('img')?.getBoundingClientRect(),gr=g.getBoundingClientRect();const end=()=>{d.card.classList.remove('gone');g.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease-out',fill:'forwards'}).onfinish=()=>g.remove();};
          if(q&&q.width>4&&(Math.abs(q.left-gr.left)>2||Math.abs(q.top-gr.top)>2))g.animate([{left:gr.left+'px',top:gr.top+'px',height:gr.height+'px'},{left:q.left+'px',top:q.top+'px',height:q.height+'px'}],{duration:360,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'}).onfinish=end;else end();},620);};setTimeout(fin,440);
        rebuild({action:'setPhotoFlag',photoId:id,key:'outOfBook',value:true},{ph:id},()=>send({action:'setPhotoFlag',photoId:id,key:'outOfBook',value:false}));return;}
      /* v330: let go over a locked photo or the hero's portrait — it shivers, says why, and the carried one goes home (nothing flies away) */
      if(dn&&!d.swap&&!d.pg){back();if(dn.why!=='hero')denyShake(dn.img);
        if(dn.why==='locked')window.OCHERKI_SAY?.('Это фото закреплено замочком — откройте замочек, чтобы его заменить');
        else heroAsk(dn,id);
        return;}
      let ok=false,land=null;const box=e=>{const r=e.getBoundingClientRect();return r;};
      if(d.swap){ok=true;const r=box(d.swap.el),half=d.swap.el.classList.contains('hy-th')&&!d.swap.el.classList.contains('single');land={x:r.left+(half&&d.swap.side?r.width/2:0)+r.width*(half?.25:.5)-20,y:r.top+r.height*.3};
        {const sid=d.swap.id;flyOut(sid,d.swap.img?.getBoundingClientRect()||r,()=>rebuild({action:'swapPhotos',a:id,b:sid},{ph:id},()=>send({action:'swapPhotos',a:id,b:sid})),d.swap.img,placeOf(id));}}
      else if(d.pg?.kind==='still'){ok=true;const r=box(d.pg.el);land={x:r.left+r.width*.5-20,y:r.top+r.height*.3};rebuild({action:'placeStillPhoto',sectionId:d.pg.sectionId,photoId:id},{i:d.pg.i},()=>send({action:'histUndo'}));}
      else if(d.pg?.part){ok=true;const r=box(d.pg.el);land={x:r.left+r.width*(d.pg.side?.75:.25)-20,y:r.top+r.height*.3};const old=(info.flatMap(x=>x.pg).find(x=>x&&x.owner?.pageUid===d.pg.owner.pageUid&&x.phId)||{}).phId;
        const go=()=>rebuild({action:'setPartPhoto',sectionId:d.pg.owner.sectionId,pageUid:d.pg.owner.pageUid,photoId:id},{ph:id},()=>send({action:'histUndo'}));if(old){const im=spEl.querySelector(`img[data-frame-photo="${CSS.escape(String(old))}"]`)||grid.querySelector(`img[data-frame-photo="${CSS.escape(String(old))}"]`);flyOut(old,im?.getBoundingClientRect()||r,go,im);}else go();}
      else if(d.pg){const fr=fromOf(id);if(fr){ok=true;const r=box(d.pg.el),half=d.pg.el.classList.contains('hy-th')&&!d.pg.el.classList.contains('single');land={x:r.left+(half&&d.pg.side?r.width/2:0)+r.width*(half?.25:.5)-20,y:r.top+r.height*.3};
        rebuild({action:'movePhoto',fromSectionId:fr.sectionId,fromPageUid:fr.pageUid,toSectionId:d.pg.owner.sectionId,toPageUid:d.pg.owner.pageUid,photoId:id,toIndex:0,...(m=>/SPREAD-CHAPTER$/.test(m)?{opening:'chapter'}:/EPISODE-OPENING/.test(m)?{opening:'episode'}:{noOpen:true})(String((window.__ocherkiSpreads||[])[d.pg.i]?.master||''))/* v328: put on an opening, it opens */},{ph:id},()=>send({action:'movePhoto',fromSectionId:d.pg.owner.sectionId,fromPageUid:d.pg.owner.pageUid,toSectionId:fr.sectionId,toPageUid:fr.pageUid,photoId:id,toIndex:0}));}}
      else if(d.gap>=0){ok=movePhotos(z,d.gap);if(d.at)land={x:d.at.x-20,y:d.at.y-30};}
      if(!ok){back();return;}
      /* v329: it settles exactly onto the place it takes (the photo it replaces, or the page half) and stays there until the little spread has redrawn — then fades into it */
      const g=d.g,tg=(d.swap?.img||d.pg?.el||d.swap?.el)?.getBoundingClientRect?.();const gr=g.getBoundingClientRect();
      if(tg&&tg.width>10){const half=!!d.pg&&d.pg.el.classList.contains('hy-th')&&!d.pg.el.classList.contains('single');const tw=half?tg.width/2:tg.width,tl=half&&d.pg.side?tg.left+tg.width/2:tg.left;const sc=Math.min(tw/gr.width,tg.height/gr.height);
        g.animate([{},{left:(tl+tw/2-gr.width*sc/2)+'px',top:(tg.top+tg.height/2-gr.height*sc/2)+'px',width:gr.width*sc+'px',height:gr.height*sc+'px',rotate:'0deg',opacity:.92}],{duration:460,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'});}
      else if(land)g.animate([{},{left:land.x+'px',top:land.y+'px',rotate:'0deg',opacity:.85}],{duration:420,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'});
      const onBig=!!((d.swap?.img||d.pg?.el||d.swap?.el)?.closest?.('.hy-sp')),t0=performance.now(),fade=()=>{if((pend||settling)&&performance.now()-t0<5000){setTimeout(fade,120);return;}
        /* v331: it glides exactly onto the photograph as it now lies (new layout), and only then melts into it — onto the big spread when
           it was put there (it waits while the spread is drawn anew; it flew to the little one at the left) */
        const find=sel=>{for(const i of [...sel].filter(i=>!i.closest('.hy-was,.hy-fly'))){const v=visBox(i);if(v&&v.width>8)return v;}return null;},Q=`img[data-frame-photo="${CSS.escape(String(id))}"]`;
        let q=find(spEl.querySelectorAll(Q));if(!q&&onBig&&performance.now()-t0<2500){setTimeout(fade,100);return;}if(!q)q=find(grid.querySelectorAll('.hy-th '+Q));
        setTimeout(()=>{d.card.classList.remove('gone');const gr=g.getBoundingClientRect();
        const melt=()=>g.animate([{opacity:getComputedStyle(g).opacity},{opacity:0}],{duration:340,easing:'ease-out',fill:'forwards'}).onfinish=()=>g.remove();
        if(q&&(Math.abs(q.left-gr.left)>2||Math.abs(q.top-gr.top)>2||Math.abs(q.width-gr.width)>2)){g.style.objectFit='cover';g.animate([{left:gr.left+'px',top:gr.top+'px',width:gr.width+'px',height:gr.height+'px'},{left:q.left+'px',top:q.top+'px',width:q.width+'px',height:q.height+'px',rotate:'0deg'}],{duration:380,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'}).onfinish=melt;}else melt();},200);};setTimeout(fade,500);}
    // a press: the spread it lies on opens at the right, and the card comes out large to be filled (its back in plain letters)
    let pc=null;
    function fsPress(c){const i=c.dataset.i;if(i!=null&&+i!==cur)choose(+i,true);openPc(c);}
    /* v325: the very card of the editor (its flight out of the strip, its turn, its back, its way home): the sheet's own code opens it;
       it goes back down onto the photo's place in the strip, wherever the strip has glided meanwhile */
    function openPc(c,from,o2){const W=frame()?.contentWindow,api=W?.OC_PHOTO_CARD;if(!api||api.isOpen())return;const id=c.dataset.id,im=from||c.querySelector('img');if(!im)return;const r=im.getBoundingClientRect();
      const home=()=>{const cc=fsIn.querySelector(`.hy-fc[data-id="${CSS.escape(String(id))}"]`),ci=cc?.querySelector('img');if(!ci)return null;const rr=fsRail.getBoundingClientRect();let q=ci.getBoundingClientRect();
        if(q.left<rr.left+10||q.right>rr.right-10){fsTo(fsGoal+(q.left-rr.left)-rr.width/2+q.width/2);q=ci.getBoundingClientRect();const sh=fsGoal-fsX;return {left:q.left-sh,top:q.top,width:q.width,height:q.height};}return {left:q.left,top:q.top,width:q.width,height:q.height};};
      /* v329: what the card changed (the hero's mark, the tone, the caption) is laid in the book at once — the spread did not change */const fSig=()=>{let q=null;try{for(const s1 of W.Function('return sections')()||[])for(const p1 of s1.pages||[])for(const x of p1.photos||[])if(String(x?.id)===String(id))q=x;}catch(_){q=phRec(id);}if(!q)return '';return JSON.stringify(Object.keys(q).filter(k=>!/^(src|screen|thumb|full|orig|data)/i.test(k)).sort().map(k=>[k,typeof q[k]==='string'&&q[k].length>300?q[k].length:q[k]]));},s0=fSig();
      const ok=api.open(id,{left:r.left,top:r.top,width:r.width,height:r.height},{home,focus:!!o2?.focus,taken:()=>c.classList.add('gone'),done:()=>{fsIn.querySelectorAll('.hy-fc.gone').forEach(x=>x.classList.remove('gone'));pc=null;if(o2?.next&&o2.next())return;setTimeout(()=>{if(on&&!pend&&fSig()!==s0)rebuild({action:'requestState'},{ph:id});},220);}});
      if(ok)pc={api,c};}
    function closePc(){if(pc)try{pc.api.close();}catch(_){pc=null;}}
    /* v328: the photo's own little tools, where it lies (the strip, the open spread): a lock and a cross.
       The lock keeps the photograph on its sheet; the cross takes it out of the book (it waits at the strip's end, «не в книге»);
       a photo not in the book is deleted altogether by its cross (into dust, «вернуть»). */
    const phRec=id=>{id=String(id);for(const s1 of secs())for(const p1 of s1.pages||[])for(const q of p1.photos||[])if(String(q?.id)===id)return q;return null;};
    /* v330: the photo's keys hang from its upper edge on two threads, brass like the keys of the plate, and swing a little when they come:
       a lock (its shackle opens and shuts) and a basket (out of the book; a photo already out of the book — away altogether) */
    const KX={lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path class="sh" d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2"/>',bin:'<path d="M4 7h16M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/>'};
    const hk=(c,t)=>`<span class="hk ${c}"><i class="th"></i><button type="button" class="k ${c==='lkk'?'lk':'rm'}" title="${t}"><i class="gl"></i><i class="nf"></i><span class="c"><svg viewBox="0 0 24 24">${KX[c==='lkk'?'lock':'bin']}</svg></span></button></span>`;
    const phx=document.createElement('div');phx.className='hy-phx';phx.innerHTML=hk('lkk','Закрепить фото на этом листе')+hk('rmk','Убрать из книги');
    el.append(phx);let phxOn=null,phxT=0,phxOn0='';
    /* v396: where the keys stand on the big spread — from the photo's upper corner; a photo narrower than the two keys has them under it, in the middle (they hung out past its edge, over the next page) */
    function phxAt(r,R,zs){const w=phx.offsetWidth,pw=r.width/zs;if(pw<w+20)return {under:true,L:Math.round((r.left-R.left)/zs+pw/2-w/2)+'px',T:Math.round((r.bottom-R.top)/zs+8)+'px'};
      return {under:false,L:Math.round((r.right-R.left)/zs-w-10)+'px',T:Math.round((r.top-R.top)/zs)+'px'};}
    function phxShow(img,id,inBook){clearTimeout(phxT);const r=img.getBoundingClientRect(),R=el.getBoundingClientRect();if(!(r.width>24))return;const q=phRec(id);phxOn={img,id:String(id),inBook};
      phx.classList.toggle('locked',!!q?.locked);phx.classList.toggle('off',!inBook);phx.classList.toggle('is-night',plate.classList.contains('is-night'));phx.querySelector('.lk').title=q?.locked?'Открыть замочек':'Закрепить фото на этом листе';phx.querySelector('.rm').title=inBook?'Убрать из книги':'Удалить фото совсем';
      /* v329: on a card of the strip the two buttons ride on the card itself (they stood still while the card rose); on the big spread they sit at the photo's lower corner, clear of the «потяните» hint */
       const card=img.closest('.hy-fc');const was=phx.classList.contains('on')&&phxOn0===String(id);
       if(card&&fsIn.contains(card)){if(phx.parentNode!==card)card.appendChild(phx);phx.classList.add('in-card');phx.style.left='';/* v331: the keys hang from the photo's upper edge as it is when risen (lifted 7px and grown 9% from its middle) */const lift=7+img.offsetHeight*.045,side=img.offsetWidth*.045;phx.style.top=Math.round(img.offsetTop-lift)+'px';phx.style.right=Math.round(card.clientWidth-img.offsetLeft-img.offsetWidth-side+4)+'px';}
       else{if(phx.parentNode!==el)el.appendChild(phx);phx.classList.remove('in-card');phx.style.right='';/* v367: the screen distances are turned into the plate's own (it is drawn scaled — on a 4K screen the keys hung far above the photo) */const zs=(R.width/el.offsetWidth)||1,P0=phxAt(r,R,zs);phx.classList.toggle('under',P0.under);phx.style.left=P0.L;phx.style.top=P0.T;}
       if(!was){phx.classList.remove('on','swing');void phx.offsetWidth;phx.classList.add('on','swing');}phxOn0=String(id);
      /* v366: on the big spread the keys follow the photo every frame while they are seen (the spread could still move or grow after they came — they stayed hanging in the air above it) */
      if(!card||!fsIn.contains(card)){cancelAnimationFrame(phxShow.f);const track=()=>{if(!phxOn||phxOn.img!==img||!phx.classList.contains('on')||phx.classList.contains('in-card'))return;if(!img.isConnected){phxHide(true);return;}
        const r2=img.getBoundingClientRect(),R2=el.getBoundingClientRect(),z2=(R2.width/el.offsetWidth)||1,{L,T}=phxAt(r2,R2,z2);if(phx.style.left!==L)phx.style.left=L;if(phx.style.top!==T)phx.style.top=T;phxShow.f=requestAnimationFrame(track);};phxShow.f=requestAnimationFrame(track);}}
    function phxHide(now){clearTimeout(phxT);phxT=setTimeout(()=>{phx.classList.remove('on','swing');phxOn=null;phxOn0='';},now?0:320);}
    el.addEventListener('pointerover',e=>{if(!on||carryD||pend||turning)return;if(e.target.closest('.hy-phx')){clearTimeout(phxT);return;}
      const c=e.target.closest('.hy-fc');if(c&&fsIn.contains(c)){const im=c.querySelector('img');if(im)return phxShow(im,c.dataset.id,c.dataset.i!=null);}
      const im=e.target.closest?.('img[data-frame-photo]');if(im&&spEl.contains(im))return phxShow(im,im.dataset.framePhoto,true);phxHide();});
    el.addEventListener('pointerleave',()=>phxHide());
    phx.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();/* v332: the key goes down under the finger as the keys above do */const k=e.target.closest('.k');if(k){k.classList.add('pr');const t0=performance.now(),up=()=>{removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);setTimeout(()=>k.classList.remove('pr'),Math.max(0,150-(performance.now()-t0)));};addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);}},true);
    phx.addEventListener('click',e=>{e.stopPropagation();const o=phxOn;if(!o||pend)return;const q=phRec(o.id);
      if(e.target.closest('.lk')){const v=!q?.locked;phx.classList.toggle('locked',v);setTimeout(()=>phxHide(true),900);/* v331: the lock says nothing (it said «Перенесено» — nothing was moved): its own shackle shows what it is */
        lockNow.set(String(o.id),v);lockMarks();/* v332: the lock keeps the open spread where it is (a lock on a card of the strip opened that card's spread) */rebuild({action:'setPhotoFlag',photoId:o.id,key:'locked',value:v},{i:cur},null);return;}
            if(e.target.closest('.rm')){phxHide(true);
        if(q?.locked){denyShake(o.img);window.OCHERKI_SAY?.('Фото закреплено замочком — сначала откройте замочек');return;}
        if(o.inBook){flyOut(o.id,o.img.getBoundingClientRect(),()=>rebuild({action:'setPhotoFlag',photoId:o.id,key:'outOfBook',value:true},{ph:o.id},()=>send({action:'setPhotoFlag',photoId:o.id,key:'outOfBook',value:false})),o.img);return;}
        const r=o.img.getBoundingClientRect(),PP2=window.OCHERKI_PAPER,c=o.img.closest('.hy-fc');if(c)c.classList.add('gone');
        /* v396: the photo flies into the bin (the «удалить» key), which grows and lights as it takes it; «вернуть» stays where it lay */
        flyBin(o.img,r,()=>{if(PP2?.dust)try{PP2.dust({label:'вернуть фото',hold:120,rect:{left:r.left,top:r.top,width:r.width,height:r.height},rot:0,undo:()=>rebuild({action:'restorePhotos'},null,null)});}catch(_){}});
        rebuild({action:'removePhotos',ids:[o.id]},null,()=>send({action:'restorePhotos'}));}});
    function flyBin(img,r,after){const dk=plate.querySelector('.hy-kc[data-a="del"]'),k=dk?.querySelector('.k')||dk,t=k?.getBoundingClientRect();
      if(!t||!t.width||matchMedia('(prefers-reduced-motion: reduce)').matches){after?.();return;}
      const f=document.createElement('img');f.src=img.currentSrc||img.src;f.alt='';
      Object.assign(f.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',objectFit:'cover',margin:0,zIndex:2147483300,pointerEvents:'none',borderRadius:'2px',boxShadow:'0 10px 24px rgba(20,14,6,.35)',transformOrigin:'50% 50%'});
      document.body.appendChild(f);const dx=t.left+t.width/2-(r.left+r.width/2),dy=t.top+t.height/2-(r.top+r.height/2),s=Math.max(.06,Math.min(.5,t.width*.6/Math.max(r.width,r.height)));
      dk.classList.add('hy-act');
      const a=f.animate([{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},{transform:`translate(${dx*.45}px,${dy*.45-40}px) scale(${(1+s)/2}) rotate(-6deg)`,opacity:1,offset:.45},{transform:`translate(${dx}px,${dy}px) scale(${s}) rotate(-10deg)`,opacity:0}],{duration:760,easing:'cubic-bezier(.45,.05,.4,1)',fill:'forwards'});
      a.onfinish=()=>{f.remove();setTimeout(()=>dk.classList.remove('hy-act'),420);after?.();};}
    /* the locked photographs show their lock on the open spread */
    /* v330: a lock mark that is still wanted is kept and only moved (it was taken off and drawn anew at every rebuild — it blinked) */
    /* v331: the mark is the photo's visible box (an enlarged photo's own box reached past its page — a large frame not matching the sheet);
       a lock just opened or shut shows so at once (the book's state comes a moment later); the marks go with the spread they belong to */
    const lockNow=new Map();const lockClear=()=>el.querySelectorAll('.hy-lkm').forEach(x=>{if(x.dataset.gone)return;x.dataset.gone='1';delete x.dataset.id;x.style.animation='none';x.style.transition='opacity .25s ease';x.style.opacity='0';setTimeout(()=>x.remove(),280);});
    const visBox=im=>{let r=im.getBoundingClientRect();let L=r.left,T=r.top,Rr=r.right,B=r.bottom;for(let a=im.parentElement;a&&a!==spEl;a=a.parentElement){const cs=getComputedStyle(a);if(cs.overflow!=='visible'||a.classList.contains('dpk-page')){const q=a.getBoundingClientRect();L=Math.max(L,q.left);T=Math.max(T,q.top);Rr=Math.min(Rr,q.right);B=Math.min(B,q.bottom);}if(a.classList.contains('dpk-page'))break;}return {left:L,top:T,width:Math.max(0,Rr-L),height:Math.max(0,B-T)};};
    function lockMarks(){const old=new Map();el.querySelectorAll('.hy-lkm:not([data-gone])').forEach(x=>old.set(x.dataset.id,x));if(!on||turning){old.forEach(x=>x.remove());return;}const R=el.getBoundingClientRect();
      const seen=new Set();spEl.querySelectorAll('img[data-frame-photo]').forEach(im=>{if(im.closest('.hy-was,.hy-fly'))return;const id=String(im.dataset.framePhoto);if(seen.has(id))return;const lk=lockNow.has(id)?lockNow.get(id):!!phRec(id)?.locked;if(lockNow.has(id)&&!!phRec(id)?.locked===lockNow.get(id))lockNow.delete(id);if(!lk)return;const r=visBox(im);if(!(r.width>10&&r.height>10))return;seen.add(id);let b=old.get(id);if(b){old.delete(id);b.classList.add('kept');}else{b=document.createElement('i');b.className='hy-lkm';b.dataset.id=id;el.append(b);}b.style.left=Math.round(r.left-R.left)+'px';b.style.top=Math.round(r.top-R.top)+'px';b.style.width=Math.round(r.width)+'px';b.style.height=Math.round(r.height)+'px';});
      old.forEach(x=>x.remove());}
    addEventListener('message',e=>{if(e.data?.type==='OCHERKI_SAY_FROM_SHEET'&&on)window.OCHERKI_SAY?.(String(e.data.text||''));});
    addEventListener('keydown',e=>{if(pc&&e.key==='Escape'){e.stopPropagation();closePc();}},true);
    // ——— v322: the compositions of the spread, over it
    // the spread makes room for the open plate: it grows smaller from its foot (nothing else moves)
    function cpFit(now){if(!geo)return;const need=cpOpen?Math.max(0,(geo.cpO-geo.cpC)-geo.st):0,k=need?Math.max(.6,(geo.h-need)/geo.h):1;spEl.style.transformOrigin='50% 100%';
      if(now){spEl.style.transition='none';spEl.style.scale=k===1?'':String(k);void spEl.offsetWidth;spEl.style.transition='';}else spEl.style.scale=k===1?'':String(k);setTimeout(lightBig,520);}
    /* v392: the present one is told by its frame (the chosen frame, as on the little spreads) — the pale word «сейчас» under it went */const cpCard=(id,lab,now)=>`<button type="button" class="hy-cv wait${now?' now cur':''}" data-id="${esc(id)}"><span class="hy-cv-p"><i class="hy-cv-l"></i><i class="hy-cv-r"></i></span></button>`;/* v396: no caption under a variant at all — it stands in the plate's middle */
    function cpMini(b,v,lamp){const [l,r]=b.querySelectorAll('.hy-cv-p>i');l.innerHTML=v.left||'';r.innerHTML=v.right||'';b.classList.toggle('single',!!v.single);if(lamp){/* v326: it lights up as a lamp does — the stripes stay under it until it is bright */[l,r].forEach(x=>x.animate([{opacity:0,filter:'brightness(.55)'},{opacity:.6,filter:'brightness(.8)',offset:.45},{opacity:1,filter:'none'}],{duration:1100,easing:'cubic-bezier(.4,0,.2,1)'}));setTimeout(()=>b.classList.remove('wait'),1100);}else b.classList.remove('wait');
      const [pw,ph]=BKo()?.size?.()||[1000,1000];b.querySelectorAll('.page-canvas-host').forEach(h=>{const c=h.querySelector(':scope>.page-canvas');if(!c)return;const w=h.clientWidth,hh=h.clientHeight;if(!(w>1&&hh>1))return;const k=Math.min(w/pw,hh/ph);Object.assign(c.style,{width:pw+'px',height:ph+'px',transform:`scale(${k})`,transformOrigin:'0 0',left:Math.round((w-pw*k)/2)+'px',top:Math.round((hh-ph*k)/2)+'px'});});}
    // v323: at rest the plate shows the spread's composition as it is now and where it stands; a press shows the others
    function cpRest(){if(cpOpen||!on)return;const t=BKo()?.thumb?.(cur),c=BKo()?.compositions?.(cur),many=!!c?.list?.some(x=>x.id!==c.now);
      /* v396: the spread changed — the old composition stays on top and dissolves into the new one (the card went blank, then the new one popped in) */
      const o=cpIn.querySelector('.hy-cv.rest:not(.wait)');let g=null;if(o){const r=o.getBoundingClientRect(),pr=cpIn.getBoundingClientRect();g=o.cloneNode(true);g.classList.remove('rest');g.classList.add('hy-ghost');g.setAttribute('aria-hidden','true');
        Object.assign(g.style,{position:'absolute',left:(r.left-pr.left)+'px',top:(r.top-pr.top)+'px',width:r.width+'px',height:r.height+'px',margin:'0',pointerEvents:'none',zIndex:'2'});}
      cpIn.innerHTML=cpCard(c?.now||'auto','',true)+`<div class="hy-cp-t">${cap.innerHTML}</div>`;const b=cpIn.querySelector('.hy-cv');b.classList.add('rest');cp.classList.toggle('none',!many);
      if(g){if(getComputedStyle(cpIn).position==='static')cpIn.style.position='relative';cpIn.appendChild(g);}
      const melt=()=>{if(g)g.animate([{opacity:1},{opacity:0}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).onfinish=()=>g.remove();};
      /* the little spread of the rows is copied as it is drawn (its own scale), only made larger */
      requestAnimationFrame(()=>{const src=thOf(cur);if(!b.isConnected){g?.remove();return;}if(!src||!geo){if(t)cpMini(b,t);melt();return;}const ps=src.querySelectorAll(':scope>.hy-p'),is=b.querySelectorAll('.hy-cv-p>i');b.classList.toggle('single',src.classList.contains('single'));b.classList.remove('wait');
        const box=is[0].getBoundingClientRect(),k=box.height/(geo.th||1);is.forEach((x,q)=>{/* v332: an empty half stays empty (the cover's mini showed a white page beside it) */if(!ps[q]?.childNodes.length){x.replaceChildren();return;}const w=document.createElement('div');w.style.cssText=`position:absolute;left:0;top:0;width:${geo.tw/2}px;height:${geo.th}px;transform:scale(${k});transform-origin:0 0`;w.append(...[...(ps[q]?.childNodes||[])].map(n=>n.cloneNode(true)));x.replaceChildren(w);});melt();});}
    /* v327: whether a spread has other compositions is known before it is asked — they are tried quietly while one looks at the
       spread (the boy came, the strip blinked, and only then «других нет») */
    const cpKnown=new Map();let cpProbeT=0;
    function cpKey(i){return i+'|'+(builtSig||'');}
    /* v328: all the other compositions of the spread are tried quietly beforehand (only those that differ from what stands);
       the plate then shows exactly them — no card appears to vanish again and the row no longer slides to the left */
    let cpRun=null;
    function cpProbeRun(i,cb){const k=cpKey(i);if(cpKnown.has(k)){cb?.(cpKnown.get(k));return;}if(cpRun&&cpRun.k===k){if(cb)cpRun.cbs.push(cb);return;}
      let c=null;try{c=BKo()?.compositions?.(i);}catch(_){}if(!c||!c.list.length){const v={n:0,vars:[]};cpKnown.set(k,v);cb?.(v);return;}
      const seen=new Set();try{const l=BKo()?.lookNow?.(i);if(l)seen.add(l);}catch(_){}/* v332: and one in the same composition as another (only another photo in it) is not offered either */const seenSh=new Set();try{const z=BKo()?.shapeNow?.(i);if(z)seenSh.add(z);}catch(_){}const seenMini=new Set();try{const m0=BKo()?.thumb?.(i);if(m0)seenMini.add(String((m0.left||'')+(m0.right||'')).replace(/(?:blob:|data:image\/)[^"')&]+/g,'').replace(/\s+/g,' '));}catch(_){}const lockedHere=(info[i]?.pg||[]).filter(p=>p&&p.phId&&phRec(p.phId)?.locked).map(p=>p.phId);const ids=c.list.filter(x=>x.id!==c.now),vars=[];let j=0;const run={k,cbs:cb?[cb]:[]};cpRun=run;
      const idle=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>16}),30));
      const step=dl=>{if(cpRun!==run)return;if(carryD||turning||pend){setTimeout(()=>idle(step),300);return;}const t0=performance.now();
        while(j<ids.length&&(performance.now()-t0<40||!dl)){const x=ids[j++];let v=null;try{v=BKo()?.variant?.(i,x.id);}catch(_){}/* v329: a variant that would take a locked photograph off this spread is not offered, nor one that looks the same as another *//* v332: the little picture is two pages (it was read as «[object Object]» — every variant after the first looked «the same» and was dropped) */const mh=v?String((v.mini?.left||'')+(v.mini?.right||'')):'',mk=mh.replace(/(?:blob:|data:image\/)[^"')&]+/g,'').replace(/\s+/g,' ');
            if(v&&!(v.look&&seen.has(v.look))&&!(v.shape&&seenSh.has(v.shape))&&!seenMini.has(mk)&&lockedHere.every(id=>mh.includes('data-frame-photo="'+id+'"'))){if(v.look)seen.add(v.look);if(v.shape)seenSh.add(v.shape);seenMini.add(mk);vars.push({id:x.id,label:x.label,mini:v.mini,single:!!v.single});}if(dl&&dl.timeRemaining()<6)break;}
        if(j<ids.length){idle(step);return;}const res={n:vars.length,vars};cpKnown.set(k,res);cpRun=null;run.cbs.forEach(f=>{try{f(res);}catch(_){}});if(i===cur)cpMark();};
      idle(step);}
    function cpProbe(){clearTimeout(cpProbeT);const i=cur,k=cpKey(i);if(!on||cpKnown.has(k))return cpMark();/* v363: in the vitrine nothing is tried by itself — the plate's «загрузить варианты» asks */if(VT())return cpAsk();
      cpProbeT=setTimeout(()=>{if(!on||i!==cur||cpOpen||carryD||turning||pend)return cpProbe();cpProbeRun(i);},900);}
    function cpAsk(){if(!VT())return;const a=cp.querySelector('.hy-cp-ask');if(!a)return;const v=cpKnown.get(cpKey(cur));const t=cpOpen?'скрыть варианты':v&&v.n===0?'других вариантов нет':cpRun?'варианты подбираются':'загрузить варианты';a.classList.toggle('on',cpOpen);a.classList.toggle('dim',!cpOpen&&!!v&&v.n===0);if(a.textContent!==t){if(window.__ocFadeHtml)window.__ocFadeHtml(a,t);else a.textContent=t;}}
    function cpMark(){if(VT())return cpAsk();const v=cpKnown.get(cpKey(cur));if(v&&v.n===0)cp.classList.add('none');const none=cp.classList.contains('none');const a=cp.querySelector('.hy-cp-ask');if(a){const t=none?'других композиций нет':'показать композиции';if(a.textContent!==t)a.textContent=t;}}
    function cpSync(){const own=BKo()?.own?.(cur)||'auto';cpProbe();cp.classList.toggle('own',cpOpen&&own!=='auto'&&!cpPick);cp.classList.toggle('picking',!!cpPick);}
    function cpShow(){if(!on||cpOpen||!geo)return;const c=BKo()?.compositions?.(cur);hintDone(3);
      if(!c||!c.list.length||cpKnown.get(cpKey(cur))?.n===0){cpSay.textContent='у этого разворота других композиций нет';cp.classList.add('said');clearTimeout(cpSay.t);cpSay.t=setTimeout(()=>cp.classList.remove('said'),2600);return;}
      cpOpen=true;cpAt=cur;cpNow=c.now;cpPick=null;const n0=++cpN;cp.classList.add('open');if(!VT()){vSink(true);cp.animate([{height:geo.cpC+'px'},{height:geo.cpO+'px'}],{duration:420,easing:'cubic-bezier(.3,.7,.3,1)'});cp.style.height=geo.cpO+'px';cpFit();}cpAsk();
      const at=cur;cpSync();
      const lay=res=>{if(n0!==cpN||!cpOpen||cpAt!==at)return;cp.classList.remove('busy');kitePlace(false);cpSay.textContent='';cp.classList.remove('said');
        if(!res.n){cpSay.textContent='других композиций у этого разворота нет';cp.classList.add('said');setTimeout(()=>{if(n0===cpN&&cpOpen)cpClose();},1600);return;}
        const list=[{id:c.now,label:''},...res.vars];cpIn.innerHTML=list.map(x=>cpCard(x.id,x.label,x.id===c.now)).join('');
        const t=BKo()?.thumb?.(cur),b0=cpIn.querySelector('.hy-cv.now');if(t&&b0){const tt=t.single&&!t.right&&t.left?{...t,left:'',right:t.left}:t;cpMini(b0,tt);}
        cpIn.querySelectorAll('.hy-cv').forEach((b,k)=>{/* v386: they light up one after another, softly (all came at once) */b.animate([{opacity:0},{opacity:1}],{duration:700,delay:80+k*160,easing:'cubic-bezier(.4,0,.2,1)',fill:'backwards'});
          /* v332: each card comes with its picture already in it (empty striped cards stood first) */const v=res.vars[k-1];if(v)cpMini(b,{...v.mini,single:v.single});});
        cpArrows();};
      if(cpKnown.has(cpKey(at)))lay(cpKnown.get(cpKey(at)));
      else{/* v332: no empty cards while the variants are sought — the present one and the boy with the kite */cpIn.innerHTML=cpCard(c.now,'',true);
        const t=BKo()?.thumb?.(cur),b0=cpIn.querySelector('.hy-cv.now');if(t&&b0)cpMini(b0,t);cp.classList.add('busy');setTimeout(()=>{if(n0===cpN&&cpOpen)kitePlace(true);},200);
        clearTimeout(cpProbeT);cpProbeRun(at,res=>setTimeout(()=>lay(res),cpIn.querySelector('.hy-cv.ph')?250:0));}}
    /* v328: more than four — arrows at the plate's ends move along by one */
    function cpArrows(){const r=cp.querySelector('.hy-cp-rail');let a=cp.querySelector('.hy-cp-ar');if(!a){a=document.createElement('span');a.className='hy-cp-ar';a.innerHTML='<button type="button" class="l" aria-label="Назад">‹</button><button type="button" class="r" aria-label="Дальше">›</button>';cp.appendChild(a);
        a.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;const w=(cpIn.querySelector('.hy-cv')?.getBoundingClientRect().width||160)+14;r.scrollBy({left:b.classList.contains('l')?-w:w,behavior:'smooth'});});/* v386: the row moves under the hand as the photographs' row does — the wheel turns it sideways, a press and pull drags it */r.addEventListener('wheel',e=>{if(r.scrollWidth<=r.clientWidth+4)return;const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(!d)return;e.preventDefault();r.scrollLeft+=d;},{passive:false});
        r.addEventListener('pointerdown',e=>{if(e.button!==0||r.scrollWidth<=r.clientWidth+4)return;const x0=e.clientX,s0=r.scrollLeft;let mv=false;const m=ev=>{const dx=ev.clientX-x0;if(!mv&&Math.abs(dx)<6)return;mv=true;r.scrollLeft=s0-dx;},u=()=>{removeEventListener('pointermove',m);removeEventListener('pointerup',u);if(mv){const k=ev2=>{ev2.stopPropagation();ev2.preventDefault();};r.addEventListener('click',k,{capture:true,once:true});setTimeout(()=>r.removeEventListener('click',k,{capture:true}),50);}};addEventListener('pointermove',m);addEventListener('pointerup',u);});
        r.addEventListener('scroll',()=>cpArrows.upd?.(),{passive:true});}
      cpArrows.upd=()=>{const more=r.scrollWidth>r.clientWidth+4;a.classList.toggle('on',more&&cpOpen);a.querySelector('.l').disabled=r.scrollLeft<4;a.querySelector('.r').disabled=r.scrollLeft>r.scrollWidth-r.clientWidth-4;};requestAnimationFrame(cpArrows.upd);}
    function cpClose(now){clearTimeout(cpT);cpN++;cp.querySelector('.hy-cp-ar')?.classList.remove('on');kite.classList.remove('on');cp.classList.remove('busy');if(cpPick&&!now){cpPick=null;choose(cur,'after');}cpPick=null;if(!cpOpen){cpSync();return;}cpOpen=false;cp.classList.remove('open','picking','own','said');vSink(false);cpAsk();
      /* v392: the variants go as they came — one after another, the last first — and only then the plate shows the spread's own look again */
      if(VT()){const cv=[...cpIn.querySelectorAll('.hy-cv')];if(now||!cv.length){cpIn.innerHTML='';cpRest();cpSync();return;}const N0=cpN,n=cv.length,st=Math.min(110,640/n);
        cv.forEach((b,k)=>{b.getAnimations().forEach(a=>a.cancel());b.animate([{opacity:1},{opacity:0}],{duration:420,delay:(n-1-k)*st,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});});
        setTimeout(()=>{if(cpOpen||cpN!==N0)return;cpIn.innerHTML='';cpRest();cpSync();},420+(n-1)*st);cpSync();return;}
      if(now||!geo){cp.style.height=(geo?geo.cpC:46)+'px';cpIn.innerHTML='';cpRest();cpFit(true);return;}
      cp.animate([{height:geo.cpO+'px'},{height:geo.cpC+'px'}],{duration:380,easing:'cubic-bezier(.45,.05,.3,1)'});cp.style.height=geo.cpC+'px';const N0=cpN;setTimeout(()=>{if(!cpOpen&&cpN===N0)cpRest();},400);cpFit();cpSync();}
    function cpPreview(id){if(id===cpNow){if(cpPick){cpPick=null;choose(cur,'after');}cpSay.textContent='';cpIn.querySelectorAll('.hy-cv').forEach(b=>b.classList.toggle('cur',b.dataset.id===cpNow));cpSync();return;}
      const v=BKo()?.variant?.(cur,id);if(!v)return;cpPick=id;[[Lp,v.full.left],[Rp,v.full.right]].forEach(([p,h])=>{p.querySelector('.bk-in').innerHTML=h?`<div class="bk-host">${h}</div>`:'';p.classList.toggle('blank',!h);});spEl.classList.toggle('single',!!v.single);BKo()?.scale?.();lightBig();
      spEl.animate([{opacity:.45},{opacity:1}],{duration:300,easing:'ease-out'});const c=v.changed||0,w=c%10===1&&c%100!==11?'разворот':c%10>=2&&c%10<=4&&(c%100<10||c%100>=20)?'разворота':'разворотов';cp.querySelector('.hy-cp-ch').textContent=c?`текст перетечёт: изменятся ещё ${c} ${w}`:'изменится только этот разворот';
      cpIn.querySelectorAll('.hy-cv').forEach(b=>b.classList.toggle('cur',b.dataset.id===id));cpSync();}
    function cpKeep(id){const B=BKo();if(!B?.compose)return;let at=cur;try{at=B.compose(cur,id);}catch(_){}cpPick=null;const old=snapshot();cpClose(true);build(old);choose(Math.max(0,Math.min(n-1,at)),false);
      window.OCHERKI_SHOW_TOAST?.(id==='auto'?'Как выберет книга':'Сохранено');}
    let vSinkT=0;function vSink(o){if(!VT())return;clearTimeout(vSinkT);const k=fs.querySelector('.hy-fs-k');if(o){el.classList.add('hy-vclip','hy-vopen');}else{el.classList.remove('hy-vopen');vSinkT=setTimeout(()=>el.classList.remove('hy-vclip'),700);}
      const h=o?'варианты':'фото<br>книги';if(k&&k.innerHTML!==h){if(window.__ocFadeHtml)window.__ocFadeHtml(k,h);else k.innerHTML=h;}}
    cp.addEventListener('click',e=>{const t=e.target;if(VT()&&t.closest('.hy-cp-ask')){e.stopPropagation();if(cpOpen)cpClose();else cpShow();return;}if(t.closest('.hy-cp-ask')||(!cpOpen&&t.closest('.hy-cv')))return cpShow();if(t.closest('.hy-cp-x'))return cpClose();
      const b=t.closest('.hy-cv');if(b){if(!b.classList.contains('wait'))cpPreview(b.dataset.id);return;}
      if(t.closest('.hy-cp-ok')){if(cpPick)cpKeep(cpPick);return;}if(t.closest('.hy-cp-no'))return cpPreview(cpNow);if(t.closest('.hy-cp-back'))return cpKeep('auto');
      if(!cpOpen&&!t.closest('button'))cpShow();});
    cp.addEventListener('wheel',e=>{if(!cpOpen)return;const r=cp.querySelector('.hy-cp-rail');if(r.scrollWidth<=r.clientWidth)return;e.preventDefault();r.scrollLeft+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY);},{passive:false});
    // the boy with the kite stands on the plate's upper edge while the compositions are laid out (as on «Так ляжет»)
    /* v389: the boy stands only while something is really being made — the book read in, the compositions sought, the book laid anew;
       when the last of them ends he goes, whichever ended last (he stayed when the book finished while the compositions' plate was open) */
    const kiteWanted=()=>on&&((kiteLoad&&!fillDone)||(cpOpen&&cp.classList.contains('busy'))||!!busyHide.k);
    setInterval(()=>{if(kite.classList.contains('on')&&!kiteWanted())kite.classList.remove('on');},500);
    function kitePlace(on1){if(!on1){if(!kiteWanted())kite.classList.remove('on');return;}
      const R=cp.getBoundingClientRect(),w=kite.offsetWidth||240;const fx=Math.min(R.right-150,R.left+R.width*.8);kite.style.left=Math.round(fx-w*.76)+'px';kite.style.top=Math.round(R.top-w*.863+6)+'px';kite.getBoundingClientRect();kite.classList.add('on');}
    // ——— v322: the spread is leafed as the book is: a leaf turns over the spine
    let turning=false,lastLeaf=0;
    function leaf(d){if(!on||turning||carryD||pend||pc)return;hintDone(4);const j=cur+d;if(j<0||j>=n)return;lastLeaf=performance.now();turnTo(j);}
    // v323: the leaf turns as in the book — the book's own curl (the paper bends, its shade runs along the bend); the room's light
    // stays where it is in the room while the paper moves under it
    function turnTo(j){const d=j>cur?1:-1,single0=spEl.classList.contains('single'),sp1=(BKo()?.spreadLite||BKo()?.spread)?.call(BKo(),j);if(!sp1)return choose(j,true);
      /* v325: a single page (the covers) turns too, as in the book */if(!window.OCHERKI_CURL)return choose(j,true);
      const r=Lp.getBoundingClientRect(),W=r.width,H=r.height,X0=r.left,Y0=r.top;if(!(W>20))return choose(j,true);
      const room=`translate(${-X0}px,${-Y0}px)`,bg=getComputedStyle(Rp).backgroundColor||'#fbf7ef';
      /* v349: each page is held on its own paper — a dark page on dark (on the light paper a fine light line showed by the spine
         at the end of each turn, under the leaf's edge: the shade down the middle seemed to blink) */
      const paperOf=P=>{const Wp=P.getBoundingClientRect().width*.9;let c0=bg;const all=P.querySelectorAll('.bk-host,.bk-host *');for(let i=0;i<all.length&&i<80;i++){const e=all[i];if(e.getBoundingClientRect().width<Wp)continue;const c=getComputedStyle(e).backgroundColor;if(c&&!/rgba\([^)]*,\s*0\)$/.test(c)&&c!=='transparent')c0=c;}return c0;};
      const clone=(P,k)=>{if(P.classList.contains('blank'))return null;const h=P.querySelector('.bk-host')?.cloneNode(true);if(!h)return null;h.style.overflow='hidden';h.style.background=paperOf(P);
        h.insertAdjacentHTML('beforeend',`<i class="bk-lt bk-rl" style="transform:translate(${-(X0+k*W)}px,${-Y0}px)"><b class="bk-sun"></b><b class="bk-eve"></b><b class="bk-beam"></b></i>`);return h;};
      const flap=(el,[a,b,c,dd,e,f])=>{const lt=el.querySelector('.bk-rl');if(!lt)return;const k=a*dd-b*c;if(Math.abs(k)<1e-6)return;
        lt.style.transform=`matrix(${dd/k},${-b/k},${-c/k},${a/k},${(c*f-dd*e)/k},${(b*e-a*f)/k}) ${room}`;};
      const oldL=clone(Lp,0),oldR=clone(Rp,1);const from=cur;turning=true;try{lockClear();heroAskClose(true);}catch(_){}lastLeaf=performance.now();
      /* v324: the old spread is held still on top while the new one is put and its photographs are decoded; the leaf starts only then
         (it started at once: the leaf carried photos not yet drawn, cropped otherwise than a moment later) */
      /* v326: the old pages are held whole — paper, photographs and the window's light on them — inside the spread itself
         (they were held without the light: the spread went white a moment before the leaf) */
      const hold=document.createElement('div');hold.className='hy-hold';hold.style.cssText='position:absolute;inset:0;z-index:20;pointer-events:none';
      [Lp,Rp].forEach(P=>{if(getComputedStyle(P).visibility==='hidden')return;const h=P.cloneNode(true);h.classList.remove('hy-L','hy-R');h.style.position='absolute';h.style.left=P.offsetLeft+'px';h.style.top=P.offsetTop+'px';h.style.width=P.offsetWidth+'px';h.style.height=P.offsetHeight+'px';h.style.margin='0';hold.appendChild(h);});/* v353: and the spine's shade over them, as on the spread itself (the gutter vanished for a moment before the leaf) */{const g=spEl.querySelector(':scope>.bk-gutter');if(g)hold.appendChild(g.cloneNode(true));}spEl.appendChild(hold);
      const landing=d>0?Lp:Rp,wasBlank=landing.classList.contains('blank');choose(j,false);spEl.classList.toggle('single',single0);
      const fin=()=>{Lp.classList.remove('hold');Rp.classList.remove('hold');spEl.classList.toggle('single',!!sp1.single);turning=false;hold.remove();lightBig();};
      const ims=[...Lp.querySelectorAll('img'),...Rp.querySelectorAll('img')];
      Promise.race([Promise.all(ims.map(im=>im.decode?im.decode().catch(()=>{}):0)),new Promise(r=>setTimeout(r,140))]).then(()=>requestAnimationFrame(()=>{
        const newL=clone(Lp,0),newR=clone(Rp,1);/* v325: as in the book — the side the leaf comes down on is held empty only when it was empty */landing.classList.toggle('hold',wasBlank);
        let ok=false;try{ok=!!window.OCHERKI_CURL({forward:d>0,oldL,oldR,newL,newR,X0,Y0,S:W,H,lift:.15,soft:true,seam:true,flatGutter:d>0?!sp1.single:!single0,flap,back:()=>choose(from,false),done:fin});}catch(_){ok=false;}
        if(!ok){fin();return;}const c=[...document.querySelectorAll('.bq-curl')].pop();if(c){/* v325: over the spread, as the book puts it (it turned under the Рукопись: only its edge showed above the page) */c.style.zIndex='2147483085';c.classList.add('bk-curl','hy-curl');c.style.setProperty('--rk-beam',el.style.getPropertyValue('--rk-beam'));}
        requestAnimationFrame(()=>hold.remove());setTimeout(()=>{if(turning)fin();},2600);}));}
    lfL.addEventListener('click',()=>leaf(-1));lfR.addEventListener('click',()=>leaf(1));
    spEl.addEventListener('wheel',e=>{if(!on)return;e.preventDefault();const now=performance.now();if(now-lastLeaf<520)return;const v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(v)<4)return;leaf(v>0?1:-1);},{passive:false});
    // the photographs on the spread are moved and scaled in their frames as in the book; a quote changes by its pencil
    let framed=false;function frameOn(){if(framed)return;try{BKo()?.framing?.(spEl);framed=true;}catch(_){}}
    /* v390: for measuring — the same rebuild a press or a drag makes */window.__ocRkFly=(id,from)=>{flyOut(id,from,()=>{window.__ocRkFlown=performance.now();});return true;};window.__ocRkRebuild=(cmd,keep)=>{if(!on)return false;if(cmd&&cmd.kind&&!cmd.action){addKind(cmd.kind,curAfter());return true;}rebuild(cmd,keep||{i:cur},null);return true;};
    window.__ocRkRefresh=()=>{if(!on)return false;try{BKo()?.relayout?.();}catch(_){}const old=snapshot();build(old);choose(Math.min(cur,n-1),'after');return true;};
    // ——— v322: three quiet words the first time «Рукопись» opens — each goes once what it tells has been done
    const HINTS=[[1,'Перетащите миниатюру, чтобы поменять порядок листов',()=>left],[4,'Листайте развороты клавишами ← → или колесом мыши',()=>spEl],[2,'Перетащите фото на страницу разворота',()=>fs],[3,'Нажмите — и выберите, как ляжет разворот',()=>cp]];
    let hintEl=null,hintK=0;const hintSeen=k=>{try{return localStorage.getItem('ocherkiRkHint'+k)==='1';}catch(_){return true;}};
    function hintNext(){if(!on||hintEl||gathered)return;const h=HINTS.find(x=>!hintSeen(x[0]));if(!h)return;hintK=h[0];/* v368: each hint is shown once — it counts as seen as soon as it has come (it came back every time «Рукопись» opened) */try{localStorage.setItem('ocherkiRkHint'+hintK,'1');}catch(_){}const R=h[2]().getBoundingClientRect();hintEl=document.createElement('div');hintEl.className='hy-hintb k'+hintK;hintEl.innerHTML=`<span>${h[1]}</span><button type="button" aria-label="Понятно">×</button>`;el.appendChild(hintEl);
      const w=hintEl.offsetWidth,hh=hintEl.offsetHeight;const x=R.left+R.width/2-w/2;let y=hintK===3?R.bottom+10:hintK===1?R.top+6:R.top-hh-12;
      /* v357: in the vitrine a hint never lies on what it speaks of — over the thumbnails' frame it stands in the free strip under the keys */
      if(VT()&&(hintK===1||hintK===4)){const lb=Math.max(0,...[...document.querySelectorAll('#vtTop .lab,#vtTop .tag')].map(e=>e.getBoundingClientRect()).filter(q=>q.width&&q.left<R.right&&q.right>R.left&&q.bottom<R.top).map(q=>q.bottom));y=hintK===1?Math.round((lb+R.top-hh)/2):R.top-hh-14;}Object.assign(hintEl.style,{left:Math.max(12,Math.min(innerWidth-w-12,x))+'px',top:Math.max(12,y)+'px'});
      hintEl.animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:500,easing:'ease-out'});hintEl.querySelector('button').addEventListener('click',()=>hintDone(hintK));}
    function hintDone(k){try{localStorage.setItem('ocherkiRkHint'+k,'1');}catch(_){}if(hintEl&&hintK===k){const e=hintEl;hintEl=null;e.animate([{opacity:1},{opacity:0}],{duration:360,fill:'forwards'}).onfinish=()=>e.remove();setTimeout(hintNext,1600);}}
    /* v340: the chapters at the medallion's tag — «‹ Глава N ›» turns to the first spread of the chapter before or after */
    function chAt(){const st=[];for(let i=0;i<n;i++){if(thOf(i)?.querySelector('.hy-chn')?.textContent.trim())st.push(i);}let k=-1;st.forEach((v,q)=>{if(v<=cur)k=q;});if(k>=0&&k===st.length-1&&cur>st[k]&&!info[cur]?.ch)k=st.length;return {st,k};}
    function chNow(){if(!on)return null;const {st,k}=chAt();const nm=k<0?'начало книги':k>=st.length?'конец книги':((thOf(st[k])?.querySelector('.hy-chn')?.textContent||'').split(' · ')[0].trim()||'Глава '+(k+1));return {name:nm,prev:k>0||(k===0&&st[0]>0),next:k+1<st.length};}
    function chStep(d){if(!on||turning||carryD||pend)return;const {st,k}=chAt(),q=Math.max(-1,Math.min(st.length,k))+d;if(q>=st.length||q<-1||(q===-1&&!(k===0&&st[0]>0)))return;const j=q<0?0:st[q];if(j===cur)return;lastLeaf=performance.now();turnTo(j);}
    return {chNow,chStep,show,hide,gather,slide,toStacks,moved:()=>cur!==shownK,isOn:()=>on,firstCh:()=>info.findIndex(x=>x.ch),uid:()=>sheetOfCur()?.pageUid||'',sheet:sheetOfCur,spread:()=>cur};})();
  setInterval(()=>{if(isOpen&&!busy)setBarTitle();},800);
  setInterval(()=>{if(isOpen&&!busy)readLook();},2000);
  // the desk's light for the other screens on it (the book): the lamp's beam over the whole desk, its edges as soft as on the writing
  // sheet, and the writing sheet's place
  window.OCHERKI_DESK_LIGHT={beam:()=>{measureDesk();const P=desk.paper;return beamOf({x:0,y:0,w:innerWidth,h:innerHeight},{x:P.left,y:P.top,w:P.width,h:P.height});},paper:()=>{measureDesk();return Object.assign({},desk.paper);}};
  let preset='',presetAt=-1e9;
  window.OCHERKI_MANUSCRIPT={open,close,back,gather,ungather,slideAway,preset:u=>{preset=String(u||'');activeUid=preset||activeUid;presetAt=performance.now();},spread:()=>HY.isOn()?HY.spread():-1,chNow:()=>HY.isOn()?HY.chNow():null,chStep:d=>HY.chStep(d),allOn:()=>isOpen&&!view&&!HY.isOn(),openCur:()=>{if(!isOpen||busy||view)return;const st=all.querySelector('.rk-st.cur[data-g]')||all.querySelector('.rk-st.ch[data-g]');if(st)openChapter(st.dataset.g);},centerUid:()=>HY.isOn()?HY.uid():view&&G?order[center]||'':'',isOpen:()=>isOpen,freeze:()=>{},activeUid:()=>activeUid,
    frontPick:()=>activeUid?{pageUid:activeUid}:null,groupKey:()=>G?.key||'',structure:()=>st,send:cmd=>send(cmd),flyToEditor:()=>false,sheetOf:()=>null};
})();
// v256: a print taken up from the middle sheet leaves its place there (it stayed on the sheet while the card flew out), and lies
// there again once the card has come down onto it
(()=>{let t=0;addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OCHERKI_PHOTO_CARD')return;const H=document.documentElement;clearTimeout(t);
  if(d.open)H.classList.add('rk-phcard');else t=setTimeout(()=>H.classList.remove('rk-phcard'),1650);});})();
