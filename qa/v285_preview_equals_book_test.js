// v285: «Так ляжет в книге» lays out one chapter alone; it must show exactly what the whole book shows for that chapter —
// the same compositions and the same accents (a handwritten line on the page in «Так ляжет» and none in the book was the bug).
// Also: text pages beside photographs are no longer all plain.
const {chromium}=require('playwright');
const port=process.argv[2]||'8849',base=`http://127.0.0.1:${port}`;
(async()=>{const b=await chromium.launch();try{const p=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();
  await p.goto(base+'/shell.html');await p.waitForFunction(()=>document.documentElement.classList.contains('oc-shown'),null,{timeout:60000});await p.waitForTimeout(4000);
  const f=p.frame({url:/sheet_v35/});await f.addScriptTag({url:base+'/qa/sample-book/sample-structure.js'});
  await f.evaluate(()=>{const st=JSON.parse(JSON.stringify(window.OcherkiDemoBook.structure));st.sections.forEach(s=>(s.pages||[]).forEach(p=>(p.photos||[]).forEach(ph=>{ph.src='qa/'+ph.src;})));sections.splice(0,sections.length,...st.sections.map(s=>({...s,active:0})));activeSection=sections.findIndex(s=>s.id==='chapter-1');render();window.__OCHERKI_EMIT_STRUCTURE?.();});
  await p.waitForTimeout(2500);await p.evaluate(()=>document.querySelector('.oct .k[data-k="book"]')?.click());
  await p.waitForFunction(()=>{const S=window.__ocherkiSpreads||[],st=window.__ocherkiBook?.structure?.();if(S.length<20||!st)return false;const ids=new Set(S.flatMap(sp=>[sp.left,sp.right]).filter(Boolean).map(pg=>pg.sectionId));return st.sections.filter(s=>s.type==='chapter'&&s.included!==false).every(s=>ids.has(s.id));},null,{timeout:180000});await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{const S=window.__ocherkiSpreads,st=window.__ocherkiBook.structure();const FRONT=new Set(['cover','title','dedication','epigraph','contents']);
    const sig=(spreads,id)=>spreads.filter(sp=>[sp.left,sp.right].some(pg=>pg&&pg.sectionId===id)).map(sp=>[sp.master,sp.beat||'',...[sp.left,sp.right].map(pg=>pg?(pg.kind||'')+':'+(pg.rhythm||''):'-')].join('/'));
    const chs=st.sections.filter(s=>s.type==='chapter'&&s.included!==false);const out=[];
    chs.forEach((sec,i)=>{const part={...st,sections:st.sections.filter(x=>x.included!==false&&(FRONT.has(x.id)||x===sec))};
      const ex=window.OcherkiLayoutPagination.build(JSON.parse(JSON.stringify(part)),Object.assign({},window.OCHERKI_BOOK_META||{},{format:window.__ocherkiBook.format()},{chapterNoBase:i}));
      const a=sig(S,sec.id),l=sig(ex.spreads,sec.id);out.push({id:sec.id,same:JSON.stringify(a)===JSON.stringify(l),a,l});});
    const rh={};S.forEach(sp=>[sp.left,sp.right].forEach(pg=>{if(pg&&pg.measuredFlow)rh[pg.rhythm||'plain']=(rh[pg.rhythm||'plain']||0)+1;}));
    return {out,rh};});
  const bad=r.out.filter(x=>!x.same);
  if(bad.length){for(const x of bad){console.error('chapter',x.id);const n=Math.max(x.a.length,x.l.length);for(let i=0;i<n;i++)if(x.a[i]!==x.l[i])console.error('  book:',x.a[i],'\n  peek:',x.l[i]);}throw new Error('«Так ляжет» differs from the book in '+bad.length+' chapter(s)');}
  const accented=Object.entries(r.rh).filter(([k])=>k!=='plain').reduce((a,[,v])=>a+v,0);
  if(accented<5)throw new Error('Too few accents in the sample book: '+JSON.stringify(r.rh));
  console.log('v285 preview = book in',r.out.length,'chapters; accents',JSON.stringify(r.rh));
}finally{await b.close();}})().catch(e=>{console.error(e.message);process.exit(1);});
