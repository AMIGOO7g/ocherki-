/* v293 — the balloon (it took the place of the bell and its strip): when the book gets a note, a small beige balloon rises from below
   the right edge of the screen, touches the top with its crown and stays there, swaying; a tag with the number of new notes hangs on
   its string. Another note: another balloon comes to the same place, and the number grows. A press: it pops (rags of its rubber fall),
   the tag grows and turns over — on its back the notes, as cards. The same in the editor, the manuscript and the book.
   The notes themselves are the book's (its report), the tips, and what was seen at once (a photograph too small, just put in). */
(function(){'use strict';/* v378: the balloon keeps the real frame clock — behind the curtains the page's clock is sped up and it shook */const requestAnimationFrame=window.requestAnimationFrame.bind(window);
  if(window.OCHERKI_BELL)return;
  const H=document.documentElement,D=()=>window.OCHERKI_DESKBOOK,BK=()=>window.__ocherkiBook;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chapterName=t=>String(t||'').replace(/^Глава\s+\d+[.:]?\s*/i,'');
  const okSet=()=>{try{return new Set(JSON.parse(localStorage.getItem('ocherki_report_ok')||'[]'));}catch(_){return new Set();}};
  const nid=r=>D()?.noteId?.(r)||(String(r.code||'')+':'+String(r.photoId||r.word||r.title||r.sectionId||''));

  const local=[];
  /* ---------- the notes, as the book's plate tells them ---------- */
  /* v350: the short episode and the short chapter are told from the sheets' words themselves (the same rule and words as the book's) —
     no laying-out needed, so they are always as the sheets are now */
  let stNow=null;const escT=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  function textTips(){const out=[];const chs=(stNow?.sections||[]).filter(s=>s&&s.type==='chapter'&&s.included!==false);if(!chs.length)return out;
    const textOf=s=>(s.pages||[]).map(p=>p.sample?'':String(p.text||'')).join('').trim().length;
    /* not about the one being written now: told once the author goes on to another episode or chapter (it rose after the first words) */
    const act=chs.find(s=>(s.pages||[]).some(p=>p.active)),actEp=String((act?.pages||[]).find(p=>p.active)?.episode||'');
    const ec=chs.find(s=>s!==act&&textOf(s)<3000);if(ec)out.push({text:`Глава «${escT(String(ec.title||'').replace(/^Глава\s+\d+[.:]?\s*/i,''))}» пока короткая — допишите хотя бы на один разворот.`,sectionId:ec.id});
    let hit=null;for(const s of chs){const by=new Map();(s.pages||[]).forEach(p=>{const k=String(p.episode||'');if(!k)return;by.set(k,(by.get(k)||0)+(p.sample?0:String(p.text||'').trim().length));});
      const base=String((s.pages||[])[0]?.episode||'');for(const [k,n] of by){if(k!==base&&n>0&&n<250&&!(s===act&&k===actEp)){hit={s,k};break;}}if(hit)break;}
    if(hit)out.push({text:`Эпизод «${escT(hit.k.replace(/^Эпизод\s*\d+\.?\s*/i,''))}» пока короткий — пара строк. Допишите его или оставьте как есть.`,sectionId:hit.s.id});
    return out;}
  function collect(){const ok=okSet(),out=[];let rep=[];try{rep=BK()?.report?.()||[];}catch(_){}
    const ph=r=>r.photoId==='cover'&&!r.sectionId?'Фото обложки':r.caption?'Фото «'+esc(r.caption)+'»':'Фото';
    rep.forEach(r=>{const d={s:r.spread,ph:r.photoId||'',sec:r.sectionId||'',p:r.photoId||''};
      if(r.code==='PHOTO_TOO_SMALL'&&!ok.has(String(r.photoId||'')))out.push({id:nid(r),act:1,d,text:ph(r)+' маловато для '+(r.wide?'разворота':'целой страницы')+(r.pageNo?' (с. '+r.pageNo+')':'')+(r.px?': '+r.px+' пикс.':''),acts:[['text','заменить'],['keep','оставить так'],['see','показать']]});
      else if(r.code==='FOOTNOTE_LOST')out.push({id:nid(r),act:1,d,text:'Пояснение к слову «'+esc(r.word)+'» не нашло этого слова в главе «'+esc(chapterName(r.title))+'»',acts:[['text','открыть главу'],['see','показать']]});
      else if(r.code==='PHOTO_COULD_BE_BETTER'&&!ok.has(String(r.photoId||'')))out.push({id:nid(r),act:0,d,text:ph(r)+(r.pageNo?' на с. '+r.pageNo:'')+' подойдёт; его можно заменить на более крупное',acts:[['text','заменить'],['keep','оставить так'],['see','показать']]});
      else if(r.code==='PHOTOS_TO_ALBUM')out.push({id:nid(r),act:0,d,text:r.count+' фото не вошли в главу «'+esc(chapterName(r.title))+'» — они в «Фотоальбоме»',acts:[['text','дописать главу'],['see','показать']]});});
    // v292: what the bell said itself (a photograph just put on a sheet), until the book's own note comes or it is answered
    {const now=Date.now();for(let i=local.length-1;i>=0;i--)if(now-local[i].t>6e5)local.splice(i,1);local.forEach(x=>out.push(x));}
    [...(window.__ocherkiBookTips||[]).filter(t=>!/пока коротк/.test(t.text)),...textTips()].forEach(t=>{const p='tip:'+t.text;if(ok.has(p))return;out.push({id:p,act:0,short:/пока коротк|длинная — в книге/.test(t.text),d:{sec:t.sectionId||'',p,s:-1},text:t.text,acts:[...(t.sectionId?[['go','открыть']]:[]),['keep','понятно']]});});
    // the ones that ask first, then the chapters and the advice; «можно заменить» — two, the rest counted
    const rank=x=>x.act?0:/^PHOTOS_TO_ALBUM/.test(x.id)?1:/^tip:/.test(x.id)?2:3;out.sort((a,b)=>rank(a)-rank(b));
    const fair=out.filter(x=>/^PHOTO_COULD_BE_BETTER/.test(x.id));fair.slice(2).forEach(x=>{x.extra=1;});return out;}

  /* ---------- sound: the pop (a short crack of noise and a soft low thump), the rubber's small squeak as it touches the top ---------- */
  let ac=null,muted=false;
  addEventListener('message',e=>{const d=e.data||{};if(d.type==='OCHERKI_AUDIO_STATE')muted=!!d.muted;});
  const A=()=>{if(muted)return null;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();}catch(_){ac=null;}return ac;};
  addEventListener('pointerdown',()=>{try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();}catch(_){}},{once:true,capture:true});
  function sPop(){const c=A();if(!c)return;try{const t=c.currentTime,n=c.sampleRate*.12|0,bf=c.createBuffer(1,n,c.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,6);
    const s=c.createBufferSource();s.buffer=bf;const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=900;const v=c.createGain();v.gain.value=.4;s.connect(hp).connect(v).connect(c.destination);s.start(t);
    const o=c.createOscillator(),ov=c.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(50,t+.09);ov.gain.setValueAtTime(.25,t);ov.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(ov).connect(c.destination);o.start(t);o.stop(t+.12);}catch(_){}}
  function sTouch(){const c=A();if(!c)return;try{const t=c.currentTime,o=c.createOscillator(),v=c.createGain();o.type='sine';o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(300,t+.12);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.02,t+.02);v.gain.exponentialRampToValueAtTime(.0005,t+.18);o.connect(v).connect(c.destination);o.start(t);o.stop(t+.2);}catch(_){}}

  /* ---------- the balloon: rises from below the right edge as a real one does (buoyancy, the air's drag, a little wander), touches
     the top with its crown and stays there, swaying; its string is a chain of short links that trail and hang; the tag with the number
     hangs at its end. A strip of canvas at the right edge only, drawn only while a balloon or its rags are there ---------- */
  const SW=320,cv=document.createElement('canvas');cv.className='oc-ball-cv';cv.setAttribute('aria-hidden','true');
  const hit=document.createElement('button');hit.type='button';hit.className='oc-ball-hit';hit.setAttribute('aria-label','Заметки к книге');
  const putB=()=>{if(!document.body)return setTimeout(putB,50);document.body.append(cv,hit);};putB();
  const g=cv.getContext('2d');let dpr=1,VW=0,VH=0;
  const fit=()=>{dpr=Math.min(2,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;cv.width=SW*dpr;cv.height=VH*dpr;};fit();addEventListener('resize',fit);
  const mode=()=>H.classList.contains('sh-is-night')?2:H.classList.contains('sh-is-evening')?1:0;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const V='?v=20261218-v333';
  // v297: three kinds side by side — the notes (beige, a numbered tag), letters (grey-blue, an envelope, its number in ink on its corner),
  // edits from the family (sage, a quill and a small round tag). The letters and the edits come by OCHERKI_BELL.send(kind,items)
  /* «Витрина»: the user's green balloon, a dark string, a white tag with a green edge, inside the frame */const VT=document.documentElement.classList.contains('vt');
  const KIND={note:{src:'assets/common/balloon.png',ratio:362/280,knot:.994,title:'заметки к книге'},
    letter:{src:'assets/common/balloon-letter.png',ratio:405/280,knot:.985,att:'assets/common/envelope.png',ar:136/140,ax:.292,cx:.497,cy:.534,title:'письма'},
    pen:{src:'assets/common/balloon-pen.png',ratio:409/280,knot:.985,att:'assets/common/feather.png',ar:151/140,ax:.12,cx:.474,cy:.58,title:'правки от близких'}};
  if(VT)Object.assign(KIND.note,{src:'assets/vitrine/balloon.webp',ratio:239/180,knot:.997});
  const loadK=k=>{const K=KIND[k];if(K.img)return;K.img=new Image();K.img.decoding='async';K.img.src=K.src+V;if(K.att){K.aimg=new Image();K.aimg.decoding='async';K.aimg.src=K.att+V;}};loadK('note');
  const img=KIND.note.img,RATIO=KIND.note.ratio;
  const size=()=>Math.round(Math.max(40,Math.min(66,innerWidth*.041)));
  // the balloon as drawn in each light, and its shadow: the balloon's own shape, dark and soft, cast on the wall behind it
  const SK={};
  function skin(bw,m,kind){kind=kind||'note';const K=KIND[kind],img=K.img,k=kind+bw+':'+m;if(SK[k])return SK[k];if(!img||!img.complete||!img.naturalWidth)return null;const bh=Math.round(bw*K.ratio),c=document.createElement('canvas');c.width=bw*2;c.height=bh*2;const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);
    if(m){x.globalCompositeOperation='source-atop';x.fillStyle=m===2?'rgba(28,14,4,.36)':'rgba(40,20,6,.12)';x.fillRect(0,0,c.width,c.height);if(m===2){x.fillStyle='rgba(255,150,70,.08)';x.fillRect(0,0,c.width,c.height);}}
    const sil=document.createElement('canvas');sil.width=c.width;sil.height=c.height;const sx=sil.getContext('2d');sx.drawImage(img,0,0,c.width,c.height);sx.globalCompositeOperation='source-in';sx.fillStyle=m===2?'#0c0602':'#3a2410';sx.fillRect(0,0,c.width,c.height);
    // soft without a blur filter (Safari has none on a canvas): the shape laid many times round a small circle
    const P=24,sh=document.createElement('canvas');sh.width=c.width+P*2;sh.height=c.height+P*2;const hx=sh.getContext('2d');const N=16,R=bw*.16;hx.globalAlpha=1/N*1.6;
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2,r=R*(i%2?.55:1);hx.drawImage(sil,P+Math.cos(a)*r,P+Math.sin(a)*r);}
    let px=null;try{px=x.getImageData(0,0,c.width,c.height);}catch(_){}
    // what hangs on the string (the envelope, the quill), lit the same way, with its own soft shadow
    let at=null;if(K.aimg&&K.aimg.complete&&K.aimg.naturalWidth){const aw=Math.round(bw*.72),ah=Math.round(aw*K.ar),ac2=document.createElement('canvas');ac2.width=aw*2;ac2.height=ah*2;const ax=ac2.getContext('2d');ax.drawImage(K.aimg,0,0,ac2.width,ac2.height);
      if(m){ax.globalCompositeOperation='source-atop';ax.fillStyle=m===2?'rgba(28,14,4,.36)':'rgba(40,20,6,.12)';ax.fillRect(0,0,ac2.width,ac2.height);}
      const as=document.createElement('canvas');as.width=ac2.width;as.height=ac2.height;const sx2=as.getContext('2d');sx2.drawImage(K.aimg,0,0,as.width,as.height);sx2.globalCompositeOperation='source-in';sx2.fillStyle=m===2?'#0c0602':'#3a2410';sx2.fillRect(0,0,as.width,as.height);
      const P2=16,ash=document.createElement('canvas');ash.width=as.width+P2*2;ash.height=as.height+P2*2;const hx2=ash.getContext('2d');hx2.globalAlpha=1/16*1.6;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=aw*.12*(i%2?.55:1);hx2.drawImage(as,P2+Math.cos(a)*r,P2+Math.sin(a)*r);}
      at={c:ac2,sh:ash,P:P2,aw,ah};}
    return SK[k]={c,sh,P,px,bw,bh,at};}
  const balls=[],shreds=[];let card=null,raf=0,last=0,acc=0;const FX=1/120;
  let order=[];const alive=o=>!o.fading&&o.state!=='pop';
  const slotOf=b=>{const ks=order.filter(k=>balls.some(o=>o.kind===k&&alive(o)));const i=ks.indexOf(b.kind);return i<0?0:i;};
  const restX=b=>VW-b.bw/2-(VT?70:38)-slotOf(b)*b.bw*.82;/* v301: a clear margin from the screen edge (its right side went under the edge) */const restTop=b=>VT?60:4;/* v346: in the vitrine it rises till it touches the mat's lower edge above (it hung half way up the mat) *//* v299: all touch the top (each next stood 7 px lower: they seemed to drop back from it) */
  function launch(n,kind){kind=kind||'note';loadK(kind);if(!order.includes(kind))order.push(kind);const K=KIND[kind],bw=size(),bh=Math.round(bw*K.ratio),k=bw/66;cv.style.transformOrigin=(SW-bw/2-12)+'px 4px';
    const b={kind,ang:0,av:0,bw,bh,k,x:VW-bw/2-14-rnd(0,40)*k,/* v300: whole on the screen as it rises (it rose half past the right edge) */y:VH+bh*.6+rnd(0,30),vx:rnd(-20,10)*k,vy:-rnd(60,120),rot:0,sq:0,n,born:performance.now(),seed:rnd(0,9),state:'fly',touched:false,seg:9*k};
    b.rope=[];for(let i=0,N=kind==='note'?(VT?9:11):7;i<=N;i++){const p={x:b.x,y:b.y+bh/2+i*b.seg};p.px=p.x;p.py=p.y;b.rope.push(p);}
    if(still()){b.y=restTop(b)+bh/2;b.x=restX(b);b.vy=0;b.touched=true;b.state='rest';b.rope.forEach((p,i)=>{p.x=p.px=b.x;p.y=p.py=b.y+bh/2+i*b.seg;});balls.forEach(o=>{if(o.state!=='pop'&&o.kind===kind)o.fading=performance.now();});}
    balls.push(b);run();}
  function step(b,dt,now){if(b.state==='fly'||b.state==='rest'){const t=(now-b.born)/1000;
      let ax=(restX(b)-b.x)*1.1-b.vx*1.5+(b.touched?Math.sin(t*1.25+b.seed)*16:Math.sin(t*1.7+b.seed)*38)*b.k,ay=-520-b.vy*1.35;
      if(b.nod){const u=(now-b.nod)/1000;if(u<1.2)ay+=Math.sin(u*Math.PI*2.5)*900*(1-u/1.2);else b.nod=0;}
      b.vx+=ax*dt;b.vy+=ay*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
      const cy=restTop(b)+b.bh/2;if(b.y<cy){const imp=Math.min(1,Math.abs(b.vy)/420);b.y=cy;if(b.vy<0){if(!b.touched||imp>.08)b.sq=Math.max(b.sq,imp*.13);b.vy=-b.vy*.2;if(!b.touched){b.touched=true;arrived(b);}}}
      b.sq*=Math.exp(-dt*7);b.rot=b.vx*.0022/b.k+Math.sin(t*.9+b.seed)*.035;if(b.touched&&Math.abs(b.vy)<20)b.state='rest';}
    // the string: verlet links, the first held at the knot while there is a balloon; the tag at the end is heavier and the air
    // damps it (it jerked too much as the balloon touched the top)
    const R=b.rope,G=620,n=R.length;
    for(let i=b.state==='pop'?0:1;i<n;i++){const p=R[i],dm=i===n-1?.95:.975,vx=(p.x-p.px)*dm,vy=(p.y-p.py)*dm;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+G*dt*dt*(i===n-1?1.6:1);}
    if(b.state!=='pop'){const q=knot(b);R[0].x=R[0].px=q.x;R[0].y=R[0].py=q.y;}
    for(let it=0;it<7;it++)for(let i=0;i<n-1;i++){const a=R[i],c=R[i+1],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy)||1,df=(d-b.seg)/d;
      let fa=(i===0&&b.state!=='pop')?0:.5;if(i===n-2&&fa)fa=.72;const fc=1-fa;a.x+=dx*df*fa;a.y+=dy*df*fa;c.x-=dx*df*fc;c.y-=dy*df*fc;}
    // v297: what hangs at the end turns as a small weight does — after the string, with a lag, settling as the string settles (it
    // followed the last link's every tremble: needless little jerks after the balloon touched the top)
    {const e=R[n-1],p=R[n-2],tg=Math.atan2(-(e.x-p.x),e.y-p.y);b.av+=((tg-b.ang)*70-b.av*10)*dt;b.ang+=b.av*dt;}}
  function knot(b){const c=Math.cos(b.rot),s=Math.sin(b.rot),hy=b.bh*(KIND[b.kind].knot-.5)*(1-b.sq*.5);return {x:b.x-hy*s,y:b.y+hy*c};}
  // a new one at the top: the one that was there goes (the newest number stays)
  function arrived(b){sTouch();const now=performance.now();if(balls.some(o=>o!==b&&o.kind===b.kind&&o.touched&&o.state!=='pop'&&!o.fading&&o.n>b.n)){b.fading=now;return;}
    balls.forEach(o=>{if(o!==b&&o.kind===b.kind&&o.touched&&o.state!=='pop'&&!o.fading&&o.n<b.n)o.fading=now;});
    // the first balloon ever: it nods once and a quiet word beside it says what to do
    if(!hintDone()){setTimeout(()=>{if(b.state==='pop'||b.fading)return;b.nod=performance.now();showHint(b);},900);}}
  // v294: sh — the shadow of the string and the tag on the wall, as far down and right as the balloon's own
  let SH='';
  function drawRope(b,a,m,sh){const R=b.rope;g.save();if(sh){SH=m===2?'rgba(0,0,0,.34)':'rgba(48,28,10,.17)';g.translate(9*b.k,13*b.k);}g.globalAlpha=a;g.strokeStyle=sh?(m===2?'rgba(0,0,0,.16)':'rgba(48,28,10,.075)'):m===2?'rgba(238,214,178,.55)':VT?(document.documentElement.dataset.vt==='g'?'rgba(244,240,231,.7)':'rgba(30,30,26,.75)'):'rgba(92,64,36,.78)';g.lineWidth=sh?2.6:1.1;g.lineCap='round';/* the string's shadow as soft and as pale as the balloon's own (it was darker and sharper, as if apart) */if(sh){g.shadowColor=m===2?'rgba(0,0,0,.18)':'rgba(48,28,10,.08)';g.shadowBlur=3*b.k;}g.beginPath();g.moveTo(R[0].x,R[0].y);
    for(let i=1;i<R.length-1;i++){const mx=(R[i].x+R[i+1].x)/2,my=(R[i].y+R[i+1].y)/2;g.quadraticCurveTo(R[i].x,R[i].y,mx,my);}g.lineTo(R[R.length-1].x,R[R.length-1].y);g.stroke();g.shadowBlur=0;g.shadowColor='transparent';
    const e=R[R.length-1];g.translate(e.x,e.y);g.rotate(b.ang);if(b.kind==='note')drawTag(b.n,b.k,m);else drawAtt(b,m);g.restore();SH='';}
  function drawAtt(b,m){const S=skin(b.bw,m,b.kind);if(!S||!S.at)return;const T=S.at,K=KIND[b.kind],k=b.k,x0=-T.aw*K.ax,y0=-2*k;
    // v299: it hangs under its weight — turned so that its middle is straight below where the string holds it (it hung sideways)
    g.rotate(Math.atan2(T.aw*((K.cx||.5)-K.ax),T.ah*(K.cy||.5)+2*k));
    if(SH){g.globalAlpha*=m===2?.5:.38;g.drawImage(T.sh,x0-T.P/2,y0-T.P/2,T.aw+T.P,T.ah+T.P);return;}
    g.drawImage(T.c,x0,y0,T.aw,T.ah);const n=b.n>9?'9+':String(b.n);
    if(b.kind==='letter'){g.save();g.translate(x0+T.aw*.74,y0+T.ah*.66);g.rotate(-.18);g.fillStyle='#3b2412';g.font='italic 700 '+Math.round(15*k)+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,0,0);g.restore();}
    else{const r=9*k,cx=x0+T.aw*.62,cy=y0+T.ah*.78;g.beginPath();g.arc(cx,cy,r,0,7);g.fillStyle=m===2?'#5a4128':'#f3e4c6';g.fill();g.strokeStyle=m===2?'rgba(232,200,150,.35)':'rgba(150,105,55,.6)';g.lineWidth=1;g.stroke();
      g.fillStyle=m===2?'#f3d9ad':'#6a4319';g.font='600 '+Math.round(12*k)+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,cx,cy+.5*k);}}
  /* v304: the tag is drawn once into a picture of its own and laid each frame (drawing its words and shape every frame cost
     about 4 % of the page's time, all the while the balloon hung) */
  const tagCache=new Map();
  function drawTag(n,k,m){const key=n+'|'+k.toFixed(3)+'|'+m+'|'+SH;let c=tagCache.get(key);const TW=30*k,TH=38*k,pad=5*k,D=Math.max(1,Math.min(3,devicePixelRatio||1));
    if(!c){if(tagCache.size>24)tagCache.clear();c=document.createElement('canvas');c.width=Math.ceil((TW+2*pad)*D);c.height=Math.ceil((TH+2*pad)*D);const x=c.getContext('2d');x.scale(D,D);x.translate(pad+TW/2,pad+3*k);drawTagRaw(x,n,k,m,SH);tagCache.set(key,c);}
    g.drawImage(c,-TW/2-pad,-3*k-pad,TW+2*pad,TH+2*pad);}
  function drawTagRaw(g,n,k,m,SH){const TW=30*k,TH=38*k,r=5*k;g.save();g.translate(-TW/2,-3*k);g.beginPath();g.moveTo(r,0);g.lineTo(TW-r,0);g.quadraticCurveTo(TW,0,TW,r);g.lineTo(TW,TH-r);g.quadraticCurveTo(TW,TH,TW-r,TH);g.lineTo(r,TH);g.quadraticCurveTo(0,TH,0,TH-r);g.lineTo(0,r);g.quadraticCurveTo(0,0,r,0);g.closePath();
    // its shadow is soft like the balloon's: the shape laid a few times round about, faintly (no canvas filter in Safari)
    if(SH){const pth=new Path2D();pth.roundRect?pth.roundRect(0,0,TW,TH,r):pth.rect(0,0,TW,TH);g.globalAlpha*=.3;g.fillStyle=SH;for(let i=0;i<8;i++){const a=i/8*6.283,d=(i%2?1.6:3)*k;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.fill(pth);g.restore();}g.restore();return;}
    const gr=g.createLinearGradient(0,0,0,TH);if(VT){gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#ffffff');}else if(m===2){gr.addColorStop(0,'#5a4128');gr.addColorStop(1,'#46321f');}else{gr.addColorStop(0,'#f6e7c9');gr.addColorStop(1,'#e2c99a');}
    g.fillStyle=gr;g.fill();g.strokeStyle=VT?'#173A2B':m===2?'rgba(232,200,150,.3)':'rgba(150,105,55,.55)';g.lineWidth=VT?1.4:1;g.stroke();
    g.beginPath();g.arc(TW/2,5*k,2*k,0,7);g.fillStyle=VT?'#173A2B':m===2?'#2a1d12':'#7a5a36';g.fill();
    g.fillStyle=VT?'#173A2B':m===2?'#f3d9ad':'#6a4319';g.font='600 '+Math.round(17*k)+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n>9?'9+':String(n),TW/2,TH/2+4*k);g.restore();}
  function drawBall(b,a,m,sh){const S=skin(b.bw,m,b.kind);if(!S)return;g.save();g.globalAlpha=a;g.translate(b.x,b.y);g.rotate(b.rot);g.scale(1+b.sq*.6,1-b.sq);
    // the shadow on the wall: down and to the right of it, as the window's light falls (drawn first, under the string)
    if(sh){g.globalAlpha=a*(m===2?.42:.3);const P=S.P/2;g.drawImage(S.sh,-b.bw/2+9*b.k-P,-b.bh/2+13*b.k-P,b.bw+P*2,b.bh+P*2);}
    else g.drawImage(S.c,-b.bw/2,-b.bh/2,b.bw,b.bh);g.restore();}
  /* ---------- the pop: the rubber tears from where it was pressed, runs back from the tear in a few hundredths of a second and is
     left as rags of the balloon's own colour that curl and fall; the string drops with the tag, and the tag turns into the notes ---------- */
  function pop(b,cx,cy){hideHint();balls.forEach(o=>{if(o!==b&&o.kind===b.kind&&o.state!=='pop'&&!o.fading)o.fading=performance.now();});if(b.kind==='note')b.n=unseen||b.n;b.state='pop';b.popAt=performance.now();b.tear={x:cx-b.x,y:cy-b.y};sPop();
    const S=skin(b.bw,mode(),b.kind);
    if(S&&S.px&&!still())for(let k=0;k<24;k++){const u=Math.random()*Math.PI*2,rr=Math.sqrt(rnd(.15,1)),ex=Math.cos(u)*rr*b.bw*.47,ey=Math.sin(u)*rr*b.bh*.45-2;
      const ix=Math.max(0,Math.min(S.px.width-1,Math.round((ex+b.bw/2)*2))),iy=Math.max(0,Math.min(S.px.height-1,Math.round((ey+b.bh/2)*2))),o=(iy*S.px.width+ix)*4;if(S.px.data[o+3]<100)continue;
      const dx=ex-b.tear.x,dy=ey-b.tear.y,dd=Math.hypot(dx,dy)||1,sp=rnd(180,520)*b.k*(1-Math.min(.6,dd/b.bh*.4)),ox=ex/(b.bw*.5),oy=ey/(b.bh*.5);
      const pts=[],nv=Math.round(rnd(5,8)),rad=rnd(4,10)*b.k;for(let i=0;i<nv;i++){const a=i/nv*Math.PI*2+rnd(-.3,.3),r=rad*rnd(.45,1.15);pts.push([Math.cos(a)*r*rnd(1,1.8),Math.sin(a)*r*rnd(.5,1)]);}
      shreds.push({x:b.x+ex,y:b.y+ey,vx:dx/dd*sp+ox*rnd(40,140)*b.k,vy:dy/dd*sp+oy*rnd(40,140)*b.k-rnd(30,120)*b.k,r:rnd(0,6),vr:rnd(-14,14),cu:rnd(7,16),c:[S.px.data[o],S.px.data[o+1],S.px.data[o+2]],pts,t0:performance.now(),life:rnd(.9,1.4)});}
    run();setTimeout(()=>openCard(b),still()?0:260);}
  function drawTear(b,now,m){const t=(now-b.popAt)/70;if(t>=1||still())return;const S=skin(b.bw,m,b.kind);if(!S)return;
    const o=document.createElement('canvas');o.width=S.c.width;o.height=S.c.height;const x=o.getContext('2d');x.drawImage(S.c,0,0);x.globalCompositeOperation='destination-out';
    const R=Math.pow(t,.7)*b.bh*2.4,cx=(b.tear.x+b.bw/2)*2,cy=(b.tear.y+b.bh/2)*2;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();
    for(let k=0;k<7;k++){const a=k/7*6.283+b.seed;x.beginPath();x.arc(cx+Math.cos(a)*R,cy+Math.sin(a)*R,R*.35,0,7);x.fill();}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);g.scale(1+.05*t,1+.05*t);g.drawImage(o,-b.bw/2,-b.bh/2,b.bw,b.bh);g.restore();}
  function drawShreds(now,dt){for(let i=shreds.length-1;i>=0;i--){const s=shreds[i],t=(now-s.t0)/1000;if(t>s.life){shreds.splice(i,1);continue;}
      s.vy+=760*dt;s.vx*=Math.exp(-2.6*dt);s.vy*=Math.exp(-1.2*dt);s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=s.vr*dt;
      const a=t>s.life*.55?1-(t-s.life*.55)/(s.life*.45):1,curl=Math.cos(t*s.cu),sh=.75+.25*curl;
      g.save();g.globalAlpha=a;g.translate(s.x,s.y);g.rotate(s.r);g.scale(1,Math.max(.18,Math.abs(curl)));g.beginPath();s.pts.forEach((p,j)=>j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
      g.fillStyle=`rgb(${s.c[0]*sh|0},${s.c[1]*sh|0},${s.c[2]*sh|0})`;g.fill();g.strokeStyle='rgba(255,240,210,.35)';g.lineWidth=.8;g.stroke();g.restore();}}
  /* ---------- the loop: a fixed step of the simulation (the same speed whatever the frame rate); it stops when nothing is left ---------- */
  function run(){if(raf)return;last=performance.now();acc=0;raf=requestAnimationFrame(frame);}
  function frame(now){raf=0;const dt=Math.min(.1,(now-last)/1000);last=now;const OX=VW-SW,m=mode();
    acc+=dt;let k=0;while(acc>=FX&&k<14){balls.forEach(b=>step(b,FX,now));acc-=FX;k++;}if(k>=14)acc=0;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,SW,VH);g.translate(-OX,0);
    let top=null;
    for(let i=balls.length-1;i>=0;i--){const b=balls[i];let a=1;
      if(b.fading){a=1-(now-b.fading)/450;if(a<=0){balls.splice(i,1);continue;}}
      if(b.state==='pop'){const t=(now-b.popAt)/1000;if(b.gone){a=Math.max(0,1-t*3);if(a<=0){balls.splice(i,1);continue;}}drawRope(b,b.gone?a:1,m,1);drawRope(b,b.gone?a:1,m);drawTear(b,now,m);continue;}
      drawBall(b,a,m,1);drawRope(b,a,m,1);drawRope(b,a,m);drawBall(b,a,m);}
    drawShreds(now,Math.min(dt,.05));
    // the button over the balloon (the sheet's frame lies under it: a press on the balloon reaches it here)
    // v297: a press anywhere on it pops it — on the balloon, its string or what hangs (people did not know to press the balloon itself)
    for(const kd in KIND){const b=balls.find(o=>o.kind===kd&&alive(o)),h=hitOf(kd);if(!b){h.style.display='none';h._b=null;continue;}
      const e=b.rope[b.rope.length-1],xs=[b.x-b.bw/2,b.x+b.bw/2,e.x-22*b.k,e.x+22*b.k],l=Math.min(...xs),r=Math.max(...xs),t0=b.y-b.bh/2,bot=e.y+(kd==='note'?40:62)*b.k;
      Object.assign(h.style,{left:l+'px',top:t0+'px',width:(r-l)+'px',height:(bot-t0)+'px',display:'block'});h._b=b;h.setAttribute('aria-label',KIND[kd].title+': '+b.n);}
    if(hintB&&hintEl.classList.contains('on')){const lx=Math.min(...balls.filter(alive).map(o=>o.x-o.bw/2));hintEl.style.left=Math.round(lx-14-hintEl.offsetWidth)+'px';hintEl.style.top=Math.round(hintB.y+hintB.bh*.1)+'px';if(VT){const e=hintB.rope[hintB.rope.length-1];hintEl.style.left=Math.round(e.x-30-hintEl.offsetWidth)+'px';hintEl.style.top=Math.round(e.y+4)+'px';}}
    if(balls.length||shreds.length)raf=requestAnimationFrame(frame);else g.clearRect(0,0,SW,VH);}
  const hits={note:hit};function hitOf(kd){if(hits[kd])return hits[kd];const h=document.createElement('button');h.type='button';h.className='oc-ball-hit';document.body.appendChild(h);wireHit(h);return hits[kd]=h;}
  function wireHit(h){h.addEventListener('click',e=>{e.stopPropagation();const b=h._b;if(!b||b.state==='pop')return;const r=h.getBoundingClientRect();pop(b,e.detail?e.clientX:b.x,e.detail?Math.min(b.y+b.bh*.3,e.clientY):b.y);});}wireHit(hit);
  /* the one-time word: «нажмите на шарик» */
  const HINT='ocherki_ball_hint';const hintDone=()=>{try{return localStorage.getItem(HINT)==='1';}catch(_){return true;}};
  const hintEl=document.createElement('div');hintEl.className='oc-ball-hint';hintEl.setAttribute('aria-hidden','true');hintEl.textContent='нажмите на шарик';let hintB=null;
  const putH=()=>{if(!document.body)return setTimeout(putH,50);document.body.appendChild(hintEl);};putH();
  function showHint(b){try{localStorage.setItem(HINT,'1');}catch(_){}hintB=b;hintEl.classList.add('on');run();setTimeout(hideHint,5200);}
  function hideHint(){hintEl.classList.remove('on');}

  /* ---------- the card: the tag grows, comes forward and turns over; on its back the notes, as cards, as many as the screen holds
     (the rest by ‹ ›) ---------- */
  let litId='',pgAt=0,unseen=0,newIds=[];
  const perPage=()=>Math.max(2,Math.min(5,Math.floor((innerHeight-64-150)/112)));
  /* v396: the balloon's number is the count of notes its card will show — the ones it brought that still stand (it counted every arrival: 4 on the tag, one in the card) */
  function cardN(){if(!newIds.length)return 0;const A=collect(),ids=new Set(A.map(x=>x.id)),n=newIds.filter(id=>ids.has(id)).length;return n||A.length;}
  function draw(anim){if(!card)return;const list=card.list,pgEl=card.pg,A0=card.other?card.other.items:collect(),only=card.other?[]:(card.only||[]);let L=A0;
    // v294: opened from the balloon: only the notes it brought, in the order they came (the tag said 1, the card held six)
    if(only.length){const by=new Map(A0.map(x=>[x.id,x]));L=only.map(id=>by.get(id)).filter(Boolean);if(!L.length)L=A0;}if(litId){const i=L.findIndex(x=>x.id===litId);if(i>=0)pgAt=Math.floor(i/perPage());}
    const per=perPage(),pages=Math.max(1,Math.ceil(L.length/per));pgAt=Math.max(0,Math.min(pages-1,pgAt));const part=L.slice(pgAt*per,pgAt*per+per);
    const h=part.map(x=>'<div class="ocn'+(x.act?' act':'')+(x.id===litId?' lit':'')+'" data-id="'+esc(x.id)+'"><p>'+x.text+'</p><span>'+x.acts.map(([a,l])=>'<button type="button" data-a="'+a+'">'+l+'</button>').join('')+'</span></div>').join('')
      ||((window.__ocherkiSpreads||[]).length?'<div class="ocn-none">Заметок нет — книга в порядке</div>':'<div class="ocn-none">Заметки появятся, когда книга соберётся</div>');
    pgEl.classList.toggle('on',pages>1);pgEl.querySelector('span').textContent=L.length?(pgAt*per+1)+'–'+(pgAt*per+part.length)+' из '+L.length:'';
    pgEl.querySelector('[data-pg="-1"]').disabled=pgAt<=0;pgEl.querySelector('[data-pg="1"]').disabled=pgAt>=pages-1;
    if(list.dataset.h!==h){list.dataset.h=h;list.innerHTML=h;anim=true;}list._L=L;
    if(anim&&!still())[...list.children].forEach((c,k)=>c.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:320,delay:(card.fresh?560:40)+k*75,easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'}));card.fresh=false;}
  function openCard(b){if(card)closeCard(true);const n=b?b.n:unseen,other=b&&b.kind!=='note'?b:null,K=KIND[b?b.kind:'note'];const c=document.createElement('div');c.className='oc-ncard'+(other?' k-'+b.kind:'');c.setAttribute('role','dialog');c.setAttribute('aria-label',K.title);
    c.innerHTML='<div class="fl">'+(other?'<div class="fa fr att" aria-hidden="true" style="background-image:url('+K.att+V+')"></div>':'<div class="fa fr" aria-hidden="true"><b>'+(n>9?'9+':(n||''))+'</b></div>')+'<div class="fa bk"><button type="button" class="x" aria-label="Закрыть">×</button><h3>'+K.title+'</h3><div class="ls"></div><div class="pg"><button type="button" data-pg="-1" aria-label="Предыдущие заметки">‹</button><span></span><button type="button" data-pg="1" aria-label="Следующие заметки">›</button></div></div></div>';
    const S0=b&&other?skin(b.bw,mode(),b.kind):null,TWa=S0&&S0.at?S0.at.aw:30*(b?b.k:1),THa=S0&&S0.at?S0.at.ah:38*(b?b.k:1),AX=other?TWa*KIND[b.kind].ax:TWa/2;
    document.body.appendChild(c);card={el:c,list:c.querySelector('.ls'),pg:c.querySelector('.pg'),fresh:true,other:other?{kind:b.kind,items:(b.items||[]).slice()}:null,only:other?[]:newIds.slice(),tag:b?{k:b.k,x:b.rope[b.rope.length-1].x,y:b.rope[b.rope.length-1].y,w:TWa,h:THa,ax:AX}:null};if(!other&&newIds.length)litId=newIds[newIds.length-1];if(other&&card.other.items.length)litId=card.other.items[card.other.items.length-1].id;draw(false);
    const fw=Math.min(VT?520:360,innerWidth-24)/* v345: in the vitrine the card is larger, for older eyes */,bk=c.querySelector('.bk');c.style.cssText='left:-9999px;top:0;width:'+fw+'px';bk.style.position='relative';const fh=Math.min(innerHeight-80,bk.offsetHeight+2);bk.style.position='';
    const x1=VT?Math.round((innerWidth-fw)/2):innerWidth-fw-14,y1=VT?Math.max(70,Math.round((innerHeight-fh)/2)):58;
    /* v339: in the vitrine the card flies to the middle; the room behind it dims and softens */if(VT)veil(true);Object.assign(c.style,{left:x1+'px',top:y1+'px',width:fw+'px',height:fh+'px'});
    const fl=c.querySelector('.fl'),done=()=>{if(card&&card.el===c){c.classList.add('open');c.style.height='auto';if(VT)veilSoft();}};
    if(b&&!still()){b.gone=true;const R=b.rope,e=R[R.length-1],TW=card.tag.w,TH=card.tag.h,x0=e.x-card.tag.ax,y0=e.y-3*b.k;
      c.animate([{transform:`translate(${x0-x1}px,${y0-y1}px) scale(${TW/fw},${TH/fh})`},{transform:`translate(${(x0-x1)*.35}px,${(y0-y1)*.2+18}px) scale(.62)`,offset:.5},{transform:'none'}],{duration:820,easing:'cubic-bezier(.3,.7,.2,1)',fill:'both'});
      fl.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(0deg)',offset:.2},{transform:'rotateY(180deg)'}],{duration:820,easing:'cubic-bezier(.45,.05,.25,1)',fill:'forwards'}).onfinish=done;}
    else{if(b)b.gone=true;fl.style.transform='rotateY(180deg)';c.animate([{opacity:0},{opacity:1}],{duration:200});done();}
    {const x=c.querySelector('.x');x.onclick=e=>{e.stopPropagation();closeCard();};/* v306: the press itself closes it (a click could be lost under the flip) */x.addEventListener('pointerup',e=>{e.stopPropagation();if(card&&card.el===c)closeCard();});}
    c.addEventListener('pointerdown',e=>e.stopPropagation());
    card.pg.addEventListener('click',e=>{e.stopPropagation();const bt=e.target.closest('[data-pg]');if(!bt||bt.disabled)return;pgAt+= +bt.dataset.pg;litId='';draw(true);});
    card.list.addEventListener('click',e=>{e.stopPropagation();const bt=e.target.closest('button[data-a]'),nt=e.target.closest('.ocn');if(!bt||!nt)return;const x=(card.list._L||[]).find(y=>y.id===nt.dataset.id);if(!x)return;
      if(card.other){try{x.on?.(bt.dataset.a);}catch(_){}const q=others[card.other.kind]||[],i=q.indexOf(x);if(i>=0)q.splice(i,1);const j=card.other.items.indexOf(x);if(j>=0)card.other.items.splice(j,1);if(bt.dataset.a==='keep'||bt.dataset.a==='later'){nt.classList.add('gone');setTimeout(()=>draw(true),380);}else closeCard();return;}
      if(/^new:/.test(x.id)){const i=local.indexOf(x);if(i>=0)local.splice(i,1);/* v315: «заменить» goes to that photo on its sheet, its «Заменить» blinking (it only took the note away) */if(bt.dataset.a==='text'&&x.d.ph){try{D()?.noteDo?.('text',{ph:x.d.ph});}catch(_){}closeCard();return;}nt.classList.add('gone');setTimeout(()=>draw(true),380);return;}
      try{D()?.noteDo?.(bt.dataset.a,x.d);}catch(_){}
      if(bt.dataset.a==='keep'){if(!D()?.noteDo){const s=okSet();s.add(x.d.p);try{localStorage.setItem('ocherki_report_ok',JSON.stringify([...s]));}catch(_){}}nt.classList.add('gone');setTimeout(()=>draw(true),380);}else closeCard();});
    if(!other)unseen=0;}
  function veil(on){let v=document.querySelector('.oc-nveil');if(!v){if(!on)return;v=document.createElement('div');v.className='oc-nveil';v.addEventListener('pointerdown',e=>{e.stopPropagation();closeCard();});/* v383: before the lamp line, so that a sibling rule hides it (html:has() was re-checked at every change) */document.body.insertBefore(v,document.querySelector('body>.vt-lhint'));void v.offsetWidth;}
    v.classList.toggle('on',on);if(!on){v.classList.remove('soft');document.documentElement.classList.remove('vt-nv');}}
  /* v365: the hanging top, lamps and curtains soften too, like under the chapters menu — v392: only once the card has landed */
  function veilSoft(){const v=document.querySelector('.oc-nveil.on');if(!v)return;v.classList.add('soft');document.documentElement.classList.add('vt-nv');}
  function closeCard(now){if(!card)return;veil(false);const c=card.el,tg=card.tag,wasOther=!!card.other;card=null;litId='';pgAt=0;if(!wasOther){newIds=[];unseen=0;}if(now||still()){c.remove();return;}
    // v294: it turns back over to the tag, which goes small to where it hung and fades (it only faded away)
    c.style.pointerEvents='none';const r=c.getBoundingClientRect(),fl=c.querySelector('.fl');c.getAnimations({subtree:true}).forEach(x=>x.cancel());
    c.classList.remove('open');Object.assign(c.style,{height:r.height+'px'});fl.style.transform='rotateY(180deg)';
    const k=tg?.k||size()/66,TW=tg?.w||30*k,TH=tg?.h||38*k,x0=tg?tg.x-(tg.ax??TW/2):innerWidth-size()/2-12-TW/2,y0=tg?tg.y-3*k:Math.round(size()*RATIO)+70*k;
    const dx=x0-r.left,dy=y0-r.top;
    fl.animate([{transform:'rotateY(180deg)'},{transform:'rotateY(0deg)',offset:.55},{transform:'rotateY(0deg)'}],{duration:760,easing:'cubic-bezier(.45,.05,.25,1)',fill:'forwards'});
    const a=c.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.35}px,${dy*.2+18}px) scale(.62)`,opacity:1,offset:.5},{transform:`translate(${dx}px,${dy}px) scale(${TW/r.width},${TH/r.height})`,opacity:1,offset:.82},{transform:`translate(${dx}px,${dy-10*k}px) scale(${TW/r.width},${TH/r.height})`,opacity:0}],{duration:760,easing:'cubic-bezier(.4,0,.3,1)',fill:'forwards'});a.onfinish=()=>c.remove();}
  addEventListener('pointerdown',e=>{if(card&&!card.el.contains(e.target))closeCard();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&card)closeCard();});
  // a press in the sheet's frame closes it too
  {const hookF=()=>{const f=document.getElementById('v35SheetFrame');if(!f||f.__ocBall)return;f.__ocBall=1;const on=()=>{try{f.contentDocument.addEventListener('pointerdown',()=>{if(card)closeCard();},true);}catch(_){}};f.addEventListener('load',on);if(f.contentDocument?.readyState==='complete')on();};
    setTimeout(hookF,1500);setTimeout(hookF,5000);}

  /* ---------- a new note: a balloon comes ---------- */
  let lastRing=0,pend=0,T=0;
  function ring(k,id,ids){k=Math.max(1,k|0);const now=Date.now();if(id)litId=id;(ids||(id?[id]:[])).forEach(x=>{if(!newIds.includes(x))newIds.push(x);});if(card&&newIds.length)card.only=newIds.slice();
    if(now-lastRing<5000){pend+=k;clearTimeout(T);T=setTimeout(()=>{const p=pend;pend=0;if(p)ring(p);},5000-(now-lastRing));return;}
    lastRing=now;ringAt=now;unseen=cardN()||unseen+k;if(card&&!card.other){card.only=newIds.slice();draw(true);return;}/* v375: each new note brings a new balloon with its number (the old one goes when it arrives) — but not while the curtains are
       shut over a change of screen: it waits and rises once they are open; and a mere recount (no more notes than the balloon shows) brings none */
      {const b0=balls.find(o=>o.kind==='note'&&alive(o)&&o.state!=='pop'&&!o.fading);if(b0&&b0.n>=unseen){}else{const shut=()=>/* v377: at the entry it is the last to come — after the curtains and the draft (v414) */(()=>{const h=document.documentElement;return h.classList.contains('vt')&&(h.classList.contains('vt-e0')||h.classList.contains('dk-enter')||!h.classList.contains('oc-shown')||!!document.getElementById('vtStart'));})()||document.documentElement.classList.contains('vt-cu')||document.documentElement.classList.contains('vt-drape-go')||!!window.OC_DRAPE?.busy?.();
        if(shut()){const t0=Date.now();(function wait(){if(shut()&&Date.now()-t0<60000){setTimeout(wait,300);return;}const b1=balls.find(o=>o.kind==='note'&&alive(o)&&o.state!=='pop'&&!o.fading);if(!(b1&&b1.n>=unseen))launch(unseen,'note');})();}else launch(unseen,'note');}}
    try{dispatchEvent(new CustomEvent('oc-bell',{detail:{n:k}}));}catch(_){}
    try{window.OCHERKI_BLACKBOX?.note?.('шарик',unseen+' · '+(id||''));}catch(_){}}

  const SEEN='ocherki_bell_seen';let seen=null;
  const loadSeen=()=>{try{const a=JSON.parse(localStorage.getItem(SEEN)||'null');return Array.isArray(a)?new Set(a):null;}catch(_){return null;}};
  const saveSeen=()=>{try{localStorage.setItem(SEEN,JSON.stringify([...seen].slice(-200)));}catch(_){}};
  let ringAt=0,goneN=0;
  function poll(){if(!H.classList.contains('oc-shown'))return;const L=collect();
    if(!seen){seen=loadSeen();if(!seen){seen=new Set(L.map(x=>x.id));saveSeen();return;}}
    const fresh=L.filter(x=>!x.short&&!seen.has(x.id));if(fresh.length){fresh.forEach(x=>seen.add(x.id));saveSeen();const a=fresh.find(x=>x.act);ring(fresh.length,(a||fresh[0]).id,fresh.map(x=>x.id));}
    {const sh=L.filter(x=>x.short&&!seen.has(x.id));if(sh.length){sh.forEach(x=>seen.add(x.id));saveSeen();if(!fresh.length)ring(sh.length,sh[0].id,sh.map(x=>x.id));}} /* v311: «пока короткая» rises once, as soon as the book sees it */
    /* v297: a balloon goes away by itself only when its notes are gone from a book built after it came, seen so twice, and never while the book is open (a change of format there rebuilds it: the balloon went away though nothing was put right) */
    const gone=!card&&newIds.length&&!H.classList.contains('bk-on')&&(window.__ocherkiBuiltAt||0)>ringAt+1500&&!newIds.some(id=>L.some(x=>x.id===id))&&!newIds.some(id=>/^new:/.test(id));goneN=gone?goneN+1:0;
    if(gone&&goneN>=2){goneN=0;newIds=[];unseen=0;balls.forEach(b=>{if(b.kind==='note'&&b.state!=='pop'&&!b.fading)b.fading=performance.now();});run();}
    /* v396: a note put right while the balloon hangs takes one off its number */else if(!card&&newIds.length){const m=cardN();if(m&&m<unseen){unseen=m;balls.forEach(b=>{if(b.kind==='note'&&b.state!=='pop'&&!b.fading&&b.n>m)b.n=m;});}}
    if(card)draw();}
  setInterval(()=>{if(document.visibilityState==='visible')poll();},2500);
  // «Глава пока короткая»: rung once as the author leaves that chapter (not oftener than once in ten minutes for one chapter)
  let secNow='';const leftAt={};
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OCHERKI_STRUCTURE_STATE')return;if(d.payload?.sections)stNow=d.payload;let id='';try{for(const s of d.payload?.sections||[])if((s.pages||[]).some(p=>p.active)){id=s.id;break;}}catch(_){}
    if(!id||id===secNow)return;const was=secNow;secNow=id;if(!was)return;
    const t=collect().find(x=>x.short&&x.d.sec===was);if(t&&Date.now()-(leftAt[was]||0)>6e5){leftAt[was]=Date.now();setTimeout(()=>ring(1,t.id),700);}});

  /* v350: no laying-out of the book in the background any more — the whole book was laid out at once each half minute after the
     author's last touch, and everything (the clock, the balloon, the typing) stood still meanwhile. The notes of the laid-out book come
     when «Рукопись» or «Книга» lays it out; what can be told from the words alone (a short episode, a short chapter) is told at once */
  // v297: letters and edits from the family come as their own balloons: OCHERKI_BELL.send('letter'|'pen',[{text,acts:[[a,label]],on(a)}])
  const others={letter:[],pen:[]};
  function send(kind,items){if(!others[kind])return;(items||[]).forEach((x,i)=>{others[kind].push(Object.assign({id:kind+':'+Date.now()+':'+i,act:1,acts:[['open','прочитать'],['later','позже']]},x));});
    const b0=balls.find(o=>o.kind===kind&&alive(o));const n=others[kind].length;if(!n)return;const go=()=>{launch(n,kind);const b=balls[balls.length-1];b.items=others[kind].slice();};
    if(card&&card.other&&card.other.kind===kind){card.other.items=others[kind].slice();draw(true);return;}go();void b0;}
  window.OCHERKI_BELL={ring,send,show:()=>openCard(null),hide:()=>closeCard(),collect};
  /* v312: a short word from the sheet (e.g. a part set right after another part) — a balloon at once */
  addEventListener('oc-note',e=>{const d=e.detail||{};if(!d.text)return;const id='note:'+(d.key||d.text);const i=local.findIndex(x=>x.id===id);if(i>=0)local.splice(i,1);try{seen?.delete?.(id);}catch(_){}
    local.push({id,t:Date.now(),act:1,d:{p:id,s:-1,sec:d.sec||''},text:d.text,acts:[['keep','понятно']]});try{seen?.add(id);}catch(_){}litId=id;ring(1,id,[id]);});
  addEventListener('oc-photo-in',e=>{const d=e.detail||{},px=Math.max(d.w||0,d.h||0);if(!px||px>=900)return;
    const id='new:'+(d.id||Date.now());if(local.some(x=>x.id===id)||seen?.has?.(id))return;const text='Новое фото маловато для целой страницы — '+px+' пикс.';local.push({id,t:Date.now(),act:1,d:{p:id,s:-1,ph:d.ph||''},text:text+' Его можно оставить или заменить фото покрупнее.',acts:d.ph?[['text','заменить'],['keep','оставить так']]:[['keep','понятно']]});try{seen?.add(id);}catch(_){}litId=id;ring(1,id,[id]);});
})();
