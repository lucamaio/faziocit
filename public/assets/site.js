import { subscribePublished } from './live-updates.js';
import { normalizeSearch, proposalUrl } from './proposal.js';
import { authorKey, authorOptions } from './authors.js';
import { chronological, availableYears, yearHref } from './archive-order.js';
import { wordAtlas, yearMetrics } from './editorial-data.js';
import { createGalleryViewer, imageSource } from './gallery-viewer.js?v=2';
import { applyImageChanges } from './image-changes.js';
import { createImageEditor } from './image-editor.js';
import { applyChanges } from './quote-changes.js';
import { createQuoteEditor } from './quote-editor.js';
import { installSpelling } from './spelling.js';
import { photoVote, quoteVote, voteCountsUrl, voteUrl } from './vote.js?v=2';

const get = (id) => document.getElementById(id);
const months = Array.from({ length: 12 }, (_, index) => {
  const name = new Intl.DateTimeFormat('it-IT', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, index, 1)));
  return name.charAt(0).toUpperCase() + name.slice(1);
});
const fullDate = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'UTC' });
const featureOrder = ['home-03', 'home-01', 'home-02', 'home-04', 'home-05', 'home-06', 'home-07', 'home-08'];
// Selezione editoriale: le immagini più rappresentative restano visibili anche prima dei primi voti.
const iconicGalleryIds = ['gallery-20', 'gallery-12', 'gallery-04', 'gallery-09', 'home-03', 'gallery-16', 'home-04', 'gallery-02'];
const galleryPageSize = 12;
const search = get('quote-search');
const yearFilter = get('year-filter');
const monthFilter = get('month-filter');
const authorFilter = get('author-filter');
const archiveStatus = get('archive-status');
const archiveResults = get('archive-results');
const gallerySearch = get('gallery-search');
const clear = get('clear-filters');
const pageYear = document.body.dataset.pageYear;
const collections = get('collections');
const searchPage = document.body.hasAttribute('data-search-page');
let records = [];
let archiveInitialized = false;
let savedOnly=false;
const savedKey='faziocit-notebook-v1';
let savedIds=new Set();
try{const stored=JSON.parse(localStorage.getItem(savedKey)||'[]');if(Array.isArray(stored))savedIds=new Set(stored.filter(x=>typeof x==='string'));}catch{}
let galleryKind='all';
const requestedGalleryPage = Number(new URLSearchParams(location.search).get('pagina'));
let galleryPage = Number.isSafeInteger(requestedGalleryPage) && requestedGalleryPage > 0 ? requestedGalleryPage : 1;
const quoteEditor = search ? createQuoteEditor() : null;
let gallery = [];
let visibleGallery = [];
const imageEditor = gallerySearch ? createImageEditor() : null;
const galleryViewer = gallerySearch ? createGalleryViewer(get('image-dialog'),(record,operation,trigger)=>imageEditor.open(record,operation,trigger)) : null;
let voteCounts = {};
let voteControlSequence = 0;
let votesAvailable = false;
let ranked = false;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function monthName(period) {
  return months[Number(period.slice(5)) - 1];
}

function labelDate(record) {
  if (record.date) return fullDate.format(new Date(`${record.date}T00:00:00Z`));
  return record.period ? `${monthName(record.period)} ${record.period.slice(0, 4)}` : 'Data non indicata';
}

function countQuotes(count) {
  return `${count} ${count === 1 ? 'citazione' : 'citazioni'}`;
}

function wordMatch(query, index) {
  return !query || query.split(' ').every((word) => index.includes(word));
}

