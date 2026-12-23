import {shareButton,shareContent} from './share.js?v=1';
import {sortMediaItems,uploadLabel} from './media-sort.js?v=1';
// Lettore dedicato FazioCit Records: un solo elemento audio per tutta la playlist.
const node = (id) => document.getElementById(id);
let catalog = [];
let sourceCatalog = [];
let currentFile = null;
let player = null;
let isReady = false;
let shuffleOn = false;

function el(tag, className, content) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (content !== undefined) result.textContent = content;
  return result;
}

function clock(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const seconds = Math.floor(value);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function normal(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('it').trim();
}

function selected() {
  return catalog.find((item) => item.file === currentFile) || null;
}

function visibleCatalog() {
  const list = node('songs-results');
  return catalog.filter((song) => {
    const row = Array.from(list.children).find((card) => card.dataset.file === song.file);
    return row && !row.hidden;
  });
}

function syncProgress() {
  if (!player) return;
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  const progress = node('song-progress');
  const current = Math.min(player.currentTime || 0, duration || 0);
  progress.disabled = duration <= 0;
  progress.value = duration ? Math.round(current / duration * 1000) : 0;
  progress.style.setProperty('--song-progress', progress.value / 10 + '%');
  node('song-current-time').textContent = clock(current);
  node('song-duration').textContent = clock(duration);
}

function syncPlayer() {
  if (!player) return;
  const song = selected();
  const playing = Boolean(song && !player.paused && !player.ended);
  const hasSongs = catalog.length > 0;
  node('song-toggle').disabled = !hasSongs;
  node('song-prev').disabled = !hasSongs;
  node('song-next').disabled = !hasSongs;
  node('song-shuffle').disabled = !hasSongs;
  node('song-surprise').disabled = !hasSongs;
  node('song-toggle-icon').textContent = playing ? 'Ⅱ' : '▶';
  node('song-toggle').setAttribute('aria-label', playing ? 'Metti in pausa' : 'Riproduci');
  node('song-vinyl').classList.toggle('is-playing', playing);
  node('song-playing-title').textContent = song ? song.title : 'La prossima hit ti aspetta';
  node('now-playing').textContent = !song ? 'Non ci sono ancora canzoni in catalogo.'
    : playing ? 'In riproduzione · FazioCit Records'
    : player.ended ? 'Ascolto terminato · Riascolta quando vuoi'
    : 'Pronto all’ascolto · Premi play';
  node('song-download').hidden = !song;
  node('song-share').disabled = !song;
  if (song) {
    node('song-download').href = song.file;
    try {
      node('song-download').download = decodeURIComponent(song.file.split('/').pop());
    } catch {
      node('song-download').download = song.title;
    }
  }
  for (const card of node('songs-results').children) {
    const active = card.dataset.file === currentFile;
    card.classList.toggle('is-active', active);
    card.classList.toggle('is-playing', active && playing);
    const button = card.querySelector('.song-track-play');
    if (!button) continue;
    button.setAttribute('aria-pressed', String(active && playing));
    button.setAttribute('aria-label', active && playing ? 'Metti in pausa ' + song.title : 'Riproduci ' + card.dataset.title);
    const glyph = button.querySelector('.song-track-play-glyph');
    if (glyph) glyph.textContent = active && playing ? 'Ⅱ' : '▶';
  }
  syncProgress();
}

function playSelected() {
  if (!selected()) return;
  player.play().catch(() => {
    node('now-playing').textContent = 'Riproduzione non avviata. Riprova premendo play.';
    syncPlayer();
  });
}

function choose(file, shouldPlay = false) {
  const song = catalog.find((entry) => entry.file === file);
  if (!song) return;
  if (currentFile !== song.file) {
    player.pause();
    currentFile = song.file;
    player.src = song.file;
    player.load();
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: 'FazioCit Records', album: 'FazioCit Music' });
    }
  }
  syncPlayer();
  if (shouldPlay) playSelected();
}

