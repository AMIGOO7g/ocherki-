(function(global){
  'use strict';
  const pack=global.OcherkiDesignPackLayout,renderer=()=>global.OcherkiBookRenderer;
  /* v325: a deep copy that shares the (unchangeable) strings: through JSON every photograph was written out and read back again */
  const clone=(v=>{const seen=new Map();const walk=v=>{if(!v||typeof v!=='object')return v;if(typeof v.toJSON==='function')return v.toJSON();if(Array.isArray(v)){const a=new Array(v.length);for(let i=0;i<v.length;i++){const x=walk(v[i]);a[i]=x===undefined||typeof x==='function'?null:x;}return a;}const o={};for(const k of Object.keys(v)){const x=walk(v[k]);if(x!==undefined&&typeof x!=='function')o[k]=x;}return o;};return walk(v);});
  const escape=value=>String(value??'').replace(/[&<>"'\r]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','\r':'&#13;'}[c]));
  const image=(source,index=0)=>{const p=source?.photos?.[index];return String(p?.src||p?.dataUrl||p?.dataURL||p?.url||p?.preview||p?.objectUrl||'');};
  // The caption under a photo: its own caption, or who is on it, then year and place.
  const caption=(source,index=0)=>{const p=source?.photos?.[index]||{};if(p.noCaption===true)return '';return [String(p.caption||'').trim()||String(p.people||'').trim(),p.year,p.place].filter(Boolean).join(' · ');};
  const accentWords=value=>[...new Intl.Segmenter('ru',{granularity:'word'}).segment(String(value||''))].filter(item=>item.isWordLike).map(item=>item.segment);
  const compactAccent=(value,fallback,attempt=0,minimum=1)=>{
    const words=accentWords(value).length?accentWords(value):accentWords(fallback);
    if(words.length<minimum)return '';
    const sizes=[6,4,3,2,1].filter(size=>size>=minimum),size=Math.min(words.length,sizes[Math.min(attempt,sizes.length-1)]);
    return words.slice(0,size).join(' ');
  };
  const ctxFallback=(photo,source)=>{
    const value=String(photo?.ctxHandwrittenNote||source?.ctxHandwrittenNote||source?.importantLine||photo?.caption||photo?.story||source?.episode||source?.title||'Семейная память').trim();
    const words=[...new Intl.Segmenter('ru',{granularity:'word'}).segment(value)].filter(item=>item.isWordLike).map(item=>item.segment);
    return words.slice(0,Math.min(8,Math.max(1,words.length))).join(' ')||'Семейная память';
  };
  function context(page,meta){return {esc:escape,image,caption,meta:{...meta,...page.meta},inferMeta:source=>source?.inferred||{},quoteFrom:source=>source?.quote||''};}
  function renderPage(page,side='right',meta={}){
    let html=renderer().renderPage(page.nativeFlow?{...page,text:'М',nativeFlow:undefined,measuredFlow:undefined}:page,side,context(page,meta));
    if(page.nativeFlow){
      const flow=page.nativeFlow,template=document.createElement('template');template.innerHTML=html;
      const article=template.content.firstElementChild,old=article.querySelector(flow.selector);
      if(!old)throw Error(`В ${page.master} отсутствует текстовая зона.`);
      const box=old.tagName==='P'?document.createElement('div'):old;if(box!==old)old.replaceWith(box);
      box.setAttribute('data-native-copy','');box.style.setProperty('--native-height',`${flow.height}px`);box.style.setProperty('--native-columns',String(flow.columns));box.style.setProperty('--native-gap',`${flow.gap}px`);box.innerHTML='';
      for(const text of flow.cells){const cell=document.createElement('div'),p=document.createElement('p');cell.setAttribute('data-native-cell','');p.setAttribute('data-source-stream','');for(const [k,v]of Object.entries(flow.font))p.style.setProperty(k,v,'important');p.innerHTML=renderer().sourceMarkup(text,[],[],true);cell.appendChild(p);box.appendChild(cell);}
      for(let p=box.parentElement;p&&p!==article;p=p.parentElement)p.setAttribute('data-native-ancestor','');
      article.classList.add('dpk-native-paginated');html=article.outerHTML;
    }
    if(page.footnoteMarks?.length)html=withFootnoteMarks(html,page.footnoteMarks);
    return page.darkPaper?html.replace('class="dpk-page ','class="dpk-page dpk-dark '):html;
  }
  // A footnote's number goes in as an empty mark right after its word; the
  // digit is drawn by CSS, so the text read back from the page is unchanged.
  function withFootnoteMarks(html,marks){
    const template=document.createElement('template');template.innerHTML=html;
    const streams=[...template.content.querySelectorAll('[data-source-stream]')];if(!streams.length)return html;
    const pending=[...marks].sort((a,b)=>a.at-b.at);let offset=0;
    for(const stream of streams){
      const walker=document.createTreeWalker(stream,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
      for(const node of nodes){
        const length=node.nodeValue.length;
        const inside=[];while(pending.length&&pending[0].at>offset&&pending[0].at<=offset+length)inside.push(pending.shift());
        // from the last to the first, so each split leaves the earlier places where they were
        for(const mark of inside.reverse()){
          const local=mark.at-offset,tail=local<node.nodeValue.length?node.splitText(local):null;
          const sup=document.createElement('span');sup.className='dpk-fn';sup.dataset.fn=String(mark.n);sup.setAttribute('aria-label',`примечание ${mark.n}`);
          node.parentNode.insertBefore(sup,tail||node.nextSibling);
        }
        offset+=length;
      }
    }
    return template.innerHTML;
  }
  // v249 — a measured page is remembered: a page measured before with the same words, the same composition, the same side, the
  // same format and the same chapter's name comes back from memory exactly as it was measured (every field the measuring set on
  // it). Only what changed is measured again — a book of forty chapters was measured whole (twenty seconds) at every change.
  const PCACHE=new Map(),ACACHE=new Map();let PSEQ=0;
  // v250 — the measured pages are kept between visits too (IndexedDB, one copy for this version of the engine): the first book
  // after opening the constructor came out of twenty seconds of measuring. A page measured before the fonts came is never kept.
  // v251: what the kept measures belong to is the measuring itself (the pack's page drawing and splitting, this engine, the pack's
  // styles) — not the constructor's version: every new version measured the whole book again at the first «Так ляжет» (ten seconds)
  const hashStr=t=>{let h=2166136261>>>0;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h.toString(36)+':'+t.length;};
  let PSIG='',PLOADED=null;
  const measureSig=()=>{if(PSIG)return PSIG;let t='';try{const R=renderer();t+=String(R.paginateText)+String(R.renderPage)+String(measurePage)+String(createSession)+String(build);
      for(const sh of document.styleSheets){if(!/design-pack-01\.css|fonts\.css/.test(sh.href||''))continue;try{for(const r of sh.cssRules)t+=r.cssText;}catch(_){}}}catch(_){}
    PSIG=hashStr(t);return PSIG;};
  const mergeLoaded=()=>{const rec=PLOADED;if(!rec||!PSIG)return;PLOADED=null;if(rec.sig===PSIG&&rec.map instanceof Map)for(const [k,v] of rec.map)if(!PCACHE.has(k))PCACHE.set(k,v);};
  const pdb=()=>new Promise((ok,no)=>{try{const r=indexedDB.open('ocherki-measured-pages',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}catch(e){no(e);}});
  try{if(typeof indexedDB!=='undefined')pdb().then(db=>{const q=db.transaction('c').objectStore('c').get('pages');q.onsuccess=()=>{PLOADED=q.result||null;mergeLoaded();db.close();};q.onerror=()=>db.close();}).catch(()=>{});}catch(_){}
  let pSaveT=0;globalThis.__ocPageCacheSize=()=>PCACHE.size;globalThis.__ocPageCacheHas=k=>PCACHE.has(k);
  const persistSoon=()=>{if(typeof indexedDB==='undefined')return;clearTimeout(pSaveT);pSaveT=setTimeout(()=>{(globalThis.requestIdleCallback||(f=>setTimeout(f,0)))(()=>{
    pdb().then(db=>{try{const tx=db.transaction('c','readwrite'),st=tx.objectStore('c');st.clear();st.put({sig:measureSig(),map:PCACHE},'pages');tx.oncomplete=tx.onerror=()=>db.close();}catch(_){db.close();}}).catch(()=>{});},{timeout:8000});},6000);};
  // v251: the page's running id (d01_page_N) is left out — a page added early in the book renumbered every page after it, and the
  // whole book was measured again (twenty seconds and more: «страница не отвечает»); the measuring never reads it
  const pageKey=page=>{const src=page.source||{};return JSON.stringify(page,(k,v)=>k==='source'||k==='measuredFlow'||k==='id'?undefined:v)+'§'+JSON.stringify({t:src.title,e:src.episode,i:src.inferred,g:(src.segments||[]).length});};
  function measurePage(page,source,host,render,side,metaKey){
    /* v350: the safe and the tolerant layouts (the second and third tries when a page does not fit) are remembered too, each under
       its own mark — they measured the whole book anew every time: a book of 300 pages stood still for fifteen seconds at each change */
    if(globalThis.OCHERKI_NO_PAGE_CACHE||(document.fonts&&document.fonts.status!=='loaded'))return renderer().paginateText(page,source,host,render,side);
    const modeKey=(globalThis.OCHERKI_SAFE_LAYOUT?'S':'')+(globalThis.OCHERKI_TOLERANT_LAYOUT?'T':'');
    if(!PSIG){measureSig();mergeLoaded();}
    let key='';try{key=modeKey+'|'+metaKey+'|'+side+'|'+host.style.width+'x'+host.style.height+'|'+String(source)+'|'+pageKey(page);}catch(_){key='';}
    const hit=key&&PCACHE.get(key);
    if(hit){for(const k of hit.del)delete page[k];for(const [k,v] of hit.set)page[k]=structuredClone(v);
      if(hit.err){const e=new Error(hit.err.message);e.name=hit.err.name;Object.assign(e,structuredClone(hit.err.props||{}));throw e;}
      const r=structuredClone(hit.result);r.measuredFlow=page.measuredFlow;return r;}
    if(globalThis.__OC_PCDEBUG)globalThis.__OC_PCDEBUG.push(key);
    // v251: a page that does not fit throws — the director tries a page that way (a line fewer, a line more) on every layout; the
    // throw is remembered too (it was measured again at every layout: forty-five pages, a second and a half), with what it changed
    const before={...page};
    /* v350: what the measuring changed inside the page's own lists and objects is remembered too (only a changed field itself was:
       the tolerant layout writes into them, and a remembered page came back without it — the book laid out two spreads shorter) */
    const J=v=>{try{return JSON.stringify(v);}catch(_){return '';}};const beforeJ={};if(modeKey)for(const k of Object.keys(page))if(page[k]&&typeof page[k]==='object')beforeJ[k]=J(page[k]);
    const keep=(extra)=>{if(!key)return;try{const set=[];for(const k of Object.keys(page))if(page[k]!==before[k]||(k in beforeJ&&J(page[k])!==beforeJ[k]))set.push([k,structuredClone(page[k])]);
      const del=Object.keys(before).filter(k=>!(k in page));if(PCACHE.size>6000)PCACHE.clear();PCACHE.set(key,Object.assign({set,del},extra()));persistSoon();}catch(_){}};
    let result;
    try{result=renderer().paginateText(page,source,host,render,side);}
    catch(err){keep(()=>{const props={};for(const k of Object.keys(err||{}))props[k]=err[k];return {err:{message:String(err?.message||err),name:String(err?.name||'Error'),props:structuredClone(props)}};});throw err;}
    keep(()=>{const r={...result};delete r.measuredFlow;return {result:structuredClone(r)};});
    return result;}
  function createSession(meta={}){
    const size=pack.formats[meta.format||'square'];if(!size)throw Error('Неизвестный формат страницы.');
    const [width,height]=size,host=document.createElement('div');
    // v249: the measuring place is closed off from the page around it (contain:strict): a measure lays out only this page, not the
    // whole constructor — a book of forty chapters was laid out in twenty seconds, the page frozen meanwhile
    host.style.cssText=`position:fixed;left:-30000px;top:0;width:${width}px;height:${height}px;visibility:hidden;pointer-events:none;contain:strict;--book-page-w:${width}px;--book-page-h:${height}px`;
    document.body.appendChild(host);
    const warnings=[],pending=[],pendingKeys=new Set(),render=(p,s)=>renderPage(p,s,meta);
    let metaKey='';try{metaKey=JSON.stringify(meta,(k,v)=>typeof v==='function'?undefined:(Array.isArray(v)&&v.length>80)?v.length:v);}catch(_){metaKey="u"+(++PSEQ);}
    function textPage(page,source,side){
      const original={...page};let candidate={...original};const removed=new Set(),automaticRetries={quote:0,important:0,margin:0},triedAccents={};let automaticMarginForced=false;
      const automaticRequested={
        quote:original.autoInlineQuote??!original.inlineQuote,
        important:original.autoImportant??!original.importantLine,
        margin:original.autoMarginNote??!original.marginNote
      };
      for(;;){
        try{
          const result=measurePage(candidate,source,host,render,side,metaKey);Object.assign(page,candidate);
          if(original.balanceTrial)return result;
          for(const [kind,overflow]of Object.entries(candidate.measuredFlow?.accentOverflow||{}))if(overflow)warnings.push({code:'ACCENT_DOM_OVERFLOW',template:candidate.master,kind,text:kind==='quote'?candidate.inlineQuote:kind==='margin'?candidate.marginNote:candidate.importantLine,automatic:false,reason:kind==='margin'?'Заметка слишком длинная для этой области. Сократите текст.':'Редакционная вставка не помещается в измеренную область.',fallback:kind==='margin'?'user-must-shorten':'highlighted-without-reflow'});
          return result;
        }
        catch(error){
          // A balancing trial only measures; it must not defer accents or warn.
          if(original.balanceTrial)throw error;
          // Last safety net: a page whose decoration (handwritten line,
          // quote, note) cannot be set is typeset as plain prose rather than
          // stopping the whole book.
          if(error.code!=='ACCENT_UNFIT'){
            if(candidate.rhythm&&candidate.rhythm!=='plain'&&!removed.has('__plain')){
              removed.add('__plain');
              warnings.push({code:'PAGE_PLAIN_FALLBACK',template:original.master,kind:candidate.rhythm,text:'',automatic:true,reason:error.message,fallback:'plain-text-page'});
              candidate={...original,requestedMaster:original.master,master:pack.textMasters.plain,rhythm:'plain',inlineQuote:'',importantLine:'',marginNote:'',autoInlineQuote:false,autoImportant:false,autoMarginNote:false,measuredFlow:undefined};
              continue;
            }
            throw error;
          }
          const field={quote:'inlineQuote',important:'importantLine',margin:'marginNote'}[error.kind];
          const autoField={quote:'autoInlineQuote',important:'autoImportant',margin:'autoMarginNote'}[error.kind];
          const isAutomatic=Boolean(error.automatic||automaticRequested[error.kind]);
          if(isAutomatic&&field&&automaticRetries[error.kind]<5){
            const attempt=automaticRetries[error.kind]++;
            // A quote or margin note that does not fit is replaced by another
            // complete, shorter phrase of the same page — never by its first
            // few words. Handwritten lines keep the word-span fallback.
            const tried=triedAccents[error.kind]||(triedAccents[error.kind]=new Set());tried.add(String(error.text||''));
            const phrases=['quote','margin'].includes(error.kind)&&typeof renderer().editorialPhrases==='function'?renderer().editorialPhrases(String(source).slice(0,2400)):[];
            const whole=phrases.map(item=>item.text).find(text=>!tried.has(text)&&text.length<String(error.text||'').length&&text.length>=12);
            const shortened=whole||compactAccent(error.text,source,attempt,error.kind==='margin'?3:error.kind==='important'?3:1);
            if(shortened){
              candidate={...candidate,[field]:shortened,[autoField]:false,accentAutoKinds:{...(candidate.accentAutoKinds||{}),[error.kind]:true},measuredFlow:undefined};
              warnings.push({code:'ACCENT_AUTO_RETRY',template:original.master,kind:error.kind,text:shortened,automatic:true,reason:error.message,fallback:'shorter-measured-accent'});
              continue;
            }
          }
          if(isAutomatic&&error.kind==='margin'&&!automaticMarginForced){
            automaticMarginForced=true;
            const forced=compactAccent(original.marginNote||source,source,4,3)||'Семейная память';
            warnings.push({code:'ACCENT_AUTO_MARGIN_FORCED',template:original.master,kind:'margin',text:forced,automatic:true,reason:error.message,fallback:'safe-two-line-margin'});
            candidate={...candidate,marginNote:forced,autoMarginNote:false,accentAutoKinds:{...(candidate.accentAutoKinds||{}),margin:true},allowSafeMarginAudit:true,forceMarginPlacement:true,measuredFlow:undefined};
            continue;
          }
          if(isAutomatic&&error.kind==='margin'&&automaticMarginForced){
            const safeNote=compactAccent(candidate.marginNote||original.marginNote||source,source,4,3)||'Семейная память';
            const plain={...candidate,master:pack.textMasters.plain,rhythm:'plain',marginNote:'',autoMarginNote:false,allowSafeMarginAudit:false,forceMarginPlacement:false,measuredFlow:undefined};
            const result=measurePage(plain,source,host,render,side,metaKey);
            const geometry=plain.measuredFlow.geometry||{},height=Number(geometry.height)||810;
            plain.measuredFlow.mode=original.rhythm;
            plain.measuredFlow.noteLines=1;
            plain.measuredFlow.accentOverflow={...(plain.measuredFlow.accentOverflow||{}),margin:false};
            const noteLength=Math.max(1,Math.round((height-86)*.8));
            Object.assign(plain.measuredFlow.geometry,{'note-length':noteLength,'note-depth':64,'note-footer-gap':30,'note-inset':side==='left'?Math.max(28,height-58-noteLength):28});
            candidate={...candidate,master:original.master,rhythm:original.rhythm,marginNote:safeNote,autoMarginNote:false,accentAutoKinds:{...(candidate.accentAutoKinds||{}),margin:true},allowSafeMarginAudit:true,forceMarginPlacement:true,measuredFlow:plain.measuredFlow};
            result.measuredFlow=plain.measuredFlow;
            Object.assign(page,candidate);
            warnings.push({code:'ACCENT_AUTO_MARGIN_RECOVERED',template:original.master,kind:'margin',text:safeNote,automatic:true,reason:error.message,fallback:'plain-measurement-with-safe-margin-overlay'});
            return result;
          }
          if(isAutomatic){
            // An automatic accent is the engine's own suggestion. When no
            // fitting phrase exists the page is still typeset as plain prose
            // (recorded as a warning): a whole book never fails to build
            // because of a decoration nobody asked for.
            warnings.push({code:'ACCENT_AUTO_UNPLACED',template:original.master,kind:error.kind,text:error.text||'',automatic:true,reason:error.message,fallback:'plain-text-page'});
            candidate={...original,requestedMaster:original.master,master:pack.textMasters.plain,rhythm:'plain',inlineQuote:'',importantLine:'',marginNote:'',autoInlineQuote:false,autoImportant:false,autoMarginNote:false,measuredFlow:undefined};
            continue;
          }
          // The author's own margin note is always kept: when the measurement
          // finds it a hair too long it is placed the same way the book's
          // last-resort notes are, instead of disappearing from the page.
          if(error.kind==='margin'&&!candidate.forceMarginPlacement){
            warnings.push({code:'ACCENT_MANUAL_MARGIN_FORCED',template:original.master,kind:'margin',text:error.text||'',automatic:false,reason:error.message,fallback:'author-note-kept'});
            candidate={...candidate,allowSafeMarginAudit:true,forceMarginPlacement:true,measuredFlow:undefined};
            continue;
          }
          if(error.kind==='margin'){
            const authorNote=String(candidate.marginNote||original.marginNote||'');
            const plain={...candidate,master:pack.textMasters.plain,rhythm:'plain',marginNote:'',autoMarginNote:false,allowSafeMarginAudit:false,forceMarginPlacement:false,measuredFlow:undefined};
            const result=measurePage(plain,source,host,render,side,metaKey);
            const geometry=plain.measuredFlow.geometry||{},height=Number(geometry.height)||810;
            plain.measuredFlow.mode=original.rhythm;plain.measuredFlow.noteLines=2;
            plain.measuredFlow.accentOverflow={...(plain.measuredFlow.accentOverflow||{}),margin:false};
            const noteLength=Math.max(1,Math.round((height-86)*.8));
            Object.assign(plain.measuredFlow.geometry,{'note-length':noteLength,'note-depth':64,'note-footer-gap':30,'note-inset':side==='left'?Math.max(28,height-58-noteLength):28});
            candidate={...candidate,master:original.master,rhythm:original.rhythm,marginNote:authorNote,autoMarginNote:false,allowSafeMarginAudit:true,forceMarginPlacement:true,measuredFlow:plain.measuredFlow};
            result.measuredFlow=plain.measuredFlow;Object.assign(page,candidate);
            warnings.push({code:'ACCENT_MANUAL_MARGIN_KEPT',template:original.master,kind:'margin',text:authorNote,automatic:false,reason:error.message,fallback:'plain-measurement-with-author-note'});
            return result;
          }
          if(error.kind==='margin'||error.kind==='quote'){
            // An author's note or quote that does not fit two lines never
            // stops the book: the page is set without it and the author is
            // told which text to shorten.
            const message=error.kind==='margin'
              ?'Заметка на поле не помещается в две строки — страница собрана без неё. Сократите заметку.'
              :'Цитата не помещается в две строки — страница собрана без неё. Сократите цитату.';
            warnings.push({code:'ACCENT_UNFIT',template:original.master,kind:error.kind,text:error.text||'',automatic:false,reason:message,fallback:'plain-text-page'});
            candidate={...original,requestedMaster:original.master,master:pack.textMasters.plain,rhythm:'plain',inlineQuote:'',importantLine:'',marginNote:'',autoInlineQuote:false,autoImportant:false,autoMarginNote:false,measuredFlow:undefined};
            continue;
          }
          if(removed.has(error.kind))throw error;
          removed.add(error.kind);
          const warning={code:error.code,template:original.master,kind:error.kind,text:error.text,automatic:false,reason:error.message,fallback:'pending-whole-object'};
          const key=JSON.stringify([original.source?.uid,original.editorialOverrideKey,error.kind,error.text]);
          if(!pendingKeys.has(key)){warnings.push(warning);pendingKeys.add(key);pending.push({warning,page:original});}
          const hasMargin=['margin','important-margin'].includes(original.rhythm)&&!removed.has('margin');
          const rhythm=hasMargin?'margin':'plain';
          candidate={...original,requestedMaster:original.master,master:pack.textMasters[rhythm],rhythm,measuredFlow:undefined};
        }
      }
    }
    function nativePage(page,source,side,selector){
      host.innerHTML=renderer().renderPage({...page,text:'М'},side,context(page,meta));
      const article=host.firstElementChild,slot=article.querySelector(selector);
      const unfit=message=>Object.assign(new Error(message),{code:'NATIVE_ZONE_UNFIT'});
      if(!slot)throw unfit(`Текстовая зона ${selector} не найдена.`);
      const copy=slot.tagName==='P'?slot:slot.querySelector('p');if(!copy)throw unfit('У текстовой зоны нет наборного элемента.');
      const style=getComputedStyle(copy),slotStyle=getComputedStyle(slot);
      const box=slot.getBoundingClientRect(),pageBox=article.getBoundingClientRect(),parentBox=slot.parentElement.getBoundingClientRect();
      const folio=article.querySelector('.dpk-folio')?.getBoundingClientRect(),leading=parseFloat(style.lineHeight);
      const bottom=Math.min(folio?folio.top-leading:pageBox.bottom-leading,slot.tagName==='P'?parentBox.bottom:box.bottom);
      const available=Math.floor((bottom-box.top)/leading)*leading;
      if(!(available>=leading&&box.width>0))throw unfit('Композиция не оставляет места для целой строки.');
      const font={};for(const k of ['font-family','font-size','font-style','font-weight','line-height','letter-spacing','word-spacing','color','text-align'])font[k]=style.getPropertyValue(k);
      const columns=Math.max(1,parseInt(slotStyle.columnCount)||1),gap=parseFloat(slotStyle.columnGap)||0;
      page.nativeFlow={selector,height:available,columns,gap,font,cells:Array.from({length:columns},()=>''),maximal:[]};
      host.innerHTML=render(page,side);let rest=source;
      [...host.querySelectorAll('[data-native-cell] p')].forEach((p,i)=>{const part=renderer().splitRenderedText(p,rest);page.nativeFlow.cells[i]=part.head;page.nativeFlow.maximal[i]=part.maximumConfirmed;rest=part.tail;});
      const head=page.nativeFlow.cells.join('');if(!head&&source)throw unfit('Текст не поместился в выбранную композицию.');
      if(head+rest!==source)throw Error('Нарушена сохранность текста.');
      page.text=head;page.sourceText=head;return {head,tail:rest};
    }
    function deferredPages(){
      const pages=[];
      for(const {warning,page:original}of pending){
        const quote=warning.kind==='quote',rhythm=quote?'inline-quote':'important';
        const page={kind:'text',layout:'prose-dense',master:pack.textMasters[rhythm],rhythm,title:original.title,episode:original.episode,source:original.source,text:'',sourceText:'',accentFallbackZone:'column',importantLine:quote?'':warning.text,inlineQuote:quote?warning.text:'',autoImportant:false,autoInlineQuote:false};
        try{measurePage(page,'',host,render,'left',metaKey);pages.push(page);warning.fallback='relocated-whole-object';}
        catch(error){if(error.code!=='ACCENT_UNFIT')throw error;warning.fallback='unplaced-object';warning.reason=error.message;}
      }
      return pages;
    }
    return {host,render,warnings,textPage,nativePage,deferredPages,dispose:()=>host.remove()};
  }
  function makeText(source,rhythm){return {kind:'text',layout:'prose-dense',master:pack.textMasters[rhythm],rhythm,title:source.title,episode:source.episode,source,importantLine:source.importantLine||'',inlineQuote:source.inlineQuote||source.quote||'',marginNote:source.marginNote||'',autoImportant:!source.importantLine,autoInlineQuote:!(source.inlineQuote||source.quote),autoMarginNote:!source.marginNote};}
  // Execute an explicitly selected existing composition. This is not a Director:
  // no content scoring, random selection or new editorial policies are introduced.
  function compose(structure,meta,session){
    const sections=(structure.sections||[]).filter(s=>s.included!==false&&s.type==='chapter');
    const cards=sections.flatMap(s=>(s.pages||[]).filter(p=>p.included!==false));
    const raw=cards.map(p=>String(p.text??'')).join(''),photos=cards.flatMap(p=>p.photos||[]);
    const source={...cards[0],title:sections[0]?.title||'Тестовый текст',photos};
    const selected=pack.compositions.find(c=>c.id===meta.composition);if(!selected)throw Error('Неизвестная композиция.');
    const spreads=[];let rest=raw,cursor=0,rhythmIndex=0;
    const putText=(side,rhythm)=>{if(!rest)return null;const page=makeText(source,rhythm||pack.rhythm[rhythmIndex++%pack.rhythm.length]);const part=session.textPage(page,rest,side);page.text=part.head;page.sourceText=part.head;rest=part.tail;return page;};
    while(rest||cursor<photos.length){
      const before=rest,photoStart=cursor;let left=null,right=null,spreadMaster='D01-SPREAD-LAYOUT';
      if(cursor<photos.length){
        const spec=selected.photos?selected:pack.compositions.find(c=>c.id==='photo'),indexes=[];
        while(cursor<photos.length&&indexes.length<spec.photos)indexes.push(cursor++);
        left={kind:spec.kind,layout:spec.layout,master:spec.master,source,photoIndex:indexes[0],photoIndices:indexes,text:'',title:source.title};
        if(spec.pair==='ctx'){
          const photo=source.photos?.[indexes[0]]||{},ratio=Number(photo.width)>0&&Number(photo.height)>0?Number(photo.width)/Number(photo.height):1;
          left.ctxState=String(photo.ctxState||(ratio<.82?'V':ratio>1.22?'H':'S')).toUpperCase();
          left.mainPhotoAssetId=String(photo.id||image(source,indexes[0])||`photo-${indexes[0]}`);
          const secondaryIndex=indexes.find(index=>index!==indexes[0]&&image(source,index)&&image(source,index)!==image(source,indexes[0])&&String(source.photos?.[index]?.id||image(source,index)||`photo-${index}`)!==left.mainPhotoAssetId);
          left.secondaryPhotoIndex=Number.isFinite(secondaryIndex)?secondaryIndex:null;
          left.secondaryPhotoAssetId=Number.isFinite(secondaryIndex)?String(source.photos?.[secondaryIndex]?.id||image(source,secondaryIndex)||`photo-${secondaryIndex}`):null;
          left.ctxAccentType=Number.isFinite(secondaryIndex)?'secondary-photo':'handwritten-note';
          if(!Number.isFinite(secondaryIndex)){left.ctxHandwrittenNote=ctxFallback(photo,source);left.editorialAccentEditable=true;left.editorialOverrideKey=`ctx-handwritten:${photo.id||indexes[0]}`;left.editorialSourcePageUid=source.uid||source.id||'';session.warnings.push({code:'CTX_SECONDARY_PHOTO_UNAVAILABLE',photoIndex:indexes[0],reason:'Нет второй отличающейся фотографии.',fallback:'handwritten-note'});}
          right=left;left=putText('left','plain');
        }
        if(spec.pair==='dark-fade'){
          const photo=source.photos?.[indexes[0]]||{},ratio=Number(photo.width)>0&&Number(photo.height)>0?Number(photo.width)/Number(photo.height):1;
          left.darkFadeState=String(photo.darkFadeState||(ratio<.82?'V':ratio>1.22?'H':'S')).toUpperCase();left.darkFadeSide='left';
          right={...left,darkFadeSide:'right'};
          spreadMaster='D01-SPREAD-DARK-FADE-2.2';
        }
        if(spec.pair==='panorama'){left.panoramaSide='left';right={...left,panoramaSide:'right',hideCaption:true};}
        if(spec.pair==='rail'){left.railSide='right';right={...left,kind:'photo-rail-text',layout:'photo-rail-text',railSide:'right'};}
        if(spec.pair==='document')right={...left,kind:'document-comment',layout:'document-comment',master:'D01-DOCUMENT-COMMENT'};
        const fill=(page,side,selector)=>{if(!rest)return;try{rest=session.nativePage(page,rest,side,selector).tail;}catch(error){if(error.code!=='NATIVE_ZONE_UNFIT')throw error;session.warnings.push({code:error.code,template:page.master,reason:error.message,fallback:'text-on-following-page'});delete page.nativeFlow;page.text='';delete page.sourceText;}};
        if(spec.slot)fill(left,'left',spec.slot);
        if(spec.pair==='rail')fill(right,'right','.dpk-photo-rail-copy .dpk-columns');
        if(spec.pair==='document')fill(right,'right','.dpk-document-transcript > p');
        if(!right){right=putText('right',spec.dark?'plain':undefined);if(spec.dark&&right)right.darkPaper=true;}
      }else{const rhythm=selected.photos||selected.id==='cycle'?undefined:selected.id;left=putText('left',rhythm);right=putText('right',rhythm);}
      if(before===rest&&photoStart===cursor)throw Error('Раскладка не продвинулась.');
      if(left||right)spreads.push({master:spreadMaster,left,right,remainingText:rest.length,usedPhotos:cursor});
    }
    const pages=spreads.flatMap(s=>[s.left,s.right].filter(Boolean));
    if(pages.map(p=>p.sourceText||'').join('')!==raw)throw Error('Исходный текст не совпадает с итоговыми страницами.');
    return {ready:Boolean(pages.length),spreads,pages,meta,sourceText:raw,photoCount:photos.length,usedPhotos:cursor,pagination:'layout-dom-v2'};
  }
  function auditPage(article,page){
    if(page.measuredFlow)return renderer().auditMeasuredPage(article,page);
    if(!page.nativeFlow)return {status:'pass',violations:[]};
    const violations=[],actual=[...article.querySelectorAll('[data-source-stream]')].map(p=>p.textContent).join('');
    if(actual!==page.sourceText)violations.push({rule:'rendered-source-mismatch'});
    for(const cell of article.querySelectorAll('[data-native-cell]')){const box=cell.getBoundingClientRect(),p=cell.querySelector('p'),range=document.createRange();range.selectNodeContents(p);for(const r of range.getClientRects())if(r.top<box.top-.5||r.bottom>box.bottom+.5||r.left<box.left-.5||r.right>box.right+.5)violations.push({rule:'line-outside-column'});}
    return {status:violations.length?'fail':'pass',violations};
  }
  function geometrySignature(result){
    return (result?.spreads||[]).map(spread=>({
      master:spread.master,
      pages:['left','right'].map(side=>{
        const page=spread[side];if(!page)return null;
        return {side,master:page.master,photoIndex:Number.isFinite(Number(page.photoIndex))?Number(page.photoIndex):null,secondaryPhotoIndex:Number.isFinite(Number(page.secondaryPhotoIndex))?Number(page.secondaryPhotoIndex):null,mainPhotoAssetId:page.mainPhotoAssetId||null,secondaryPhotoAssetId:page.secondaryPhotoAssetId||null,ctxState:page.ctxState||null,ctxAccentType:page.ctxAccentType||null,ctxHandwrittenNote:page.ctxHandwrittenNote||'',darkFadeState:page.darkFadeState||null,darkFadeSide:page.darkFadeSide||null,quote:page.inlineQuote||'',quoteBand:page.measuredFlow?.geometry?.['quote-band']||null,important:page.importantLine||'',margin:page.marginNote||'',noteLines:page.measuredFlow?.noteLines||null,accentZone:page.accentZone||null,cells:page.measuredFlow?.cells?.map(text=>text.length)||null,maximal:page.measuredFlow?.maximal||null,sourceRange:page.sourceRange||null};
      })
    }));
  }
  function build(structure,meta={}){
    const input=clone(structure),settings={...meta},session=createSession(settings);
    // A run of letters longer than a line (a link, keys pressed without
    // spaces) gets invisible break points, so no text can stop the book.
    const breakLong=t=>typeof t==='string'&&/[^\s\u200b]{24,}/u.test(t)?t.replace(/[^\s\u200b]{24,}/gu,w=>w.replace(/([^\s]{7})(?=[^\s])/gu,'$1\u200b')):t;
    (input?.sections||[]).forEach(sec=>(sec?.pages||[]).forEach(pg=>{if(!pg)return;pg.text=breakLong(pg.text);if(pg.semanticHtml&&/[^\s<>\u200b]{24,}/u.test(pg.semanticHtml))delete pg.semanticHtml;}));
    try{
      const result=settings.composition?compose(input,settings,session):global.OcherkiBookEngine.assemble(input,{...settings,textRhythmOnly:true,layoutDefinition:pack,paginateText:session.textPage});
      if(!result.ready)return result;
      let at=result.spreads.findIndex(s=>[s.left,s.right].some(p=>p&&['epilogue','thanks','sources','colophon','back-cover'].includes(p.kind)));if(at<0)at=result.spreads.length;
      // Deferred pages are measured as left pages; the right side is closed
      // with a blank page so the physical page order stays even/odd correct.
      for(const page of session.deferredPages())result.spreads.splice(at++,0,{master:'D01-SPREAD-EDITORIAL-FALLBACK',left:page,right:{kind:'blank',layout:'blank'}});
      // v300: the light page facing the pale photograph (text or a pause) carries a faint echo of it at the fold
      result.spreads.forEach(sp=>{if(sp?.master!=='D01-SPREAD-X-LIGHT-GRADIENT')return;const ph=sp.left?.bgPhoto,pg=sp.right;if(ph&&ph.tone==='light'&&pg&&!pg.bgPhoto&&pg.kind!=='blank'&&(!pg.source||pg.source===sp.left.source)){/* v303: the pale photograph runs across the whole spread, the text on both pages over it (the facing page stood muted with a blurred echo of it) */ph.span='spread';pg.bgPhoto={photoIndex:ph.photoIndex,tone:'light',span:'spread'};delete pg.echoPhoto;}});
      // A handwritten document transcript fills its ruled sheet; when it is
      // longer, it continues on further ruled sheets (measured, whole words).
      const handFits=(page,side)=>{if(typeof session.host.querySelector!=='function')return true;session.host.innerHTML=session.render(page,side);const hand=session.host.querySelector('.dpk-document-hand');if(!hand)return true;/* v289: the script's tall letters stand a little out of their lines — a line whose letters only overhang the last rule fits (its last rule stayed empty) */const lh=parseFloat(getComputedStyle(hand).lineHeight)||0,slack=page.handContinuation&&lh>0?Math.round(lh*.4):1;return hand.scrollHeight<=hand.clientHeight+slack;};
      for(let index=0;index<result.spreads.length;index++){
        const page=result.spreads[index].right;
        if(!page||page.kind!=='document-comment'||handFits(page,'right'))continue;
        const full=String(page.transcript||page.text||'').trim(),size=[22,34];
        if(handFits({...page,handSize:size},'right')){page.handSize=size;continue;}
        const tokens=full.split(/(\s+)/u),chunks=[];let start=0;
        while(start<tokens.length){
          const side=chunks.length%2===0?'right':'left',test=end=>handFits({...page,handChunk:tokens.slice(start,end).join('').trim(),handSize:size,handContinuation:chunks.length>0},side);
          let low=start+1,high=tokens.length;
          while(low<high){const middle=Math.ceil((low+high)/2);if(test(middle))low=middle;else high=middle-1;}
          chunks.push(tokens.slice(start,low).join('').trim());start=low;
        }
        Object.assign(page,{handChunk:chunks[0],handSize:size});
        // v289: a full sheet of the continuation spreads its lines to the sheet's foot — the rule a little wider (up to 8%), so the paper
        // under its last line is not a line's height left empty (whole lines only fit; what was left lay bare under the last one)
        const spread=(pg,side)=>{if(typeof session.host.querySelector!=='function')return pg;session.host.innerHTML=session.render(pg,side);const h=session.host.querySelector('.dpk-document-hand');
          if(!h)return pg;const lh=parseFloat(getComputedStyle(h).lineHeight)||size[1],top=h.getBoundingClientRect().top+(parseFloat(getComputedStyle(h).paddingTop)||0),r=document.createRange();r.selectNodeContents(h);const rows=new Set([...r.getClientRects()].filter(x=>x.height>0).map(x=>Math.floor((x.top+x.height/2-top)/lh)));if(!rows.size)return pg;const k=(h.clientHeight-(parseFloat(getComputedStyle(h).paddingTop)||0)-(parseFloat(getComputedStyle(h).paddingBottom)||0))/(rows.size*lh);return k>1.005?{...pg,handSize:[size[0],+(size[1]*Math.min(1.08,k*.996)).toFixed(2)]}:pg;};
        // v300: one grid of rules on every sheet of the document — no sheet's rule is widened (left and right lines stood at other heights)
        void spread;const sheet=(chunk,n)=>({...page,id:`${page.id}_sheet_${n}`,handChunk:chunk,handContinuation:true});
        const extra=[];
        for(let n=1;n<chunks.length;n+=2)extra.push({master:'D01-SPREAD-DOCUMENT-CONTINUATION',sectionId:result.spreads[index].sectionId,left:sheet(chunks[n],n),right:chunks[n+1]?sheet(chunks[n+1],n+1):{kind:'blank',layout:'blank'}});
        result.spreads.splice(index+1,0,...extra);index+=extra.length;
      }
      // v277: a letter written out in hand (a document without a scan) fills its sheet to the line over «Из семейного архива» and
      // goes on to the next sheet of the same letter — measured, whole words (it was cut beforehand by a count of letters and ran
      // past the sheet's foot)
      const letterFits=(page,side)=>{if(typeof session.host.querySelector!=='function')return true;session.host.innerHTML=session.render(page,side);
        const p=session.host.querySelector('.dpk-document-transcript>p');if(!p||!p.textContent.trim())return true;const r=document.createRange();r.selectNodeContents(p);
        // by whole lines of the paragraph (a script's tails reach below its line: measured by the letters, a last line that fits
        // was taken for one that does not)
        const cs=getComputedStyle(p),lh=parseFloat(cs.lineHeight)||34,pr=p.getBoundingClientRect(),top=pr.top+parseFloat(cs.paddingTop||0);
        const lines=new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round((x.top-top)/lh))).size;
        const bottom=top+lines*lh,src=session.host.querySelector('.dpk-document-source');
        const limit=src?src.getBoundingClientRect().top-2:session.host.getBoundingClientRect().bottom-60;return bottom<=limit+1;};
      const isLetter=page=>page&&page.kind==='document'&&page.layout==='document-letter'&&String(page.text||'').trim();
      const sameLetter=(a,b)=>!!a&&!!b&&(a.source===b.source||(!!a.source?.uid&&a.source?.uid===b.source?.uid)||(!!a.sourcePageUid&&a.sourcePageUid===b.sourcePageUid));
      for(let index=0;index<result.spreads.length;index++)for(const side of ['left','right']){
        const page=result.spreads[index][side];if(!isLetter(page))continue;
        // v285: a letter's page that has a ruled line left below its words takes the words of its continuation up to it (the last
        // line stood empty while the letter went on overleaf)
        if(letterFits(page,side)){let next=null,nside='';for(let j=index;j<result.spreads.length&&!next;j++)for(const s2 of ['left','right']){const q=result.spreads[j][s2];if(q!==page&&(j>index||s2==='right'&&side==='left')&&isLetter(q)&&sameLetter(q,page)){next=q;nside=s2;break;}}
          if(next){const tokens=String(next.text).split(/(\s+)/u),glue=/\n$/.test(page.text)?'':' ';let low=0,high=tokens.length;
            while(low<high){const middle=Math.ceil((low+high)/2);if(letterFits({...page,text:page.text+glue+tokens.slice(0,middle).join('').trim()},side))low=middle;else high=middle-1;}
            const take=tokens.slice(0,low).join('').trim();if(take){page.text=page.text+glue+take;next.text=tokens.slice(low).join('').trim();if(!next.text)Object.assign(next,{kind:'blank',layout:'blank',master:'D01-ENDPAPER'});}}
          continue;}
        const tokens=String(page.text).split(/(\s+)/u);let low=1,high=tokens.length;
        while(low<high){const middle=Math.ceil((low+high)/2);if(letterFits({...page,text:tokens.slice(0,middle).join('').trim()},side))low=middle;else high=middle-1;}
        const keep=tokens.slice(0,low).join('').trim(),rest=tokens.slice(low).join('').trim();if(!rest)continue;page.text=keep;
        let next=null;for(let j=index;j<result.spreads.length&&!next;j++)for(const s2 of ['left','right']){const q=result.spreads[j][s2];if(q!==page&&(j>index||s2==='right'&&side==='left')&&isLetter(q)&&sameLetter(q,page)){next=q;break;}}
        if(next){next.text=rest+(/\n$/.test(rest)?'':' ')+next.text;continue;}
        const base=String(page.title||'Архивный документ').replace(/ · продолжение$/,'');
        // v288: a letter's continuation goes on the right page of its own continuation spread when that page is still blank (each
        // further sheet of a long letter took a spread of its own, its right page left white)
        {const sp=result.spreads[index];if(side==='left'&&sp.master==='D01-SPREAD-DOCUMENT-CONTINUATION'&&sp.right&&sp.right.kind==='blank'){sp.right={...page,id:`${page.id||'letter'}_more_${index}r`,text:rest,title:`${base} · продолжение`,continuation:true};continue;}}
        result.spreads.splice(index+1,0,{master:'D01-SPREAD-DOCUMENT-CONTINUATION',sectionId:result.spreads[index].sectionId,left:{...page,id:`${page.id||'letter'}_more_${index}`,text:rest,title:`${base} · продолжение`,continuation:true},right:{kind:'blank',layout:'blank'}});
      }
      result.spreads.forEach((spread,index)=>{if(!spread.id)spread.id=`d01_spread_${index+1}`;});result.pages=result.spreads.flatMap(s=>[s.left,s.right].filter(Boolean));{let n=0;result.pages.forEach(p=>{p.pageNo=['cover','back-cover','paste'].includes(p.kind)?0:++n;});}
      const metrics=[];
      for(const spread of result.spreads)for(const side of ['left','right']){
        const page=spread[side];if(!page)continue;
        /* v381: a page that passed the check before, drawn exactly the same, is not drawn and checked again (every layout drew and
           measured all the book's pages anew — over a second for a book of thirty chapters, at every change of one word) */
        const markup=session.render(page,side);let ak='';try{if(!globalThis.OCHERKI_NO_PAGE_CACHE&&!(document.fonts&&document.fonts.status!=='loaded'))ak=measureSig()+'|'+(settings.format||'')+'|'+(globalThis.OCHERKI_SAFE_LAYOUT?'S':'')+(globalThis.OCHERKI_TOLERANT_LAYOUT?'T':'')+'|'+side+'|'+hashStr(markup)+'|'+hashStr(JSON.stringify(page.measuredFlow||page.nativeFlow||null));}catch(_){ak='';}
        let check;if(ak&&ACACHE.has(ak))check={status:'pass',violations:[]};else{session.host.innerHTML=markup;check=auditPage(session.host.firstElementChild,page);if(ak&&check.status==='pass'){if(ACACHE.size>8000)ACACHE.clear();ACACHE.set(ak,1);}}const cosmetic=['premature-column-break','unequal-working-bottom','unfilled-measured-cell'];
        // A margin note or an accent that no longer fits on this screen's
        // fonts is taken off the page (the text stays whole); the book still builds.
        const accentRule=r=>/^(note-|accent-)/.test(r);
        if(check.status!=='pass'&&check.violations.some(v=>accentRule(v.rule))&&check.violations.every(v=>accentRule(v.rule)||cosmetic.includes(v.rule))){
          const dropped=check.violations.map(v=>v.rule);
          if(dropped.some(r=>r.startsWith('note-'))){page.marginNote='';page.autoMarginNote=false;page.forceMarginPlacement=false;}
          session.host.innerHTML=session.render(page,side);check=auditPage(session.host.firstElementChild,page);
          session.warnings.push({code:'PAGE_ACCENT_DROPPED',page:page.pageNo,rules:dropped});
        }if(check.status!=='pass'&&globalThis.OCHERKI_TOLERANT_LAYOUT&&check.violations.every(v=>cosmetic.includes(v.rule))){session.warnings.push({code:'PAGE_COSMETIC',page:page.pageNo,rules:check.violations.map(v=>v.rule)});}else if(check.status!=='pass')throw Error(`Страница ${page.pageNo}: ${(globalThis.OcherkiBookRenderer?.ruleWords||(rules=>rules.join(', ')))(check.violations.map(v=>v.rule))}`);
        metrics.push({page:page.pageNo,master:page.master,geometry:page.measuredFlow?.geometry||page.nativeFlow&&{height:page.nativeFlow.height,columns:page.nativeFlow.columns,gap:page.nativeFlow.gap}});
      }
      result.layout={module:'OcherkiLayoutPagination',renderer:'OcherkiBookRenderer.renderPage',paginator:'OcherkiBookRenderer.paginateText',format:settings.format||'square',metrics,warnings:session.warnings,sourceInvariant:'exact',geometrySignature:geometrySignature(result)};return result;
    }finally{session.dispose();}
  }
  global.OcherkiLayoutPagination=Object.freeze({FORMATS:pack.formats,COMPOSITIONS:pack.compositions,build,renderPage,auditPage,createSession,geometrySignature,readyFonts:()=>renderer().readyFonts()});
})(window);