function voteCount(target) {
  const count = voteCounts[target];
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

function voteLabel(target) {
  const count = voteCount(target);
  return votesAvailable ? `${count} ${count === 1 ? 'voto' : 'voti'}` : '';
}

function voteControl(target, name) {
  const link = element('a', 'vote-control');
  link.href = voteUrl(target);
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-label', `Vota su GitHub: ${name}`);
  link.dataset.voteTarget = target;
  const heart = element('span', 'vote-heart', '♡');
  heart.setAttribute('aria-hidden', 'true');
  const count = element('span', 'vote-count', voteLabel(target));
  count.id = `conteggio-${encodeURIComponent(target)}-${++voteControlSequence}`;
  link.setAttribute('aria-describedby', count.id);
  link.append(heart, element('span', '', 'Vota'), count);
  return link;
}

function quoteCard(record) {
  const card = element('article', 'quote-card');
  card.id = record.id;
  card.append(element('blockquote', '', record.text));
  if (record.note) card.append(element('p', 'quote-note', record.note));
  const meta = element('div', 'quote-meta');
  if (record.credit) meta.append(element('span', '', record.credit));
  const date = element(record.date ? 'time' : 'span', '', labelDate(record));
  if (record.date) date.dateTime = record.date;
  meta.append(date);
  if (record.sourcePeriod && record.sourcePeriod !== record.period) {
    const original = `${monthName(record.sourcePeriod)} ${record.sourcePeriod.slice(0, 4)}`;
    meta.append(element('span', 'quote-note', `Sezione originale: ${original}`));
  }
  if (record.issue) {
    const proposal = element('a', '', 'Proposta');
    proposal.href = record.source;
    proposal.setAttribute('aria-label', `Proposta GitHub ${record.issue}`);
    meta.append(proposal);
  }
  const actions=element('div','quote-actions');
  actions.append(voteControl(quoteVote(record), record.text));
  const save=element('button','quote-manage notebook-button');save.type='button';
  function syncSave(){const active=savedIds.has(record.id);save.setAttribute('aria-pressed',String(active));save.textContent=active?'★ Salvata':'☆ Salva';}
  syncSave();save.addEventListener('click',()=>{if(savedIds.has(record.id))savedIds.delete(record.id);else savedIds.add(record.id);try{localStorage.setItem(savedKey,JSON.stringify([...savedIds]));}catch{save.title='Salvataggio disponibile solo per questa sessione';}syncSave();syncNotebook();if(savedOnly)renderArchive();});actions.append(save);
  for(const [operation,label] of [['edit','Modifica'],['delete','Elimina']]){
    const button=element('button','quote-manage'+(operation==='delete'?' quote-remove':''),label);
    button.type='button';button.title='Richiede autorizzazione del proprietario su GitHub';
    button.addEventListener('click',()=>quoteEditor.open(record,operation,button));actions.append(button);
  }
  card.append(meta,actions);
  return card;
}

function renderArchive(preserveMonths = false) {
  const opened = preserveMonths === true ? new Map([...archiveResults.querySelectorAll('details[data-period]')].map(item => [item.dataset.period, item.open])) : new Map();
  const query = normalizeSearch(search.value);
  const year = yearFilter?.value ?? '';
  const month = monthFilter.value;
  const author = authorFilter?.value ?? '';
  const filtered = Boolean(query || year || month || author || savedOnly);
  const target = location.hash.slice(1);
  const linkedQuote = !pageYear && !filtered && records.some((record) => record.id === target);

  clear.hidden = !(search.value || year || month || author || savedOnly);
  if (collections) {
    collections.hidden = Boolean(filtered || linkedQuote || ranked);
    if (!collections.hidden) {
      archiveStatus.textContent = 'Scegli un anno, un autore o cerca in tutto l’archivio.';
      archiveResults.replaceChildren();
      return;
    }
  }

  const matches = records.filter((record) => {
    const [quoteYear, quoteMonth] = (record.period ?? 'undated').split('-');
    return (!savedOnly || savedIds.has(record.id)) && (!linkedQuote || record.id === target) && (!year || year === quoteYear) &&
      (!month || month === quoteMonth) && (!author || authorKey(record) === author) && wordMatch(query, record.searchIndex);
  });

  archiveStatus.textContent = filtered || linkedQuote ? `${countQuotes(matches.length)} ${matches.length === 1 ? 'trovata' : 'trovate'}` :
    ranked ? 'Citazioni ordinate per voti all’interno di ogni mese' : `${countQuotes(matches.length)} · ordine cronologico, da gennaio a dicembre`;
  if (!matches.length) {
    const selectedYear = pageYear || year;
    const emptyYear = selectedYear && !records.some(r => r.period?.slice(0,4) === selectedYear);
    archiveResults.replaceChildren(element('p', 'empty', emptyYear ? `Non ci sono ancora citazioni per il ${selectedYear}. Proponi la prima!` : 'Nessuna citazione corrisponde alla ricerca. Prova con un’altra parola o cambia i filtri.'));
    return;
  }

  const groups = new Map();
  for (const record of matches) {
    const yearKey = record.period?.slice(0, 4) ?? 'Senza data';
    const period = record.period ?? 'undated';
    if (!groups.has(yearKey)) groups.set(yearKey, new Map());
    const periods = groups.get(yearKey);
    if (!periods.has(period)) periods.set(period, []);
    periods.get(period).push(record);
  }

  let first = true;
  const fragment = document.createDocumentFragment();
  for (const [group, periods] of groups) {
    const section = element(pageYear ? 'div' : 'section', 'year-group');
    if (!pageYear) {
      const heading = element('h3', 'year-heading', group);
      heading.id = group === 'Senza data' ? 'senza-data' : `anno-${group}`;
      section.setAttribute('aria-labelledby', heading.id);
      section.append(heading);
    }
    for (const [period, entries] of periods) {
      if (ranked) entries.sort((a, b) => voteCount(quoteVote(b)) - voteCount(quoteVote(a)));
      const details = element('details', 'month');
      details.dataset.period = period;
      details.open = opened.get(period) ?? (first || filtered || entries.some((record) => record.id === target || (ranked && voteCount(quoteVote(record)) > 0)));
      first = false;
      const summary = element('summary');
      summary.append(element('span', 'month-title', period === 'undated' ? 'Citazioni senza data' : monthName(period)), element('span', 'month-count', countQuotes(entries.length)));
      const grid = element('div', 'quote-grid');
      grid.append(...entries.map(quoteCard));
      details.append(summary, grid);
      section.append(details);
    }
    fragment.append(section);
  }
  archiveResults.replaceChildren(fragment);
}

function refreshMonths() {
  const previous = monthFilter.value;
  const year = yearFilter?.value;
  const available = new Set(records.filter((row) => row.period && (!year || row.period.slice(0, 4) === year)).map((row) => row.period.slice(5)));
  if ((pageYear || year) === '2027') for (let i=1;i<=12;i++) available.add(String(i).padStart(2,'0'));
  monthFilter.replaceChildren(new Option('Tutti i mesi', ''));
  for (const value of [...available].sort()) {
    monthFilter.add(new Option(months[Number(value) - 1], value));
  }
  monthFilter.disabled = !available.size;
  if (available.has(previous)) monthFilter.value = previous;
}

function resetFilters() {
  savedOnly=false;syncNotebook();
  search.value = '';
  if (yearFilter) yearFilter.value = '';
  monthFilter.value = '';
  if (authorFilter) authorFilter.value = '';
  refreshMonths();
}

function setupArchive(data) {
  const firstLoad = !archiveInitialized;
  const previousYear = yearFilter?.value;
  const previousAuthor = authorFilter?.value;
  records = data.filter((record) => !pageYear || record.period?.slice(0, 4) === pageYear).map((record) => ({
    ...record,
    searchIndex: normalizeSearch([record.text, record.credit, record.note, record.date, record.revision ? null : record.original, record.feature?.text, labelDate(record)].filter(Boolean).join(' ')),
  })).sort(chronological);

  if (yearFilter) {
    const periods = new Map();
    for (const record of records) {
      const year = record.period?.slice(0, 4) ?? 'undated';
      periods.set(year, (periods.get(year) ?? 0) + 1);
    }
    for (const year of availableYears(records)) if (!periods.has(year)) periods.set(year, 0);
    yearFilter.replaceChildren(new Option('Tutti gli anni', ''));
    for (const year of [...periods.keys()].sort((a,b) => a === 'undated' ? 1 : b === 'undated' ? -1 : a.localeCompare(b))) yearFilter.add(new Option(year === 'undated' ? 'Senza data' : year, year));
    if ([...yearFilter.options].some(o => o.value === previousYear)) yearFilter.value = previousYear;
    const undatedButton = get('show-undated');
    if(undatedButton) undatedButton.hidden = !periods.has('undated');
    if (firstLoad) undatedButton?.addEventListener('click', () => {
      yearFilter.value = 'undated';
      yearFilter.focus();
      refreshMonths();
      renderArchive();
    });
  }
  if (authorFilter) {
    const authors = authorOptions(records);
    authorFilter.replaceChildren(new Option('Tutti gli autori', ''), ...authors.map(({label,value,count})=>new Option(`${label} (${count})`,value)));
    authorFilter.disabled = !authors.length;
    if ([...authorFilter.options].some(o => o.value === previousAuthor)) authorFilter.value = previousAuthor;
    if (firstLoad) authorFilter.addEventListener('change', renderArchive);
  }
  get('archive-total').textContent = countQuotes(records.length);
  syncNotebook();
  if(firstLoad && searchPage){
    const params=new URLSearchParams(location.search);
    if([...yearFilter.options].some(o=>o.value===params.get('anno')))yearFilter.value=params.get('anno');
    if([...authorFilter.options].some(o=>o.value===params.get('autore')))authorFilter.value=params.get('autore');
    search.value=params.get('q')??'';
  }
  refreshMonths();
  if(firstLoad && searchPage){const m=new URLSearchParams(location.search).get('mese');if([...monthFilter.options].some(o=>o.value===m))monthFilter.value=m;}
  renderArchive(!firstLoad);
  if (!firstLoad) return;
  archiveInitialized = true;
  followQuoteLink();

  search.addEventListener('input', renderArchive);
  monthFilter.addEventListener('change', renderArchive);
  yearFilter?.addEventListener('change', () => {
    refreshMonths();
    renderArchive();
  });
  clear.addEventListener('click', () => {
    resetFilters();
    if(searchPage)history.replaceState(null,'',location.pathname+'#archivio');
    else if (location.hash.startsWith('#cit-')) history.replaceState(null, '', '#archivio');
    renderArchive();
    search.focus();
  });
}

function followQuoteLink() {
  if (!location.hash.startsWith('#cit-')) return;
  const id = location.hash.slice(1);
  let quote = get(id);
  if (!quote && records.some((record) => record.id === id)) {
    resetFilters();
    renderArchive();
    quote = get(id);
  }
  if (!quote) return;
  quote.closest('details').open = true;
  quote.scrollIntoView();
}

function setupFeatured() {
  const featured = featureOrder.map((key) => records.find((record) => record.feature?.image === key)).filter(Boolean);
  if (!featured.length) return;
  let current = 0;
  function show() {
    const record = featured[current];
    get('featured-quote').textContent = record.feature.text;
    get('featured-meta').textContent = [record.credit, labelDate(record)].filter(Boolean).join(' · ');
    get('featured-count').textContent = `${current + 1} / ${featured.length}`;
  }
  for (const [button, change] of [[get('featured-prev'), -1], [get('featured-next'), 1]]) {
    button.disabled = featured.length < 2;
    button.onclick = () => {
      current = (current + change + featured.length) % featured.length;
      show();
    };
  }
  show();
}

function galleryHighlights() {
  const selected = [];
  const seen = new Set();
  const add = (record, label) => {
    if (!record) return;
    const target = photoVote(record);
    if (seen.has(target)) return;
    seen.add(target);
    selected.push({ record, label });
  };
  const topVoted = gallery.filter((record) => voteCount(photoVote(record)) > 0)
    .sort((a, b) => voteCount(photoVote(b)) - voteCount(photoVote(a)) || a.title.localeCompare(b.title, 'it'));
  for (const record of topVoted.slice(0, 3)) add(record, 'Più votata');
  for (const id of iconicGalleryIds) {
    add(gallery.find((record) => record.id === id), 'Iconica');
    if (selected.length >= 6) break;
  }
  return selected.slice(0, 6);
}

function galleryCard(record, viewerList = visibleGallery, highlightLabel = '') {
  const item = element('article', 'gallery-item');
  const target = photoVote(record);
  // Solo le schede dell'archivio hanno l'ID: nessun duplicato fra evidenza e pagina.
  if (viewerList === visibleGallery) item.id = target;
  const card = element('button', 'gallery-card');
  card.type = 'button';
  const thumb = element('span', 'gallery-thumb');
  const img = element('img');
  img.alt = '';
  img.src = imageSource(record);
  img.loading = 'lazy';
  img.decoding = 'async';
  if (record.width && record.height) {
    img.width = record.width;
    img.height = record.height;
  }
  thumb.append(img);
  if (highlightLabel) thumb.append(element('span', 'gallery-featured-badge', highlightLabel));
  card.append(thumb, element('span', 'gallery-caption', record.title));
  card.addEventListener('click', () => galleryViewer.open(viewerList, record, card));
  const actions = element('div', 'gallery-manage-actions');
  actions.append(voteControl(target, record.title));
  for (const [operation, label] of [['rename', 'Modifica titolo'], ['delete', 'Elimina']]) {
    const button = element('button', 'quote-manage' + (operation === 'delete' ? ' quote-remove' : ''), label);
    button.type = 'button';
    button.title = 'Richiede conferma del proprietario su GitHub';
    button.addEventListener('click', () => imageEditor.open(record, operation, button));
    actions.append(button);
  }
  item.append(card, actions);
  return item;
}

function renderGalleryHighlights() {
  const section = get('gallery-highlights');
  if (!section) return;
  const highlights = galleryHighlights();
  section.hidden = !highlights.length;
  const records = highlights.map(({ record }) => record);
  get('gallery-highlight-results').replaceChildren(...highlights.map(({ record, label }) => galleryCard(record, records, label)));
}

function syncGalleryPageUrl(push = false) {
  const url = new URL(location.href);
  if (galleryPage === 1) url.searchParams.delete('pagina');
  else url.searchParams.set('pagina', String(galleryPage));
  if (push) url.hash = '';
  history[push ? 'pushState' : 'replaceState'](null, '', url.pathname + url.search + url.hash);
}

function goToGalleryPage(page) {
  if (page === galleryPage) return;
  galleryPage = page;
  renderGallery();
  syncGalleryPageUrl(true);
  get('gallery-archive')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'start'
  });
}