function toggleCurrent(file) {
  if (currentFile === file && !player.paused) {
    player.pause();
    return;
  }
  choose(file, true);
}

function advance(delta) {
  const available = visibleCatalog();
  if (!available.length) return;
  const index = available.findIndex((song) => song.file === currentFile);
  if (shuffleOn && delta > 0 && available.length > 1) {
    const choices = available.filter((song) => song.file !== currentFile);
    choose(choices[Math.floor(Math.random() * choices.length)].file, true);
    return;
  }
  const next = index < 0 ? (delta > 0 ? 0 : available.length - 1) : (index + delta + available.length) % available.length;
  choose(available[next].file, true);
}

function createSongRow(song, index) {
  const card = el('article', 'song-track');
  card.dataset.file = song.file;
  card.dataset.title = song.title;
  card.dataset.uploadedAt = song.uploadedAt ?? '';
  card.setAttribute('role', 'listitem');
  const main = el('div', 'song-track-primary');
  const number = el('span', 'song-track-number', String(index + 1).padStart(2, '0'));
  const cover = el('span', 'song-track-cover');
  cover.setAttribute('aria-hidden', 'true');
  cover.append(el('span', '', '“'));
  const details = el('div', 'song-track-details');
  details.append(el('h3', '', song.title), el('p', '', 'FazioCit Records'));
  const published=uploadLabel(song);
  const added=el(published?'time':'span','song-upload-date',published?'Caricato il '+published:'Data di caricamento non disponibile');
  if(published)added.dateTime=song.uploadedAt;
  details.append(added);
  main.append(number, cover, details);
  const actions = el('div', 'song-track-actions');
  const extension = song.file.split('.').pop().split('?')[0].toUpperCase();
  actions.append(el('span', 'song-track-format', extension));
  const download = el('a', 'song-track-download', '↓');
  download.href = song.file;
  try { download.download = decodeURIComponent(song.file.split('/').pop()); }
  catch { download.download = song.title; }
  download.title = 'Scarica ' + song.title;
  download.setAttribute('aria-label', 'Scarica ' + song.title);
  const play = el('button', 'song-track-play');
  play.type = 'button';
  play.append(el('span', 'song-track-play-glyph', '▶'));
  play.addEventListener('click', () => toggleCurrent(song.file));
  const shared=new URL('canzoni.html',location.href);
  shared.searchParams.set('brano',song.file);
  actions.append(shareButton({title:song.title+' · FazioCit Records',url:shared.href,className:'song-track-share'}),download,play);
  card.append(main, actions);
  // Anche il titolo e la copertina avviano l'ascolto.
  const infoButton = el('button', 'song-track-open');
  infoButton.type = 'button';
  infoButton.setAttribute('aria-label', 'Ascolta ' + song.title);
  infoButton.addEventListener('click', () => toggleCurrent(song.file));
  main.append(infoButton);
  return card;
}

