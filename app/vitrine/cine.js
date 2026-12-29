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
  /* the projector's whirr (from the author) runs round while the film is on; it comes up and dies away gently */
  let snd=null,fadeR=0;const VOL=.55;
  const fade=(to,ms,done)=>{if(!snd)return;cancelAnimationFrame(fadeR);const a=snd.volume,t0=performance.now();const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/ms));snd.volume=Math.min(1,Math.max(0,a+(to-a)*k));if(k<1)fadeR=requestAnimationFrame(f);else done&&done();};fadeR=requestAnimationFrame(f);};
  const sndOn=()=>{try{if(!snd){snd=new Audio('assets/audio/projector.mp3');snd.loop=true;snd.preload='auto';}snd.volume=0;snd.currentTime=0;const pr=snd.play();pr&&pr.catch(()=>{});fade(VOL,1200);}catch(_){}};
  const sndOff=()=>{if(snd)fade(0,1400,()=>{try{snd.pause();}catch(_){}});};
  function build(){root=document.createElement('div');root.className='oc-cine';root.setAttribute('aria-hidden','true');
    root.innerHTML='<i class="lt"></i><div class="sc"><div class="fr"></div><i class="gr"></i><i class="vg"></i></div>';document.body.appendChild(root);
    const fr=root.querySelector('.fr');
    FILM.forEach(([k,a,b],i)=>{const s=document.createElement('div');s.className='sl '+k;
      s.innerHTML=k==='t'?`<div class="bx"><b>${a}</b>${b?`<span>${b}</span>`:''}</div>`:`<img alt="" src="${PH+a}.jpg" draggable="false">`;fr.appendChild(s);});
    root.addEventListener('click',stop);}
  function run(){const sl=[...root.querySelectorAll('.sl')];sl.forEach((s,i)=>{later(()=>{if(ending)return;sl.forEach(x=>x.classList.toggle('on',x===s));root.dataset.k=s.classList.contains('p')?'p':'t';},800+i*SLIDE);});
    later(()=>{},800+sl.length*SLIDE);}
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
  function stop(){if(!on||ending)return;ending=true;T.forEach(clearTimeout);T=[];const d=D();
    /* the screen goes out, the projector dies away, the light slowly comes back over the room as it was */
    root?.classList.remove('lit');H.classList.remove('oc-cine-lit');sndOff();
    setTimeout(()=>{H.classList.remove('oc-cine-dark');d&&d.cine&&d.cine(false,DIM);root?.classList.remove('in');
      setTimeout(()=>{H.classList.remove('oc-cine-on');root?.remove();root=null;on=false;ending=false;if(musicWas&&!musicOn())musicTap();},DIM);},900);}
  addEventListener('keydown',e=>{if(on&&(e.key==='Escape'||e.key===' '))stop();});
  window.OCHERKI_CINE={play,stop,on:()=>on};
})();