function renderGalleryPagination(totalPages) {
  const nav = get('gallery-pagination');
  if (!nav) return;
  nav.hidden = totalPages <= 1;
  if (nav.hidden) {
    nav.replaceChildren();
    return;
  }
  const button = (label, page, disabled = false, current = false) => {
    const control = element('button', 'gallery-page-button', label);
    control.type = 'button';
    control.disabled = disabled;
    if (current) control.setAttribute('aria-current', 'page');
    control.setAttribute('aria-label', current ? 'Pagina ' + page + ', corrente' : 'Vai alla pagina ' + page);
    if (!disabled && !current) control.addEventListener('click', () => goToGalleryPage(page));
    return control;
  };
  const items = [button('‹ Precedente', galleryPage - 1, galleryPage === 1)];
  let previous = 0;
  for (let page = 1; page <= totalPages; page++) {
    if (page !== 1 && page !== totalPages && Math.abs(page - galleryPage) > 1) continue;
    if (page - previous > 1) {
      const dots = element('span', 'gallery-page-ellipsis', '…');
      dots.setAttribute('aria-hidden', 'true');
      items.push(dots);
    }
    items.push(button(String(page), page, false, page === galleryPage));
    previous = page;
  }
  items.push(button('Successiva ›', galleryPage + 1, galleryPage === totalPages));
  nav.replaceChildren(...items);
}

