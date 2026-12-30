// «Книга» (v247) — the book on the same desk. From the editor: the writing sheet and the clean stack drift off to the left and go,
// «Так ляжет» fades, and the book comes in closed from the right, its cover up; it opens once — straight on the spread of the sheet
// being written (one leaf, not every page). From «Рукопись» the whole book comes in from the right, open. The book's page is «Так ляжет»'s size; the pages are the director's
// own; one light lies over the open book as over the desk (the window's by day, the lamp's at night) and stays where it is while the
// leaves turn. The leaves turn as the old book's did — the paper bends (window.OCHERKI_CURL). Brass plates at the left: the design,
// the format, the photographs' colour (a press lays the book out anew in place); at the right: how many pages, the print, the file.
// Under the book the strip of all the spreads in little. The wheel (one spread for one turn), the keys and the strip turn the pages.
// The open spread and the sheet are one: the book opens on the sheet being written (or the one in the middle of «Рукопись»), and
// going back the editor and «Рукопись» open on the sheet of the open spread.
// v286 — what changed in the words since a place last showed them: «Так ляжет» and the book each remember the paragraphs they
// showed; a paragraph new to them is lit softly once where it lies (the light was looked for by comparing the laid page with the
// page laid before it — after a change that was often the very same page, so nothing ever lit)
(()=>{
  const norm=t=>String(t||'').replace(/­/g,'').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  let cur=[];
  const paras=sections=>{const out=[];(sections||[]).forEach(s=>(s.pages||[]).forEach(p=>{if(p.sample===true)return;
    String(p.text||'').split(/\n+|<br\s*\/?>|<\/(?:p|div|li)>/i).forEach(x=>{const t=norm(x.replace(/<[^>]+>/g,' '));if(t.length>=6)out.push(t);});}));return out;};
  // words that come many paragraphs at once (the book loaded, a sample put in) are not a change of the hand: only a few new
  // paragraphs at a time are
  const bulk=new Set();
  // v288: a paragraph changed a little (half of its words or more kept) lights only the lines its changed words lie on; one rewritten
  // more than half, or new, lights whole; many paragraphs at once (a page pasted) light nothing
  const part=new Map(),words=t=>t.split(' ');
  const lcsKeep=(a,b)=>{const n=a.length,m=b.length;if(n*m>250000)return null;let row=new Uint16Array(m+1);const rows=[row];
    for(let i=1;i<=n;i++){const r=new Uint16Array(m+1);for(let j=1;j<=m;j++)r[j]=a[i-1]===b[j-1]?rows[i-1][j-1]+1:Math.max(rows[i-1][j],r[j-1]);rows.push(r);}
    const keep=new Set();for(let i=n,j=m;i>0&&j>0;){if(a[i-1]===b[j-1]){keep.add(j-1);i--;j--;}else if(rows[i-1][j]>=rows[i][j-1])i--;else j--;}return {keep,len:rows[n][m]};};
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OCHERKI_STRUCTURE_STATE'||!Array.isArray(d.payload?.sections))return;
    const prev=new Set(cur),next=paras(d.payload.sections),added=next.filter(t=>!prev.has(t));if(!prev.size||added.length>3)added.forEach(t=>bulk.add(t));
    else if(added.length){const nx=new Set(next),gone=cur.filter(t=>!nx.has(t)).slice(0,12);
      added.forEach(t=>{const w=words(t);let best=null;
        gone.forEach(o=>{const r=lcsKeep(words(o),w);if(r&&(!best||r.len>best.len))best=r;});
        if(best&&best.len>=Math.max(words(t).length,1)*.5){const ch=new Set();w.forEach((x,k)=>{if(!best.keep.has(k))ch.add(k);});if(ch.size)part.set(t,ch);}});}
    cur=next;});
  const places={};
  window.__ocChg=name=>places[name]||(places[name]={seen:new Set(),t0:new Map(),
    // the paragraphs changed by hand and not yet shown here
    fresh(){return cur.filter(t=>!this.seen.has(t)&&!bulk.has(t));},
    learn(list){(list||cur).forEach(t=>this.seen.add(t));},
    // lights in root the pieces of text that belong to a changed paragraph; tells which paragraphs were found there
    mark(root,cls){const ch=this.fresh();if(!ch.length||!root)return [];const hit=new Set(),nodes=[];
      const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=tw.nextNode())){if(n.parentElement?.closest('.'+cls+',script,style'))continue;nodes.push(n);}
      const bands=[];
      nodes.forEach(n=>{const t=norm(n.textContent);if(t.length<4)return;const k=ch.find(c=>t.length>=12?c.includes(t):c.startsWith(t)||c.endsWith(t));
        if(!k)return;hit.add(k);
        // a page laid again while its light still glows carries on the same glow (it began anew: a second blink)
        const now=performance.now();if(!this.t0.has(k))this.t0.set(k,now);const delay=(-(now-this.t0.get(k))/1000).toFixed(2)+'s';
        const pc=part.get(k);
        if(pc){// only the lines the changed words lie on
          const toks=words(k),nt=words(t),raw=[...n.textContent.matchAll(/\S+/g)];if(raw.length!==nt.length)return;let off=-1;
          const same=(a,b,j)=>j>0&&j<nt.length-1?a===b:(a===b||a.endsWith(b)||a.startsWith(b));
          for(let i=0;i+nt.length<=toks.length&&off<0;i++){let ok=true;for(let j=0;j<nt.length;j++)if(!same(toks[i+j],nt[j],j)){ok=false;break;}if(ok)off=i;}
          if(off<0)return;raw.forEach((m,j)=>{if(!pc.has(off+j))return;const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);bands.push([n,r,delay]);});return;}
        const w=document.createElement('span');w.className=cls;w.style.animationDelay=delay;n.replaceWith(w);w.append(n);});
      // the lines: one soft band across the column at each line that holds a changed word
      const seen=new Map();bands.forEach(([n,r,delay])=>{const cv=n.parentElement?.closest('.page-canvas')||root,blk=n.parentElement?.closest('p,li,blockquote,[data-source-stream]')||n.parentElement;if(!cv||!blk)return;
        const cr=cv.getBoundingClientRect(),k=cr.width/(cv.offsetWidth||cr.width)||1,br=blk.getBoundingClientRect();
        [...r.getClientRects()].forEach(q=>{if(!q.width)return;const top=Math.round((q.top-cr.top)/k),key=Math.round(top/4);if(!seen.has(cv))seen.set(cv,new Set());const sv=seen.get(cv);if(sv.has(key))return;sv.add(key);
          const b=document.createElement('i');b.className=cls+' chg-band';b.style.cssText=`left:${((br.left-cr.left)/k-3).toFixed(1)}px;width:${(br.width/k+6).toFixed(1)}px;top:${top-1}px;height:${Math.round(q.height/k)+2}px;animation-delay:${delay}`;cv.appendChild(b);});});
      return [...hit];},
    // a lit paragraph is known here once its glow is over
    shown(list){(list||[]).forEach(k=>setTimeout(()=>{this.seen.add(k);this.t0.delete(k);},Math.max(0,6500-(performance.now()-(this.t0.get(k)||performance.now())))));}});
})();

