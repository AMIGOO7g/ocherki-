(function (global) {
  'use strict';

  const wordList = text => String(text || '').trim().split(/\s+/).filter(Boolean);
  const wordCount = text => wordList(text).length;
  // v217: a long document written on the desk runs on over sheets of its own (continuation: true); for the book they are one
  // document — the continuation's words are joined to the document they go on from (a document is never split into two)
  /* v330: a photograph taken out of the book in «Рукопись» is out of it everywhere — on the covers and the documents too */
  const inBookPage = page => (page && Array.isArray(page.photos) && page.photos.some(photo => photo?.outOfBook === true)) ? { ...page, photos: page.photos.filter(photo => photo?.outOfBook !== true) } : page;
  const joinDocumentContinuations = list => { list = (list || []).map(inBookPage);
    const out = [];
    (list || []).forEach(page => {
      const prev = out[out.length - 1];
      if (page && page.continuation && prev && (prev.type === 'document' || prev.bookRole === 'document')) {
        out[out.length - 1] = Object.assign({}, prev, { text: [String(prev.text || '').trim(), String(page.text || '').trim()].filter(Boolean).join('\n\n') });
      } else out.push(page);
    });
    return out;
  };
  const normalizeProse = value => String(value || '').replace(/\s+/g, ' ').replace(/([.!?…»”])(?=[А-ЯЁа-яё])/g, '$1 ').trim();
  const endpaperPhotoOf = section => { const photo=(section?.pages||[]).flatMap(page=>page?.photos||[]).find(item=>String(item?.src||item?.dataUrl||item?.url||'').trim()); return photo?String(photo.src||photo.dataUrl||photo.url).trim():''; };
  const imageSource = photo => String(photo?.src || photo?.dataUrl || photo?.dataURL || photo?.url || photo?.preview || photo?.objectUrl || '').trim();
  // v320: a photograph is told from another by its own id (two different photos may share a picture: a light copy's small one)
  const photoKey = photo => photo?.id ? 'id:'+photo.id : imageSource(photo);
  const cleanTitle = (value, fallback = '') => String(value || '').replace(/^Глава\s+\d+[.:]?\s*/i, '').trim() || fallback;
  const norm = value => String(value || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('ru');
  // A sheet the editor created because the text ran past the bottom of the
  // previous one continues the same paragraph. Older projects can lose the
  // flag, so a sheet that ends mid-sentence and resumes in lower case is
  // treated the same way.
  const isContinuation = (previous, current, page) => page?.continuation === true || Boolean(page?.continuationOf)
    /* v420: a sheet begun as an episode opens it even when its text starts in lower case after a line without a full stop */
    || (page?.isEpisodeStart !== true && Boolean(previous && current) && !/[.!?…»”"]\s*$/u.test(previous) && /^\s*[\p{Ll},;:)—–-]/u.test(current));
  const continuationJoin = (previous, current, page) => {
    if (!previous || !current || /\s$/u.test(previous) || /^\s/u.test(current) || /^[,.;:!?…»”)]/u.test(current)) return '';
    return isContinuation(previous, current, page) ? String(page?.continuationJoin ?? ' ') : '\n\n';
  };
  function ctxHandwrittenFallback(photo, page, title) {
    const explicit=String(photo?.ctxHandwrittenNote||page?.ctxHandwrittenNote||page?.importantLine||page?.marginNote||'').trim();
    const source=explicit||String(photo?.caption||photo?.story||page?.episode||title||'Семейная память').trim();
    const sentence=source.match(/^[^.!?…]+[.!?…]?/u)?.[0]||source;
    const words=[...new Intl.Segmenter('ru',{granularity:'word'}).segment(sentence)].filter(item=>item.isWordLike).map(item=>item.segment);
    return (words.slice(0,Math.min(8,Math.max(1,words.length))).join(' ')||'Семейная память').trim();
  }
  const PAGE_WORDS = Object.freeze({
    chapter: 250,
    text: 760,
    textHeading: 610,
    textQuote: 590,
    textInlineQuote: 650,
    textInlineRhythm: 610,
    textImportant: 680,
    textImportantMargin: 650,
    textMargin: 760,
    photoText: 720,
    photoTextHeading: 570,
    quoteCompanion: 720,
    document: 400,
    documentComment: 320,
    photoOverText: 250,
    photoSideText: 300,
    stackedText: 230,
    bleedText: 230,
    darkSplit: 170,
    overlayText: 100,
    textOverPhoto: 210,
    darkText: 340,
    dateEra: 220
  });

  function pageWords(meta, key) {
    const measured = Number(meta?.pageWords?.[key]);
    return Number.isFinite(measured) && measured > 40 ? measured : PAGE_WORDS[key];
  }

  function photoAspect(photo) {
    const width = Number(photo?.width || photo?.naturalWidth || 0);
    const height = Number(photo?.height || photo?.naturalHeight || 0);
    if (width > 0 && height > 0) return width / height;
    const orientation = String(photo?.orientation || '').toLowerCase();
    if (orientation === 'landscape' || orientation === 'horizontal') return 1.6;
    if (orientation === 'portrait' || orientation === 'vertical') return 0.68;
    return 1;
  }

  // The editor stores the author's choice on layoutPreference. Automatic
  // choices are kept separately so the director can plan a readable rhythm
  // without overwriting the user's setting or making the UI appear changed.
  const preference = photo => String(
    photo?.layoutPreference && String(photo.layoutPreference).toLowerCase() !== 'auto'
      ? photo.layoutPreference
      : photo?._directorPreference || 'auto'
  ).toLowerCase();
  const isAuto = photo => String(photo?.layoutPreference || 'auto').toLowerCase() === 'auto' && !Boolean(photo?._directorPreference);
  const sameSourcePage = photos => photos.length > 0 && photos.every(photo =>
    (photo?._sourcePageUid || `page-${photo?._pageIndex}`) === (photos[0]?._sourcePageUid || `page-${photos[0]?._pageIndex}`));
  const isHeavySpread = master => ['D01-SPREAD-PANORAMA','D01-SPREAD-BLEED-TEXT','D01-SPREAD-PHOTO-RAIL','D01-SPREAD-THREE-PHOTO','D01-SPREAD-TWO-PHOTO','D01-SPREAD-DUO','D01-SPREAD-MOSAIC','D01-SPREAD-QUOTE-BAND','D01-SPREAD-PHOTO-OVER-TEXT-LARGE','D01-SPREAD-TEXT-OVER-PHOTO-LARGE','D01-SPREAD-PHOTO-GRADIENT-TEXT','D01-SPREAD-PHOTO-OVERLAY-TEXT','D01-SPREAD-TEXT-OVER-PHOTO','D01-SPREAD-DARK-TEXT-PAIR','D01-SPREAD-DARK-PHOTO-PAIR','D01-SPREAD-DARK-GRADIENT-PHOTO'].includes(master);
  const isDarkSpread = master => String(master || '').includes('DARK');
  const isDarkPauseBlocked = master => isDarkSpread(master) || isHeavySpread(master) || /(?:PHOTO|PANORAMA|BLEED|MOSAIC|STACKED|QUOTE)/.test(String(master || ''));
  const highResolution = photo => Number(photo?.width || 0) >= 1800 && Number(photo?.height || 0) >= 1400;
  const autoPanoramaCandidate = photo => isAuto(photo) && photoAspect(photo)>=1.35 && Number(photo?.width||0)>=1400 && Number(photo?.height||0)>=800;
  const heroEligible = photo => Boolean(photo) && !photo._triptychReserved && !photo._directorReserved && !autoPanoramaCandidate(photo) && !['spread','bleed-text','spread-pair','triptych','duo','stacked-text','mosaic','quote-band-pair','photo-top-text','text-top-photo','photo-side-text','photo-rail','photo-rail-right','photo-rail-left','photo-1p5-text','photo-gradient-text','dark-gradient-photo','dark-photo-pair','dark-split','photo-overlay-text','large-photo','photo-text','text-quote'].includes(preference(photo));

  // Automatic direction is deliberately planned once, before pagination.
  // The plan is a light rhythm, not a random palette: one suitable landscape
  // gets the missing 1.5-sheet rail, a portrait can carry a side text rail,
  // and only a later suitable image gets the dark-gradient pause. Explicit
  // card choices remain untouched.
  function planAutomaticPhotoCompositions(photos) {
    const candidates = (photos || []).filter(photo =>
      isAuto(photo) &&
      !photo._triptychReserved &&
      !photo._directorReserved &&
      Number(photo._sourceGroupSize || 1) === 1
    );
    const planned = [];
    if (!candidates.length) return planned;

    const aspect = photo => photoAspect(photo);
    const suitableRail = candidates.find(photo => aspect(photo) >= 1.35 && aspect(photo) < 1.60);
    const rail = suitableRail;
    const railIndex = rail ? candidates.indexOf(rail) : -1;
    const suitableDark = candidates.find((photo, index) =>
      index > railIndex && aspect(photo) >= 1.08 && aspect(photo) < 1.60 && Boolean(imageSource(photo))
    );
    const darkIndex = suitableDark ? candidates.indexOf(suitableDark) : -1;
    const assign = (photo, requested) => {
      if (!photo || photo._directorPreference) return;
      photo._directorPreference = requested;
      planned.push({ photo, preference: requested });
    };

    // This is the only automatic 1.5-sheet reservation. It is deliberately
    // based on the image ratio, so it cannot turn a portrait into a cropped
    // horizontal rail. The manual card option uses the same branch.
    if (rail && candidates.length >= 2) assign(rail, 'photo-1p5-text');

    // A dark spread needs a companion reading page and therefore appears only
    // when another image and enough material can follow it. The engine also
    // inserts a light text pause when the previous spread is heavy.
    if (candidates.length >= 2 && suitableDark && darkIndex > railIndex) {
      assign(suitableDark, 'dark-gradient-photo');
    }

    // Give the remaining images a restrained alternation. Do not assign every
    // image: unassigned photos still pass through the aspect-aware automatic
    // rules for panorama, paired, stacked and ordinary photo/text layouts.
    // Portraits and medium landscapes remain unassigned here on purpose: the
    // existing aspect-aware rules can still select dark-split, side-text,
    // photo-over-text or overlay at the correct text rhythm. Planning them
    // prematurely would suppress those choices by making isAuto() false.
    return planned;
  }

  function movePhotoToCursor(photos, cursor, predicate) {
    const found = photos.findIndex((photo, index) => index >= cursor && predicate(photo));
    if (found < 0 || found === cursor) return cursor;
    const [photo] = photos.splice(found, 1);
    photos.splice(cursor, 0, photo);
    return cursor;
  }

  function sentences(text) {
    const source = String(text || '').replace(/\s+/g, ' ').trim();
    if (!source) return [];
    return (source.match(/[^.!?…]+(?:[.!?…]+[»”"]?|$)/g) || [source]).map(item => item.trim()).filter(Boolean);
  }

  function takeSentences(text, maxWords) {
    const list = sentences(text);
    if (!list.length) return { head: '', tail: '' };
    const selected = [];
    let count = 0;
    while (list.length) {
      const next = list[0];
      const nextCount = wordCount(next);
      if (selected.length && count + nextCount > maxWords) break;
      selected.push(list.shift());
      count += nextCount;
      if (count >= maxWords) break;
    }
    return { head: selected.join(' '), tail: list.join(' ') };
  }

  // Editorial prose must flow like a word processor: if the next sentence
  // does not fit, keep the words that fit and continue the remainder on the
  // next page. Never discard or duplicate the unfinished tail.
  function takeWords(text, maxWords) {
    const list = wordList(text);
    const capacity = Math.max(1, Math.floor(Number(maxWords) || 1));
    if (list.length <= capacity) return { head: list.join(' '), tail: '' };
    return { head: list.slice(0, capacity).join(' '), tail: list.slice(capacity).join(' ') };
  }

  function splitIntoPages(text, maxWords) {
    const pages = [];
    let remaining = String(text || '').trim();
    const capacity = Math.max(40, Number(maxWords) || 40);
    while (remaining && pages.length < 80) {
      const count = wordCount(remaining);
      // Measured capacities already include a safety margin. Keep a small
      // remainder on the current page instead of creating a nearly empty page.
      const limit = count <= capacity * 1.18 ? Math.ceil(count) : capacity;
      const split = takeSentences(remaining, limit);
      if (!split.head) break;
      pages.push(split.head);
      remaining = split.tail;
    }
    return pages;
  }

  function explicitQuote(page) {
    const direct = String(page?.quote || page?.quoteText || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/[«»]/g, '').replace(/\s+/g, ' ').trim();
    if (direct) return direct;
    const html = String(page?.semanticHtml || '');
    const match = html.match(/(?:semantic-quote|data-semantic-type=["']quote["'])[^>]*>(.*?)<\/span>/i);
    return String(match?.[1] || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
  }

  function stripQuote(text, quote) {
    const source = String(text || '').trim();
    const q = String(quote || '').replace(/[«»]/g, '').replace(/\s+/g, ' ').trim();
    if (!source || !q) return source;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
    // Remove only the selected occurrence. A repeated sentence is valid prose;
    // using a global expression here silently deleted every repeated copy and
    // made the following pages look empty.
    const withoutMarks = source.replace(new RegExp(`(?:«\\s*)?${escaped}(?:\\s*»)?`, 'iu'), ' ');
    return withoutMarks.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  function stripSemanticDate(text,dateLabel){
    const source=String(text||'').trim();
    const date=String(dateLabel||'').trim();
    if(!source||!date)return source;
    const escaped=date.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    return source.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`,'u'),' ').replace(/\s{2,}/g,' ').trim();
  }

  // v273: a quote is a whole sentence of the narration — never a line of dialogue, never one that runs across a paragraph
  // break («…бросил топорик: — Мам!»); sixty to a hundred and seventy characters when there is such a sentence.
  function quoteSentences(text) {
    return String(text || '').split(/\n\s*\n/u).filter(paragraph => !/^\s*[—–-]/u.test(paragraph))
      .flatMap(paragraph => sentences(paragraph)).filter(item => !/^[—–-]/u.test(item) && !/[:,]\s*[—–-]/u.test(item) && !/[—–-]\s*$/u.test(item));
  }
  // v306: a short line without an ending (a heading of the author's own — «Рассказывает Константин Георгиевич») is no quote
  const dropHeadLines = value => String(value ?? '').split('\n').filter(line => { const t = line.trim(); return !t || t.length > 70 || /[.!?…»"”]$/u.test(t); }).join('\n');
  function quoteCandidate(text, used, seed = 0) {
    const all = quoteSentences(dropHeadLines(text)), fine = all.filter(item => item.length >= 60 && item.length <= 170);
    const candidates = fine.length ? fine : all.filter(item => item.length >= 45 && item.length <= 190);
    if (!candidates.length) return '';
    const start = Math.abs(Number(seed) || 0) % candidates.length;
    for (let offset = 0; offset < candidates.length; offset += 1) {
      const candidate = candidates[(start + offset) % candidates.length];
      if (!used.has(norm(candidate))) return candidate;
    }
    return '';
  }

  function sentenceQuote(text, used, seed = 0) {
    const next = quoteCandidate(text, used, seed);
    if (next) used.add(norm(next));
    return next;
  }

  // T12 carries the photo's own short text: a caption (≤ 60 characters) and a
  // story of 3–60 words. This is an editorial eligibility test, not a page
  // capacity — pagination itself is always measured in the DOM.
  function t12Eligible(photo) {
    const caption=String(photo?.caption||'').trim(),storyLength=(String(photo?.story||'').match(/\p{L}+/gu)||[]).length;
    return caption.length>0&&caption.length<=60&&storyLength>=3&&storyLength<=60;
  }

  // The handwritten line under an episode title, when the author gave none:
  // a short whole sentence from the episode (not its first one, which the
  // reader meets right below), one line long.
  function episodeLineFrom(text) {
    const sentences = String(text || '').split(/\n+/u).join(' ').match(/[^.!?…]+[.!?…]+/gu) || [];
    const fit = sentence => { const clean = sentence.trim(); return clean.length >= 24 && clean.length <= 70 && !/[«»"„“:;]/u.test(clean); };
    const pick = sentences.slice(1, 14).find(fit) || sentences.slice(0, 1).find(fit) || '';
    return pick.trim().replace(/[.…]+$/u, '');
  }
  // A place may carry its map coordinates («Малые Кузьмичи [57.87, 41.45]»): the
  // map reads them, the page shows only the name.
  const placeLabel = text => String(text || '').replace(/\s*[[(]\s*-?\d+(?:[.,]\d+)?\s*[,;]\s*-?\d+(?:[.,]\d+)?\s*[\])]/gu, '').trim();
  // A footnote is kept on its sheet as the explained word, which of its
  // occurrences it is (0 — the first) and the explanation. Its mark stands
  // right after that word; offsets are found again at every build, so editing
  // the text elsewhere never moves it.
  const footnoteEnd = (text, note) => {
    const word = String(note?.word || '').trim();
    if (!word) return -1;
    const source = String(text || ''), wanted = Math.max(0, Number(note?.occ) || 0), letter = /[\p{L}\p{N}]/u;
    for (let from = 0, seen = 0; ;) {
      const at = source.indexOf(word, from);
      if (at < 0) return -1;
      const end = at + word.length;
      if (!letter.test(source.charAt(at - 1) || ' ') && !letter.test(source.charAt(end) || ' ')) { if (seen === wanted) return end; seen++; }
      from = at + 1;
    }
  };
  // v289: text pasted from elsewhere carries soft hyphens, zero-width and other invisible marks, odd spaces, «ё» for «е» — the word
  // kept on the sheet (taken from what the eye sees) was then not found and its note left the book without a word. Found again
  // here with those set aside; the occurrence counted the same way (the last one there is, if fewer).
  const FN_INVIS = /[\u00AD\u200B-\u200D\u2060-\u2064\uFEFF\u0301]/u, FN_INVIS_G = /[\u00AD\u200B-\u200D\u2060-\u2064\uFEFF\u0301]/gu;
  const footnoteEndLoose = (text, note) => {
    const flatOf = c => (/\s/u.test(c) ? ' ' : c.toLocaleLowerCase('ru').replace('ё', 'е'));
    const word = String(note?.word || '').replace(FN_INVIS_G, '').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('ru').replace(/ё/gu, 'е');
    if (!word) return -1;
    const source = String(text || ''), map = []; let flat = '';
    for (let i = 0; i < source.length; i++) { const c = source[i]; if (FN_INVIS.test(c)) continue; const f = flatOf(c); if (f === ' ' && flat.endsWith(' ')) continue; flat += f; map.push(i); }
    const wanted = Math.max(0, Number(note?.occ) || 0), letter = /[\p{L}\p{N}]/u; let last = -1;
    for (let from = 0, seen = 0; ;) {
      const at = flat.indexOf(word, from); if (at < 0) break;
      const end = at + word.length;
      if (!letter.test(flat.charAt(at - 1) || ' ') && !letter.test(flat.charAt(end) || ' ')) { last = map[end - 1] + 1; if (seen === wanted) return last; seen++; }
      from = at + 1;
    }
    return last;
  };
  const isWhoPhoto = photo => Boolean(imageSource(photo)) && Array.isArray(photo?.peopleMarks) && photo.peopleMarks.filter(mark => mark && String(mark.name || '').trim()).length >= 2;

  // Then/now pairs: photos that name each other in pairWith. «Было» is the
  // earlier year when both have one, otherwise the one marked first.
  function thenNowPairs(photos) {
    const byId = new Map(photos.filter(photo => imageSource(photo) && !isWhoPhoto(photo) && photo.id != null).map(photo => [String(photo.id), photo]));
    const pairs = [], used = new Set();
    for (const photo of byId.values()) {
      const other = byId.get(String(photo.pairWith || ''));
      if (!other || used.has(String(photo.id)) || used.has(String(other.id)) || String(other.pairWith || '') !== String(photo.id)) continue;
      used.add(String(photo.id)); used.add(String(other.id));
      const year = item => Number(String(item.year || '').match(/\d{4}/u)?.[0]) || 0;
      const first = photo.pairRole === 'now' || other.pairRole === 'then' ? [other, photo] : [photo, other];
      pairs.push(year(first[0]) && year(first[1]) && year(first[0]) > year(first[1]) ? [first[1], first[0]] : first);
    }
    return pairs;
  }
  const pairedIds = photos => new Set(thenNowPairs(photos).flat().map(photo => String(photo.id)));

  function pageFactory() {
    let serial = 0;
    return (kind, data = {}) => Object.assign({ id: `d01_page_${++serial}`, kind, pageNo: 0 }, data);
  }

  function pageLabel(page, chapterTitle, pageIndex, previousLabel) {
    if (page?.continuation === true || page?.continuationOf) return '';
    if (pageIndex > 0 && page?.isEpisodeStart !== true) return '';
    const editedPageTitle = pageIndex > 0 && norm(cleanTitle(page?.title)) !== norm(chapterTitle) ? page?.title : '';
    const raw = String(page?.sectionTitle || page?.subheading || editedPageTitle || page?.episode || '').trim();
    if (!raw || norm(raw) === norm(chapterTitle) || norm(raw) === norm(previousLabel)) return '';
    return raw.replace(/^Эпизод\s+\d+[.:]?\s*/i, '').trim();
  }

  function episodeNumber(page, fallback) {
    const raw = [page?.episode, page?.sectionTitle, page?.subheading, page?.title].filter(Boolean).join(' ');
    return Number(raw.match(/Эпизод\s+(\d+)/i)?.[1]) || fallback;
  }

  function normalizeChapter(section, chapterIndex) {
    const pages = (section.pages || []).filter(page => page && page.included !== false && page.type !== 'part');
    const contentPages = pages.filter(page => page.type !== 'document' && page.bookRole !== 'document');
    const first = contentPages[0] || pages[0] || {};
    const chapterTitle = cleanTitle(section.title || first.title, `Глава ${chapterIndex + 1}`);
    let previousLabel = '';
    const segments = contentPages.map((page, pageIndex) => {
      const sectionTitle = pageLabel(page, chapterTitle, pageIndex, previousLabel);
      const editedPageTitle = pageIndex > 0 && norm(cleanTitle(page?.title)) !== norm(chapterTitle) ? page?.title : '';
      const rawLabel = String(page.sectionTitle || page.subheading || editedPageTitle || page.episode || '').trim();
      const dateBlock=(page.blocks || []).find(block => block?.type === 'date');
      const rawDate=String(page.eraDate || page.dateLabel || dateBlock?.content || '').trim();
      // A date entered from the editor is a decoration, not an editorial
      // segment. Legacy pages without dateMode keep their deliberate
      // date-era composition; newly entered dates are explicitly isolated.
      const dateMode=dateBlock ? 'watermark' : String(page.dateMode || '').trim().toLowerCase();
      const dateLabel=dateMode === 'watermark' ? '' : rawDate;
      const dateWatermark=dateMode === 'watermark' ? rawDate : String(page.dateWatermark || '').trim();
      const quoteValue=explicitQuote(page);
      const prose=normalizeProse(stripSemanticDate(stripQuote(String(page.text || '').trim(),quoteValue),rawDate));
      if (rawLabel) previousLabel = rawLabel;
      return {
        pageIndex,
        sourcePageUid: page.uid,
        title: page.title || '',
        episode: sectionTitle || cleanTitle(page.episode || first.episode, `Глава ${chapterIndex + 1}`),
        episodeNo: episodeNumber(page, pageIndex + 1),
        sectionTitle,
        quote: quoteValue,
        text: prose,
        remaining: prose,
        dropCapPreference: page.dropCapPreference,
        openingLeftVariant: String(page.openingLeftVariant || page.chapterOpeningVariant || '').trim().toLowerCase(),
        openingInitialText: String(page.openingInitialText || page.initialText || '').trim(),
        importantLine: String(page.importantLine || page.emphasis || page.important || '').trim(),
        marginNote: String(page.marginNote || page.outerNote || page.margin || '').trim(),
        inlineQuote: String(page.inlineQuote || page.narrativeQuote || '').trim(),
        editorialOverrides: page.editorialOverrides && typeof page.editorialOverrides === 'object'
          ? Object.fromEntries(Object.entries(page.editorialOverrides).map(([key, value]) => [String(key), String(value || '').trim()]).filter(([, value]) => value))
          : {},
        dateLabel,
        dateWatermark,
        dateMode,
        dateRendered: false,
        isEpisodeStart: page.isEpisodeStart === true,
        episodeLine: String(page.episodeLine || '').trim(),
        userEdited: page.userEdited === true, sample: page.sample === true,
        explanation: String(page.explanation || page.comment || '').trim(),
        started: false,
        photos: (page.photos || []).filter(photo => imageSource(photo))
      };
    }).filter(segment => segment.text || segment.photos.length || segment.dateLabel || segment.dateWatermark);
    const photos = segments.flatMap((segment, segmentIndex) => segment.photos.map(photo => Object.assign({}, photo, {
      _pageIndex: segment.pageIndex,
      _segmentIndex: segmentIndex,
      _sectionTitle: segment.sectionTitle,
      _sourcePageUid: segment.sourcePageUid
    })));
    const groupedByPage = new Map();
    photos.forEach(photo => {
      const key=photo._sourcePageUid||`page-${photo._pageIndex}`;
      if(!groupedByPage.has(key)) groupedByPage.set(key,[]);
      groupedByPage.get(key).push(photo);
    });
    groupedByPage.forEach((items,key)=>{
      items.forEach(photo=>{photo._sourceGroupSize=items.length;});
      if(items.length>=2 && items.some(photo=>['spread-pair','duo','stacked-text','quote-band-pair'].includes(preference(photo)))){
        items.slice(0,2).forEach(photo=>{photo._directorReserved=true;});
      }
      if(items.length>=5 && items.some(photo=>preference(photo)==='mosaic')){
        items.slice(0,12).forEach(photo=>{photo._directorReserved=true;});
      }
      if(items.length>=5 && items.every(isAuto)){
        items.slice(0,12).forEach(photo=>{photo._directorReserved=true;});
      }
      if(items.length===2 && items.every(isAuto)){
        items.forEach(photo=>{photo._directorReserved=true;photo._duoGroup=key;});
      }
      const explicit=items.some(photo=>photo.layoutPreference==='triptych');
      // Three photos on one source sheet form a triptych when the group has a
      // landscape anchor; an all-portrait group remains the approved stacked
      // composition. Both outcomes are deterministic from the source group,
      // never from the current pagination position.
      const automatic=(items.length===4 || (items.length===3 && items.some(photo=>photoAspect(photo)>=1.05))) && items.every(photo=>(photo.layoutPreference||'auto')==='auto');
      if(items.length>=3 && (explicit||automatic)){
        // Three automatic images are already a complete triptych. With four,
        // preserve the first image for the chapter opener and use the next
        // three as the collage.
        const start=explicit || items.length===3 ? 0 : 1;
        items.slice(start,start+3).forEach(photo=>{photo._triptychGroup=key;photo._triptychReserved=true;});
      }
    });
    // Automatic direction is finalized once for the whole book, after all
    // chapters have been normalized. Keeping this local plan empty prevents
    // chapter-by-chapter scheduling from repeating the same rare composition
    // at every chapter boundary.
    const compositionPlan = [];
    const documents = joinDocumentContinuations(pages.filter(page => page.type === 'document' || page.bookRole === 'document')).map(page => Object.assign({}, page, {
      explanation: String(page.explanation || page.comment || page.story || page.photos?.[0]?.story || '').trim(),
      photos: (page.photos || []).filter(photo => imageSource(photo))
    })).filter(document=>document.photos.length || wordCount(document.text) || wordCount(document.explanation));
    return {
      sectionId: section.id,
      sourcePageUid: first.uid,
      title: chapterTitle,
      episode: first.episode || `Глава ${chapterIndex + 1}`,
      type: 'chapter',
      text: segments.map(segment => segment.text).filter(Boolean).join('\n\n'),
      semanticHtml: pages.map(page => page.semanticHtml || '').join(' '),
      segments, photos, documents, compositionPlan, chapterIndex,
      openingLeftVariant: String(section.openingLeftVariant || first.openingLeftVariant || first.chapterOpeningVariant || segments[0]?.openingLeftVariant || '').trim().toLowerCase(),
      openingInitialText: String(section.openingInitialText || first.openingInitialText || segments[0]?.openingInitialText || '').trim()
    };
  }

  function fieldValues(section, count) {
    const raw = String(section?.pages?.[0]?.text || '');
    const values = raw.split(/\n{2,}/).map(value => value.trim());
    return Array.from({ length: count }, (_, index) => values[index] || '');
  }

  function sectionPage(section, fallbackTitle) {
    const page = section?.pages?.find(item => item && item.included !== false) || {};
    // v305: a long introduction runs on over several sheets — the book takes all of them, not only the first
    const more = (section?.pages || []).filter(item => item && item !== page && item.included !== false && !item.sample && String(item.text || '').trim());
    return {
      title: String(page.title || section?.title || fallbackTitle || '').trim(),
      text: [page, ...more].map(item => String(item.text || '').trim()).filter(Boolean).join('\n\n'),
      source: page
    };
  }

  function currentSegment(chapter) {
    return chapter.segments.find(segment => wordCount(segment.remaining)) || null;
  }

  function remainingWords(chapter) {
    return chapter.segments.reduce((total, segment) => total + wordCount(segment.remaining), 0);
  }

  function consumeSegment(chapter, maxWords) {
    const segment = currentSegment(chapter);
    if (!segment) return { text: '', sectionTitle: '', quote: '', isStart: false, segment: null };
    const isStart = !segment.started;
    const remainingCount = wordCount(segment.remaining);
    const split = takeSentences(segment.remaining, maxWords);
    segment.remaining = split.tail;
    segment.started = true;
    return {
      text: split.head,
      sectionTitle: isStart ? segment.sectionTitle : '',
      quote: isStart ? segment.quote : '',
      dateWatermark: isStart ? segment.dateWatermark : '',
      isStart,
      segment
    };
  }

  function attachStandaloneDocuments(sections, chapters) {
    let current = null;
    sections.forEach(section => {
      if (section.type === 'chapter') {
        current = chapters.find(chapter => chapter.sectionId === section.id) || current;
        return;
      }
      const docs = joinDocumentContinuations((section.pages || []).filter(page => page && page.included !== false && (page.type === 'document' || page.bookRole === 'document')));
      if (current && docs.length) current.documents.push(...docs);
    });
  }

  // The Director works on a book-wide photo queue. Text is the spine of the
  // book; photos are optional beats placed into that spine. The old director
  // let many independent `%` rules compete while the loop was paginating,
  // which made the same material change composition when a photo was added.
  // This planner assigns every ungrouped automatic photo one stable role once
  // and leaves the pagination loop to consume that role. Manual card choices
  // remain authoritative and are never rewritten here.
  function planAutomaticBookCompositions(chapters) {
    const queue = [];
    (chapters || []).forEach((chapter, chapterIndex) => {
      (chapter.photos || []).forEach((photo, photoIndex) => {
        if (photo?._directorPreference) delete photo._directorPreference;
        const previousPhoto = photoIndex > 0 ? chapter.photos[photoIndex - 1] : null;
        const followsManualPair = Boolean(previousPhoto &&
          String(previousPhoto.layoutPreference || '').toLowerCase() !== 'auto' &&
          ['photo-top-text','text-top-photo','quote-band-pair','stacked-text','duo','spread-pair','dark-photo-pair'].includes(String(previousPhoto.layoutPreference || '').toLowerCase()));
        if (followsManualPair && isAuto(photo)) {
          // Leave the companion untouched so the explicit/manual lead can
          // consume the pair in the normal composition branch.
          photo._directorPairCompanion = true;
          return;
        }
        if (previousPhoto?._directorPairCompanion && isAuto(photo)) {
          // A following automatic image is a new visual beat, not a second
          // copy of the manual pair. Keep that distinction for the fixed
          // overlay fallback below.
          photo._directorAfterManualPair = true;
        }
        // Normally the first photo is the chapter opener. A wide automatic
        // image is not opener-eligible and must stay in the queue even when it
        // happens to be the first uploaded image.
        const openerEligible = photoIndex === 0 && heroEligible(photo);
        if (!isAuto(photo) || openerEligible || photo._triptychReserved || photo._directorReserved) return;
        if (Number(photo._sourceGroupSize || 1) !== 1) return;
        queue.push({ photo, chapter, chapterIndex, photoIndex });
      });
      chapter.compositionPlan = [{ slot: 'chapter-opener', preference: 'chapter-opener' }];
    });
    if (!queue.length) return [];

    const assigned = [];
    const assign = (item, requested, reason, slot) => {
      if (!item || item.photo._directorPreference) return;
      item.photo._directorPreference = requested;
      const entry = {
        photo: item.photo,
        preference: requested,
        reason,
        slot: slot || requested,
        chapterIndex: item.chapterIndex,
        photoIndex: item.photoIndex
      };
      assigned.push(entry);
      item.chapter.compositionPlan.push(entry);
    };

    const suitable = item => {
      const ratio = photoAspect(item.photo);
      // Automatic art direction must not silently disappear because a phone
      // image has no trusted pixel metadata.  The renderer still crops by
      // aspect ratio; resolution is a quality hint, never a layout gate.
      return ratio >= 1.08 && ratio < 1.60 && Boolean(imageSource(item.photo));
    };
    const panoramaIndex = queue.findIndex(item => {
      const ratio = photoAspect(item.photo);
      const nextInSource = item.chapter?.photos?.[item.photoIndex + 1];
      // A panorama is one source image across the spine.  If another
      // uploaded image follows it, preserve that image for the two-photo
      // rhythm instead of duplicating the first photograph on both pages.
      return ratio >= 1.60 && Boolean(imageSource(item.photo)) &&
        (!nextInSource || photoAspect(nextInSource) >= 1.55);
    });
    if (panoramaIndex >= 0) {
      // A very wide image is a deliberate cross-spine panorama, not a normal
      // photo+text card. The private `spread` mark is still automatic in the
      // editor and is resolved by the same renderer as the manual choice.
      assign(queue[panoramaIndex], 'spread', 'fixed-rhythm-panorama', 'photo-beat-panorama');
    }
    const free = item => item && !item.photo._directorPreference && !item.photo._directorPairCompanion;
    const railIndex = queue.findIndex(item => free(item) && (() => {
      const ratio = photoAspect(item.photo);
      return ratio >= 1.35 && ratio < 1.60;
    })());
    if (railIndex >= 0) {
      assign(queue[railIndex], 'photo-1p5-text', 'fixed-rhythm-rail', 'photo-beat-rail');
    }

    // One dark photo/gradient is a deliberate book-level pause. It is not
    // tied to the amount of text or to a modulo counter. If there is no second
    // suitable image, the dark beat simply does not exist; the remaining text
    // continues on ordinary light spreads.
    const darkStart = railIndex >= 0 ? railIndex + 1 : 1;
    const darkIndex = queue.findIndex((item, index) => index >= darkStart && free(item) && suitable(item));
    if (darkIndex >= 0) {
      assign(queue[darkIndex], 'dark-gradient-photo', 'fixed-rhythm-dark-pause', 'photo-beat-dark');
    }

    // A light gradient is the optional visual echo of the dark beat. Keep it
    // later in the queue and use it at most once; all other automatic photos
    // use the stable baseline photo+text spread. Thus more photos enrich the
    // rhythm, while fewer photos never create placeholder pages.
    const lightIndex = darkIndex >= 0
      ? queue.findIndex((item, index) => index > darkIndex && free(item) && suitable(item))
      : -1;
    if (lightIndex >= 0) {
      assign(queue[lightIndex], 'photo-gradient-text', 'fixed-rhythm-light-gradient', 'photo-beat-light');
    }

    // The remaining automatic beats are resolved from the local photo
    // sequence, never from the current page number. This keeps the useful
    // reference compositions (pair, dark split, overlay) available while
    // making the choice repeatable when the text grows or shrinks.
    const sourceTextWords = item => wordCount(item.chapter.segments[item.photo._segmentIndex]?.text || '');
    const adjacent = (first, second) => Boolean(first && second &&
      first.chapter === second.chapter && second.photo._pageIndex === first.photo._pageIndex + 1);
    const pairedIndex = queue.findIndex((item, index) => {
      const next = queue[index + 1];
      if (!free(item) || !free(next) || !adjacent(item, next)) return false;
      const a = photoAspect(item.photo);
      const b = photoAspect(next.photo);
      // Balanced portrait pairs are quote-band photos. A medium landscape
      // followed by a portrait is the fixed photo-over-text pair. Two medium
      // landscapes become the fixed overlay beat instead.
      return (a <= 1.08 && b <= 1.08 && sourceTextWords(item) >= 45 && sourceTextWords(next) >= 45) ||
        (a >= 1.08 && a < 1.35 && b < 1.08) ||
        (a >= 1.08 && a < 1.35 && b >= 1.08 && b < 1.35);
    });
    if (pairedIndex >= 0) {
      const first = queue[pairedIndex];
      const second = queue[pairedIndex + 1];
      const firstAspect = photoAspect(first.photo);
      const secondAspect = photoAspect(second.photo);
      if (firstAspect <= 1.08 && secondAspect <= 1.08) {
        assign(first, 'quote-band-pair', 'fixed-rhythm-quote-band', 'photo-beat-pair');
      } else if (secondAspect < 1.08) {
        assign(first, 'photo-top-text', 'fixed-rhythm-photo-text-pair', 'photo-beat-pair');
      } else {
        assign(first, 'photo-overlay-text', 'fixed-rhythm-overlay-pair', 'photo-beat-pair');
      }
      second.photo._directorPairCompanion = true;
    }

    const freeItems = queue.filter(free);
    if (freeItems.length === 1) {
      const only = freeItems[0];
      const ratio = photoAspect(only.photo);
      if (only.photo._directorAfterManualPair && ratio >= 1.08 && ratio < 1.35) {
        assign(only, 'photo-overlay-text', 'fixed-rhythm-overlay-followup', 'photo-beat-overlay');
      } else if (ratio <= .92) {
        assign(only, 'dark-split', 'fixed-rhythm-portrait-beat', 'photo-beat-dark-split');
      } else if (ratio >= 1.08 && ratio < 1.35) {
        assign(only, 'text-top-photo', 'fixed-rhythm-medium-landscape', 'photo-beat-text-over-photo');
      }
    }

    // A second very wide image continues the panorama as a deliberate
    // neighbouring-sheet rail. It is resolved before the baseline assignment
    // so the cross-spine composition cannot be mistaken for an ordinary photo.
    if (panoramaIndex >= 0) {
      const bleedIndex = queue.findIndex((item, index) => index > panoramaIndex && free(item) && photoAspect(item.photo) >= 1.55);
      if (bleedIndex >= 0) assign(queue[bleedIndex], 'bleed-text', 'fixed-rhythm-panorama-rail', 'photo-beat-bleed');
    }

    // Mark the rest explicitly as the baseline. This is important: without a
    // private baseline marker, the old aspect/modulo branches could still
    // reinterpret the same image later in the pagination loop.
    queue.forEach(item => {
      if (free(item)) {
        assign(item, 'photo-text', 'fixed-rhythm-baseline', 'photo-beat-standard');
      }
    });

    return assigned;
  }

  // The active text constructor enters here BEFORE legacy normalization or
  // photo pagination. Source offsets are identities, never layout capacities.
  function assembleExactText(structure, meta) {
    if (typeof meta.paginateText !== 'function') throw new Error('Для сборки необходим измеритель DOM.');
    const P = pageFactory();
    /* v407: a new book with nothing written yet is shown as the sample book — each untouched sheet with its own sample (long text,
       photographs, a hero's name, a part's lines); from the first own word anywhere in the chapters the samples leave the book */
    {const untouched=page=>page&&page.sample===true&&!page.userEdited;
      const written=(structure?.sections||[]).some(section=>section&&section.included!==false&&section.type==='chapter'&&(section.pages||[]).some(page=>page&&page.included!==false&&page.type!=='part'&&page.type!=='hero'&&!untouched(page)&&String(page.text||'').trim()));
      if(!written&&(structure?.sections||[]).some(section=>(section?.pages||[]).some(page=>untouched(page)&&page.sampleBook)))
        structure=Object.assign({},structure,{sections:structure.sections.map(section=>!section?section:Object.assign({},section,{pages:(section.pages||[]).map(page=>untouched(page)&&page.sampleBook
          ?Object.assign({},page,page.sampleBook,{sample:false,userEdited:true,sampleShown:true,semanticHtml:'',photos:(page.photos||[]).length?page.photos:(page.sampleBook.photos||[])}):page)}))});}
    const sections = (structure?.sections || []).filter(section => section && section.included !== false);
    // a chapter is numbered as in the constructor (its place among all the chapters), even when an empty chapter before it stays out of the book
    // v285: «Так ляжет» lays out one chapter alone and passes its place in the whole book (meta.chapterNoBase)
    const chapterNoOf = id => sections.filter(section => section.type === 'chapter').findIndex(section => section.id === id) + 1 + (Number(meta.chapterNoBase) || 0);
    const byId = id => sections.find(section => section.id === id);
    const rawChapters = sections.filter(section => section.type === 'chapter');
    // v403: the pale sample of a sheet nobody wrote on is never printed (its photographs are). v406: while nothing in the chapters
    // is written yet (a new book) the samples stay — the book is shown as a sample, else there was no book at all
    const isUntouched = page => page.sample === true && !page.userEdited;
    const anyWritten = rawChapters.some(section => (section.pages || []).some(page => page && page.included !== false && page.type !== 'part' && page.type !== 'hero' && !isUntouched(page) && String(page.text || '').trim()));
    const chapters = rawChapters.map((section, chapterIndex) => {
      // v313: a «Часть» sheet inside a chapter carries no text of the chapter — it opens a part spread where the next sheet begins
      const untouchedSample = page => anyWritten && isUntouched(page);
      const allPages = (section.pages || []).filter(page => page && page.included !== false && !(untouchedSample(page) && !(page.photos || []).length))
        .map(page => untouchedSample(page) ? Object.assign({}, page, { text: '', semanticHtml: '' }) : page);
      // v405: a «Герой» sheet carries no text of the chapter either — it opens the hero's spread where the next sheet begins
      const pages = allPages.filter(page => page.type !== 'part' && page.type !== 'hero');
      const first = pages[0] || {};
      let end = 0, previousText='', previousLabel=cleanTitle(first.episode||'',''), runIndex=0;
      const chapterName = cleanTitle(section.title || first.title, '');
      const runs = pages.filter(page => page.type !== 'document' && page.bookRole !== 'document').map(page => {
        // Text copied from a website often carries non-breaking and other
        // special spaces everywhere: a whole paragraph then has no place to
        // break and can never fit a column. Inside such a long unbreakable
        // run they become ordinary spaces of the same length (offsets stay
        // valid); a deliberate non-breaking space in ordinary text is kept.
        const rawText = String(page.text ?? '').replace(/[^ \t\r\n]{40,}/gu, run => /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/u.test(run) ? run.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/gu, ' ') : run);
        let prefix=continuationJoin(previousText,rawText,page);
        // v106: a sheet that opens a new episode without a photograph of its
        // own shows the episode's name in the text, as a small heading
        // between two invisible marks (U+2063), so it can be found in the book.
        const label=String(page.episode||'').replace(/^\s*Эпизод\s+\d+[.:]?\s*/iu,'').trim();
        const photoOpening=page.isEpisodeStart===true&&(page.photos||[]).some(photo=>imageSource(photo)&&photo.portraitHero!==true&&photo.noOpen!==true&&!String(photo.heroName||'').trim());
        // v126: a sheet that starts a new episode (a new name) opens it in the book even without a photograph.
        // a sheet begun as an episode opens it — whatever its name (two «Новый эпизод» one after another opened only with a photograph)
        const opensEpisode=runIndex>0&&!page.sample&&page.isEpisodeStart===true&&rawText.trim()&&!photoOpening&&!isContinuation(previousText,rawText,page);
        if(!opensEpisode&&runIndex>0&&label&&!page.sample&&page.isEpisodeStart!==false&&!isContinuation(previousText,rawText,page)&&rawText.trim()&&!photoOpening
          &&norm(label)!==norm(previousLabel)&&norm(label)!==norm(chapterName)&&!/^новый эпизод$/iu.test(label)&&label.length<=90)
          prefix=(previousText?'\n\n':'')+'\u2063'+label.replace(/\s+/gu,' ')+'\u2063\n\n';
        if(label)previousLabel=label;runIndex++;
        const text=prefix+rawText;
        const run = { sourcePageUid: page.uid || page.id || section.id, text, start: end, end: end + text.length, page, continuation: isContinuation(previousText, rawText, page), opensEpisode };
        end = run.end;
        previousText=rawText;
        return run;
      });
      const innerParts = [];
      // v320: a hero's portrait put on a part's sheet belongs to the sheet after the part (the part keeps its own spread)
      const partHeroes = page => { const out = []; for (let q = allPages.indexOf(page) - 1; q >= 0 && allPages[q].type === 'part'; q--) out.unshift(...(allPages[q].photos || []).filter(photo => photo?.portraitHero === true && imageSource(photo))); return out; };
      allPages.forEach((page, index) => { if (page.type !== 'part' && page.type !== 'hero') return; const [sign, title, text, top, foot] = String(page.text || '').replace(/\r/g,'').split(/\n{2,}/).map(value => value.trim()).concat(['','','','','']);
        /* v405: the hero's fields — name, years, role, a line — and the photograph laid on the sheet as the portrait */
        const hero = page.type === 'hero' ? { name: sign, years: title, role: text, note: top } : null;
        const photos = (page.photos || []).filter(photo => imageSource(photo) && photo.portraitHero !== true && photo.outOfBook !== true /* v333: taken off to the strip */); /* v320: a hero's portrait goes on to the sheet after the part */
        if (!(sign || title || text || photos.length) || page.sample === true) return;
        const next = allPages.slice(index + 1).find(other => other.type !== 'part' && runs.some(run => run.page === other && run.end > run.start));
        const run = next && runs.find(r => r.page === next);
        /* v314: a part standing last in its chapter is printed at the chapter's end (it was never printed) */
        if (hero && !(hero.name || hero.years || hero.role || photos.length)) return;
        if (run && run.start > 0) innerParts.push({ at: run.start, page, sign, title, text, top, foot, photos, hero, allIndex: index }); else if (!next && index > 0) innerParts.push({ at: Number.MAX_SAFE_INTEGER, page, sign, title, text, top, foot, photos, hero }); });
      return {
        sectionId: section.id, sourcePageUid: first.uid, runs, innerParts,
        title: cleanTitle(section.title || first.title, `Глава ${chapterIndex + 1}`),
        episode: first.episode || section.title || '',
        pages,
        // A group photo with people marked on it («Кто на фото») gets its
        // own spread and stays out of the ordinary photo rhythm.
        // v271: a document's scan belongs to the document's own spread only (it came back once more among the chapter's photos)
        photos: (paired => pages.flatMap((page,pageIndex) => (page.type === 'document' || page.bookRole === 'document' ? (page.photos || []).slice(1) /* v333: the scan is the document's; the other photographs laid on its sheet go into the book */ : [...partHeroes(page), ...(page.photos || [])].filter(photo => photo?.outOfBook !== true /* v328: taken out of the book in «Рукопись» — kept on its sheet */)).map(photo => ({ ...photo, _sourcePageUid:page.uid||page.id||section.id, _sourcePageIndex:pageIndex }))).filter(photo => !isWhoPhoto(photo) && !paired.has(String(photo.id))))(pairedIds(pages.flatMap(page => page.photos || []))),
        whoPhotos: pages.flatMap((page,pageIndex) => (page.photos || []).map(photo => ({ ...photo, _sourcePageUid:page.uid||page.id||section.id, _sourcePageIndex:pageIndex }))).filter(isWhoPhoto),
        // «Было — стало»: two photos paired with each other in this chapter.
        pairs: thenNowPairs(pages.flatMap(page => page.photos || [])),
        /* v333: a document stands in the book where its sheet lies in «Рукопись» — before the next sheet with words (it stood at the chapter's end) */
        documents: joinDocumentContinuations(pages.filter(page => page.type === 'document' || page.bookRole === 'document')).map(doc => { const index = allPages.findIndex(page => (page.uid || page.id) === (doc.uid || doc.id)); const next = index < 0 ? null : allPages.slice(index + 1).find(other => other.type !== 'part' && other.type !== 'document' && other.bookRole !== 'document' && runs.some(run => run.page === other && run.end > run.start)); const run = next && runs.find(r => r.page === next); return Object.assign({}, doc, { _at: run && run.start > 0 ? run.start : null, _pageIndex: pages.findIndex(page => (page.uid || page.id) === (doc.uid || doc.id)), _allIndex: index }); }),
        text: runs.map(run => run.text).join(''),
        openingLeftVariant: section.openingLeftVariant || first.openingLeftVariant || first.chapterOpeningVariant || '',
        openingInitialText: section.openingInitialText || first.openingInitialText || first.initialText || '',
        quoteChoices: section.quoteChoices && typeof section.quoteChoices === 'object' ? section.quoteChoices : {},
        first
      };
    }).filter(chapter => Boolean(chapter.text) || chapter.photos.length || chapter.documents.length);
    if (!chapters.length) return { ready: false, message: 'Добавьте текст хотя бы в одну главу.' };
    const spreads = [];
    const [coverTitle, coverSubtitle, coverAuthor, coverFooter, coverKicker, coverYear] = fieldValues(byId('cover'), 6);
    const [titleTitle, titleSubtitle, titleAuthor, titleKicker, titleCity, titleYear, halfKicker] = fieldValues(byId('title'), 7);
    const [epigraphText, epigraphSource] = fieldValues(byId('epigraph'), 2);
    const [dedicationText, dedicationSign, dedicationNames] = fieldValues(byId('dedication'), 3);
    const coverSource = inBookPage(byId('cover')?.pages?.[0]) || {};
    const backCoverSource = inBookPage(byId('back-cover')?.pages?.[0]) || {};
    const bookMeta = { ...meta, title: coverTitle || meta.title || 'Семейная хроника', subtitle: coverSubtitle || meta.subtitle || '', author: coverAuthor || meta.author || '', coverFooter, coverKicker, year: coverYear || meta.year || '' };
    const titleMeta = { ...bookMeta, title: titleTitle || bookMeta.title, subtitle: titleSubtitle || bookMeta.subtitle, author: titleAuthor, /* v305: the top line of the title is the author's own; empty — nothing */ titleKicker, titleCity, titleYear, halfKicker };
    if (byId('cover')) spreads.push({ id:'d01_cover', master:'D01-SPREAD-COVER', left:null, right:P('cover',{meta:bookMeta,source:coverSource}), single:'right' });
    // v283: no printed endpapers (the binder pastes coloured paper there): the block starts on a right page — the half-title
    // faces the pasted endpaper (a tinted stand-in on the screen, never printed), the title page faces the half-title's back
    if (byId('title')) {spreads.push({id:'d01_half_title',master:'D01-SPREAD-HALF-TITLE',left:P('paste',{layout:'paste',meta:bookMeta}),right:P('half-title',{layout:'half-title',meta:titleMeta})});
      spreads.push({id:'d01_titles',master:'D01-SPREAD-TITLES',left:P('blank',{meta:bookMeta}),right:P('title',{layout:'title-page',meta:titleMeta})});}
    else spreads.push({id:'d01_half_title',master:'D01-SPREAD-HALF-TITLE',left:P('paste',{layout:'paste',meta:bookMeta}),right:P('half-title',{layout:'half-title',meta:titleMeta})});
    const partOf = new Map(); { let pending = null; for (const section of sections) { if (section.type === 'part') { if ((fieldValues(section,3).some(value => String(value||'').trim()) || (section.pages||[]).some(page => (page?.photos||[]).some(photo => imageSource(photo)))) && section.included !== false && section.pages?.[0]?.included !== false) pending = section; } else if (section.type === 'chapter') { if (pending) partOf.set(section.id, pending); pending = null; } } }
    const contentsPage = P('contents-right',{meta:bookMeta,items:chapters.flatMap(chapter=>{const part=partOf.get(chapter.sectionId);const row={sectionId:chapter.sectionId,title:chapter.title,page:''};if(!part)return [row];const [sign,title]=fieldValues(part,2);return [{part:true,sectionId:part.id,title:[sign,title||part.title].filter(Boolean).join(' · '),page:''},row];})});
    const headOf = id => { const sec=byId(id); return String(sec?.pages?.[0]?.title||sec?.title||'').trim(); };/* v312: the heading as the author named it on the sheet */
    const epigraphPage = P('epigraph',{epigraphText:epigraphText || 'Память соединяет поколения.',epigraphSource,headTitle:headOf('epigraph'),meta:bookMeta});
    // Optional front/back matter is printed only when the author wrote it;
    // a heading over an empty page reads as a mistake in a finished book.
    // v306: a sample nobody touched is never printed (an untouched page's own sample text came into the book)
    const hasMatter = id => { const page=byId(id)?.pages?.find(item=>item.included!==false); return Boolean(String(page?.text??'').trim()) && !(page?.sample===true&&!page?.userEdited); };
    const matter = (id,kind,master,title) => {
      const section=byId(id), source=section?.pages?.find(page=>page.included!==false) || {};
      return hasMatter(id)?P(kind,{master,title:source.title||section.title||title,text:String(source.text??''),source,meta:bookMeta}):P('blank',{meta:bookMeta});
    };
    // «Хронология» lines: «1921 — Владикавказ — Новый этап». The date may be
    // a range or approximate («1850–1920», «ок. 1850», «1930-е»); it is shown
    // as written and never made more precise.
    const timelineEvents=[];
    for(const line of String(byId('timeline')?.pages?.find(page=>page.included!==false)?.text||'').split(/\r?\n/u)){
      const match=line.match(/^\s*((?:(?:ок\.|около|до|после|с|весна|лето|осень|зима)\s+)?(\d{4})(?:-е)?(?:\s*[–-]\s*\d{4})?)\s*(?:[—–-]+\s*|[.,:]\s*|\s+)(.+)$/iu);if(!match)continue;
      const parts=match[3].split(/\s+[—–-]+\s+/u).map(part=>part.trim()).filter(Boolean);
      timelineEvents.push({year:match[2],date:match[1].trim(),place:parts.length>1?parts[0]:'',text:parts.length>1?parts.slice(1).join(' — '):parts[0]||''});
    }
    // v305: the front in the author's order — «Об этой книге» on the back of the title (when written), the introduction, the
    // contents (always on a right page), the thanks, the dedication, the epigraph; the pages pair into spreads. The contents take only
    // the photo laid on their own sheet (the cover's photo came onto the contents by itself): it lies across both pages under a veil
    {
      const contentsPhoto=(byId('contents')?.pages||[]).flatMap(page=>page?.photos||[]).find(photo=>imageSource(photo)&&photo.outOfBook!==true);
      const allText = id => (byId(id)?.pages||[]).filter(page=>page&&page.included!==false&&!page.sample&&String(page.text||'').trim()).map(page=>String(page.text).trim()).join('\n\n');
      const matterAll = (id,kind,master,title) => { if(!hasMatter(id)) return null; const section=byId(id), source=section?.pages?.find(page=>page.included!==false)||{}; const more=allText(id); return P(kind,{master,title:source.title||section.title||title,text:source.sample?String(source.text??''):(more||String(source.text??'')),source,meta:bookMeta}); };
      const contentsBook = contentsPhoto ? P('contents-right',{meta:bookMeta,items:contentsPage.items,tocSource:{photos:[contentsPhoto],title:''}}) : contentsPage;
      const front=[];
      /* v309: «Благодарность» as in printed books — on the right page; the left one is empty, or holds the photo laid on that sheet
         (a large photo, or a small one with its caption in hand — the book alternates them, so books do not look alike) */
      let leftKind=0;
      const thanksRight = (page,id,force) => { if(!page) return; const seen=String(page.title||'').toLowerCase(); if((!force&&!/благодар/.test(seen))||front.length%2===1){front.push(page);return;}
        const photos=(byId(id)?.pages||[]).filter(pg=>pg&&pg.included!==false).flatMap(pg=>pg.photos||[]).filter(photo=>imageSource(photo));
        if(!photos.length) front.push(P('blank',{meta:bookMeta}));
        else { const ph=photos[0], src={photos,title:''}; const small=(leftKind++ + photos.length + String(id).length)%2===1;
          front.push(small?P('episode-photo',{layout:'episode-photo',master:'D01-EPISODE-PHOTO',sectionId:id,source:src,photoIndex:0,handCaption:[String(ph.caption||'').trim(),String(ph.year||'').trim()].filter(Boolean).join(', '),title:'',pageFormat:meta.format||'square'}):P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:id,source:src,photoIndex:0,title:''})); }
        front.push(page); };
      /* v310: the author's order of the front, as in printed books — each text on a right page (the left one empty, or holding
         the photo laid on that sheet): «Об этой книге», «Вступление», «От автора»; then «Посвящается» on the left facing
         «Благодарность» on the right; the contents; the epigraph; the part */
      const onRight = (page,id) => thanksRight(page,id,true);
      const isDed = () => false;/* v312: a page's place and look come from what it is, never from its name */
      const about=byId('about')?.pages?.[0];
      const aboutPage = about&&(about.userEdited||!about.sample)&&hasMatter('about')?matterAll('about','about','D01-ABOUT','Об этой книге'):null;
      const intro=matterAll('intro','intro','D01-INTRO','Вступление');
      const author=matterAll('author','author-note','D01-AUTHOR','От автора');
      const thanks=matterAll('thanks','thanks','D01-THANKS','Благодарности');
      const dedPage = byId('dedication')&&String(dedicationText||dedicationNames||'').trim() ? P('dedication',{dedicationText,dedicationSign,dedicationNames,headTitle:headOf('dedication'),meta:bookMeta}) : null;
      const texts=[[aboutPage,'about'],[intro,'intro'],[author,'author']];
      const dedLike=[]; if(dedPage) dedLike.push([dedPage,'dedication']); texts.forEach(t=>{ if(t[0]&&isDed(t[0],t[1])) dedLike.push(t); });
      texts.forEach(([pg,id])=>{ if(pg&&!isDed(pg,id)) onRight(pg,id); });
      if(dedLike.length||thanks){
        const first=dedLike.shift();
        if(first&&thanks){ if(front.length%2) front.push(P('blank',{meta:bookMeta})); front.push(first[0]); front.push(thanks); }
        else if(first) onRight(first[0],first[1]);
        else onRight(thanks,'thanks');
        dedLike.forEach(([pg,id])=>onRight(pg,id));
      }
      if(byId('contents')){
        /* v309: a long contents starts on the left page and goes on to the right (the photo stays under both) */
        const allItems=contentsBook.items||[], splitAt=allItems.length>16?Math.ceil(allItems.length/2):0;
        if(splitAt){if(contentsBook===contentsPage){contentsPage.allItems=allItems;}contentsBook.items=allItems.slice(splitAt);}
        const facing = () => splitAt ? P('contents-left',{items:allItems.slice(0,splitAt),tocSource:contentsPhoto?{photos:[contentsPhoto],title:''}:null,tocLeft:true,meta:bookMeta}) : contentsPhoto ? P('contents-photo',{tocSource:{photos:[contentsPhoto],title:''},meta:bookMeta}) : P('blank',{meta:bookMeta});
        if(splitAt) contentsBook.tocCont=true;
        if(front.length%2) front.push(P('blank',{meta:bookMeta}));
        front.push(facing()); front.push(contentsBook); }
      if(byId('epigraph')&&String(epigraphText||'').trim()) onRight(epigraphPage,'epigraph-none');
      if(front.length%2) front.push(P('blank',{meta:bookMeta}));
      for(let i=0;i<front.length;i+=2){ const L=front[i],R=front[i+1];
        const id=R===contentsBook?'d01_contents':[L.kind,R.kind].some(k=>k==='intro'||k==='author-note')?'d01_intro_author':[L.kind,R.kind].includes('dedication')?'d01_dedication_epigraph':'d01_front_'+i;
        spreads.push({id,master:R===contentsBook?'D01-SPREAD-CONTENTS':'D01-SPREAD-FRONT',left:L,right:R}); }
    }
    // I03 — family tree, before the first chapter: who is who. One person per
    // line in «Семейное древо», a spouse after « + », children on the lines
    // below with one more leading dash («— Николай», «— — Фёдор»); a line
    // «+ Анна» adds another marriage to the person above it; «*» marks a key
    // person, who gets a portrait when a photo is captioned with their name.
    // Relationships are only what is written: nothing is guessed. A tree that
    // does not fit one spread is split into an overview and branch spreads.
    const treeLayout=globalThis.OcherkiBookRenderer?.familyTreeLayout;
    const treeSection=byId('family-tree'),treeSource=treeSection?.pages?.find(page=>page.included!==false);
    if(treeLayout&&treeSource&&String(treeSource.text||'').trim()){
      const normName=value=>String(value||'').toLowerCase().replace(/ё/gu,'е').replace(/[^\p{L}\s]/gu,' ').replace(/\s+/gu,' ').trim();
      const portraitFor=name=>{
        const key=normName(name);if(!key)return null;
        for(const chapter of chapters)for(const photo of chapter.photos){
          const text=normName(`${photo.heroName||''} ${photo.caption||''}`);
          if(imageSource(photo)&&text&&(` ${text} `).includes(` ${key} `))return {src:imageSource(photo),ratio:photoAspect(photo)||.8};
        }
        return null;
      };
      const personOf=raw=>{
        let text=String(raw||'').trim();const major=/\*/u.test(text);text=text.replace(/\*/gu,'').trim();
        const dates=(text.match(/\(([^)]*)\)/u)?.[1]||'').trim();text=text.replace(/\([^)]*\)/gu,'').trim();
        const [name,...rest]=text.split(',').map(part=>part.trim());
        return name?{name,dates,place:rest.filter(Boolean).join(', '),major,photo:null,unions:[]}:null;
      };
      const roots=[],last=[];let people=0;
      for(const line of String(treeSource.text).split(/\r?\n/u)){
        const lead=line.match(/^\s*((?:[—–-]\s*)*)/u)[1],level=(lead.match(/[—–-]/gu)||[]).length,body=line.slice(line.match(/^\s*((?:[—–-]\s*)*)/u)[0].length).trim();
        if(!body)continue;
        if(body.startsWith('+')){
          const spouse=personOf(body.slice(1)),owner=last[level];
          if(spouse&&owner){owner.unions.push({spouse,children:[]});people++;}
          continue;
        }
        const [first,...spouses]=body.split(/\s\+\s/u),person=personOf(first);if(!person)continue;
        for(const raw of spouses){const spouse=personOf(raw);if(spouse){person.unions.push({spouse,children:[]});people++;}}
        people++;
        if(level===0||!last[level-1])roots.push(person);
        else{const parent=last[level-1];if(!parent.unions.length)parent.unions.push({spouse:null,children:[]});parent.unions.at(-1).children.push(person);}
        last[level]=person;last.length=level+1;
      }
      const everyone=list=>list.flatMap(person=>[person,...person.unions.flatMap(union=>[union.spouse,...everyone(union.children)].filter(Boolean))]);
      // A tree made with the form (page.treeData) is read as it is, with the
      // photo the user picked for each person.
      const model=treeSource.treeData&&treeSource.treeData.people?treeSource.treeData:null;
      if(model){
        // The form offers photos from the whole book, so look in every section.
        const photoById=new Map();
        for(const section of sections)for(const sectionPage of section.pages||[])for(const photo of sectionPage.photos||[])if(imageSource(photo)&&photo.id!=null&&!photoById.has(String(photo.id)))photoById.set(String(photo.id),photo);
        const unionsOf=id=>(model.unions||[]).filter(union=>union.a===id||union.b===id);
        const parentsOf=id=>(model.unions||[]).find(union=>(union.children||[]).includes(id));
        const node=(id,seen)=>{
          const p=model.people[id]||{},photo=p.photoId?photoById.get(String(p.photoId)):null;
          seen.add(id);
          return {name:String(p.name||'').trim()||'Имя неизвестно',dates:String(p.dates||'').trim(),place:String(p.place||'').trim(),major:!!p.major,
            photo:photo?{src:imageSource(photo),ratio:photoAspect(photo)||.8}:null,
            unions:unionsOf(id).map(union=>{const other=union.a===id?union.b:union.a;if(other)seen.add(other);
              return {spouse:other?{...node.leaf(other),unions:[]}:null,children:(union.children||[]).filter(child=>!seen.has(child)).map(child=>node(child,seen))};})};
        };
        node.leaf=id=>{const p=model.people[id]||{},photo=p.photoId?photoById.get(String(p.photoId)):null;return {name:String(p.name||'').trim()||'Имя неизвестно',dates:String(p.dates||'').trim(),place:String(p.place||'').trim(),major:!!p.major,photo:photo?{src:imageSource(photo),ratio:photoAspect(photo)||.8}:null};};
        const seen=new Set();roots.length=0;
        for(const id of Object.keys(model.people)){
          if(seen.has(id)||parentsOf(id))continue;
          const partners=unionsOf(id).map(union=>union.a===id?union.b:union.a).filter(Boolean);
          if(partners.some(other=>parentsOf(other)))continue;
          roots.push(node(id,seen));
        }
        people=everyone(roots).length;
      }
      else for(const person of everyone(roots))if(person.major)person.photo=portraitFor(person.name);
      const prune=(person,depth)=>({...person,unions:person.unions.map(union=>({spouse:union.spouse,children:depth>1?union.children.map(child=>prune(child,depth-1)):[]}))});
      const depthOf=person=>1+Math.max(0,...person.unions.flatMap(union=>union.children.map(depthOf)));
      const custom=String(treeSource.title||'').trim(),baseTitle=custom&&custom!=='Семейное древо'?custom:'Семейное древо';
      const treeSpreads=[];
      const plan=(rootsHere,title,subtitle,genOffset)=>{
        const total=everyone(rootsHere).length;
        const withPortraits=everyone(rootsHere).filter(person=>person.major&&person.photo).length;
        const data={roots:rootsHere,title,subtitle,genOffset,mode:withPortraits>=3&&withPortraits<=8?'portraits':'text',pageFormat:meta.format||'square'};
        return {data,fits:total<=20&&treeLayout(data).fits};
      };
      const full=plan(roots,baseTitle,'',0);
      // Even a small tree (a couple and a child) gets its spread: it is drawn
      // larger in the middle of the page.
      if(people>=2&&full.fits)treeSpreads.push(full.data);
      else if(people>=4){
        // Overview: founders and their children (without the children's
        // spouses when that is what it takes to fit); then one spread per
        // child who has descendants, as deep as fits.
        let overview=plan(roots.map(root=>prune(root,2)),baseTitle,'Основатели рода и их дети',0);
        if(!overview.fits)overview=plan(roots.map(root=>({...prune(root,2),unions:root.unions.map(union=>({spouse:union.spouse,children:union.children.map(child=>({...child,unions:[]}))}))})),baseTitle,'Основатели рода и их дети',0);
        if(overview.fits)treeSpreads.push(overview.data);
        for(const root of roots)for(const union of root.unions)for(const child of union.children){
          if(treeSpreads.length>=6||depthOf(child)<2)continue;
          for(let depth=Math.min(4,depthOf(child));depth>=2;depth--){
            const branch=plan([prune(child,depth)],`Ветвь: ${child.name}`,depth<depthOf(child)?'Ближайшие поколения ветви':'',1);
            if(branch.fits){treeSpreads.push(branch.data);break;}
          }
        }
      }
      treeSpreads.forEach((i03,index)=>spreads.push({id:`d01_i03_tree_${index+1}`,master:'D01-SPREAD-I03-TREE',left:P('i03-tree',{layout:'i03-tree',master:'D01-I03',meta:bookMeta,i03}),right:P('i03-tree',{layout:'i03-tree',master:'D01-I03',meta:bookMeta,i03})}));
    }
    // I02-A — family route map, in the middle of the book: where the story
    // happened. Places come from «Хронология» (and photo places) and are
    // resolved through the built-in gazetteer or explicit «[lat, lon]»; an
    // unknown place is left out rather than guessed. Needs three places.
    const geo=globalThis.OcherkiGeo;let i02Spread=null;
    if(geo&&byId('timeline')){
      const stops=[];
      for(const event of timelineEvents){
        const hit=event.place&&geo.resolve(event.place);if(!hit)continue;
        const key=`${hit.lat.toFixed(1)},${hit.lon.toFixed(1)}`;
        if(stops.at(-1)?.key===key)continue;
        stops.push({key,name:hit.label.replace(/,.*$/u,'').trim()||hit.label,lat:hit.lat,lon:hit.lon,date:event.date,text:event.text});
      }
      const all=[...new Map(stops.map(stop=>[stop.key,stop])).values()];
      // More than eight places: eight spread evenly in time, first and last kept.
      const unique=all.length>8?Array.from({length:8},(_,i)=>all[Math.round(i*(all.length-1)/7)]):all;
      if(all.length>8){const keep=new Set(unique.map(place=>place.key));for(let i=stops.length-1;i>=0;i--)if(!keep.has(stops[i].key))stops.splice(i,1);}
      if(unique.length>=3){
        const photoFor=new Map();
        for(const chapter of chapters)for(const photo of chapter.photos){
          if(photoFor.size>=4)break;
          const hit=imageSource(photo)&&String(photo.place||'').trim()&&geo.resolve(photo.place);if(!hit)continue;
          const key=`${hit.lat.toFixed(1)},${hit.lon.toFixed(1)}`;
          if(unique.some(stop=>stop.key===key)&&!photoFor.has(key))photoFor.set(key,{src:imageSource(photo),ratio:photoAspect(photo)||1.4});
        }
        const custom=String(byId('timeline').pages?.find(page=>page.included!==false)?.title||'').trim();
        const i02={places:unique.map(stop=>({key:stop.key,name:stop.name,lat:stop.lat,lon:stop.lon,date:stop.date,text:stop.text,photo:photoFor.get(stop.key)||null})),
          year:(()=>{const years=timelineEvents.map(event=>Number(event.year)).filter(Boolean).sort((a,b)=>a-b);return years.length?years[Math.floor(years.length/2)]:0;})(),
          route:stops.map(stop=>stop.key),title:'География семьи',subtitle:custom&&custom!=='Хронология'?custom:'Места, где жила наша история',pageFormat:meta.format||'square'};
        i02Spread={id:'d01_i02_route',master:'D01-SPREAD-I02-ROUTE',left:P('i02-route',{layout:'i02-route',master:'D01-I02',meta:bookMeta,i02}),right:P('i02-route',{layout:'i02-route',master:'D01-I02',meta:bookMeta,i02})};
      }
    }
    const expectedManuscripts = [];
    const masters = meta.layoutDefinition?.textMasters || { 'inline-quote':'D01-TEXT-INLINE-QUOTE', margin:'D01-TEXT-MARGIN', important:'D01-TEXT-IMPORTANT', 'important-margin':'D01-TEXT-IMPORTANT-MARGIN', plain:'D01-TEXT' };
    // The author's editorial cycle: quote page, handwritten-lines page, margin
    // note page, handwritten lines + margin note, then again from the quote.
    // After every full cycle a quiet page without accents lets the eye rest
    // (meta.quietPageAfterCycle === false switches it off). Photo beats pause
    // the cycle; they never restart it.
    // v140: handwritten lines every other spread — the cycle alternates a handwritten spread with a quote or a note spread,
    // and the rest page after each cycle is now asked for, not given by default.
    const accentCycle = meta.layoutDefinition?.rhythm || ['important','inline-quote','important-margin','margin'];
    const quietPageAfterCycle = meta.quietPageAfterCycle === true;
    const textSeed = value => { let hash=2166136261; for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619);} return hash>>>0; };
    // Photo beats are chosen like an art director would: by how many unused
    // photographs the chapter still holds and their shape, never the same
    // beat twice in a row across the book, in a repeatable seeded order.
    const photoBeatWeights = { t12:40, t10:25, t08:25, t07:30, t06:30, hspread:30, panorama:20, two:20, three:10, single:15, rail:25, fade:18, darkside:10, darkfade:10, pair:10, mosaic:14, quoteband:12, overlay:16, darkgrad:10, darkpair:10, textphotos:18 };
    // Book rhythm profile from the start wizard: how many text spreads come
    // between photo beats, and which visual sequences are favoured.
    const balance=String(meta.contentBalance||'').toLowerCase();
    const photoHeavy=balance.includes('фото')&&balance.includes('преимущественно'),textHeavy=balance.includes('текст')&&balance.includes('преимущественно');
    const textSpreadsBetweenPhotos=photoHeavy?1:textHeavy?3:2;
    // «As uploaded»: colour and monochrome photographs never share a spread.
    const bookPhotoMode=String(meta.bookPhotoMode||'as-is');
    const toneOf=photo=>{
      if(bookPhotoMode==='bw')return 'bw';
      const explicit=String(photo?.photoMode||'').toLowerCase();
      if(explicit==='bw'||explicit==='color')return explicit;
      if(bookPhotoMode==='era'){const year=Number(String(photo?.year||'').match(/\d{4}/)?.[0]||0);if(year)return year<1990?'bw':'color';}
      return photo?.colorKind==='bw'||photo?.colorKind==='color'?photo.colorKind:'';
    };
    if(photoHeavy){photoBeatWeights.t07=45;photoBeatWeights.t06=40;photoBeatWeights.t10=35;photoBeatWeights.two=30;}
    if(textHeavy){photoBeatWeights.t08=40;photoBeatWeights.hspread=40;photoBeatWeights.three=5;}
    // v274: openings of episodes alternate — after one opened with a quote, the next one without its own photo takes a free photo
    let lastOpeningQuote=false,photoRunV315=0;
    let photoBeatSeed = textSeed(chapters.map(chapter=>chapter.text).join('|'))||1, lastPhotoBeat = '', recentPhotoBeats = [], portraitCount = 0, t10Count = 0, t12Count = 0;
    // meta.forcePhotoBeat as a list (demo and acceptance books): each beat is used once, as soon as it is eligible.
    const forcedBeatQueue = Array.isArray(meta.forcePhotoBeat) ? meta.forcePhotoBeat.slice() : [];
    const photoBeatRandom = () => { photoBeatSeed=(photoBeatSeed+0x6D2B79F5)>>>0; let t=photoBeatSeed; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
    const accentZones=['middle','bottom','top','middle','top','bottom'];
    let accentBeat=0;
    // v275: what the director needs to tell the author (photos left over, photos too small for their place, chapters short of text)
    const report=[];
    // photos the chapters could not hold go to «Фотоальбом» at the end of the book (meta.photoAlbum === false keeps the old closing spreads)
    const albumPhotos=[];
    // dark spreads: more than one a chapter is allowed, but never closer than three spreads to the last one
    /* v405 (the author): dark spreads are a pause the book may have often — two light spreads between them are enough (it was
       three); after four light ones a dark one is laid whenever the photograph allows */
    let lastDarkAt=-99;const darkOk=()=>spreads.length-lastDarkAt>2,darkDue=()=>spreads.length-lastDarkAt>3;
    // v277: the accents' cycle goes on from chapter to chapter (it began anew in each, and short chapters never reached the
    // margin notes — one note in a book of thirty text pages); a dark page of text takes a margin note every other time
    let bookCycleStep=0,darkNotes=0;
    let soloStep=0,openStep=0,lastAccentAt=-9;
    // v305: a «Часть» sheet (a half-title between the chapters) stands before the next chapter on a right page of its own
    const partBefore = new Map();
    { let pending = null; for (const section of sections) { if (section.type === 'part') { /* v306: an empty part (nothing written, no photo) or one switched off is not printed */ const written = fieldValues(section,3).some(value => String(value||'').trim()) || (section.pages||[]).some(page => (page?.photos||[]).some(photo => imageSource(photo))); if (written && section.included !== false && section.pages?.[0]?.included !== false) pending = section; } else if (section.type === 'chapter') { if (pending) partBefore.set(section.id, pending); pending = null; } } }
    const partPage = section => { const [sign, title, text, top, foot] = fieldValues(section, 5); return P('part', { master: 'D01-PART', sectionId: section.id, partSign: sign, partTitle: title || section.title || '', partText: text, partTop: top, partFoot: foot, meta: bookMeta }); };
    chapters.forEach((chapter,index) => {
      if (partBefore.has(chapter.sectionId)) { const part = partBefore.get(chapter.sectionId); /* v306: a photo laid on the part's sheet fills the page facing it */ const partPhotos=(part.pages||[]).flatMap(page=>page?.photos||[]).filter(photo=>imageSource(photo)); spreads.push({ id: `d01_part_${part.id}`, master: 'D01-SPREAD-PART', sectionId: part.id, left: partPhotos.length ? P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:part.id,source:{photos:partPhotos,title:''},photoIndex:0,title:''}) : P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:[]}) /* v310: without a photo a quote of the part's first chapter faces it */, right: partPage(part) }); }
      // v285: every alternation starts anew in each chapter from the chapter's number — the same chapter laid out alone («Так
      // ляжет») and in the whole book gets the same accents and compositions (they ran on from the chapters before and differed)
      {const base=Math.max(0,chapterNoOf(chapter.sectionId)-1);bookCycleStep=base;darkNotes=base;accentBeat=base;soloStep=base;openStep=base;lastAccentAt=-9;
        lastDarkAt=-99;lastPhotoBeat='';recentPhotoBeats=[];portraitCount=base;t10Count=base;t12Count=base;lastOpeningQuote=false;}
      // v275: the director's chance is seeded by the chapter itself (its id and its photos), not by the whole book's text: a word
      // changed anywhere no longer reshuffles the compositions of every chapter
      photoBeatSeed=textSeed(String(chapter.sectionId)+'|'+chapter.photos.map(photo=>photo.id||'').join(','))||1;
      const chapterSpreadStart = spreads.length;let segmentSpreadStart=chapterSpreadStart;
      let rest = chapter.text, sourceOffset = 0;
      const occurrences = {};
      expectedManuscripts.push({sectionId:chapter.sectionId,text:chapter.text});
      // Accent phrases already used in this chapter, so later pages pick
      // other words for their quote, handwritten line and margin note.
      const usedAccents = [];
      // Episodes that start inside the chapter with their own photograph get
      // an opening spread. Their text always begins on a fresh page: no page
      // is filled across an episode boundary.
      const episodes=chapter.runs.filter(run=>run.page?.isEpisodeStart===true&&run.start>0&&String(run.page.text||'').trim()).map(run=>{
        // A photo marked as the hero's portrait keeps its own spread: it never
        // opens an episode.
        /* v327: «без фото» — the episode opens without a photograph when its sheet says so (its photographs stay in its text) */const photoPosition=run.page?.noPhotoOpen===true?-1:chapter.photos.findIndex(photo=>photo._sourcePageUid===run.sourcePageUid&&imageSource(photo)&&photo.portraitHero!==true&&photo.noOpen!==true&&/* v317: a photograph that only came along with a sheet carried in «Рукопись» does not open its episode */!String(photo.heroName||'').trim());
        if(photoPosition<0&&!run.opensEpisode&&run.page?.noPhotoOpen!==true)return null;
        const photo=photoPosition>=0?chapter.photos[photoPosition]:null,story=String(photo?.story||'').trim().match(/^[^.!?…]+[.!?…]?/u)?.[0]||'';
        if(photo)photo._episodeOpening=true;
        return {offset:run.start+(run.text.length-String(run.page.text).length),photoPosition,opened:false,pageIndex:chapter.pages.indexOf(run.page),
          title:(t=>/^новый эпизод$/iu.test(t)?'':t)(String(run.page.episode||run.page.title||'').replace(/^\u042d\u043f\u0438\u0437\u043e\u0434\s+\d+[.:]?\s*/iu,'').trim()||String(run.page.title||'').trim()),
          line:String(run.page.episodeLine||'').trim()||(story.length<=90?story:'')||episodeLineFrom(run.page.text),caption:photo?[String(photo.caption||'').trim()||String(photo.people||'').trim(),String(photo.year||'').trim()].filter(Boolean).join(', '):'',
          // v273: the quote facing an episode's first page comes from further on, not from the lines printed right beside it
          quote:photo?'':(sentenceQuote((t=>{const tail=t.slice(Math.min(700,Math.floor(t.length/3)));return tail.replace(/^[^.!?…]*[.!?…]+\s*/u,'');})(String(run.page.text||'')),new Set())||sentenceQuote(run.page.text,new Set())||'')};
      }).filter(Boolean);
      // v313: a part inside the chapter stops the text where its next sheet begins, like an episode, and comes before it
      (chapter.innerParts||[]).forEach(part=>{const at=episodes.findIndex(item=>item.offset>=part.at);episodes.splice(at<0?episodes.length:at,0,{offset:part.at,opened:false,isPart:true,part});});
      (chapter.documents||[]).forEach(doc=>{if(!Number.isFinite(doc._at))return;const at=episodes.findIndex(item=>item.offset>doc._at||(item.offset===doc._at&&item.isPart&&Number(item.part?.allIndex)>doc._allIndex));episodes.splice(at<0?episodes.length:at,0,{offset:doc._at,opened:false,isDoc:true,doc});});
      const pendingEpisode=()=>episodes.find(item=>!item.opened&&item.offset===sourceOffset);
      /* v327: an episode is a wall — the director's chance and its counters start anew at each episode, from that episode's own
         photographs, so a change in one episode does not lay the others anew; and a photograph is never pulled from a later episode */
      const wallOf=item=>item?.isPart?chapter.pages.indexOf(item.part?.page):item?.isDoc?item.doc._pageIndex:item?.pageIndex;
      const nextWall=()=>{for(const item of episodes){if(item.opened)continue;const w=wallOf(item);if(Number.isInteger(w)&&w>=0)return w;}return Infinity;};
      const episodeSeed=(from,to,key)=>textSeed(String(chapter.sectionId)+'|'+key+'|'+chapter.photos.filter(photo=>{const s=Number(photo._sourcePageIndex??-1);return s>=from&&s<to;}).map(photo=>photo.id||'').join(','))||1;
      photoBeatSeed=episodeSeed(-1,nextWall(),'0');
      const episodeStart=item=>{const k=episodes.indexOf(item),w=wallOf(item),base=Math.max(0,chapterNoOf(chapter.sectionId)-1)+k+1;
        let to=Infinity;for(const other of episodes.slice(k+1)){const x=wallOf(other);if(Number.isInteger(x)&&x>=0){to=x;break;}}
        photoBeatSeed=episodeSeed(Number.isInteger(w)?w:0,to,String(w));bookCycleStep=base;darkNotes=base;accentBeat=base;soloStep=base;openStep=base;
        lastAccentAt=-9;lastDarkAt=-99;lastPhotoBeat='';recentPhotoBeats=[];portraitCount=base;t10Count=base;t12Count=base;};
      const consume = (page,side) => {
        const boundary=episodes.find(item=>!item.opened&&item.offset>sourceOffset)?.offset;
        const whole=rest,limit=boundary!=null?rest.slice(0,boundary-sourceOffset):rest;rest=limit;
        if(!page.avoidAccents)page.avoidAccents=usedAccents.slice();
        page.startsParagraph=sourceOffset>0&&/\r?\n[ \t]*\r?\n[ \t\r\n]*$/u.test(chapter.text.slice(0,sourceOffset));
        // Only a real new sheet starts a new line; where the editor merely
        // carried the text over, the book keeps one continuous line flow.
        // Breaks are relative to the text this page may use (up to the next
        // episode boundary), never beyond it.
        page.sourceBreaks = chapter.runs.filter(run=>run.start>sourceOffset&&!run.continuation&&run.start-sourceOffset<limit.length).map(run=>run.start-sourceOffset);
        const split = meta.paginateText(page,rest,side);
        if (split.head + split.tail !== rest || (!split.head && rest)) throw new Error('Нарушена точная сохранность исходного текста.');
        page.text = split.head; page.sourceText = split.head; page.measuredFlow = split.measuredFlow;
        page.sourceRange = { start: sourceOffset, end: sourceOffset + split.head.length };
        sourceOffset = page.sourceRange.end; rest = split.tail+whole.slice(limit.length);
        for(const text of [page.inlineQuote,page.importantLine,...(page.innerImportantLines||[]),page.marginNote])if(text&&!usedAccents.includes(text))usedAccents.push(text);
        return page;
      };
      // A photograph the author marked as the hero's portrait is reserved for P01.
      // Photographs that open an episode are reserved for that opening as well.
      const isPortraitHero = photo => photo?.portraitHero === true || Boolean(String(photo?.heroName||'').trim()) || photo?._episodeOpening === true;
      // The chapter opens with a photo from its own first page when there is
      // one that fits the opening page (vertical or square first, then a
      // moderately wide one); only then with a photo from further on.
      const firstPageOf=photo=>Number(photo?._sourcePageIndex||0)===Number(chapter.photos.find(item=>heroEligible(item))?._sourcePageIndex||0);
      const openingFits=(photo,maxAspect)=>heroEligible(photo)&&!isPortraitHero(photo)&&photoAspect(photo)<=maxAspect;
      const firstPageIndex=[1.05,1.6].map(maxAspect=>chapter.photos.findIndex(photo=>firstPageOf(photo)&&openingFits(photo,maxAspect))).find(index=>index>=0);
      // v277: the photo the author put in place of the opening one opens the chapter, whatever its proportions
      const pinned=chapter.photos.findIndex(photo=>photo?.openingPin===true&&heroEligible(photo));
      const heroIndex = pinned>=0 ? pinned : firstPageIndex!=null ? firstPageIndex : chapter.photos.findIndex(photo=>openingFits(photo,1.05));
      /* v332: the opening the author left without a photograph stays without one (no other photo is pulled onto it) */const openBare=chapter.pages?.[0]?.noPhotoOpen===true&&pinned<0;
      const photoIndex = openBare ? -1 : heroIndex >= 0 ? heroIndex : chapter.photos.findIndex(photo=>heroEligible(photo)&&!isPortraitHero(photo));
      // v403: with no quote of the author's, a phrase of the chapter's own text stands on the opening (it was the chapter's name —
      // the page looked empty); a very short chapter (a few lines) without a photograph opens on a quiet blank page instead
      const textPhrase = (() => { const all = []; for (const item of new Intl.Segmenter('ru', { granularity: 'sentence' }).segment(String(chapter.text || '').slice(0, 4000))) {
        const sentence = item.segment.trim(), n = wordCount(sentence); if (n >= 6 && n <= 24 && /^[\p{Lu}«]/u.test(sentence) && /[.!?…»]$/u.test(sentence)) all.push({ sentence, n }); }
        return (all.find(item => item.n >= 9 && item.n <= 18) || all[0])?.sentence || ''; })();
      const authorQuote = String(chapter.first.quote || chapter.first.pullQuote || '').trim();
      const openingQuote = authorQuote || textPhrase || chapter.title;
      const tinyChapter = !authorQuote && wordCount(chapter.text) <= 60;
      const left = photoIndex >= 0
        ? P('chapter',{layout:'chapter-photo',master:'D01-CHAPTER-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex,chapterNo:chapterNoOf(chapter.sectionId),title:chapter.title})
        : chapter.openingLeftVariant==='initial'
          ? P('chapter-initial',{layout:'chapter-initial',master:'D01-CHAPTER-INITIAL',sectionId:chapter.sectionId,source:chapter,initialLetter:chapter.title,initialText:chapter.openingInitialText||openingQuote,quote:openingQuote})
          : tinyChapter ? P('blank',{meta:bookMeta,sectionId:chapter.sectionId})
          : P('quote',{layout:'quote',master:'D01-QUOTE',sectionId:chapter.sectionId,source:chapter,quote:openingQuote,quoteTone:'light'});
      const usedPhotoIndices=new Set(),usedPhotoSources=new Set();
      if(photoIndex>=0){usedPhotoIndices.add(photoIndex);usedPhotoSources.add(photoKey(chapter.photos[photoIndex]));}
      const opening=P('chapter',{layout:'chapter-intro',master:'D01-CHAPTER-TEXT',sectionId:chapter.sectionId,sourcePageUid:chapter.sourcePageUid,source:chapter,title:chapter.title,episode:chapter.episode,chapterNo:chapterNoOf(chapter.sectionId)});
      consume(opening,'right');
      spreads.push({id:`d01_chapter_${index+1}_open`,master:'D01-SPREAD-CHAPTER',sectionId:chapter.sectionId,left,right:opening});
      // The fixed post-opening beat keeps the approved CTX v1.7 geometry, but
      // its secondary card is now a different real photograph (or handwriting).
      // The opening photograph is never reused as the CTX main image.
      const assetId=(photo,position)=>String(photo?.id||imageSource(photo)||`photo-${position}`);
      const detailIndex=chapter.photos.findIndex((photo,photoPosition)=>{
        if(isPortraitHero(photo))return false;
        // v327: the episode is a wall — the chapter's second spread never takes an episode's photographs
        if(Number(photo?._sourcePageIndex??-1)>=nextWall())return false;
        if(photoPosition===photoIndex||!imageSource(photo)||photoIndex>=0&&imageSource(photo)===imageSource(chapter.photos[photoIndex]))return false;
        return true;
      });
      const ctxPhotoIndex=detailIndex;
      const ctxPhoto=ctxPhotoIndex>=0?chapter.photos[ctxPhotoIndex]:null;
      const ctxRatio=Number(ctxPhoto?.width)>0&&Number(ctxPhoto?.height)>0?Number(ctxPhoto.width)/Number(ctxPhoto.height):1;
      const ctxState=ctxPhoto?String(ctxPhoto.ctxState||(ctxRatio<.82?'V':ctxRatio>1.22?'H':'S')).toUpperCase():'';
      const secondaryPhotoIndex=ctxPhoto?chapter.photos.findIndex((photo,photoPosition)=>{
        if(isPortraitHero(photo))return false;
        if(photoPosition===photoIndex||photoPosition===ctxPhotoIndex||!imageSource(photo))return false;
        if(imageSource(photo)===imageSource(ctxPhoto))return false;
        return assetId(photo,photoPosition)!==assetId(ctxPhoto,ctxPhotoIndex);
      }):-1;
      const secondaryPhoto=secondaryPhotoIndex>=0?chapter.photos[secondaryPhotoIndex]:null;
      const ctxOwner=ctxPhoto?chapter.pages.find(page=>String(page.uid||page.id||'')===String(ctxPhoto._sourcePageUid||''))||chapter.first:chapter.first;
      const ctxKey=ctxPhoto?`ctx-handwritten:${ctxPhoto.id||ctxPhotoIndex}`:'';
      const ctxOverrides=ctxOwner?.editorialOverrides&&typeof ctxOwner.editorialOverrides==='object'?ctxOwner.editorialOverrides:{};
      const ctxNote=ctxPhoto&&!secondaryPhoto?String(ctxOverrides[ctxKey]??ctxHandwrittenFallback(ctxPhoto,ctxOwner,chapter.title)).trim():'';
      const fixedOwner=chapter.runs.find(run=>run.end>sourceOffset)||chapter.runs[chapter.runs.length-1];
      const fixedInput=fixedOwner?.page||chapter.first;
      const fixedKey='inline-quote:0',fixedOverrides=fixedInput.editorialOverrides||{};
      const fixedRest=rest,fixedOffset=sourceOffset;
      let fixedText=P('text',{
        layout:'prose-dense',master:masters['inline-quote'],rhythm:'inline-quote',quoteColumn:'left',
        sectionId:chapter.sectionId,source:chapter,sourcePageUid:fixedOwner?.sourcePageUid,
        title:chapter.title,episode:fixedInput.episode||chapter.episode,
        inlineQuote:String(fixedOverrides[fixedKey]??fixedInput.inlineQuote??fixedInput.quote??''),
        editorialAccentEditable:true,editorialAccentKind:'inline-quote',editorialAccentOccurrence:0,
        editorialOverrideKey:fixedKey,editorialSourcePageUid:fixedOwner?.sourcePageUid,
        dateWatermark:fixedInput.dateWatermark||fixedInput.eraDate||''
      });
      fixedText.autoInlineQuote=!fixedText.inlineQuote;
      // v263: an episode that starts right where the chapter's opening page ends opens at once with its own spread —
      // the chapter's fixed second spread never takes the episode's words (a short chapter + «+ эпизод» read as a new chapter)
      if(!pendingEpisode())consume(fixedText,'left');
      // If the manuscript ends before any line can continue below the quote,
      // remove the optional quote and remeasure the same untouched source as
      // a quiet ending. The decision comes from the rendered cells, not from
      // a word or character estimate.
      if(fixedText.measuredFlow?.mode==='inline-quote'&&!fixedText.measuredFlow.cells?.[1]?.trim()&&!rest){
        rest=fixedRest;sourceOffset=fixedOffset;
        fixedText=P('text',{layout:'prose-dense',master:masters.plain||'D01-TEXT',rhythm:'plain',sectionId:chapter.sectionId,source:chapter,sourcePageUid:fixedOwner?.sourcePageUid,title:chapter.title,episode:fixedInput.episode||chapter.episode,dateWatermark:fixedInput.dateWatermark||fixedInput.eraDate||''});
        consume(fixedText,'left');
      }
      occurrences['inline-quote']=1;
      let cycleStep=bookCycleStep,quietGiven=false;
      const nextRhythm=side=>{
        // Safe layout: the second attempt after a failed build sets plain pages only.
        if(globalThis.OCHERKI_SAFE_LAYOUT)return 'plain';
        if(quietPageAfterCycle&&cycleStep>0&&cycleStep%accentCycle.length===0&&!quietGiven){quietGiven=true;return 'plain';}
        quietGiven=false;
        // v277: accents are given by the spread, in pairs (the author: never two pages of dry text with only notes at their edges) —
        // one spread a quote on the left and a handwritten sentence with a margin note on the right, the next a handwritten sentence
        // on the left and a margin note on the right
        // v282: the spread is one whole — A: handwritten sentences on both pages, each with a margin note; B: a quote on the left,
        // handwritten sentences on the right
        // v285: a page of text facing photographs is no longer always quiet: every other one gets a handwritten sentence or a
        // margin note (never two accented spreads running); an episode's opening page a margin note every other time
        if(side==='solo'){if(spreads.length-lastAccentAt<2)return 'plain';return ['important','important','margin'][soloStep++%3];}
        if(side==='opening'){if(spreads.length-lastAccentAt<2)return 'plain';return ['margin','plain'][openStep++%2];}
        if(side==='left'||side==='right'){const k=bookCycleStep;if(side==='right'){bookCycleStep++;cycleStep=bookCycleStep;return k%2===0?'important-margin':'important';}return k%2===0?'important-margin':'inline-quote';}
        const r=accentCycle[cycleStep++%accentCycle.length];bookCycleStep=cycleStep;return r;
      };
      const nextTextPage=(side,extra={})=>{
        if(!rest||pendingEpisode())return null;
        const owner=chapter.runs.find(run=>run.end>sourceOffset)||chapter.runs[chapter.runs.length-1];
        const input=owner?.page||chapter.first;
        // A page inside a photo composition may ask for a quiet page; the
        // editorial cycle then waits for the next ordinary text page.
        const darkNote=extra.darkFlow&&extra.forceRhythm==='plain'&&!globalThis.OCHERKI_SAFE_LAYOUT&&!extra.bgPhoto&&(darkNotes++%2===0);
        const rhythm=darkNote?'margin':extra.forceRhythm||nextRhythm(extra.rhythmSide||side), occurrence=occurrences[rhythm]||0, key=`${rhythm}:${occurrence}`;
        const rhythmKind=rhythm;
        // An author's correction keeps at most one line break and no empty lines.
        const overrides=Object.fromEntries(Object.entries(input.editorialOverrides||{}).map(([name,value])=>[name,String(value??'').replace(/[ \t]*\n\s*/g,'\n').trim()]).filter(([,value])=>value));
        const noteKey=rhythm==='important-margin'?`${key}:margin`:key;
        // «∅» is the author's «no note here»: the page keeps its other accents.
        const noNote=['margin','important-margin'].includes(rhythm)&&overrides[noteKey]==='∅';
        const pageRhythm=noNote?(rhythm==='important-margin'?'important':'plain'):rhythm;
        const page=P('text',{
          layout:'prose-dense',master:masters[pageRhythm],rhythm:pageRhythm,sectionId:chapter.sectionId,source:chapter,
          // v271: a sheet without its own episode name runs under the episode it continues (not the chapter's first one)
          sourcePageUid:owner?.sourcePageUid,title:chapter.title,episode:input.episode||[...chapter.runs].reverse().find(run=>run.start<=(owner?.start??0)&&run.page?.isEpisodeStart&&run.page.episode)?.page.episode||chapter.episode,
          importantLine:['important','important-margin'].includes(rhythm)?String(overrides[key]??input.importantLine??''):'',
          inlineQuote:rhythm==='inline-quote'?String(overrides[key]??input.inlineQuote??input.quote??''):'',
          quoteColumn:rhythm==='inline-quote'?(occurrence%2===0?'left':'right'):'',
          marginNote:!noNote&&['margin','important-margin'].includes(rhythm)?String(overrides[noteKey]??input.marginNote??input.explanation??''):'',
          editorialAccentEditable:true,editorialAccentKind:rhythm,editorialAccentOccurrence:occurrence,
          editorialOverrideKey:key,editorialSourcePageUid:owner?.sourcePageUid,
          dateWatermark:input.dateWatermark||input.eraDate||''
        });
        if(['important','important-margin'].includes(rhythm)){
          // v403 (the author): handwritten sentences are many or none — seven on a spread of text (four on the left page, three on
          // the right), five on a page that faces a photograph or a quote; always an odd number on the spread (it was 3–5 a page,
          // one page in the spread only)
          const hwSide=extra.rhythmSide||side;
          page.handwrittenCount=hwSide==='left'?4:hwSide==='right'&&rhythm==='important-margin'?3:5;
          page.accentZone=accentZones[accentBeat%accentZones.length];
          page.accentColumn=accentBeat%2===0?'right':'left';
          accentBeat++;
        }
        page.autoImportant=!page.importantLine;page.autoInlineQuote=!page.inlineQuote;page.autoMarginNote=!page.marginNote;
        Object.assign(page,extra);delete page.forceRhythm;delete page.rhythmSide;page.rhythmKind=rhythmKind;if(pageRhythm!=='plain')lastAccentAt=spreads.length;
        occurrences[rhythm]=occurrence+1;
        return consume(page,side);
      };
      // With no text left after the opening page the detail spread would face
      // an empty page: it is left out and its photos close the chapter.
      // v327: the second spread is always there — with no words left after the opening page its left page is a quote
      if(!fixedText.text&&ctxPhoto&&(secondaryPhoto||ctxNote)){
        const q=String(fixedInput.quote||fixedInput.pullQuote||chapter.first.quote||chapter.first.pullQuote||textPhrase||chapter.title||'').trim();
        if(q)fixedText=P('quote',{layout:'quote',master:'D01-QUOTE',sectionId:chapter.sectionId,source:chapter,quote:q,quoteTone:'light',ctxQuoteFill:true});
      }
      const detail=(fixedText.text||fixedText.ctxQuoteFill)&&ctxPhoto&&(secondaryPhoto||ctxNote)?P('ctx-detail-sq',{
        layout:'ctx-detail-sq',master:'D01-CTX-DETAIL-SQ',sectionId:chapter.sectionId,source:chapter,
        photoIndex:ctxPhotoIndex,secondaryPhotoIndex:secondaryPhotoIndex>=0?secondaryPhotoIndex:null,
        mainPhotoAssetId:assetId(ctxPhoto,ctxPhotoIndex),secondaryPhotoAssetId:secondaryPhoto?assetId(secondaryPhoto,secondaryPhotoIndex):null,
        ctxState,ctxAccentType:secondaryPhoto?'secondary-photo':'handwritten-note',ctxHandwrittenNote:ctxNote,title:chapter.title,
        editorialAccentEditable:true,editorialOverrideKey:ctxKey,editorialSourcePageUid:ctxOwner?.uid||ctxOwner?.id||chapter.sourcePageUid,
        reusedOpeningPhoto:false
      }):null;
      if(detail){usedPhotoIndices.add(ctxPhotoIndex);usedPhotoSources.add(photoKey(ctxPhoto));if(secondaryPhoto){usedPhotoIndices.add(secondaryPhotoIndex);usedPhotoSources.add(photoKey(secondaryPhoto));}}
      const textFallback=detail?null:nextTextPage('right');
      // v327: the second spread mirrors from chapter to chapter (odd chapters: photographs on the right, even: on the left)
      const ctxMirror=Boolean(detail)&&chapterNoOf(chapter.sectionId)%2===0;
      if(ctxMirror)detail.ctxMirror=true;
      if(fixedText.ctxQuoteFill)fixedText.quoteSide=ctxMirror?'right':'left';
      if(fixedText.text||detail)spreads.push({id:`d01_chapter_${index+1}_${detail?'ctx_detail':'text_fallback'}`,master:detail?'D01-SPREAD-POST-OPENING-CTX':'D01-SPREAD-POST-OPENING-TEXT',sectionId:chapter.sectionId,left:ctxMirror?detail:fixedText,right:ctxMirror?fixedText:detail||textFallback,fixedRhythm:true,ctxSkipped:!detail,ctxMirror});
      const usablePhotoIndices=chapter.photos.map((photo,photoPosition)=>imageSource(photo)?photoPosition:-1).filter(photoPosition=>photoPosition>=0);
      let portraitGiven=false;
      // P01 — the hero's portrait (the author ticked «Портрет героя»): portrait
      // on the left, a short name/years/role block on the right; variants
      // rotate B → A → C.
      /* v405: the spread of a «Герой» sheet — the portrait (the sheet's photograph) on the left, or the light page left empty, and the
         name in hand, the years and the role on the right (light by default) */
      const heroSpread=pt=>{const uid=pt.page.uid||pt.page.id,h=pt.hero,src={photos:pt.photos,title:''};
        const shared={sectionId:chapter.sectionId,sourcePageUid:uid,source:src,photoIndex:0,p01Variant:'A',pageFormat:meta.format||'square',title:chapter.title};
        const left=pt.photos.length?P('p01-portrait',{...shared,layout:'p01-portrait',master:'D01-P01-PORTRAIT'}):P('blank',{meta:bookMeta,sectionId:chapter.sectionId,sourcePageUid:uid});
        const right=P('p01-text',{...shared,layout:'p01-text',master:'D01-P01-TEXT',heroName:h.name,heroYears:h.years,heroRole:h.role,heroNote:h.note});
        return {id:`d01_hero_${uid}`,master:'D01-SPREAD-P01',sectionId:chapter.sectionId,left,right,fixedRhythm:true,beat:'p01'};};
      const placePortrait=(photoIndex,nameHint)=>{
        const photo=chapter.photos[photoIndex];
        // The dark variant is only for a portrait whose edges are already
        // dark: a light studio background would turn into a grey haze.
        // A photo not yet measured (edgeTone empty) keeps the old rotation.
        const edgeTone=String(photo.edgeTone||'');
        const veryLight=Number(photo?.inferred?.brightness)>.6; /* v308: a very light photograph stands on the light page unless the author chose the dark */
        /* v332: the author's choice may carry the side too — «AL»/«CL» portrait on the left, «AR»/«CR» on the right (mirrored) */const hvRaw=String(photo.heroVariant||'').toUpperCase(),heroSide=/^[AC][LR]$/.test(hvRaw)?hvRaw[1]:'';
        let variant=String(hvRaw.slice(0,1)||(veryLight||edgeTone==='light'||edgeTone==='mid'?'A':edgeTone==='dark'?'C':['A','C'][portraitCount++%2])).toUpperCase()==='C'?'C':'A';
        if(variant==='C')(chapterAccents.dark++,lastDarkAt=spreads.length);
        const shared={sectionId:chapter.sectionId,source:chapter,photoIndex,p01Variant:variant,pageFormat:meta.format||'square',title:chapter.title};
        const heroName=String(photo.heroName||photo.people||photo.caption||nameHint||'').trim(),heroYears=String(photo.heroYears||photo.year||'').trim(),heroRole=String(photo.heroRole||'').trim(),heroNote=String(photo.heroNote||'').trim();
        // Without a name, years or role the right page would stand empty:
        // the chapter's text goes on there instead (or a quiet quote).
        /* v332: the name/years page by the portrait is back (it was taken away in v331 by mistake) */
        const right=heroName||heroYears||heroRole||heroNote
          ?P('p01-text',{...shared,layout:'p01-text',master:'D01-P01-TEXT',heroName,heroYears,heroRole,heroNote})
          :nextTextPage('right')||P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()});
        /* v329: a portrait spread close after another (within two spreads) is laid mirrored — the name on the left, the portrait on the right */
        const portraitPg=P('p01-portrait',{...shared,layout:'p01-portrait',master:'D01-P01-PORTRAIT'});
        const near=heroSide==='R'?true:heroSide==='L'?false:spreads.slice(-3).some(x=>x?.beat==='p01'&&!x.p01Mirror)&&right.kind==='p01-text';
        if(near){portraitPg.p01Mirror=true;right.p01Mirror=true;}
        spreads.push({master:'D01-SPREAD-P01',sectionId:chapter.sectionId,left:near?right:portraitPg,right:near?portraitPg:right,fixedRhythm:true,beat:'p01',p01Mirror:near||undefined});
        portraitGiven=true;
      };
      // Accent budget: per chapter at most one angled-card spread (T10, beside
      // the opening CTX), one text-over-photo page (T12) and one dark accent.
      const chapterAccents={t10:0,t12:0,dark:0};
      /* v333: a portrait that stood first in its sheet's stack opens before that sheet's episode (it stood before the chapter's whole
         beginning, and a part carried before the sheet came after it) */
      const heroFirst=new Set();
      // The hero's portrait comes right after the chapter opening, so a short
      // chapter never runs out of text before it (it used to end up paired
      // with another photo at the chapter's end).
      {
        // v306: …only when it is the first photo waiting in the stack (it jumped ahead of the photos laid before it)
        const waiting=usablePhotoIndices.filter(photoPosition=>!chapter.photos[photoPosition]._episodeOpening&&!usedPhotoIndices.has(photoPosition)&&!usedPhotoSources.has(photoKey(chapter.photos[photoPosition])));
        /* v333: only a portrait of the chapter's own first sheets (before its first episode or part) — one of a later sheet waits for its sheet */
        const first=waiting.length&&isPortraitHero(chapter.photos[waiting[0]])&&chapter.photos[waiting[0]].heroAfter!==true?waiting[0]:null;
        const hero=first!=null&&Number(chapter.photos[first]._sourcePageIndex??0)<nextWall()?first:null;if(first!=null&&hero==null)heroFirst.add(first);
        if(hero!=null){usedPhotoIndices.add(hero);usedPhotoSources.add(photoKey(chapter.photos[hero]));placePortrait(hero);}
      }
      let textSpreadStreak=detail?0:(fixedText.text?1:0);
      let darkFadeInserted=false;
      /* v328: a photograph belongs to its sheet — it is never laid before the text has reached its sheet, nor past an episode */
      const reachedSheet=()=>{let k=0;for(const run of chapter.runs){if(run.start<=sourceOffset){const q=chapter.pages.indexOf(run.page);if(q>k)k=q;}}return k;};
      /* v403 step 2: a photograph is anchored to a place in its sheet's text — the sheet's photographs share its text evenly (the first
         at the sheet's start); it is laid when the text has come within a page of that place, never long before or after it, so a
         change elsewhere in the chapter does not carry it to another spread (it could come out anywhere once its sheet began) */
      const anchorOf=(()=>{const at=new Map(),bySheet=new Map();usablePhotoIndices.forEach(position=>{const q=Number(chapter.photos[position]?._sourcePageIndex??0);if(!bySheet.has(q))bySheet.set(q,[]);bySheet.get(q).push(position);});
        bySheet.forEach((list,q)=>{const run=chapter.runs.find(r=>chapter.pages.indexOf(r.page)===q)||[...chapter.runs].reverse().find(r=>chapter.pages.indexOf(r.page)<q);const start=run?(chapter.pages.indexOf(run.page)===q?run.start:run.end):0,len=run&&chapter.pages.indexOf(run.page)===q?Math.max(0,run.end-run.start):0;
          list.forEach((position,j)=>at.set(position,start+Math.round(len*j/list.length)));});return position=>at.get(position)??0;})();
      const anchorAhead=3900;
      const reached=photoPosition=>{const q=Number(chapter.photos[photoPosition]?._sourcePageIndex??0);return q<=reachedSheet()&&q<nextWall()&&anchorOf(photoPosition)<=sourceOffset+anchorAhead;};
      const nextVisualPhoto=()=>{
        const wall=nextWall();const unused=usablePhotoIndices.find(photoPosition=>reached(photoPosition)&&!usedPhotoIndices.has(photoPosition)&&!usedPhotoSources.has(photoKey(chapter.photos[photoPosition]))&&!isPortraitHero(chapter.photos[photoPosition])&&!(Number(chapter.photos[photoPosition]._sourcePageIndex??-1)>=wall));
        if(unused!=null){usedPhotoIndices.add(unused);usedPhotoSources.add(photoKey(chapter.photos[unused]));return unused;}
        return -1;
      };
      // Chapter ending, as a typesetter would close it: when the last page
      // would be a stub of a few lines the preceding pages give up a few
      // lines each, keeping facing pages level.
      // Every trial re-measures the untouched source; on any doubt the
      // original pagination is restored.
      // The same closes an episode before the next one opens (endOffset is
      // then the next episode's start). A stub is judged by its text, not by
      // column height, which a tall margin note can inflate.
      function balanceChapterEnding(endOffset=chapter.text.length){
        // Every column runs to the common bottom margin, as in an ordinary
        // book; pages before a chapter's or episode's end are no longer
        // shortened to lift a short tail (the author found it wrong).
        if(meta.balanceEndings!==true)return;
        const maximumBorrow=4,minimumChars=700;
        const textSpreads=spreads.slice(segmentSpreadStart).filter(spread=>['D01-SPREAD-POST-OPENING-TEXT','D01-SPREAD-POST-OPENING-CTX','D01-SPREAD-TEXT-RHYTHM','D01-SPREAD-TEXT-PHOTO-RHYTHM','D01-SPREAD-HSPREAD-TOP','D01-SPREAD-T06','D01-SPREAD-T07','D01-SPREAD-T12'].includes(spread.master));
        const last=textSpreads.at(-1);
        if(!last)return;
        const isText=page=>Boolean(page?.measuredFlow&&page.sourceRange&&page.sectionId===chapter.sectionId);
        const finalSide=isText(last.right)?'right':isText(last.left)?'left':'';
        if(!finalSide||last[finalSide].sourceRange.end!==endOffset)return;
        const final={page:last[finalSide],side:finalSide};
        // Donors are the text pages just before the final page: its facing
        // page, or the whole previous spread (including the chapter opening),
        // each giving up the same number of lines so facing pages stay level.
        const chapterSpreads=spreads.slice(segmentSpreadStart),previous=chapterSpreads[chapterSpreads.indexOf(last)-1];
        const donors=finalSide==='right'
          ?(isText(last.left)?[{page:last.left,side:'left'}]:[])
          :['left','right'].filter(side=>isText(previous?.[side])).map(side=>({page:previous[side],side}));
        const chain=[...donors,final];
        if(chain.some((item,i)=>i&&chain[i-1].page.sourceRange.end!==item.page.sourceRange.start))return;
        const reflow=(items,limits)=>{
          rest=chapter.text.slice(items[0].page.sourceRange.start);sourceOffset=items[0].page.sourceRange.start;
          items.forEach((item,i)=>{
            item.page.balanceTrial=true;
            if(limits[i]>0)item.page.flowLineLimit=limits[i];else delete item.page.flowLineLimit;
            consume(item.page,item.side);
          });
          return sourceOffset===endOffset&&items.every(item=>item.page.text);
        };
        const attempt=(items,limits)=>{try{return reflow(items,limits);}catch(error){return false;}};
        const fullLines=item=>item.page.measuredFlow?.fullLines||0;
        // The final page is not balanced: its left column runs to the common
        // bottom margin and the rest goes to the right column, as on every
        // other page. Only a stub (too little text) borrows lines from the
        // pages before it.
        const fulls=donors.map(fullLines);
        let settled=false;
        for(let borrow=0;borrow<=(donors.length?maximumBorrow:0)&&!settled;borrow++){
          const limits=donors.map((donor,i)=>borrow?fulls[i]-borrow:0);
          if(limits.some(limit=>limit<0)||!attempt(chain,[...limits,0]))continue;
          if(String(final.page.text||'').length>=minimumChars||borrow===maximumBorrow||!donors.length)settled=true;
        }
        if(!settled)reflow(chain,chain.map(()=>0));
        for(const item of chain)delete item.page.balanceTrial;
      }
      /* v333: the photographs of the sheets before an episode, a part or the chapter's end are laid by one rule — a sheet carried in
         «Рукопись» to the end of its chapter keeps its spreads (the chapter's end laid them anew in another way) */
      /* v333: a document's spreads, laid in its place in the chapter or at its end */
      function layDocs(list){
      const splitDocument=text=>{
        const sentences=String(text||'').match(/[^.!?…]+[.!?…»"]*\s*/gu)||[];
        // A page of the handwritten transcript holds ~22 lines of ~100
        // characters; it is filled to ~2050 characters, cut at a sentence end.
        const pages=[];let current='';const limit=2050;
        for(const sentence of sentences){
          if(current&&(current+sentence).trim().length>limit){pages.push(current.trim());current='';}
          current+=sentence;
        }
        if(current.trim())pages.push(current.trim());
        return pages.length?pages:[String(text||'')];
      };
      /* v328: a short document without a scan and without an explanation takes one page — two such stand on one spread
         (a spread with one line on the left and an empty page on the right read as unfinished) */
      let soloDoc=null;const flushSolo=()=>{if(!soloDoc)return;spreads.push({master:'D01-SPREAD-DOCUMENT',sectionId:chapter.sectionId,left:soloDoc,right:P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()}),docSolo:true});soloDoc=null;};
      for(const document of list){
        const source={...document,photos:document.photos||[]};
        /* v330: a scan with nothing to read beside it (no text, no explanation) is one page too — the caption stands under the scan, no empty ruled sheet */
        const bareScan=source.photos.length&&!String(document.text||'').trim()&&!String(document.explanation||document.comment||'').trim();
        if(bareScan||(!source.photos.length&&!String(document.explanation||document.comment||'').trim()&&splitDocument(document.text).length<=1)){const pg=P('document',{layout:'document-letter',master:'D01-DOCUMENT',source,title:document.title,text:bareScan?'':document.text||'',noScan:!bareScan});
          if(soloDoc){spreads.push({master:'D01-SPREAD-DOCUMENT',sectionId:chapter.sectionId,left:soloDoc,right:pg,docSolo:true});soloDoc=null;}else soloDoc=pg;continue;}
        flushSolo();
        const parts=source.photos.length?[]:splitDocument(document.text);
        if(parts.length>1){
          const pages=parts.map((copy,index)=>P('document',{layout:'document-letter',master:'D01-DOCUMENT',source,title:index?`${document.title||'Архивный документ'} · продолжение`:document.title,text:copy}));
          pages.push(P('document-comment',{master:'D01-DOCUMENT-COMMENT',source,title:document.title,text:document.explanation||document.comment||'',transcript:'',note:String(document.explanation||document.comment||'')}));
          for(let at=0;at<pages.length;at+=2)spreads.push({master:at?'D01-SPREAD-DOCUMENT-CONTINUATION':'D01-SPREAD-DOCUMENT',sectionId:chapter.sectionId,left:pages[at],right:pages[at+1]||P('blank',{meta:bookMeta})});
          continue;
        }
        spreads.push({master:'D01-SPREAD-DOCUMENT',sectionId:chapter.sectionId,left:P('document',{layout:'document-letter',master:'D01-DOCUMENT',source,title:document.title,text:document.text||'',noScan:!source.photos.length}),right:P('document-comment',{master:'D01-DOCUMENT-COMMENT',source,title:document.title,text:document.explanation||document.comment||'',transcript:(source.photos.length?String(document.text||''):''),note:String(document.explanation||document.comment||'')})});
      }
      flushSolo();
      }
      const layBefore=(before,episode)=>{
            const mark=position=>{usedPhotoIndices.add(position);usedPhotoSources.add(photoKey(chapter.photos[position]));return position;};
            const large=position=>P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:mark(position),title:chapter.title});
            const last=spreads[spreads.length-1];
            if(before.length&&last&&last.sectionId===chapter.sectionId&&last.left&&!last.right&&!isPortraitHero(chapter.photos[before[0]]))last.right=large(before.shift());
            // v307: these spreads have their choices too (a long photo may take the whole spread), and a wide photo alone on a
            // spread breaks the run of pairs (all the spreads looked alike)
            const longPhoto=position=>photoAspect(chapter.photos[position])>=1.3,pref=position=>String(chapter.photos[position]?.layoutPreference||'');
            const optsFor=list=>{const by={};list.forEach(q=>{const id=chapter.photos[q]?.id;if(id)by[id]=[...['pair','quoteband','photoquote','closing3'],...(longPhoto(q)?['panorama']:[])];});return by;};/* v328: two photographs alone have their choices too */
            let lastWide=false;
            while(before.length){const position=before.shift();
              if(isPortraitHero(chapter.photos[position])){mark(position);placePortrait(position,episode&&Number(chapter.photos[position]._sourcePageIndex)===episode.pageIndex?[episode.title,episode.line].map(x=>String(x||'').trim()).find(x=>x&&x.length<=48):'');continue;}
              if(longPhoto(position)&&pref(position)!=='pair'&&(pref(position)==='panorama'||(!lastWide&&photoAspect(chapter.photos[position])>=1.45))){mark(position);lastWide=true;
                const base={layout:'panorama',master:'D01-PANORAMA',sectionId:chapter.sectionId,source:chapter,photoIndex:position,panorama:true,title:chapter.title};
                spreads.push({master:'D01-SPREAD-PANORAMA',sectionId:chapter.sectionId,left:P('photo',{...base,panoramaSide:'left'}),right:P('photo',{...base,panoramaSide:'right',hideCaption:true}),fixedRhythm:true,beat:'panorama',beatOptions:['pair','quoteband','photoquote','closing3','panorama'],beatOptionsByPhoto:optsFor([position])});continue;}
              lastWide=false;
              /* v328: the author's choice for these photographs — a photo with a quote, the quote band, both on one page facing a quote */
              {const w=pref(position);if(['quoteband','photoquote','closing3'].includes(w)){const allOpts=['pair','quoteband','photoquote','closing3','panorama'];const pausePg=()=>P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()});
                const nx=w!=='photoquote'&&before.length&&!isPortraitHero(chapter.photos[before[0]])?before.shift():null;
                if(w==='photoquote'||nx==null){spreads.push({master:'D01-SPREAD-PHOTO-CLOSING',sectionId:chapter.sectionId,left:large(position),right:pausePg(),fixedRhythm:true,beat:'photoquote',beatOptions:allOpts,beatOptionsByPhoto:optsFor([position])});continue;}
                if(w==='quoteband'){const shared={layout:'x-quote-band',master:'D01-X-QUOTE-BAND',sectionId:chapter.sectionId,source:chapter,title:chapter.title};mark(position);mark(nx);
                  spreads.push({master:'D01-SPREAD-PHOTO-CLOSING',sectionId:chapter.sectionId,left:P('quote-band',{...shared,photoIndex:position,quoteSource:chapter.text,avoidAccents:usedAccents.slice(),bandSide:'left'}),right:P('quote-band',{...shared,photoIndex:nx,bandSide:'right'}),fixedRhythm:true,beat:'quoteband',beatOptions:allOpts,beatOptionsByPhoto:optsFor([position,nx])});continue;}
                mark(position);mark(nx);spreads.push({master:'D01-SPREAD-PHOTO-CLOSING',sectionId:chapter.sectionId,left:P('two-photo',{layout:'photo-duo',master:'D01-TWO-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndices:[position,nx],title:chapter.title}),right:pausePg(),fixedRhythm:true,beat:'closing3',beatOptions:allOpts,beatOptionsByPhoto:optsFor([position,nx])});continue;}}
              /* v315: photo spreads in a row are not all alike — the second of a run lays three or four photos together on one page
                 (as the album does) beside a large one, the third gives one photo the soft oval; then the pairs come again */
              const plain=q=>q!=null&&!isPortraitHero(chapter.photos[q])&&!(pref(q)==='panorama'&&longPhoto(q))&&!pref(q).replace('auto','');
              const prevSp=spreads[spreads.length-1],prevPair=prevSp?.sectionId===chapter.sectionId&&prevSp.beat==='pair';photoRunV315=prevPair?photoRunV315+1:0;
              if(photoRunV315%3===1&&plain(position)){const group=[position];while(group.length<4&&before.length&&plain(before[0]))group.push(before.shift());
                if(group.length>=3){const big=before.length&&plain(before[0])?before.shift():null;group.forEach(mark);
                  spreads.push({master:'D01-SPREAD-PHOTO-MOSAIC',sectionId:chapter.sectionId,left:P('mosaic',{layout:'mosaic',master:'D01-MOSAIC',sectionId:chapter.sectionId,source:chapter,photoIndices:group,title:chapter.title}),right:big!=null?large(big):P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()}),fixedRhythm:true,beat:'mosaic',beatOptions:['pair','quoteband','photoquote','closing3','panorama'],beatOptionsByPhoto:optsFor(group)});continue;}
                for(let q=group.length-1;q>=1;q--)before.unshift(group[q]);}
              if(photoRunV315%3!==0&&plain(position)){const next=before.length&&plain(before[0])?before.shift():null;
                spreads.push({master:'D01-SPREAD-PHOTO-VIGNETTE',sectionId:chapter.sectionId,left:P('vignette',{layout:'x-vignette',master:'D01-X-VIGNETTE',sectionId:chapter.sectionId,source:chapter,photoIndex:mark(position),title:chapter.title,pageFormat:meta.format||'square'}),right:next!=null?large(next):P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()}),fixedRhythm:true,beat:'vignette',beatOptions:['pair','quoteband','photoquote','closing3','panorama'],beatOptionsByPhoto:optsFor([position])});continue;}
              const next=before.length&&!isPortraitHero(chapter.photos[before[0]])&&!(pref(before[0])==='panorama'&&longPhoto(before[0]))?before.shift():null;
              spreads.push({master:'D01-SPREAD-PHOTO-CLOSING',sectionId:chapter.sectionId,left:large(position),right:next!=null?large(next):P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()}),fixedRhythm:true,beat:'pair',beatOptions:['pair','quoteband','photoquote','closing3','panorama'],beatOptionsByPhoto:optsFor([position,next].filter(q=>q!=null))});}
      };
      while(rest){
        /* v328: only blank lines left before the next episode or part (the sheets' joining) — no page is made of them */
        {const nx=episodes.find(item=>!item.opened&&item.offset>sourceOffset&&item.offset<Number.MAX_SAFE_INTEGER);if(nx&&!chapter.text.slice(sourceOffset,nx.offset).replace(/[\s\u2060-\u2064]/gu,''))nx.offset=sourceOffset;/* the episode takes them in */}
        const episode=pendingEpisode();
        if(episode&&episode.isDoc){balanceChapterEnding(episode.offset);episodeStart(episode);episode.opened=true;
          {const pi=episode.doc._pageIndex,before=usablePhotoIndices.filter(pos=>!usedPhotoIndices.has(pos)&&!usedPhotoSources.has(photoKey(chapter.photos[pos]))&&!chapter.photos[pos]._episodeOpening&&Number(chapter.photos[pos]._sourcePageIndex??-1)>=0&&Number(chapter.photos[pos]._sourcePageIndex??-1)<pi);if(before.length)layBefore(before,null);}
          layDocs([episode.doc]);episode.doc._laid=true;continue;}
        if(episode&&episode.isPart){balanceChapterEnding(episode.offset);episodeStart(episode);episode.opened=true;const pt=episode.part,uid=pt.page.uid||pt.page.id;
          /* v318: as before an episode, the photographs of the sheets before a part are laid before it (a part carried in «Рукопись»
             after a sheet came before that sheet's photographs) */
          {const nr=(chapter.runs||[]).find(r=>r.start===pt.at),pi=nr?chapter.pages.indexOf(nr.page):(pt.at===Number.MAX_SAFE_INTEGER?chapter.pages.length:-1),mk=pos=>{usedPhotoIndices.add(pos);usedPhotoSources.add(photoKey(chapter.photos[pos]));return pos;};
            const lg=pos=>P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:mk(pos),title:chapter.title});
            const src=pos=>Number(chapter.photos[pos]._sourcePageIndex??-1);
            const before=pi<0?[]:usablePhotoIndices.filter(pos=>!usedPhotoIndices.has(pos)&&!usedPhotoSources.has(photoKey(chapter.photos[pos]))&&!chapter.photos[pos]._episodeOpening&&src(pos)>=0&&src(pos)<pi);
            /* v333: by the same rule as before an episode */if(before.length)layBefore(before,null);}
          if(pt.hero){spreads.push(heroSpread(pt));textSpreadStreak=0;continue;}
          const right=P('part',{master:'D01-PART',sectionId:chapter.sectionId,sourcePageUid:uid,partSign:pt.sign,partTitle:pt.title,partText:pt.text,partTop:pt.top,partFoot:pt.foot,meta:bookMeta});
          const left=pt.photos.length?P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,sourcePageUid:uid,source:{photos:pt.photos,title:''},photoIndex:0,title:''}):P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:rest,avoidAccents:usedAccents.slice()});
          spreads.push({id:`d01_ipart_${uid}`,master:'D01-SPREAD-PART',sectionId:chapter.sectionId,left,right});continue;}
        if(episode){
          // Close the previous episode's text as at a chapter end.
          balanceChapterEnding(episode.offset);episodeStart(episode);
          // The pause beside the closed text quotes it as it now stands.
          const closing=spreads.at(-1);
          if(closing?.right?.kind==='t08-pause'&&closing.left?.text){closing.right.quoteSource=closing.left.text;closing.right.avoidAccents=usedAccents.slice();}
          // Episode opening: a small archive photo with a handwritten caption,
          // facing the episode title, a long handwritten line and the text.
          // v306: the book keeps the manuscript's order — the photos of the sheets before this episode are laid before it opens (the
          // episode came first and they all piled up after it)
          const before=usablePhotoIndices.filter(position=>!usedPhotoIndices.has(position)&&!usedPhotoSources.has(photoKey(chapter.photos[position]))&&!chapter.photos[position]._episodeOpening&&(Number(chapter.photos[position]._sourcePageIndex||0)<episode.pageIndex||(Number(chapter.photos[position]._sourcePageIndex||0)===episode.pageIndex&&isPortraitHero(chapter.photos[position])&&(chapter.photos[position].heroAfter===false||(chapter.photos[position].heroAfter!==true&&(heroFirst.has(position)||chapter.photos[position].manualPlace!==true)))))); /* v333: «heroAfter» — the author put the portrait after (true) or before (false) the episode's opening in «Рукопись» */ /* v310: a hero's portrait laid on the episode's own sheet opens before the episode */
          /* v410: an episode always starts on a new page — the text before it ended on a left page, so the episode opens on the right
             page of that same spread (no pause between); only an episode with its own opening photo, or photos still to lay, opens a spread */
          if(closing?.right?._episodeGap&&closing.left?.text&&episode.photoPosition<0&&!before.length){episode.opened=true;lastOpeningQuote=false;
            closing.right=nextTextPage('right',{episodeOpening:{title:episode.title,line:episode.line,no:episodes.indexOf(episode)+1,chapterNo:chapterNoOf(chapter.sectionId)},rhythmSide:'opening'});
            segmentSpreadStart=spreads.length-1;textSpreadStreak=0;continue;}
          layBefore(before,episode);
          episode.opened=true;
          const photoIndex=episode.photoPosition;
          let photoPage;
          if(photoIndex>=0){usedPhotoIndices.add(photoIndex);usedPhotoSources.add(photoKey(chapter.photos[photoIndex]));
            photoPage=P('episode-photo',{layout:'episode-photo',master:'D01-EPISODE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex,handCaption:episode.caption,title:chapter.title,pageFormat:meta.format||'square'});}
          // v126: an episode without its own photograph faces its title with a quote of its own words —
          // v274: unless the last opening was a quote too: then a free photo of the chapter opens it, with its caption by hand
          // (a photo the author chose a composition for is left to that composition)
          else{
            const free=lastOpeningQuote?usablePhotoIndices.filter(position=>/* v328: only a photo of the episode's own sheet */Number(chapter.photos[position]?._sourcePageIndex??-1)===episode.pageIndex&&!usedPhotoIndices.has(position)&&!usedPhotoSources.has(photoKey(chapter.photos[position]))&&!isPortraitHero(chapter.photos[position])&&!String(chapter.photos[position]?.layoutPreference||'').replace('auto','')):[];
            if(free.length){const position=free[0],photo=chapter.photos[position];usedPhotoIndices.add(position);usedPhotoSources.add(photoKey(photo));
              photoPage=P('episode-photo',{layout:'episode-photo',master:'D01-EPISODE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:position,handCaption:[String(photo.caption||'').trim(),String(photo.year||'').trim()].filter(Boolean).join(', '),title:chapter.title,pageFormat:meta.format||'square'});}
            /* v314: no free photo after a quote-opening either — the pause page (a quote of another look) instead of the same quote page twice */
            else if(lastOpeningQuote)photoPage=P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:String(chapter.text||'').slice(episode.offset,episode.offset+4000),avoidAccents:usedAccents.slice()});
            else photoPage=P('quote',{layout:'quote',master:'D01-QUOTE',sectionId:chapter.sectionId,source:chapter,quote:episode.quote||episode.line||episode.title,quoteTone:'light'});
          }
          // v307: the author may give the episode's photo the whole page (a map, a large picture) instead of the small one
          if(photoPage?.kind==='episode-photo'&&String(chapter.photos[photoPage.photoIndex]?.layoutPreference||'')==='episode-large')photoPage=P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:photoPage.photoIndex,title:chapter.title});
          lastOpeningQuote=photoPage.kind==='quote';
          const opening=nextTextPage('right',{episodeOpening:{title:episode.title,line:episode.line,no:episodes.indexOf(episode)+1,chapterNo:chapterNoOf(chapter.sectionId)},rhythmSide:'opening'});
          segmentSpreadStart=spreads.length;
          spreads.push({master:'D01-SPREAD-EPISODE-OPENING',sectionId:chapter.sectionId,left:photoPage,right:opening,fixedRhythm:true,beat:photoPage.photoIndex!=null&&photoPage.kind!=='quote'?'episode':undefined});
          textSpreadStreak=0;
          continue;
        }
        const unusedNow=usablePhotoIndices.filter(photoPosition=>reached(photoPosition)&&!usedPhotoIndices.has(photoPosition)&&!usedPhotoSources.has(photoKey(chapter.photos[photoPosition])));
        const photoBeatAvailable=unusedNow.some(photoPosition=>!isPortraitHero(chapter.photos[photoPosition]))||(unusedNow.some(photoPosition=>isPortraitHero(chapter.photos[photoPosition])&&!chapter.photos[photoPosition]._episodeOpening));
        // The chapter's last text (about one spread, ~7000 characters) goes beside a waiting
        // photo rather than leaving the photos to pile up after it.
        const lastTextWithPhoto=rest.length<7500&&unusedNow.some(photoPosition=>!isPortraitHero(chapter.photos[photoPosition])||!chapter.photos[photoPosition]._episodeOpening);
        // Photos are spread through the chapter: when the photos still waiting
        // need more beats (about 1.6 photos each) than there are text pages
        // left (~3900 characters a page), a beat comes without waiting for
        // whole text spreads, so they do not pile up after the last text.
        const photoPressure=unusedNow.length/1.6>Math.max(1,rest.length/3900);
        // A demo/acceptance book with a list of required beats places them without waiting for text spreads.
        // v403: a photograph whose place in the text has come is laid at once (after one spread of text), not when the rhythm's turn comes
        const anchorDue=textSpreadStreak>=1&&unusedNow.some(photoPosition=>!isPortraitHero(chapter.photos[photoPosition])&&anchorOf(photoPosition)<=sourceOffset);
        if(photoBeatAvailable&&(textSpreadStreak>=textSpreadsBetweenPhotos||anchorDue||lastTextWithPhoto||photoPressure||forcedBeatQueue.length>0)){
          const free=usablePhotoIndices.filter(photoPosition=>reached(photoPosition)&&!usedPhotoIndices.has(photoPosition)&&!usedPhotoSources.has(photoKey(chapter.photos[photoPosition])));
          const portraitHeroes=free.filter(photoPosition=>isPortraitHero(chapter.photos[photoPosition])&&!chapter.photos[photoPosition]._episodeOpening);
          const unused=free.filter(photoPosition=>!portraitHeroes.includes(photoPosition));
          // A photo the author gave a composition goes into it itself: it leads
          // every pool below (the beat used to take the chapter's first photo).
          const authorPhoto=unused.find(photoPosition=>{const choice=String(chapter.photos[photoPosition]?.layoutPreference||'');return choice&&choice!=='auto'&&choice in photoBeatWeights;});
          if(authorPhoto!=null){unused.splice(unused.indexOf(authorPhoto),1);unused.unshift(authorPhoto);}
          const byAuthor=(a,b)=>(b===authorPhoto)-(a===authorPhoto);
          const take=photoPosition=>{usedPhotoIndices.add(photoPosition);usedPhotoSources.add(photoKey(chapter.photos[photoPosition]));return photoPosition;};
          const wide=unused.filter(photoPosition=>photoAspect(chapter.photos[photoPosition])>=1.45);
          // Wide frames are kept for a panorama; other beats use them last.
          // v317: where the author put photographs by hand in «Рукопись» they come in the order they lie (the director chooses only how)
          const keepOrder=authorPhoto==null&&chapter.photos.some(photo=>photo?.manualPlace===true);
          const ordinaryAll=keepOrder?unused.slice():[...unused.filter(photoPosition=>!wide.includes(photoPosition)),...wide].sort(byAuthor);
          // Multi-photo beats draw from one tone only; unknown tone fits either.
          const toneGroup=tone=>ordinaryAll.filter(photoPosition=>{const t=toneOf(chapter.photos[photoPosition]);return !t||t===tone;});
          const firstTone=ordinaryAll.map(photoPosition=>toneOf(chapter.photos[photoPosition])).find(Boolean)||'';
          const ordinary=keepOrder?ordinaryAll:firstTone?(toneGroup(firstTone).length>=2?toneGroup(firstTone):toneGroup(firstTone==='bw'?'color':'bw').length>=2?toneGroup(firstTone==='bw'?'color':'bw'):ordinaryAll):ordinaryAll;
          // H-SPREAD needs a horizontal frame and enough text for both pages
          // under it (roughly 1200 characters a page at this geometry).
          // The spread window is very wide, so only clearly horizontal frames
          // (≥ 1.7 : 1) avoid an aggressive crop.
          const horizontal=unused.filter(photoPosition=>photoAspect(chapter.photos[photoPosition])>=1.7);
          const spreadable=unused.filter(photoPosition=>photoAspect(chapter.photos[photoPosition])>=1.3);
          // T06: a vertical or square hero plus two related frames that are not
          // both vertical, and a real block of text for the facing page.
          const heroes=ordinary.filter(photoPosition=>photoAspect(chapter.photos[photoPosition])<=1.05);
          const t06Hero=heroes[0];
          const t06Pair=ordinary.filter(photoPosition=>photoPosition!==t06Hero).slice(0,2);
          const t06Fits=t06Hero!=null&&t06Pair.length===2&&!t06Pair.every(photoPosition=>photoAspect(chapter.photos[photoPosition])<.85)&&rest.length>1500;
          // T07: the first approved grid the unused frames really fit
          // (H ≥ 1.2, V ≤ 0.85, otherwise S); 2×2 squares only as a last option.
          const shape=photoPosition=>{const ratio=photoAspect(chapter.photos[photoPosition]);return ratio>=1.2?'H':ratio<=.85?'V':'S';};
          const pickShapes=list=>{const pool=[...ordinary],chosen=[];for(const want of list){const at=pool.findIndex(photoPosition=>shape(photoPosition)===want);if(at<0)return null;chosen.push(pool.splice(at,1)[0]);}return chosen;};
          const t07=[['B',['H','S','S']],['C',['V','S','S']],['F',['V','V','S']],['A',['H','H']],['E',['V','V']],['D',['S','S','S','S']]].map(([variant,list])=>({variant,indices:pickShapes(list)})).find(option=>option.indices);
          const t07Fits=Boolean(t07)&&rest.length>1200;
          // T08: one truly vertical frame and at least a column of text.
          const t08Photo=ordinary.find(photoPosition=>photoAspect(chapter.photos[photoPosition])<=.85);
          const t08Fits=t08Photo!=null&&rest.length>900;
          // T10: a main frame (the widest available) plus a different card frame.
          // A panorama-wide frame (≥ 1.9) would leave the page empty above and below
          // and shrink the card, so it is kept for the panorama beat.
          const t10Main=[...ordinary].filter(photoPosition=>photoAspect(chapter.photos[photoPosition])<1.9).sort((a,b)=>byAuthor(a,b)||photoAspect(chapter.photos[b])-photoAspect(chapter.photos[a]))[0];
          const t10Card=ordinary.find(photoPosition=>photoPosition!==t10Main);
          const t10Fits=t10Main!=null&&t10Card!=null&&rest.length>900;
          // T12: a photograph the author gave a caption and a short story
          // (up to 60 words) — that text is what the page carries.
          const t12Photo=ordinary.find(photoPosition=>t12Eligible(chapter.photos[photoPosition]));
          const t12Fits=t12Photo!=null&&rest.length>900;
          // The author's favourite compositions from the old preview, now laid
          // out by the engine with the text flowing through the book:
          // photo across 1.5 pages, a photo dissolving into paper or a dark
          // sheet, a dark vignette spread, two large photos, a mosaic and a
          // pair of photos under a quote.
          const railPhoto=[...unused].filter(photoPosition=>photoAspect(chapter.photos[photoPosition])>=1.2).sort((a,b)=>byAuthor(a,b)||photoAspect(chapter.photos[b])-photoAspect(chapter.photos[a]))[0];
          const fadePhoto=ordinary[0];
          const extraFits={rail:railPhoto!=null&&rest.length>1500,fade:fadePhoto!=null&&rest.length>1500,darkside:fadePhoto!=null&&rest.length>1500&&darkOk(),
            darkfade:fadePhoto!=null&&darkOk()&&rest.length>1500,overlay:fadePhoto!=null&&rest.length>1500&&darkOk(),darkgrad:fadePhoto!=null&&photoAspect(chapter.photos[fadePhoto])>=1.3&&!chapter.photos[fadePhoto]?.isDocument&&rest.length>2600&&darkOk(),/* v277: under a whole spread only a horizontal photograph (an upright one or a document was blown up across it) */
            darkpair:ordinary.length>=2&&rest.length>2600&&darkOk(),textphotos:ordinary.length>=1&&rest.length>1500,pair:ordinary.length>=2,mosaic:ordinary.length>=4&&rest.length>1200,quoteband:ordinary.length>=2&&rest.length>0};
          const eligible=Object.entries(photoBeatWeights).filter(([beat])=>beat!==lastPhotoBeat&&!(['t06','t07','t08','t10','t12',...Object.keys(extraFits)].includes(beat)&&recentPhotoBeats.includes(beat))&&(beat in extraFits?extraFits[beat]:beat==='t12'?t12Fits&&!chapterAccents.t12:beat==='t10'?t10Fits&&!chapterAccents.t10:beat==='t08'?t08Fits:beat==='t07'?t07Fits:beat==='t06'?t06Fits:beat==='hspread'?spreadable.length>0&&rest.length>2600:beat==='panorama'?spreadable.length>0:beat==='three'?ordinary.length>=3:beat==='two'?ordinary.length>=2:unused.length>0));
          // What else would fit here: the preview offers exactly these.
          const beatOptions=eligible.map(([id])=>id);
          // Which of those compositions can really show a given photo: a
          // panorama needs that photo to be wide, T08 vertical, and so on. The
          // preview offers a photo only these, so every choice changes the
          // spread instead of sending the photo off to another one.
          const ratioOf=photoPosition=>photoAspect(chapter.photos[photoPosition]);
          const beatTakes=(candidate,photoPosition)=>{const r=ratioOf(photoPosition);
            if(candidate==='panorama'||candidate==='hspread')return spreadable.includes(photoPosition); // v306: any long photo may take the whole spread
            if(candidate==='rail')return r>=1.2;
            if(candidate==='t08')return r<=.85&&ordinary.includes(photoPosition);
            if(candidate==='t06')return ordinary.includes(photoPosition)&&(r<=1.05||t06Pair.includes(photoPosition));
            if(candidate==='t07')return Boolean(t07?.indices?.includes(photoPosition));
            if(candidate==='t10')return ordinary.includes(photoPosition)&&r<1.9;
            if(candidate==='t12')return t12Eligible(chapter.photos[photoPosition]);
            if(['single','fade','overlay','darkside','darkfade','darkgrad','two','three','pair','mosaic','quoteband','darkpair','textphotos'].includes(candidate))return ordinary.includes(photoPosition);
            return true;};
          if(keepOrder&&unused.length){const first=unused[0],own=eligible.filter(([candidate])=>beatTakes(candidate,first)&&!['rail','t12','t07'].includes(candidate)||(['panorama','hspread'].includes(candidate)&&spreadable.includes(first)));if(own.length)eligible.splice(0,eligible.length,...own);}
          const beatOptionsByPhoto={};
          unused.forEach(photoPosition=>{const id=chapter.photos[photoPosition]?.id;if(id)beatOptionsByPhoto[id]=beatOptions.filter(candidate=>beatTakes(candidate,photoPosition));});
          const darkPool=darkDue()?eligible.filter(([candidate])=>['darkside','darkfade','darkgrad','darkpair'].includes(candidate)):[];
          const pool=darkPool.length?darkPool:eligible;
          let pick=photoBeatRandom()*pool.reduce((sum,[,weight])=>sum+weight,0);
          // meta.forcePhotoBeat lets acceptance checks request one beat when it is eligible.
          const forcedQueue=Array.isArray(meta.forcePhotoBeat)?forcedBeatQueue:[meta.forcePhotoBeat];
          // The author's choice from «Сменить композицию» (kept on the photo as
          // layoutPreference) wins whenever that composition fits here.
          const authorChoice=unused.map(photoPosition=>[photoPosition,String(chapter.photos[photoPosition]?.layoutPreference||'')]).map(([photoPosition,choice])=>beatTakes(choice,photoPosition)&&eligible.find(([candidate])=>candidate===choice)).find(Boolean);
          const forced=forcedQueue.map(wanted=>eligible.find(([candidate])=>candidate===wanted)).find(Boolean)||authorChoice||(portraitHeroes.length&&(!unused.length||portraitHeroes[0]<Math.min(...unused))?['p01',0]:null); // v305: the hero's portrait waits its turn in the stack — photos laid before it go first
          const beat=(forced||pool.find(([,weight])=>(pick-=weight)<0)||pool.at(-1)||['single'])[0];
          if(Array.isArray(meta.forcePhotoBeat)&&forcedBeatQueue.includes(beat))forcedBeatQueue.splice(forcedBeatQueue.indexOf(beat),1);
          lastPhotoBeat=beat;recentPhotoBeats=[...recentPhotoBeats,beat].slice(-3);
          if(beat==='p01'){
            placePortrait(take(portraitHeroes[0]));textSpreadStreak=0;
            continue;
          }
          if(beat==='t12'){
            const photoIndex=take(t12Photo),photo=chapter.photos[photoIndex];
            // Text goes to the side away from the subject; light and dark alternate.
            const focalX=Number.isFinite(Number(photo.focalX))?Number(photo.focalX):50;
            const side=focalX<45?'right':focalX>55?'left':'right';
            // The dark tone needs a photograph that is dark where the text lies.
            const textSideTone=String((side==='right'?photo.rightTone:photo.edgeTone)||'');
            let tone=String(photo.t12Tone||(textSideTone==='light'?'A':['A','B'][t12Count++%2])).toUpperCase()==='B'?'B':'A';
            if(tone==='B'&&!darkOk())tone='A';
            if(tone==='B')(chapterAccents.dark++,lastDarkAt=spreads.length);chapterAccents.t12++;
            const textPage=nextTextPage('left');
            const photoPage=P('t12-photo',{layout:'t12-photo',master:'D01-T12',sectionId:chapter.sectionId,source:chapter,photoIndex,title:chapter.title,t12Tone:tone,t12Side:side,
              t12Kicker:placeLabel(photo.place)||String(photo.year||'').trim(),t12Title:String(photo.caption||'').trim(),t12Text:String(photo.story||'').trim()});
            spreads.push({master:'D01-SPREAD-T12',sectionId:chapter.sectionId,left:textPage,right:photoPage,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='t10'){
            // Geometry in spread coordinates (left page 0–1000, right 1000–2000).
            const pageH=meta.format==='portrait'?1196:1000,pad=70,mainRatio=photoAspect(chapter.photos[t10Main]),cardRatio=photoAspect(chapter.photos[t10Card]);
            const main=mainRatio>=1.2
              // v282: on an upright page a wide main photo grows to the page's height (up to the text column's free edge): it
              // stood at the square page's size with a third of the page empty under it
              ?(()=>{// v301: one text column across the book (414px, ends at 484) and a fixed 76px gap: the photo starts at 560 in every format
              // and grows as large as the page allows (in portrait it ran into the column, in square it left wide empty bands)
              /* v302: it may be cut up to a fifth along its length to fill the page's height (wide empty bands stood above and below it) */let w=1370;const hMax=pageH-2*pad-(meta.format==='portrait'?60:0);let h=Math.min(hMax,Math.round(w/mainRatio*1.2));if(h<Math.round(w/mainRatio))w=Math.round(h*mainRatio*1.2);w=Math.min(1370,w);return {x:1930-w,y:pad,w,h};})()
              // A vertical main photo stands in the middle of the right page, a
              // little towards its outer edge, never across the fold.
              :(()=>{const h=pageH-2*pad,w=Math.min(760,Math.round(h*mainRatio));return {x:Math.min(1930-w,1000+Math.round((1000-w)/2)+60),y:pad,w,h};})();
            // The card is a smaller second frame: it covers only a corner of the
            // main photograph and never reaches the text column on the left
            // page (the text page keeps 470px free on its right).
            const long=Math.round(.58*Math.min(main.w,main.h)),cw=Math.round(cardRatio>=1?long:long*cardRatio),ch=Math.round(cardRatio>=1?long/cardRatio:long);
            // Approved angles in a fixed order across the book (no randomness).
            const angle=[-4,6,-2,4,-6,2][t10Count++%6];chapterAccents.t10++;
            // Main photo and card are centred together on the page height; the
            // card hangs a little below the main photograph.
            const groupH=main.h+Math.round(ch*.18);
            if(mainRatio>=1.2)main.y=Math.max(pad,Math.round((pageH-groupH)/2));
            // With a vertical main photo the card overlaps its lower-left corner
            // and stays on the right page.
            const card={x:mainRatio>=1.2?Math.max(584,Math.round(1000-.6*cw)):Math.max(1036,Math.round(main.x-.45*cw)),y:Math.min(pageH-60-ch,Math.round(main.y+main.h-ch*.82)),w:cw,h:ch,angle};
            const layout={main:{index:take(t10Main),...main},card:{index:take(t10Card),...card}};
            const textPage=nextTextPage('left',{t10:layout,forceRhythm:'plain'});
            const photoPage=P('t10-photos',{layout:'t10-photos',master:'D01-T10-PHOTOS',sectionId:chapter.sectionId,source:chapter,t10:layout,title:chapter.title});
            spreads.push({master:'D01-SPREAD-T10',sectionId:chapter.sectionId,left:textPage,right:photoPage,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='t08'){
            const photoIndex=take(t08Photo);
            const textPage=nextTextPage('left',{spinePhoto:{photoIndex},forceRhythm:'plain'});
            const pause=P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:textPage?.text||'',avoidAccents:usedAccents.slice()});
            spreads.push({master:'D01-SPREAD-T08',sectionId:chapter.sectionId,left:textPage,right:pause,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='t07'){
            const before=spreads[spreads.length-1],photosLeft=Boolean(before?.right&&!before.right.measuredFlow);
            const indices=t07.indices.map(take);
            const textPage=nextTextPage(photosLeft?'right':'left',{rhythmSide:'solo'});
            const photoPage=P('t07-photos',{layout:'t07-photos',master:'D01-T07-PHOTOS',sectionId:chapter.sectionId,source:chapter,photoIndices:indices,t07Variant:t07.variant,title:chapter.title,pageFormat:meta.format||'square'});
            spreads.push({master:'D01-SPREAD-T07',sectionId:chapter.sectionId,left:photosLeft?photoPage:textPage,right:photosLeft?textPage:photoPage,t07Variant:t07.variant,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='t06'){
            // The hero goes to the side opposite the previous spread's visual
            // weight: after a photograph on the right it opens on the left.
            const before=spreads[spreads.length-1],heavyRight=Boolean(before?.right&&!before.right.measuredFlow),heroLeft=heavyRight;
            const hero=take(t06Hero),pair=t06Pair.map(take);
            const textPage=nextTextPage(heroLeft?'right':'left',{topPair:{photoIndices:pair},forceRhythm:'plain'});
            const heroPage=P('t06-hero',{layout:'t06-hero',master:'D01-T06-HERO',sectionId:chapter.sectionId,source:chapter,photoIndex:hero,title:chapter.title,pageFormat:meta.format||'square'});
            spreads.push({master:'D01-SPREAD-T06',sectionId:chapter.sectionId,left:heroLeft?heroPage:textPage,right:heroLeft?textPage:heroPage,sideVariant:heroLeft?'heroLeft':'heroRight',fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='hspread'){
            const photoIndex=take(unused.find(q=>spreadable.includes(q)&&String(chapter.photos[q]?.layoutPreference||'')===beat)??(horizontal.length?horizontal:spreadable).sort((a,b)=>byAuthor(a,b)||photoAspect(chapter.photos[b])-photoAspect(chapter.photos[a]))[0]);
            const left=nextTextPage('left',{topPhoto:{photoIndex}});
            const right=nextTextPage('right',{topPhoto:{photoIndex}})||P('hspread-photo',{layout:'hspread-photo',master:'D01-HSPREAD-TOP',sectionId:chapter.sectionId,source:chapter,photoIndex,title:chapter.title});
            spreads.push({master:'D01-SPREAD-HSPREAD-TOP',sectionId:chapter.sectionId,left,right,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='panorama'){
            const photoIndex=take(unused.find(q=>spreadable.includes(q)&&String(chapter.photos[q]?.layoutPreference||'')===beat)??(wide.length?wide:spreadable).sort((a,b)=>byAuthor(a,b)||photoAspect(chapter.photos[b])-photoAspect(chapter.photos[a]))[0]);
            const base={layout:'panorama',master:'D01-PANORAMA',sectionId:chapter.sectionId,source:chapter,photoIndex,panorama:true,title:chapter.title};
            spreads.push({master:'D01-SPREAD-PANORAMA',sectionId:chapter.sectionId,left:P('photo',{...base,panoramaSide:'left'}),right:P('photo',{...base,panoramaSide:'right',hideCaption:true}),fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='rail'){
            // The photograph runs from the left page's outer edge over the
            // fold into the inner part of the right page; text keeps one
            // column on the right page's outer side.
            const photoIndex=take(railPhoto);
            const photoPage=P('rail-photo',{layout:'x-rail-photo',master:'D01-X-RAIL',sectionId:chapter.sectionId,source:chapter,photoIndex,title:chapter.title});
            const textPage=nextTextPage('right',{railPhoto:{photoIndex},forceRhythm:'plain'});
            spreads.push({master:'D01-SPREAD-X-RAIL',sectionId:chapter.sectionId,left:photoPage,right:textPage,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='darkside'){
            // A full-bleed photograph dissolving towards the fold into a dark
            // sheet that carries the text.
            (chapterAccents.dark++,lastDarkAt=spreads.length);
            const before=spreads[spreads.length-1],photoLeft=!(before?.left&&!before.left.measuredFlow);
            const photoIndex=take(fadePhoto);
            const photoPage=P('fade-photo',{layout:'x-fade-photo',master:'D01-X-FADE',sectionId:chapter.sectionId,source:chapter,photoIndex,fadeTone:'dark',fadeSide:photoLeft?'left':'right',title:chapter.title});
            const textPage=nextTextPage(photoLeft?'right':'left',{darkFlow:true,forceRhythm:'plain'});
            spreads.push({master:'D01-SPREAD-X-DARKSIDE',sectionId:chapter.sectionId,left:photoLeft?photoPage:textPage,right:photoLeft?textPage:photoPage,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='fade'||beat==='overlay'){
            // fade: the text runs over a pale, whitened photograph;
            // overlay: white text over the darkened side of a photograph.
            const photoIndex=take(fadePhoto),tone=beat==='fade'?'light':'dark';
            // White text over a dark photo: the facing page is a dark sheet too.
            if(tone==='dark')(chapterAccents.dark++,lastDarkAt=spreads.length);
            const left=nextTextPage('left',{photoIndex,bgPhoto:{photoIndex,tone,span:'page'},forceRhythm:'plain'});
            const right=nextTextPage('right',tone==='dark'?{darkFlow:true,forceRhythm:'plain'}:{});
            // v300: the light page facing the pale photograph carries a faint echo of it at the fold (it stood bare white beside it)
            /* v303: the light one runs across the spread (set after pagination, where the facing page takes its final form) */
            spreads.push({master:beat==='fade'?'D01-SPREAD-X-LIGHT-GRADIENT':'D01-SPREAD-X-OVERLAY',sectionId:chapter.sectionId,left,right,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='darkgrad'){
            // One darkened photograph under the whole spread, light text on both pages.
            (chapterAccents.dark++,lastDarkAt=spreads.length);
            const photoIndex=take(fadePhoto);
            const left=nextTextPage('left',{photoIndex,bgPhoto:{photoIndex,tone:'dark',span:'spread'},darkFlow:true,forceRhythm:'plain'});
            // v275: when the text ends on the left page, the photograph goes on across the right one with a quote on it
            // (a black sheet with a quote broke the one picture in two)
            const right=nextTextPage('right',{bgPhoto:{photoIndex,tone:'dark',span:'spread'},darkFlow:true,forceRhythm:'plain'})
              ||P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:String(chapter.text||'').replace(String(left?.text||'\u0000'),''),avoidAccents:usedAccents.slice(),bgPhoto:{photoIndex,tone:'dark',span:'spread'}});
            spreads.push({master:'D01-SPREAD-X-DARK-GRADIENT',sectionId:chapter.sectionId,left,right,fixedRhythm:true,continuousImage:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='darkpair'){
            // Two dark sheets, each a text column beside its own photograph.
            (chapterAccents.dark++,lastDarkAt=spreads.length);
            const [first,second]=ordinary.slice(0,2).map(take);
            const left=nextTextPage('left',{photoIndex:first,sidePhoto:{photoIndex:first},darkFlow:true,forceRhythm:'plain'});
            const right=nextTextPage('right',{photoIndex:second,sidePhoto:{photoIndex:second},darkFlow:true,forceRhythm:'plain'});
            spreads.push({master:'D01-SPREAD-X-DARK-PAIR',sectionId:chapter.sectionId,left,right,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='textphotos'){
            // A small heading, two columns of text and the photographs below.
            const indices=ordinary.slice(0,2).map(take);
            const portrait=meta.format==='portrait';
            const left=nextTextPage('left',{photoIndices:indices,bottomPhotos:{photoIndices:indices,height:portrait?470:390},flowReserveBottom:portrait?600:520,forceRhythm:'plain'});
            const right=nextTextPage('right');
            spreads.push({master:'D01-SPREAD-X-TEXT-PHOTOS',sectionId:chapter.sectionId,left,right,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='darkfade'){
            // A photograph in a black sheet whose edges sink into darkness;
            // the facing dark sheet carries the text.
            (chapterAccents.dark++,lastDarkAt=spreads.length);
            const photoIndex=take(fadePhoto);
            const photoPage=P('vignette',{layout:'x-vignette',master:'D01-X-VIGNETTE',sectionId:chapter.sectionId,source:chapter,photoIndex,title:chapter.title,pageFormat:meta.format||'square'});
            const textPage=nextTextPage('right',{darkFlow:true,forceRhythm:'plain'});
            spreads.push({master:'D01-SPREAD-X-VIGNETTE',sectionId:chapter.sectionId,left:photoPage,right:textPage,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='pair'){
            const large=photoPosition=>P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:take(photoPosition),title:chapter.title});
            const [first,second]=ordinary.slice(0,2);
            spreads.push({master:'D01-SPREAD-X-PAIR',sectionId:chapter.sectionId,left:large(first),right:large(second),fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          if(beat==='quoteband'){
            // Two photographs under one quiet line taken from the text just read.
            const [first,second]=ordinary.slice(0,2).map(take);
            const lastText=[...spreads].reverse().flatMap(spread=>[spread.right,spread.left]).find(page=>page?.measuredFlow)?.text||'';
            const shared={layout:'x-quote-band',master:'D01-X-QUOTE-BAND',sectionId:chapter.sectionId,source:chapter,title:chapter.title};
            spreads.push({master:'D01-SPREAD-X-QUOTE-BAND',sectionId:chapter.sectionId,left:P('quote-band',{...shared,photoIndex:first,quoteSource:lastText,avoidAccents:usedAccents.slice(),bandSide:'left'}),right:P('quote-band',{...shared,photoIndex:second,bandSide:'right'}),fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
            textSpreadStreak=0;
            continue;
          }
          const textPage=nextTextPage('left',{rhythmSide:'solo'});
          const photoPage=beat==='mosaic'
            ?P('mosaic',{layout:'mosaic',master:'D01-MOSAIC',sectionId:chapter.sectionId,source:chapter,photoIndices:ordinary.slice(0,Math.min(5,ordinary.length)).map(take),title:chapter.title})
            :beat==='three'
            ?P('three-photo',{layout:'photo-triptych',master:'D01-THREE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndices:ordinary.slice(0,3).map(take),title:chapter.title})
            :beat==='two'
              ?P('two-photo',{layout:'photo-duo',master:'D01-TWO-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndices:ordinary.slice(0,2).map(take),title:chapter.title})
              :P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:take(ordinary[0]),title:chapter.title});
          spreads.push({master:'D01-SPREAD-TEXT-PHOTO-RHYTHM',sectionId:chapter.sectionId,left:textPage,right:photoPage,fixedRhythm:true,beat,beatOptions,beatOptionsByPhoto});
          textSpreadStreak=0;
          if(meta.forceDarkFadeSequence===true&&!darkFadeInserted){
            const darkIndex=nextVisualPhoto();
            if(darkIndex>=0){
              const darkPhoto=chapter.photos[darkIndex],ratio=photoAspect(darkPhoto);
              const darkState=String(darkPhoto.darkFadeState||(ratio<.82?'V':ratio>1.22?'H':'S')).toUpperCase();
              const darkBase=P('dark-fade',{layout:'dark-fade-2.2',master:'D01-DARK-FADE-2.2',sectionId:chapter.sectionId,source:chapter,photoIndex:darkIndex,darkFadeState:darkState,darkFadeSide:'left',title:chapter.title});
              spreads.push({id:`d01_chapter_${index+1}_dark_fade`,master:'D01-SPREAD-DARK-FADE-2.2',sectionId:chapter.sectionId,left:darkBase,right:{...darkBase,id:`${darkBase.id}_right`,darkFadeSide:'right'},fixedRhythm:true,acceptanceOnly:true});
              darkFadeInserted=true;
            }
          }
          continue;
        }
        const spread={master:'D01-SPREAD-TEXT-RHYTHM',sectionId:chapter.sectionId,left:null,right:null};
        for(const side of ['left','right']){
          // An episode boundary ends the spread's text: the pause below
          // fills the free right page instead of an empty text page.
          if(!rest||(side==='right'&&pendingEpisode()))break;
          // v126: a spread reads as one: the right page takes the left page's kind of accent
          // (quote, handwriting, margin note), and the handwriting is three phrases, not four.
          // v277: no more — the two pages of a spread carry a pair of different accents (see nextRhythm: quote | handwriting with a
          // note, then handwriting | note)
          const pair={};
          spread[side]=nextTextPage(side,pair);
        }
        // The previous episode ended on a left page: a quiet quote pause closes
        // the spread so the next episode can open on a full spread.
        if(spread.left&&!spread.right&&pendingEpisode())spread.right=P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:spread.left.text||'',avoidAccents:usedAccents.slice(),_episodeGap:true});
        spreads.push(spread);
        textSpreadStreak++;
      }
      balanceChapterEnding();
      /* v314: parts left after the chapter's words (one set last) open their spread here */
      (episodes||[]).filter(item=>item&&item.isPart&&!item.opened).forEach(item=>{item.opened=true;const pt=item.part,uid=pt.page.uid||pt.page.id;
        if(pt.hero){spreads.push(heroSpread(pt));return;}
        const right=P('part',{master:'D01-PART',sectionId:chapter.sectionId,sourcePageUid:uid,partSign:pt.sign,partTitle:pt.title,partText:pt.text,partTop:pt.top,partFoot:pt.foot,meta:bookMeta});
        const left=pt.photos.length?P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,sourcePageUid:uid,source:{photos:pt.photos,title:''},photoIndex:0,title:''}):P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()});
        spreads.push({id:`d01_ipart_${uid}`,master:'D01-SPREAD-PART',sectionId:chapter.sectionId,left,right});});
      // The last text page of the chapter and of every episode: a short tail is
      // shared by both columns (the fewest lines per column that still hold it
      // all) and closed by a small gold ending mark, instead of one short
      // column beside an empty one.
      {
        const endings=new Set([chapter.text.length,...episodes.map(item=>item.offset)]);
        const pages=spreads.filter(spread=>spread.sectionId===chapter.sectionId).flatMap(spread=>[[spread.left,'left'],[spread.right,'right']]).filter(([page])=>page?.measuredFlow&&page.sourceRange&&!['quote','t08-pause','x-quote-band','quote-band-photo'].includes(page.layout)&&endings.has(page.sourceRange.end));
        for(const [lastText,side] of pages){
          const flow=lastText.measuredFlow;
          // A margin note the book chose itself gives way on an ending page
          // (the author's own note stays and the page is left as it is).
          const saved={rhythm:lastText.rhythm,master:lastText.master,marginNote:lastText.marginNote,importantLine:lastText.importantLine,innerImportantLines:lastText.innerImportantLines,inlineQuote:lastText.inlineQuote};
          // v117: a note the book shortened itself is still the book's own note.
          const autoKind=kind=>Boolean(lastText[{margin:'autoMarginNote',important:'autoImportant',quote:'autoInlineQuote'}[kind]]||lastText.accentAutoKinds?.[kind]);
          if(['margin','important-margin'].includes(flow.mode)&&autoKind('margin')){lastText.rhythm=flow.mode==='margin'?'plain':'important';lastText.master=masters[lastText.rhythm]||lastText.master;lastText.marginNote='';}
          // A handwritten line or a quote the book chose itself also gives way:
          // the last page of a chapter is two equal columns and the end mark.
          // v117: handwritten phrases sit inside the lines and stay (endings used
          // to lose them, and books with short episodes had almost none).
          if((lastText.rhythm||flow.mode)==='inline-quote'&&autoKind('quote')){lastText.rhythm='plain';lastText.master=masters.plain||lastText.master;lastText.inlineQuote='';}
          const restoreNote=()=>Object.assign(lastText,saved);
          // The chapter opening page is balanced too when the whole chapter fits on it.
          if(!['plain','important'].includes(lastText.rhythm||flow.mode)&&flow.mode!=='chapter'&&lastText.layout==='prose-dense'){restoreNote();continue;}
          // Pages that share the spread with photos (dark gradient, text over
          // photos, photo beside the text) close the chapter the same way.
          const text=lastText.text,full=Number(flow.fullLines)||0,original={limit:lastText.flowLineLimit,flow};
          const fits=limit=>{try{lastText.flowLineLimit=limit;const split=meta.paginateText(lastText,text,side);return split.head===text&&!split.tail?split:null;}catch(error){return null;}};
          // v311: a short episode or page (a few sentences) stands as one centred column, not split in two
          if(String(text||'').length<620&&/* v313: a chapter opening with a sentence or two too */!lastText.topPhoto&&!lastText.topPair&&!lastText.spinePhoto&&!lastText.railPhoto&&!lastText.bgPhoto&&!lastText.sidePhoto&&!lastText.bottomPhotos){
            lastText.oneCol=true;const r=fits(0);
            if(r&&!String(r.measuredFlow?.cells?.[1]||'').trim()){lastText.measuredFlow=r.measuredFlow;lastText.text=r.head;lastText.sourceText=r.head;delete lastText.flowLineLimit;lastText.chapterEndMark=true;continue;}
            delete lastText.oneCol;
          }
          let low=1,high=full,bestLimit=0;
          while(low<=high){const mid=Math.floor((low+high)/2);if(fits(mid)){bestLimit=mid;high=mid-1;}else low=mid+1;}
          // v309: a note or a footnote can make some heights fail while a lower one holds (the search above assumes they do not) —
          // a short chapter opening then stood in one column beside an empty one (vertical format): look for the lowest height one by one
          if(flow.mode==='chapter'&&full>2&&bestLimit>2&&text.length<1800&&!String(original.flow?.cells?.[1]||'').trim()){const lo=Math.max(2,Math.floor(bestLimit/2)-1);for(let lim=lo;lim<bestLimit;lim++){const r=fits(lim);if(r&&String(r.measuredFlow?.cells?.[1]||'').trim()){bestLimit=lim;break;}}}
          const split=bestLimit&&bestLimit<full?fits(bestLimit):null;
          if(split){
            lastText.measuredFlow=split.measuredFlow;lastText.text=split.head;lastText.sourceText=split.head;lastText.flowLineLimit=bestLimit;
            lastText.chapterEndMark=bestLimit<=full-3;
          }else{lastText.flowLineLimit=original.limit;lastText.measuredFlow=original.flow;restoreNote();}
        }
      }
      // Photos left when the text ran out are never dropped: they close the
      // chapter on photo spreads (two on one page and one large opposite,
      // or one large photo per page).
      if(meta.photoAlbum!==true){const tail=usablePhotoIndices.filter(position=>!usedPhotoIndices.has(position)&&!usedPhotoSources.has(photoKey(chapter.photos[position]))&&!chapter.photos[position]._episodeOpening);if(tail.length)layBefore(tail,null);}
      {
        const left=usablePhotoIndices.filter(photoPosition=>!usedPhotoIndices.has(photoPosition)&&!usedPhotoSources.has(photoKey(chapter.photos[photoPosition])));
        const mark=photoPosition=>{usedPhotoIndices.add(photoPosition);usedPhotoSources.add(photoKey(chapter.photos[photoPosition]));return photoPosition;};
        const large=photoPosition=>P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:mark(photoPosition),title:chapter.title});
        // A page the text left empty takes the next photo instead of staying blank.
        const lastSpread=spreads[spreads.length-1];
        if(left.length&&lastSpread&&lastSpread.sectionId===chapter.sectionId&&lastSpread.left&&!lastSpread.right)lastSpread.right=large(left.shift());
        // No photo left for it: the empty right page carries a quiet pause
        // with a line from the chapter instead of staying blank.
        else if(!left.length&&lastSpread&&lastSpread.sectionId===chapter.sectionId&&lastSpread.left&&!lastSpread.right&&String(chapter.text||'').length>400&&!lastSpread.fixedRhythm)
          lastSpread.right=P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()});
        // The closing photo spreads can be changed by the author too: the
        // first photo of each spread carries the choice (layoutPreference).
        const pause=()=>P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:chapter.text,avoidAccents:usedAccents.slice()});
        const closing=(left,right,beat,beatOptions,extra={})=>spreads.push({master:'D01-SPREAD-PHOTO-CLOSING',sectionId:chapter.sectionId,left,right,fixedRhythm:true,beat,beatOptions,...extra});
        // v275: a chapter closes with one photo spread at most; the photos still left go to the album at the end of the book
        if(meta.photoAlbum===true&&left.length>3){ // v306: a chapter keeps all its photos (only on request do the rest go to the album)
          const spare=left.splice(3);spare.forEach(mark);
          albumPhotos.push({chapter,positions:spare});
          report.push({code:'PHOTOS_TO_ALBUM',sectionId:chapter.sectionId,title:chapter.title,count:spare.length,photoIds:spare.map(position=>chapter.photos[position]?.id).filter(Boolean)});
        }
        while(left.length){
          const first=left[0],wish=String(chapter.photos[first]?.layoutPreference||''),isWide=photoAspect(chapter.photos[first])>=1.45;
          const options=[...(left.length>=2?['pair','quoteband']:[]),...(left.length>=3?['closing3']:[]),'photoquote',...(isWide?['panorama']:[])];
          let choice=options.includes(wish)?wish:left.length===1?'photoquote':left.length===2||left.length===4?'pair':'closing3';
          /* v329: never more than two photo spreads running — a third gathers three or four photographs on one page, facing a quote */
          {let run=0;for(let k=spreads.length-1;k>=0&&spreads[k].sectionId===chapter.sectionId&&/PHOTO-CLOSING|PANORAMA|PHOTO-MOSAIC|PHOTO-VIGNETTE|LARGE-PHOTO/.test(spreads[k].master);k--)run++;
            if(run>=2&&left.length>=3&&!options.includes(wish)){const group=left.splice(0,Math.min(4,left.length)).map(mark);
              closing(P('mosaic',{layout:'mosaic',master:'D01-MOSAIC',sectionId:chapter.sectionId,source:chapter,photoIndices:group,title:chapter.title}),left.length?large(left.shift()):pause(),'mosaic',options,{master:'D01-SPREAD-PHOTO-MOSAIC'});continue;}}
          /* v315: never the same closing spread twice running (four photos made two identical pairs) unless the author chose it */
          {const prev=spreads[spreads.length-1],prevBeat=prev?.sectionId===chapter.sectionId?prev.beat:'';
            if(!options.includes(wish)&&choice===prevBeat){const alt=['closing3','quoteband','pair','photoquote'].find(x=>x!==prevBeat&&options.includes(x)&&!(x==='photoquote'&&prevBeat==='photoquote'));if(alt)choice=alt;}}
          if(choice==='panorama'){
            const photoIndex=mark(left.shift());
            const base={layout:'panorama',master:'D01-PANORAMA',sectionId:chapter.sectionId,source:chapter,photoIndex,panorama:true,title:chapter.title};
            closing(P('photo',{...base,panoramaSide:'left'}),P('photo',{...base,panoramaSide:'right',hideCaption:true}),'panorama',options,{master:'D01-SPREAD-PANORAMA'});
            continue;
          }
          if(choice==='photoquote'){closing(large(left.shift()),pause(),'photoquote',options);continue;}
          if(choice==='quoteband'){
            const [a,b2]=[left.shift(),left.shift()].map(mark);
            const shared={layout:'x-quote-band',master:'D01-X-QUOTE-BAND',sectionId:chapter.sectionId,source:chapter,title:chapter.title};
            closing(P('quote-band',{...shared,photoIndex:a,quoteSource:chapter.text,avoidAccents:usedAccents.slice(),bandSide:'left'}),P('quote-band',{...shared,photoIndex:b2,bandSide:'right'}),'quoteband',options);
            continue;
          }
          if(choice==='pair'){closing(large(left.shift()),large(left.shift()),'pair',options);continue;}
          const pair=[left.shift(),left.shift()].map(mark);
          closing(P('two-photo',{layout:'photo-duo',master:'D01-TWO-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndices:pair,title:chapter.title}),left.length?large(left.shift()):pause(),'closing3',options);
        }
      }
      /* v329: two spreads alike running (a photo and a quote, twice) — the second is laid mirrored: the quote first, the photo after */
      {const sym=new Set(['large-photo','t08-pause','quote']);const sig=x=>x&&x.left&&x.right?x.left.kind+'|'+x.right.kind:'';
        for(let k=spreads.length-1;k>0&&spreads[k].sectionId===chapter.sectionId;k--){const a2=spreads[k],b2=spreads[k-1];
          if(b2.sectionId!==chapter.sectionId||a2.mirrored||b2.mirrored)continue;if(sig(a2)&&sig(a2)===sig(b2)&&a2.left.kind!==a2.right.kind&&sym.has(a2.left.kind)&&sym.has(a2.right.kind)&&!/EPISODE|CHAPTER|P01|PANORAMA/.test(a2.master)){const t=a2.left;a2.left=a2.right;a2.right=t;a2.mirrored=true;}}}
      // Document/photos retain their existing masters; manuscript text is never routed through them.
      // A long transcript continues on the following pages at its usual size
      // (cut at sentence ends, as full as a text page).
      layDocs((chapter.documents||[]).filter(doc=>!doc._laid));
      // «Кто на фото»: the group photo with small numbers on the left page,
      // the names by number, the caption and the photo's story on the right.
      chapter.pairs.forEach(([then,now])=>{
        const source={photos:[then,now]},caption=[then.caption,now.caption].map(text=>String(text||'').trim());
        const side=(photo,index,label)=>({label,year:String(photo.year||'').trim(),caption:caption[index],place:placeLabel(photo.place)});
        const pair={then:side(then,0,'Было'),now:side(now,1,'Стало'),pageFormat:meta.format||'square'};
        spreads.push({master:'D01-SPREAD-THEN-NOW',sectionId:chapter.sectionId,fixedRhythm:true,
          left:P('then-now',{layout:'then-now',master:'D01-THEN-NOW',meta:bookMeta,source,photoIndex:0,pair,side:'then'}),
          right:P('then-now',{layout:'then-now',master:'D01-THEN-NOW',meta:bookMeta,source,photoIndex:1,pair,side:'now'})});
      });
      chapter.whoPhotos.forEach((photo,whoIndex)=>{
        const marks=photo.peopleMarks.filter(mark=>mark&&String(mark.name||'').trim()).map((mark,index)=>({n:index+1,x:Math.max(0,Math.min(100,Number(mark.x)||0)),y:Math.max(0,Math.min(100,Number(mark.y)||0)),name:String(mark.name).trim()}));
        // The classic book caption: rows found from the marks' heights (the
        // front row, lowest in the photo, first), names left to right.
        const rows=[];
        for(const mark of [...marks].sort((a,b)=>a.y-b.y)){
          const row=rows.at(-1);
          if(row&&mark.y-row.y<=12){row.items.push(mark);row.y=row.items.reduce((sum,item)=>sum+item.y,0)/row.items.length;}
          else rows.push({y:mark.y,items:[mark]});
        }
        const ordered=rows.reverse().map(row=>row.items.sort((a,b)=>a.x-b.x).map(item=>item.name).join(', '));
        const where=['в первом','во втором','в третьем','в четвёртом','в пятом','в шестом'];
        const peopleCaption=ordered.length===1?`Слева направо: ${ordered[0]}.`:`Слева направо: ${ordered.map((names,index)=>`${where[index]||`в ${index+1}-м`} ряду — ${names}`).join('; ')}.`;
        const who={marks,peopleCaption,caption:String(photo.caption||'').trim(),year:String(photo.year||'').trim(),place:placeLabel(photo.place),story:String(photo.story||'').trim(),pageFormat:meta.format||'square'};
        const source={photos:chapter.whoPhotos};
        spreads.push({master:'D01-SPREAD-WHO',sectionId:chapter.sectionId,fixedRhythm:true,
          left:P('who-legend',{layout:'who-legend',master:'D01-WHO-LEGEND',meta:bookMeta,source,photoIndex:whoIndex,who}),
          right:P('who-photo',{layout:'who-photo',master:'D01-WHO-PHOTO',meta:bookMeta,source,photoIndex:whoIndex,who})});
      });
      // A printed book never leaves half a spread: an unpaired left page would
      // shift every following page to the wrong side. Close it with an unused
      // photograph of the chapter, otherwise with a quiet blank page.
      for(const spread of spreads.slice(chapterSpreadStart)){
        if(spread.single||!spread.left||spread.right)continue;
        const closingPhoto=nextVisualPhoto();
        spread.right=closingPhoto>=0
          ?P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:closingPhoto,title:chapter.title})
          :(spread.left.text||spread.left.measuredFlow)
            // v96: beside a page of words a quiet pause, never an empty page.
            ?P('t08-pause',{layout:'t08-pause',master:'D01-T08-PAUSE',sectionId:chapter.sectionId,source:chapter,title:chapter.title,quoteSource:spread.left.text||chapter.text||'',avoidAccents:usedAccents.slice()})
            :P('blank',{meta:bookMeta,sectionId:chapter.sectionId});
        spread.chapterClosing=true;
      }
    });
    // «Голоса семьи»: short memories of different people, each with who said
    // it («— внучка Анна» on the line below). Laid out page by page by an
    // estimate of their height; as many spreads as the memories need.
    const voicesSource=byId('voices')?.pages?.find(page=>page.included!==false);
    if(voicesSource&&String(voicesSource.text||'').trim()){
      const voices=[];
      for(const raw of String(voicesSource.text).split(/\r?\n/u)){
        const line=raw.trim();if(!line)continue;
        const who=line.match(/^[—–-]\s*(.+)$/u);
        if(who&&voices.length&&!voices.at(-1).who)voices.at(-1).who=who[1].trim();
        else if(!who)voices.push({text:line.replace(/^[«"„]+|[»"“]+$/gu,'').trim(),who:''});
      }
      const H=(meta.format||'square')==='portrait'?1196:1000,size=text=>text.length<140?27:text.length<320?22:19;
      const height=voice=>{const font=size(voice.text),perLine=Math.floor(660/(font*.48));return Math.ceil(voice.text.length/perLine)*font*1.45+(voice.who?34:0)+56;};
      const pages=[];let current=[],room=H-330;
      for(const voice of voices.filter(voice=>voice.text)){
        const need=height(voice);
        if(current.length&&need>room){pages.push(current);current=[];room=H-200;}
        current.push({...voice,size:size(voice.text)});room-=need;
      }
      if(current.length)pages.push(current);
      if(pages.length%2)pages.push([]);
      // A few voices are shared by both pages instead of leaving the right
      // one empty; a single voice faces the heading on its own page.
      if(pages.length===2&&!pages[1].length&&pages[0].length<=4)pages[0]=pages[0].map(voice=>({...voice,size:voice.size+8}));
      if(pages.length===2&&!pages[1].length){const all=pages[0];pages[0]=all.length>1?all.slice(0,Math.ceil(all.length/2)):[];pages[1]=all.length>1?all.slice(Math.ceil(all.length/2)):all;}
      const heading=String(voicesSource.title||'').trim()||'Голоса семьи';
      for(let i=0;i<pages.length&&i<6;i+=2)
        spreads.push({master:'D01-SPREAD-VOICES',left:P('voices-page',{layout:'voices-page',master:'D01-VOICES',dark:true,meta:bookMeta,voices:pages[i],heading:i===0?heading:'',pageFormat:meta.format||'square'}),right:P('voices-page',{layout:'voices-page',master:'D01-VOICES',dark:true,meta:bookMeta,voices:pages[i+1],heading:'',pageFormat:meta.format||'square'})});
    }
    // «Рецепты и традиции»: one spread per recipe or custom. First line is
    // the name, lines starting with a dash or a bullet are what is needed,
    // the rest is how it was made or done; «***» or a new page starts the
    // next one. The page's own photo goes on the left page.
    const recipeSection=byId('recipes');
    if(recipeSection){
      const entries=[];
      for(const page of (recipeSection.pages||[]).filter(page=>page.included!==false)){
        const photos=(page.photos||[]).filter(photo=>imageSource(photo));
        String(page.text||'').split(/^\s*\*{3,}\s*$/mu).forEach((block,blockIndex)=>{
          const lines=block.split(/\r?\n/u).map(line=>line.trim()).filter(Boolean);
          if(!lines.length)return;
          const items=[],paragraphs=[];
          for(const line of lines.slice(1)){const item=line.match(/^[—–\-•·*]\s*(.+)$/u);if(item)items.push(item[1]);else paragraphs.push(line);}
          entries.push({title:lines[0],items,paragraphs,photo:photos[blockIndex]||null,source:{photos},photoIndex:blockIndex});
        });
      }
      const recipeOf=entry=>({title:entry.title,kind:entry.items.length?'Семейный рецепт':'Семейная традиция',items:entry.items,paragraphs:entry.paragraphs,pageFormat:meta.format||'square',hasPhoto:!!entry.photo});
      // Short ones without a photo fit one page each and go two to a spread.
      const short=entry=>!entry.photo&&entry.items.length<=10&&entry.paragraphs.join(' ').length<=900;
      const queue=entries.slice(0,10);
      while(queue.length){
        const entry=queue.shift();
        if(short(entry)){
          const pair=queue.findIndex(short);
          if(pair>=0){
            const other=queue.splice(pair,1)[0];
            spreads.push({master:'D01-SPREAD-RECIPE',left:P('recipe-right',{layout:'recipe-right',master:'D01-RECIPE-RIGHT',meta:bookMeta,recipe:{...recipeOf(entry),full:true}}),right:P('recipe-right',{layout:'recipe-right',master:'D01-RECIPE-RIGHT',meta:bookMeta,recipe:{...recipeOf(other),full:true}})});
            continue;
          }
        }
        const recipe=recipeOf(entry);
        spreads.push({master:'D01-SPREAD-RECIPE',
          left:P('recipe-left',{layout:'recipe-left',master:'D01-RECIPE-LEFT',meta:bookMeta,recipe,source:entry.source,photoIndex:entry.photoIndex}),
          right:P('recipe-right',{layout:'recipe-right',master:'D01-RECIPE-RIGHT',meta:bookMeta,recipe})});
      }
    }
    // «Вопросы и ответы»: a conversation with the hero. A line ending with
    // «?» is a question, the lines under it the answer; lines before the
    // first question are a short introduction. Laid out over as many pages
    // as it needs by an estimate of each paragraph's height; a paragraph
    // that does not fit is carried over sentence by sentence.
    const interviewSource=byId('interview')?.pages?.find(page=>page.included!==false);
    // A ready question the author has not answered yet stays out of the book.
    const interviewBlocks=[];
    for(const raw of String(interviewSource?.text||'').split(/\r?\n/u)){
      const line=raw.trim();if(!line)continue;
      if(/\?$/u.test(line))interviewBlocks.push({kind:'q',text:line});
      else interviewBlocks.push({kind:interviewBlocks.some(block=>block.kind==='q')?'a':'intro',text:line});
    }
    for(let i=interviewBlocks.length-1;i>=0;i--)if(interviewBlocks[i].kind==='q'&&interviewBlocks[i+1]?.kind!=='a')interviewBlocks.splice(i,1);
    if(interviewSource&&interviewBlocks.some(block=>block.kind==='q')){
      const blocks=interviewBlocks;
      const H=(meta.format||'square')==='portrait'?1196:1000,perLine=66;
      const heightOf=block=>{const font=block.kind==='q'?20:block.kind==='intro'?21:19,lead=block.kind==='q'?1.35:1.55;return Math.ceil(block.text.length/(block.kind==='q'?58:perLine))*font*lead+(block.kind==='q'?30:16);};
      const pages=[];let current=[],room=H-330;
      const place=block=>{
        const need=heightOf(block);
        if(need<=room||(!current.length&&need<=H-220)){current.push(block);room-=need;return;}
        // A question never ends a page; a long answer splits by sentences.
        if(block.kind!=='q'&&room>120){
          const sentences=block.text.match(/[^.!?…]+[.!?…]+[»"”)]*\s*|[^.!?…]+$/gu)||[block.text];
          let head='';
          while(sentences.length&&heightOf({kind:block.kind,text:head+sentences[0]})<=room)head+=sentences.shift();
          if(head.trim()){current.push({...block,text:head.trim()});block={...block,text:sentences.join('').trim(),cont:true};}
        }
        if(current.at(-1)?.kind==='q'){const q=current.pop();pages.push(current);current=[q];}else{pages.push(current);current=[];}
        room=H-200-current.reduce((sum,item)=>sum+heightOf(item),0);
        if(block.text)place(block);
      };
      blocks.forEach(place);
      if(current.length)pages.push(current);
      if(pages.length%2)pages.push([]);
      const heading=String(interviewSource.title||'').trim()||'Вопросы и ответы';
      // v277: an interview with a photograph opens with the one who speaks — the portrait on the left, one of their own sentences
      // as a quote on the right (a striking line of an answer: eight to twenty-four words, from the longest answers first)
      {const portrait=(byId('interview')?.pages||[]).flatMap(page=>page?.photos||[]).find(photo=>imageSource(photo));
        if(portrait){const answers=blocks.filter(block=>block.kind==='a').sort((a,b)=>b.text.length-a.text.length);let said='';
          for(const block of answers){const one=(block.text.match(/[^.!?…]+[.!?…]+[»"”)]*/gu)||[]).map(x=>x.trim()).find(x=>{const n=x.split(/\s+/u).length;return n>=8&&n<=24;});if(one){said=one;break;}}
          if(said)spreads.push({master:'D01-SPREAD-INTERVIEW-OPENING',left:P('photo',{layout:'full-photo',master:'D01-PHOTO',source:{photos:[portrait],title:heading},photoIndex:0,pageFormat:meta.format||'square',meta:bookMeta}),right:P('quote',{layout:'quote',master:'D01-QUOTE',source:{title:heading,photos:[]},quote:said,quoteTone:'light',meta:bookMeta})});}}
      for(let i=0;i<pages.length&&i<12;i+=2)
        spreads.push({master:'D01-SPREAD-INTERVIEW',left:P('interview-page',{layout:'interview-page',master:'D01-INTERVIEW',meta:bookMeta,blocks:pages[i],heading:i===0?heading:''}),right:P('interview-page',{layout:'interview-page',master:'D01-INTERVIEW',meta:bookMeta,blocks:pages[i+1],heading:''})});
    }
    // I01 — family chronology: one horizontal axis across the spread. Events
    // come from the «Хронология» section, one per line («1921 — Владикавказ —
    // Новый этап»); without them, from photographs that carry a year. The
    // spread appears only with at least three events.
    if(byId('timeline')){
      const events=timelineEvents.slice();
      if(events.length<3){
        for(const chapter of chapters)chapter.photos.forEach((photo,photoIndex)=>{
          const year=String(photo.year||'').match(/\d{4}/u)?.[0];if(!year||!imageSource(photo))return;
          events.push({year,place:String(photo.place||'').trim()||String(photo.caption||'').trim(),text:String(photo.place||'').trim()?String(photo.caption||'').trim():'',photo:{source:chapter,photoIndex}});
        });
      }
      // v276: an event of the chronology takes a photo of the book from its year (or up to three years round it), each photo once —
      // the spread gets its pictures and is no longer a lone line on white
      {const used=new Set(),pool=[];for(const chapter of chapters)chapter.photos.forEach((photo,photoIndex)=>{const y=Number(String(photo.year||'').match(/\d{4}/u)?.[0]);if(y&&imageSource(photo)&&!isWhoPhoto(photo))pool.push({y,photo,ref:{source:chapter,photoIndex}});});
        for(const event of events){if(event.photo)continue;const y=Number(event.year);let best=null;for(const item of pool){const d=Math.abs(item.y-y);if(d<=3&&!used.has(imageSource(item.photo))&&(!best||d<best.d))best={d,item};}
          if(best){used.add(imageSource(best.item.photo));event.photo=best.item.ref;}}}
      const byYear=new Map();for(const event of events)if(!byYear.has(event.year))byYear.set(event.year,event);
      const withPhotos=[...byYear.values()].filter(event=>event.photo).length>=4;
      const chosen=[...byYear.values()].sort((a,b)=>Number(a.year)-Number(b.year));
      // v283: every event is kept — with many of them the axis goes on to the next spread (at most three spreads; the events of
      // each spread are as many as the others' or one fewer), the first spread carries the heading, the next ones «продолжение»
      const limit=withPhotos?6:8,all=chosen.slice(0,limit*3),parts=Math.max(1,Math.ceil(all.length/limit)),per=Math.ceil(all.length/parts);
      if(all.length>=3){
        const timelinePage=byId('timeline').pages?.find(page=>page.included!==false)||{};
        const custom=String(timelinePage.title||'').trim(),title=custom&&custom!=='Хронология'?custom:'Путь нашей семьи';
        for(let k=0;k<parts;k++){const chunk=all.slice(k*per,(k+1)*per);if(!chunk.length)break;
          const i01={events:chunk.map(event=>({year:event.year,place:placeLabel(event.place),text:event.text,photoSrc:withPhotos&&event.photo?imageSource(event.photo.source.photos[event.photo.photoIndex]):''})),
            title,subtitle:k?'':'Главные события и места',cont:k>0,more:(k+1)*per<all.length,withPhotos,pageFormat:meta.format||'square'};
          spreads.push({master:'D01-SPREAD-I01-TIMELINE',left:P('i01-timeline',{layout:'i01-timeline',master:'D01-I01',meta:bookMeta,i01}),right:P('i01-timeline',{layout:'i01-timeline',master:'D01-I01',meta:bookMeta,i01})});}
      }
    }
    // The map goes after the middle chapter, so the three informational
    // spreads (tree, map, chronology) never stand next to each other.
    if(i02Spread){
      const middle=chapters[Math.floor((chapters.length-1)/2)]?.sectionId;
      let at=-1;spreads.forEach((spread,index)=>{if(middle&&spread.sectionId===middle)at=index;});
      if(at<0)at=spreads.length-1;
      spreads.splice(at+1,0,i02Spread);
    }
    // Footnotes: a small number after the explained word in the text (drawn by
    // CSS, so the text itself stays exact) and «Примечания» before the
    // sources, by chapter, each with the page it stands on. Numbers follow the
    // reading order; a note whose word is not on a text page is left out.
    const endnotes=[],lostNotes=[];
    {
      const bySection=new Map();
      for(const chapter of chapters){
        const list=[];
        for(const run of chapter.runs){
          const notes=Array.isArray(run.page?.footnotes)?run.page.footnotes:[];if(!notes.length)continue;
          const raw=String(run.page.text??''),start=run.start+(run.text.length-raw.length);
          for(const note of notes){if(!String(note?.text||'').trim())continue;let end=footnoteEnd(raw,note);if(end<0)end=footnoteEndLoose(raw,note);
            if(end>=0)list.push({at:start+end,note,chapter,placed:false});else lostNotes.push({note,chapter});}
        }
        if(list.length)bySection.set(chapter.sectionId,list.sort((a,b)=>a.at-b.at));
      }
      let number=0;
      for(const spread of spreads)for(const page of [spread.left,spread.right]){
        if(!page)continue;page.footnoteMarks=[];
        const range=page.sourceRange,list=range&&bySection.get(page.sectionId);if(!list)continue;
        for(const mark of list){if(mark.placed||mark.at<=range.start||mark.at>range.end)continue;mark.placed=true;mark.number=++number;mark.page=page;page.footnoteMarks.push({at:mark.at-range.start,n:number});endnotes.push(mark);}
      }
      // v289: a note whose word lies where no text page holds it is not dropped without a word: it goes to the notes to the book
      for(const list of bySection.values())for(const mark of list)if(!mark.placed)lostNotes.push(mark);
    }
    for(const {note,chapter} of lostNotes)report.push({code:'FOOTNOTE_LOST',sectionId:chapter.sectionId,title:chapter.title,word:String(note.word||'').trim()});
    // v275 — «Фотоальбом»: the photos the chapters could not hold, chapter by chapter; one photo a page (meta.albumMode 'single')
    // or a mosaic of up to five (the default)
    if(albumPhotos.length){
      const albumPages=[];
      for(const {chapter,positions} of albumPhotos){
        if(meta.albumMode==='single'){for(const position of positions)albumPages.push(P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',source:chapter,photoIndex:position,title:'Фотоальбом',album:true}));continue;}
        for(let i=0;i<positions.length;){
          const rest=positions.length-i,take=rest>=4?Math.min(5,rest===6?3:rest):rest;const part=positions.slice(i,i+take);i+=take;
          albumPages.push(part.length>=3?P('mosaic',{layout:'mosaic',master:'D01-MOSAIC',source:chapter,photoIndices:part,title:'Фотоальбом',album:true})
            :part.length===2?P('two-photo',{layout:'photo-duo',master:'D01-TWO-PHOTO',source:chapter,photoIndices:part,title:'Фотоальбом',album:true})
            :P('large-photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',source:chapter,photoIndex:part[0],title:'Фотоальбом',album:true}));
        }
      }
      spreads.push({master:'D01-SPREAD-ALBUM-TITLE',left:P('album-title',{kind:'final',meta:bookMeta,title:'Фотоальбом',text:'Фотографии, которые не вошли в главы',album:true}),right:albumPages.shift()||P('blank',{meta:bookMeta})});
      for(let i=0;i<albumPages.length;i+=2)spreads.push({master:'D01-SPREAD-ALBUM',left:albumPages[i],right:albumPages[i+1]||P('blank',{meta:bookMeta})});
      // v276: the album goes between the family's voices and the recipes, so the white spreads at the end of the book do not
      // follow one another
      {const start=spreads.findIndex(sp=>sp.master==='D01-SPREAD-ALBUM-TITLE'),album=spreads.splice(start);let at=-1;spreads.forEach((sp,k)=>{if(sp.master==='D01-SPREAD-VOICES')at=k;});
        spreads.splice(at>=0?at+1:spreads.length,0,...album);}
    }
    if(endnotes.length){
      // about thirty lines a page (fewer under the title): a chapter's name
      // takes two, a note one per eighty-odd characters and a little air
      const pagesOfNotes=[];let blocks=[],lines=4,block=null;const room=()=>pagesOfNotes.length?34:30;
      const turn=()=>{pagesOfNotes.push(blocks);blocks=[];lines=0;block=null;};
      for(const mark of endnotes){
        const item={n:mark.number,word:String(mark.note.word).trim(),text:String(mark.note.text).trim(),ref:mark.page},need=.45+Math.ceil((item.word.length+item.text.length+8)/86);
        if(!block||block.sectionId!==mark.chapter.sectionId){if(lines+2.4+need>room())turn();block={sectionId:mark.chapter.sectionId,title:mark.chapter.title,items:[]};blocks.push(block);lines+=2.4;}
        else if(lines+need>room()){turn();block={sectionId:mark.chapter.sectionId,title:mark.chapter.title,items:[],continued:true};blocks.push(block);lines+=2.4;}
        block.items.push(item);lines+=need;
      }
      if(blocks.length)pagesOfNotes.push(blocks);
      const notePages=pagesOfNotes.map((list,index)=>P('endnotes',{layout:'endnotes',master:'D01-ENDNOTES',meta:bookMeta,blocks:list,first:index===0}));
      for(let i=0;i<notePages.length;i+=2)spreads.push({master:'D01-SPREAD-ENDNOTES',left:notePages[i],right:notePages[i+1]||P('blank',{meta:bookMeta})});
    }
    /* v305: the thanks stand at the front now, after the contents */if(hasMatter('afterword'))spreads.push({master:'D01-SPREAD-AFTERWORD-THANKS',left:matter('afterword','epilogue','D01-FINAL','Послесловие'),right:P('blank',{meta:bookMeta})});
    if(hasMatter('sources')||byId('colophon')){
      const fields=fieldValues(byId('colophon'),4);
      spreads.push({master:'D01-SPREAD-SOURCES-COLOPHON',left:matter('sources','sources','D01-SOURCES','Источники'),right:byId('colophon')?P('colophon',{meta:bookMeta,rows:[{label:'Составитель',value:fields[0]||bookMeta.author},{label:'Дизайн и вёрстка',value:fields[1]},{label:'Год издания',value:fields[2]||bookMeta.year},{label:'Место издания',value:fields[3]}]}):P('blank',{meta:bookMeta})});
    }
    // «For those who will continue»: a ruled spread before the back endpaper
    // where children and grandchildren write their own lines by hand. On by
    // default; meta.continuationPages === false leaves it out.
    if(meta.continuationPages!==false)spreads.push({master:'D01-SPREAD-CONTINUATION',left:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta,notesHeading:'Для тех, кто продолжит эту историю'}),right:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta})});
    // v273/v283: the printed block is sewn in sheets of four pages. It starts on a right page and ends on a left one facing the
    // pasted back endpaper (a tinted stand-in on the screen): one more ruled page closes it, and when the count is still not a
    // multiple of four two more ruled pages «for those who continue» come before it (covers and the stand-ins are not in the block)
    {const inner=spreads.flatMap(spread=>[spread.left,spread.right]).filter(page=>page&&!['cover','back-cover','paste'].includes(page.kind)).length;
      if((inner+1)%4!==0)spreads.push({master:'D01-SPREAD-CONTINUATION',left:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta}),right:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta})});
      spreads.push({master:'D01-SPREAD-LAST-PAGE',left:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta}),right:P('paste',{layout:'paste',meta:bookMeta,pasteBack:true})});}
    const [backCoverText,backCoverMark]=fieldValues(byId('back-cover'),2);
    if(byId('back-cover'))spreads.push({master:'D01-SPREAD-BACK-COVER',left:P('back-cover',{layout:'back-cover',source:backCoverSource,meta:{...bookMeta,backCoverText,backCoverMark,frontCover:byId('cover')?.pages?.[0]||null},photoIndex:0}),right:null,single:'left'});
    // v273: a quiet page (a pause with a quote) facing a dark sheet turns dark as well — a white page beside a black one
    // broke the spread in two
    {const darkPage=page=>!!page&&(page.darkFlow===true||page.darkPaper===true||page.bgPhoto?.tone==='dark'||page.p01Variant==='C'||page.kind==='vignette'||(page.kind==='fade-photo'&&page.fadeTone==='dark'));
      const quiet=page=>!!page&&(page.kind==='t08-pause'||page.kind==='quote');
      for(const spread of spreads){if(darkPage(spread.left)&&quiet(spread.right))spread.right.darkPaper=true;if(darkPage(spread.right)&&quiet(spread.left))spread.left.darkPaper=true;}}
    spreads.forEach((spread,index)=>{if(!spread.id)spread.id=`d01_spread_${index+1}`;});
    const pages=spreads.flatMap(spread=>[spread.left,spread.right].filter(Boolean));
    // v284: the count starts at the half-title, as in a printed book: covers and pasted endpapers carry no number
    {let n=0;pages.forEach(page=>{page.pageNo=['cover','back-cover','paste'].includes(page.kind)?0:++n;});}
    for(const item of (contentsPage.allItems||contentsPage.items))item.page=pages.find(page=>page.sectionId===item.sectionId&&(item.part?page.kind==='part':page.layout==='chapter-intro'))?.pageNo||'';
    // v275 — the report also names photos too small for the place they were given (about 150 dpi or less in print, where the
    // page or spread is about 28 cm wide): the author may keep them or replace them
    {const small=new Map();
      for(const page of pages){const big=['large-photo','photo','chapter','p01-portrait','vignette','fade-photo','rail-photo'].includes(page.kind)||page.bgPhoto||page.panorama;if(!big||!page.source?.photos)continue;
        const index=page.bgPhoto?.photoIndex??page.photoIndex;const photo=page.source.photos[index];if(!photo||!photo.width)continue;
        // v277: about 127 dpi on a 28 cm page (a family photograph prints well so; 1650 named nearly every phone picture)
        // v289: two steps — under 900 px (1700 over a spread) it is too small and better replaced; up to 1400 (2600) it will do and
        // is named quietly, as a choice (it was named as a fault from 1400 down: a 1254 px photograph prints well on a page)
        const wide=!!(page.panorama||page.bgPhoto?.span==='spread'),needed=wide?2600:1400,poor=wide?1700:900,px=Math.max(photo.width,photo.height);
        if(px<needed&&!small.has(photo.id||photo.src))small.set(photo.id||photo.src,{code:px<poor?'PHOTO_TOO_SMALL':'PHOTO_COULD_BE_BETTER',sectionId:page.sectionId||page.source.sectionId,title:page.source.title,photoId:photo.id,caption:String(photo.caption||'').trim(),pageNo:page.pageNo,px:Math.max(photo.width,photo.height),need:needed,wide:!!(page.panorama||page.bgPhoto?.span==='spread')});}
      report.push(...small.values());}
    const result={ready:true,pagination:'dom-exact-v2',designPack:'design-01-editorial',spreads,pages,meta:bookMeta,expectedManuscripts,directorPlan:[],report};
    const integrity=auditExactText(result);
    if(integrity.status!=='pass')throw new Error(`Проверка текста не пройдена: ${(globalThis.OcherkiBookRenderer?.ruleWords||(r=>r.join(', ')))(integrity.violations.map(item=>item.rule))}`);
    return result;
  }

  function auditExactText(result) {
    const violations=[];
    for(const source of result.expectedManuscripts||[]){
      const pages=result.pages.filter(page=>page.sectionId===source.sectionId&&page.measuredFlow);
      if(pages.map(page=>page.text).join('')!==source.text)violations.push({rule:'chapter-source-mismatch',sectionId:source.sectionId});
      let end=0;
      for(const page of pages){
        if(page.sourceRange.start!==end)violations.push({rule:'source-gap-or-overlap',page:page.pageNo});
        end=page.sourceRange.end;
        const flow=page.measuredFlow;
        if(flow.sequence.map(part=>part.text).join('')!==page.text)violations.push({rule:'manuscript-loss-or-duplicate',page:page.pageNo});
        if(['important','important-margin'].includes(page.rhythm)&&!page.importantLine)violations.push({rule:'important-line-missing',page:page.pageNo});
      }
    }
    return {status:violations.length?'fail':'pass',violations,pages:result.pages.length,comparison:'exact',lostCharacters:violations.length?null:0};
  }

  /* v333: the book keeps how it lay — a photo the author left to the director lies as it lay before (autoLayout, autoHero: what the
     director gave it last time); only what is new, or what the author asked to be laid «красиво» anew, is decided again.
     meta.ignorePins lays the book as the director would lay it from nothing (to tell what «Собрать книгу красиво» would change) */
  function withPins(structure, meta) {
    if (!structure || meta?.ignorePins === true) return structure;
    let any = false;
    const sections = (structure.sections || []).map(sec => {
      if (!sec || !Array.isArray(sec.pages)) return sec;
      let touched = false;
      const pages = sec.pages.map(pg => {
        if (!pg || !Array.isArray(pg.photos)) return pg;
        let hit = false;
        const photos = pg.photos.map(ph => {
          if (!ph) return ph;
          const free = String(ph.layoutPreference || 'auto').toLowerCase() === 'auto';
          const lay = free && ph.autoLayout ? String(ph.autoLayout) : '';
          const hero = !String(ph.heroVariant || '').trim() && ph.autoHero ? String(ph.autoHero) : '';
          if (!lay && !hero) return ph;
          hit = true;
          const c = { ...ph, _autoPin: true };
          if (lay) c.layoutPreference = lay;
          if (hero) c.heroVariant = hero;
          return c;
        });
        if (!hit) return pg;
        touched = true;
        return { ...pg, photos };
      });
      if (!touched) return sec;
      any = true;
      return { ...sec, pages };
    });
    return any ? { ...structure, sections } : structure;
  }

  function assemble(structure, meta = {}) {
    structure = withPins(structure, meta);
    if (meta.textRhythmOnly === true) return assembleExactText(structure, meta);
    const P = pageFactory();
    const sections = (structure?.sections || []).filter(section => section && section.included !== false);
    // a chapter is numbered as in the constructor (its place among all the chapters), even when an empty chapter before it stays out of the book
    const chapterNoOf = id => sections.filter(section => section.type === 'chapter').findIndex(section => section.id === id) + 1;
    const byId = id => sections.find(section => section.id === id);
    const chapters = sections.filter(section => section.type === 'chapter').map(normalizeChapter)
      .filter(chapter => chapter.segments.some(segment=>segment.userEdited && (meta.textRhythmOnly === true ? Boolean(segment.text.trim()) : wordCount(segment.text)>=45)) || chapter.photos.length || chapter.documents.length);
    attachStandaloneDocuments(sections, chapters);
    if (!chapters.length) return { ready: false, message: meta.textRhythmOnly === true ? 'Добавьте текст хотя бы в одну главу.' : 'Добавьте в главу минимум 45 слов, одну фотографию или документ.' };
    const textOnlyBook = chapters.every(chapter => chapter.photos.length === 0);
    // Current constructor pass: after the fixed chapter opening, prose is the
    // only active content rhythm. Photo masters remain in the pack for the
    // next implementation phase, but cannot unexpectedly re-enter this build.
    const textRhythmOnly = meta?.textRhythmOnly === true;
    const expectedManuscripts = textRhythmOnly ? chapters.map(chapter => ({
      sectionId: chapter.sectionId, text: chapter.segments.map(segment => segment.remaining).join(' ')
    })) : [];

    const usedChapterTitles = new Set();
    chapters.forEach((chapter, index) => {
      const key = norm(chapter.title);
      if (!key || key === 'новая глава' || usedChapterTitles.has(key)) chapter.title = `Глава ${chapterNoOf(chapter.sectionId)}`;
      usedChapterTitles.add(norm(chapter.title));
    });

    // Resolve the chapter opener before planning the book-wide photo queue.
    // The opener is an editorial anchor: if a chapter has a suitable photo it
    // is the first visual beat; otherwise the left page becomes the quote.
    // Planning before this move used to attach the rail/dark/light roles to
    // the old indexes, so the next build could consume the wrong photo.
    chapters.forEach(chapter => {
      // v305: the photos go into the book in the order they lie in the stack — the opener takes the first one, nothing is moved ahead of the author's order
      void movePhotoToCursor;
    });

    // Apply the automatic rhythm only after every chapter is known. The
    // resulting private director hints do not enter saved photo metadata, so
    // the editor continues to show “Автоматически” until the author chooses a
    // manual override in the card.
    planAutomaticBookCompositions(chapters);

    const spreads = [];
    const [coverTitle, coverSubtitle, coverAuthor, coverFooter, coverKicker, coverYear] = fieldValues(byId('cover'), 6);
    const [titleTitle, titleSubtitle, titleAuthor, titleKicker, titleCity, titleYear, halfKicker] = fieldValues(byId('title'), 7);
    const [epigraphText, epigraphSource] = fieldValues(byId('epigraph'), 2);
    const [dedicationText, dedicationSign, dedicationNames] = fieldValues(byId('dedication'), 3);
    const coverSource = inBookPage(byId('cover')?.pages?.[0]) || {};
    const backCoverSource = inBookPage(byId('back-cover')?.pages?.[0]) || {};
    const bookMeta = Object.assign({}, meta, {
      title: coverTitle || meta.title || 'Семейная хроника',
      subtitle: coverSubtitle || meta.subtitle || '',
      author: coverAuthor || meta.author || '',
      coverFooter: coverFooter || '',
      coverKicker: coverKicker || '',
      year: coverYear || meta.year || ''
    });
    const titleMeta = Object.assign({}, bookMeta, {
      title: titleTitle || bookMeta.title,
      subtitle: titleSubtitle || bookMeta.subtitle,
      author: titleAuthor, // v305: the line at the top of the title is the author's own (a name, years, anything) — empty means nothing there
      titleKicker: titleKicker || '', titleCity: titleCity || '', titleYear: titleYear || '', halfKicker: halfKicker || ''
    });

    if(byId('cover')) spreads.push({ id: 'd01_cover', master: 'D01-SPREAD-COVER', left: null, right: P('cover', { meta: bookMeta, source: coverSource }), single: 'right' });
    // v283: the block starts on a right page facing the pasted endpaper (a tinted stand-in, never printed)
    if(byId('title')){spreads.push({id:'d01_half_title',master:'D01-SPREAD-HALF-TITLE',left:P('paste',{layout:'paste',meta:bookMeta}),right:P('half-title',{layout:'half-title',meta:titleMeta})});spreads.push({id:'d01_titles',master:'D01-SPREAD-TITLES',left:P('blank',{meta:bookMeta}),right:P('title',{layout:'title-page',meta:titleMeta})});}
    else spreads.push({id:'d01_half_title',master:'D01-SPREAD-HALF-TITLE',left:P('paste',{layout:'paste',meta:bookMeta}),right:P('half-title',{layout:'half-title',meta:titleMeta})});

    const contentsPage = P('contents-right', {
      meta: bookMeta,
      items: chapters.map((chapter, index) => ({ sectionId: chapter.sectionId, title: chapter.title, page: '', index }))
    });
    const epigraphPage = epigraphText ? P('epigraph', { epigraphText, epigraphSource, meta: bookMeta }) : P('epigraph', { epigraphText:'Память соединяет поколения.', epigraphSource:'', meta:bookMeta });
    const dedicationPage = P('dedication',{dedicationText:dedicationText||'Тем, кто хранит семейную память.',dedicationSign,meta:bookMeta});
    // v305: the front of the book in the author's order — on the back of the title «Об этой книге» (when written), then the
    // introduction, the contents (always on a right page), the thanks, the dedication and the epigraph; the pages pair into spreads
    const introMatter = sectionPage(byId('intro'), 'Вступление');
    const authorMatter = sectionPage(byId('author'), 'От автора');
    const thanksFront = sectionPage(byId('thanks'), 'Благодарности');
    const aboutMatter = sectionPage(byId('about'), 'Об этой книге');
    const front = [];
    const aboutWritten = byId('about') && aboutMatter.text && (aboutMatter.source?.userEdited || !aboutMatter.source?.sample);
    front.push(aboutWritten ? P('about', { master: 'D01-ABOUT', title: aboutMatter.title || 'Об этой книге', text: aboutMatter.text, source: aboutMatter.source, meta: bookMeta }) : P('blank', { meta: bookMeta }));
    if(byId('intro')) front.push(P('intro', { master: 'D01-INTRO', title: introMatter.title || 'Вступление', text: introMatter.text, source: introMatter.source, meta: bookMeta }));
    if(byId('author')) front.push(P('author-note', { master: 'D01-AUTHOR', title: authorMatter.title || 'От автора', text: authorMatter.text, source: authorMatter.source, meta: bookMeta }));
    if(byId('contents')){ if(front.length % 2 === 0) front.push(P('blank', { meta: bookMeta })); front.push(contentsPage); }
    if(byId('thanks')) front.push(P('thanks', { master: 'D01-THANKS', title: thanksFront.title || 'Благодарности', text: thanksFront.text, source: thanksFront.source, meta: bookMeta }));
    if(byId('dedication')) front.push(dedicationPage);
    if(byId('epigraph')) front.push(epigraphPage);
    if(front.length % 2) front.push(P('blank', { meta: bookMeta }));
    for(let i = 0; i < front.length; i += 2){
      const L = front[i], R = front[i + 1];
      const id = R === contentsPage ? 'd01_contents' : L.kind === 'intro' || R.kind === 'intro' || R.kind === 'author-note' ? 'd01_intro_author' : R.kind === 'dedication' || L.kind === 'dedication' ? 'd01_dedication_epigraph' : 'd01_front_' + i;
      spreads.push({ id, master: R === contentsPage ? 'D01-SPREAD-CONTENTS' : 'D01-SPREAD-FRONT', left: L, right: R });
    }

    const usedQuotes = new Set();
    // A manually entered quote always wins. If an episode has no manual quote,
    // create one deterministic pull quote from its first suitable sentence.
    chapters.forEach(chapter => {
      chapter.segments.forEach((segment,index) => {
        const episodeStart=segment.isEpisodeStart || Boolean(segment.sectionTitle) || index===0;
        if (textRhythmOnly || segment.quote || !segment.text || !episodeStart) return;
        const candidate = sentenceQuote(segment.text, usedQuotes);
        if (!candidate) return;
        segment.quote = candidate;
        segment.text = stripQuote(segment.text, candidate);
        segment.remaining = segment.text;
        segment.autoQuote = true;
      });
    });
    const chapterFirstPages = new Map();
    let globalPhotoSide = 'left';
    const totalBookPhotos=chapters.reduce((sum,chapter)=>sum+chapter.photos.length,0);
    const maxAutomaticPanoramas=Math.max(1,Math.ceil(totalBookPhotos/12));
    let automaticPanoramaCount=0;
    let mosaicUsed=false;
    let bleedUsed=false;
    let darkTextBookUsed=false;
    // A dark text-only pause is not an automatic photo beat. It is opt-in
    // metadata for a future art-directed edition; the normal director uses
    // dark only when a planned dark-gradient photo is actually present.
    const automaticDarkTextEnabled = meta?.automaticDarkText === true;

    const textPage = (chapter, chunk, options = {}) => {
      const withHeading = Boolean(chunk.sectionTitle || (chunk.isStart && chunk.quote));
      const resolvedQuote = chunk.quote || (chunk.isStart ? chunk.segment?.quote || '' : '');
      const inlineQuote = chunk.internalQuote || options.inlineQuote || '';
      const withQuote = Boolean(resolvedQuote || inlineQuote) && options.allowQuote !== false;
      if(withQuote && chunk.segment) chunk.segment.quoteRendered=true;
      return P('text', {
        layout: 'prose-dense',
        master: withQuote ? 'D01-TEXT-QUOTE' : 'D01-TEXT',
        sectionId: chapter.sectionId,
        sourcePageUid: chunk.segment?.sourcePageUid,
        source: chapter,
        text: chunk.text,
        title: chunk.sectionTitle || chapter.title,
        sectionTitle: chunk.sectionTitle,
        episode: chunk.segment?.episode || chapter.episode,
        episodeNo: chunk.segment?.episodeNo || 1,
        showHeading: withHeading,
        dropCap: withHeading && chunk.segment?.dropCapPreference !== 'off',
        pullQuote: withQuote ? (resolvedQuote || inlineQuote) : '',
        dateWatermark: chunk.dateWatermark || '',
        fillRatio: Math.min(1, wordCount(chunk.text) / pageWords(meta, withHeading ? 'textQuote' : inlineQuote ? 'textInlineQuote' : 'text'))
      });
    };
    // A dark photo-gradient is a spread treatment: its companion page must
    // use the dark reading master as well, otherwise the preview produces a
    // black photo page next to an unrelated white text page.
    const darkTextPage = (chapter, chunk = {}) => {
      const page = textPage(chapter, chunk, { allowQuote: false });
      page.kind = 'dark-text';
      page.layout = 'dark-text';
      page.master = 'D01-DARK-TEXT';
      page.pullQuote = '';
      return page;
    };
    // The old engine used a static word count for every page. That count is
    // only an estimate: headings, pull quotes, drop caps and photo rails all
    // change the real CSS box. When the browser supplies textFit(), paginate
    // against the actual rendered composition and keep whole words intact.
    const measuredSplit = (chapter, segment, maxWords, fitKey = 'text', options = {}) => {
      const fallback = takeWords(segment.remaining, maxWords);
      const fit = typeof meta.textFit === 'function' ? meta.textFit : null;
      if (!fit) { if (textRhythmOnly) throw new Error('Для пагинации требуется DOM.'); return fallback; }
      const words = wordList(segment.remaining);
      // maxWords is only a fallback for environments without a DOM probe. Once
      // real metrics are available, the manuscript itself is the upper bound.
      // This prevents the old artificial cap from moving a perfectly fitting
      // line to the next page.
      const limit = words.length;
      const isStart = !segment.started;
      const base = {
        key: fitKey,
        sectionTitle: isStart ? segment.sectionTitle : '',
        // Inline pull quotes are an independent row even on a continuation
        // segment. The old isStart-only condition measured the prose as if
        // the quote were absent, then the renderer added it afterwards.
        // That made the last line disappear from the right column.
        quote: fitKey === 'textInlineQuote'
          ? (segment.pendingInlineQuote || options.quote || '')
          : (isStart ? segment.quote : ''),
        dateWatermark: isStart ? segment.dateWatermark : '',
        isStart,
        episode: segment.episode,
        episodeNo: segment.episodeNo,
        ...options
      };
      let low = 1;
      let high = limit;
      let best = 0;
      while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        const candidate = words.slice(0, middle).join(' ');
        let fits = false;
        try { fits = fit(Object.assign({}, base, { text: candidate })); } catch (error) { fits = false; }
        if (fits) {
          best = middle;
          low = middle + 1;
        } else {
          high = middle - 1;
        }
      }
      // A renderer that is still loading must not deadlock pagination. Keep a
      // whole-word fallback for that transient case; never slice characters.
      if (!best && textRhythmOnly) throw new Error('Текст не помещается в измеряемую область.');
      return takeWords(segment.remaining, best > 0 ? best : Math.min(words.length, Math.max(1, Math.floor(Number(maxWords) || 1))));
    };
    const consumeMeasuredSegment = (chapter, maxWords, fitKey = 'text', options = {}) => {
      const segment = currentSegment(chapter);
      if (!segment) return { text: '', sectionTitle: '', quote: '', isStart: false, segment: null };
      const isStart = !segment.started;
      const split = measuredSplit(chapter, segment, maxWords, fitKey, options);
      segment.remaining = split.tail;
      segment.started = true;
      return {
        text: split.head,
        sectionTitle: isStart ? segment.sectionTitle : '',
        quote: isStart ? segment.quote : '',
        dateWatermark: isStart ? segment.dateWatermark : '',
        isStart,
        segment
      };
    };
    const splitMeasuredPages = (text, maxWords, fitKey) => {
      const source = normalizeProse(text);
      if (!source) return [];
      if (typeof meta.textFit !== 'function') return splitIntoPages(source, maxWords);
      const pages = [];
      let remaining = source;
      while (remaining && pages.length < 80) {
        const segment = { remaining, started: false, sectionTitle: '', quote: '', dateWatermark: '', episode: '', episodeNo: 1 };
        const split = measuredSplit(null, segment, maxWords, fitKey);
        if (!split.head) break;
        pages.push(split.head);
        remaining = split.tail;
      }
      return pages;
    };
    // Keep ordinary prose flowing across the whole spread.  A source page is
    // not a reason to leave the second side empty: when the first source page
    // ends, the next editorial segment continues on the companion page.
    const continuationWords = (chapter, limit) => {
      let total = 0;
      let first = true;
      for (const segment of chapter.segments) {
        const count = wordCount(segment.remaining);
        if (!count) continue;
        if (!first && (segment.dateLabel || segment.sectionTitle || segment.quote)) break;
        total += count;
        first = false;
        if (total > limit) return total;
      }
      return total;
    };
    const consumeMeasuredFlow = (chapter, maxWords, fitKey = 'text', options = {}) => {
      const first = currentSegment(chapter);
      if (!first) return { text:'', sectionTitle:'', quote:'', isStart:false, segment:null };
      const isStart = !first.started;
      const parts = [];
      const segments = [];
      let cursor = chapter.segments.indexOf(first);
      while (cursor >= 0 && cursor < chapter.segments.length) {
        const segment = chapter.segments[cursor];
        if (!wordCount(segment.remaining)) { cursor += 1; continue; }
        if (segments.length && (segment.dateLabel || segment.sectionTitle || segment.quote)) break;
        segments.push(segment);
        parts.push(...wordList(segment.remaining));
        cursor += 1;
      }
      if (!parts.length) return { text:'', sectionTitle:'', quote:'', isStart:false, segment:null };

      const fit = typeof meta.textFit === 'function' ? meta.textFit : null;
      let best = Math.min(parts.length, Math.max(1, Math.floor(Number(maxWords) || 1)));
      if (textRhythmOnly && !fit) throw new Error('Для пагинации требуется DOM.');
      if (fit) {
        const base = {
          key: fitKey,
          sectionTitle: isStart ? first.sectionTitle : '',
          quote: fitKey === 'textInlineQuote'
            ? (first.pendingInlineQuote || options.quote || '')
            : (isStart ? first.quote : ''),
          dateWatermark: isStart ? first.dateWatermark : '',
          isStart,
          episode: first.episode,
          episodeNo: first.episodeNo,
          ...options
        };
        let low = 1;
        const requestedLimit = Number(options.wordLimit);
        let high = Number.isFinite(requestedLimit) && requestedLimit > 0
          ? Math.min(parts.length, Math.floor(requestedLimit))
          : parts.length;
        let measured = 0;
        while (low <= high) {
          const middle = Math.floor((low + high) / 2);
          let fits = false;
          try { fits = fit(Object.assign({}, base, { text: parts.slice(0, middle).join(' ') })); } catch (error) { fits = false; }
          if (fits) { measured = middle; low = middle + 1; }
          else high = middle - 1;
        }
        if (textRhythmOnly && !measured) throw new Error('Текст не помещается в измеряемую область.');
        if (measured > 0) best = measured;
      }

      let toConsume = Math.min(best, parts.length);
      const consumed = [];
      segments.forEach(segment => {
        if (!toConsume) return;
        const words = wordList(segment.remaining);
        const count = Math.min(toConsume, words.length);
        if (!count) return;
        consumed.push(...words.slice(0, count));
        segment.remaining = words.slice(count).join(' ');
        segment.started = true;
        toConsume -= count;
      });
      return {
        text: consumed.join(' '),
        sectionTitle: isStart ? first.sectionTitle : '',
        quote: isStart ? first.quote : '',
        dateWatermark: isStart ? first.dateWatermark : '',
        isStart,
        editorialAccentKind: options.editorialAccentKind || '',
        editorialAccentOccurrence: Number.isInteger(options.editorialAccentOccurrence) ? options.editorialAccentOccurrence : 0,
        editorialSequenceIndex: Number.isInteger(options.editorialSequenceIndex) ? options.editorialSequenceIndex : 0,
        editorialOverrideKey: options.editorialOverrideKey || '',
        segment: first
      };
    };
    const consumeEditorialPage = (chapter, maxWords, fitKey = 'text', options = {}) =>
      consumeMeasuredFlow(chapter, maxWords, fitKey, options);
    const consumeEditorialPair = (chapter, maxWords, firstMaxWords = maxWords, firstReserveWords = 0, firstFitKey = 'text', secondFitKey = 'text') => {
      const sourceSegment = currentSegment(chapter);
      if (!sourceSegment) return [{ text:'', segment:null }, { text:'', segment:null }];
      const total = continuationWords(chapter, firstMaxWords + maxWords);
      const hasOpeningMarker = !sourceSegment.started && Boolean(sourceSegment.sectionTitle || sourceSegment.quote);

      // Rebalance only the final/short spread of one uninterrupted text flow.
      // This is the key difference from the previous word-cap approach: the
      // source-page boundary is ignored, while a new heading/quote/date stays
      // an intentional boundary.
      if (!hasOpeningMarker && total > firstMaxWords && total <= firstMaxWords + maxWords) {
        // A first-page internal pull quote is rendered after pagination. Its
        // visual height must therefore be reserved before balancing the prose;
        // otherwise the quote lands at the bottom of the first column and
        // either splits or leaves the companion column visibly short.
        const firstTarget = Math.min(firstMaxWords, Math.max(40, Math.ceil((total - Math.max(0, firstReserveWords)) / 2)));
        const first = consumeEditorialPage(chapter, firstTarget, firstFitKey, { wordLimit: firstTarget });
        const second = consumeEditorialPage(chapter, Math.max(1, total - wordCount(first.text)), secondFitKey);
        return [first, second];
      }

      const first = consumeEditorialPage(chapter, firstMaxWords, firstFitKey);
      const following = currentSegment(chapter);
      if (!following || following.dateLabel) return [first, { text:'', segment:null }];
      const followingCapacity = !following.started && following.sectionTitle
        ? (following.quote ? pageWords(meta,'textQuote') : pageWords(meta,'textHeading'))
        : maxWords;
      const second = consumeEditorialPage(chapter, followingCapacity, secondFitKey);
      return [first, second];
    };
    const consumeEditorialChunk = (chapter, maxWords, firstMaxWords = maxWords, shortTailWords = Math.max(48, Math.floor(maxWords * .18)), fitKey = 'text') =>
      // The measured flow already spans consecutive source pages. Keeping the
      // old second pass here made a continuation look like a fresh full page,
      // then concatenated it back and clipped the last lines.
      consumeMeasuredFlow(chapter, firstMaxWords, fitKey);
    const quietCompanion = chapter => P('quote',{
      layout:'quote',master:'D01-QUOTE',sectionId:chapter.sectionId,source:chapter,
      quote:chapter.segments.find(segment=>segment.quote)?.quote || sentenceQuote(chapter.text,usedQuotes) || chapter.title,
      episode:chapter.episode
    });
    const photoOnlyCompanion = chapter => P('blank',{layout:'blank',master:'D01-ENDPAPER',sectionId:chapter.sectionId,source:chapter});

    chapters.forEach((chapter, chapterIndex) => {
      // The chapter opening is the same editorial stream as every later text
      // page.  A short source-page record must never strand its tail and make
      // the next rendered page appear to start with unrelated prose.
      const intro = consumeEditorialPage(chapter, pageWords(meta,'chapter'), 'chapter');
      let photoCursor = 0;
      const hasHero = heroEligible(chapter.photos[0]);
      const openingQuote = intro.quote || intro.segment?.quote || sentenceQuote(intro.text, usedQuotes) || chapter.title;
      const openingLeftVariant = String(chapter.openingLeftVariant || '').toLowerCase();
      const hero = hasHero
        ? P('chapter', { layout: 'chapter-photo', master: 'D01-CHAPTER-PHOTO', sectionId: chapter.sectionId, sourcePageUid: chapter.sourcePageUid, source: chapter, photoIndex: 0, chapterNo: chapterNoOf(chapter.sectionId), title: chapter.title, episode: chapter.episode })
        : openingLeftVariant === 'initial'
          ? P('chapter-initial', { layout:'chapter-initial', master:'D01-CHAPTER-INITIAL', sectionId:chapter.sectionId, source:chapter, initialLetter:chapter.title, initialText:chapter.openingInitialText || openingQuote, quote:openingQuote, episode:chapter.episode })
          : P('quote', { layout:'quote', master:'D01-QUOTE', sectionId:chapter.sectionId, source:chapter, quote:openingQuote, quoteTone:'light', episode:chapter.episode });
      const opening = P('chapter', { layout: 'chapter-intro', master: 'D01-CHAPTER-TEXT', sectionId: chapter.sectionId, sourcePageUid: chapter.sourcePageUid, source: chapter, text: intro.text, dateWatermark: intro.dateWatermark || '', chapterNo: chapterNoOf(chapter.sectionId), title: chapter.title, episode: chapter.episode });
      if (hasHero) photoCursor = 1;
      // A chapter opener has one fixed reading direction across the entire
      // book: the visual/quote anchor is on the left and the title plus lead
      // text are on the right. Alternating the opener by chapter made the
      // book feel like a random gallery rather than a designed sequence.
      const chapterPhotoSide = 'left';
      spreads.push({ id: `d01_chapter_${chapterIndex + 1}_open`, master: 'D01-SPREAD-CHAPTER', sectionId: chapter.sectionId, left: chapterPhotoSide === 'left' ? hero : opening, right: chapterPhotoSide === 'left' ? opening : hero });
      globalPhotoSide = chapterPhotoSide === 'left' ? 'right' : 'left';
      if (textRhythmOnly) photoCursor = chapter.photos.length;

      let previousMaster = 'D01-SPREAD-CHAPTER';
      let documentCursor = 0;
      let contentSpreadCount = 0;
      let panoramaUsed = false;
      let darkTextUsed = false;
      let quotePauseCount = 0;
      let textRhythmCursor = 0;
      const rhythmOccurrences = { important: 0, margin: 0, 'inline-quote': 0, 'important-margin': 0 };
      const quoteTone = requested => {
        const explicit = String(requested || '').toLowerCase();
        if (explicit === 'light' || explicit === 'dark') return explicit;
        if (isDarkSpread(previousMaster)) return 'light';
        const tone = quotePauseCount % 2 === 0 ? 'light' : 'dark';
        quotePauseCount++;
        return tone;
      };
      const triptychGroupsUsed = new Set();
      let guard = 0;
      while (textRhythmOnly || guard++ < 80) {
        const wordsLeft = remainingWords(chapter);
        const photosLeft = chapter.photos.length - photoCursor;
        const documentsLeft = chapter.documents.length - documentCursor;
        const datesLeft = chapter.segments.some(segment=>segment.dateLabel&&!segment.dateRendered);
        if (!wordsLeft && !photosLeft && !documentsLeft && !datesLeft) break;

        // Active text-first pass: after the fixed chapter opening, each page
        // receives the next treatment in the same three-block cycle. This
        // branch intentionally runs before the photo/document fallbacks so the
        // manuscript cannot be displaced by a visual card.
        if (documentsLeft && (contentSpreadCount > 0 || (!wordsLeft && !photosLeft))) {
          const document = chapter.documents[documentCursor++];
          const documentSource = Object.assign({}, document, { photos: document.photos || [], inferred: document.inferred || {} });
          const explanation = String(document.comment || document.explanation || document.story || document.photos?.[0]?.story || '').trim();
          const documentPages=[];
          if(documentSource.photos.length){
            documentPages.push(P('document',{layout:'document-letter',master:'D01-DOCUMENT',sectionId:chapter.sectionId,sourcePageUid:document.uid,source:documentSource,text:'',title:document.title||'Архивный документ',episode:'Документ'}));
          }
          splitMeasuredPages(document.text || '',pageWords(meta,'document'),'document').forEach((copy,index)=>{
            documentPages.push(P('document',{layout:'document-letter',master:'D01-DOCUMENT',sectionId:chapter.sectionId,sourcePageUid:document.uid,source:Object.assign({},documentSource,{photos:[]}),text:copy,title:index?`${document.title||'Документ'} · продолжение`:document.title||'Расшифровка документа',episode:'Документ',continuation:index>0}));
          });
          splitMeasuredPages(explanation,pageWords(meta,'documentComment'),'documentComment').forEach((copy,index)=>{
            documentPages.push(P('document-comment',{master:'D01-DOCUMENT-COMMENT',sectionId:chapter.sectionId,sourcePageUid:document.uid,source:documentSource,text:copy,title:index?'Пояснение · продолжение':'Пояснение к документу',episode:chapter.episode,continuation:index>0}));
          });
          if(!documentPages.length) continue;
          for(let pageIndex=0;pageIndex<documentPages.length;pageIndex+=2){
            const left=documentPages[pageIndex];
            const right=documentPages[pageIndex+1]||P('blank',{master:'D01-ENDPAPER',meta:bookMeta});
            const documentMaster=pageIndex?'D01-SPREAD-DOCUMENT-CONTINUATION':'D01-SPREAD-DOCUMENT';
            spreads.push({id:`d01_document_${chapterIndex+1}_${documentCursor}_${pageIndex/2+1}`,master:documentMaster,sectionId:chapter.sectionId,left,right});
            previousMaster=documentMaster;
          }
          continue;
        }

        const next = currentSegment(chapter);
        const pendingDate=chapter.segments.find((segment,index)=>segment.dateLabel&&!segment.dateRendered&&chapter.segments.slice(0,index).every(previous=>!wordCount(previous.remaining)));
        if(pendingDate){
          pendingDate.dateRendered=true;
          const dateChunk=wordCount(pendingDate.remaining)?consumeMeasuredSegment(chapter,pageWords(meta,'dateEra'), 'dateEra'):{text:'',segment:pendingDate};
          const era=P('date-era',{layout:'date-era',master:'D01-DATE-ERA',sectionId:chapter.sectionId,sourcePageUid:pendingDate.sourcePageUid,source:chapter,dateLabel:pendingDate.dateLabel,text:dateChunk.text,title:pendingDate.sectionTitle||pendingDate.episode||chapter.title,episode:pendingDate.episode||chapter.episode,episodeNo:pendingDate.episodeNo||1});
          const hasAssociatedComposite=chapter.photos.slice(photoCursor).some(photo=>photo._sourcePageUid===pendingDate.sourcePageUid&&['photo-side-text','photo-top-text','text-top-photo','dark-split','photo-overlay-text'].includes(preference(photo)));
          const companionCapacity=hasAssociatedComposite?Math.max(120,pageWords(meta,'text')-pageWords(meta,'photoSideText')):pageWords(meta,'text');
          const companionChunk=remainingWords(chapter)?consumeEditorialPage(chapter,companionCapacity,'text'):{text:'',segment:null};
          if(companionChunk.text&&pendingDate.quote){companionChunk.quote=pendingDate.quote;pendingDate.quoteRendered=true;}
          const companion=companionChunk.text?textPage(chapter,companionChunk):quietCompanion(chapter);
          spreads.push({master:'D01-SPREAD-DATE-ERA',sectionId:chapter.sectionId,left:era,right:companion});
          previousMaster='D01-SPREAD-DATE-ERA';contentSpreadCount++;
          continue;
        }
        const newEpisode = Boolean(next && !next.started && next.sectionTitle);
        if (newEpisode && wordsLeft) {
          const forcedQuote = next.quote || sentenceQuote(next.remaining, usedQuotes);
          // An episode opening consumes a full editorial page, not only the
          // current source-page segment. Once the opening segment ends, an
          // unmarked continuation is allowed to flow into the same page,
          // exactly as in a word processor. This prevents a short source-page
          // tail from making the companion page look truncated.
          const firstChunk = consumeEditorialPage(chapter, forcedQuote ? pageWords(meta,'textQuote') : pageWords(meta,'textHeading'), forcedQuote ? 'textQuote' : 'textHeading');
          if (forcedQuote) { firstChunk.quote = forcedQuote; firstChunk.text = stripQuote(firstChunk.text, forcedQuote); }
          const first = textPage(chapter, firstChunk);
          if (forcedQuote) { first.master = 'D01-TEXT-QUOTE'; first.pullQuote = forcedQuote; }
          const following = currentSegment(chapter);
          const followingText = following && !following.dateLabel ? following : null;
          const secondCapacity = followingText && !followingText.started && followingText.sectionTitle
            ? (followingText.quote ? pageWords(meta,'textQuote') : pageWords(meta,'textHeading'))
            : pageWords(meta,'text');
          const secondChunk = followingText
            ? consumeEditorialPage(chapter, secondCapacity, followingText && !followingText.started && followingText.sectionTitle ? (followingText.quote ? 'textQuote' : 'textHeading') : 'text')
            : { text: '', sectionTitle: '', quote: '', isStart: false, segment: null };
          // Dark text is reserved for the deliberate dark-pause rhythm below;
          // a short companion stays light so dark quote pages do not repeat.
          const useDarkCompanion=false;
          let second;
          if(useDarkCompanion){
            const darkPull=sentenceQuote(secondChunk.text,usedQuotes);
            second=P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:secondChunk.segment?.sourcePageUid,source:chapter,text:stripQuote(secondChunk.text,darkPull),title:secondChunk.sectionTitle||chapter.title,sectionTitle:secondChunk.sectionTitle,episode:secondChunk.segment?.episode||chapter.episode,pullQuote:darkPull});
            darkTextUsed=true;darkTextBookUsed=true;
          }else second=secondChunk.text?textPage(chapter,secondChunk,{allowQuote:Boolean(secondChunk.sectionTitle)}):null;
          const textSpreadMaster=useDarkCompanion?'D01-SPREAD-DARK-TEXT':firstChunk.quote?'D01-SPREAD-TEXT-QUOTE':'D01-SPREAD-TEXT';
          spreads.push({ master:textSpreadMaster, sectionId: chapter.sectionId, left: first, right: second });
          previousMaster=textSpreadMaster;
          contentSpreadCount++;
          continue;
        }

        // A restrained two-page dark pause: ordinary prose on both pages,
        // without turning the spread into a pair of decorative quotations.
        // It is intentionally rare and only appears after the opening rhythm
        // has established the chapter.
        const autoDarkTextPair=Boolean(automaticDarkTextEnabled&&!textOnlyBook&&!darkTextUsed&&!darkTextBookUsed&&!photosLeft&&wordCount(currentSegment(chapter)?.remaining)>=pageWords(meta,'darkText')*2&&(contentSpreadCount===1||contentSpreadCount%5===3)&&!isDarkPauseBlocked(previousMaster));
        if(autoDarkTextPair){
          const firstChunk=consumeEditorialPage(chapter,pageWords(meta,'darkText'), 'darkText');
          const secondChunk=remainingWords(chapter)
            ? consumeEditorialPage(chapter,pageWords(meta,'darkText'), 'darkText')
            : {text:'',segment:null};
          const first=P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:firstChunk.segment?.sourcePageUid,source:chapter,text:firstChunk.text,title:firstChunk.sectionTitle||chapter.title,sectionTitle:firstChunk.sectionTitle,episode:firstChunk.segment?.episode||chapter.episode});
          const second=secondChunk.text?P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:secondChunk.segment?.sourcePageUid,source:chapter,text:secondChunk.text,title:secondChunk.sectionTitle||chapter.title,sectionTitle:secondChunk.sectionTitle,episode:secondChunk.segment?.episode||chapter.episode}):quietCompanion(chapter);
          const darkOnLeft=chapterIndex%2===0;
          spreads.push({master:'D01-SPREAD-DARK-TEXT-PAIR',sectionId:chapter.sectionId,left:darkOnLeft?first:second,right:darkOnLeft?second:first});
          previousMaster='D01-SPREAD-DARK-TEXT-PAIR';contentSpreadCount++;darkTextUsed=true;darkTextBookUsed=true;
          continue;
        }

        // A user can explicitly request one photograph across both pages.
        // Keep the same source on the two page objects; the renderer crops the
        // left and right halves of that source, so this is a true panorama,
        // not two unrelated square photos.
        const panoramaPhoto = chapter.photos[photoCursor];

        // If another visually heavy composition is waiting immediately after
        // a heavy spread, place a full text spread between them. This keeps the
        // photographic rhythm without letting the ordinary photo/text fallback
        // consume a panorama, cross-spine image, mosaic or grouped composition.
        const waitingPreference=panoramaPhoto?preference(panoramaPhoto):'';
        const waitingHeavyPhoto=Boolean(panoramaPhoto&&(
          ['spread','bleed-text','spread-pair','triptych','duo','stacked-text','mosaic','quote-band-pair','photo-1p5-text','photo-gradient-text','dark-gradient-photo'].includes(waitingPreference) ||
          (isAuto(panoramaPhoto)&&photoAspect(panoramaPhoto)>=1.55&&highResolution(panoramaPhoto))
        ));
        const waitingReferencePhoto=Boolean(panoramaPhoto&&(
          ['photo-top-text','text-top-photo','photo-side-text','dark-split','dark-photo-pair','photo-overlay-text'].includes(waitingPreference) ||
          (isAuto(panoramaPhoto)&&photoAspect(panoramaPhoto)>=1.08&&photoAspect(panoramaPhoto)<1.35)
        ));
        if((waitingHeavyPhoto||waitingReferencePhoto)&&isHeavySpread(previousMaster)&&wordsLeft){
          const firstSegment=currentSegment(chapter);
          const firstHasHeading=!firstSegment?.started&&Boolean(firstSegment?.sectionTitle);
          const firstHasQuote=!firstSegment?.started&&Boolean(firstSegment?.quote);
          // Every third ordinary text spread gets one deterministic pull quote
          // in the reserved row above the columns. It is never a child of the
          // multicolumn flow, so it cannot create a third column or split.
          const inlineQuoteCandidate=(!firstHasHeading&&!firstHasQuote&&contentSpreadCount>0&&contentSpreadCount%3===2)
            ? quoteCandidate(takeWords(firstSegment?.remaining||'',Math.max(80,Math.floor(pageWords(meta,'text')*.82))).head,usedQuotes,contentSpreadCount) : '';
          const firstNeedsInlineQuote=Boolean(inlineQuoteCandidate);
          const firstCapacity=firstNeedsInlineQuote?pageWords(meta,'textInlineQuote'):firstHasQuote?pageWords(meta,'textQuote'):firstHasHeading?pageWords(meta,'textHeading'):pageWords(meta,'text');
          if(firstNeedsInlineQuote&&firstSegment) firstSegment.pendingInlineQuote=inlineQuoteCandidate;
          const firstFitKey=firstNeedsInlineQuote?'textInlineQuote':firstHasQuote?'textQuote':firstHasHeading?'textHeading':'text';
          const [firstChunk,secondChunk]=consumeEditorialPair(chapter,pageWords(meta,'text'),firstCapacity,firstNeedsInlineQuote?90:0,firstFitKey,'text');
          if(firstSegment) delete firstSegment.pendingInlineQuote;
          if(firstNeedsInlineQuote&&firstChunk.text.includes(inlineQuoteCandidate)){
            usedQuotes.add(norm(inlineQuoteCandidate));
            firstChunk.text=stripQuote(firstChunk.text,inlineQuoteCandidate);
            firstChunk.internalQuote=inlineQuoteCandidate;
          }
          const first=textPage(chapter,firstChunk);
          const second=secondChunk.text?textPage(chapter,secondChunk,{allowQuote:false}):quietCompanion(chapter);
          spreads.push({master:'D01-SPREAD-TEXT',sectionId:chapter.sectionId,left:first,right:second});
          previousMaster='D01-SPREAD-TEXT';contentSpreadCount++;
          continue;
        }
        if(next?.quote && next.started && !next.quoteRendered && !next.autoQuote && wordsLeft && contentSpreadCount%4===0){
          next.quoteRendered=true;
          const chunk=consumeEditorialPage(chapter,pageWords(meta,'quoteCompanion'), 'quoteCompanion');
          const quotePage=P('quote',{layout:'quote',master:'D01-QUOTE',sectionId:chapter.sectionId,source:chapter,quote:next.quote,quoteTone:quoteTone(next.quoteTone),episode:next.episode||chapter.episode});
          const copy=textPage(chapter,Object.assign({},chunk,{sectionTitle:'',quote:''}),{allowQuote:false});
          const quoteOnLeft=chapterIndex%2===0;
          spreads.push({master:'D01-SPREAD-QUOTE',sectionId:chapter.sectionId,left:quoteOnLeft?quotePage:copy,right:quoteOnLeft?copy:quotePage});
          previousMaster='D01-SPREAD-QUOTE'; contentSpreadCount++;
          continue;
        }
        if (panoramaPhoto && preference(panoramaPhoto)==='text-quote' && !panoramaPhoto._textQuoteHandled && wordsLeft) {
          panoramaPhoto._textQuoteHandled=true;
          const segment=currentSegment(chapter);
          const pull=segment?.quote || sentenceQuote(segment?.remaining || chapter.text,usedQuotes);
          const chunk=consumeEditorialPage(chapter,pull?pageWords(meta,'textQuote'):pageWords(meta,'text'), pull?'textQuote':'text');
          const first=textPage(chapter,Object.assign({},chunk,{quote:pull||chunk.quote}));
          const nextChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'), 'text'):{text:'',segment:null};
          const second=nextChunk.text?textPage(chapter,nextChunk,{allowQuote:false}):P('quote',{layout:'quote',master:'D01-QUOTE',sectionId:chapter.sectionId,source:chapter,quote:pull||'Семейная память продолжает жить.',episode:chapter.episode});
          spreads.push({master:'D01-SPREAD-TEXT-QUOTE',sectionId:chapter.sectionId,left:first,right:second});
          previousMaster='D01-SPREAD-TEXT-QUOTE'; contentSpreadCount++;
          continue;
        }
        const panoramaIsHorizontal=Boolean(panoramaPhoto&&photoAspect(panoramaPhoto)>=1.35);
        const explicitPanorama = Boolean(panoramaPhoto && panoramaIsHorizontal && !panoramaPhoto._triptychReserved && (preference(panoramaPhoto) === 'spread' || panoramaPhoto.layoutPreference === 'spread' || panoramaPhoto.fullSpread === true || panoramaPhoto.spread === true));
        const automaticPanorama = Boolean(panoramaPhoto && panoramaIsHorizontal && !panoramaPhoto._triptychReserved && !panoramaPhoto._directorReserved && autoPanoramaCandidate(panoramaPhoto) && !panoramaUsed && automaticPanoramaCount<maxAutomaticPanoramas && !isHeavySpread(previousMaster));
        if (panoramaPhoto && (explicitPanorama || automaticPanorama)) {
          const idx = photoCursor++;
          const left = P('photo', { layout: 'panorama', master: 'D01-PANORAMA', panorama: true, panoramaSide: 'left', sectionId: chapter.sectionId, source: chapter, photoIndex: idx, episode: chapter.episode });
          const right = P('photo', { layout: 'panorama', master: 'D01-PANORAMA', panorama: true, panoramaSide: 'right', hideCaption: true, sectionId: chapter.sectionId, source: chapter, photoIndex: idx, episode: chapter.episode });
          spreads.push({ master: 'D01-SPREAD-PANORAMA', sectionId: chapter.sectionId, left, right, panorama: true });
          previousMaster = 'D01-SPREAD-PANORAMA';
          panoramaUsed = true;
          if(automaticPanorama) automaticPanoramaCount++;
          contentSpreadCount++;
          continue;
        }

        // A horizontal image may cross the spine and continue into part of
        // the neighbouring page, leaving a narrow editorial text rail.
        const bleedPhoto=chapter.photos[photoCursor];
        const explicitBleed=bleedPhoto&&preference(bleedPhoto)==='bleed-text'&&photoAspect(bleedPhoto)>=1.35;
        const automaticBleed=Boolean(bleedPhoto&&isAuto(bleedPhoto)&&photoAspect(bleedPhoto)>=1.55&&highResolution(bleedPhoto)&&wordsLeft>=140&&!bleedUsed&&contentSpreadCount>=2&&!isHeavySpread(previousMaster));
        if(bleedPhoto&&wordsLeft&&(explicitBleed||automaticBleed)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'bleedText'),pageWords(meta,'bleedText'),Math.max(48,Math.floor(pageWords(meta,'bleedText')*.18)),'bleedText');
          const index=photoCursor++;
          const railSide=bleedPhoto.textRailSide==='left'?'left':bleedPhoto.textRailSide==='right'?'right':contentSpreadCount%2===0?'right':'left';
          const left=P('bleed-text',{layout:'bleed-text',master:'D01-BLEED-TEXT',bleedSide:railSide==='right'?'left':'rail-left',railSide,sectionId:chapter.sectionId,source:chapter,photoIndex:index,episode:chapter.episode});
          const right=P('bleed-text',{layout:'bleed-text',master:'D01-BLEED-TEXT',bleedSide:railSide==='right'?'right':'full-right',railSide,sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode});
          spreads.push({master:'D01-SPREAD-BLEED-TEXT',sectionId:chapter.sectionId,left,right,continuousImage:true});
          previousMaster='D01-SPREAD-BLEED-TEXT';contentSpreadCount++;bleedUsed=true;globalPhotoSide='left';
          continue;
        }

        // One source photo occupies a full page and continues onto roughly
        // half of the next page; the remaining half is a text rail. The rail
        // mirrors left/right while the source index stays identical on both
        // pages, so it is a real 1.5-page image composition.
        const railPhoto=chapter.photos[photoCursor];
        const railPreference=railPhoto?preference(railPhoto):'';
        const explicitPhotoRail=Boolean(railPhoto&&['photo-rail','photo-rail-right','photo-rail-left','photo-1p5-text'].includes(railPreference));
        const automaticPhotoRail=Boolean(railPhoto&&isAuto(railPhoto)&&photoAspect(railPhoto)>=1.35&&photoAspect(railPhoto)<1.48&&wordsLeft>=120&&contentSpreadCount%4===1&&!isHeavySpread(previousMaster));
        if(railPhoto&&wordsLeft&&(explicitPhotoRail||automaticPhotoRail)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'photoSideText'),pageWords(meta,'photoSideText'),Math.max(48,Math.floor(pageWords(meta,'photoSideText')*.18)),'photoRailText');
          const index=photoCursor++;
          const railSide=railPreference==='photo-rail-left'?'left':railPreference==='photo-rail-right'?'right':contentSpreadCount%2===0?'right':'left';
          const imagePage=P('photo-rail-image',{layout:'photo-rail-image',master:'D01-PHOTO-RAIL',sectionId:chapter.sectionId,source:chapter,photoIndex:index,railSide,episode:chapter.episode});
          const textPage=P('photo-rail-text',{layout:'photo-rail-text',master:'D01-PHOTO-RAIL',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,railSide,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode,episodeNo:chunk.segment?.episodeNo||1});
          // The requested rail side is the text side of the spread. Keep the
          // full-page image opposite it so an explicit left/right choice is
          // visible in the assembled book instead of being overridden by the
          // previous photo rhythm.
          const imageOnLeft=railSide==='right';
          spreads.push({master:'D01-SPREAD-PHOTO-RAIL',sectionId:chapter.sectionId,left:imageOnLeft?imagePage:textPage,right:imageOnLeft?textPage:imagePage,continuousImage:true,photoRail:true});
          globalPhotoSide=imageOnLeft?'right':'left';previousMaster='D01-SPREAD-PHOTO-RAIL';contentSpreadCount++;
          continue;
        }

        // Reference-derived paired compositions: a designed photo/text page
        // faces a second large photograph. The pair is selected automatically
        // for a quiet two-image sequence and can also be forced per photo.
        const pairedFirst=chapter.photos[photoCursor];
        const pairedSecond=chapter.photos[photoCursor+1];
        const pairedFirstPreference=pairedFirst?preference(pairedFirst):'';
        const pairedSecondAvailable=Boolean(pairedSecond&&!pairedSecond?._directorPreference&&!['spread','bleed-text','spread-pair','triptych','duo','stacked-text','mosaic','quote-band-pair'].includes(preference(pairedSecond)));
        const explicitPhotoOverPair=pairedFirst&&pairedSecondAvailable&&pairedFirstPreference==='photo-top-text';
        const explicitTextOverPair=pairedFirst&&pairedSecondAvailable&&pairedFirstPreference==='text-top-photo';
        const automaticPhotoOverPair=pairedFirst&&pairedSecondAvailable&&isAuto(pairedFirst)&&photoAspect(pairedFirst)>=1.18&&photoAspect(pairedFirst)<1.35&&wordsLeft>=120&&contentSpreadCount%4===0&&!isHeavySpread(previousMaster);
        const automaticTextOverPair=pairedFirst&&pairedSecondAvailable&&isAuto(pairedFirst)&&photoAspect(pairedFirst)>=1.08&&photoAspect(pairedFirst)<1.35&&wordsLeft>=120&&contentSpreadCount%4===2&&!isHeavySpread(previousMaster);
        if(photosLeft>=2&&wordsLeft&&(explicitPhotoOverPair||automaticPhotoOverPair||explicitTextOverPair||automaticTextOverPair)){
          const photoOver=explicitPhotoOverPair||automaticPhotoOverPair;
          const compositeFitKey=photoOver?'photoOverText':'textOverPhoto';
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,compositeFitKey),pageWords(meta,compositeFitKey),Math.max(48,Math.floor(pageWords(meta,compositeFitKey)*.18)),compositeFitKey);
          const firstIndex=photoCursor++,secondIndex=photoCursor++;
          const composite=P(photoOver?'photo-over-text':'text-over-photo',{layout:photoOver?'photo-over-text':'text-over-photo',master:photoOver?'D01-PHOTO-OVER-TEXT':'D01-TEXT-OVER-PHOTO',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:firstIndex,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode,episodeNo:chunk.segment?.episodeNo||1,dropCap:Boolean(chunk.sectionTitle)});
          const large=P('photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:secondIndex,episode:chapter.episode});
          const onLeft=globalPhotoSide==='left';
          spreads.push({master:photoOver?'D01-SPREAD-PHOTO-OVER-TEXT-LARGE':'D01-SPREAD-TEXT-OVER-PHOTO-LARGE',sectionId:chapter.sectionId,left:onLeft?composite:large,right:onLeft?large:composite});
          globalPhotoSide=onLeft?'right':'left';previousMaster=photoOver?'D01-SPREAD-PHOTO-OVER-TEXT-LARGE':'D01-SPREAD-TEXT-OVER-PHOTO-LARGE';contentSpreadCount++;
          continue;
        }

        // Two-photo spread with a shared quote/caption band, derived from the
        // supplied reference with unequal image widths below a quiet header.
        const bandPair=chapter.photos.slice(photoCursor,photoCursor+2);
        const bandQuote=bandPair.length===2?(next?.quote||sentenceQuote(next?.remaining||chapter.text,usedQuotes)||chapter.title):'';
        // A planned pair belongs to its lead photo. Looking at both items
        // here allowed a later planned dark/light beat to be swallowed as the
        // companion of a pair that started one photo earlier.
        const explicitBand=bandPair.length===2&&(
          bandPair.some(photo=>String(photo?.layoutPreference||'').toLowerCase()==='quote-band-pair') ||
          preference(bandPair[0])==='quote-band-pair'
        );
        const automaticBand=bandPair.length===2&&bandPair.every(isAuto)&&!sameSourcePage(bandPair)&&Boolean(bandQuote)&&(contentSpreadCount===0||contentSpreadCount%3===1)&&!isHeavySpread(previousMaster);
        if(photosLeft>=2&&(explicitBand||automaticBand)){
          const firstIndex=photoCursor++,secondIndex=photoCursor++;
          const left=P('quote-band-photo',{layout:'quote-band-photo',master:'D01-QUOTE-BAND-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:firstIndex,quote:bandQuote,episode:chapter.episode});
          const right=P('quote-band-photo',{layout:'quote-band-photo',master:'D01-QUOTE-BAND-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:secondIndex,secondary:true,episode:chapter.episode});
          if(next&&bandQuote)next.quoteRendered=true;
          spreads.push({master:'D01-SPREAD-QUOTE-BAND',sectionId:chapter.sectionId,left,right});
          previousMaster='D01-SPREAD-QUOTE-BAND';contentSpreadCount++;globalPhotoSide='left';
          continue;
        }

        // Dense editorial mosaic: at least five unused photos, maximum twelve,
        // used at most once in the book and never next to another heavy spread.
        const mosaicPool=chapter.photos.slice(photoCursor,photoCursor+12);
        const explicitMosaic=mosaicPool.length>=5&&mosaicPool.some(photo=>preference(photo)==='mosaic');
        const automaticMosaic=mosaicPool.length>=5&&mosaicPool.slice(0,5).every(isAuto)&&sameSourcePage(mosaicPool.slice(0,5))&&!mosaicUsed&&!isHeavySpread(previousMaster);
        if(photosLeft>=5&&(explicitMosaic||automaticMosaic)){
          const sourceKey=mosaicPool[0]?._sourcePageUid;
          const takeCount=Math.min(12,mosaicPool.findIndex((photo,index)=>index>0&&photo._sourcePageUid!==sourceKey)===-1?mosaicPool.length:mosaicPool.findIndex((photo,index)=>index>0&&photo._sourcePageUid!==sourceKey));
          const indices=[];
          for(let i=0;i<Math.max(5,takeCount);i++)indices.push(photoCursor++);
          const mosaic=P('mosaic',{layout:'mosaic',master:'D01-MOSAIC',sectionId:chapter.sectionId,source:chapter,photoIndices:indices,episode:chapter.episode});
          const copyChunk=consumeEditorialChunk(chapter,pageWords(meta,'photoText'),pageWords(meta,'photoText'),Math.max(48,Math.floor(pageWords(meta,'photoText')*.18)),'photoText');
          const companion=copyChunk.text?textPage(chapter,copyChunk,{allowQuote:false}):photoOnlyCompanion(chapter);
          const photoOnLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-MOSAIC',sectionId:chapter.sectionId,left:photoOnLeft?mosaic:companion,right:photoOnLeft?companion:mosaic});
          globalPhotoSide=photoOnLeft?'right':'left';previousMaster='D01-SPREAD-MOSAIC';contentSpreadCount++;mosaicUsed=true;
          continue;
        }

        // Two stacked photographs plus a narrow text column. With prose this
        // takes priority over the plain two-photo sheet.
        const stackedPair=chapter.photos.slice(photoCursor,photoCursor+2);
        const explicitStacked=stackedPair.length===2&&stackedPair.some(photo=>preference(photo)==='stacked-text');
        const automaticStacked=stackedPair.length===2&&stackedPair.every(isAuto)&&stackedPair.every(photo=>photo._sourceGroupSize===3)&&!stackedPair.some(photo=>photo._triptychReserved)&&sameSourcePage(stackedPair)&&wordsLeft>=120&&!isHeavySpread(previousMaster);
        if(photosLeft>=2&&wordsLeft&&(explicitStacked||automaticStacked)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'stackedText'),pageWords(meta,'stackedText'),Math.max(48,Math.floor(pageWords(meta,'stackedText')*.18)),'stackedText');
          const indices=[photoCursor++,photoCursor++];
          const composite=P('stacked-text',{layout:'stacked-text',master:'D01-STACKED-TEXT',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndices:indices,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode,episodeNo:chunk.segment?.episodeNo||1,mirror:globalPhotoSide==='right'});
          const nextChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=nextChunk.text?textPage(chapter,nextChunk,{allowQuote:false}):photoOnlyCompanion(chapter);
          const compositeOnLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-STACKED-TEXT',sectionId:chapter.sectionId,left:compositeOnLeft?composite:companion,right:compositeOnLeft?companion:composite});
          globalPhotoSide=compositeOnLeft?'right':'left';previousMaster='D01-SPREAD-STACKED-TEXT';contentSpreadCount++;
          continue;
        }

        // Two different photographs, one per page. The Director selects this
        // as a quiet photographic spread when a pair has little/no prose; a
        // manual `spread-pair` request always has priority.
        const photoPair = chapter.photos.slice(photoCursor, photoCursor + 2);
        const explicitPhotoPair = photoPair.length === 2 && photoPair.some(photo => preference(photo) === 'spread-pair');
        const directorBaseline = photo => isAuto(photo) || preference(photo) === 'photo-text';
        const automaticPhotoPair = photoPair.length === 2 && photoPair.every(directorBaseline) && !sameSourcePage(photoPair) && wordsLeft < 90 && !isHeavySpread(previousMaster);
        if (photosLeft >= 2 && (explicitPhotoPair || automaticPhotoPair)) {
          const firstIndex=photoCursor++, secondIndex=photoCursor++;
          const left=P('photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:firstIndex,episode:chapter.episode});
          const right=P('photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:secondIndex,episode:chapter.episode});
          spreads.push({master:'D01-SPREAD-TWO-PHOTO',sectionId:chapter.sectionId,left,right});
          previousMaster='D01-SPREAD-TWO-PHOTO'; contentSpreadCount++; globalPhotoSide='left';
          continue;
        }

        const triptychCandidate = chapter.photos.slice(photoCursor, photoCursor + 3);
        const requestedTriptych = triptychCandidate.some(photo=>preference(photo)==='triptych');
        const triptychKey = triptychCandidate[0]?._triptychGroup || (requestedTriptych ? `manual-triptych-${chapter.sectionId}-${photoCursor}` : '');
        // A manual picker action is enough to request the triptych. Automatic
        // triptychs retain their source-group requirement, but manual use must
        // also work for three ordinary photos selected in sequence.
        const explicitTriptych = requestedTriptych
          ? triptychCandidate.length===3
          : Boolean(triptychKey) && triptychCandidate.length===3 && triptychCandidate.every(photo=>photo?._triptychGroup===triptychKey);
        if (photosLeft >= 3 && explicitTriptych && !triptychGroupsUsed.has(triptychKey) && !isHeavySpread(previousMaster)) {
          const indices = [photoCursor++, photoCursor++, photoCursor++];
          const collage = P('three-photo', { layout: 'photo-triptych', master: 'D01-THREE-PHOTO', sectionId: chapter.sectionId, source: chapter, photoIndices: indices, episode: chapter.episode });
          const copyChunk = consumeEditorialChunk(chapter, pageWords(meta,'photoText'),pageWords(meta,'photoText'),Math.max(48,Math.floor(pageWords(meta,'photoText')*.18)),'photoText');
          const copy = copyChunk.text ? textPage(chapter, copyChunk, { allowQuote: false }) : photoOnlyCompanion(chapter);
          const photoOnLeft = globalPhotoSide === 'left';
          spreads.push({ master: 'D01-SPREAD-THREE-PHOTO', sectionId: chapter.sectionId, left: photoOnLeft ? collage : copy, right: photoOnLeft ? copy : collage });
          globalPhotoSide = photoOnLeft ? 'right' : 'left';
          triptychGroupsUsed.add(triptychKey);
          previousMaster = 'D01-SPREAD-THREE-PHOTO';
          contentSpreadCount++;
          continue;
        }

        // Two photographs on one sheet. Automatic use is limited to two
        // images uploaded to the same source sheet and never follows another
        // visually heavy spread.
        const duoCandidate=chapter.photos.slice(photoCursor,photoCursor+2);
        const explicitDuo=duoCandidate.length===2 && duoCandidate.some(photo=>preference(photo)==='duo');
        const automaticDuo=duoCandidate.length===2 && sameSourcePage(duoCandidate) && duoCandidate.every(directorBaseline) && !isHeavySpread(previousMaster);
        if(photosLeft>=2 && (explicitDuo||automaticDuo)){
          const indices=[photoCursor++,photoCursor++];
          const duo=P('two-photo',{layout:'photo-duo',master:'D01-TWO-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndices:indices,episode:chapter.episode});
          const copyChunk=consumeEditorialChunk(chapter,pageWords(meta,'photoText'),pageWords(meta,'photoText'),Math.max(48,Math.floor(pageWords(meta,'photoText')*.18)),'photoText');
          const companion=copyChunk.text?textPage(chapter,copyChunk,{allowQuote:false}):photoOnlyCompanion(chapter);
          const photoOnLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-DUO',sectionId:chapter.sectionId,left:photoOnLeft?duo:companion,right:photoOnLeft?companion:duo});
          globalPhotoSide=photoOnLeft?'right':'left'; previousMaster='D01-SPREAD-DUO'; contentSpreadCount++;
          continue;
        }

        const mixedPhoto=chapter.photos[photoCursor];
        const mixedPreference=mixedPhoto?preference(mixedPhoto):'';
        const darkPairFirst=mixedPhoto;
        const darkPairSecond=chapter.photos[photoCursor+1];
        const explicitDarkPhotoPair=Boolean(darkPairFirst&&darkPairSecond&&(
          mixedPreference==='dark-photo-pair' || preference(darkPairSecond)==='dark-photo-pair'));
        const automaticDarkPhotoPair=Boolean(darkPairFirst&&darkPairSecond&&isAuto(darkPairFirst)&&isAuto(darkPairSecond)&&
          sameSourcePage([darkPairFirst,darkPairSecond])&&wordsLeft>=pageWords(meta,'darkSplit')*1.7&&
          photoAspect(darkPairFirst)>=.72&&photoAspect(darkPairSecond)>=.72&&contentSpreadCount%7===4&&!isDarkPauseBlocked(previousMaster));
        if(wordsLeft&&photosLeft>=2&&(explicitDarkPhotoPair||automaticDarkPhotoPair)){
          const firstChunk=consumeEditorialChunk(chapter,pageWords(meta,'darkSplit'),pageWords(meta,'darkSplit'),Math.max(48,Math.floor(pageWords(meta,'darkSplit')*.18)),'darkSplit');
          const secondChunk=remainingWords(chapter)?consumeEditorialChunk(chapter,pageWords(meta,'darkSplit'),pageWords(meta,'darkSplit'),Math.max(48,Math.floor(pageWords(meta,'darkSplit')*.18)),'darkSplit'):{text:'',segment:null};
          const first=P('dark-split',{layout:'dark-split',master:'D01-DARK-SPLIT',sectionId:chapter.sectionId,sourcePageUid:firstChunk.segment?.sourcePageUid,source:chapter,photoIndex:photoCursor++,text:firstChunk.text,title:firstChunk.sectionTitle||chapter.title,sectionTitle:firstChunk.sectionTitle,episode:firstChunk.segment?.episode||chapter.episode});
          const second=P('dark-split',{layout:'dark-split',master:'D01-DARK-SPLIT',sectionId:chapter.sectionId,sourcePageUid:secondChunk.segment?.sourcePageUid,source:chapter,photoIndex:photoCursor++,text:secondChunk.text,title:secondChunk.sectionTitle||chapter.title,sectionTitle:secondChunk.sectionTitle,episode:secondChunk.segment?.episode||chapter.episode});
          spreads.push({master:'D01-SPREAD-DARK-PHOTO-PAIR',sectionId:chapter.sectionId,left:first,right:second,darkPhotoPair:true});
          globalPhotoSide='right';previousMaster='D01-SPREAD-DARK-PHOTO-PAIR';contentSpreadCount++;
          continue;
        }
        const autoDarkSplit=mixedPhoto&&isAuto(mixedPhoto)&&photoAspect(mixedPhoto)<=.92&&wordsLeft>=pageWords(meta,'darkSplit')&&contentSpreadCount<=1&&!isDarkPauseBlocked(previousMaster);
        if(mixedPhoto&&wordsLeft&&(mixedPreference==='dark-split'||autoDarkSplit)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'darkSplit'),pageWords(meta,'darkSplit'),Math.max(48,Math.floor(pageWords(meta,'darkSplit')*.18)),'darkSplit');
          const index=photoCursor++;
          const composite=P('dark-split',{layout:'dark-split',master:'D01-DARK-SPLIT',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode});
          const companionChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=companionChunk.text?textPage(chapter,companionChunk,{allowQuote:false}):quietCompanion(chapter);
          const onLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-DARK-SPLIT',sectionId:chapter.sectionId,left:onLeft?composite:companion,right:onLeft?companion:composite});
          globalPhotoSide=onLeft?'right':'left';previousMaster='D01-SPREAD-DARK-SPLIT';contentSpreadCount++;
          continue;
        }
        const gradientPreference=mixedPhoto?mixedPreference:'';
        const autoGradient=Boolean(mixedPhoto&&isAuto(mixedPhoto)&&photoAspect(mixedPhoto)>=1.08&&!autoPanoramaCandidate(mixedPhoto)&&wordsLeft>=pageWords(meta,'overlayText')&&contentSpreadCount%6===4&&!isHeavySpread(previousMaster));
        const autoDarkGradient=Boolean(mixedPhoto&&isAuto(mixedPhoto)&&photoAspect(mixedPhoto)>=1.08&&!autoPanoramaCandidate(mixedPhoto)&&wordsLeft>=pageWords(meta,'overlayText')&&contentSpreadCount%8===6&&!isDarkPauseBlocked(previousMaster));
        const plannedDarkGradient=Boolean(mixedPhoto?._directorPreference==='dark-gradient-photo'&&!isDarkPauseBlocked(previousMaster));
        // A manual dark-gradient selection must win even if the director had
        // already annotated this photo with an automatic preference during an
        // earlier build.
        const explicitDarkGradient=Boolean(gradientPreference==='dark-gradient-photo');
        // A planned dark/photo spread must have a quiet reading spread before
        // it when the preceding composition is heavy. This preserves the
        // requested rhythm while keeping dark spreads from touching one
        // another or appearing as an unexplained run of black pages.
        if (mixedPhoto?._directorPreference==='dark-gradient-photo' && isDarkPauseBlocked(previousMaster) && wordsLeft) {
          const pauseChunks=consumeEditorialPair(chapter,pageWords(meta,'text'),pageWords(meta,'text'),0,'text','text');
          const pauseLeft=textPage(chapter,pauseChunks[0],{allowQuote:false});
          const pauseRight=pauseChunks[1].text?textPage(chapter,pauseChunks[1],{allowQuote:false}):null;
          spreads.push({master:'D01-SPREAD-TEXT',sectionId:chapter.sectionId,left:pauseLeft,right:pauseRight});
          previousMaster='D01-SPREAD-TEXT';contentSpreadCount++;
          continue;
        }
        if(mixedPhoto&&(wordsLeft||explicitDarkGradient||plannedDarkGradient)&&(explicitDarkGradient||plannedDarkGradient||autoDarkGradient)){
          const chunk=wordsLeft
            ? consumeEditorialChunk(chapter,pageWords(meta,'overlayText'),pageWords(meta,'overlayText'),Math.max(48,Math.floor(pageWords(meta,'overlayText')*.18)),'darkGradientPhoto')
            : {text:'',segment:null};
          const index=photoCursor++;
          const composite=P('dark-gradient-photo',{layout:'dark-gradient-photo',master:'D01-DARK-GRADIENT-PHOTO',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode});
          const companionChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=darkTextPage(chapter,companionChunk);
          const onLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-DARK-GRADIENT-PHOTO',sectionId:chapter.sectionId,left:onLeft?composite:companion,right:onLeft?companion:composite});
          globalPhotoSide=onLeft?'right':'left';previousMaster='D01-SPREAD-DARK-GRADIENT-PHOTO';contentSpreadCount++;
          continue;
        }
        if(mixedPhoto&&(wordsLeft||gradientPreference==='photo-gradient-text')&&(gradientPreference==='photo-gradient-text'||autoGradient)){
          const chunk=wordsLeft
            ? consumeEditorialChunk(chapter,pageWords(meta,'overlayText'),pageWords(meta,'overlayText'),Math.max(48,Math.floor(pageWords(meta,'overlayText')*.18)),'photoGradientText')
            : {text:'',segment:null};
          const index=photoCursor++;
          const composite=P('photo-gradient-text',{layout:'photo-gradient-text',master:'D01-PHOTO-GRADIENT-TEXT',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode});
          const companionChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=companionChunk.text?textPage(chapter,companionChunk,{allowQuote:false}):quietCompanion(chapter);
          const onLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-PHOTO-GRADIENT-TEXT',sectionId:chapter.sectionId,left:onLeft?composite:companion,right:onLeft?companion:composite});
          globalPhotoSide=onLeft?'right':'left';previousMaster='D01-SPREAD-PHOTO-GRADIENT-TEXT';contentSpreadCount++;
          continue;
        }
        const autoOverlay=mixedPhoto&&isAuto(mixedPhoto)&&photoAspect(mixedPhoto)>=1.08&&!autoPanoramaCandidate(mixedPhoto)&&wordsLeft>=pageWords(meta,'overlayText')&&(contentSpreadCount%4===2||contentSpreadCount%4===3)&&!isHeavySpread(previousMaster);
        if(mixedPhoto&&wordsLeft&&(mixedPreference==='photo-overlay-text'||autoOverlay)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'overlayText'),pageWords(meta,'overlayText'),Math.max(48,Math.floor(pageWords(meta,'overlayText')*.18)),'overlayText');
          const index=photoCursor++;
          const composite=P('photo-overlay-text',{layout:'photo-overlay-text',master:'D01-PHOTO-OVERLAY-TEXT',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode});
          const companionChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=companionChunk.text?textPage(chapter,companionChunk,{allowQuote:false}):quietCompanion(chapter);
          const onLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-PHOTO-OVERLAY-TEXT',sectionId:chapter.sectionId,left:onLeft?composite:companion,right:onLeft?companion:composite});
          globalPhotoSide=onLeft?'right':'left';previousMaster='D01-SPREAD-PHOTO-OVERLAY-TEXT';contentSpreadCount++;
          continue;
        }
        const autoTextOverPhoto=mixedPhoto&&isAuto(mixedPhoto)&&photoAspect(mixedPhoto)>=1.08&&!autoPanoramaCandidate(mixedPhoto)&&wordsLeft>=pageWords(meta,'textOverPhoto')&&contentSpreadCount<=1&&!isHeavySpread(previousMaster);
        if(mixedPhoto&&wordsLeft&&(mixedPreference==='text-top-photo'||autoTextOverPhoto)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'textOverPhoto'),pageWords(meta,'textOverPhoto'),Math.max(48,Math.floor(pageWords(meta,'textOverPhoto')*.18)),'textOverPhoto');
          const index=photoCursor++;
          const composite=P('text-over-photo',{layout:'text-over-photo',master:'D01-TEXT-OVER-PHOTO',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode,episodeNo:chunk.segment?.episodeNo||1});
          const companionChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=companionChunk.text?textPage(chapter,companionChunk,{allowQuote:false}):quietCompanion(chapter);
          const onLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-TEXT-OVER-PHOTO',sectionId:chapter.sectionId,left:onLeft?composite:companion,right:onLeft?companion:composite});
          globalPhotoSide=onLeft?'right':'left';previousMaster='D01-SPREAD-TEXT-OVER-PHOTO';contentSpreadCount++;
          continue;
        }

        // One-sheet editorial split: portrait/square photo on the left,
        // readable prose on the right. The Director uses it between heavier
        // photographic compositions; the author can always force or forbid it.
        const sidePhoto=chapter.photos[photoCursor];
        const forceSide=sidePhoto && preference(sidePhoto)==='photo-side-text';
        const autoSide=sidePhoto && isAuto(sidePhoto) && photoAspect(sidePhoto)<=1.08 && wordsLeft>=150 &&
          contentSpreadCount%3===1 && !isHeavySpread(previousMaster);
        if(sidePhoto && wordsLeft && (forceSide||autoSide)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'photoSideText'),pageWords(meta,'photoSideText'),Math.max(48,Math.floor(pageWords(meta,'photoSideText')*.18)),'photoSideText');
          const index=photoCursor++;
          const composite=P('photo-side-text',{layout:'photo-side-text',master:'D01-PHOTO-SIDE-TEXT',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode,episodeNo:chunk.segment?.episodeNo||1,dropCap:Boolean(chunk.sectionTitle)});
          const nextChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=nextChunk.text?textPage(chapter,nextChunk,{allowQuote:false}):quietCompanion(chapter);
          const compositeOnLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-PHOTO-SIDE-TEXT',sectionId:chapter.sectionId,left:compositeOnLeft?composite:companion,right:compositeOnLeft?companion:composite});
          globalPhotoSide=compositeOnLeft?'right':'left';previousMaster='D01-SPREAD-PHOTO-SIDE-TEXT';contentSpreadCount++;
          continue;
        }

        // Photo above, text below on a single page. Landscape images with
        // enough associated prose are preferred automatically; the author
        // can force the same result from the photo card.
        const topPhoto=chapter.photos[photoCursor];
        const forceTop=topPhoto && preference(topPhoto)==='photo-top-text';
        const autoTop=topPhoto && isAuto(topPhoto) && photoAspect(topPhoto)>=1.18 && wordsLeft>=120 &&
          previousMaster!=='D01-SPREAD-PHOTO-OVER-TEXT' && !isHeavySpread(previousMaster);
        if(topPhoto && wordsLeft && (forceTop||autoTop)){
          const chunk=consumeEditorialChunk(chapter,pageWords(meta,'photoOverText'),pageWords(meta,'photoOverText'),Math.max(48,Math.floor(pageWords(meta,'photoOverText')*.18)),'photoOverText');
          const index=photoCursor++;
          const composite=P('photo-over-text',{layout:'photo-over-text',master:'D01-PHOTO-OVER-TEXT',sectionId:chapter.sectionId,sourcePageUid:chunk.segment?.sourcePageUid,source:chapter,photoIndex:index,text:chunk.text,title:chunk.sectionTitle||chapter.title,sectionTitle:chunk.sectionTitle,episode:chunk.segment?.episode||chapter.episode,episodeNo:chunk.segment?.episodeNo||1,dropCap:Boolean(chunk.sectionTitle)});
          const nextChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'),'text'):{text:'',segment:null};
          const companion=nextChunk.text?textPage(chapter,nextChunk,{allowQuote:false}):quietCompanion(chapter);
          const photoOnLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-PHOTO-OVER-TEXT',sectionId:chapter.sectionId,left:photoOnLeft?composite:companion,right:photoOnLeft?companion:composite});
          globalPhotoSide=photoOnLeft?'right':'left'; previousMaster='D01-SPREAD-PHOTO-OVER-TEXT'; contentSpreadCount++;
          continue;
        }

        if (!textOnlyBook && previousMaster === 'D01-SPREAD-PHOTO-TEXT' && wordsLeft && !next?.autoQuote && !next?.quoteRendered && contentSpreadCount%4===0) {
          const quote = next?.quote || sentenceQuote(next?.remaining || chapter.text, usedQuotes);
          if (quote) {
            next.quoteRendered=true;
            const chunk = consumeEditorialPage(chapter, pageWords(meta,'quoteCompanion'), 'quoteCompanion');
            chunk.text = stripQuote(chunk.text, quote);
            const quotePage = P('quote', { layout: 'quote', master: 'D01-QUOTE', sectionId: chapter.sectionId, source: chapter, quote, quoteTone: quoteTone(), episode: chapter.episode });
            const copy = textPage(chapter, Object.assign({}, chunk, { sectionTitle: '', quote: '' }), { allowQuote: false });
            const quoteOnLeft = chapterIndex % 2 === 0;
            spreads.push({ master: 'D01-SPREAD-QUOTE', sectionId: chapter.sectionId, left: quoteOnLeft ? quotePage : copy, right: quoteOnLeft ? copy : quotePage });
            previousMaster = 'D01-SPREAD-QUOTE';
            contentSpreadCount++;
            continue;
          }
        }

        if (photosLeft > 0 && wordsLeft && previousMaster !== 'D01-SPREAD-PHOTO-TEXT' && preference(chapter.photos[photoCursor])!=='large-photo') {
          const sectionStartsHere = Boolean(next && !next.started && next.sectionTitle);
          const photoTextCapacity=pageWords(meta,'photoText');
          const photoTextFitKey=sectionStartsHere?'photoTextHeading':'photoText';
          const chunk = consumeEditorialChunk(chapter, photoTextCapacity, sectionStartsHere ? pageWords(meta,'photoTextHeading') : photoTextCapacity, Math.max(48,Math.floor(photoTextCapacity*.18)), photoTextFitKey);
          const currentPhotoIndex = photoCursor++;
          const photo = P('photo', { layout: 'photo-left-page', master: 'D01-PHOTO', sectionId: chapter.sectionId, source: chapter, photoIndex: currentPhotoIndex, episode: chapter.episode });
          const sectionTitle = chunk.sectionTitle;
          const copy = P('text', { layout: 'editorial-prose', master: 'D01-PHOTO-TEXT', sectionId: chapter.sectionId, sourcePageUid: chunk.segment?.sourcePageUid, source: chapter, text: chunk.text, title: sectionTitle || chapter.title, sectionTitle, episode: chunk.segment?.episode || chapter.episode, episodeNo: chunk.segment?.episodeNo || 1, dropCap: Boolean(sectionTitle) });
          const photoOnLeft = globalPhotoSide === 'left';
          spreads.push({ master: 'D01-SPREAD-PHOTO-TEXT', sectionId: chapter.sectionId, left: photoOnLeft ? photo : copy, right: photoOnLeft ? copy : photo });
          globalPhotoSide = photoOnLeft ? 'right' : 'left';
          previousMaster = 'D01-SPREAD-PHOTO-TEXT';
          contentSpreadCount++;
          continue;
        }

        if (!textOnlyBook && wordsLeft && previousMaster === 'D01-SPREAD-TEXT' && !next?.autoQuote && !next?.quoteRendered && contentSpreadCount%4===0) {
          const quote = next?.quote || sentenceQuote(next?.remaining || '', usedQuotes);
          if (quote) {
            next.quoteRendered=true;
            const chunk = consumeEditorialPage(chapter, pageWords(meta,'quoteCompanion'), 'quoteCompanion');
            chunk.text = stripQuote(chunk.text, quote);
            const quotePage = P('quote', { layout: 'quote', master: 'D01-QUOTE', sectionId: chapter.sectionId, source: chapter, quote, quoteTone: quoteTone(), episode: chapter.episode });
            const copy = textPage(chapter, Object.assign({}, chunk, { sectionTitle: '', quote: '' }), { allowQuote: false });
            spreads.push({ master: 'D01-SPREAD-QUOTE', sectionId: chapter.sectionId, left: quotePage, right: copy });
            previousMaster = 'D01-SPREAD-QUOTE';
            contentSpreadCount++;
            continue;
          }
        }

        if(automaticDarkTextEnabled&&!textOnlyBook&&wordCount(currentSegment(chapter)?.remaining)>=pageWords(meta,'darkText')*2&&!darkTextUsed&&!darkTextBookUsed&&contentSpreadCount>=1&&previousMaster!=='D01-SPREAD-DARK-TEXT'&&!isDarkPauseBlocked(previousMaster)){
          const automaticDarkPair=Boolean(!photosLeft&&contentSpreadCount>=1);
          if(automaticDarkPair){
            const firstChunk=consumeEditorialPage(chapter,pageWords(meta,'darkText'), 'darkText');
            const secondChunk=remainingWords(chapter)
              ? consumeEditorialPage(chapter,pageWords(meta,'darkText'), 'darkText')
              : {text:'',segment:null};
            const first=P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:firstChunk.segment?.sourcePageUid,source:chapter,text:firstChunk.text,title:firstChunk.sectionTitle||chapter.title,sectionTitle:firstChunk.sectionTitle,episode:firstChunk.segment?.episode||chapter.episode});
            const second=secondChunk.text?P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:secondChunk.segment?.sourcePageUid,source:chapter,text:secondChunk.text,title:secondChunk.sectionTitle||chapter.title,sectionTitle:secondChunk.sectionTitle,episode:secondChunk.segment?.episode||chapter.episode}):quietCompanion(chapter);
            const darkOnLeft=chapterIndex%2===0;
            spreads.push({master:'D01-SPREAD-DARK-TEXT-PAIR',sectionId:chapter.sectionId,left:darkOnLeft?first:second,right:darkOnLeft?second:first});
            previousMaster='D01-SPREAD-DARK-TEXT-PAIR';contentSpreadCount++;darkTextUsed=true;darkTextBookUsed=true;
            continue;
          }
          const darkChunk=consumeEditorialPage(chapter,pageWords(meta,'darkText'), 'darkText');
          const dark=P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:darkChunk.segment?.sourcePageUid,source:chapter,text:darkChunk.text,title:darkChunk.sectionTitle||chapter.title,sectionTitle:darkChunk.sectionTitle,episode:darkChunk.segment?.episode||chapter.episode,pullQuote:darkChunk.quote||sentenceQuote(darkChunk.text,usedQuotes)});
          const lightChunk=remainingWords(chapter)?consumeEditorialPage(chapter,pageWords(meta,'text'), 'text'):{text:'',segment:null};
          const light=lightChunk.text?textPage(chapter,lightChunk,{allowQuote:false}):quietCompanion(chapter);
          const darkOnLeft=chapterIndex%2===0;
          spreads.push({master:'D01-SPREAD-DARK-TEXT',sectionId:chapter.sectionId,left:darkOnLeft?dark:light,right:darkOnLeft?light:dark});
          previousMaster='D01-SPREAD-DARK-TEXT';contentSpreadCount++;darkTextUsed=true;darkTextBookUsed=true;
          continue;
        }

        if (wordsLeft) {
          // Ordinary text pages use the measured capacity of the actual
          // renderer.  A heading or pull quote consumes part of that box, so
          // reserve the corresponding capacity before taking sentences;
          // otherwise the renderer receives a full prose chunk plus the
          // editorial element and the tail is clipped at the page boundary.
          const firstSegment=currentSegment(chapter);
          const firstHasHeading=!firstSegment?.started&&Boolean(firstSegment?.sectionTitle);
          const firstHasQuote=!firstSegment?.started&&Boolean(firstSegment?.quote);
          // Keep a restrained quote cadence in a fixed row above the columns;
          // the quote is selected from the current text but rendered outside
          // the flow, so pagination remains a single uninterrupted stream.
          const inlineQuoteCandidate=(!firstHasHeading&&!firstHasQuote&&contentSpreadCount>0&&contentSpreadCount%3===2)
            ? quoteCandidate(takeWords(firstSegment?.remaining||'',Math.max(80,Math.floor(pageWords(meta,'text')*.82))).head,usedQuotes,contentSpreadCount) : '';
          const firstNeedsInlineQuote=Boolean(inlineQuoteCandidate);
          const firstCapacity=firstNeedsInlineQuote?pageWords(meta,'textInlineQuote'):firstHasQuote?pageWords(meta,'textQuote'):firstHasHeading?pageWords(meta,'textHeading'):pageWords(meta,'text');
          if(firstNeedsInlineQuote&&firstSegment) firstSegment.pendingInlineQuote=inlineQuoteCandidate;
          const firstFitKey=firstNeedsInlineQuote?'textInlineQuote':firstHasQuote?'textQuote':firstHasHeading?'textHeading':'text';
          const [firstChunk,secondChunk] = consumeEditorialPair(chapter,pageWords(meta,'text'),firstCapacity,firstNeedsInlineQuote?90:0,firstFitKey,'text');
          if(firstSegment) delete firstSegment.pendingInlineQuote;
          if(firstNeedsInlineQuote&&firstChunk.text&&!firstChunk.sectionTitle&&!firstChunk.quote&&firstChunk.text.includes(inlineQuoteCandidate)){
            usedQuotes.add(norm(inlineQuoteCandidate));
            firstChunk.text=stripQuote(firstChunk.text,inlineQuoteCandidate);
            firstChunk.internalQuote=inlineQuoteCandidate;
          }
          const first = textPage(chapter, firstChunk);
          const useDarkCompanion=false;
          let second;
          if(useDarkCompanion){
            const darkPull=sentenceQuote(secondChunk.text,usedQuotes);
            second=P('dark-text',{layout:'dark-text',master:'D01-DARK-TEXT',sectionId:chapter.sectionId,sourcePageUid:secondChunk.segment?.sourcePageUid,source:chapter,text:stripQuote(secondChunk.text,darkPull),title:secondChunk.sectionTitle||chapter.title,sectionTitle:secondChunk.sectionTitle,episode:secondChunk.segment?.episode||chapter.episode,pullQuote:darkPull});
            darkTextUsed=true;darkTextBookUsed=true;
          }else second=secondChunk.text?textPage(chapter,secondChunk,{allowQuote:false}):null;
          const textSpreadMaster=useDarkCompanion?'D01-SPREAD-DARK-TEXT':first.pullQuote?'D01-SPREAD-TEXT-QUOTE':'D01-SPREAD-TEXT';
          spreads.push({ master:textSpreadMaster, sectionId: chapter.sectionId, left: first, right: second });
          previousMaster=textSpreadMaster;
          contentSpreadCount++;
          continue;
        }

        const fallbackPair=chapter.photos.slice(photoCursor,photoCursor+2);
        const secondNeedsOwnMaster=fallbackPair.length===2 && ['spread','bleed-text','spread-pair','triptych','duo','stacked-text','mosaic','quote-band-pair','photo-top-text','text-top-photo','photo-side-text','dark-split','photo-overlay-text','text-quote'].includes(preference(fallbackPair[1]));
        if(photosLeft>=2 && secondNeedsOwnMaster){
          const photo=P('photo',{layout:'photo-fullspread',master:'D01-LARGE-PHOTO',sectionId:chapter.sectionId,source:chapter,photoIndex:photoCursor++,episode:chapter.episode});
          const blank=quietCompanion(chapter);
          const photoOnLeft=globalPhotoSide==='left';
          spreads.push({master:'D01-SPREAD-LARGE-PHOTO',sectionId:chapter.sectionId,left:photoOnLeft?photo:blank,right:photoOnLeft?blank:photo});
          globalPhotoSide=photoOnLeft?'right':'left';previousMaster='D01-SPREAD-LARGE-PHOTO';contentSpreadCount++;
          continue;
        }

        if (photosLeft >= 2) {
          const first = P('photo', { layout: 'photo-fullspread', master: 'D01-LARGE-PHOTO', sectionId: chapter.sectionId, source: chapter, photoIndex: photoCursor++, episode: chapter.episode });
          const second = P('photo', { layout: 'photo-fullspread', master: 'D01-LARGE-PHOTO', sectionId: chapter.sectionId, source: chapter, photoIndex: photoCursor++, episode: chapter.episode });
          spreads.push({ master: 'D01-SPREAD-LARGE-PHOTO', sectionId: chapter.sectionId, left: first, right: second });
          previousMaster = 'D01-SPREAD-LARGE-PHOTO';
          contentSpreadCount++;
          continue;
        }

        if (photosLeft === 1) {
          const photo = P('photo', { layout: 'photo-fullspread', master: 'D01-LARGE-PHOTO', sectionId: chapter.sectionId, source: chapter, photoIndex: photoCursor++, episode: chapter.episode });
          const blank = quietCompanion(chapter);
          const photoOnLeft = globalPhotoSide === 'left';
          spreads.push({ master: 'D01-SPREAD-LARGE-PHOTO', sectionId: chapter.sectionId, left: photoOnLeft ? photo : blank, right: photoOnLeft ? blank : photo });
          globalPhotoSide = photoOnLeft ? 'right' : 'left';
          previousMaster = 'D01-SPREAD-LARGE-PHOTO';
          contentSpreadCount++;
        }

      }
    });

    const timelineItems = chapters.map(chapter => {
      const year = [chapter.title, chapter.text].join(' ').match(/\b(1[5-9]\d{2}|20\d{2})\b/)?.[1];
      return year ? { year, text: chapter.title } : null;
    }).filter(Boolean);
    const timeline = P('timeline', { title: timelineItems.length ? `${timelineItems[0].year}—${timelineItems.at(-1).year}` : 'Хронология', items: timelineItems, meta: bookMeta });
    const finalMatter = sectionPage(byId('final'), 'Финальная страница');
    const final = P('final', { title: bookMeta.title, text: finalMatter.text, meta: bookMeta });
    if(byId('timeline')||byId('final')) spreads.push({ master: 'D01-SPREAD-TIMELINE-FINAL', left: byId('timeline')?timeline:P('blank',{meta:bookMeta}), right: byId('final')?final:P('blank',{meta:bookMeta}) });

    const afterwordMatter = sectionPage(byId('afterword'), 'Послесловие');
    const thanksMatter = sectionPage(byId('thanks'), 'Благодарности');
    const sourcesMatter = sectionPage(byId('sources'), 'Источники');
    const afterword = afterwordMatter.source || {};
    const colophonFields = fieldValues(byId('colophon'), 4);
    const [backCoverText,backCoverMark]=fieldValues(byId('back-cover'),2);
    const epilogue = P('epilogue', { master: 'D01-FINAL', title: afterwordMatter.title || 'Послесловие', text: afterwordMatter.text, meta: bookMeta });
    const thanks = P('thanks', { master: 'D01-THANKS', title: thanksMatter.title || 'Благодарности', text: thanksMatter.text, meta: bookMeta });
    const sources = P('sources', { master: 'D01-SOURCES', title: sourcesMatter.title || 'Источники', text: sourcesMatter.text, meta: bookMeta });
    const colophon = P('colophon', { meta: bookMeta, rows: [
      { label: 'Составитель', value: colophonFields[0] || bookMeta.author },
      { label: 'Дизайн и вёрстка', value: colophonFields[1] || '' },
      { label: 'Год издания', value: colophonFields[2] || bookMeta.year },
      { label: 'Место издания', value: colophonFields[3] || '' }
    ] });
    // v305: the thanks stand at the front now (after the contents); the afterword keeps its place at the end
    void thanks; if(byId('afterword')) spreads.push({ master: 'D01-SPREAD-AFTERWORD-THANKS', left: epilogue, right: P('blank',{meta:bookMeta}) });
    if(byId('sources')||byId('colophon')) spreads.push({ master: 'D01-SPREAD-SOURCES-COLOPHON', left: byId('sources')?sources:P('blank',{meta:bookMeta}), right: byId('colophon')?colophon:P('blank',{meta:bookMeta}) });
    {const inner=spreads.flatMap(spread=>[spread.left,spread.right]).filter(page=>page&&!['cover','back-cover','paste'].includes(page.kind)).length;
      if((inner+1)%4!==0)spreads.push({master:'D01-SPREAD-CONTINUATION',left:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta}),right:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta})});
      spreads.push({master:'D01-SPREAD-LAST-PAGE',left:P('notes-page',{layout:'notes-page',master:'D01-NOTES',meta:bookMeta}),right:P('paste',{layout:'paste',meta:bookMeta,pasteBack:true})});}
    if(byId('back-cover')) spreads.push({ master: 'D01-SPREAD-BACK-COVER', left: P('back-cover', { layout: 'back-cover', meta:Object.assign({},bookMeta,{backCoverText,backCoverMark,frontCover:byId('cover')?.pages?.[0]||null}), source: backCoverSource, photoIndex: 0 }), right: null, single: 'left' });

    const pages = spreads.flatMap(spread => [spread.left, spread.right].filter(Boolean));
    // Preserve the episode's explicit/automatic quote even when the page was
    // reached through a photo-to-text transition. The semantic source page is
    // authoritative for a new episode and must produce D01-TEXT-QUOTE.
    pages.forEach(page => {
      if (page.rhythm || !page.sectionTitle || page.pullQuote || page.showHeading !== true) return;
      const chapter = chapters.find(item => item.sectionId === page.sectionId);
      const segment = chapter?.segments.find(item => item.sourcePageUid === page.sourcePageUid);
      if (segment?.quote) {
        page.master = 'D01-TEXT-QUOTE';
        page.pullQuote = segment.quote;
        page.text = stripQuote(page.text, segment.quote);
      }
    });
    { let n = 0; pages.forEach(page => { page.pageNo = ['cover','back-cover','paste'].includes(page.kind) ? 0 : ++n; }); } // v284: from the half-title
    chapters.forEach(chapter => {
      const opening = pages.find(page => page.sectionId === chapter.sectionId && page.layout === 'chapter-intro');
      chapterFirstPages.set(chapter.sectionId, opening?.pageNo || '');
    });
    (contentsPage.allItems||contentsPage.items).forEach(item => { item.page = chapterFirstPages.get(item.sectionId) || ''; });
    return {
      ready: true,
      designPack: 'design-01-editorial',
      spreads,
      pages,
      meta: bookMeta,
      expectedManuscripts,
      directorPlan: chapters.map(chapter => ({
        sectionId: chapter.sectionId,
        rhythm: chapter.compositionPlan.map(entry => ({
          slot: entry.slot,
          preference: entry.preference,
          reason: entry.reason,
          photoIndex: entry.photoIndex
        }))
      }))
    };
  }

  function audit(result) {
    if (result?.pagination === 'dom-exact-v2') return auditExactText(result);
    const violations = [];
    const spreads = result?.spreads || [];
    const seenPhotos = new Set();
    spreads.forEach((spread, index) => {
      // A long manuscript legitimately needs consecutive ordinary reading
      // spreads. Repetition is a rhythm violation only for decorative/photo
      // masters; treating two text spreads as an error made the QA reject the
      // very low-photo/high-text fallback the director is designed to support.
      const repeatedText = ['D01-SPREAD-TEXT','D01-SPREAD-TEXT-QUOTE','D01-SPREAD-TEXT-RHYTHM'].includes(spread.master);
      if (index && spread.master === spreads[index - 1].master && !repeatedText && spread.master !== 'D01-SPREAD-ENDPAPER' && spread.master !== 'D01-SPREAD-WHO' && spread.master !== 'D01-SPREAD-VOICES' && spread.master !== 'D01-SPREAD-RECIPE' && spread.master !== 'D01-SPREAD-THEN-NOW' && spread.master !== 'D01-SPREAD-INTERVIEW' && spread.master !== 'D01-SPREAD-PHOTO-CLOSING' && !String(spread.master).startsWith('D01-SPREAD-DOCUMENT')) violations.push({ rule: 'spread-repeat', spread: index + 1, master: spread.master });
      if (index && spread.master === 'D01-SPREAD-PHOTO-TEXT' && spreads[index - 1].master === 'D01-SPREAD-PHOTO-TEXT') violations.push({ rule: 'photo-text-rhythm', spread: index + 1 });
      if(index&&isHeavySpread(spread.master)&&isHeavySpread(spreads[index-1].master))violations.push({rule:'heavy-spread-rhythm',spread:index+1,master:spread.master});
      [spread.left, spread.right].filter(Boolean).forEach(page => {
        const indexes = Array.isArray(page.photoIndices) ? page.photoIndices : Number.isInteger(page.photoIndex) ? [page.photoIndex] : [];
        indexes.forEach(photoIndex => {
          const key = imageSource(page.source?.photos?.[photoIndex]);
          if (!key) return;
          const intentionalContinuousImage = (spread.panorama === true && page.panorama === true) || spread.continuousImage === true;
          if (seenPhotos.has(key) && !intentionalContinuousImage) violations.push({ rule: 'photo-repeat', page: page.pageNo });
          seenPhotos.add(key);
        });
      });
    });
    const pages = result?.pages || [];
    const normalized = value => String(value || '').replace(/\s+/gu, ' ').trim();
    for (const source of result?.expectedManuscripts || []) {
      const actual = pages.filter(page => page.sectionId === source.sectionId && (page.layout === 'chapter-intro' || page.measuredFlow)).map(page => page.text).join(' ');
      if (normalized(source.text) !== normalized(actual)) violations.push({ rule: 'chapter-source-mismatch', sectionId: source.sectionId });
    }
    let folioN = 0;
    pages.forEach((page, index) => {
      const folioWant = ['cover','back-cover','paste'].includes(page.kind) ? 0 : ++folioN;
      if (page.measuredFlow && (page.measuredFlow.sourceText !== page.text || page.sourceText !== page.text))
        violations.push({ rule: 'manuscript-loss-or-duplicate', page: page.pageNo });
      if (page.measuredFlow && ['important','important-margin'].includes(page.rhythm) && !page.importantLine)
        violations.push({ rule: 'important-line-missing', page: page.pageNo });
      if (page.pageNo !== folioWant) violations.push({ rule: 'folio', page: index + 1 });
      // Editorial prose intentionally follows word-level pagination. A page
      // may therefore end in the middle of a sentence, just as in Word; the
      // next page must continue with the next word. Keep sentence-boundary
      // validation for non-editorial text such as document transcriptions.
      const wordFlow = ['chapter-intro','prose-dense','editorial-prose','photo-over-text','photo-side-text','photo-rail-text','stacked-text','bleed-text','dark-split','photo-overlay-text','photo-gradient-text','dark-gradient-photo','text-over-photo','dark-text','date-era'].includes(page.layout);
      if (page.text && !wordFlow && !/[.!?…»”"]$/.test(String(page.text).trim())) violations.push({ rule: 'sentence-cut', page: page.pageNo });
    });
    return { status: violations.length ? 'fail' : 'pass', spreads: spreads.length, pages: pages.length, violations };
  }

  global.OcherkiBookEngine = Object.freeze({ assemble, audit });
})(window);