function renderGallery() {
  const query = normalizeSearch(gallerySearch.value);
  const collection = galleryKind === 'featured'
    ? galleryHighlights().map(({ record }) => record)
    : gallery.filter((item) => galleryKind === 'all' || (item.collection ?? 'uploaded') === galleryKind);
  const matches = collection.filter((item) => wordMatch(query, item.searchIndex));
  if (ranked) matches.sort((a, b) => voteCount(photoVote(b)) - voteCount(photoVote(a)));
  visibleGallery = matches;
  const pages = Math.max(1, Math.ceil(matches.length / galleryPageSize));
  galleryPage = Math.max(1, Math.min(galleryPage, pages));
  const start = (galleryPage - 1) * galleryPageSize;
  const pageRecords = matches.slice(start, start + galleryPageSize);
  if (get('gallery-surprise')) get('gallery-surprise').disabled = !matches.length;
  const amount = matches.length === 1 ? 'illustrazione' : 'illustrazioni';
  get('gallery-status').textContent = matches.length
    ? `${matches.length} ${amount} · Mostrate ${start + 1}–${start + pageRecords.length} · Pagina ${galleryPage} di ${pages}`
    : 'Nessuna illustrazione corrisponde alla ricerca.';
  get('gallery-results').replaceChildren(...(pageRecords.length
    ? pageRecords.map((record) => galleryCard(record))
    : [element('p', 'empty', 'Prova un’altra ricerca o seleziona un filtro diverso.')]));
  renderGalleryPagination(pages);
}

