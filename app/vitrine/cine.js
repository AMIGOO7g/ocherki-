// v410 — «Как это работает»: кинотеатр в мастерской (Ещё → «Как это работает»). Шторы быстро закрываются; за ними в комнате
// гасят свет: всё, кроме экрана, уходит в темноту — шторы, паспарту, светильники; логотип светится. Шторы открываются на белый
// экран немого кино: титры в рамке вперемешку с чёрно-белыми кадрами, зерно и лёгкое мерцание плёнки, без дрожания. В конце свет
// зажигается, шторы закрываются и открываются на прежней мастерской. Любой щелчок — пропустить.
(()=>{const H=document.documentElement;if(!document.querySelector('.shell'))return;
  const PH='assets/sample/photos/';
  const FILM=[['t','Очерки жизни','как это работает'],['p','semya'],['t','Пишите прямо на странице','язычок «Черновик» у левой шторы'],['p','pismo'],
    ['t','Книга складывается сама','язычок «Дизайн» — готовые развороты'],['p','portret-babushka'],['t','Фото, герой, письмо —','одной кнопкой под страницей'],['p','deti'],
    ['t','Архив семьи','всё, что вы собрали, — в одном месте'],['p','chasy'],['t','Мои книги','все ваши книги на одной полке'],['t','Конец','щёлкните, чтобы вернуться']];
  const SLIDE=3200,FADE=700;let on=false,ending=false,T=[],root=null;
  const D=()=>window.OC_DRAPE,md=()=>H.dataset.vtm||'write';
  const later=(f,t)=>T.push(setTimeout(f,t));
  /* the projector's whirr (from the author) runs round while the film is on; it comes up and dies away gently */
  let snd=null,fadeR=0;const VOL=.55;
  const fade=(to,ms,done)=>{if(!snd)return;cancelAnimationFrame(fadeR);const a=snd.volume,t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/ms);snd.volume=a+(to-a)*k;if(k<1)fadeR=requestAnimationFrame(f);else done&&done();};fadeR=requestAnimationFrame(f);};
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
  function play(){if(on)return;on=true;ending=false;const d=D(),m=md();
    const enter=()=>{if(!root)build();H.classList.add('oc-cine-on');requestAnimationFrame(()=>root.classList.add('in'));
      const go=()=>{H.classList.add('oc-cine-dark');sndOn();run();};if(d)d.open(m,()=>{});go();};
    if(d&&!d.busy())d.close(m,enter);else enter();}
  function stop(){if(!on||ending)return;ending=true;T.forEach(clearTimeout);T=[];const d=D(),m=md();
    H.classList.remove('oc-cine-dark');sndOff();/* the light comes back first, then the curtains shut over the screen and open on the room as it was */
    setTimeout(()=>{const done=()=>{H.classList.remove('oc-cine-on');root?.remove();root=null;on=false;ending=false;};
      if(d&&!d.busy())d.close(m,()=>{done();d.open(m,()=>{});});else{root?.classList.remove('in');setTimeout(done,FADE);}},900);}
  addEventListener('keydown',e=>{if(on&&(e.key==='Escape'||e.key===' '))stop();});
  window.OCHERKI_CINE={play,stop,on:()=>on};
})();