function initialize() {
  if (isReady || !node('song-player')) return;
  isReady = true;
  player = node('song-player');
  node('song-sort')?.addEventListener('change',()=>updateSongStudio(sourceCatalog));
  node('song-share')?.addEventListener('click',()=>{
    const active=selected();if(!active)return;
    const url=new URL('canzoni.html',location.href);
    url.searchParams.set('brano',active.file);
    shareContent({title:active.title+' · FazioCit Records',url:url.href},node('song-share'));
  });
  player.addEventListener('play', syncPlayer);
  player.addEventListener('pause', syncPlayer);
  player.addEventListener('ended', () => {
    if (node('song-continuous').checked) advance(1);
    else syncPlayer();
  });
  player.addEventListener('timeupdate', syncProgress);
  player.addEventListener('durationchange', syncProgress);
  player.addEventListener('loadedmetadata', syncProgress);
  player.addEventListener('error', () => {
    syncPlayer();
    node('now-playing').textContent = 'Audio non disponibile. Prova con un altro brano.';
  });
  node('song-toggle').addEventListener('click', () => {
    if (!selected()) return;
    if (player.paused) playSelected();
    else player.pause();
  });
  node('song-prev').addEventListener('click', () => advance(-1));
  node('song-next').addEventListener('click', () => advance(1));
  node('song-shuffle').addEventListener('click', () => {
    shuffleOn = !shuffleOn;
    node('song-shuffle').setAttribute('aria-pressed', String(shuffleOn));
    node('song-shuffle').setAttribute('aria-label', shuffleOn ? 'Disattiva riproduzione casuale' : 'Attiva riproduzione casuale');
  });
  node('song-surprise').addEventListener('click', () => {
    const items = visibleCatalog();
    if (!items.length) return;
    choose(items[Math.floor(Math.random() * items.length)].file, true);
    node('song-playing-title').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  node('song-progress').addEventListener('input', (event) => {
    const duration = player.duration;
    if (Number.isFinite(duration) && duration > 0) {
      player.currentTime = duration * Number(event.target.value) / 1000;
      syncProgress();
    }
  });
  if ('mediaSession' in navigator) {
    for (const [action, callback] of [
      ['play', () => playSelected()], ['pause', () => player.pause()],
      ['previoustrack', () => advance(-1)], ['nexttrack', () => advance(1)],
      ['seekto', (details) => { if (Number.isFinite(details.seekTime)) player.currentTime = details.seekTime; }]
    ]) {
      try { navigator.mediaSession.setActionHandler(action, callback); } catch { /* Azione non supportata. */ }
    }
  }
  syncPlayer();
}

export function updateSongStudio(songs) {
  initialize();
  if (!isReady) return;
  const distinct = new Map();
  for (const song of songs) {
    if (!song || typeof song.title !== 'string' || typeof song.file !== 'string') continue;
    if (!song.file.startsWith('media/canzoni/')) continue;
    if (!distinct.has(song.file)) distinct.set(song.file, {title:song.title,file:song.file,uploadedAt:song.uploadedAt??null});
  }
  sourceCatalog=Array.from(distinct.values());
  catalog=sortMediaItems(sourceCatalog,node('song-sort')?.value??'recent');
  const list = node('songs-results');
  const oldRows = new Map(Array.from(list.children).map((card) => [card.dataset.file, card]));
  const nextRows = catalog.map((song, index) => {
    const old = oldRows.get(song.file);
    if (!old || old.dataset.title !== song.title || old.dataset.uploadedAt !== (song.uploadedAt??'')) return createSongRow(song, index);
    old.querySelector('.song-track-number').textContent = String(index + 1).padStart(2, '0');
    return old;
  });
  // Riorganizza la playlist senza ricreare l'elemento audio attivo.
  list.replaceChildren(...nextRows);
  node('songs-total').textContent = String(catalog.length).padStart(2, '0');
  node('songs-status').textContent = catalog.length ? catalog.length + (catalog.length === 1 ? ' brano disponibile' : ' brani disponibili') : 'La raccolta è pronta per il primo brano.';
  if (!catalog.length) {
    player.pause();
    currentFile = null;
    player.removeAttribute('src');
    player.load();
  } else if (!selected()) {
    const requested=new URLSearchParams(location.search).get('brano');
    choose(catalog.find(item=>item.file===requested)?.file??catalog[0].file);
  }
  filterSongStudio();
  syncPlayer();
}

export function filterSongStudio() {
  if (!node('song-search') || !node('songs-results')) return;
  const query = normal(node('song-search').value);
  let count = 0;
  for (const card of node('songs-results').children) {
    const match = !query || query.split(/\s+/).every((part) => normal(card.dataset.title).includes(part));
    card.hidden = !match;
    if (match) count++;
  }
  node('song-empty').hidden = count > 0 || !query;
  node('song-filter-status').textContent = query ? count + (count === 1 ? ' risultato trovato' : ' risultati trovati') : '';
}