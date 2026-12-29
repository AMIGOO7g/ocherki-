// v411 — «Как это работает»: кинотеатр в мастерской (Ещё → «Как это работает»). Шторы закрываются; за ними в зале медленно
// (3,5 с) гаснет свет: музыка встаёт на паузу, шторы и светильники переходят в ночные (нарисованы со светом от экрана), паспарту
// и медальон уходят в темноту. Шторы открываются на тёмный экран, застрекотал проектор — экран разгорается: титры в рамке
// вперемешку с чёрно-белыми кадрами. В конце экран гаснет, свет медленно возвращается, музыка — если играла. Любой щелчок — выход.
(()=>{const H=document.documentElement;if(!document.querySelector('.shell'))return;
  const PH='assets/sample/photos/';
  const FILM=[['t','Очерки жизни','как это работает'],['p','semya'],['t','Пишите прямо на странице','язычок «Черновик» у левой шторы'],['p','pismo'],
    ['t','Книга складывается сама','язычок «Дизайн» — готовые развороты'],['p','portret-babushka'],['t','Фото, герой, письмо —','одной кнопкой под страницей'],['p','deti'],
    ['t','Архив семьи','всё, что вы собрали, — в одном месте'],['p','chasy'],['t','Мои книги','все ваши книги на одной полке'],['t','Конец','щёлкните, чтобы вернуться']];
  const SLIDE=3200;let on=false,ending=false,T=[],root=null;
  const D=()=>window.OC_DRAPE,md=()=>H.dataset.vtm||'write';
  const later=(f,t)=>T.push(setTimeout(f,t));
  /* v412: the projector's whirr (from the author) runs round with no seam — its end was laid over its own beginning, and Web Audio
     plays it in a ring with no gap (an <audio> element stopped and faded at each turn); it comes up and dies away only on entering and leaving */
  let ac=null,buf=null,src=null,gain=null;const VOL=.55;
  const load=()=>{if(buf||load.p)return load.p;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();}catch(_){return null;}
    load.p=fetch('assets/audio/projector-loop.wav').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{buf=b;}).catch(()=>{});return load.p;};
  const sndOn=()=>{const go=()=>{if(!buf||!on||ending)return;try{ac.resume?.();sndCut();gain=ac.createGain();gain.gain.setValueAtTime(0,ac.currentTime);gain.gain.linearRampToValueAtTime(VOL,ac.currentTime+1.2);gain.connect(ac.destination);
      src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain);src.start();}catch(_){}};const p=load();p?p.then(go):go();};
  const sndCut=()=>{try{src?.stop();}catch(_){}try{src?.disconnect();gain?.disconnect();}catch(_){}src=null;gain=null;};
  const sndOff=(ms=1400)=>{if(!gain||!ac)return;const g=gain,s0=src;src=null;gain=null;try{g.gain.cancelScheduledValues(ac.currentTime);g.gain.setValueAtTime(g.gain.value,ac.currentTime);g.gain.linearRampToValueAtTime(0,ac.currentTime+ms/1000);}catch(_){}
    setTimeout(()=>{try{s0?.stop();s0?.disconnect();g.disconnect();}catch(_){}},ms+60);};
  function build(){root=document.createElement('div');root.className='oc-cine';root.setAttribute('aria-hidden','true');
    root.innerHTML='<i class="lt"></i><div class="sc"><div class="fr"></div><i class="gr"></i><i class="vg"></i></div>';document.body.appendChild(root);
    const fr=root.querySelector('.fr');
    FILM.forEach(([k,a,b],i)=>{const s=document.createElement('div');s.className='sl '+k;
      s.innerHTML=k==='t'?`<div class="bx"><b>${a}</b>${b?`<span>${b}</span>`:''}</div>`:`<img alt="" src="${PH+a}.jpg" draggable="false">`;fr.appendChild(s);});
    root.addEventListener('click',stop);}
  function run(){const sl=[...root.querySelectorAll('.sl')];sl.forEach((s,i)=>{later(()=>{if(ending)return;sl.forEach(x=>x.classList.toggle('on',x===s));root.dataset.k=s.classList.contains('p')?'p':'t';},800+i*SLIDE);});
    /* v412: the film runs once; after its last frame the hall comes back by itself */
    later(stop,800+sl.length*SLIDE);}
  /* the music: paused while the film is on (only the projector is heard), back on afterwards if it was playing */
  const musicOn=()=>/pause|❚|stop|пауза/i.test(document.getElementById('transportPlayBtn')?.getAttribute('aria-label')||'');
  let musicWas=false;const musicTap=()=>{try{document.getElementById('transportPlayBtn')?.click();}catch(_){}};
  const DIM=3500;
  function play(){if(on)return;on=true;ending=false;const d=D(),m=md();musicWas=musicOn();if(musicWas)musicTap();
    const enter=()=>{if(!root)build();H.classList.add('oc-cine-on');root.classList.add('in');
      /* the hall goes dark slowly behind the shut curtains, then they part on a dark screen; the projector starts and the screen lights */
      requestAnimationFrame(()=>{H.classList.add('oc-cine-dark');d&&d.cine&&d.cine(true,DIM);});
      later(()=>{if(d)d.open(m,()=>{});},DIM);
      later(()=>{sndOn();},DIM+900);
      later(()=>{root.classList.add('lit');H.classList.add('oc-cine-lit');run();},DIM+1600);};
    if(d&&!d.busy())d.close(m,enter);else enter();}
  /* v412: the way out is the way in backwards: the screen goes out and the projector dies away; the curtains close in the dark;
     behind them the light slowly comes back (lamps, medallion, the mat) and the music with it, if it was playing; then the curtains
     open on the draft or the book as it was */
  function stop(){if(!on||ending)return;ending=true;T.forEach(clearTimeout);T=[];const d=D(),m=md();
    root?.classList.remove('lit');H.classList.remove('oc-cine-lit');sndOff();
    const back=()=>{H.classList.remove('oc-cine-dark');d&&d.cine&&d.cine(false,DIM);
      later(()=>{if(musicWas&&!musicOn())musicTap();},DIM*.45);
      later(()=>{root?.classList.remove('in');},DIM*.6);
      later(()=>{H.classList.remove('oc-cine-on');root?.remove();root=null;const done=()=>{on=false;ending=false;T=[];};if(d)d.open(m,done);else done();},DIM+200);};
    later(()=>{if(d&&!d.busy())d.close(m,back);else back();},1500);}
  addEventListener('keydown',e=>{if(on&&(e.key==='Escape'||e.key===' '))stop();});
  window.OCHERKI_CINE={play,stop,on:()=>on};
})();