function renderSongs(songs) {
  const count = songs.length;
  get('songs-status').textContent = count ? `${count} ${count === 1 ? 'canzone' : 'canzoni'}` : 'Nessuna canzone pubblicata.';
  const results = get('songs-results');
  const currentFiles = new Set(songs.map(({ file }) => file));
  const previousCards = new Map();
  for (const card of [...results.children]) {
    const file = card.dataset.file;
    if (currentFiles.has(file)) previousCards.set(file, card);
    else card.remove();
  }

  let nextCard = results.firstElementChild;
  for (const { title, file } of songs) {
    let card = previousCards.get(file);
    if (!card) {
      card = element('article', 'song-card');
      card.dataset.file = file;
      const audio = element('audio');
      audio.controls = true;
      audio.preload = 'none';
      audio.src = file;
      card.append(element('h2'), audio);
      audio.addEventListener('play',()=>{for(const other of results.querySelectorAll('audio'))if(other!==audio)other.pause();if(get('now-playing'))get('now-playing').textContent='In ascolto: '+card.firstElementChild.textContent;});
      audio.addEventListener('ended',()=>{if(!get('song-continuous')?.checked)return;let next=card.nextElementSibling;while(next?.hidden)next=next.nextElementSibling;next?.querySelector('audio')?.play().catch(()=>{get('now-playing').textContent='Premi play per continuare.';});});
    }
    card.firstElementChild.textContent = title;
    card.lastElementChild.setAttribute('aria-label', `Riproduci ${title}`);
    if (card !== nextCard) results.insertBefore(card, nextCard);
    nextCard = card.nextElementSibling;
  }
  filterSongs();
}

