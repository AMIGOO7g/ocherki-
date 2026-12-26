/* v307: screen copies of photographs. The book on the screen is laid out and turned with a copy of each photo about 1600 px on
   its long side; the originals go to print and to the PDF (OcScreen.fullParts takes them from the photo store). A copy is
   made once, in the page's free time, and kept in the browser (IndexedDB), so the next visit has it at once. */
(function(){
  if(window.OcScreen)return;
  const LONG=1600,Q=.86,MIN=900*1024;
  const keyOf=s=>s.length+':'+s.slice(30,94)+':'+s.slice(s.length>>1,(s.length>>1)+48)+':'+s.slice(-48);
  const byKey=new Map(),queue=[],queued=new Set();let busy=false,db=null;const tones=new Map();let toneT=0;
  const open=()=>db||(db=new Promise(res=>{try{const r=indexedDB.open('ocherki-screen',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(_){res(null);}}));
  const idbGet=k=>open().then(d=>d&&new Promise(res=>{try{const q=d.transaction('c').objectStore('c').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null);}catch(_){res(null);}}));
  const idbPut=(k,v)=>open().then(d=>{try{d&&d.transaction('c','readwrite').objectStore('c').put(v,k);}catch(_){}});
  const big=s=>typeof s==='string'&&s.length>MIN&&s.startsWith('data:image/');
  const clean=s=>s.replace(/#.*$/,'');
  /* v325: the original's file size and type read from its text (no decoding): the little copies of the Рукопись find the screen copy
     of the same photograph by them and are made from it (each 7000 px photo was decoded once more for every little copy) */
  const bodyOf=s=>{const c=s.indexOf(',');if(c<0)return '';let n=s.length-c-1,pad=s.endsWith('==')?2:s.endsWith('=')?1:0;return Math.floor(n*3/4)-pad+'|'+s.slice(5,s.indexOf(';'));};
  const copyByBody=new Map();
  /* v389: the copy is registered against its original's key and the original written to the photo store (it was held here in
     memory, copy → original, for the PDF: every original stayed in memory for good) */
  function set(k,full,copy){byKey.set(k,copy);try{window.OcherkiStore?.keep(full,copy).catch(()=>{});}catch(_){}try{copyByBody.set(bodyOf(full),copy);window.dispatchEvent(new Event('oc-copy'));}catch(_){}}
  async function make(full){
    const k=keyOf(full);
    const kept=await idbGet(k);if(kept){set(k,full,kept);return;}
    const blob=await (await fetch(clean(full))).blob();
    /* v325: the size from the file's head, one decoding already at the copy's size (the 7000 px photo was decoded twice) */
    let wh=await dims(blob),bmp;if(!wh){bmp=await createImageBitmap(blob);wh=[bmp.width,bmp.height];bmp.close?.();}const [w,h]=wh,s=Math.min(1,LONG/Math.max(w,h));
    if(s>=.8){byKey.set(k,null);return;}
    const W0=Math.round(w*s);bmp=await createImageBitmap(blob,{resizeWidth:W0,resizeQuality:'high',imageOrientation:'from-image'});const W=bmp.width,H=bmp.height;
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(bmp,0,0);bmp.close?.();
    const copy=c.toDataURL('image/jpeg',Q);c.width=c.height=0;set(k,full,copy);idbPut(k,copy);
  }
  const idle=f=>(window.requestIdleCallback||(g=>setTimeout(g,120)))(f,{timeout:1500});
  function pump(){if(busy||!queue.length)return;busy=true;const full=queue.shift();
    make(full).catch(()=>{try{byKey.set(keyOf(full),null);}catch(_){}}).finally(()=>{queued.delete(full);busy=false;if(queue.length)idle(pump);});}
  const OcScreen={
    get(src){if(!big(src))return null;const c=byKey.get(keyOf(src));return c||null;},
    /* v388: a copy kept from an earlier visit is taken from the browser's store at once, not in the page's free time (the book was
       laid out with the originals on every opening, before the copies came back: 700 MB of pictures in the Книга) */
    want(src){if(!big(src)||queued.has(src)||byKey.has(keyOf(src)))return;queued.add(src);const k=keyOf(src);
      idbGet(k).then(kept=>{if(kept){queued.delete(src);if(!byKey.has(k))set(k,src,kept);}else{queue.push(src);idle(pump);}});},
    scan(value){(function walk(v){if(typeof v==='string'){if(big(v))OcScreen.want(v);}else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')for(const x of Object.values(v))walk(x);})(value);},
    // a copy of a structure where each original photo stands as its screen copy (when one is ready)
    /* v325: walked as objects — a photo not yet copied stays the same string, shared, not copied (through JSON the whole book with
       its originals was written out as one text and read back on every laying out: two gigabytes for a moment, and the page fell) */
    swap(value){const seen=new Map();const walk=v=>{if(typeof v==='string'){if(big(v)){const c=OcScreen.get(v);if(c)return c;OcScreen.want(v);}return v;}
        if(!v||typeof v!=='object')return v;if(typeof v.toJSON==='function'&&!(v instanceof Date))v=v.toJSON();if(v instanceof Date)return v.toJSON();
        if(Array.isArray(v)){const a=new Array(v.length);for(let i=0;i<v.length;i++){const x=walk(v[i]);a[i]=x===undefined||typeof x==='function'||typeof x==='symbol'?null:x;}return a;}
        const o={};for(const k of Object.keys(v)){const x=walk(v[k]);if(x!==undefined&&typeof x!=='function'&&typeof x!=='symbol')o[k]=x;}return o;};
      return walk(value||{});},
    /* v389: the pages' HTML for print as a list of pieces, each screen copy replaced by its original from the photo store. Nothing is
       glued into one text here (each copy put back made the whole book's text again: two gigabytes for a moment, and the page stood
       for seconds) — the pieces go straight into the file sent to print */
    async fullParts(html){html=String(html||'');const S=window.OcherkiStore,parts=[];let at=0,i;
      while((i=html.indexOf('data:image/',at))>=0){const sc=html.indexOf(';base64,',i);if(sc<0||sc-i>40){parts.push(html.slice(at,i+11));at=i+11;continue;}
        let j=sc+8;const n=html.length;while(j<n){const c=html.charCodeAt(j);if(!(c>=65&&c<=90||c>=97&&c<=122||c>=48&&c<=57||c===43||c===47||c===61))break;j++;}
        const run=html.slice(i,j);parts.push(html.slice(at,i));parts.push(S?.isCopy?.(run)?await S.original(run):run);at=j;}
      parts.push(html.slice(at));return parts;},
    // the copy itself, made now when it is not ready (for a light copy of the book)
    async ensure(src){if(!big(src))return src;let c=OcScreen.get(src);if(!c){try{await make(src);}catch(_){}c=OcScreen.get(src);}return c||src;},
    // v308: a light copy of the book — every photo as a JPEG at most 1200 px long, sounds and films left out.
    // v319: photos written inside a text (an <img> in a sheet's HTML) are made small too; a photo the browser cannot read is
    // kept only when it is small, else it stands as a grey card of its size (the light copy is for checking, not for print).
    // long=64 makes the check file: the whole book with each photo as a tiny copy of itself (well under a megabyte)
    async lighten(value,long=1200,q=.8){const memo=new Map(),info={photos:0,dropped:0,unread:0};
      const grey=(w,h)=>{const c=document.createElement('canvas'),k=Math.min(1,long/Math.max(w||4,h||3));c.width=Math.max(1,Math.round((w||4)*k));c.height=Math.max(1,Math.round((h||3)*k));const g=c.getContext('2d');g.fillStyle='#b9ad9a';g.fillRect(0,0,c.width,c.height);const j=c.toDataURL('image/jpeg',.6);c.width=c.height=0;return j;};
      async function bitmap(blob){try{return await createImageBitmap(blob);}catch(_){}
        const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();return im;}catch(_){return null;}finally{setTimeout(()=>URL.revokeObjectURL(u),2000);}}
      async function small(src){if(memo.has(src))return memo.get(src);let out=src;
        try{const blob=await (await fetch(clean(src))).blob();const bmp=await bitmap(blob);
          if(!bmp){info.unread++;out=src.length>300*1024?grey(4,3):src;}
          else{const w=bmp.width||bmp.naturalWidth,h=bmp.height||bmp.naturalHeight,s=Math.min(1,long/Math.max(w,h));const W=Math.max(1,Math.round(w*s)),H=Math.max(1,Math.round(h*s));
            const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(bmp,0,0,W,H);bmp.close?.();
            const j=c.toDataURL('image/jpeg',q);c.width=c.height=0;if(j.length<src.length)out=j;info.photos++;}}
        catch(_){info.unread++;if(src.length>300*1024)out=grey(4,3);}
        memo.set(src,out);return out;}
      const IMG=/data:image\/(?!svg)[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+/gi;
      async function str(v){if(/^data:(audio|video)\//.test(v)){info.dropped++;return '';}
        if(v.startsWith('data:image/')){return !v.startsWith('data:image/svg')&&v.length>(long<200?2048:60*1024)?await small(v):v;}
        if(v.length>60*1024&&v.includes('data:image/')){const parts=v.match(IMG)||[];for(const m of new Set(parts))if(m.length>(long<200?2048:60*1024))v=v.split(m).join(await small(m));
          v=v.replace(/data:(audio|video)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+/gi,()=>{info.dropped++;return '';});}
        return v;}
      const out=await (async function walk(v){if(typeof v==='string')return str(v);
        if(Array.isArray(v)){const r=[];for(const x of v)r.push(await walk(x));return r;}if(v&&typeof v==='object'){const o={};for(const [k,x] of Object.entries(v))o[k]=await walk(x);return o;}return v;})(value);
      OcScreen.lastLight=info;return out;},
    // v308: how dark the right half of a photo is (0 black … 1 white) — the contents list stands there; measured once, then the book is laid anew
    tone(src,guess){src=String(src||'').replace(/&amp;/g,'&');if(!src)return null;const k=src.length>200?keyOf(src):src;if(tones.has(k))return tones.get(k);tones.set(k,null);
      const im=new Image();im.decoding='async';im.onload=()=>{try{const c=document.createElement('canvas');c.width=24;c.height=24;const g=c.getContext('2d',{willReadFrequently:true});const w=im.naturalWidth,h=im.naturalHeight;
        g.drawImage(im,w*.5,h*.08,w*.5,h*.84,0,0,24,24);const d=g.getImageData(0,0,24,24).data;let s=0,n=0;for(let i=0;i<d.length;i+=4){s+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;n++;}tones.set(k,n?s/n:null);
        /* v354: only when the measure says otherwise than the guess the page was laid with (each first visit to «Рукопись» laid the whole book twice) */if(typeof guess==='boolean'&&n&&(s/n<.5)===guess)return;
        clearTimeout(toneT);toneT=setTimeout(()=>{try{if(document.documentElement.classList.contains('bk-on')&&window.__ocDeskRelayout)window.__ocDeskRelayout();else window.__ocherkiPeekSig='';}catch(_){}},60);}catch(_){}};im.src=src;return null;},
    /* v324: a tiny copy (about 420 px) of any photo link — data: or blob: — for the little pages of the Рукопись and its photo
       strip. Made one at a time in free time, kept as a blob link in memory; null until ready ('oc-tiny' is sent when one is). */
    tiny(src,long){long=long||420;src=String(src||'').replace(/&amp;/g,'&');if(!src||(!src.startsWith('data:image/')&&!src.startsWith('blob:'))||src.startsWith('data:image/svg'))return src||null;if(src.startsWith('data:')&&src.length<40000)return src;if(src.startsWith('blob:')&&(window.OC_SMALL_LINKS||window.parent?.OC_SMALL_LINKS)?.has?.(src))return src;
      const k=long+'|'+(src.length>300?keyOf(src):src);const got=tinies.get(k);if(got)return got;if(got===undefined){tinies.set(k,null);(long>600?tq.unshift.bind(tq):tq.push.bind(tq))([k,src,long]);tpump();}return null;},
    /* v325: a photo whose little copy is not ready stands as an empty picture marked «#ocw<n>»; OcScreen.upgrade puts the copy in
       its place when it is ready (the page was drawn anew each time a copy came: everything on it blinked) */
    tinyHtml(html,long){html=String(html||'');let miss=0;const out=html.replace(/(url\((?:&quot;|["'])?|src=")((?:blob:|data:image\/(?!svg))[^"')&#]+(?:&amp;[^"')&#]*)*)/g,(m,pre,u)=>{const t=OcScreen.tiny(u,long);if(t)return pre+t;miss++;
        const n=++waitN;waits.set(n,[u,long]);if(waits.size>6000)waits.delete(waits.keys().next().value);const ph=long>600?(OcScreen.tiny(u)||TRANSP):TRANSP;return pre+ph+'#ocw'+n;});return {html:out,miss};},
    upgrade(root){let left=0;if(!root)return 0;root.querySelectorAll('img[src*="#ocw"],[style*="#ocw"]').forEach(el=>{const isImg=el.tagName==='IMG';const a=isImg?el.getAttribute('src'):el.getAttribute('style');
        const out=a.replace(/([^"'()\s]*)#ocw(\d+)/g,(m,ph,n)=>{const w=waits.get(+n);if(!w)return ph;const t=OcScreen.tiny(w[0],w[1]);if(!t){left++;return m;}waits.delete(+n);/* v389: the waiting list held the original photo for good */return t;});
        if(out===a)return;const blank=a.includes(TRANSP);if(isImg)el.setAttribute('src',out);else el.setAttribute('style',out);
        if(blank)try{el.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});}catch(_){}});return left;},
    stats(){return {ready:[...byKey.values()].filter(Boolean).length,queued:queue.length,tiny:tq.length+(tbusy?1:0)};}
  };
  const TRANSP='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const tinies=new Map(),tq=[],waits=new Map();let waitN=0;let tbusy=false,tT=0;
  /* v325: the size is read from the file's head (a JPEG's or PNG's first bytes), and the picture is decoded once, already small (it was
     decoded whole first only to learn its size: a 7000 px photo twice for every copy). The same picture under another link (the book
     links it anew after each laying out) is made once */
  const byBody=new Map();
  async function dims(blob){try{const b=new Uint8Array(await blob.slice(0,Math.min(blob.size,262144)).arrayBuffer());
      if(b[0]===0x89&&b[1]===0x50)return [b[16]<<24|b[17]<<16|b[18]<<8|b[19],b[20]<<24|b[21]<<16|b[22]<<8|b[23]];
      if(b[0]===0xFF&&b[1]===0xD8){let i=2;while(i+9<b.length){if(b[i]!==0xFF){i++;continue;}const m=b[i+1];if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC){const h=b[i+5]<<8|b[i+6],w=b[i+7]<<8|b[i+8];let o=1;
          /* EXIF turns are not read here: a turned phone photo is drawn by createImageBitmap upright, so a wrong guess only sizes it a little off */return w&&h?[w,h,o]:null;}i+=2+(b[i+2]<<8|b[i+3]);}}}catch(_){}return null;}
  /* v379: a tiny copy is kept in the browser too (by the photo's size, type and a sample of its bytes), so the next visit has every
     little page of the Рукопись at once; and it no longer waits for the screen copy of a big original (it waited up to 14 s in turns
     of 0.35 s, and «Рукопись» stood shut waiting for its pictures) — the original is decoded once, already small */
  const tkey=async(long,blob)=>{let h=2166136261>>>0;try{const n=blob.size,m=Math.max(0,(n>>1)-2048),b=new Uint8Array(await blob.slice(m,Math.min(n,m+4096)).arrayBuffer());for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,16777619)>>>0;}}catch(_){}return 't'+long+'|'+blob.size+'|'+blob.type+'|'+h.toString(36);};
  async function tmake(k,src,long){let blob=await (await fetch(src)).blob();long=long||420;
    const body=long+'|'+blob.size+'|'+blob.type;const same=byBody.get(body);if(same){tinies.set(k,same);return;}
    const ik=await tkey(long,blob);{const kept=await idbGet(ik);if(kept&&kept instanceof Blob){const u=URL.createObjectURL(kept);tinies.set(k,u);byBody.set(body,u);return;}}
    {const cp=copyByBody.get(blob.size+'|'+blob.type);if(cp&&cp!==src)blob=await (await fetch(cp)).blob();}
    let wh=await dims(blob),bmp;if(!wh){bmp=await createImageBitmap(blob);wh=[bmp.width,bmp.height];bmp.close?.();}
    const [w,h]=wh,s=Math.min(1,long/Math.max(w,h));
    if(s>=.85&&blob.size<(long>600?600000:120000)){tinies.set(k,src);return;}
    const W=Math.max(1,Math.round(w*s)),H=Math.max(1,Math.round(h*s));bmp=await createImageBitmap(blob,{resizeWidth:W,resizeQuality:'medium',imageOrientation:'from-image'});/* only the width: a photo turned by its EXIF keeps its proportions */
    const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,0,0);bmp.close?.();
    const out=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));c.width=c.height=0;const u=out?URL.createObjectURL(out):src;tinies.set(k,u);if(out){byBody.set(body,u);idbPut(ik,out);}}
  const LATER=new Error('later'),tries=new Map();
  function tpump(){if(tbusy||!tq.length)return;tbusy=true;const it=tq.shift(),[k,src,long]=it;
    tmake(k,src,long).catch(e=>{if(e===LATER){tq.push(it);return;}tinies.set(k,src);}).finally(()=>{tbusy=false;clearTimeout(tT);tT=setTimeout(()=>{try{window.dispatchEvent(new Event('oc-tiny'));}catch(_){}},tq.length?400:30);if(tq.length)setTimeout(tpump,tq.every(x=>(tries.get(x[0])||0)>0&&!tinies.get(x[0]))?350:0);});}
  window.addEventListener('oc-copy',()=>setTimeout(tpump,0));
  /* v388: a page of the book already drawn with an original photo takes its screen copy as soon as the copy is ready — only the drawn
     pages of the book (.page-canvas: the Книга, the little spreads, «Так ляжет»); the editor and the photo strips keep their originals.
     The PDF is unaffected: it is written from the pages' HTML through OcScreen.full, which puts every original back. */
  {let T=0;const isBig=u=>big(u),swapIn=root=>{if(window.__ocFullPhotos||!root||!root.querySelectorAll)return;
      root.querySelectorAll('.page-canvas img').forEach(im=>{const u=im.getAttribute('src');if(!isBig(u))return;const c=OcScreen.get(u);if(c)im.setAttribute('src',c);else OcScreen.want(u);});
      root.querySelectorAll('.page-canvas [style*="data:image/"]').forEach(el=>{const st=el.getAttribute('style');const m=st.match(/url\((["']?)(data:image\/[^"')]+)\1\)/g);if(!m)return;let out=st,ch=false;
        m.forEach(x=>{const u=x.replace(/^url\((["']?)|["']?\)$/g,'');if(!isBig(u))return;const c=OcScreen.get(u);if(c){out=out.split(u).join(c);ch=true;}else OcScreen.want(u);});if(ch)el.setAttribute('style',out);});},
    later=()=>{clearTimeout(T);T=setTimeout(()=>requestAnimationFrame(()=>swapIn(document)),160);};
    window.addEventListener('oc-copy',later);
    const go=()=>{try{new MutationObserver(ms=>{for(const m of ms)if(m.addedNodes.length){later();return;}}).observe(document.body,{childList:true,subtree:true});}catch(_){}later();};
    if(document.body)go();else document.addEventListener('DOMContentLoaded',go);}
  window.OcScreen=OcScreen;
})();
