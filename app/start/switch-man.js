/* v308 — the opening: the room is dark; a small man walks in under a soft spotlight and presses the switch; the light comes up from
   where he stands (day, evening or night, as the desk opens), the verse begins, he goes. A press anywhere turns the light on at once.
   The verse waits under html.oc-sw-hold until the light is on (write.js counts its reading time from then). */
(function(){
  const H=document.documentElement,box=document.getElementById('ocSwitch');if(!box)return;
  const done=()=>{H.classList.remove('oc-sw-hold');window.__ocSwEnd=performance.now();setTimeout(()=>box.remove(),3200);};
  /* v318: the man at the switch is gone from the opening (the author did not like him): the room opens as before him */
  box.remove();return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]nointro\b/.test(location.search)){box.remove();return;}
  H.classList.add('oc-sw-hold');window.__ocSwEnd=Infinity;
  const night=H.classList.contains('oc-night0'),eve=H.classList.contains('oc-eve0'),light=night||eve;box.classList.toggle('light',light);
  const C=night?{dur:2300,ease:'cubic-bezier(.5,0,.3,1)',spot:'255,200,140',a:.16,tint:'rgba(255,170,90,1)',tm:.14,td:2300,lamp:true}
    :eve?{dur:2300,ease:'cubic-bezier(.4,.05,.3,1)',spot:'255,196,130',a:.2,tint:'rgba(255,150,60,1)',tm:.26,td:2600}
    :{dur:1500,ease:'cubic-bezier(.3,.1,.25,1)',spot:'255,246,228',a:.34,tint:'rgba(255,252,240,1)',tm:.3,td:1400};
  const $=s=>box.querySelector(s),dark=$('.d'),tint=$('.t'),spot=$('.spot'),floor=$('.floor'),man=$('.man');
  // where he is in his picture, frame by frame (25 a second): he walks in and stops at the switch (he never starts at the picture's edge)
  const TR=[.249,.257,.273,.288,.295,.31,.317,.333,.333,.341,.357,.365,.379,.385,.399,.405,.416,.421,.429,.432,.436,.438,.44,.441,.442,.443,.444,.445,.446,.447],FPS=25,PRESS=74/FPS*1000,FW=394/312;
  const geo=()=>{const h=innerHeight*.26,w=h*FW;return {h,w,left:innerWidth/2-.45*w};};
  spot.style.background=`radial-gradient(circle,rgba(${C.spot},${C.a}) 0,rgba(${C.spot},${C.a*.55}) 32%,rgba(${C.spot},${C.a*.18}) 56%,rgba(${C.spot},0) 72%)`;
  floor.style.background=`radial-gradient(ellipse,rgba(${C.spot},${C.a*1.1}) 0,rgba(${C.spot},${C.a*.4}) 45%,rgba(${C.spot},0) 72%)`;
  const g=geo(),x0=g.left+.12*g.w;man.style.left=g.left+'px';spot.style.left=floor.style.left=x0+'px';
  /* v309: his picture is fetched and decoded at once (it was fetched only when he was due: the first frames blinked) */
  try{const pre=new Image();pre.decoding='async';pre.src='app/start/switch-man.webp?v=20261206-v320';pre.decode?.().catch(()=>{});}catch(_){}
  const A=[],T=[];let raf=0,on=false;const F=light?'invert(1) sepia(.35) brightness(1.05) ':'';
  A.push(spot.animate([{opacity:0},{opacity:1}],{duration:900,fill:'forwards',easing:'ease-out'}),floor.animate([{opacity:0},{opacity:1}],{duration:900,fill:'forwards',easing:'ease-out'}));
  function lightOn(quick){if(on)return;on=true;T.forEach(clearTimeout);cancelAnimationFrame(raf);
    const big=Math.round(Math.hypot(innerWidth,innerHeight)*1.05)+'px',dur=quick?900:C.dur;
    const k=C.lamp&&!quick?[{'--r':'0px'},{'--r':'24vmax',offset:.3},{'--r':'30vmax',offset:.42},{'--r':`calc(${big} + 28vmax)`}]:[{'--r':'0px'},{'--r':`calc(${big} + 28vmax)`}];
    /* v309: the light opens by growing one ready picture (a soft hole in the dark), not by drawing the whole dark anew each frame (that
       stuttered while the desk was still coming up under it) */
    const hole=document.createElement('i');hole.className='hole';box.insertBefore(hole,dark.nextSibling);const diag=Math.hypot(innerWidth,innerHeight);
    Object.assign(hole.style,{width:diag+'px',height:diag+'px'});const sc=v=>({transform:`translate(-50%,-50%) scale(${v})`});
    const sk=C.lamp&&!quick?[{...sc(2),opacity:1},{...sc(5),opacity:1,offset:.3},{...sc(5.6),opacity:1,offset:.42},{...sc(9),opacity:.6,offset:.75},{...sc(12),opacity:0}]:[{...sc(2),opacity:1},{...sc(6),opacity:1,offset:.45},{...sc(12),opacity:0}];
    try{hole.animate(sk,{duration:dur,easing:C.ease,fill:'forwards'});dark.animate([{opacity:1},{opacity:0}],{duration:Math.min(260,dur*.15),fill:'forwards',easing:'ease-out'});tint.animate([{opacity:0,background:C.tint},{opacity:C.tm,offset:.4,background:C.tint},{opacity:0,background:C.tint}],{duration:C.td,fill:'forwards',easing:'ease-in-out'});
      [spot,floor].forEach(e=>e.animate([{opacity:getComputedStyle(e).opacity},{opacity:0}],{duration:900,delay:200,fill:'forwards'}));}catch(_){dark.style.opacity=0;}
    // the verse begins as the room is lit; he goes
    setTimeout(()=>{H.classList.remove('oc-sw-hold');window.__ocSwEnd=performance.now();},dur*.55);
    setTimeout(()=>{try{man.animate([{opacity:getComputedStyle(man).opacity},{opacity:0,filter:F+'blur(3px)'}],{duration:1100,fill:'forwards',easing:'ease-in'});}catch(_){}},quick?0:dur*.6+900);
    setTimeout(()=>box.remove(),dur+2600);}
  T.push(setTimeout(()=>{man.src='app/start/switch-man.webp?v=20261206-v320';
    const start=()=>{if(on)return;A.push(man.animate([{opacity:0,filter:'blur(4px)'+(light?' invert(1) sepia(.35) brightness(1.05)':'')},{opacity:.72}],{duration:900,fill:'forwards',easing:'ease-out'}));
      const t0=performance.now();let sx=x0;const follow=now=>{if(on)return;const g=geo(),f=Math.min(TR.length-1,Math.floor((now-t0)/1000*FPS));sx+=(g.left+TR[f]*g.w-sx)*.45;spot.style.left=floor.style.left=sx+'px';if(now-t0<PRESS+400)raf=requestAnimationFrame(follow);};raf=requestAnimationFrame(follow);
      T.push(setTimeout(()=>lightOn(false),PRESS));};
    if(man.complete&&man.naturalWidth)start();else{man.onload=start;man.onerror=()=>lightOn(true);}},700));
  // a press, a key: the light at once
  const skip=()=>lightOn(true);addEventListener('pointerdown',skip,{once:true,capture:true});addEventListener('keydown',skip,{once:true,capture:true});
  // never left in the dark
  setTimeout(()=>lightOn(true),9000);
})();
