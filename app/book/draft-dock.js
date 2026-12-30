// v408 — «Черновик» и «Дизайн» на одном экране «Листаю». Книга открыта — у левой шторы язычок «Черновик»: нажал, и книга
// уезжает за правую штору, а из-за левой выезжает черновик — тот же разворот, где пишут прямо на странице. Под ним в том же
// лотке, где у книги миниатюры, — кнопки «Фото · Эпизод · Глава · Часть · Письмо · Герой · Пояснение». У правой шторы язычок
// «Дизайн»: нажал — черновик уходит влево, книга выезжает справа, открытая на том развороте, где стоял курсор.
// Слова из черновика уходят в книгу сами (через полторы-две секунды тишины и при каждом уходе из черновика): обложка,
// начальные и последние листы остаются как были; «назад» (Ctrl+Z) отменяет и это.
(()=>{const H=document.documentElement;if(!document.querySelector('.shell'))return;
  const $=s=>document.querySelector(s),D=()=>window.OCHERKI_DESKBOOK,BK=()=>window.__ocherkiBook;
  const CURT=250,DUR=680,EASE='cubic-bezier(.45,0,.25,1)';
  const ROWS=[['photo','Фото'],['ep','Эпизод'],['chap','Глава'],['part','Часть'],['doc','Письмо'],['hero','Герой'],['note','Пояснение']];
  let frame=null,W=null,loadedFor=null,on=false,busy=false,saveT=0,anims=[],shift=0,dirty=false,prep=null;const T={};window.__ocDraftT=T;
  /* v410: the top keys are gone in «Листаю» — every way out is a tongue at the curtains: «Черновик» and «Ещё» at the left one,
     «Дизайн», «Архив семьи» and «Мои книги» at the right one. The one you are on is lit; the others stand dimmed, a little into
     the curtain, and come out and glow under the hand */
  const tab=(side,word,arrow,k)=>{const b=document.createElement('button');b.type='button';b.className='vt-wtab dk '+side+(k?' sm '+k:'');
    b.innerHTML=k?`<span class="t">${word}</span>`:`<span class="a">${arrow}</span><span class="t">${word}</span><i class="ax" aria-hidden="true"></i>`;(document.querySelector('.shell')||document.body).appendChild(b);return b;};
  const tabL=tab('l','черновик','›'),tabR=tab('r','дизайн','‹'),tabM=tab('l','ещё','','more'),tabA=tab('r','архив семьи','','archive'),tabS=tab('r','мои книги','','shelf');
  const SM=[tabM,tabA,tabS];
  for(const [t,k] of [[tabM,'more'],[tabA,'archive'],[tabS,'shelf']])t.addEventListener('click',()=>{if(busy)return;document.querySelector(`#vtTop .vk[data-k="${k}"]`)?.click();});
  /* v411: the draft's buttons are tongues standing on the mat's lower edge, centred under the draft (always lit, glowing under the hand;
     different from the side ones). «Фото», «Герой», «Письмо» open a row of the book's photos above them — no plate, a glowing arrow at
     each end; the photo pressed goes where the caret is. The same tongue again, or Esc, puts the row away */
  const bar=document.createElement('div');bar.className='bk-addbar';bar.innerHTML=ROWS.map(([k,t])=>`<button type="button" data-a="${k}"><span>${t}</span></button>`).join('')
    +'<div class="pk" aria-hidden="true"><button type="button" class="pa l" aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button><div class="pk-r"></div><button type="button" class="pa r" aria-label="Дальше"><svg viewBox="0 0 24 24"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button></div>';
  const pk=bar.querySelector('.pk'),pkR=bar.querySelector('.pk-r');let pkKind=null;
  const pickOff=()=>{pkKind=null;bar.classList.remove('pick');pk.setAttribute('aria-hidden','true');bar.querySelectorAll('button[data-a].on').forEach(b=>b.classList.remove('on'));};
  const pickOn=kind=>{let ph=[];try{ph=W?.__draft?.photos?.()||[];}catch(_){}pkKind=kind;
    pkR.innerHTML=ph.map((src,i)=>`<img data-i="${i}" src="${String(src).replace(/"/g,'&quot;')}" alt="" draggable="false">`).join('')+(kind==='doc'?'<div class="pk-no" data-i="-1" role="button">без скана</div>':'');
    pkR.scrollLeft=0;bar.querySelectorAll('button[data-a]').forEach(b=>b.classList.toggle('on',b.dataset.a===kind));bar.classList.add('pick');pk.setAttribute('aria-hidden','false');};
  pkR.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){pkR.scrollBy({left:e.deltaY});e.preventDefault();}},{passive:false});
  const pkEsc=e=>{if(e.key==='Escape'&&pkKind){pickOff();e.preventDefault();}};addEventListener('keydown',pkEsc);
  bar.addEventListener('click',e=>{if(!on||busy)return;
    const pa=e.target.closest('.pa');if(pa){pkR.scrollBy({left:(pa.classList.contains('l')?-1:1)*pkR.clientWidth*.8,behavior:'smooth'});return;}
    const im=e.target.closest('[data-i]');if(im&&pkKind){const k=pkKind;pickOff();try{frame.focus();W?.__draft?.insertPick(+im.dataset.i,k);}catch(_){}return;}
    const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='photo'||a==='hero'||a==='doc'){if(pkKind===a)pickOff();else pickOn(a);return;}pickOff();try{frame.focus();W?.__draft?.add(a);}catch(_){}});
  /* v412: a tongue whose thing would not go into the book where the caret stands is quiet and does not press */
  const zone=()=>{let ok=null;try{ok=W?.__draft?.can?.()||null;}catch(_){}bar.querySelectorAll('button[data-a]').forEach(b=>{const off=!!ok&&!ok.includes(b.dataset.a);b.classList.toggle('off',off);b.disabled=off;});if(pkKind&&ok&&!ok.includes(pkKind))pickOff();};
  const board=()=>$('.bk-board'),spreadEl=()=>$('.bk-board .bk-spread'),strip=()=>$('.bk-stripv');
  const bookOpen=()=>H.classList.contains('bk-on')&&H.dataset.vtm==='book'&&!!D()?.isOpen?.();
  /* the draft lies exactly where the book's spread lies, its buttons' plate exactly where the thumbnails' plate lies. While the book is
     out, the draft and its plate wait behind the left curtain, already drawn (a layer of their own), so the move is only a slide:
     nothing is measured, drawn or shown during it. All measures are in the board's own pixels. */
  const GAP=64;let restF='',restB='';
  const SHM=110;
  function place(){const bd=board(),sp=spreadEl();if(!bd||!sp||!frame)return null;const o=bd.getBoundingClientRect(),z=o.width/(bd.offsetWidth||o.width)||1,r=sp.getBoundingClientRect();
    if(r.width<100)return null;const L=(r.left-o.left)/z-shift,Tp=(r.top-o.top)/z,Wd=r.width/z,Ht=r.height/z;
    /* v417: room right and below for the pages' own shadows (drawn in the draft, as the book's) */const st={left:Math.round(L)+'px',top:Math.round(Tp)+'px',width:Math.round(Wd)+SHM+'px',height:Math.round(Ht)+SHM+'px'};frame.dataset.m=SHM;for(const k in st)if(frame.style[k]!==st[k])frame.style[k]=st[k];
    /* v420: behind the curtain with its shadow too (a strip of it stood beside the curtain while the draft waited to come out) */restF=`translateX(${Math.round(CURT-SHM-6-(L+Wd))}px)`;restB=restF;
    {const wn=document.querySelector('#vtFrame .win')?.getBoundingClientRect();const edge=wn?(wn.bottom-o.top)/z:Tp+Ht+140,TH=48;
      const sb={left:Math.round(L)+'px',top:Math.round(edge-TH)+'px',width:Math.round(Wd)+'px',height:TH+'px'};for(const k in sb)if(bar.style[k]!==sb[k])bar.style[k]=sb[k];
      const ph=Math.max(56,Math.min(110,Math.round(edge-TH-(Tp+Ht)-46)))+'px';if(bar.style.getPropertyValue('--pkh')!==ph)bar.style.setProperty('--pkh',ph);
      bar.classList.toggle('narrow',Wd<820);restB=restF;}
    if(!on&&!busy){if(frame.style.transform!==restF)frame.style.transform=restF;if(bar.style.transform!==restB)bar.style.transform=restB;}
    return {left:L,iw:bd.offsetWidth||innerWidth};}
  function make(){if(frame)return;const bd=board();if(!bd)return;frame=document.createElement('iframe');frame.className='bk-draft';/* v417: unseen until it comes out from behind the curtain (it stood on its place over the book while it loaded: a piece of the book blinked) */frame.style.visibility='hidden';frame.title='Черновик';frame.src='proba/chernovik.html?embed=1&v=20270101-v420';
    bd.appendChild(frame);bd.appendChild(bar);place();frame.addEventListener('load',()=>{W=frame.contentWindow;loadedFor=BK()?.structure?.()||null;fmt();});}
  /* v416: the draft's pages take the book's format (an upright book had a square draft) */
  function fmt(){try{const z=BK()?.size?.();if(z&&z[0]>0&&z[1]>0)W?.__draft?.format?.(z[0]/z[1]);}catch(_){}}
  /* the book lays itself out anew after its format changes: the draft's frame follows its spread as it does */
  addEventListener('oc-format',()=>{fmt();let k=0;const t=setInterval(()=>{if(on&&!busy)place();if(++k>30)clearInterval(t);},200);});
  const waitReady=async ms=>{const t0=performance.now();while(!(W&&W.__draft&&W.__draft.ready())&&performance.now()-t0<ms)await new Promise(r=>setTimeout(r,40));return !!(W&&W.__draft&&W.__draft.ready());};
  // words written in the draft go to the book (the editor keeps the whole book)
  function save(){clearTimeout(saveT);if(!W?.__draft?.changed?.())return Promise.resolve(false);let secs=null;try{secs=W.__draft.sections();}catch(err){console.warn('draft save',err);return Promise.resolve(false);}
    const f=document.getElementById('v35SheetFrame');if(!f?.contentWindow||!secs)return Promise.resolve(false);
    return new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;removeEventListener('message',hear);try{if(v){W.__draft.saved();dirty=true;keepPlace();}}catch(_){}res(v);};
      const hear=e=>{if(e.data?.type==='OCHERKI_DRAFT_SAVED')setTimeout(()=>{loadedFor=BK()?.structure?.()||loadedFor;fin(true);},30);};addEventListener('message',hear);
      try{f.contentWindow.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',action:'draftReplace',sections:secs,front:(()=>{try{return W.__draft.front?.()||null;}catch(_){return null;}})()},'*');}catch(_){fin(false);}setTimeout(()=>fin(false),4000);});}
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OC_DRAFT'||e.source!==W)return;if(d.ev==='zone'){zone();return;}if(d.ev==='state'&&on){clearTimeout(saveT);saveT=setTimeout(()=>{if(on&&!busy)save();},1800);}});
  /* v420: the place where the words were last written, kept with the book: the next time the draft opens there */
  const placeKey=()=>'oc_draft_at:'+(localStorage.getItem('ocherkiActiveBook')||'');
  const keepPlace=()=>{try{const m=W?.__draft?.mark?.();if(m)localStorage.setItem(placeKey(),JSON.stringify(m));}catch(_){}};
  const lastPlace=()=>{try{return JSON.parse(localStorage.getItem(placeKey())||'null');}catch(_){return null;}};
  // the spread stands scaled (CSS `scale`), and a transform moves it in its own scaled measure: the move is divided by that scale
  const kOf=el=>{const v=getComputedStyle(el).scale;const k=v&&v!=='none'?parseFloat(v):1;return k>0?k:1;};
  // the whole book goes and comes as one: the spread, the thumbnails and their plate, the plates at its sides
  const group=()=>[spreadEl(),strip(),...document.querySelectorAll('.bk-board .bk-keys,.bk-board .bk-vars,.bk-board .bk-notes')].filter(e=>e&&!e.hidden);
  const stop=()=>{anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];};
  /* v410: the plates at the book's sides and the thumbnails' tray follow the book a moment late (LAG), as if pulled by it */
  const LAG=150,lagOf=el=>el===spreadEl()?0:LAG;
  const slide=(el,a,b,keep)=>el.animate([{transform:a},{transform:b}],{duration:DUR,delay:lagOf(el),easing:EASE,fill:keep?'forwards':'backwards',composite:'add'});
  /* the book kept behind the right curtain while the draft is out. v420: put there anew when the window changes its size (out of the
     whole screen the book is scaled otherwise: the old distance set the draft and its tongues to the right of the middle) */
  function hold(){stop();shift=0;const r=place();if(!r)return;shift=(r.iw-CURT+GAP)-r.left;const by=shift;
    anims=group().map(el=>{const x=`translateX(${by/kOf(el)}px)`;return el.animate([{transform:x},{transform:x}],{duration:1,fill:'forwards',composite:'add'});});}
  addEventListener('resize',()=>{for(const ms of [0,120,400,900])setTimeout(()=>{if(on&&!busy)hold();},ms);});
  async function toDraft(){if(on||busy||!bookOpen())return;const st=D().state?.()||{};if(st.busy||st.flipping)return;busy=true;make();fmt();T.t0=performance.now();
    try{if(!await waitReady(6000)){busy=false;return;}
      T.ready=performance.now()-T.t0;const s=BK()?.structure?.();T.reload=0;if(s&&s!==loadedFor){const a=performance.now();W.__draft.reload(s.sections||[]);loadedFor=s;T.reload=performance.now()-a;}
      {const a=performance.now(),at=D().cur();cameFrom=null;if(leftAt&&at===leftAt.book)W.__draft.show?.(Math.min(leftAt.draft,(W.__draft.n?.()||1)-1));else if(at===0&&W.__draft.atCover?.())W.__draft.show?.(0);
        else if(!W.__draft.goMark(draftMark(at))){const ds=draftAtBook(at);if(!(ds&&W.__draft.goSec?.(ds.sid,ds.frac)))W.__draft.show?.(at<=2?1:(W.__draft.n?.()||1)-1);}T.go=performance.now()-a;}
      cameFrom={book:D().cur(),draft:W.__draft.cur(),mark:JSON.stringify(W.__draft.mark())};const r=place();if(!r){busy=false;return;}const outX=(r.iw-CURT+GAP)-r.left;T.start=performance.now()-T.t0;
      H.classList.add('dk-on','dk-move');stop();shift=outX;
      anims=group().map(el=>slide(el,'translateX(0px)',`translateX(${outX/kOf(el)}px)`,true));
      frame.animate([{transform:restF},{transform:'translateX(0px)'}],{duration:DUR,easing:EASE});bar.animate([{transform:restB},{transform:'translateX(0px)'}],{duration:DUR,delay:LAG,easing:EASE,fill:'backwards'});
      frame.style.transform='translateX(0px)';bar.style.transform='translateX(0px)';
      await new Promise(r=>setTimeout(r,DUR+LAG));on=true;H.classList.remove('dk-move');try{frame.focus();W.__draft.focus();}catch(_){}
    }catch(err){console.warn('draft open',err);H.classList.remove('dk-on','dk-move');stop();shift=0;on=false;place();}busy=false;asked();}
  /* v416: the book's spread of each chapter and part, by its pages — the draft and the book find each other by section where no paragraph's start is there to find (photo spreads, openings, parts, empty chapters: both went to the cover) */
  function secStarts(){let secs=(BK()?.structure?.()?.sections)||[],out=[];let prev=-1;
    /* v419: in the draft's order (the front sheets kept where the record has them: one left out of the book sent the draft to its end) */{const o=W?.__draft?.sids?.()||[];if(o.length){const r=id=>{const i=o.indexOf(id);return i<0?1e9:i;};secs=secs.map((x,i)=>[x,i]).sort((a,b)=>r(a[0]?.id)-r(b[0]?.id)||a[1]-b[1]).map(a=>a[0]);}}
    /* v417: every sheet the draft shows (the book's own pages too), not chapters and parts only */secs.forEach(sec=>{if(!sec||sec.included===false)return;const pg=(sec.pages||[]).find(x=>x&&x.included!==false);let at=-1;
      try{at=BK().secSpread?.(sec.id);if(!(at>=0)&&pg){const r=window.__ocherkiPeekPage?.(pg.uid||pg.id,-1,undefined,false,true);if(r)at=r.spread>=0?r.spread:-1;}}catch(_){}
      if(at>=0){if(at<prev)at=prev;prev=at;}out.push({sid:sec.id,at:at>=0?at:-1});});return out;}
  /* a section the book leaves out (an empty chapter or part) leads to the next one it has */
  function bookAtSec(sec){if(!sec)return -1;const L=secStarts(),i=L.findIndex(x=>x.sid===sec.sid);if(i<0)return -1;const n=D().state?.().n||0;
    if(L[i].at<0){const nx=L.slice(i+1).find(x=>x.at>=0)||[...L.slice(0,i)].reverse().find(x=>x.at>=0);return nx?nx.at:-1;}
    const st=L[i].at,nx=(L.slice(i+1).find(x=>x.at>st)||{at:n}).at;return Math.max(st,Math.min(Math.max(st,nx-1),st+Math.round((sec.frac||0)*Math.max(0,nx-st))));}
  function draftAtBook(i){const L=secStarts().filter(x=>x.at>=0);let k=-1;L.forEach((x,j)=>{if(x.at<=i)k=j;});if(k<0)return null;const n=D().state?.().n||0,st=L[k].at,nx=(L.slice(k+1).find(x=>x.at>st)||{at:n}).at;return {sid:L[k].sid,frac:Math.max(0,i-st)/Math.max(1,nx-st)};}
  /* the spread the draft was left on and the book's spread it went to: the book not turned in «Дизайн», the draft comes back where it was */
  let leftAt=null,cameFrom=null;
  /* v420: a place in the draft → the book's spread, and back, by number (see marks in the book, mark/goMark in the draft). Whatever the
     composition, a letter, a photograph and a document each lie on one spread and on one sheet */
  function bookAtMark(m){const M=BK()?.marks?.()||[];if(!m)return -1;if(m.front==='cover')return 0;if(m.head)return M.findIndex(x=>!x.part&&x.secs.includes(m.sid));
    if(m.doc||m.ph){const i=M.findIndex(x=>x.docs.some(d=>m.doc&&d.uid===m.doc||m.ph&&d.ph===m.ph)||m.ph&&x.ph.includes(m.ph));if(i>=0)return i;}
    if(!Number.isFinite(m.off))return -1;const off=m.after?m.off-1:m.off;let best=-1,near=-1;M.forEach((x,i)=>x.text.forEach(t=>{if(t.sid!==m.sid)return;if(t.a<=off){near=i;if(off<t.b&&(best<0||m.ep&&t.ep))best=i;}}));return best>=0?best:near;}
  function draftMark(i){const x=BK()?.marks?.()?.[i];if(!x)return null;if(x.part)return {sid:x.part};const t=x.text.find(t=>t.b>t.a);if(t)return t.a===0?{sid:t.sid,head:true}:{sid:t.sid,off:t.a};
    const sid=x.secs[0];if(!sid)return null;if(x.docs.length)return {sid,doc:x.docs[0].uid,ph:x.docs[0].ph};if(x.ph.length)return {sid,ph:x.ph[0],off:near(i,sid)};return null;}
  /* a photograph the draft does not show: the letter its spread stands after */
  function near(i,sid){const M=BK().marks();for(let j=i;j>=0;j--){const t=M[j].text.filter(t=>t.sid===sid).pop();if(t)return Math.max(0,t.b-1);}return 0;}
  async function toBook(instant){pickOff();if(!on||busy)return;busy=true;let changed=false;T.b0=performance.now();
    try{/* v418: a sheet taken from «Можно добавить» and left empty goes back to the list (the book has it not) */W.__draft.pruneSide?.();if(prep)await prep;await save();changed=dirty;dirty=false;T.save=performance.now()-T.b0;}catch(err){console.warn('draft back',err);}
    if(instant){on=false;stop();shift=0;H.classList.remove('dk-on','dk-move');busy=false;place();return;}
    let at=D().cur();try{const m=W.__draft.mark(),n=changed?BK().ready():(D().state?.().n||0);
      /* v419: the draft not turned, the caret not moved and nothing changed — back to the very spread it was opened from */
      if(!changed&&cameFrom&&W.__draft.cur()===cameFrom.draft&&JSON.stringify(m)===cameFrom.mark&&cameFrom.book<n)at=cameFrom.book;
      else{let b=bookAtMark(m);if(!(b>=0)){const sc=W.__draft.secAt?.();b=bookAtSec(m?.sid&&m.sid!==sc?.sid?{sid:m.sid,frac:0}:sc);}at=b>=0?Math.min(b,n-1):Math.min(1,Math.max(0,n-1));}
      leftAt={draft:W.__draft.cur(),book:at};      {const a=performance.now();D().jump(at,changed);T.jump=performance.now()-a;}}catch(err){console.warn('draft → book',err);}T.bstart=performance.now()-T.b0;
    const outX=shift;H.classList.add('dk-move');
    const back=group().map(el=>slide(el,`translateX(${outX/kOf(el)}px)`,'translateX(0px)',false));stop();
    frame.animate([{transform:'translateX(0px)'},{transform:restF}],{duration:DUR,easing:EASE});bar.animate([{transform:'translateX(0px)'},{transform:restB}],{duration:DUR,delay:LAG,easing:EASE,fill:'backwards'});
    frame.style.transform=restF;bar.style.transform=restB;
    await new Promise(r=>setTimeout(r,DUR+LAG));back.forEach(a=>{try{a.cancel();}catch(_){}});shift=0;on=false;H.classList.remove('dk-on','dk-move');busy=false;
    /* v418: once, the first time in «Дизайн»: where the book's other sheets are */
    asked();
    try{if(!localStorage.getItem('oc_tip_side')&&(W.__draft.addable?.()||[]).length){localStorage.setItem('oc_tip_side','1');setTimeout(()=>dispatchEvent(new CustomEvent('oc-note',{detail:{key:'side-sheets',text:'В книгу можно добавить вступление, посвящение, эпиграф и другие листы: в черновике откройте «главы» у медальона — «Можно добавить в книгу».'}})),900);}}catch(_){}}
  /* v414: the way in — the room opens straight on the draft. Behind it the book is opened unseen and stands aside at once
     (as it stands while the draft is out); the draft comes out from under the left curtain, its tongues after it */
  /* only the book's own coming (the board and its spread) sets the draft's place; its plates come in unseen behind and are not waited for */
  const moving=()=>[board(),spreadEl()].some(e=>e&&e.getAnimations().some(x=>x.playState==='running'&&isFinite(x.effect?.getComputedTiming?.().endTime)&&!anims.includes(x)));
  async function enter(o={}){if(on||busy)return false;const t0=performance.now();
    /* the book stands still first (placed while it was still coming in, the draft landed off its place and jumped there later) */while(!(bookOpen()&&!(D().state?.()||{}).busy&&(spreadEl()?.getBoundingClientRect().width||0)>100&&!moving())&&performance.now()-t0<15000)await new Promise(r=>setTimeout(r,60));
    if(!bookOpen())return false;busy=true;make();
    try{if(!await waitReady(8000)){busy=false;return false;}
      const s=BK()?.structure?.();if(s&&s!==loadedFor){W.__draft.reload(s.sections||[]);loadedFor=s;}if(!W.__draft.goMark(lastPlace(),true))W.__draft.show?.(0);
      /* the room takes its open look first (the book's plates and keys settle a few px with it), then the place is measured — the board stays unseen meanwhile */
      const bd=board();bd.style.opacity='0';H.classList.add('dk-on');H.classList.remove('dk-enter');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,120))));
      const r=place();if(!r){bd.style.opacity='';busy=false;return false;}measureKb();placeTabs();
      hold();
      bd.style.opacity='';
      if(o.instant){frame.style.transform='translateX(0px)';bar.style.transform='translateX(0px)';frame.style.visibility='';on=true;busy=false;return true;}/* behind the closed curtains (another book from «Мои книги»): it stands in place at once */
      /* v418: the draft is drawn first where it waits, behind the curtain — its first drawing no longer stops it at the curtain's edge as it sets off */
      frame.style.transform=restF;bar.style.transform=restB;frame.style.visibility='';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,60))));
      frame.style.transform='translateX(0px)';bar.style.transform='translateX(0px)';
      const E='cubic-bezier(.2,.75,.25,1)',a=frame.animate([{transform:restF},{transform:'translateX(0px)'}],{duration:1100,easing:E});bar.animate([{transform:restB},{transform:'translateX(0px)'}],{duration:1100,delay:LAG,easing:E,fill:'backwards'});
      await a.finished.catch(()=>{});on=true;try{frame.focus();W.__draft.focus();}catch(_){}
    }catch(err){console.warn('draft enter',err);if(frame)frame.style.visibility='';H.classList.remove('dk-on','dk-enter');stop();shift=0;on=false;place();}busy=false;asked();return on;}
  window.OC_DOCK={enter,toDraft,on:()=>on};
  tabL.addEventListener('pointerenter',()=>{if(!frame)make();});
  /* v420: a press on «Дизайн» or «Черновик» while the last move still goes is kept and carried out as it ends (it was lost: the draft had just begun to come in) */
  let want='';const asked=()=>{const w=want;want='';if(w==='book'&&on)toBook(false);else if(w==='draft'&&!on)toDraft();};
  tabL.addEventListener('click',()=>{if(busy){want='draft';return;}if(!on)toDraft();});tabR.addEventListener('click',()=>{if(busy){want='book';return;}if(on)toBook(false);});
  /* the hand on its way to «Дизайн»: the words go to the book and the book is laid out now, so that the press finds it ready */
  tabR.addEventListener('pointerenter',()=>{if(!on||busy||prep)return;prep=(async()=>{try{await save();if(dirty)BK().ready();}catch(_){}})().finally(()=>{prep=null;});});
  // the tags at the medallion turn the draft while it is out (‹ 3 из 12 ›, «главы ▾»)
  const nav={state:()=>({n:W?.__draft?.n?.()||0,busy:false,flipping:!!W?.__draft?.busy?.()}),cur:()=>W?.__draft?.cur?.()||0,turn:d=>W?.__draft?.turn?.(d),turnTo:i=>W?.__draft?.turnTo?.(i),chapters:()=>W?.__draft?.chapters?.()||[],addable:()=>W?.__draft?.addable?.()||[],add:sid=>W?.__draft?.addSide?.(sid)};
  window.OC_NAV=()=>on?nav:null;
  // the tongues show only while the book stands open; leaving «Листаю» from the draft takes its words along
  let kbAt=0;const TH2=76;/* half the main tongues' height (152, draft-dock.css) */
  /* v417: the plates are measured (and the tongues set) also when the draft comes in — they stood at the book's middle, then slid down */
  const measureKb=()=>{const k=Math.max(0,...[...document.querySelectorAll('.bk-board .bk-keys')].map(e=>e.getBoundingClientRect()).filter(q=>q.height>5).map(q=>q.bottom));if(k)kbAt=k;};
  function placeTabs(){const sp=spreadEl();if(sp){const r=sp.getBoundingClientRect();
        /* v412: the tongues stand lower, both sides alike, both short and alike, so that «Дизайн» does not lie on the plate at its side (below its lowest plate, 12 apart),
           as far as the window lets all of them stand (on a small screen they stay at the book's middle) */
        let c=Math.round(r.top+r.height/2);/* the plates' lowest edge, measured while nothing moves (and once as the draft comes in); they keep their height behind the draft */if(!busy)measureKb();const kb=kbAt,wb=document.querySelector('#vtFrame .win')?.getBoundingClientRect().bottom||innerHeight;
        if(kb){const want=Math.round(kb+12+TH2),most=Math.round(wb-14-(TH2+14+170+14+170));if(want>c&&most>=want)c=want;}
        /* an unseen tongue takes its height at once (one placed while still unseen slid down as it came in) */const put=(t,v)=>{if(t.style.top===v)return;if(+getComputedStyle(t).opacity<.05){t.style.transition='none';t.style.top=v;void t.offsetWidth;t.style.removeProperty('transition');}else t.style.top=v;};
        const y=c+'px';put(tabL,y);put(tabR,y);
        /* under the main tongue, 14 apart: «Ещё» (110 high) at the left, «Архив семьи» and «Мои книги» (170 high) at the right */
        const y1=c+TH2+14,ys=[y1+55,y1+85,y1+170+14+85];SM.forEach((t,i)=>put(t,ys[i]+'px'));}}
  let pre=0,preAt=null;(function loop(){try{const open=bookOpen();if(!open&&on)toBook(true);
      for(const t of [tabL,tabR,...SM])t.classList.toggle('on',open);tabL.classList.toggle('act',on);tabR.classList.toggle('act',!on);
      /* v409: the draft is made while the book rests — 2.5 s without a turn (made at 1.8 s it fell on the first turns and they stumbled) */
      if(open&&!frame&&pre!==Infinity){const B=BK(),c=B?.cur?.(),st=B?.state?.();if(st?.busy||c!==preAt){preAt=c;pre=performance.now();}else if(performance.now()-pre>2500){(window.requestIdleCallback||setTimeout)(make,{timeout:1500});pre=Infinity;}}
      if(frame&&!busy&&open)place();
      if(open)placeTabs();}catch(_){}
    setTimeout(loop,400);})();
})();