(()=>{const shell=document.querySelector('.shell');if(!shell)return;
  const H=document.documentElement,BK=()=>window.__ocherkiBook,esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c;};
  const rustle=()=>{try{window.OCHERKI_PLAY_PAGE_FX?.(.5);}catch(_){}};
  const frame=()=>document.getElementById('v35SheetFrame');
  const bar=()=>document.querySelector('.wc.wc-w:not(.bq-car)');
  const send=cmd=>{try{frame()?.contentWindow?.postMessage({type:'OCHERKI_STRUCTURE_COMMAND',...cmd},'*');}catch(_){}};
  let isOpen=false,busy=false,cur=0,n=0,geo=null,flipping=false,leafT=0;

  const board=document.createElement('div');board.className='bk-board bk-rest';
  const LT='<i class="bk-lt"><b class="bk-sun"></b><b class="bk-eve"></b><b class="bk-beam"></b></i>';
  board.innerHTML=`<div class="bk-cap"></div><div class="bk-spread"><div class="bk-pg bk-l"><div class="bk-in"></div>${LT}</div><div class="bk-pg bk-r"><div class="bk-in"></div>${LT}</div><i class="bk-gutter"></i><i class="bk-shd l"></i><i class="bk-shd r"></i></div>`+
    '<div class="bk-stripv"><div class="bk-strip"></div></div><div class="bk-keys bk-kl"></div><div class="bk-keys bk-kr"></div>';
  document.body.append(board);
  const $=s=>board.querySelector(s),shL=$('.bk-shd.l'),shR=$('.bk-shd.r'),spreadEl=$('.bk-spread'),L=$('.bk-l'),R=$('.bk-r'),cap=$('.bk-cap'),strip=$('.bk-strip'),kl=$('.bk-kl'),kr=$('.bk-kr');

  // ——— where everything lies: a page of the book is «Так ляжет»'s page (its size, its height on the desk); the spread stands in
  // the middle, the plates at its sides, the strip under it
  const paneRect=()=>{const p=document.querySelector('.wp-pane .wp-page');const r=p?.getBoundingClientRect();return r&&r.width>100&&shell.classList.contains('wp-on')?r:null;};
  const TH=86;
  function measure(){const b=bar()?.getBoundingClientRect(),[pw,ph]=BK()?.size?.()||[280,280],W=innerWidth,Hh=innerHeight,pr=paneRect();
    // v277: one place for the book whatever room it comes from (it took «Так ляжет»'s place from the editor and another from
    // «Рукопись»): under the bar a band for the compositions' row, under the book the pages' strip
    // v282: a band of 124 px over the book for the compositions' row and 176 px under it for the pages' strip, on any screen; the
    // book never higher than 60 % of the screen (on a big screen it grew over both)
    // v286: nothing over the book (the compositions stand in a column at its left, the plates in one at its right); the same air all
    // round it — at the sides, over it and under it to the strip — and the book takes what is left (it was pressed by the plates)
    void pr;const narrow=W<1500,tw=narrow?120:140,col=tw+44,air=Math.max(30,Math.min(56,Math.round(W*.026))),SG=air,stripH=Hh<1000?168:184;
    let top=(b?b.bottom:110)+air;const room=W-2*(col+air+18);
    let h=Math.max(220,Math.min(Hh-top-SG-stripH-8,Hh*.64,room/2*ph/pw));
    top=Math.round(top);h=Math.round(h);const w=Math.round(h*pw/ph),left=Math.round((W-2*w)/2);geo={left,top,w,h,tw,col,air,narrow};
    Object.assign(spreadEl.style,{left:left+'px',top:top+'px',width:2*w+'px',height:h+'px'});
    cap.style.top=(top-32)+'px';Object.assign($('.bk-stripv').style,{left:Math.round(left-air/2)+'px',top:(top+h+SG-14)+'px',width:Math.round(2*w+air)+'px'});
    strip.style.setProperty('--tw',Math.round(2*TH*pw/ph)+'px');
    try{vplace();}catch(_){}
    Object.assign(kl.style,{left:(left+2*w+air)+'px',top:top+'px',width:col+'px'});kr.style.width=col+'px';kr.style.left=kl.style.left;
    stackRight();
    // the light: the desk's own pictures (the window's, the lamp's) laid over the open book from where it lies; it never moves
    try{board.style.setProperty('--rk-beam',window.OCHERKI_DESK_LIGHT?.beam()||'none');}catch(_){}
    // each page's light: the desk's picture from where the page lies (a page that moves carries the opposite move in its light)
    L.querySelector('.bk-lt').style.backgroundPosition=`${2-left}px ${2-top}px`;R.querySelector('.bk-lt').style.backgroundPosition=`${2-(left+w)}px ${2-top}px`;}
  // a page as the director draws it, fitted to its place
  // the page's own paper colour (a dark page is dark to its very edge: nothing light shows round it, still or turning)
  const paperOf=host=>{let e=host;for(let d=0;d<4&&e;d++){const c=getComputedStyle(e).backgroundColor;if(c&&c!=='transparent'&&!/rgba\(0, 0, 0, 0\)/.test(c))return c;e=e.firstElementChild;}return '';};
  const fill=(el,html)=>{el.querySelector('.bk-in').innerHTML=html?`<div class="bk-host">${html}</div>`:'';el.classList.toggle('blank',!html);
    // v286: the paragraphs changed since the book was last open are lit softly on the page that has them (once)
    if(isOpen&&html){try{const C=window.__ocChg?.('book');if(C)C.shown(C.mark(el.querySelector('.bk-host'),'bk-chg'));}catch(_){}}
    const h=el.querySelector('.bk-host');el.style.backgroundColor=h?paperOf(h.firstElementChild)||'':'';
    // v277: a quote or a margin note on the open book is corrected where it lies
    if(h&&(el===L||el===R))try{window.__ocherkiBindAccents?.(h);}catch(_){}};
  // the cover and the back cover lie alone: no page beside them, no fold
  const shadows=()=>{shL.classList.toggle('on',!L.classList.contains('blank'));shR.classList.toggle('on',!R.classList.contains('blank'));};
  // v306: the next and previous spreads have their photographs fetched and decoded while the hand rests, so a turn does not stop to decode them
  const warmImg=new Map();const warm=k=>{try{const sp=BK()?.spread(k);if(!sp)return;String((sp.left||'')+(sp.right||'')).replace(/\ssrc="([^"]+)"/g,(_,u)=>{if(!warmImg.has(u)){if(warmImg.size>40)warmImg.delete(warmImg.keys().next().value);const im=new Image();im.decoding='async';im.src=u.replace(/&amp;/g,'&');warmImg.set(u,im);im.decode?.().catch(()=>{});}return _;});}catch(_){}};
  function show(i){const sp=BK()?.spread(i);if(!sp)return;cur=i;(window.requestIdleCallback||setTimeout)(()=>{warm(i+1);warm(i-1);},{timeout:900});if(i!==0)wrapMode=false;if(!flipping){L.classList.remove('hold');R.classList.remove('hold');}fill(L,sp.left);fill(R,sp.right);shadows();spreadEl.classList.toggle('single',!!sp.single);BK()?.scale?.();caption(sp);paintStrip();syncComp();if(!flipping)syncVars();try{syncWrap();}catch(_){}}
  function caption(sp){sp=sp||BK()?.spread(cur);const m=String(sp?.title||'').match(/^(Глава\s*\d+)\.?\s*(.*)$/i);
    capText=m?`${m[1]}${m[2]?' · <i>'+esc(m[2])+'</i>':''} · ${cur+1}/${n}`:`${cur+1} из ${n}`;
    // v287: the cover with its spine tells the spine's width (the printer gives the exact one by the paper and the binding)
    if(wrapMode&&cur===0){const pages=BK()?.pages?.()||0,mm=spineMm||Math.max(6,Math.round((pages*.065+2)*10)/10);capText=`обложка · <i>корешок ≈${String(mm).replace('.',',')} мм</i>`;}
    setTitle();}
  let capText='';

  // ——— the strip: every spread in little, as it lies in the book (the director's own pages, as on the old book's strip); the open
  // one stands in the middle; a press turns the book to it. They are drawn nearest first, the rest while the hands rest
  let filled=new Set(),fillT=0,stripCalm=0;
  const idle=(f,t)=>(window.requestIdleCallback||(g=>setTimeout(()=>g({timeRemaining:()=>10}),60)))(f,{timeout:t});
  // v243: the little spreads are made beforehand, while the hand writes (when the page is idle), for the book as it is now; the book
  // opens with its strip whole. A little spread made anew only when the book was laid out anew
  const pre={at:null,list:[],img:new Map()};window.__bkPre=pre;
  // (their photographs are fetched and decoded with them — not when they come into sight)
  const eager=t=>{if(!t)return t;const f=h=>String(h||'').replace(/\sloading="lazy"/g,'');t.left=f(t.left);t.right=f(t.right);
    String(t.left+t.right).replace(/\ssrc="([^"]+)"/g,(_,u)=>{if(!pre.img.has(u)){const im=new Image();im.decoding='async';im.src=u.replace(/&amp;/g,'&');pre.img.set(u,im.decode?im.decode().catch(()=>{}):Promise.resolve());}return _;});return t;};
  const thumbOf=k=>{const at=window.__ocherkiBuiltAt||0;if(pre.at!==at){pre.at=at;pre.list=[];}return pre.list[k]||(pre.list[k]=eager(BK()?.thumb(k)||null));};
  const putThumb=(el,k,t)=>{const fresh=!el.children[0].firstElementChild&&$('.bk-stripv')?.dataset.out==='1';el.children[0].innerHTML=t.left;el.children[1].innerHTML=t.right;/* v289: drawn while the strip is out: it develops in (it stood there at once) */if(fresh)[el.children[0],el.children[1]].forEach(x=>x.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease-out'}));el.classList.toggle('single',!!t.single);
    const prev=k>0?thumbOf(k-1):null,m=t.title&&(!prev||prev.title!==t.title)?String(t.title).match(/^(Глава\s*\d+)\.?\s*(.*)$/i):null;
    el.children[2].innerHTML=(m?`<b>${esc(m[1])}</b>${m[2]?`<span>${esc(m[2])}</span>`:''}`:'')+(t.label?`<small>с. ${esc(t.label)}</small>`:'');filled.add(k);};
  // v247: only while the hand rests (3 s after the last key, press or move), only from the book as it is already laid out (it is
  // never laid out here), and only in the page's free time — one little spread at a time. (v244 laid the whole book out anew
  // every 0.7 s and drew two little spreads even when the page was busy: on a big book the constructor stopped answering.)
  let lastHand=performance.now();['keydown','pointerdown','pointermove','wheel'].forEach(t=>addEventListener(t,()=>{lastHand=performance.now();},{passive:true,capture:true}));
  setInterval(()=>{if(isOpen||document.hidden||!shell.classList.contains('oc-w')||performance.now()-lastHand<3000)return;
    idle(dl=>{if(isOpen||performance.now()-lastHand<3000)return;let nn=0;try{nn=BK()?.fresh?.()||0;}catch(_){return;}if(!nn)return;const at=window.__ocherkiBuiltAt||0;if(pre.at!==at){pre.at=at;pre.list=[];}
      for(let k=0;k<nn&&dl.timeRemaining()>12;k++)if(!pre.list[k]){try{pre.list[k]=eager(BK().thumb(k));}catch(_){}}},1000);},1500);
  let stripT0=0;
  function buildStrip(){filled=new Set();stripT0=performance.now();setTimeout(()=>{if(!isOpen||!stripT0)return;const v=[...strip.children].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>0&&r.left<innerWidth;}),empty=v.filter(e=>!e.querySelector('.bk-tl')?.children.length).length;if(empty)J('книга','миниатюры: '+empty+' из '+v.length+' видимых пусты через 6 с (заполнено '+filled.size+' из '+n+')',1);},6000);let h='';
    for(let k=0;k<n;k++)h+=`<button type="button" class="bk-th" data-k="${k}"><i class="bk-tl"></i><i class="bk-tr"></i><em></em></button>`;
    strip.innerHTML=h;const at=window.__ocherkiBuiltAt||0;/* v294: the little spreads made beforehand (while the book was shut) are laid at once round the open one; the rest after */if(pre.at===at)pre.list.forEach((t,k)=>{const el=strip.children[k];if(t&&el&&Math.abs(k-cur)<=9)putThumb(el,k,t);});
    // and the few in sight round the open spread are laid now, before the book comes (the strip is still hidden under it)
    const near=new Set();for(let k=Math.max(0,cur-4);k<=Math.min(n-1,cur+5);k++)near.add(k);for(let k=0;k<Math.min(n,6);k++)near.add(k);/* the book may come at the cover and turn to the page after: both ends are in sight */
    for(const k of near){const el=strip.children[k];if(el&&!filled.has(k)){try{const t=thumbOf(k);if(t)putThumb(el,k,t);}catch(_){}}}
    paintStrip();}
  // v294: while the book is shut, its little spreads are made in idle moments (only their text: no page is drawn), so that they are
  // there as the strip comes out (they waited for the book to rest: the strip came out white)
  {let warmAt=0,warmK=0;const born=performance.now();setInterval(()=>{if(isOpen||performance.now()-born<20000)return;/* v296: not while the constructor comes up */const at=window.__ocherkiBuiltAt||0;if(!at)return;if(at!==warmAt){warmAt=at;warmK=0;}
      if(warmK<0)return;(window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>12}),50)))(dl=>{if(isOpen||warmAt!==(window.__ocherkiBuiltAt||0))return;
        try{while(warmK>=0&&dl.timeRemaining()>6){const t=thumbOf(warmK);if(!t){warmK=-1;break;}warmK++;}}catch(_){warmK=-1;}},{timeout:1500});},1200);}
  function fillSome(at){const c0=Number.isInteger(at)?at:cur;if(window.cancelIdleCallback)cancelIdleCallback(fillT);clearTimeout(fillSome.w);const order=[...Array(n).keys()].filter(k=>!filled.has(k)).sort((a,b)=>Math.abs(a-c0)-Math.abs(b-c0));if(!order.length)return;
    // v288: never while a leaf turns or the book comes in (two little spreads were drawn and every page measured mid-turn: the leaf
    // stumbled at the end of the first opening); they wait for the book to rest
    const step=dl=>{if(!isOpen)return;if(flipping||busy||performance.now()<stripCalm){clearTimeout(fillSome.w);fillSome.w=setTimeout(()=>{fillT=idle(step,400);},260);return;}
      let done=0;while(order.length&&(done<1||dl.timeRemaining()>8)){const k=order.shift(),t=thumbOf(k),el=strip.children[k];if(!t||!el)continue;
        // under it: where a chapter begins, «Глава N» and its name; then its pages
        putThumb(el,k,t);done++;}
      BK()?.scale?.();if(order.length&&isOpen)fillT=idle(step,400);else if(!order.length&&stripT0&&filled.size>=n-1){J('книга','миниатюры готовы: '+filled.size+' за '+Math.round(performance.now()-stripT0)+' мс');stripT0=0;}};
    fillT=idle(step,200);}
  // v257: the strip can be run through with the wheel, fast, without turning a page (to the cover from page 300 in a moment); a
  // press on a little spread opens it; the strip comes back to the open spread a little after the hand leaves it
  let browse=null,browseT=0,browseAcc=0;
  function paintStrip(){[...strip.children].forEach((el,k)=>el.classList.toggle('cur',k===cur));const at=browse==null?cur:browse,el=strip.children[at],v=$('.bk-stripv');
    if(el&&v)strip.style.translate=`${Math.round(v.clientWidth/2-(el.offsetLeft+el.offsetWidth/2))}px 0`;fillSome(at);}
  $('.bk-stripv').addEventListener('wheel',e=>{if(!isOpen)return;e.preventDefault();e.stopPropagation();const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?33:1);
    // one notch — one spread; a quick spin gives more notches, so it runs faster by itself (it jumped to the book's end)
    browseAcc+=d;const step=Math.trunc(browseAcc/(Math.abs(d)>=50?Math.abs(d):60));if(!step)return;browseAcc-=step*(Math.abs(d)>=50?Math.abs(d):60);
    browse=Math.max(0,Math.min(strip.children.length-1,(browse==null?cur:browse)+Math.sign(step)*Math.min(3,Math.abs(step))));paintStrip();
    strip.querySelectorAll('.browse').forEach(x=>x.classList.remove('browse'));strip.children[browse]?.classList.add('browse');
    clearTimeout(browseT);browseT=setTimeout(()=>{browse=null;browseAcc=0;strip.querySelectorAll('.browse').forEach(x=>x.classList.remove('browse'));paintStrip();},3200);},{passive:false});
  strip.addEventListener('click',e=>{const t=e.target.closest('[data-k]');if(t){clearTimeout(browseT);browse=null;turnTo(+t.dataset.k);}});

  // ——— the plates at the sides: the book's own settings (a press lays the book out anew where it lies), and what can be done with it
  function plates(){const B=BK();if(!B)return;const fm=B.formats(),f=fm.find(x=>x.key===B.format())||fm[0],pm=B.photoModes(),m=pm.find(x=>x.key===B.photoMode())||pm[0];
    kl.innerHTML=`<div class="bk-k" aria-disabled="true"><b>дизайн</b>${esc(B.design().name)}</div>`+
      `<button type="button" class="bk-k" data-set="format"><b>формат</b>${esc(f?.name||'')}<span>${esc(f?.dims||'')}</span></button>`+
      `<button type="button" class="bk-k" data-set="photo"><b>фото</b>${esc(m?.label||'')}</button>`+
      // v276: the album at the end (photos the chapters could not hold) — only when the book has one
      ((B.report?.()||[]).some(r=>r.code==='PHOTOS_TO_ALBUM')?`<button type="button" class="bk-k" data-set="album"><b>фотоальбом</b>${(window.OCHERKI_BOOK_META?.albumMode||'mosaic')==='single'?'по одному фото':'мозаикой'}</button>`:'');
    const pages=B.pages();
    kr.innerHTML=`<div class="bk-k" aria-disabled="true"><b>в книге</b>${pages} ${plural(pages,'страница','страницы','страниц')}</div>`+
      `<div class="bk-k bk-soon" aria-disabled="true"><b>заказ</b>напечатать<span>скоро</span></div>`+
      `<button type="button" class="bk-k" data-act="pdf"><b>файл</b>PDF<span>сохранить</span></button>`;stackRight();}
  // v286: the right column — the book's settings, under them what can be done with it, under those the notes
  function stackRight(){if(!geo)return;const go=()=>{if(!geo)return;kr.style.top=(geo.top+kl.offsetHeight+14)+'px';try{syncNotes();}catch(_){}};go();requestAnimationFrame(go);}
  kr.addEventListener('click',e=>{if(e.target.closest('[data-act="pdf"]'))BK()?.pdf?.();});
  // the format and the photographs' colour: a press opens the list beside the plate; a choice lays the book out anew where it lies.
  // That takes the director a moment: the plate says «собирается», the book dims under it and comes back laid out anew
  const pmenu=document.createElement('div');pmenu.className='bk-cmenu bk-pmenu';pmenu.hidden=true;document.body.appendChild(pmenu);
  /* v377: in the vitrine the format/photo choice comes in the middle like every other window, the room behind it softened */const pveil=document.createElement('div');pveil.className='oc-nveil bk-pveil';document.body.appendChild(pveil);pveil.addEventListener('pointerdown',e=>{e.stopPropagation();pmenu.hidden=true;});
  new MutationObserver(()=>{const on=!pmenu.hidden&&document.documentElement.classList.contains('vt');pveil.classList.toggle('on',on);pveil.classList.toggle('soft',on);/* v392: the format window does not fly — the room softens at once, as before */pmenu.classList.toggle('vt-mid',on);if(on){try{pmenu.animate([{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:450,easing:'cubic-bezier(.2,.75,.25,1)'});}catch(_){}}}).observe(pmenu,{attributes:true,attributeFilter:['hidden']});
  kl.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b||busy||flipping)return;e.stopPropagation();const B=BK(),k=b.dataset.set;
    if(!pmenu.hidden&&pmenu.dataset.set===k){pmenu.hidden=true;return;}
    const list=k==='format'?B.formats().map(x=>({key:x.key,label:`${x.name} <small>${esc(x.dims)}</small>`})):k==='album'?[{key:'mosaic',label:'Мозаикой'},{key:'single',label:'По одному фото на странице'}]:B.photoModes().map(x=>({key:x.key,label:esc(x.label)})),now=k==='format'?B.format():k==='album'?(window.OCHERKI_BOOK_META?.albumMode||'mosaic'):B.photoMode();
    pmenu.dataset.set=k;pmenu.innerHTML=`<b>${k==='format'?'Формат книги':k==='album'?'Фотоальбом в конце книги':'Фото в книге'}</b>`+list.map(x=>`<button type="button" data-key="${esc(x.key)}"${x.key===now?' class="cur"':''}>${x.label}</button>`).join('');
    const r=b.getBoundingClientRect();Object.assign(pmenu.style,{left:Math.round(r.right+14)+'px',top:Math.round(r.top)+'px'});pmenu.hidden=false;});
  addEventListener('click',e=>{if(!pmenu.hidden&&!pmenu.contains(e.target)&&!e.target.closest?.('.bk-kl'))pmenu.hidden=true;},true);
  pmenu.addEventListener('click',e=>{const o=e.target.closest('[data-key]');if(!o)return;const k=pmenu.dataset.set,key=o.dataset.key;pmenu.hidden=true;relayout(k,key);});
  function relayout(k,key){const B=BK();if(busy||flipping||(k==='format'?B.format():k==='album'?(window.OCHERKI_BOOK_META?.albumMode||'mosaic'):B.photoMode())===key)return;window.__ocherkiHideFrameTools?.();busy=true;why='пересборка: '+k+' '+key;J('книга','пересборка: '+k+' → '+key);rustle();
    const plate=kl.querySelector(`[data-set="${k}"]`);plate?.classList.add('bk-busy');const prevFormat=k==='format'?B.format():'';
    // the sheet of the open spread stays open: the book is laid out anew and opens on it again
    const keep=window.__ocherkiSheetForSpread?.(cur);
    // v260: the old book goes away altogether (a tenth of it stayed seen in the middle) and the running girl takes its place while
    // the book is laid out anew — in steps, so she keeps running and the page never stalls
    // v277: the notes to the book go too (they stayed on the toile, in the old book's place, while the girl ran)
    // v287: the plates and the notes stay where they are (they went and slid in anew: they blinked); they only move, smoothly, if the
    // book's new size moves them
    /* v395: a new format is laid out behind the curtains — they close, the book is made anew behind them, they open on it ready (the whole
       screen moved and jumped in sight) */
    const D=window.OC_DRAPE,under=k==='format'&&!!D?.ok&&document.documentElement.classList.contains('vt');
    const dim=under?[]:[spreadEl,$('.bk-stripv')].map(el=>el.animate([{opacity:1},{opacity:0}],{duration:320,easing:'ease-out',fill:'forwards'}));if(!under){/* v297: in the middle of the book (she kept the place she had over «Так ляжет»: at the right, by the plates) */girl.classList.remove('side','plate','desk');girl.style.left='';girl.style.top='';girl.querySelector('span').textContent='Собирается книга';girl.classList.add('on');}spreadEl.style.pointerEvents='none';
    const start=f=>under?D.close('book',f):requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(f,360)));
    start(()=>{
      try{if(k==='format')B.setFormat(key,true);else if(k==='album'){window.OCHERKI_BOOK_META.albumMode=key;try{localStorage.setItem('ocherki_album_mode',key);}catch(_){}window.__ocherkiPeekSig='';}else B.setPhotoMode(key,true);}catch(err){console.warn('book relayout',err);}
      const done=()=>{try{n=B.ready();/* v315: a format the book would not lay out in goes back to the one it had — never an empty book that neither turns nor opens */if(!n&&prevFormat&&prevFormat!==key){B.setFormat(prevFormat);n=B.ready();window.OCHERKI_SAY?.('В этом формате книга пока не сложилась — вернул прежний');J('книга','формат '+key+' не сложился — возвращён '+prevFormat,2);}const pk=keep&&window.__ocherkiPeekPage?.(keep.pageUid,-1);cur=Math.max(0,Math.min(n-1,pk?pk.spread:cur));
        var side=[vars,kl,kr,notes].filter(el=>!el.hidden).map(el=>[el,el.getBoundingClientRect()]);
        measure();buildStrip();show(cur);plates();}catch(err){console.warn('book relayout',err);}
        // v288: the plates move on the compositor (transform), and the little spreads wait until they have come to rest (they were drawn
        // under the moving plates: they moved with a brake)
        stripCalm=performance.now()+900;busy=false;try{syncNotes();vplace();if(!under)(side||[]).forEach(([el,r])=>{const q=el.getBoundingClientRect(),dx=r.left-q.left,dy=r.top-q.top;if(!el.hidden&&Math.abs(dx)+Math.abs(dy)>.5)el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0px,0px)'}],{duration:620,easing:'cubic-bezier(.3,.7,.25,1)'});});}catch(_){}setTimeout(()=>{if(!busy&&!flipping){syncNotes();syncVars();}},760);girl.classList.remove('on');spreadEl.style.pointerEvents='';dim.forEach(a=>{try{a.cancel();}catch(_){}});
        if(under){plate?.classList.remove('bk-busy');/* the strip and plates settle behind the cloth, then it parts */setTimeout(()=>{try{syncNotes();syncVars();}catch(_){}D.open('book');},900);}
        else [spreadEl,$('.bk-stripv')].forEach(el=>el.animate([{opacity:0},{opacity:1}],{duration:620,easing:'ease-out'}));};
      if(window.__ocherkiBookInSteps)window.__ocherkiBookInSteps(()=>requestAnimationFrame(done));else done();});}
  // v277: a corrected quote lays the book out anew — the open spread is shown from it
  addEventListener('ocherki-book-rebuilt',()=>{if(!isOpen||busy||flipping)return;try{n=BK().ready();buildStrip();show(Math.min(cur,n-1));plates();}catch(_){}});
  /* v408: back from the draft — the book laid out anew (if the words changed) and opened at once on the spread asked for */
  function jump(i,fresh){if(!isOpen)return false;try{if(fresh){n=BK().ready();buildStrip();}show(Math.max(0,Math.min(n-1,i|0)));plates();return true;}catch(err){console.warn('book jump',err);return false;}}
  const girl=document.createElement('div');girl.className='bk-girl';girl.innerHTML='<img data-late="assets/book/girl-run.webp" alt="" draggable="false"><span>Собирается книга</span>';document.body.appendChild(girl);
  // v264: the running girl also while the PDF is being made (the constructor thinking about a file)
  window.__ocherkiGirl=(v,text)=>{if(v||girl.classList.contains('pdf'))girl.querySelector('span').textContent=v&&text||'Собирается книга';girl.classList.toggle('pdf',!!v&&!!text);girl.classList.toggle('on',!!v);};

  // ——— turning the page: the paper bends as the old book's did (the copies of the pages lie over the new spread, already drawn
  // beneath, so nothing blinks); the desk's light stays where it is over it
  function turnTo(to){if(!isOpen||flipping||busy)return;to=Math.max(0,Math.min(n-1,to));if(to===cur)return;window.__ocherkiHideFrameTools?.();const from=cur,fwd=to>from;
    // v287: the compositions' frames of the spread to come, as the leaf begins to turn (the column said «нет» through the turn)
    try{syncVars(to);}catch(_){}
    // the light on a page is the room's: a picture of the whole room laid under the page where the page is in the room — the leaf
    // that rises carries the opposite of its move in its light (o.flap), so the light stays in the room and the paper moves under it
    const room=`translate(${-geo.left}px,${-geo.top}px)`;
    const clone=(el,i)=>{const h=el.querySelector('.bk-host')?.cloneNode(true);if(!h)return null;h.style.overflow='hidden';h.style.background=el.style.backgroundColor||'#fbf7ef';
      h.insertAdjacentHTML('beforeend',`<i class="bk-lt bk-rl" style="transform:translate(${-(geo.left+i*geo.w)}px,${-geo.top}px)"><b class="bk-sun"></b><b class="bk-eve"></b><b class="bk-beam"></b></i>`);return h;};
    const flap=(el,[a,b,c,d,e,f])=>{const lt=el.querySelector('.bk-rl');if(!lt)return;const k=a*d-b*c;if(Math.abs(k)<1e-6)return;
      lt.style.transform=`matrix(${d/k},${-b/k},${-c/k},${a/k},${(c*f-d*e)/k},${(b*e-a*f)/k}) ${room}`;};
    // the side the leaf comes down on keeps what lay there until the leaf is down (a cover's empty half stays empty)
    const landing=fwd?L:R,wasBlank=landing.classList.contains('blank'),wasSingle=spreadEl.classList.contains('single');
    // v264: an empty half (the cover's left) is not drawn as a white page on the turning leaf
    wrapOff();const oldL=L.classList.contains('blank')?null:clone(L,0),oldR=R.classList.contains('blank')?null:clone(R,1),hadL=shL.classList.contains('on'),hadR=shR.classList.contains('on');flipping=true;rustle();show(to);
    const wantL=!L.classList.contains('blank'),wantR=!R.classList.contains('blank'),newL=wantL?clone(L,0):null,newR=wantR?clone(R,1):null;
    // the half the leaf comes down on is held empty until the leaf is down (a cover's empty half stays empty) — a mark of its own,
    // never the page's «blank» (a page left marked blank lay transparent on the desk, its words on the wallpaper)
    landing.classList.toggle('hold',wasBlank);spreadEl.classList.toggle('single',wasSingle);spreadEl.classList.add('curling');
    // v286: the side the leaf comes down on darkens under it as it comes (from half way), not only once it lies (it waited for the leaf)
    // the shadows follow the paper: the side the leaf rises from takes its new shadow as it rises, the side it comes down on as it comes
    const lift=fwd?shR:shL,land=fwd?shL:shR,liftOn=fwd?wantR:wantL,landOn=fwd?wantL:wantR;
    shL.classList.toggle('on',hadL);shR.classList.toggle('on',hadR);
    const sT=[setTimeout(()=>lift.classList.toggle('on',liftOn),180),/* v418: onto an empty half (the cover opening) the shadow comes once the leaf lies (done) — it was there before the leaf */!wasBlank&&setTimeout(()=>{land.style.transition='opacity .56s cubic-bezier(.37,0,.63,1),box-shadow 2.45s cubic-bezier(.37,0,.63,1)';land.classList.toggle('on',landOn);setTimeout(()=>land.style.removeProperty('transition'),620);},500)];
    const done=()=>{sT.forEach(clearTimeout);flipping=false;setTimeout(()=>{try{if(!flipping)syncVars();}catch(_){}},60);{/* v287: the leaf's canvas had the gutter's shade drawn on it: the real one takes over on the same frame (it faded in anew: a blink) */const g=spreadEl.querySelector('.bk-gutter');if(g){g.style.setProperty('transition','none','important');spreadEl.classList.remove('curling');void g.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>g.style.removeProperty('transition')));}}spreadEl.classList.remove('curling');L.classList.remove('hold');R.classList.remove('hold');const sp=BK()?.spread(cur);if(sp){L.classList.toggle('blank',!sp.left);R.classList.toggle('blank',!sp.right);spreadEl.classList.toggle('single',!!sp.single);}shadows();try{syncWrap();}catch(_){}};
    let ok=false;try{ok=!!window.OCHERKI_CURL?.({forward:fwd,oldL,oldR,newL,newR,X0:geo.left,Y0:geo.top,S:geo.w,H:geo.h,lift:.15,soft:true,flatGutter:fwd?!BK()?.spread(to)?.single:!wasSingle,flap,back:()=>show(from),done});}catch(_){ok=false;}
    if(ok){const c=[...document.querySelectorAll('.bq-curl')].pop();if(c){c.style.zIndex='2147483085';c.classList.add('bk-curl');c.style.setProperty('--rk-beam',board.style.getPropertyValue('--rk-beam'));}}
    else done();}
  const turn=dir=>turnTo(cur+dir);
  board.addEventListener('wheel',e=>{if(!isOpen)return;e.preventDefault();if(flipping||Math.abs(e.deltaY)<20)return;turn(e.deltaY>0?1:-1);},{passive:false});
  /* v416: while the draft is out the keys turn the draft (they turned the book hidden behind it) */
  addEventListener('keydown',e=>{if(!isOpen)return;const dr=window.OC_DOCK?.on?.()?window.OC_NAV?.():null;if(dr){const d={ArrowRight:1,PageDown:1,ArrowLeft:-1,PageUp:-1}[e.key];if(d&&!(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();dr.turn(d);}else if(e.key==='Home')dr.turnTo(0);else if(e.key==='End')dr.turnTo((dr.state().n||1)-1);return;}if(e.key==='ArrowRight'||e.key==='PageDown')turn(1);else if(e.key==='ArrowLeft'||e.key==='PageUp')turn(-1);else if(e.key==='Home')turnTo(0);else if(e.key==='End')turnTo(n-1);else if(e.key==='Escape')window.OCHERKI_SET_MODE?.('write');});
  addEventListener('resize',()=>{if(isOpen){measure();show(cur);}});

  // ——— coming and going
  // v277: the long plates (the book's name, the stack's «лист · эпизод…») rise up on their cords and come down again; the rest
  // goes off to the left as before (the plates went off to the left with the desk)
  const away=['#editorPaperWrap .editor-paper','#writingPrompt','.wp-keys','.ws-ttl','.ws-left>.ws-tabs'];let anims=[];
  const UP=new Set(['.ws-ttl','.ws-left>.ws-tabs']);
  function aside(on,ms,fromMs){anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];
    // v277: the stack's sheets slip under the writing sheet first (and come out from under it on the way back); from «Рукопись»
    // what it had put away stays away (gone at once, unseen), only the stack's plate rises softly
    if(on&&!fromMs){anims.push(...(window.__ocStackUnder?.(true,ms,-.34*innerWidth)||[]));}else if(on&&fromMs){window.__ocStackBack?.();document.querySelectorAll('.ws-left>:not(.ws-tabs)').forEach(el=>{try{anims.push(el.animate([{opacity:0},{opacity:0}],{duration:1,fill:'forwards'}));}catch(_){}});}
    else{window.__ocStackBack?.();anims.push(...(window.__ocStackUnder?.(false,ms,-.34*innerWidth)||[]));}
    // the move is added to whatever the element's own place is; the fading replaces its own opacity
    away.forEach(s=>document.querySelectorAll(s).forEach(el=>{const mv=[{translate:'0px 0px'},{translate:UP.has(s)?'0px -190px':'-34vw 0px'}],op=[{opacity:1},{opacity:0}];if(!on){mv.reverse();op.reverse();}
      const d=on&&fromMs?(s==='.ws-left>.ws-tabs'?620:1):ms;
      const o={duration:d,easing:'cubic-bezier(.45,.05,.55,.95)',fill:on?'forwards':'none'};
      try{anims.push(el.animate(mv,Object.assign({composite:'add'},o)),el.animate(op,o));}catch(_){}}));}
  // v300: the light is always the top layer and stays where the window throws it — the book comes in under it (it came in lit, its
  // light riding on it). Its own light layers are held still on the screen while the board slides
  // v301: the light is pinned by an added offset, not by a copied end value — the page's light is laid out anew while the book comes
  // in (scale, place), and the copied end value stood a few pixels off it: the window's pattern jumped as the book came to rest
  /* v309: the pages' light is held by where each page really is on the screen, frame by frame (the added offset matched only the
     board's own slide — the book came a longer way, the window's pattern rode part of it and settled at the very end) */
  function ltFollow(ms){const els=[...board.querySelectorAll('.bk-l>.bk-lt,.bk-r>.bk-lt')];if(!els.length)return;const keep=els.map(el=>el.style.backgroundPosition);const t0=performance.now();
    const n=els.map(el=>Math.max(1,getComputedStyle(el).backgroundPosition.split(',').length));
    /* v313: held until the board has really come to rest — from «Рукопись» the book waits for its spread and came in after the hold had ended (it came dark, the window's light settling on it later) */
    const moving=()=>{try{return board.getAnimations().some(a=>a.playState==='running'||a.playState==='paused'||(a.playState!=='finished'&&a.pending));}catch(_){return false;}};
    const step=()=>{const el0=performance.now()-t0;const done=el0>ms&&(!moving()||el0>9000);els.forEach((el,i)=>{if(done){el.style.backgroundPosition=keep[i];return;}const r=el.getBoundingClientRect();if(!r.width)return;const v=`${(-r.left).toFixed(1)}px ${(-r.top).toFixed(1)}px`;el.style.backgroundPosition=Array(n[i]).fill(v).join(', ');});if(!done)requestAnimationFrame(step);};step();}
  function ltPin(o){ltFollow((o.delay||0)+(o.duration||0)+120);board.querySelectorAll('.bk-lt:not(.bk-rl)').forEach(el=>{if(el.parentElement?.matches?.('.bk-l,.bk-r'))return;try{const n=Math.max(1,getComputedStyle(el).backgroundPosition.split(',').length),rep=v=>Array(n).fill(v).join(', ');
    el.animate([{backgroundPosition:rep('-100vw 0px')},{backgroundPosition:rep('0px 0px')}],{...o,composite:'add'});}catch(_){}});}
  const pane=()=>document.querySelector('.wp-pane');let paneFade=null,paneT=0;
  function setTitle(){const t=bar()?.querySelector('.t b');if(!t)return;t._h='';const name=String(window.OCHERKI_BOOK_META?.title||'').trim();
    const h=/^Глава/.test(capText)?capText:`<span class="up">Книга</span> · ${capText||(name?`<i>${esc(name)}</i>`:'')}`;if(window.__ocFadeHtml)window.__ocFadeHtml(t,h);else if(t.innerHTML!==h)t.innerHTML=h;}
  // the open spread's sheet becomes the sheet being written (for the editor and «Рукопись»)
  // v287: the book not turned since it opened gives the editor back the very sheet it was on (a spread holds two — the intro came back
  // as the contents before it)
  function syncSheet(){if(noteGo){const g=noteGo;noteGo=null;send({action:'select',sectionId:g.sectionId,pageUid:g.pageUid});window.OCHERKI_MANUSCRIPT?.preset?.(g.pageUid);return;}if(cur===want0&&openUid)return;const s=window.__ocherkiSheetForSpread?.(cur);if(s?.pageUid){send({action:'select',sectionId:s.sectionId,pageUid:s.pageUid});window.OCHERKI_MANUSCRIPT?.preset?.(s.pageUid);}}
  // v250: the book is laid out only now, when it is opened. When it is not up to date the boy with the kite comes first («Собирается
  // книга») — and only once he is on the screen is the book laid out; then he goes and the book comes in
  const kite=document.createElement('div');kite.className='bk-kite';kite.setAttribute('aria-live','polite');
  kite.innerHTML='<img data-late="assets/book/kite.webp" alt="" draggable="false"><span>Собирается книга</span>';document.body.appendChild(kite);
  // v286: the boy's picture is ready before he is ever needed (the first time the words stood there alone while it was loading)
  try{kite.querySelector('img').decoding='sync';}catch(_){}/* v394: fetched and decoded after the start (shell: ocLate) */
  // the boy means «the constructor is thinking: the book is being made» — from «Писать» he stands over «Так ляжет» (the book comes
  // from there), from anywhere else in the middle of the desk
  // the boy for any thinking of the constructor that is not the book's (another book being opened)
  window.__ocherkiKite=(v,text)=>{if((isOpen||open.wait)&&v)return; /* v310: «hide» always goes through — he stayed over «Так ляжет» and into the book */kite.querySelector('span').textContent=text||'Собирается книга';if(v&&!onPlate(kite,true,'Собирается книга'))placeKite();kite.classList.toggle('on',!!v);if(!v)setTimeout(()=>{if(!kite.classList.contains('on'))onPlate(kite,false);},450);};
  // v310: the book on the desk never keeps the boy
  new MutationObserver(()=>{if(document.documentElement.classList.contains('bk-on')&&kite.classList.contains('on')){kite.classList.remove('on');setTimeout(()=>{if(!kite.classList.contains('on'))onPlate(kite,false);},450);}}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  // v277: over «Так ляжет» the page under the boy fades back while he is there (he stood over its words)
  new MutationObserver(()=>{const R=document.documentElement.classList,was=R.contains('oc-kite-over'),now=kite.classList.contains('on')&&!!kite.style.left&&!kite.classList.contains('plate');if(was&&!now){R.add('oc-kite-out');clearTimeout(kite.outT);kite.outT=setTimeout(()=>R.remove('oc-kite-out'),900);}R.toggle('oc-kite-over',now);}).observe(kite,{attributes:true,attributeFilter:['class','style']});
  // v285: always over «Так ляжет» — where it lies now, or where it lay last (from «Рукопись» it is not on the desk: he stood in the
  // middle of the screen)
  let kiteRect=null;
  // v297: in the editor the boy (a page being made) and the girl (the book being made) stand on the brass plate over «Так ляжет», at
  // the size of the boy on the compositions' plate, and the plate says «Собирается книга» in place of the book's name; the page under
  // them is not dimmed any more (they no longer stand over it)
  // v299: from «Рукопись» they stand on its plate at the top left (over the chapter's sheets) — the girl ran in the middle of the screen
  const seen=(el,fading)=>{for(let e=el;e&&e.nodeType===1;e=e.parentElement){const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden'||(!fading&&+c.opacity<.3))return false;}return true;};
  const plateEl=()=>{if(H.classList.contains('bk-on'))return null;if(H.classList.contains('rk-on'))return null;const pl=window.__vtPlate?window.__vtPlate():document.querySelector('.ws-ttl.on');if(!pl)return null;const r=pl.getBoundingClientRect();return r.width>60&&r.top>20&&seen(pl,false)?pl:null;};
  function onPlate(el,on,text){const pl=plateEl();if(!on||!pl){el.classList.remove('plate');if(!document.querySelector('.bk-kite.on.plate,.bk-girl.on.plate')){document.querySelectorAll('.oc-busy').forEach(q=>q.classList.remove('oc-busy'));}return false;}
    const r=pl.getBoundingClientRect(),img=el.querySelector('img'),W=300,boy=el===kite,fx=boy?.80:.52,ar=boy?428/496:273/420,fy=boy?.972:.79;/* v299: his soles are at row 416 of 428; her feet at row 215 of 273 (below them her puddle, now cut off) *//* v298: his soles (row 405 of 428, 80% across turned) on the plate's top edge */
    el.classList.add('plate');el.style.left=Math.round(r.left+r.width*(boy?.48:.5)-W*fx)+'px';el.style.top=Math.round(r.top-W*ar*fy+(boy?1:-9))+'px';/* v300: her splashes on the plate, not under its edge */
    pl.dataset.busy=text||'Собирается книга';let bt=pl.querySelector('.oc-bt');if(!bt){bt=document.createElement('em');bt.className='oc-bt';pl.appendChild(bt);}bt.textContent=pl.dataset.busy;pl.classList.add('oc-busy');if(pl.matches('.rk-plate'))document.querySelector('.ws-left .ws-tabs')?.classList.add('oc-busy');return true;}
  window.addEventListener('resize',()=>{[kite,girl].forEach(el=>{if(el.classList.contains('plate')&&el.classList.contains('on'))onPlate(el,true,document.querySelector('.ws-ttl')?.dataset.busy);});});
  function placeKite(){const pn=document.querySelector('.shell.wp-on .wp-pane .wp-page'),r0=!H.classList.contains('rk-on')&&pn?.getBoundingClientRect();
    if(r0&&r0.width>100)kiteRect={x:r0.left+r0.width/2,y:r0.top+r0.height/2,vw:innerWidth,vh:innerHeight};
    // v288: he always stands at the right, where «Так ляжет» stands — from «Рукопись» too, and with «Так ляжет» closed (in the middle
    // he stood over the sheet)
    let r=kiteRect&&kiteRect.vw===innerWidth&&kiteRect.vh===innerHeight?kiteRect:null;
    if(!r){const w=document.getElementById('editorPaperWrap')?.getBoundingClientRect(),right=w&&w.width>100?w.right:innerWidth*.62;r={x:right+Math.max(160,(innerWidth-right)/2),y:innerHeight*.5};r.x=Math.min(r.x,innerWidth-190);}
    kite.style.left=Math.round(r.x)+'px';kite.style.top=Math.round(r.y)+'px';}
  setTimeout(placeKite,4000);window.addEventListener('resize',()=>{kiteRect=null;});
  // v292: the journal and the watchdog — the book can never stay «busy» for good (it stopped opening until the page was reloaded)
  const J=(k,t,l)=>{try{window.OCHERKI_JOURNAL?.add(k,t,l);}catch(_){}};let why='',openT0=0;
  {let since=0,fl0=0,was='';setInterval(()=>{const now=performance.now(),b=busy||!!open.wait;
    if(b&&!since){since=now;was=why||'?';}else if(!b&&since){const d=Math.round(now-since);if(d>1500)J('книга',(was||'работа')+': '+d+' мс');since=0;why='';}
    if(flipping&&!fl0)fl0=now;else if(!flipping&&fl0){const d=Math.round(now-fl0);if(d>1400)J('книга','листание '+d+' мс',1);fl0=0;}
    if(openT0&&isOpen&&!busy){J('книга','открылась за '+Math.round(now-openT0)+' мс');openT0=0;}
    if(since&&now-since>30000&&!document.hidden){J('сторож','книга была занята '+Math.round((now-since)/1000)+' с ('+(busy?'busy ':'')+(open.wait?'wait ':'')+(flipping?'flip ':'')+was+') — сброшено',2);
      busy=false;open.wait=false;flipping=false;since=0;openT0=0;try{kite.classList.remove('on');H.classList.remove('oc-kite-keep','rk-leaving');girl.classList.remove('on');onPlate(girl,false);onPlate(kite,false);}catch(_){}}
    if(flipping&&fl0&&now-fl0>12000){J('сторож','листание зависло — сброшено',2);flipping=false;fl0=0;}},500);}
  window.__ocBkState=()=>({isOpen,busy,flipping,wait:!!open.wait,why,cur,n});
  function open(){if(isOpen||busy||open.wait){J('книга','«Книга» нажата, но не открылась: '+(isOpen?'уже открыта':busy?'занята ('+why+')':'ждёт ('+why+')'),isOpen?0:1);return;}
    if(!openT0)openT0=performance.now();why='открытие';
    // from «Рукопись» its sheets go away first (the book came in over them while they were still there)
    // v287: the fan gathers under the middle sheet and the chapters' plates fold away; the middle sheet stays (the boy over it, if the
    // book is being laid out) and goes off to the left as the book comes in (it all faded out at once, the sheet blinking)
    if(H.classList.contains('rk-on')&&!H.classList.contains('rk-leaving')){H.classList.add('rk-leaving');open.wait=true;let gw=0;
      /* v291: the writing desk's left plate (under the manuscript) goes at once — it stood there a moment as the book came in */
      {const wl=[...document.querySelectorAll('.ws-left .ws-tabs,.ws-left .ws-pbar')];const an=wl.map(e=>{try{return e.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease-in',fill:'forwards'});}catch(_){return null;}}).filter(Boolean);
        if(an.length){const t0=performance.now();const chk=()=>{if(['rk-leaving','rk-on','bk-on'].some(c=>H.classList.contains(c))&&performance.now()-t0<600000){setTimeout(chk,400);return;}an.forEach(a=>{try{a.cancel();}catch(_){}});};setTimeout(chk,1500);}}try{gw=+window.OCHERKI_MANUSCRIPT?.gather?.()||0;}catch(_){}setTimeout(()=>{open.wait=false;open();
      const back=()=>{if(isOpen)setTimeout(()=>H.classList.remove('rk-leaving'),1200);else if(open.wait||busy)setTimeout(back,200);else{J('книга','листы Рукописи собрались, но книга не открылась — вернулись на место',2);H.classList.remove('rk-leaving');try{window.OCHERKI_MANUSCRIPT?.ungather?.();}catch(_){}}};setTimeout(back,400);},Math.max(420,gw));return;}
    let fresh=0;try{fresh=BK()?.fresh?.()||0;}catch(_){}
    // v262: the boy comes even when the book is ready (laying its spreads on the desk takes a few seconds too, with nothing seen)
    // v282: a book that is ready comes without the boy (shown for a moment he only blinked in the middle)
    if(fresh){open.wait=true;setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{open.wait=false;open1();})),60);return;}
    // v260: the boy stands where the page is being made — over «Так ляжет» when it lies on the desk — not over the writing sheet
    placeKite();
    open.wait=true;{const k=window.__ocKid?.()||'kite',im=kite.querySelector('img');im.src=`assets/book/${k==='kite'?'kite':k==='umbrella'?'girl-umbrella':'pier-jump'}.webp`;kite.dataset.kid=k;}
    // v282: the boy comes only when the laying out takes a while, and then stays at least a second (no blink)
    // v287: the book is known to need laying out (it is not fresh): the boy comes on the very first frame, and the laying out starts
    // once he is painted (he came after a second, after .7 s of nothing: three empty seconds, then a blink of him)
    const kiteAt=performance.now();/* v295: the running girl, in the middle — everything of the book is hers (the boy stood at the right of an empty screen) */girl.querySelector('span').textContent='Собирается книга';girl.classList.remove('pdf');{/* from the editor she runs over «Так ляжет» (the sheet lies in the middle); from «Рукопись» in the middle of the emptied desk */girl.classList.remove('side');girl.style.left='';girl.style.top='';const onP=onPlate(girl,true,'Собирается книга');/* v303: dark at evening only over the emptied desk of «Рукопись» */girl.classList.toggle('desk',!girl.classList.contains('plate'));}girl.classList.add('on');if(!girl.classList.contains('plate'))H.classList.add('oc-kite-keep');/* «Так ляжет» stays dimmed under him until the book has come (it came back between them: a blink) */const kiteT=0;
    // v258: the book is laid out in steps behind the boy (it held the page for a long time, up to «страница не отвечает»)
    requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{const go=()=>{const wait=Math.max(0,900-(performance.now()-kiteAt));// v285: the boy goes first (his fading done), then the book comes — not both at once
      setTimeout(()=>{girl.classList.remove('on');setTimeout(()=>{girl.classList.remove('side','desk');onPlate(girl,false);},500);setTimeout(()=>{open.wait=false;open1();setTimeout(()=>H.classList.remove('oc-kite-keep'),1600);},420);},wait);};if(window.__ocherkiBookInSteps)window.__ocherkiBookInSteps(()=>requestAnimationFrame(()=>requestAnimationFrame(go)));else go();},Math.max(60,480-(performance.now()-kiteAt)))));}/* v289: the heavy laying-out waits until «Так ляжет» has gone into the dusk (it froze lit, then went dark at once) */
  function open1(){try{open0();}catch(err){console.warn('book open',err);H.classList.remove('bk-on');board.classList.remove('on');isOpen=false;busy=false;}}
  let fromMs0=false,fromAr0=false,want0=-1,openUid='',camIn0=false;
  function open0(){board.classList.remove('bk-rest');
    const B=BK();n=B?.ready?.()||0;if(!n){window.OCHERKI_SAY?.('В книге пока нечего показать — напишите хотя бы несколько строк');return;}
    const fromMs=H.classList.contains('rk-on');busy=true;isOpen=true;/* v353: the little spreads hidden from the very start (they showed a moment before they came down) */if(document.documentElement.classList.contains('vt')){strip.getAnimations().forEach(a=>{try{a.cancel();}catch(_){}});strip.style.opacity='0';}
    // the spread of the sheet being written — or of the one in the middle of «Рукопись» (and on which side its page lies)
    let uid='';try{uid=(fromMs&&window.OCHERKI_MANUSCRIPT?.centerUid?.())||frame()?.contentWindow?.currentPage?.()?.uid||'';}catch(_){}
    openUid=uid;let side='right';cur=0;try{const pk=window.__ocherkiPeekPage?.(uid,fromMs?-1:(window.__ocherkiEditorRatio?.()??-1));if(pk){cur=Math.max(0,Math.min(n-1,pk.spread>=0?pk.spread:pk.near>=0?pk.near:0));side=pk.side;}}catch(_){}
    /* v316: from «Рукопись» the book opens on the spread chosen there */if(fromMs){const k=window.OCHERKI_MANUSCRIPT?.spread?.();if(Number.isInteger(k)&&k>=0&&k<n)cur=k;}
    const from=fromMs?null:paneRect();
    /* v344: brought by the camera the book is already open on its spread (it came closed and turned a leaf as the camera landed); v414: so is the book opened unseen behind the draft at the way in */camIn0=(!!window.__ocCam||!!window.__ocBookUnseen)&&H.classList.contains('vt');
    H.classList.add('bk-on');measure();buildStrip();want0=cur;show(!fromAr&&!camIn0&&cur>0?0:cur);/* v321: from «Рукопись» too the book comes closed and opens with one leaf on the chosen spread *//* v286: from the editor the cover is laid at once (the open spread's words showed over the editor for a moment) */plates();setTitle();try{BK().framing?.(spreadEl);}catch(_){}
    board.style.transition='none';board.classList.add('on','bk-now');
    // v285: the heavy part (strip, plates, the spread) is done first with the book unseen; it moves only two frames later, in one
    // smooth movement (started in the same frame, the first part of its way was lost — the book came in with a jerk)
    fromMs0=fromMs;fromAr0=fromAr;board.style.visibility='hidden';board.style.opacity='0';requestAnimationFrame(()=>requestAnimationFrame(()=>{board.style.visibility='';board.style.opacity='';board.classList.remove('bk-now');come0();}));}
  function come0(){const fromMs=fromMs0,fromAr=fromAr0,quick=fromMs||fromAr||camIn0;/* v347: brought by the camera from «Писать» its plates and strip come as soon as from «Рукопись» */stripCalm=performance.now()+(quick?800:2600);
    // v286: the plates come out from under the book as it comes to rest — the compositions' column to the left (its little spreads
    // come once the spread is open), the settings, the file and the notes to the right, one after another
    {const d=quick?560:1060;untuck();vars.hidden=false;vars.dataset.key='';vplace();try{syncVars(fromMs||fromAr?cur:(want0>=0?want0:cur));}catch(_){}// v287: the frames of the spread it opens on, at once
      slideIn(vars,-1,d);slideIn(kl,1,d+60);slideIn(kr,1,d+140);cap.animate([{opacity:0},{opacity:1}],{duration:500,delay:d,easing:'ease-out',fill:'backwards'});
      setTimeout(()=>{if(!isOpen)return;const b0=busy;busy=false;try{syncNotes();}catch(_){}busy=b0;},d+220);}
    {const v=$('.bk-stripv'),t0=performance.now();v.getAnimations().forEach(a=>{try{a.cancel();}catch(_){}});/* v353: in the vitrine the tray stands at once with the book; only the little spreads wait (hidden inside it) */const VT=document.documentElement.classList.contains('vt');if(VT){strip.getAnimations().forEach(a=>{try{a.cancel();}catch(_){}});strip.style.opacity='0';v.style.opacity='';}else v.style.opacity='0';
      // v289: the little spreads come last — out from under the book's lower edge, once the plates are out and the ones in sight are
      // drawn (they are drawn only when the book rests; the strip came out empty and filled before the eye)
      const after=(quick?560:1060)+420,token=openUid+':'+t0;come0.strip=token;
      /* v416: every little spread in sight is laid before the strip rises (only those round the open one were: the last on the right came in after) */const ready=()=>{const vr=v.getBoundingClientRect();let ok=true,made=0;for(let k=0;k<Math.min(n,strip.children.length);k++){const el=strip.children[k];const r=el.getBoundingClientRect();if(r.right<vr.left-4||r.left>vr.right+4)continue;if(!filled.has(k)&&!el.children[0]?.firstElementChild){if(made<2){made++;try{const t=thumbOf(k);if(t)putThumb(el,k,t);}catch(_){}}/* two at a time: all at once held the book up half a second */if(!filled.has(k)&&!el.children[0]?.firstElementChild)ok=false;}}return ok;};
      const wait=()=>{if(!isOpen||come0.strip!==token)return;/* v349: the little spreads come out from under the book after the camera has landed (they stood there already as it began to move) */const shut=!!window.__ocDrapeShut;/* v368: behind shut curtains the little spreads are put in place at once (the screen must stand ready when they open) */if(!shut&&window.OC_CAM?.flying?.()){setTimeout(wait,120);return;}/* v327: the strip waits for the book to come to its spread (it came out at the cover and then slid aside) */const there=!(want0>0)||cur===want0;if(!there)wait.at=0;else if(!wait.at)wait.at=performance.now();const el=performance.now()-t0,calm=performance.now()>=stripCalm&&!flipping&&there&&performance.now()-wait.at>260;
        if(shut){if(!ready()&&el<2500){setTimeout(wait,60);return;}paintStrip();v.style.opacity='';strip.style.opacity='';v.style.clipPath='';v.dataset.out='1';return;}
        if(el<after||!(calm&&ready())&&el<Math.max(after,stripCalm-t0)+(want0>0?5200:2500)){setTimeout(wait,120);return;}paintStrip();
        v.style.opacity='';if(VT){/* v412: they rise from under the mat's lower edge (cut there) onto their places, as the draft's photos do */const rise=()=>{if(!isOpen||come0.strip!==token)return;strip.style.opacity='';const vr=v.getBoundingClientRect(),wb=document.querySelector('#vtFrame .win')?.getBoundingClientRect().bottom||innerHeight,sc=vr.height/(v.offsetHeight||vr.height)||1,below=Math.max(0,Math.round((wb-vr.bottom)/sc));v.style.clipPath=`inset(-80px -80px ${-below}px -80px)`;const a=strip.animate([{transform:`translateY(${below+v.offsetHeight-strip.offsetTop+6}px)`},{transform:'none'}],{duration:760,easing:'cubic-bezier(.25,.1,.2,1)',fill:'backwards'});const off=()=>{if(a.playState!=='running')v.style.clipPath='';};a.onfinish=off;a.oncancel=off;};
          /* v413: they rise once the pictures in sight are decoded (some came in while still drawing — a jerk) */const vr0=v.getBoundingClientRect(),ims=[...strip.querySelectorAll('img')].filter(i=>{const r=i.getBoundingClientRect();return r.right>vr0.left&&r.left<vr0.right&&!(i.complete&&i.naturalWidth);});if(!ims.length)rise();else{let dn=false;const fin=()=>{if(!dn){dn=true;rise();}};Promise.all(ims.map(i=>i.decode().catch(()=>{}))).then(fin);setTimeout(fin,1500);}}else v.animate([{translate:`0px ${-stripHide()}px`,opacity:0},{opacity:1,offset:.3},{translate:'0px 0px',opacity:1}],{duration:820,easing:'cubic-bezier(.3,.1,.2,1)',fill:'backwards'});v.dataset.out='1';};
      v.dataset.out='';setTimeout(wait,120);}
    if(fromMs||fromAr){// from «Рукопись» (or from the archive, its things going aside at the same moment): the whole book comes in from the right
      clearTimeout(paneT);aside(true,0,fromMs);H.classList.add('bk-paneoff');if(fromMs){try{window.OCHERKI_MANUSCRIPT?.slideAway?.(620);}catch(_){}window.OCHERKI_MANUSCRIPT?.close?.(true);}
      board.style.transition='none';requestAnimationFrame(()=>requestAnimationFrame(()=>board.style.transition=''));
      /* v291: from «Рукопись» the book comes in once the middle sheet has gone off (the screen clean first; they crossed) */
      {const o={duration:760,delay:fromMs?440:0,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'};board.animate([{translate:'100vw 0px'},{translate:'0px 0px'}],o);ltPin(o);}
      if(fromMs&&want0>0&&!camIn0){const tw=want0;clearTimeout(leafT);leafT=setTimeout(()=>{leafT=0;if(isOpen&&tw>0&&cur!==tw)turnTo(tw);},1450);}}
    else{// from the editor: the desk goes off to the left, «Так ляжет» fades, the book comes in closed from the right (its cover up)
      // and, once it lies, opens — one leaf, straight on the spread of the sheet being written
      /* v347: brought straight from «Писать» by the camera the book is already open on the sheet's spread — no cover, no leaf to turn */if(camIn0){aside(true,0);clearTimeout(paneT);H.classList.add('bk-paneoff');setTimeout(()=>{busy=false;try{syncVars();}catch(_){}},140);return;}
      aside(true,760);const p=pane(),target=want0;// v287: the spread the book opens on, kept before the cover is laid (v286 lost it: every book opened on its cover)
      /* v298: «Так ляжет» goes off to the right whole, not fading, before the book comes in over its place */
      if(p){const w=p.getBoundingClientRect();paneFade=p.animate([{translate:'0px 0px'},{translate:`${Math.max(0,innerWidth-w.left)+40}px 0px`}],{duration:520,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards',composite:'add'});}
      if(target>0)show(0);
      // v286: the book comes whole (not see-through) from beyond the screen's edge, a moment after the desk has begun to go — it came
      // half way in, faint, over the writing sheet still there (the sheet's words showed through it)
      board.style.transition='none';requestAnimationFrame(()=>requestAnimationFrame(()=>board.style.transition=''));
      const comeO={duration:980,delay:260,easing:'cubic-bezier(.22,.68,.25,1)',fill:'backwards'};const come=board.animate([{translate:'100vw 0px'},{translate:'0px 0px'}],comeO);ltPin(comeO);
      // v305: the photographs of the spread laid on the book (the cover; new photos just added) are decoded before the book starts to come —
      // the cover showed a moment later than the book, and new photos were decoded during the slide (it jerked)
      try{const ims=[...board.querySelectorAll('.bk-spread img')].filter(i=>!i.complete||!i.naturalWidth||!i.__ocDec);if(ims.length){come.pause();Promise.race([Promise.all(ims.map(i=>(i.__ocDec=1,i.decode?i.decode().catch(()=>{}):null))),new Promise(r=>setTimeout(r,450))]).then(()=>{try{come.play();}catch(_){}});}}catch(_){}
      clearTimeout(paneT);const pf=paneFade;paneT=setTimeout(()=>{const off=()=>{if(isOpen&&paneFade===pf)H.classList.add('bk-paneoff');};pf?pf.finished.then(off,()=>{}):off();},300);
      // the spread it opens on is made ready while the book comes in (its photographs decoded), so the leaf turns without a stumble
      let ready=Promise.resolve();if(target>0)try{const sp=BK().spread(target),tmp=document.createElement('div');
        tmp.style.cssText='position:fixed;left:-99999px;top:0;width:600px;height:600px;overflow:hidden;visibility:hidden;pointer-events:none';tmp.innerHTML=(sp?.left||'')+(sp?.right||'');document.body.appendChild(tmp);
        ready=Promise.race([Promise.all([...tmp.querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):null)),new Promise(r=>setTimeout(r,1600))]).then(()=>tmp.remove(),()=>tmp.remove());}catch(_){}
      const opened=()=>setTimeout(()=>{busy=false;if(isOpen&&target>0)turnTo(target);else try{syncVars();}catch(_){}},140);Promise.all([come.finished.catch(()=>{}),ready]).then(opened,opened);return;}
    setTimeout(()=>{busy=false;try{syncVars();syncNotes();}catch(_){}},1300);}
  // to: 'write' — the page goes back into «Так ляжет», the desk comes back from the left; 'manuscript' — the book goes off to the
  // right whole and «Рукопись» opens on the open spread's sheet under it
  function close(to,after,tries=0){if(!isOpen){after?.();return;}/* v321: closed before its one leaf to the chosen spread — that spread is still the one the sheet is on */if(leafT){clearTimeout(leafT);leafT=0;if(want0>0)cur=want0;}/* v329: «Рукопись» opens on the spread the book was open at */if(typeof cur==='number')window.__ocherkiBookAt=cur;if(!tries)J('книга','закрытие → '+(to||''));window.__ocherkiHideFrameTools?.();if((busy||flipping)&&tries<15){setTimeout(()=>close(to,after,tries+1),200);return;}busy=true;
    // v286: the plates go back under the book first, then the book goes
    // v289: and before them the little spreads go back under the book's lower edge (the reverse of its coming)
    pmenu.hidden=true;cmenu.hidden=true;notes.classList.remove('unfold');wrapMode=false;wrapOff();
    {const v=$('.bk-stripv');if(v&&getComputedStyle(v).opacity>.05&&!board.classList.contains('vars-on')){try{v.animate([{translate:'0px 0px',opacity:1},{opacity:1,offset:.8},{translate:`0px ${-stripHide()}px`,opacity:0}],{duration:340,easing:'cubic-bezier(.45,.05,.55,.95)',fill:'forwards'});}catch(_){}
      setTimeout(()=>{tuck();setTimeout(()=>close2(to,after),330);},240);return;}}
    tuck();setTimeout(()=>close2(to,after),330);}
  // how far up the strip goes to lie whole under the book
  function stripHide(){const v=$('.bk-stripv');if(!v||!geo)return 200;return Math.round((parseFloat(v.style.top)||0)-(geo.top+geo.h)+v.offsetHeight+4);}
  function close2(to,after){syncSheet();pmenu.hidden=true;cmenu.hidden=true;try{wrapOff();vars.hidden=true;vtab.hidden=true;notes.hidden=true;board.classList.remove('vars-on');}catch(_){}const ft=document.querySelector('.photo-frame-tools');if(ft)ft.hidden=true;
    const p=pane(),end=ms=>setTimeout(()=>{H.classList.remove('bk-on');board.classList.remove('on');isOpen=false;busy=false;fill(L,'');fill(R,'');board.getAnimations().forEach(a=>a.cancel());untuck();
      // v285: the closed book takes no part in the page's layout (its pages and little spreads made every measure of the editor slow)
      setTimeout(()=>{if(!isOpen&&!board.classList.contains('on'))board.classList.add('bk-rest');},500);},ms);
    if(to==='manuscript'){board.animate([{translate:'0px 0px'},{translate:'100vw 0px'}],{duration:700,easing:'cubic-bezier(.45,.05,.55,.95)',fill:'forwards'});
      // the desk is put back in its place under the book at once (where «Рукопись» measures the writing sheet), and «Рукопись» opens
      // over it in the same moment — its middle sheet lies on the writing sheet, the book goes off over both
      // v287: but the stack (and the book's name) stay hidden until «Рукопись» has put them away itself (they came back for a moment:
      // its photograph showed at the left and went under the sheet)
      H.classList.add('bk-to-rk');clearTimeout(close2.rk);close2.rk=setTimeout(()=>H.classList.remove('bk-to-rk'),1800);anims.forEach(x=>{try{x.cancel();}catch(_){}});anims=[];
      after?.();clearTimeout(paneT);paneT=setTimeout(()=>{H.classList.remove('bk-paneoff');try{paneFade?.cancel();}catch(_){}paneFade=null;},900);end(720);return;}
    // v286: the bar stays where it stands while the desk comes back (it followed the writing sheet on its way: a jerk aside and back)
    window.__ocBootBusy=Math.max(window.__ocBootBusy||0,performance.now()+1500);
    board.classList.remove('on');aside(false,760);clearTimeout(paneT);H.classList.remove('bk-paneoff');try{paneFade?.cancel();}catch(_){}paneFade=null;
    const tr=paneRect();if(tr){const r=R.getBoundingClientRect();document.querySelector('.wp-pane .wp-page')?.animate([{translate:`${r.left-tr.left}px ${r.top-tr.top}px`},{translate:'0px 0px'}],{duration:760,easing:'cubic-bezier(.45,.05,.3,1)'});}
    end(780);setTimeout(()=>after?.(),790);}
  // ——— the spread's composition on the bar: ‹ › go through the ones that fit, the middle key lists them; the book is laid out anew
  // where it lies and stays on the spread of that photo
  const cmenu=document.createElement('div');cmenu.className='bk-cmenu';cmenu.hidden=true;document.body.appendChild(cmenu);
  function syncComp(){const c=BK()?.compositions?.(cur),w=bar();if(!w)return;w.querySelectorAll('.bkc').forEach(b=>b.classList.toggle('off',!c||!c.list.length));}
  window.__ocDeskRelayout=()=>{if(busy||flipping)return false;busy=true;try{BK().relayout?.();n=BK().ready();cur=Math.max(0,Math.min(n-1,cur));buildStrip();show(cur);plates();spreadEl.animate([{opacity:.35},{opacity:1}],{duration:420,easing:'ease-out'});}catch(_){}busy=false;return true;};
  function compose(id){if(!id||busy||flipping)return;why='композиция';if(!vars.hidden)vclose(false);window.__ocherkiHideFrameTools?.();busy=true;rustle();const at=BK().compose(cur,id);n=BK().ready();cur=Math.max(0,Math.min(n-1,at));
    buildStrip();show(cur);plates();busy=false;spreadEl.animate([{opacity:.35},{opacity:1}],{duration:420,easing:'ease-out'});
    const lab=id==='auto'?'Как выберет книга':BK().compositions(cur)?.list.find(x=>x.id===id)?.label;if(lab)window.OCHERKI_SHOW_TOAST?.(lab);syncVTab();}
  function step(dir){const c=BK()?.compositions?.(cur);if(!c||!c.list.length)return;const i=c.list.findIndex(x=>x.id===c.now);compose(c.list[((i<0?(dir>0?-1:0):i)+dir+c.list.length)%c.list.length].id);}
  // v276 — the spread's other compositions, shown before they are chosen. Over the book a quiet line «Другие композиции этого
  // разворота · N» (or «выбрано вами · вернуть как было» when the author chose one); a press lays the variants out in little in
  // place of the strip under the book: the real spread in each one, five at a time, thin arrows, «1–5 из N». A variant pressed is
  // shown on the open book as it would lie, with how many spreads after it would change; «сохранить» keeps it, «не сохранять»
  // puts the book back. Only the spread's own chapter is laid out for a variant, a little at a time, so nothing stops.
  // v277 — the spread's other compositions lie over the book, between the bar and the spread, always (when the spread has them):
  // little spreads in a row, the one laid now marked; a press shows that one on the spread, and «сохранить» / «не сохранять»
  // come beside the row; «вернуть как было» when a composition was chosen by hand. (They lay under the book, over the pages'
  // strip, and opened from a line or from arrows on the bar.)
  const vtab={hidden:true};
  const vars=document.createElement('div');vars.className='bk-vars';vars.hidden=true;
  vars.innerHTML='<span class="bkv-kick">композиции разворота</span><button type="button" class="bkv-arr" data-d="-1" aria-label="Предыдущие">‹</button><div class="bkv-row"></div><button type="button" class="bkv-ask">Загрузить дополнительные развороты</button><span class="bkv-load" role="status" aria-label="Готовятся варианты"></span><span class="bkv-none">Для этого разворота<br>других композиций нет</span><button type="button" class="bkv-arr" data-d="1" aria-label="Следующие">›</button>'
    +'<div class="bkv-side"><span class="bkv-cnt"></span><span class="bkv-say"></span><span class="bkv-acts"><button type="button" class="bkv-ok">сохранить</button><button type="button" class="bkv-no">не сохранять</button></span><button type="button" class="bkv-back">вернуть как было</button></div><span class="bkv-done" aria-live="polite">✓ сохранено</span>';
  board.appendChild(vars);
  const vrow=vars.querySelector('.bkv-row'),vcnt=vars.querySelector('.bkv-cnt'),vsay=vars.querySelector('.bkv-say'),vok=vars.querySelector('.bkv-ok');
  let vlist=[],vpage=0,vpick=null,vnow='',vT=0,PER=5;
  // v286: a column at the book's left, as high as the book; as many little spreads in it as its height holds (3 on a narrow screen,
  // 5 on a wide one), the arrows leaf the rest
  function vplace(){if(!geo)return;const [pw,ph]=BK()?.size?.()||[1,1],tw=geo.tw,th=Math.round(tw/2*ph/pw),item=th+34;
    // where the column comes near the screen's edge the workshop's name in the corner steps back while the book is open
    const KITE_H=150,x=geo.left-geo.air-geo.col,hmax=Math.min(Math.min(Math.max(geo.h,innerHeight-geo.top-150),innerHeight-geo.top-26),geo.h)/* v401: the plate is the book's height and never changes; the places are counted inside it (they were counted for the window: the last was cut off and the plate jumped) */,fit0=Math.max(1,Math.floor((hmax-150)/item)),fit=hmax-150-fit0*item>=KITE_H||fit0<=3?fit0:fit0-1;/* v290: room at the foot for the boy with the kite — while at least three little spreads stay */H.classList.toggle('bk-edge',x<120);let per=Math.max(1,Math.min(geo.narrow?3:5,fit));/* v296: the boy always has his room inside the plate (on a lower screen one little spread fewer: he stood outside it) */while(per>2&&hmax-150-per*item<KITE_H)per--;PER=per;vars.classList.toggle('kite-room',hmax-150-per*item>=KITE_H);
    vars.style.setProperty('--tw',tw+'px');vars.style.setProperty('--th',th+'px');
    Object.assign(vars.style,{left:x+'px',top:geo.top+'px',bottom:'',minHeight:hmax+'px',height:hmax+'px'});vars.style.setProperty('width',geo.col+'px','important');}
  function vstate(){/* v289: of the spread the plate shows (while a leaf turns it still shows the one it came from: «вернуть как было» went and came back) */const va=vars.dataset.at!==undefined&&vars.dataset.at!==''&&vars.dataset.key?+vars.dataset.at:cur,own=BK()?.own?.(va)||'auto',picking=!!vpick&&vpick!==vnow;vars.classList.toggle('picking',picking);vars.classList.toggle('own',own!=='auto'&&!picking);
    if(!picking)vsay.textContent='';}
  // v287: the frames come at once — «сейчас» and an empty frame for each other composition, with a quiet «подбираю варианты…»; each
  // variant is laid out by itself between the hand's moves and develops softly in its own frame (the row stood empty for seconds and
  // came all at once). While the book moves or turns nothing is laid out (it waits); the next spread's variants are laid out ahead
  const vbtn=x=>`<button type="button" class="bk-th bkv wait${x.id===vnow?' now':''}${(vpick?vpick===x.id:x.id===vnow)?' cur':''}" data-id="${esc(x.id)}" title="${esc(x.label)}"><i class="bk-tl"></i><i class="bk-tr"></i><em>${x.id===vnow?'<b>сейчас</b>':esc(x.label)}</em></button>`;
  function vcount(){const from=vpage*PER,n=Math.min(PER,Math.max(0,vlist.length-from));vcnt.textContent=vlist.length>PER?`${from+1}–${from+n} из ${vlist.length}`:'';
    vars.querySelectorAll('.bkv-arr').forEach(b=>{b.classList.toggle('off',+b.dataset.d<0?vpage===0:from+PER>=vlist.length);b.hidden=vlist.length<=PER;});}
  // v290: a variant that comes out looking the same as «сейчас» or as one before it is not offered (a composition the spread cannot
  // hold — «два фото» with one photo — falls back to one it can: three same little spreads stood in a row). Its frame folds away and
  // the next composition comes up into the row; what was found is kept for the spread, so it is not shown again
  const vseen=new Map(),vdup=new Map();
  // v300: the little spreads laid out, kept per spread for the book as it is laid out now (a new laying out — its spreads anew — forgets them)
  const vcache=new WeakMap();const vc=key=>{const s=window.__ocherkiSpreads;if(!s||!key)return null;let m=vcache.get(s);if(!m){m=new Map();vcache.set(s,m);}
    let e=m.get(key);if(!e){e=new Map();m.set(key,e);if(m.size>15)m.delete(m.keys().next().value);}return e;};
  function vfromCache(){const e=vc(vars.dataset.key);if(!e||!e.size)return;vrow.querySelectorAll('.bkv.wait:not(.now)').forEach(el=>{const v=e.get(el.dataset.id);if(!v)return;
    if(v==='none')el.classList.add('none');else{el.children[0].innerHTML=v.left;el.children[1].innerHTML=v.right;el.classList.toggle('single',v.single);scaleIn(el);}el.classList.remove('wait');});}
  const seenOf=k=>{let m=vseen.get(k);if(!m){m=new Set();vseen.set(k,m);if(vseen.size>40)vseen.delete(vseen.keys().next().value);}return m;};
  const dupOf=k=>{let m=vdup.get(k);if(!m){m=new Set();vdup.set(k,m);if(vdup.size>40)vdup.delete(vdup.keys().next().value);}return m;};
  function vdrop(el){const id=el.dataset.id;vlist=vlist.filter(x=>x.id!==id);dupOf(vars.dataset.key).add(id);el.classList.remove('wait');el.classList.add('gone');
    const h=el.getBoundingClientRect().height,mb=parseFloat(getComputedStyle(el).marginBottom)||0;
    const fin=()=>{el.remove();const from=vpage*PER,part=vlist.slice(from,from+PER);if(!part.length&&vpage>0){vpage--;vdraw();return;}
      part.forEach((x,k)=>{if(vrow.querySelector(`.bkv[data-id="${CSS.escape(x.id)}"]`))return;const t=document.createElement('div');t.innerHTML=vbtn(x);const b=t.firstChild;vrow.appendChild(b);try{b.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.3,.6,.3,1)'});}catch(_){} });
      vars.classList.toggle('empty',vlist.length<=1&&!!vrow.querySelector('.bkv.now')&&vlist.every(x=>x.id===vnow));vcount();vfromCache();vfill();};
    /* v401: a repeat was never seen — it closes up unseen */try{const a=el.animate([{opacity:0,height:h+'px',marginBottom:mb+'px'},{opacity:0,height:'0px',marginBottom:'0px',offset:1}],{duration:420,easing:'cubic-bezier(.45,.05,.3,1)',fill:'forwards'});a.onfinish=fin;}catch(_){fin();}}
  function vdraw(){const from=vpage*PER,part=vlist.slice(from,from+PER);vars.classList.toggle('empty',!vlist.length);vars.classList.remove('wait');
    vrow.classList.remove('loading');
    vrow.innerHTML=part.map(vbtn).join('');vcount();
    // «сейчас» is the spread as it lies: its little picture is at hand at once
    const at=+vars.dataset.at,nowEl=vrow.querySelector('.bkv.now');if(nowEl&&(at===cur||flipping)){try{const t=thumbOf(at);if(t){nowEl.children[0].innerHTML=t.left;nowEl.children[1].innerHTML=t.right;nowEl.classList.toggle('single',t.single);scaleIn(nowEl);nowEl.classList.remove('wait');}}catch(_){}}
    vfromCache();vfill();vstate();}
  // v288: a variant is a chapter laid out anew (a tenth of a second to most of one): one is laid out only while the hand rests a
  // moment, with a breath after it — they came one after another without a pause, and for seconds the page did not answer the hand
  // (the little spreads did not lift under it)
  // v291: a variant can take a second or two of the page (a whole chapter laid out anew): it starts only when the hand has rested
  // longer, and after a heavy one the next waits in proportion — a leaf turned meanwhile waited for it and stuttered (a blink)
  /* v299: laid out by themselves (no hand on the plate) they wait for a longer rest — the leaf turned into one of them stumbled again */
  let vByHand=false;const handNear=()=>performance.now()-lastHand<(vByHand?(vHeavy?1500:600):(vHeavy?4500:2500));let vHeavy=0;
  // v292: the compositions are laid out only when asked — the hand comes onto their plate (or presses it). Laid out by themselves
  // after a pause, each took 1–2 s of the page, and the next turn of the leaf fell into it: the spread blinked
  function vAuto(){if(!isOpen||vars.hidden)return;if(busy||flipping){vAuto.t=setTimeout(vAuto,400);return;}vAsk(false);}
  let vWant='';const vAsk=(h)=>{if(h!==false)vByHand=true;const key=vars.dataset.key;if(!key||vWant===key)return;if(h===false)vByHand=false;vWant=key;vars.classList.remove('vask');vfill();};
  /* v400: the frames the press brings come one after another from the top, as the variants come in «Рукопись», and the plate grows to
     hold them softly meanwhile (they all came at once and the plate jumped to its new height) */
  /* v300: only on the button «Загрузить другие варианты» (laid out by themselves, or as the hand passed over the plate, they held
     the page as the leaf turned); what was laid out stays for the spread until the book is laid out anew (it was laid out again on
     each return) */
  vars.querySelector('.bkv-ask').addEventListener('click',e=>{e.stopPropagation();vAsk();});
  // v292: the boy stands inside the plate at its foot (twice as big), his kite flies out past the plate's edge over the desk — he is
  // drawn outside the plate (it clips what it holds) over the room kept for him in it, and only while the compositions are laid out
  const vkite=document.createElement('div');vkite.className='bkv-kite';vkite.setAttribute('aria-hidden','true');vkite.innerHTML='<img data-late="assets/book/kite.webp" alt="" draggable="false">';document.body.appendChild(vkite);
  function vkitePlace(){const on=isOpen&&!vars.hidden&&vars.classList.contains('vbusy')&&!vars.classList.contains('empty')&&/* v384: only while a variant that can be seen is still coming (he stayed for the ones behind the arrow); v389: seen = inside the plate and on the screen (a box past the plate's edge still had a rect, so he stayed) */(()=>{const P=vars.getBoundingClientRect();return [...vrow.querySelectorAll('.bkv.wait:not(.now)')].some(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>Math.max(P.left,0)+8&&r.left<Math.min(P.right,innerWidth)-8&&r.bottom>Math.max(P.top,0)&&r.top<Math.min(P.bottom,innerHeight);});})();if(!on){vkite.classList.remove('on');vkitePlace.k='';return;}
    const sp=vars.querySelector('.bkv-load'),R=vars.getBoundingClientRect(),r=sp?.getBoundingClientRect();if(!r)return;
    // v299: he comes only once the plate stands still where it will stay (he was set after it as it slid in: here, there, then on it)
    const k=Math.round(R.left)+','+Math.round(R.top)+','+Math.round(r.top);if(!vkite.classList.contains('on')){if(vkitePlace.k!==k||vars.getAnimations().some(a=>a.playState==='running')){vkitePlace.k=k;cancelAnimationFrame(vkitePlace.f);vkitePlace.f=requestAnimationFrame(()=>setTimeout(vkitePlace,60));return;}}
    vkitePlace.k=k;
    // where the room for him will be once it has opened (it opens softly): the plate's foot above its keys
    const w=vkite.offsetWidth||300,foot=r.top+108;vkite.style.left=Math.round(R.left+R.width/2-w*.76)+'px';/* v296: he is drawn turned (looking left): his feet are at 76% of the picture now */vkite.style.top=Math.round(foot-w*.863+6)+'px';if(!vkite.classList.contains('on')){vkite.getBoundingClientRect();vkite.classList.add('on');vkite.onAt=performance.now();}}
  setInterval(()=>{if(vkite.classList.contains('on')||vars.classList.contains('vbusy'))vkitePlace();},300);
  function vfill(){clearTimeout(vT);const key=vars.dataset.key,at=+vars.dataset.at;
    const pend=()=>[...vrow.querySelectorAll('.bkv.wait:not(.now)')];
    /* v300: «сейчас» is the spread as it lies — its little picture is taken, never laid out (on a return it was laid out as a variant) */
    {const nowEl=vrow.querySelector('.bkv.now.wait');if(nowEl&&at===cur){try{const t=thumbOf(at);if(t){nowEl.children[0].innerHTML=t.left;nowEl.children[1].innerHTML=t.right;nowEl.classList.toggle('single',t.single);scaleIn(nowEl);nowEl.classList.remove('wait');}}catch(_){}}}
    if(vWant!==key){vars.classList.remove('vbusy');vars.classList.toggle('vask',pend().length>0);vkitePlace();
      {const nowEl=vrow.querySelector('.bkv.now.wait');if(nowEl&&at===cur&&!flipping){try{const t=thumbOf(at);if(t){nowEl.children[0].innerHTML=t.left;nowEl.children[1].innerHTML=t.right;nowEl.classList.toggle('single',t.single);scaleIn(nowEl);nowEl.classList.remove('wait');}}catch(_){}}}return;}
    vfromCache();vars.classList.toggle('vbusy',pend().length>0);vkitePlace();
    const one=()=>{if(!isOpen||vars.hidden||vars.dataset.key!==key)return;if(!pend().length){vars.classList.remove('vbusy');vkitePlace();return;}if(at!==cur||busy||flipping||handNear()){vT=setTimeout(one,250);return;}
      const el=pend()[0];if(!el){vars.classList.remove('vbusy');vkitePlace();return;}
      /* v299: the boy is painted before the first one starts (he now waits for the plate to stand still) */if(!vkite.classList.contains('on')||performance.now()-(vkite.onAt||0)<380){if((one.w=(one.w||0)+1)<25){vT=setTimeout(one,120);return;}}one.w=0;
      let v=null;const t0=performance.now();try{v=BK()?.variant?.(cur,el.dataset.id);}catch(_){v=null;}const cost=performance.now()-t0;vHeavy=cost>300?1:0;
      // v277: each little spread is scaled by itself (scaling every page of the desk for each one made the whole book blink)
      if(v&&v.look){const seen=seenOf(key);if(!seen.size){try{const n=BK()?.lookNow?.(cur);if(n)seen.add(n);}catch(_){}}if(seen.has(v.look)){vdrop(el);return;}seen.add(v.look);}
      if(v){el.children[0].innerHTML=v.mini.left;el.children[1].innerHTML=v.mini.right;el.classList.toggle('single',v.single);scaleIn(el);}else el.classList.add('none');
      try{vc(key)?.set(el.dataset.id,v?{left:v.mini.left,right:v.mini.right,single:v.single}:'none');}catch(_){}
      el.classList.remove('wait');el.classList.add('dev');setTimeout(()=>el.classList.remove('dev'),900);
      vT=setTimeout(one,Math.max(320,Math.min(2500,cost*1.5)));};
    // v291: the next spread's variants are no longer laid out ahead (seconds of a page the hand did not ask for)
    // v294: the boy is painted first, then the laying out starts (the first little spread held the page and he came seconds late)
    if(vkite.classList.contains('on')){const t=++vfill.n;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(t===vfill.n)vT=setTimeout(one,260);}));}else vT=setTimeout(one,0);}
  vfill.n=0;
  function scaleIn(el){const [pw,ph]=BK()?.size?.()||[1000,1000];el.querySelectorAll('.page-canvas-host').forEach(h=>{const c=h.querySelector(':scope>.page-canvas');if(!c)return;const w=h.clientWidth,hh=h.clientHeight;if(!(w>1&&hh>1))return;
    const k=Math.min(w/pw,hh/ph);Object.assign(c.style,{width:pw+'px',height:ph+'px',transform:`scale(${k})`,left:Math.round((w-pw*k)/2)+'px',top:Math.round((hh-ph*k)/2)+'px'});});}
  // the row follows the open spread (laid anew only when the spread or its compositions change)
  function syncVars(i){const at=i==null?cur:i,c=isOpen?BK()?.compositions?.(at):null;
    // v286: the plate stays when the spread has no other composition — it says so quietly (it came and went with each spread)
    if(!isOpen){if(!vars.hidden){clearTimeout(vT);vars.hidden=true;}vpick=null;return;}
    if(!c||!c.list.length){if(!vars.hidden&&vars.classList.contains('empty')&&!vars.dataset.key){vplace();return;}
      const put=()=>{clearTimeout(vT);vpick=null;vlist=[];vnow='';vars.dataset.key='';vrow.innerHTML='';vcnt.textContent='';vars.classList.remove('vbusy','vask');vkitePlace();vars.querySelectorAll('.bkv-arr').forEach(b=>b.hidden=true);vars.classList.add('empty');vars.classList.remove('wait');vstate();};
      const was=vars.hidden;if(was){put();vars.hidden=false;vplace();varsIn();}else vroll(()=>{put();vplace();});return;}
    const key=at+'|'+c.now+'|'+c.list.map(x=>x.id).join(',');if(!vars.hidden&&vars.dataset.key===key){vplace();vstate();if(vrow.querySelector('.bkv.wait'))vfill();return;}
    // v277: laid out only when the leafing has stopped a moment (turning page after page, each spread's variants were laid out)
    const was0=vars.hidden;clearTimeout(syncVars.t);const draw=()=>{if(!isOpen||(i==null&&(flipping||busy||cur!==at)))return;
      vars.dataset.key=key;vars.dataset.at=at;vnow=c.now;clearTimeout(vAuto.t);{const d=vdup.get(key);vlist=[...c.list].filter(x=>!d||!d.has(x.id)).sort((a,b)=>(b.id===vnow)-(a.id===vnow));}vpage=0;vpick=null;
      const was=vars.hidden;if(was){vars.hidden=false;vplace();vdraw();varsIn();}else vroll(()=>{vplace();vdraw();});};if(i!=null)draw();else syncVars.t=setTimeout(draw,was0?0:220);}
  // v289: what the plate holds changes like the bar's name — a drum: the old words and little spreads roll down past the plate's lower
  // edge as the new come from above, as far as the bar's name rolls; the plate itself stands still (it changed at once)
  function vroll(apply){const calm=isOpen&&!vars.hidden&&vars.getClientRects().length&&getComputedStyle(vars).opacity>.5&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    vars.querySelectorAll(':scope>.bkv-gh').forEach(g=>g.remove());if(!calm){apply();return;}
    const parts=()=>[...vars.children].filter(k=>!k.matches('.bkv-kick,.bkv-done,.bkv-gh,.vt-led')&&k.getClientRects().length);
    // the old words and little spreads, as they lie, in a still layer inside the plate (its own edge clips them as it changes height)
    const R=vars.getBoundingClientRect(),bw=vars.clientLeft,bt=vars.clientTop,g=document.createElement('div');g.className='bkv-gh';g.setAttribute('aria-hidden','true');g.inert=true;
    parts().forEach(k=>{const r=k.getBoundingClientRect(),c=k.cloneNode(true);/* v301: what is hidden on the plate stays out of its copy (the places of variants not yet loaded showed in the copy for a moment, rolling down) */{const os=[...k.querySelectorAll('*')],cs=[...c.querySelectorAll('*')];for(let j=os.length-1;j>=0;j--)if(cs[j]&&getComputedStyle(os[j]).display==='none')cs[j].remove();}Object.assign(c.style,{position:'absolute',left:(r.left-R.left-bw)+'px',top:(r.top-R.top-bt)+'px',width:r.width+'px',height:r.height+'px',margin:'0',translate:'none'});g.appendChild(c);});
    const h0=R.height;try{vars.getAnimations().forEach(x=>{if(x.effect?.getKeyframes?.().some(f=>'height' in f))x.cancel();});}catch(_){}
    apply();vars.appendChild(g);const h1=vars.getBoundingClientRect().height;
    /* v393: as in «Рукопись» — the old little spreads go one after another, the last first, the new ones light up one after another, and
       the plate changes its height softly meanwhile (they rolled down blurred and the new rolled in from above: another motion) */
    const EASE='cubic-bezier(.4,0,.2,1)',og=[...g.querySelectorAll('.bkv')],n0=og.length,st=Math.min(110,640/Math.max(1,n0)),OUT=n0?420+(n0-1)*st:300;
    if(Math.abs(h1-h0)>1)vars.animate([{height:h0+'px',minHeight:'0px'},{height:h1+'px',minHeight:'0px'}],{duration:OUT+460,easing:'cubic-bezier(.45,.05,.3,1)'});
    og.forEach((c,k)=>{try{c.animate([{opacity:1},{opacity:0}],{duration:420,delay:(n0-1-k)*st,easing:EASE,fill:'forwards'});}catch(_){}});
    [...g.children].forEach(c=>{if(c.querySelector('.bkv')||c.matches('.bkv'))return;try{c.animate([{opacity:1},{opacity:0}],{duration:420,easing:EASE,fill:'forwards'});}catch(_){}});
    parts().forEach(k=>{if(k.querySelector('.bkv'))return;try{k.animate([{opacity:0},{opacity:1}],{duration:420,delay:Math.max(0,OUT-200),easing:EASE,fill:'backwards'});}catch(_){}});
    try{vrow.animate([{opacity:0},{opacity:0}],{duration:Math.max(0,OUT-120),fill:'backwards'});}catch(_){}
    vlight(Math.max(0,OUT-120));setTimeout(()=>g.remove(),OUT+60);}
  /* v393: the little spreads of the plate light up one after another, softly — the same as the variants in «Рукопись» */
  function vlight(at){vrow.querySelectorAll('.bkv').forEach((b,k)=>{try{b.animate([{opacity:0},{opacity:1}],{duration:700,delay:(at||0)+80+k*160,easing:'cubic-bezier(.4,0,.2,1)',fill:'backwards'});}catch(_){}});}
  function syncVTab(){syncVars();}
  function vopen(){syncVars();}
  // «не сохранять»: the spread as it lies (the row stays)
  function vclose(back){clearTimeout(vT);if(back&&vpick){vpick=null;show(cur);vrow.querySelectorAll('.bkv').forEach(b=>b.classList.toggle('cur',b.dataset.id===vnow));vstate();return;}vpick=null;vrow.querySelectorAll('.bkv').forEach(b=>b.classList.toggle('cur',b.dataset.id===vnow));vstate();}
  // v277: the variants are leafed with the wheel (no arrows)
  vars.addEventListener('wheel',e=>{if(vlist.length<=PER)return;e.preventDefault();const now=performance.now();if(now-(vars._w||0)<260)return;vars._w=now;const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)>0?1:-1;
    const last=Math.ceil(vlist.length/PER)-1,to=Math.max(0,Math.min(last,vpage+d));if(to!==vpage){vpage=to;vdraw();}},{passive:false});
  function vshow(id){const v=BK()?.variant?.(cur,id);if(!v)return;if(id===vnow){vclose(true);return;}vpick=id;vok.disabled=false;fill(L,v.full.left);fill(R,v.full.right);shadows();spreadEl.classList.toggle('single',v.single);BK()?.scale?.();
    spreadEl.animate([{opacity:.4},{opacity:1}],{duration:300,easing:'ease-out'});
    vsay.innerHTML=v.changed?`текст перетечёт: изменятся ещё <b>${v.changed} ${plural(v.changed,'разворот','разворота','разворотов')}</b>`:'изменится только этот разворот';
    vrow.querySelectorAll('.bkv').forEach(b=>b.classList.toggle('cur',b.dataset.id===id));vstate();}
  vars.addEventListener('click',e=>{e.stopPropagation();const a=e.target.closest('.bkv-arr');if(a&&!a.classList.contains('off')){vpage+=+a.dataset.d;vdraw();return;}
    const t=e.target.closest('.bkv');if(t&&!t.classList.contains('none')){vshow(t.dataset.id);return;}
    if(e.target.closest('.bkv-ok')&&vpick&&vpick!==vnow){const id=vpick;vpick=null;compose(id);/* v288: a quiet ✓ tells it was kept */const d=vars.querySelector('.bkv-done');d.classList.remove('on');void d.offsetWidth;d.classList.add('on');clearTimeout(d._t);d._t=setTimeout(()=>d.classList.remove('on'),1300);return;}
    if(e.target.closest('.bkv-no')){vclose(true);return;}
    if(e.target.closest('.bkv-back')){compose('auto');return;}});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&vpick)vclose(true);});
  // v276 — the director's notes for the author, in the margin to the right of the book, under its plates: a few quiet lines (photos
  // that went to the album, photos too small for their place). A note pressed opens its spread and offers what can be done; a
  // small photo can be kept as it is (it is not named again).
  // v285 — the cover as it will be bound: on the book's first spread (the first little spread of the strip) the back cover and the
  // spine come beside the front cover — the spine as wide as the book's pages make it, in the cover's own colour, its title along
  // it in a colour that reads on it; a brass plate over the book tells the spine's width and leads to the cover's words and photo
  // and to the file for the printer. The front cover never moves: the back and the spine come in at its left
  const wrapEl=document.createElement('div');wrapEl.className='bk-wrap';wrapEl.innerHTML=`<div class="bk-pg bk-wb"><div class="bk-in"></div>${LT}</div><div class="bk-ws"><span></span></div>`;spreadEl.appendChild(wrapEl);
  // v287: the back and the spine come only when asked — by the key on the bar («обложка с корешком»): the book turns to its cover and
  // the back and the spine come in at its left; a turn of a leaf or a press on the strip gives the book back as it is read. The
  // spine's colour is the back cover's at the edge it meets (its photo's edge once the photo is loaded, else its paper); the brass plate
  // with the spine's colours is gone. Its width is told on the bar — the book's estimate, the printer gives the exact one
  let wrapMode=false,wrapKey='',spineMm=0;
  const isCover=sp=>!!sp&&sp.single&&/dpk-cover\b/.test(sp.right||sp.left||'');
  function backHtml(){for(let k=n-1;k>=Math.max(1,n-3);k--){const sp=BK()?.spread(k),h=sp&&(sp.left||sp.right)||'';if(/data-master="D01-BACK-COVER"|dpk-back-cover/.test(h))return h;}return '';}
  function wrapKeyEl(){return bar()?.querySelector('[data-c="wrap"]');}
  function wrapOff(){wrapEl.classList.remove('on');wrapKeyEl()?.classList.remove('on');}
  function setWrap(on){wrapMode=!!on;if(!wrapMode){wrapOff();caption();return;}if(cur!==0&&!flipping){turnTo(0);return;}syncWrap();caption();}
  function syncWrap(){const sp=isOpen&&!flipping&&cur===0&&wrapMode?BK()?.spread(0):null;if(!isCover(sp)||!geo){wrapOff();return;}
    const back=backHtml();if(!back){wrapOff();return;}
    const pages=BK()?.pages?.()||0,mm=Math.max(6,Math.round((pages*.065+2)*10)/10),fmm=(String(BK()?.formats?.().find(f=>f.key===BK()?.format?.())?.dims||'').match(/\d+/)||[280])[0];
    const sw=Math.max(8,Math.round(geo.w*mm/fmm));spineMm=mm;
    const key=back.length+'|'+mm+'|'+geo.w+'|'+(sp.right||'').length;
    if(key!==wrapKey){wrapKey=key;const bin=wrapEl.querySelector('.bk-wb .bk-in');bin.innerHTML=`<div class="bk-host">${back}</div>`;
      const pc=bin.querySelector('.bk-host')?.firstElementChild;wrapEl.querySelector('.bk-wb').style.backgroundColor=pc?paperOf(pc)||'':'';
      paintSpine();bin.querySelectorAll('img').forEach(i=>{if(!i.complete)i.addEventListener('load',paintSpine,{once:true});});}
    Object.assign(wrapEl.style,{left:(-sw)+'px',width:(geo.w+sw)+'px'});wrapEl.style.setProperty('--sw',sw+'px');
    wrapEl.querySelector('.bk-wb .bk-lt').style.backgroundPosition=`${2-(geo.left-sw)}px ${2-geo.top}px`;
    BK()?.scale?.();requestAnimationFrame(()=>{if(cur===0&&isOpen&&!flipping&&wrapMode){wrapEl.classList.add('on');wrapKeyEl()?.classList.add('on');}});}
  // the spine's colour: the back cover's at its right edge; while the back's photo is still loading the spine waits in a quiet dark
  function paintSpine(){const wb=wrapEl.querySelector('.bk-wb'),img=wb.querySelector('article img');let col='';
    if(img&&img.complete&&img.naturalWidth){try{const c=document.createElement('canvas');c.width=8;c.height=16;const x=c.getContext('2d');x.drawImage(img,0,0,8,16);const d=x.getImageData(7,0,1,16).data;let r=0,g=0,bl=0;for(let k=0;k<d.length;k+=4){r+=d[k];g+=d[k+1];bl+=d[k+2];}
      col=`rgb(${Math.round(r/16*.8)},${Math.round(g/16*.8)},${Math.round(bl/16*.8)})`;}catch(_){col='';}}
    else if(!img){const tn=wb.querySelector('.dpk-back-tone'),pc=wb.querySelector('.bk-host')?.firstElementChild;/* v288: the back's tone from the front photo's edge, once it is read */const ar=wb.querySelector('.bk-host article.dpk-back-cover');col=tn?(tn.style.backgroundColor||''):ar?getComputedStyle(ar).backgroundColor:(pc?paperOf(pc):'');}/* (the page's white wrapper was read for the back's dark: a white spine) */
    if(!col||/rgba?\(0, 0, 0, 0\)/.test(col))col='#1d1a17';
    const m=String(col).match(/\d+(\.\d+)?/g)||[29,26,23],lum=(.2126*m[0]+.7152*m[1]+.0722*m[2])/255,ink=lum>.55?'#2e1d0e':'#f1e2c6';
    const M=window.OCHERKI_BOOK_META||{},tx=q=>String(R.querySelector(q)?.textContent||'').replace(/\s+/g,' ').trim(),a=tx('article .dpk-cover-by')||String(M.author||'').trim(),t=(tx('article h1').replace(a,'').trim())||String(M.title||'').trim();
    const ws=wrapEl.querySelector('.bk-ws');ws.style.backgroundColor=col;ws.style.color=ink;try{const M2=window.OCHERKI_BOOK_META=window.OCHERKI_BOOK_META||{};M2.spineColor=col;M2.spineInk=ink;}catch(_){}ws.querySelector('span').innerHTML=(a?esc(a)+' · ':'')+'<b>'+esc(t)+'</b>';}
  addEventListener('dpk-tone',()=>{if(wrapEl.querySelector('.dpk-back-tone'))paintSpine();});
  addEventListener('click',e=>{if(!isOpen)return;const b=e.target.closest?.('.wc [data-c="wrap"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;setWrap(!(wrapMode&&cur===0));},true);
  const notes=document.createElement('div');notes.className='bk-notes';notes.hidden=true;board.appendChild(notes);
  // v286: the plates come out from under the book once it lies (the compositions to the left, the rest to the right), one after
  // another; on the way out they go back under it first, then the book goes (they came and went with the board, at once)
  const slideDx=side=>geo?side*-(geo.col+geo.air+36):0;
  // v357: in the workshop the menu of compositions comes out from under the book — from its right edge, slowly
  function varsIn(){if(!document.documentElement.classList.contains('vt'))return slideIn(vars,-1,0);if(vars.hidden)return;
    try{vars.animate([{transform:'translateX(100%)',clipPath:'inset(-40px -40px -40px 100% round 18px)',opacity:0},{opacity:1,offset:.08},{transform:'translateX(0)',clipPath:'inset(-40px -40px -40px 0 round 18px)',opacity:1}],{duration:800,easing:'cubic-bezier(.4,0,.2,1)'});}catch(_){}vlight(380);}
  function slideIn(el,side,delay){if(!geo||el.hidden)return;try{el.animate([{translate:`${slideDx(side)}px 0px`,opacity:0},{opacity:0,offset:.12},{opacity:1,offset:.6},{translate:'0px 0px',opacity:1}],
    {duration:640,delay:delay||0,easing:'cubic-bezier(.22,.7,.25,1)',fill:'backwards'});}catch(_){}}
  let tucks=[];
  function tuck(){tucks.forEach(a=>{try{a.cancel();}catch(_){}});tucks=[];[[vars,-1],[kl,1],[kr,1],[notes,1]].forEach(([el,side],k)=>{if(el.hidden)return;
    try{tucks.push(el.animate([{translate:'0px 0px',opacity:1},{opacity:1,offset:.35},{translate:`${slideDx(side)}px 0px`,opacity:0}],{duration:360,delay:(3-k)*25,easing:'cubic-bezier(.45,.05,.55,.95)',fill:'forwards'}));}catch(_){}});}
  const untuck=()=>{tucks.forEach(a=>{try{a.cancel();}catch(_){}});tucks=[];};
  addEventListener('click',()=>{if(notes.classList.contains('unfold')){notes.classList.remove('unfold');try{syncNotes();}catch(_){}}});

  const okKey='ocherki_report_ok';const okSet=()=>{try{return new Set(JSON.parse(localStorage.getItem(okKey)||'[]'));}catch(_){return new Set();}};
  const chapterName=t=>String(t||'').replace(/^Глава\s+\d+[.:]?\s*/i,'');
  // v289: where a photograph named in a note lies in the author's sheets (the contents' photo is the cover's: its note led to the
  // book's opening instead)
  function photoHome(id){/* v315: the editor's own sheets first (the book may not have been laid out yet: «заменить» went nowhere) */let st=null;try{st=window.OCHERKI_MANUSCRIPT?.structure?.()||null;}catch(_){}st=st||window.__ocherkiLastStructure;if(!id||!st)return null;for(const sec of st.sections||[])for(const pg of sec.pages||[])if((pg.photos||[]).some(ph=>String(ph?.id||'')===String(id)))return {sectionId:sec.id,pageUid:pg.uid||pg.id};
    if(String(id)==='cover'){const sec=(st.sections||[]).find(x=>x.id==='cover'),pg=sec?.pages?.[0];if(pg)return {sectionId:'cover',pageUid:pg.uid||pg.id};}return null;}
  let noteGo=null,notesPg=0;
  /* v401: a note's way to the editor goes as the keys go — the curtains close and open on «Пишу» (it closed the book straight, the old way) */
  /* v414: «Пишу» is gone in the room — the words are written in the draft, opened on the spread */const toWrite=()=>{if(window.OC_DOCK&&document.documentElement.classList.contains('vt')){window.OC_DOCK.toDraft();return;}const f=window.OCHERKI_SET_MODE;if(f&&document.documentElement.classList.contains('vt'))f('write');else close('write');};
  // v291: one name for each note, shared with the bell (it rings for a new one and lights it here)
  const noteId=r=>String(r.code||'')+':'+String(r.photoId||r.word||r.title||r.sectionId||'');
  function noteLit(id){if(!id||notes.hidden)return false;const n=[...notes.querySelectorAll('.bkn')].find(x=>x.dataset.id===id);if(!n)return false;
    {const k=[...notes.querySelectorAll('.bkn')].indexOf(n),p=(notes._pages||[]).findIndex(g=>g.includes(k));if(p>=0&&p!==notesPg){notesPg=p;syncNotes();}}
    notes.querySelectorAll('.bkn').forEach(x=>x.classList.toggle('open',x===n));n.classList.remove('lit');void n.offsetWidth;n.classList.add('lit');setTimeout(()=>n.classList.remove('lit'),2600);return true;}
  // what the bell's own plate asks of a note while the book is closed or open: the same as the book's plate does
  function noteDo(a,d){d=d||{};
    if(a==='keep'){const set=okSet();set.add(String(d.p||''));try{localStorage.setItem(okKey,JSON.stringify([...set]));}catch(_){}if(isOpen)syncNotes();return;}
    const goSheet=g=>{if(!g)return;if(isOpen){noteGo=g;toWrite();}else{send({action:'select',sectionId:g.sectionId,pageUid:g.pageUid});window.OCHERKI_MANUSCRIPT?.preset?.(g.pageUid);/* v318: from «Рукопись» the way goes to the editor first (it stayed open over the photo) */if(window.OCHERKI_MANUSCRIPT?.isOpen?.())window.OCHERKI_SET_MODE?.('write');}};
    if(a==='text'&&d.ph){const home=photoHome(d.ph);if(home){window.__ocPileWant=d.ph;window.__ocPileRep=true;setTimeout(()=>{if(window.__ocPileWant===d.ph)window.__ocPileWant=null;},9000);goSheet(home);return;}}
    if((a==='go'||a==='text')&&d.sec){const sec=(window.__ocherkiLastStructure?.sections||[]).find(x=>x.id===d.sec),pg=sec?.pages?.[0];if(pg){goSheet({sectionId:sec.id,pageUid:pg.uid||pg.id});return;}}
    const s=+d.s;if(!(s>=0))return;
    if(isOpen){if(s!==cur)turnTo(s);if(a==='text')setTimeout(toWrite,s!==cur?900:0);return;}
    if(a==='see'){open();const t0=performance.now();const w=()=>{if(isOpen&&!busy){if(s!==cur)turnTo(s);return;}if(performance.now()-t0<20000)setTimeout(w,250);};setTimeout(w,400);}}
  function syncNotes(){const list=(BK()?.report?.()||[]).filter(r=>!(/^PHOTO_(TOO_SMALL|COULD_BE_BETTER)$/.test(r.code)&&okSet().has(String(r.photoId||''))));const tipsN=(window.__ocherkiBookTips||[]).filter(t=>!okSet().has('tip:'+t.text)).length;
    if(!isOpen||busy||!(list.length||tipsN)||!geo){notes.hidden=true;notes.dataset.h='';return;}
    const small=list.filter(r=>r.code==='PHOTO_TOO_SMALL'),fair=list.filter(r=>r.code==='PHOTO_COULD_BE_BETTER'),album=list.filter(r=>r.code==='PHOTOS_TO_ALBUM');
    const item=(r,k,text,acts,quiet)=>`<div class="bkn${quiet?' bkn-q':''}" data-k="${k}" data-id="${esc(noteId(r))}" data-s="${r.spread}" data-ph="${esc(r.photoId||'')}"><p>${text}</p><div class="bkn-a"><span>${acts}</span></div></div>`;
    let h='<div class="bkn-h">заметки к книге</div>';
    album.forEach((r,k)=>{h+=item(r,'a'+k,`${r.count} ${plural(r.count,'фото не вошло','фото не вошли','фото не вошли')} в главу «${esc(chapterName(r.title))}» — они в «Фотоальбоме»`,'<button data-a="text">дописать главу</button><button data-a="see">открыть главу</button>');});
    small.forEach((r,k)=>{h+=item(r,'s'+k,`${r.photoId==='cover'&&!r.sectionId?'Фото обложки (оно и в оглавлении)':r.caption?`Фото «${esc(r.caption)}»`:'Фото'} маловато для ${r.wide?'разворота':'целой страницы'}${r.pageNo?` (с. ${r.pageNo})`:''}${r.px?`: ${r.px} пикс. — лучше заменить`:''}`,`<button data-a="see">посмотреть</button><button data-a="keep" data-p="${esc(r.photoId||'')}">оставить так</button><button data-a="text">заменить</button>`);});
    // v289: 900–1400 px (1700–2600 over a spread): it will do — said quietly, as a choice, not as a fault
    fair.forEach((r,k)=>{h+=item(r,'q'+k,`${r.photoId==='cover'&&!r.sectionId?'Фото обложки (оно и в оглавлении)':r.caption?`Фото «${esc(r.caption)}»`:'Фото'}${r.pageNo?` на с. ${r.pageNo}`:''} подойдёт; при желании его можно заменить на более крупное`,`<button data-a="see">посмотреть</button><button data-a="keep" data-p="${esc(r.photoId||'')}">хорошо</button><button data-a="text">заменить</button>`,true);});
    // v289: the bulb's advice (it is gone from the bar) is told here, with the way to the place it is about
    const tips=(window.__ocherkiBookTips||[]).filter(t=>!okSet().has('tip:'+t.text));tips.forEach((t,k)=>{h+=`<div class="bkn bkn-q" data-k="t${k}" data-id="${esc('tip:'+t.text)}" data-s="-1" data-sec="${esc(t.sectionId||'')}"><p>${t.text}</p><div class="bkn-a"><span>${t.sectionId?'<button data-a="go">открыть</button>':''}<button data-a="keep" data-p="${esc('tip:'+String(t.text))}">понятно</button></span></div></div>`;});
    // v289: an explanation whose word the book could not find in the text is named here (it left the book without a word)
    const lost=list.filter(r=>r.code==='FOOTNOTE_LOST');lost.forEach((r,k)=>{h+=item(r,'f'+k,`Пояснение к слову «${esc(r.word)}» в главе «${esc(chapterName(r.title))}» не нашло этого слова в тексте — в книгу оно не вошло`,'<button data-a="text">открыть главу</button>');});
    // v292: no note is hidden behind «и ещё…» or folded into one line: the plate shows as many as fit under the keys, and turns its
    // pages with ‹ › (it came folded, opened at once, half a column aside, and «и ещё 1» could not be reached)
    h+='<div class="bkn-pg"><button type="button" data-pg="-1" aria-label="Предыдущие заметки">‹</button><span></span><button type="button" data-pg="1" aria-label="Следующие заметки">›</button></div>';
    if(notes.dataset.h!==h){notes.dataset.h=h;notes.innerHTML=h;}
    const x=geo.left+2*geo.w+geo.air,y=(parseFloat(kr.style.top)||geo.top+kl.offsetHeight+14)+kr.offsetHeight+14,was=notes.hidden;
    notes.style.setProperty('--colw',geo.col+'px');Object.assign(notes.style,{left:x+'px',width:geo.col+'px',top:y+'px'});notes.hidden=false;notes.classList.remove('tight','tiny','unfold');
    const items=[...notes.querySelectorAll('.bkn')];items.forEach(e=>e.classList.remove('off'));
    const head=notes.querySelector('.bkn-h')?.offsetHeight||0,avail=Math.max(90,innerHeight-18-y-head-24-34),pages=[];let pg=[],used=0;
    items.forEach((e,k)=>{const hh=e.offsetHeight+8;if(pg.length&&used+hh>avail){pages.push(pg);pg=[];used=0;}pg.push(k);used+=hh;});if(pg.length)pages.push(pg);
    notesPg=Math.max(0,Math.min(pages.length-1,notesPg));const on=new Set(pages[notesPg]||[]);items.forEach((e,k)=>e.classList.toggle('off',!on.has(k)));notes._pages=pages;
    notes.classList.toggle('one',pages.length<2);const sp=notes.querySelector('.bkn-pg span');if(sp&&pages.length){const a0=pages[notesPg][0]+1,a1=pages[notesPg][pages[notesPg].length-1]+1;sp.textContent=(a0===a1?a0:a0+'–'+a1)+' из '+items.length;}
    notes.querySelector('[data-pg="-1"]')?.toggleAttribute('disabled',notesPg<=0);notes.querySelector('[data-pg="1"]')?.toggleAttribute('disabled',notesPg>=pages.length-1);
    if(was)slideIn(notes,1,0);}
  notes.addEventListener('click',e=>{e.stopPropagation();const pgb=e.target.closest('[data-pg]');if(pgb){notesPg+=+pgb.dataset.pg;syncNotes();notes.querySelectorAll('.bkn:not(.off)').forEach((x,k)=>{try{x.animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:320,delay:k*50,easing:'ease-out',fill:'backwards'});}catch(_){}});return;}if(e.target.closest('.bkn-sum')||(notes.classList.contains('unfold')&&e.target.closest('.bkn-h'))){notes.classList.toggle('unfold');syncNotes();return;}const n=e.target.closest('.bkn');if(!n)return;const s=+n.dataset.s,b=e.target.closest('button');
    if(!b){notes.querySelectorAll('.bkn').forEach(x=>x.classList.toggle('open',x===n&&!x.classList.contains('open')));return;}
    if(b.dataset.a==='keep'){const set=okSet();set.add(b.dataset.p);try{localStorage.setItem(okKey,JSON.stringify([...set]));}catch(_){}syncNotes();return;}
    // v289: «заменить» opens the very sheet that holds the photograph, its stack turned to it and lit (not the spread's own sheet)
    if(b.dataset.a==='go'&&n.dataset.sec){const sec=(window.__ocherkiLastStructure?.sections||[]).find(x=>x.id===n.dataset.sec),pg=sec?.pages?.[0];if(pg)noteGo={sectionId:sec.id,pageUid:pg.uid||pg.id};toWrite();return;}
    if(b.dataset.a==='text'&&n.dataset.ph){const home=photoHome(n.dataset.ph);if(home){noteGo=home;window.__ocPileWant=n.dataset.ph;window.__ocPileRep=true;setTimeout(()=>{if(window.__ocPileWant===n.dataset.ph)window.__ocPileWant=null;},9000);toWrite();return;}}
    if(s>=0&&s!==cur)turnTo(s);if(b.dataset.a==='text')setTimeout(()=>close('write'),s>=0&&s!==cur?900:0);});
  setInterval(()=>{if(isOpen&&!busy&&!flipping)syncNotes();},1500);
  addEventListener('click',e=>{if(!isOpen)return;const b=e.target.closest?.('.wc .bkc');if(!b){if(!cmenu.hidden&&!cmenu.contains(e.target))cmenu.hidden=true;return;}
    e.preventDefault();e.stopImmediatePropagation();const k=b.dataset.c;
    if(k==='cprev')step(-1);else if(k==='cnext')step(1);
    else{if(!vars.hidden)vclose(true);else vopen();}},true);
  cmenu.addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;cmenu.hidden=true;compose(b.dataset.id);});

  // «Книга» on the bar's keys opens the book on the desk (before the old ways under it hear the press)
  addEventListener('click',e=>{const k=e.target.closest?.('.oct .k[data-k="book"]');/* v409: on «Мои книги» the shelf takes the press itself (it leaves through the curtains back to this book) */if(!k||window.OcherkiBookcase?.isOpen?.())return;e.preventDefault();e.stopImmediatePropagation();
    // from the archive: the archive goes first, then the book comes
    if(window.OCHERKI_ARCHIVE_DESK?.isOpen?.()){fromAr=true;window.OCHERKI_ARCHIVE_DESK.close(()=>{if(!isOpen)open();fromAr=false;},true);return;}/* v341: in the vitrine the camera carries us up to the book */if(!isOpen||window.OC_CAM?.flying?.()){/* v342: pressed again while the camera flies elsewhere — the book is where it ends */if(window.OC_CAM&&H.classList.contains('vt'))window.OC_CAM.go('book',t=>t==='book'?(isOpen||open()):window.OC_CAM.raw(t));else open();}},true);
  let fromAr=false;
  setInterval(()=>{if(isOpen&&!busy)setTitle();},800);
  // a photograph framed anew by the hand: its little spread in the strip is drawn again
  addEventListener('ocherki-photo-framed',()=>{if(!isOpen)return;pre.list[cur]=null;filled.delete(cur);fillSome();});
  window.OCHERKI_DESKBOOK={open,close,jump,isOpen:()=>isOpen,turn,turnTo,cur:()=>cur,state:()=>({busy,flipping,n,wrapMode}),noteId,noteLit,noteDo,noteOpen:()=>{if(notes.hidden)return false;try{notes.animate([{filter:'brightness(1.06)'},{filter:'none'}],{duration:900});}catch(_){}return true;},noteOk:()=>okSet()};
  /* v340: the book's chapters for «главы ▾» at the medallion — the first spread of each chapter, by its running title */
  {let memo=null;window.OCHERKI_DESKBOOK.chapters=()=>{const B=BK();if(!B||!n)return [];const sig=n+'|'+(B.sig?.()||'');if(memo&&memo.sig===sig)return memo.list;const list=[];let was='';
    for(let i=0;i<n;i++){let t='';try{t=String((B.spreadLite||B.spread).call(B,i)?.title||'');}catch(_){}const m=t.match(/^(Глава\s*\d+)\.?\s*(.*)$/i);const k=m?m[1].replace(/\s+/g,' '):'';if(k&&k!==was&&!list.some(x=>x.key===k))list.push({i,key:k,word:m[1],name:m[2]||''});was=k;}
    memo={sig,list};return list;};}
})();

