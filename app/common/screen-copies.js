/* v307: screen copies of photographs. The book on the screen is laid out and turned with a copy of each photo about 1600 px on
   its long side; the originals stay in the manuscript and go to print and to the PDF (OcScreen.full puts them back). A copy is
   made once, in the page's free time, and kept in the browser (IndexedDB), so the next visit has it at once. */
(function(){
  if(window.OcScreen)return;
  const LONG=1600,Q=.86,MIN=900*1024;
  const keyOf=s=>s.length+':'+s.slice(30,94)+':'+s.slice(s.length>>1,(s.length>>1)+48)+':'+s.slice(-48);
  const byKey=new Map(),back=new Map(),queue=[],queued=new Set();let busy=false,db=null;const tones=new Map();let toneT=0;
  const open=()=>db||(db=new Promise(res=>{try{const r=indexedDB.open('ocherki-screen',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(_){res(null);}}));
  const idbGet=k=>open().then(d=>d&&new Promise(res=>{try{const q=d.transaction('c').objectStore('c').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null);}catch(_){res(null);}}));
  const idbPut=(k,v)=>open().then(d=>{try{d&&d.transaction('c','readwrite').objectStore('c').put(v,k);}catch(_){}});
  const big=s=>typeof s==='string'&&s.length>MIN&&s.startsWith('data:image/');
  const clean=s=>s.replace(/#.*$/,'');
  function set(k,full,copy){byKey.set(k,copy);back.set(copy,full);}
  async function make(full){
    const k=keyOf(full);
    const kept=await idbGet(k);if(kept){set(k,full,kept);return;}
    const blob=await (await fetch(clean(full))).blob();
    let bmp=await createImageBitmap(blob);const w=bmp.width,h=bmp.height,s=Math.min(1,LONG/Math.max(w,h));
    if(s>=.8){bmp.close?.();byKey.set(k,null);return;}
    const W=Math.round(w*s),H=Math.round(h*s);bmp.close?.();bmp=await createImageBitmap(blob,{resizeWidth:W,resizeHeight:H,resizeQuality:'high'});
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(bmp,0,0);bmp.close?.();
    const copy=c.toDataURL('image/jpeg',Q);c.width=c.height=0;set(k,full,copy);idbPut(k,copy);
  }
  const idle=f=>(window.requestIdleCallback||(g=>setTimeout(g,120)))(f,{timeout:1500});
  function pump(){if(busy||!queue.length)return;busy=true;const full=queue.shift();
    make(full).catch(()=>{try{byKey.set(keyOf(full),null);}catch(_){}}).finally(()=>{queued.delete(full);busy=false;if(queue.length)idle(pump);});}
  const OcScreen={
    get(src){if(!big(src))return null;const c=byKey.get(keyOf(src));return c||null;},
    want(src){if(!big(src)||queued.has(src)||byKey.has(keyOf(src)))return;queued.add(src);queue.push(src);idle(pump);},
    scan(value){(function walk(v){if(typeof v==='string'){if(big(v))OcScreen.want(v);}else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')for(const x of Object.values(v))walk(x);})(value);},
    // a copy of a structure where each original photo stands as its screen copy (when one is ready)
    swap(value){return JSON.parse(JSON.stringify(value||{},(k,v)=>{if(big(v)){const c=OcScreen.get(v);if(c)return c;OcScreen.want(v);}return v;}));},
    full(html){html=String(html||'');for(const [copy,full] of back)if(html.includes(copy))html=html.split(copy).join(full);return html;},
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
    tone(src){src=String(src||'').replace(/&amp;/g,'&');if(!src)return null;const k=src.length>200?keyOf(src):src;if(tones.has(k))return tones.get(k);tones.set(k,null);
      const im=new Image();im.decoding='async';im.onload=()=>{try{const c=document.createElement('canvas');c.width=24;c.height=24;const g=c.getContext('2d',{willReadFrequently:true});const w=im.naturalWidth,h=im.naturalHeight;
        g.drawImage(im,w*.5,h*.08,w*.5,h*.84,0,0,24,24);const d=g.getImageData(0,0,24,24).data;let s=0,n=0;for(let i=0;i<d.length;i+=4){s+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;n++;}tones.set(k,n?s/n:null);
        clearTimeout(toneT);toneT=setTimeout(()=>{try{if(document.documentElement.classList.contains('bk-on')&&window.__ocDeskRelayout)window.__ocDeskRelayout();else window.__ocherkiPeekSig='';}catch(_){}},60);}catch(_){}};im.src=src;return null;},
    /* v324: a tiny copy (about 420 px) of any photo link — data: or blob: — for the little pages of the Рукопись and its photo
       strip. Made one at a time in free time, kept as a blob link in memory; null until ready ('oc-tiny' is sent when one is). */
    tiny(src,long){long=long||420;src=String(src||'').replace(/&amp;/g,'&');if(!src||(!src.startsWith('data:image/')&&!src.startsWith('blob:'))||src.startsWith('data:image/svg'))return src||null;if(src.startsWith('data:')&&src.length<40000)return src;
      const k=long+'|'+(src.length>300?keyOf(src):src);const got=tinies.get(k);if(got)return got;if(got===undefined){tinies.set(k,null);(long>600?tq.unshift.bind(tq):tq.push.bind(tq))([k,src,long]);tpump();}return null;},
    tinyHtml(html,long){html=String(html||'');let miss=0;const out=html.replace(/(url\((?:&quot;|["'])?|src=")((?:blob:|data:image\/(?!svg))[^"')&]+(?:&amp;[^"')&]*)*)/g,(m,pre,u)=>{const t=OcScreen.tiny(u,long);if(t)return pre+t;miss++;return pre+(long>600?(OcScreen.tiny(u)||TRANSP):TRANSP);});return {html:out,miss};},
    stats(){return {ready:[...byKey.values()].filter(Boolean).length,queued:queue.length,tiny:tq.length+(tbusy?1:0)};}
  };
  const TRANSP='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const tinies=new Map(),tq=[];let tbusy=false,tT=0;
  async function tmake(k,src,long){const blob=await (await fetch(src)).blob();let bmp=await createImageBitmap(blob);const w=bmp.width,h=bmp.height,s=Math.min(1,(long||420)/Math.max(w,h));bmp.close?.();
    if(s>=.85&&blob.size<(long>600?600000:120000)){tinies.set(k,src);return;}
    const W=Math.max(1,Math.round(w*s)),H=Math.max(1,Math.round(h*s));bmp=await createImageBitmap(blob,{resizeWidth:W,resizeHeight:H,resizeQuality:'medium'});
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(bmp,0,0);bmp.close?.();
    const out=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));c.width=c.height=0;tinies.set(k,out?URL.createObjectURL(out):src);}
  function tpump(){if(tbusy||!tq.length)return;tbusy=true;const [k,src,long]=tq.shift();
    tmake(k,src,long).catch(()=>tinies.set(k,src)).finally(()=>{tbusy=false;clearTimeout(tT);tT=setTimeout(()=>{try{window.dispatchEvent(new Event('oc-tiny'));}catch(_){}},tq.length?400:30);if(tq.length)setTimeout(tpump,0);});}
  window.OcScreen=OcScreen;
})();