async function loadJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Risorsa non disponibile (${response.status})`);
  return response.json();
}

function watchUpdates(read, render, showError, refreshLink) {
  const refreshInterval = 10_000;
  const uploadWindow = 180_000;
  let previous;
  let pending;
  let timer;
  let pollUntil = 0;
  let uploadOpened = false;

  function refresh() {
    if (pending) return;
    pending = read().then((items) => {
      const signature = JSON.stringify(items);
      if (signature === previous) return;
      render(items);
      if (previous !== undefined) {
        uploadOpened = false;
        pollUntil = 0;
        clearTimeout(timer);
      }
      previous = signature;
    }).catch(() => {
      if (previous === undefined) showError();
    }).finally(() => { pending = undefined; });
  }

  function schedule() {
    clearTimeout(timer);
    if (document.hidden || Date.now() >= pollUntil) return;
    timer = setTimeout(() => {
      refresh();
      schedule();
    }, refreshInterval);
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest?.(refreshLink)) return;
    uploadOpened = true;
    pollUntil = Date.now() + uploadWindow;
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (uploadOpened) {
        uploadOpened = false;
        pollUntil = Date.now() + uploadWindow;
      }
      refresh();
    }
    schedule();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refresh();
  });
  refresh();
}

function watchMedia(key, render, showError) {
  watchUpdates(async () => {
    const catalog = await loadJson('data/media.json', { cache: 'no-store' });
    if (!Array.isArray(catalog[key])) throw new Error('Catalogo non disponibile.');
    return catalog[key];
  }, render, showError, '[data-media-upload]');
}

function setupVotes() {
  const toolbar = element('div', 'vote-toolbar');
  const instructions = element('p', '', 'I voti sono pubblici su GitHub. Seleziona Vota e conferma con Create.');
  const sort = element('button', 'vote-control', 'Ordina per voti');
  sort.type = 'button';
  sort.disabled = true;
  sort.setAttribute('aria-pressed', 'false');
  toolbar.append(instructions, sort);
  const anchor = search ? archiveStatus.closest('.results-bar') : get('gallery-status');
  anchor.before(toolbar);
  const redraw = search ? renderArchive : renderGallery;

  sort.addEventListener('click', () => {
    ranked = !ranked;
    sort.setAttribute('aria-pressed', String(ranked));
    if (gallerySearch) {
      galleryPage = 1;
      syncGalleryPageUrl();
    }
    redraw();
  });
  watchUpdates(async () => {
    const version = Math.floor(Date.now() / 15_000);
    const counts = await loadJson(`${voteCountsUrl}?v=${version}`, { cache: 'no-store' });
    if (!counts || typeof counts !== 'object' || Array.isArray(counts)) throw new Error('Conteggi non disponibili.');
    return counts;
  }, (counts) => {
    voteCounts = counts;
    votesAvailable = true;
    sort.disabled = false;
    if (gallerySearch) renderGalleryHighlights();
    if (ranked || (gallerySearch && galleryKind === 'featured')) redraw();
    else {
      for (const link of document.querySelectorAll('[data-vote-target]')) {
        link.querySelector('.vote-count').textContent = voteLabel(link.dataset.voteTarget);
      }
    }
  }, () => {}, '[data-vote-target]');
}

for (const button of document.querySelectorAll('[data-propose]')) {
  button.addEventListener('click', () => get('propose-dialog').showModal());
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => get(button.dataset.close).close());
}
const proposalForm = get('proposal-form');
installSpelling(proposalForm.elements.text);
const formError = get('form-error');
proposalForm.addEventListener('input', () => { formError.hidden = true; });
proposalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  formError.hidden = true;
  try {
    const url = proposalUrl(Object.fromEntries(new FormData(event.currentTarget)));
    window.location.assign(url);
  } catch (problem) {
    formError.textContent = problem.message;
    formError.hidden = false;
  }
});


function syncNotebook(){
 const toggle=get('saved-toggle');if(!toggle)return;
 toggle.setAttribute('aria-pressed',String(savedOnly));
 get('saved-count').textContent=String(records.filter(r=>savedIds.has(r.id)).length);
}
function filterSongs(){
 const input=get('song-search'),results=get('songs-results');if(!input||!results)return;
 const q=normalizeSearch(input.value);let n=0;
 for(const card of results.children){const match=wordMatch(q,normalizeSearch(card.firstElementChild.textContent));card.hidden=!match;if(match)n++;}
 get('song-filter-status').textContent=q?n+' brani trovati':'';
}
function setupEditorial(data){
 const atlas=get('editorial-atlas');
 if(atlas){
  const entries=wordAtlas(data);
  atlas.replaceChildren(...entries.map(({word,count})=>{
   const a=element('a','atlas-word');a.href='cerca.html?q='+encodeURIComponent(word);
   a.append(element('strong','',word),element('span','',String(count)));a.setAttribute('aria-label',word+', '+count+' citazioni');return a;
  }));
  if(!entries.length)atlas.append(element('p','','Non ci sono ancora parole ricorrenti.'));
 }
 const overview=get('edition-months');
 if(overview&&pageYear){
  const m=yearMetrics(data,pageYear),max=Math.max(1,...m.monthly);
  get('edition-total').textContent=m.total;get('edition-active').textContent=m.active;get('edition-authors').textContent=m.authors;
  overview.replaceChildren(...m.monthly.map((n,i)=>{
   const a=element('a','edition-month');a.href='cerca.html?anno='+pageYear+'&mese='+String(i+1).padStart(2,'0');
   a.setAttribute('aria-label',months[i]+': '+n+' citazioni');
   const track=element('span','edition-track'),bar=element('span','edition-fill');bar.style.width=(n/max*100)+'%';track.append(bar);
   a.append(element('span','',months[i].slice(0,3)),element('strong','',String(n)),track);
   if(!n){a.removeAttribute('href');a.setAttribute('aria-disabled','true');}
   return a;
  }));
  get('edition-note').textContent=m.total?'Dati ricavati dalle citazioni attualmente pubblicate.':'Questa annata è pronta: le statistiche si aggiorneranno con le nuove citazioni.';
 }
 const compare=get('edition-comparison');
 if(compare){
  const items=availableYears(data).map(y=>({year:y,...yearMetrics(data,y)})),max=Math.max(1,...items.map(x=>x.total));
  compare.replaceChildren(...items.map(x=>{
   const row=element('div','compare-row'),track=element('span','edition-track'),bar=element('span','edition-fill');bar.style.width=(x.total/max*100)+'%';track.append(bar);
   const link=element('a','',x.year);link.href=yearHref(x.year);
   row.append(link,track,element('strong','',String(x.total)));return row;
  }));
 }
}
get('saved-toggle')?.addEventListener('click',()=>{savedOnly=!savedOnly;syncNotebook();renderArchive();});
get('song-search')?.addEventListener('input',filterSongs);
for(const button of document.querySelectorAll('[data-gallery-kind]')){
 button.addEventListener('click',()=>{galleryKind=button.dataset.galleryKind;galleryPage=1;syncGalleryPageUrl();for(const b of document.querySelectorAll('[data-gallery-kind]'))b.setAttribute('aria-pressed',String(b===button));renderGallery();});
}
get('gallery-surprise')?.addEventListener('click',()=>{if(!visibleGallery.length)return;const r=visibleGallery[Math.floor(Math.random()*visibleGallery.length)];galleryViewer.open(visibleGallery,r,get('gallery-surprise'));});

function updateYearNavigation(data){
 const list=get('nav-year-list');if(!list)return;
 const active=pageYear;
 list.replaceChildren(...availableYears(data).map(y=>{const a=element('a','',y);a.href=yearHref(y);if(active===y)a.setAttribute('aria-current','page');return a;}));
}
function setupYears(data){
 const grids=[get('years-grid'),get('home-collection-grid')].filter(Boolean);if(!grids.length)return;
 const years=availableYears(data);
 function createYearTile(y){
  const entries=data.filter(r=>r.period?.slice(0,4)===y);
  const card=element('article','year-tile');
  card.append(element('p','year-tile-kicker','Archivio / '+y),element('h3','',y),element('p','year-tile-count',countQuotes(entries.length)),element('p','year-tile-meta',entries.length?new Set(entries.map(r=>r.period)).size+' mesi con citazioni':'Raccolta pronta per nuove citazioni'));
  const metrics=yearMetrics(data,y),spark=element('div','year-spark');spark.setAttribute('aria-hidden','true');const max=Math.max(1,...metrics.monthly);for(const n of metrics.monthly){const bar=element('span');bar.style.height=(n?Math.max(8,n/max*100):4)+'%';spark.append(bar);}card.append(spark);
  const actions=element('div','year-tile-actions');
  const open=element('a','button button-dark','Apri raccolta ↗');open.href=yearHref(y);
  const wrap=element('a','text-button','Wrapped ↗');wrap.href='wrapped.html?anno='+encodeURIComponent(y);
  actions.append(open,wrap);card.append(actions);return card;
 }
 for(const grid of grids)grid.replaceChildren(...years.map(createYearTile));
 const total=get('years-total'),undated=get('years-undated');
 if(total)total.textContent=years.length+' annate disponibili';
 if(undated)undated.hidden=!data.some(r=>!r.period);
}
const yearsMenu=document.querySelector('.nav-years');
if(yearsMenu){
 document.addEventListener('click',e=>{if(yearsMenu.open&&!yearsMenu.contains(e.target))yearsMenu.open=false;});
 yearsMenu.addEventListener('keydown',e=>{if(e.key==='Escape'&&yearsMenu.open){yearsMenu.open=false;yearsMenu.querySelector('summary').focus();}});
 yearsMenu.addEventListener('focusout',e=>{if(e.relatedTarget&&!yearsMenu.contains(e.relatedTarget))yearsMenu.open=false;});
}
const openLegacyGallery = () => {
  if (!collections || location.hash !== '#galleria') return false;
  location.replace('galleria.html');
  return true;
};
if (search) window.addEventListener('hashchange', () => {
  if (openLegacyGallery() || !records.length) return;
  if (collections || searchPage) renderArchive();
  followQuoteLink();
});

let archiveSignature, imageSignature, homeImageSignature;
const homePage = document.body.classList.contains('home-page');
if (gallerySearch) {
  gallerySearch.addEventListener('input', () => {
    galleryPage = 1;
    syncGalleryPageUrl();
    renderGallery();
  });
  window.addEventListener('popstate', () => {
    const page = Number(new URLSearchParams(location.search).get('pagina'));
    galleryPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
    renderGallery();
  });
}

if (!openLegacyGallery()) subscribePublished((data) => {
  const nextArchive = JSON.stringify([data.archive, data.community, data.changes]);
  if (nextArchive !== archiveSignature) {
    archiveSignature = nextArchive;
    const quotes = applyChanges([...data.archive, ...data.community], data.changes);
    updateYearNavigation(quotes);
    setupYears(quotes);
    setupEditorial(quotes);
    if (get('calendar-content')) import('./calendario.js?v=2').then(({setupCalendar}) => setupCalendar(quotes)).catch(() => {
      get('calendar-status').textContent = 'Impossibile caricare il calendario.';
    });
    if (search) {
      setupArchive(quotes);
      if (collections) setupFeatured();
      if (homePage) import('./home.js?v=3').then(({setupHome}) => {
        setupHome(records);
        get('home-data-status').textContent = '';
      }).catch(() => { get('home-data-status').textContent = 'Le sezioni di scoperta non sono disponibili. Puoi comunque usare l’archivio.'; });
    }
  }
  if (homePage) {
    const nextHomeImages = JSON.stringify(data.imageChanges);
    if (nextHomeImages !== homeImageSignature) {
      homeImageSignature = nextHomeImages;
      const removed = new Set(data.imageChanges.filter(c => c.operation === 'delete').map(c => c.target));
      for (const img of document.querySelectorAll('.home-gallery-img img')) {
        const id = img.getAttribute('src').split('/').at(-1).replace(/\.webp$/, '');
        if (removed.has('foto:' + id)) img.remove();
      }
      if (removed.has('foto:gallery-20')) {
        const grain = document.querySelector('.spotlight-grain');
        if (grain) grain.style.backgroundImage = 'linear-gradient(95deg,#43111b,#4b1723),linear-gradient(0deg,#2a0d13,transparent)';
      }
    }
  }
  if (gallerySearch) {
    const nextImages = JSON.stringify([data.media.images, data.gallery, data.imageChanges]);
    if (nextImages !== imageSignature) {
      const firstGalleryLoad = imageSignature === undefined;
      imageSignature = nextImages;
      gallery = applyImageChanges([...data.media.images, ...data.gallery], data.imageChanges)
        .map(item => ({ ...item, searchIndex: normalizeSearch(`${item.title} ${item.transcript ?? ''}`) }));
      const linked = firstGalleryLoad
        ? gallery.find((item) => location.hash === `#${encodeURIComponent(photoVote(item))}`)
        : null;
      if (linked) {
        galleryKind = 'all';
        galleryPage = Math.floor(gallery.indexOf(linked) / galleryPageSize) + 1;
      }
      renderGalleryHighlights();
      renderGallery();
      if (linked) {
        syncGalleryPageUrl();
        requestAnimationFrame(() => get(photoVote(linked))?.scrollIntoView({ block: 'center' }));
      }
    }
  }
}, () => {
  if (get('years-total')) get('years-total').textContent = 'Conteggi non disponibili; puoi comunque aprire le raccolte.';
  if (get('calendar-status')) get('calendar-status').textContent = 'Caricamento non riuscito. Riprovo automaticamente…';
  if (search) archiveStatus.textContent = 'Caricamento non riuscito. Riprovo automaticamente…';
  if (gallerySearch) get('gallery-status').textContent = 'Caricamento non riuscito. Riprovo automaticamente…';
});

if (search || gallerySearch) setupVotes();

if (get('songs-status')) {
  watchMedia('songs', renderSongs, () => {
    get('songs-status').textContent = 'Impossibile caricare le canzoni. Ricarica la pagina per riprovare.';
  });
}
