// v314 — «разложить листы»: the chapter's sheets laid out on the desk as large cards, in their order. A card is carried to another
// place (a gold line shows where it will lie); a photograph is carried from one card onto another and goes to that sheet.
// The chapter's first sheet (its opening) stays first. Everything goes through the sheet's own commands (reorderPages, movePhoto),
// so the book is laid out anew from them as from any other change.
(()=>{
  const M=()=>window.OCHERKI_MANUSCRIPT;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const words=t=>String(t||'').replace(/[⁢⁣]/g,'').replace(/\s+/g,' ').trim();
  const css=document.createElement('style');css.textContent=`
.rks{position:fixed;inset:0;z-index:2147483644;display:flex;flex-direction:column;align-items:center;background:rgba(236,226,208,.9);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .35s ease;font-family:'CormorantCy',Georgia,serif;color:#4a3826}
.rks.on{opacity:1}
.rks-h{display:flex;align-items:center;gap:22px;margin:26px 16px 6px;max-width:1180px;width:calc(100% - 32px)}
.rks-h b{font:600 26px/1.1 'CormorantCy',Georgia,serif;white-space:nowrap}
.rks-h span{flex:1;font:italic 16px/1.35 'CormorantCy',Georgia,serif;color:#7a6448}
.rks-h button{font:italic 18px/1 'CormorantCy',Georgia,serif;color:#4a3826;background:#f7efe1;border:1px solid rgba(120,90,50,.35);border-radius:999px;padding:9px 22px;cursor:pointer;box-shadow:0 2px 8px rgba(80,55,25,.15)}
.rks-h button:hover{background:#fff8ec}
.rks-g{flex:1;overflow:auto;width:100%;box-sizing:border-box;padding:18px 16px 60px;display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:center;gap:26px}
.rks-c{position:relative;width:208px;height:286px;box-sizing:border-box;padding:16px 15px 12px;background:#fbf6ec;border-radius:3px;box-shadow:0 1px 2px rgba(70,50,25,.18),0 8px 22px rgba(70,50,25,.16);display:flex;flex-direction:column;gap:7px;cursor:grab;user-select:none;transition:transform .28s cubic-bezier(.2,.8,.3,1),box-shadow .2s,opacity .2s}
.rks-c.lock{cursor:default}
.rks-c.lock::after{content:'начало главы — всегда первым';position:absolute;left:0;right:0;bottom:-21px;text-align:center;font:italic 13px/1 'CormorantCy',Georgia,serif;color:#9a835f}
.rks-c.away{opacity:.25}
.rks-c.over{box-shadow:0 0 0 2px #b08a4e,0 10px 26px rgba(70,50,25,.25)}
.rks-n{font:700 12px/1 'PTSerifCy',Georgia,serif;font-variant-caps:small-caps;letter-spacing:.12em;color:#9a7a46}
.rks-t{font:600 17px/1.15 'CormorantCy',Georgia,serif;color:#3f2f20;max-height:40px;overflow:hidden}
.rks-x{font:13px/1.4 'PTSerifCy',Georgia,serif;color:#5d4a36;flex:1;overflow:hidden;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical}
.rks-x i{color:#a89478}
.rks-p{display:flex;flex-wrap:wrap;gap:5px;min-height:46px;align-items:flex-end}
.rks-p img{width:44px;height:44px;object-fit:cover;border-radius:2px;box-shadow:0 1px 3px rgba(0,0,0,.25);cursor:grab;background:#ddd}
.rks-p img.hero{outline:2px solid #b08a4e;outline-offset:1px}
.rks-p em{font:italic 12px/1.2 'CormorantCy',Georgia,serif;color:#a89478}
.rks-line{position:fixed;width:4px;border-radius:2px;background:#b08a4e;box-shadow:0 0 10px rgba(176,138,78,.7);pointer-events:none;z-index:2147483645;display:none}
.rks-fly{position:fixed;z-index:2147483646;pointer-events:none;transform:rotate(-2deg);box-shadow:0 18px 40px rgba(60,40,20,.35)!important;transition:none!important}
.rks-flyph{position:fixed;z-index:2147483646;pointer-events:none;width:58px;height:58px;object-fit:cover;border-radius:2px;box-shadow:0 10px 24px rgba(0,0,0,.35);transform:rotate(-4deg)}
.rks-tip{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#4a3826;color:#f7efe1;font:italic 16px/1 'CormorantCy',Georgia,serif;padding:10px 20px;border-radius:999px;opacity:0;transition:opacity .3s;pointer-events:none;z-index:2147483646}
html.rks-open .rk-board,html.rks-open .wc,html.rks-open .oct,html.rks-open .oc-ball-hit,html.rks-open .oc-ball-cv{visibility:hidden!important}
.rks-tip.on{opacity:.92}
html .rk-plate .rk-solk{font:italic 15px/1 'CormorantCy',Georgia,serif;color:#6a4a2e;background:transparent;border:0;border-bottom:1px solid rgba(106,74,46,.45);padding:0 0 1px;margin-left:6px;cursor:pointer}
`;document.head.appendChild(css);

  let box=null,secId='',ids=[],drag=null;
  const sec=()=>(M()?.structure?.()?.sections||[]).find(s=>s.id===secId);
  const kindOf=(p,i)=>i===0?'Начало главы':p.type==='part'?'Часть':p.type==='document'?'Документ':p.isEpisodeStart?'Эпизод':'Лист';
  const nameOf=p=>{const e=words(p.episode).replace(/^Эпизод\s*\d+[.:]?\s*/i,'');if(p.type==='part')return words(String(p.text||'').split(/\n{2,}/).slice(0,2).join(' · '))||'Часть';return p.isEpisodeStart||e?e:'';};
  function cardHtml(p,i){const ph=(p.photos||[]).filter(q=>q&&q.src);const txt=p.type==='part'?String(p.text||'').split(/\n{2,}/).slice(2).join(' '):p.text;
    return `<div class="rks-c${i===0?' lock':''}" data-u="${esc(p.uid||p.id)}"><div class="rks-n">${i+1} · ${kindOf(p,i)}</div>${nameOf(p)?`<div class="rks-t">${esc(nameOf(p))}</div>`:''}
      <div class="rks-x">${words(txt)&&!p.sample?esc(words(txt).slice(0,320)):'<i>текста пока нет</i>'}</div>
      <div class="rks-p">${ph.length?ph.slice(0,8).map(q=>`<img src="${esc(q.thumb||q.src)}" data-ph="${esc(q.id||'')}" class="${q.portraitHero?'hero':''}" title="${q.portraitHero?'портрет героя — ':''}перенесите на другой лист" draggable="false">`).join('')+(ph.length>8?`<em>+${ph.length-8}</em>`:''):'<em>без фото</em>'}</div></div>`;}
  function draw(){const s=sec();if(!s||!box)return;const pages=(s.pages||[]).filter(p=>p.included!==false);ids=pages.map(p=>p.uid||p.id);
    box.querySelector('.rks-h b').textContent=String(s.title||'Глава');
    box.querySelector('.rks-g').innerHTML=pages.map(cardHtml).join('');}
  const tip=t=>{const el=box?.querySelector('.rks-tip');if(!el)return;el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),2200);};
  function open(id){if(box)close(true);secId=id;box=document.createElement('div');box.className='rks';
    box.innerHTML='<div class="rks-h"><b></b><span>Возьмите лист и перенесите на нужное место — золотая линия покажет, куда он ляжет. Фото можно перенести с одного листа на другой. Книга сложится в этом порядке.</span><button type="button" class="rks-done">готово</button></div><div class="rks-g"></div><div class="rks-line"></div><div class="rks-tip"></div>';
    document.body.appendChild(box);document.documentElement.classList.add('rks-open');draw();requestAnimationFrame(()=>box.classList.add('on'));
    box.querySelector('.rks-done').addEventListener('click',()=>close());
    box.addEventListener('pointerdown',down);}
  function close(now){const b=box;if(!b)return;box=null;drag=null;document.documentElement.classList.remove('rks-open');if(now){b.remove();return;}b.classList.remove('on');setTimeout(()=>b.remove(),360);}
  addEventListener('keydown',e=>{if(box&&e.key==='Escape')close();});
  addEventListener('message',e=>{const d=e.data||{};if(d.type==='OCHERKI_STRUCTURE_STATE'&&box&&!drag)setTimeout(draw,0);});

  // ——— carrying
  function down(e){if(e.button!==0)return;const img=e.target.closest('.rks-p img'),card=e.target.closest('.rks-c');if(!card)return;
    const d={x0:e.clientX,y0:e.clientY,card,img,moved:false,uid:card.dataset.u};if(!img&&card.classList.contains('lock'))return;
    drag=d;e.preventDefault();
    const mv=ev=>{if(drag!==d)return;if(!d.moved){if(Math.hypot(ev.clientX-d.x0,ev.clientY-d.y0)<6)return;d.moved=true;start(d);}move(d,ev);};
    const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(drag!==d)return;if(d.moved)drop(d,ev);drag=null;};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);}
  function start(d){const r=(d.img||d.card).getBoundingClientRect();d.dx=d.x0-r.left;d.dy=d.y0-r.top;
    if(d.img){d.fly=document.createElement('img');d.fly.className='rks-flyph';d.fly.src=d.img.src;d.img.style.opacity='.3';}
    else{d.fly=d.card.cloneNode(true);d.fly.classList.add('rks-fly');Object.assign(d.fly.style,{width:r.width+'px',height:r.height+'px'});d.card.classList.add('away');}
    box.appendChild(d.fly);}
  function move(d,ev){Object.assign(d.fly.style,{left:(ev.clientX-d.dx)+'px',top:(ev.clientY-d.dy)+'px'});
    const cards=[...box.querySelectorAll('.rks-c')];
    if(d.img){cards.forEach(c=>c.classList.toggle('over',c!==d.card&&inside(c,ev)));return;}
    // where the sheet would lie: before the card whose middle is right of / below the pointer (never before the opening)
    const line=box.querySelector('.rks-line');let at=cards.length,ref=null;
    for(let i=0;i<cards.length;i++){const q=cards[i].getBoundingClientRect();const row=ev.clientY<q.bottom+13;if(row&&ev.clientY>=q.top-13&&ev.clientX<q.left+q.width/2){at=i;ref=q;break;}if(ev.clientY<q.top-13){at=i;ref=q;break;}}
    if(at===0){at=1;ref=null;}
    d.at=at;const prev=cards[at-1]?.getBoundingClientRect();const q=ref||prev;if(!q){line.style.display='none';return;}
    const x=ref?ref.left-15:prev.right+11;Object.assign(line.style,{display:'block',left:x+'px',top:q.top+'px',height:q.height+'px'});}
  const inside=(el,ev)=>{const q=el.getBoundingClientRect();return ev.clientX>=q.left&&ev.clientX<=q.right&&ev.clientY>=q.top&&ev.clientY<=q.bottom;};
  function drop(d,ev){box.querySelector('.rks-line').style.display='none';d.fly?.remove();d.card.classList.remove('away');if(d.img)d.img.style.opacity='';
    const cards=[...box.querySelectorAll('.rks-c')];cards.forEach(c=>c.classList.remove('over'));
    if(d.img){const to=cards.find(c=>c!==d.card&&inside(c,ev));if(!to)return;
      M()?.send?.({action:'movePhoto',fromPageUid:d.uid,toPageUid:to.dataset.u,photoId:d.img.dataset.ph});
      const strip=to.querySelector('.rks-p');strip.querySelector('em')?.remove();strip.appendChild(d.img);if(!d.card.querySelector('.rks-p img'))d.card.querySelector('.rks-p').innerHTML='<em>без фото</em>';
      tip('Фото перенесено на лист '+(cards.indexOf(to)+1));return;}
    const from=ids.indexOf(d.uid);let at=d.at??from;if(at>from)at--;if(at===from||at<1)return;
    const next=ids.slice();next.splice(from,1);next.splice(at,0,d.uid);ids=next;
    M()?.send?.({action:'reorderPages',sectionId:secId,ids:next});
    const g=box.querySelector('.rks-g');const el=d.card;el.remove();const ref=g.children[at]||null;g.insertBefore(el,ref);
    [...g.children].forEach((c,i)=>{const n=c.querySelector('.rks-n');const k=n.textContent.split('·').slice(1).join('·');n.textContent=(i+1)+' ·'+k;});
    tip('Лист теперь '+(at+1)+'-й');}
  window.OCHERKI_SOL={open,close,isOpen:()=>!!box};
})();
