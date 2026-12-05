/* v291 — the bell: a small brass bell on a thread in the top-right corner, a key of its own (the music stays in «Ещё»).
   It sways a little; it rings when the book gets a note: twice («динь-динь») for a note that asks for something (a photograph too
   small, an explanation whose word is not in the text), once for one that only tells. «Глава пока короткая» rings once as the
   author leaves that chapter. A hover or a press brings out the notes with the rung one lit (in the book: the book's own plate).
   Not more often than once in eight seconds; soft; silent when the sound is off; still when the motion is reduced. */
(function(){'use strict';
  const H=document.documentElement,D=()=>window.OCHERKI_DESKBOOK,BK=()=>window.__ocherkiBook;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const SVG='<svg viewBox="0 0 60 76" xmlns="http://www.w3.org/2000/svg"> <defs> <linearGradient id="ocbBody" x1="0" x2="1" y1="0" y2="0"> <stop offset="0" stop-color="#4f3212"/><stop offset=".14" stop-color="#8d6127"/><stop offset=".33" stop-color="#e9c983"/> <stop offset=".42" stop-color="#fff1c8"/><stop offset=".52" stop-color="#d9ae63"/><stop offset=".78" stop-color="#8e6026"/><stop offset="1" stop-color="#3f270c"/> </linearGradient> <linearGradient id="ocbShade" x1="0" x2="0" y1="0" y2="1"> <stop offset="0" stop-color="#fff6d8" stop-opacity=".35"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1806" stop-opacity=".38"/> </linearGradient> <linearGradient id="ocbLip" x1="0" x2="1"> <stop offset="0" stop-color="#5a3a14"/><stop offset=".3" stop-color="#d7ad62"/><stop offset=".42" stop-color="#fbe7b4"/><stop offset=".6" stop-color="#b98a45"/><stop offset="1" stop-color="#46290b"/> </linearGradient> <radialGradient id="ocbIn" cx=".5" cy=".2" r=".8"><stop offset="0" stop-color="#1c1006"/><stop offset=".7" stop-color="#3b240c"/><stop offset="1" stop-color="#6b4518"/></radialGradient> <radialGradient id="ocbBall" cx=".36" cy=".32" r=".7"><stop offset="0" stop-color="#fff3cf"/><stop offset=".35" stop-color="#cf9f52"/><stop offset="1" stop-color="#4a2e0f"/></radialGradient> <linearGradient id="ocbRing" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f6dfa6"/><stop offset=".5" stop-color="#a87634"/><stop offset="1" stop-color="#4a2e0f"/></linearGradient> <filter id="ocbSh" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="2.2" stdDeviation="1.8" flood-color="#2a1606" flood-opacity=".45"/></filter> </defs> <g filter="url(#ocbSh)"> <circle cx="30" cy="6.5" r="4.2" fill="none" stroke="url(#ocbRing)" stroke-width="2.4"/> <rect x="26.2" y="9.5" width="7.6" height="5" rx="2" fill="url(#ocbBody)"/> <path d="M30 13.5C19.5 13.5 15.6 21 15.6 31L15.6 43C15.6 49.5 12 53.8 7 57.6C5.6 58.7 6.4 60.6 8.2 60.6L51.8 60.6C53.6 60.6 54.4 58.7 53 57.6C48 53.8 44.4 49.5 44.4 43L44.4 31C44.4 21 40.5 13.5 30 13.5Z" fill="url(#ocbBody)"/> <path d="M30 13.5C19.5 13.5 15.6 21 15.6 31L15.6 43C15.6 49.5 12 53.8 7 57.6C5.6 58.7 6.4 60.6 8.2 60.6L51.8 60.6C53.6 60.6 54.4 58.7 53 57.6C48 53.8 44.4 49.5 44.4 43L44.4 31C44.4 21 40.5 13.5 30 13.5Z" fill="url(#ocbShade)"/> <path d="M16.2 41.5Q30 45 43.8 41.5" fill="none" stroke="#5a3a14" stroke-opacity=".45" stroke-width="1"/> <path d="M16.2 42.6Q30 46.1 43.8 42.6" fill="none" stroke="#fff1c8" stroke-opacity=".35" stroke-width=".8"/> <path d="M23.2 19.5C20.6 23 20 28 20 33L20 44C20 47 19 49.5 17.4 51.6" fill="none" stroke="#fffbe8" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/> <g class="ocb-cl"><ellipse cx="30" cy="62.2" rx="6.2" ry="5.2" fill="url(#ocbBall)"/></g> <ellipse cx="30" cy="59.6" rx="23.4" ry="3.6" fill="url(#ocbIn)"/> <path d="M6.6 59.6C8 62.6 18 64.2 30 64.2S52 62.6 53.4 59.6" fill="none" stroke="url(#ocbLip)" stroke-width="2.6" stroke-linecap="round"/> </g> </svg>';
  const root=document.createElement('div');root.className='oc-bell';
  root.innerHTML='<i class="ocb-th"></i><button type="button" class="ocb" aria-label="Заметки к книге" aria-expanded="false"><span class="ocb-sw">'+SVG+'</span><i class="ocb-dot"></i></button>'
    +'<div class="ocb-plate" role="dialog" aria-label="Заметки к книге"><div class="ocb-h">заметки к книге</div><div class="ocb-list"></div></div>';
  const key=root.querySelector('.ocb'),sw=root.querySelector('.ocb-sw'),plate=root.querySelector('.ocb-plate'),list=root.querySelector('.ocb-list');
  const put=()=>{if(!document.body)return setTimeout(put,50);document.body.appendChild(root);};put();
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chapterName=t=>String(t||'').replace(/^Глава\s+\d+[.:]?\s*/i,'');
  const okSet=()=>{try{return new Set(JSON.parse(localStorage.getItem('ocherki_report_ok')||'[]'));}catch(_){return new Set();}};
  const nid=r=>D()?.noteId?.(r)||(String(r.code||'')+':'+String(r.photoId||r.word||r.title||r.sectionId||''));

  /* ---------- the notes, as the book's plate tells them ---------- */
  function collect(){const ok=okSet(),out=[];let rep=[];try{rep=BK()?.report?.()||[];}catch(_){}
    const ph=r=>r.photoId==='cover'&&!r.sectionId?'Фото обложки':r.caption?'Фото «'+esc(r.caption)+'»':'Фото';
    rep.forEach(r=>{const d={s:r.spread,ph:r.photoId||'',sec:r.sectionId||'',p:r.photoId||''};
      if(r.code==='PHOTO_TOO_SMALL'&&!ok.has(String(r.photoId||'')))out.push({id:nid(r),act:1,d,text:ph(r)+' маловато для '+(r.wide?'разворота':'целой страницы')+(r.pageNo?' (с. '+r.pageNo+')':'')+(r.px?': '+r.px+' пикс.':''),acts:[['text','заменить'],['keep','оставить так'],['see','показать']]});
      else if(r.code==='FOOTNOTE_LOST')out.push({id:nid(r),act:1,d,text:'Пояснение к слову «'+esc(r.word)+'» не нашло этого слова в главе «'+esc(chapterName(r.title))+'»',acts:[['text','открыть главу'],['see','показать']]});
      else if(r.code==='PHOTO_COULD_BE_BETTER'&&!ok.has(String(r.photoId||'')))out.push({id:nid(r),act:0,d,text:ph(r)+(r.pageNo?' на с. '+r.pageNo:'')+' подойдёт; его можно заменить на более крупное',acts:[['text','заменить'],['keep','оставить так'],['see','показать']]});
      else if(r.code==='PHOTOS_TO_ALBUM')out.push({id:nid(r),act:0,d,text:r.count+' фото не вошли в главу «'+esc(chapterName(r.title))+'» — они в «Фотоальбоме»',acts:[['text','дописать главу'],['see','показать']]});});
    (window.__ocherkiBookTips||[]).forEach(t=>{const p='tip:'+t.text;if(ok.has(p))return;out.push({id:p,act:0,short:/пока короткая/.test(t.text),d:{sec:t.sectionId||'',p,s:-1},text:t.text,acts:[...(t.sectionId?[['go','открыть']]:[]),['keep','понятно']]});});
    // the ones that ask first, then the chapters and the advice; «можно заменить» — two, the rest counted
    const rank=x=>x.act?0:/^PHOTOS_TO_ALBUM/.test(x.id)?1:/^tip:/.test(x.id)?2:3;out.sort((a,b)=>rank(a)-rank(b));
    const fair=out.filter(x=>/^PHOTO_COULD_BE_BETTER/.test(x.id));fair.slice(2).forEach(x=>{x.extra=1;});return out;}

  /* ---------- the sound: a small bell, made of three partials that fade ---------- */
  let ac=null,muted=false;
  addEventListener('message',e=>{const d=e.data||{};if(d.type==='OCHERKI_AUDIO_STATE')muted=!!d.muted;});
  const wake=()=>{if(ac)return;try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(_){ac=null;}};
  addEventListener('pointerdown',wake,{once:true,capture:true});addEventListener('keydown',wake,{once:true,capture:true});
  function ding(at,f,g){if(!ac||muted)return;try{if(ac.state==='suspended')ac.resume();const t=ac.currentTime+at;[[1,1,1.7],[2.76,.32,.9],[5.4,.12,.5]].forEach(([m,a,dur])=>{const o=ac.createOscillator(),v=ac.createGain();o.type='sine';o.frequency.value=f*m;
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g*a,t+.006);v.gain.exponentialRampToValueAtTime(.0004,t+dur);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+dur+.05);});}catch(_){}}

  /* ---------- ringing ---------- */
  let lastRing=0,pend=null,litId='',T=0;
  function ring(n,id){const now=Date.now();if(id)litId=id;
    if(now-lastRing<8000){pend={n:Math.max(n,pend?.n||0),id:id||pend?.id};clearTimeout(T);T=setTimeout(()=>{const p=pend;pend=null;if(p)ring(p.n,p.id);},8000-(now-lastRing));return;}
    lastRing=now;root.classList.add('has');
    for(let k=0;k<n;k++)ding(k*.3,k?1480:1568,.05);
    if(!still()){sw.classList.remove('ring','ring2');void sw.offsetWidth;sw.classList.add(n>1?'ring2':'ring');setTimeout(()=>sw.classList.remove('ring','ring2'),2200);}
    try{dispatchEvent(new CustomEvent('oc-bell',{detail:{n}}));}catch(_){}
    try{window.OCHERKI_BLACKBOX?.note?.('колокольчик',n+' · '+(id||''));}catch(_){}}
  const SEEN='ocherki_bell_seen';let seen=null;
  const loadSeen=()=>{try{const a=JSON.parse(localStorage.getItem(SEEN)||'null');return Array.isArray(a)?new Set(a):null;}catch(_){return null;}};
  const saveSeen=()=>{try{localStorage.setItem(SEEN,JSON.stringify([...seen].slice(-200)));}catch(_){}};
  function poll(){if(!H.classList.contains('oc-shown'))return;const L=collect();
    if(!seen){seen=loadSeen();if(!seen){seen=new Set(L.map(x=>x.id));saveSeen();return;}}
    const fresh=L.filter(x=>!x.short&&!seen.has(x.id));if(fresh.length){fresh.forEach(x=>seen.add(x.id));saveSeen();const a=fresh.find(x=>x.act);ring(a?2:1,(a||fresh[0]).id);}
    L.filter(x=>x.short).forEach(x=>seen.add(x.id));
    root.classList.toggle('has',!!L.length&&root.classList.contains('has'));if(plate.classList.contains('on'))draw();}
  setInterval(()=>{if(document.visibilityState==='visible')poll();},2500);
  // «Глава пока короткая»: rung once as the author leaves that chapter (not oftener than once in ten minutes for one chapter)
  let secNow='';const leftAt={};
  addEventListener('message',e=>{const d=e.data||{};if(d.type!=='OCHERKI_STRUCTURE_STATE')return;let id='';try{for(const s of d.payload?.sections||[])if((s.pages||[]).some(p=>p.active)){id=s.id;break;}}catch(_){}
    if(!id||id===secNow)return;const was=secNow;secNow=id;if(!was)return;
    const t=collect().find(x=>x.short&&x.d.sec===was);if(t&&Date.now()-(leftAt[was]||0)>6e5){leftAt[was]=Date.now();setTimeout(()=>ring(1,t.id),700);}});

  /* ---------- the plate ---------- */
  function draw(){const all=collect(),L=all.filter(x=>!x.extra||x.id===litId),more=all.length-L.length;if(litId){const i=L.findIndex(x=>x.id===litId);if(i>0)L.unshift(...L.splice(i,1));}
    const h=L.slice(0,6).map(x=>'<div class="ocb-n'+(x.act?'':' q')+(x.id===litId?' lit':'')+'" data-id="'+esc(x.id)+'"><p>'+x.text+'</p><span>'+x.acts.map(([a,l])=>'<button type="button" data-a="'+a+'">'+l+'</button>').join('')+'</span></div>').join('')
      +((L.length>6||more)?'<div class="ocb-more">и ещё '+(Math.max(0,L.length-6)+more)+' — в заметках книги</div>':'')||((window.__ocherkiSpreads||[]).length?'<div class="ocb-none">Заметок нет — книга в порядке</div>':'<div class="ocb-none">Заметки появятся, когда книга соберётся</div>');
    if(list.dataset.h!==h){list.dataset.h=h;list.innerHTML=h;}list._L=L;}
  let pinned=false,hideT=0,showT=0;
  function show(pin){clearTimeout(hideT);if(pin)pinned=true;root.classList.remove('has');
    // in the book its own plate of notes is there: the rung note is lit in it
    const Dk=D();if(Dk?.isOpen?.()&&(litId?Dk.noteLit?.(litId):Dk.noteOpen?.())){litId='';return;}
    draw();plate.classList.add('on');key.setAttribute('aria-expanded','true');}
  function hide(){pinned=false;plate.classList.remove('on');key.setAttribute('aria-expanded','false');litId='';}
  key.addEventListener('pointerenter',()=>{clearTimeout(hideT);showT=setTimeout(()=>show(false),140);});
  root.addEventListener('pointerleave',()=>{clearTimeout(showT);if(!pinned)hideT=setTimeout(hide,420);});
  plate.addEventListener('pointerenter',()=>clearTimeout(hideT));
  key.addEventListener('click',e=>{e.stopPropagation();if(plate.classList.contains('on')&&pinned)hide();else show(true);});
  addEventListener('click',e=>{if(!root.contains(e.target))hide();});addEventListener('blur',()=>{if(pinned)hide();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&plate.classList.contains('on'))hide();});
  plate.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button[data-a]'),n=e.target.closest('.ocb-n');if(!b||!n)return;const x=(list._L||[]).find(y=>y.id===n.dataset.id);if(!x)return;
    try{D()?.noteDo?.(b.dataset.a,x.d);}catch(_){}
    if(b.dataset.a==='keep'){if(!D()?.noteDo){const s=okSet();s.add(x.d.p);try{localStorage.setItem('ocherki_report_ok',JSON.stringify([...s]));}catch(_){}}n.classList.add('gone');setTimeout(draw,380);}else hide();});
  window.OCHERKI_BELL={ring,show,hide,collect};
})();