// v306 — a quote the book picked can be changed in the book itself, like a note in the margin: a pale pencil over it (never printed),
// a press opens a small card — other lines of the same chapter to choose from, one's own words, «убрать цитату», «как было»
(()=>{const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const key=v=>String(v||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().slice(0,90);
  const F=()=>document.getElementById('v35SheetFrame')?.contentWindow;
  let box=null;const close=()=>{box?.remove();box=null;};
  const lines=(text,skip)=>{const out=[],seen=new Set([key(skip)]);
    for(const raw of String(text||'').split(/\n+/)){const t=raw.trim();if(!t||(t.length<=70&&!/[.!?…»"”]$/u.test(t)))continue;
      for(const m of t.match(/[^.!?…]+[.!?…]+/gu)||[]){const s=m.trim().replace(/^[–—-]\s*/u,'');if(s.length<30||s.length>150||!/^[\p{Lu}«"]/u.test(s))continue;const k=key(s);if(seen.has(k))continue;seen.add(k);out.push(s);if(out.length>=6)return out;}}
    return out;};
  document.addEventListener('click',e=>{const q=e.target.closest?.('[data-oc-quote]');if(!q||!q.closest('.bk-board,.bk-spread,.book-preview,.desk-book,.rk-hy .hy-sp'))return;/* v309: a thumbnail only turns the book — the quote opens from the page itself */if(q.closest('.bk-strip,.bk-stripv'))return;
    const sec=q.dataset.ocSec,orig=q.dataset.ocQuote;if(!sec||!orig||!F()?.__ocQuoteChoice)return;e.preventDefault();e.stopPropagation();close();
    const alt=lines(F().__ocSectionText?.(sec),orig);
    box=document.createElement('div');box.className='oc-qedit';box.setAttribute('role','dialog');box.setAttribute('aria-label','Цитата');
    box.innerHTML=`<button type="button" class="x" aria-label="Закрыть">×</button><b>Цитата на этой странице</b>
      ${alt.length?`<div class="qe-h">Другие слова из этой главы:</div><div class="qe-l">${alt.map(s=>`<button type="button" class="qe-o" data-t="${esc(s)}">«${esc(s.replace(/[.…]+$/u,''))}»</button>`).join('')}</div>`:''}
      <div class="qe-h">Или свои слова:</div><textarea rows="3" maxlength="200" placeholder="Напишите цитату"></textarea>
      <div class="qe-b"><button type="button" class="qe-go">поставить</button><button type="button" class="qe-del">убрать цитату</button><button type="button" class="qe-back">как было</button></div>`;
    document.body.append(box);const r=q.getBoundingClientRect(),w=Math.min(380,innerWidth-32);box.style.width=w+'px';
    box.style.left=Math.max(16,Math.min(innerWidth-w-16,r.left+r.width/2-w/2))+'px';box.style.top=Math.max(16,Math.min(innerHeight-box.offsetHeight-16,r.bottom+10))+'px';
    const set=t=>{F()?.__ocQuoteChoice?.(sec,key(orig),t);close();
      /* v307: the book shows the new words at once (they were kept but the book was not laid out again) */
      try{const s2=(window.__ocherkiLastStructure?.sections||[]).find(x=>x.id===sec);if(s2){const m=s2.quoteChoices&&typeof s2.quoteChoices==='object'?s2.quoteChoices:(s2.quoteChoices={});const k=key(orig);if(t===null)delete m[k];else m[k]=String(t||'');}
        if(window.__ocRkRefresh?.()){}else if(!window.__ocDeskRelayout?.())window.__ocherkiRebuildComposition?.('Ставлю цитату…');}catch(_){}};
    box.addEventListener('click',ev=>{ev.stopPropagation();const t=ev.target;if(t.closest('.x'))return close();
      const o=t.closest('.qe-o');if(o)return set(o.dataset.t);
      if(t.closest('.qe-go')){const v=box.querySelector('textarea').value.trim();if(v)set(v);return;}
      if(t.closest('.qe-del'))return set('');if(t.closest('.qe-back'))return set(null);});},true);
  addEventListener('pointerdown',e=>{if(box&&!box.contains(e.target))close();});addEventListener('keydown',e=>{if(e.key==='Escape')close();});})();
