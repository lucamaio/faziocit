import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { validDate, cleanProposal, proposalTitle, proposalUrl, readProposal, repository } from '../public/assets/proposal.js';
import { applyProposal } from './moderate.mjs';

const publicPath = new URL('../public/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, publicPath), 'utf8'));
const archive = read('archive');
const community = read('community');
const gallery = read('gallery');
const sourceCounts = new Map();

assert.equal(archive.length, 243);
assert.equal(archive.filter((entry) => entry.date).length, 164);
assert.equal(archive.filter((entry) => !entry.date && entry.period).length, 77);
assert.equal(archive.filter((entry) => !entry.period).length, 2);
assert.equal(archive.filter((entry) => entry.sourcePeriod && entry.sourcePeriod !== entry.period).length, 3);
for (const record of archive) {
  assert.match(record.source, /^https:\/\/sites\.google\.com\/view\/faziocit\/(2025|2026|home-page|galleria)#h\./);
  assert.ok(record.original.startsWith(record.text));
  if (record.sourcePeriod) sourceCounts.set(record.sourcePeriod, (sourceCounts.get(record.sourcePeriod) ?? 0) + 1);
}
for (const [year, counts] of [[2025, [9, 3, 6, 6, 8, 14, 8, 4, 5, 4, 3, 5]], [2026, [4, 3, 4, 18, 12, 27, 46, 15, 14, 18, 5, 0]]]) {
  counts.forEach((count, month) => assert.equal(sourceCounts.get(`${year}-${String(month + 1).padStart(2, '0')}`) ?? 0, count));
}
const combined = [...archive, ...community];
assert.equal(new Set(combined.map((record) => record.id)).size, combined.length);
for (const record of combined) {
  assert.ok(record.text.trim());
  assert.ok(record.period === null || /^\d{4}-(0[1-9]|1[0-2])$/.test(record.period));
  if (record.date) {
    assert.ok(validDate(record.date));
    assert.equal(record.period, record.date.slice(0, 7));
  }
}
for (const record of community) {
  assert.ok(Number.isSafeInteger(record.issue) && record.issue > 0);
  assert.equal(record.id, `cit-proposta-${record.issue}`);
  assert.equal(record.source, `https://github.com/${repository}/issues/${record.issue}`);
  cleanProposal({ ...record, credit: record.credit ?? '', note: record.note ?? '' });
}
assert.equal(gallery.length, 28);
assert.equal(gallery.filter((record) => record.collection === 'gallery').length, 20);
assert.equal(gallery.filter((record) => record.collection === 'home').length, 8);
assert.equal(new Set(gallery.map((image) => image.id)).size, gallery.length);
for (const image of gallery) {
  assert.ok(image.width > 0 && image.height > 0);
  assert.ok(existsSync(new URL(`assets/gallery/${image.id}.webp`, publicPath)));
}
assert.equal(archive.filter((record) => record.feature).length, 8);
for (const record of archive.filter((record) => record.feature)) {
  assert.ok(gallery.some((image) => image.id === record.feature.image && image.title === record.feature.text));
}

const text = 'Una è una citazione di prova.\n<script>letterale</script>';
const data = { text, date: '2024-02-29', credit: 'FF', note: '' };
assert.equal(validDate('2025-02-29'), false);
assert.equal(validDate('2024-01-32'), false);
assert.throws(() => cleanProposal({ ...data, text: ' '.repeat(40) }));
assert.throws(() => readProposal('Contenuto non generato dal modulo.'));
const body = proposalUrl(data).searchParams.get('body');
assert.deepEqual(readProposal(body), data);
const issue = { number: 100, title: proposalTitle, body, state: 'open', html_url: `https://github.com/${repository}/issues/100` };
const approved = applyProposal(issue, 100, archive, []);
assert.equal(approved.community[0].text, text);
assert.equal(approved.community[0].period, '2024-02');
assert.equal(applyProposal({ ...issue, state: 'closed' }, 100, archive, approved.community).status, 'already-published');
assert.throws(() => applyProposal({ ...issue, state: 'closed' }, 100, archive, []));
assert.throws(() => applyProposal({ ...issue, pull_request: {} }, 100, archive, []));
assert.throws(() => applyProposal(issue, 100, [approved.community[0]], []), /già nell’archivio/);
console.log(`Archivio verificato: ${archive.length} citazioni storiche, ${community.length} approvate, ${gallery.length} immagini.`);


// Wrapped: anni effettivi, voti, fallback, parità, conteggi e anno senza citazioni.
const { buildWrapped } = await import('../public/assets/wrapped-data.js');
const fixture = [
  { id: 'a', text: 'Prima', period: '2027-01' },
  { id: 'b', text: 'Seconda', period: '2027-02' },
  { id: 'c', text: 'Terza', period: '2027-02' },
  { id: 'd', text: 'Altra', period: '2026-01' },
  { id: 'e', text: 'Senza data', period: null }
];
const wrapped = buildWrapped(fixture, 2027, {'citazione:a': 2, 'citazione:b': 2, 'citazione:c': -1, 'citazione:d': 99});
assert.equal(wrapped.total, 3);
assert.equal(wrapped.activeMonths, 2);
assert.equal(wrapped.monthly[1], 2);
assert.equal(wrapped.totalVotes, 4);
assert.deepEqual(wrapped.selected.map(s => s.record.id), ['a','b','c']);
assert.deepEqual(wrapped.selected.map(s => s.kind), ['voted','voted','archive']);
assert.equal(buildWrapped(fixture, 2028, {}).selected.length, 0);
assert.equal(buildWrapped(fixture, 2027, null).countsAvailable, false);
for (const year of ['2025','2026','2027']) {
  const result = buildWrapped(combined, year, {});
  assert.equal(result.total, combined.filter(r=>r.period?.slice(0,4)===year).length);
  assert.equal(result.monthly.reduce((sum,n)=>sum+n,0),result.total);
  assert.equal(result.selected.length,Math.min(5,result.total));
  assert.equal(new Set(result.selected.map(s=>s.record.id)).size,result.selected.length);
}
assert.equal(buildWrapped(combined, 2025, {}).selected[0].kind,'editorial');
assert.equal(cleanProposal({text:'Citazione di prova',date:'2027-01-01',credit:'',note:''}).date,'2027-01-01');
console.log('FazioCit Wrapped verificato.');

const {homeData}=await import('../public/assets/home-data.js');
const home=homeData(combined,'2026-12-02');
assert.equal(home.total,combined.length);
assert.equal(Object.values(home.monthly).flat().reduce((s,n)=>s+n,0),combined.filter(r=>r.period).length);
assert.equal(homeData([...combined].reverse(),'2026-12-02').daily.id,home.daily.id);
assert.equal(homeData([],'2026-12-02').daily,null);
console.log('Homepage verificata.');

// Filtro autore: valori espliciti, alias FF e attribuzioni assenti.
const { authorKey, authorOptions } = await import('../public/assets/authors.js');
assert.equal(authorKey({credit:'F.F'}),authorKey({credit:'FF'}));
assert.equal(authorKey({credit:'  f. f. '}),authorKey({credit:'FF'}));
assert.equal(authorKey({}), 'missing');
assert.notEqual(authorKey({credit:'Marcello x Sciuttu'}),authorKey({credit:'Marcello'}));
assert.equal(authorOptions(combined).reduce((sum,o)=>sum+o.count,0),combined.length);
assert.equal(authorOptions([]).length,0);
const authorFixture=[{credit:'FF',period:'2026-01'},{credit:'F.F',period:'2025-01'},{credit:'Alex',period:'2026-01'},{period:'2026-02'}];
assert.equal(authorFixture.filter(r=>r.period==='2026-01'&&authorKey(r)==='author:ff').length,1);
assert.equal(authorOptions(authorFixture).find(o=>o.value==='author:ff').count,2);
console.log('Filtro autore verificato.');

const { chronological, availableYears, yearHref }=await import('../public/assets/archive-order.js');
const orderedArchive=[...combined].sort(chronological);
const orderedPeriods=orderedArchive.filter(r=>r.period).map(r=>r.period);
assert.deepEqual(orderedPeriods,[...orderedPeriods].sort());
assert.deepEqual(availableYears([]),['2025','2026','2027']);
assert.equal(yearHref('2027'),'2027.html');
assert.equal(yearHref('2028'),'cerca.html?anno=2028');
for(const name of ['index','2025','2026','2027','galleria','canzoni','wrapped','cerca','anni']){
 const html=readFileSync(new URL(name+'.html',publicPath),'utf8');
 assert.ok(html.includes('class="nav-years"'));
 assert.ok(html.includes('href="cerca.html"'));
 assert.ok(html.includes('href="anni.html"'));
 assert.ok(/site\.css\?v=\d+/.test(html));
 if(['index','2025','2026','2027','cerca'].includes(name)){assert.ok(html.includes('search-panel-filters'));assert.ok(html.includes('id="author-filter"'));}
}
console.log('Navigazione e ordinamento verificati.');

const {imageSource,imageFilename,nextPhotoIndex}=await import('../public/assets/gallery-viewer.js');
assert.equal(imageSource({id:'gallery-01'}),'assets/gallery/gallery-01.webp');
assert.equal(imageFilename({file:'media/immagini/Foto%20bella.png'}),'Foto bella.png');
assert.equal(nextPhotoIndex(0,-1,3),0);
assert.equal(nextPhotoIndex(1,1,3),2);
assert.equal(nextPhotoIndex(2,1,3),2);
console.log('Galleria: navigazione e download verificati.');


const {applyChanges,changeUrl,readChange,changeTitle}=await import('../public/assets/quote-changes.js');
const {applyChangeRequest}=await import('./changes.mjs');
const {spellingSuggestions}=await import('../public/assets/spelling.js');
const modifications=read('changes');
assert.ok(Array.isArray(modifications));
assert.equal(new Set(modifications.map(c=>c.issue)).size,modifications.length);
const example={id:'cit-test',text:'perchè',date:null,period:'2025-01',credit:'FF'};
const edit={id:example.id,revision:0,operation:'edit',text:'perché',date:'',period:'2025-01',credit:'FF',note:''};
const editBody=changeUrl(edit).searchParams.get('body');
assert.equal(readChange(editBody).text,'perché');
const owner=repository.split('/')[0],request={issue:{number:900,title:changeTitle,state:'open',html_url:'https://github.com/'+repository+'/issues/900',user:{login:owner,id:1},body:editBody},sender:{login:owner,id:1}};
const log=applyChangeRequest(request,[example],[]);
assert.equal(applyChanges([example],log)[0].text,'perché');
assert.equal(applyChanges([example],log)[0].revision,900);
assert.throws(()=>applyChangeRequest({...request,sender:{login:'other',id:2}},[example],[]));
assert.equal(applyChangeRequest(request,[example],log),log);
const deletion={...request,issue:{...request.issue,number:901,html_url:'https://github.com/'+repository+'/issues/901',body:changeUrl({id:example.id,revision:900,operation:'delete'}).searchParams.get('body')}};
assert.equal(applyChanges([example],applyChangeRequest(deletion,[example],log)).length,0);
assert.throws(()=>applyChangeRequest({...deletion,issue:{...deletion.issue,body:changeUrl({id:example.id,revision:0,operation:'delete'}).searchParams.get('body')}},[example],log));
assert.equal(spellingSuggestions('perchè e sopratutto')[0].replacement,'perché');
assert.equal(spellingSuggestions('jo sugnu').length,0);
console.log('Gestione citazioni e suggerimenti ortografici verificati.');


const {applyImageChanges,photoKey,imageChangeUrl,imageChangeTitle,readImageChange}=await import('../public/assets/image-changes.js');
const {applyImageRequest}=await import('./image-changes.mjs');
const imageLog=read('image-changes');
assert.ok(Array.isArray(imageLog));
assert.equal(new Set(imageLog.map(c=>c.issue)).size,imageLog.length);
const imageExample={id:'gallery-test',title:'Titolo originale'};
const imageTarget=photoKey(imageExample);
const rename={target:imageTarget,revision:0,operation:'rename',title:'Titolo corretto'};
const renameBody=imageChangeUrl(rename).searchParams.get('body');
assert.deepEqual(readImageChange(renameBody),rename);
const imageRequest={issue:{number:910,title:imageChangeTitle,state:'open',html_url:'https://github.com/'+repository+'/issues/910',user:{login:owner,id:1},body:renameBody},sender:{login:owner,id:1}};
const renamed=applyImageRequest(imageRequest,[imageExample],[]);
assert.equal(applyImageChanges([imageExample],renamed)[0].title,'Titolo corretto');
assert.equal(photoKey(applyImageChanges([imageExample],renamed)[0]),imageTarget);
assert.equal(imageExample.title,'Titolo originale');
assert.throws(()=>applyImageRequest({...imageRequest,sender:{login:'other',id:2}},[imageExample],[]));
const removeRequest={...imageRequest,issue:{...imageRequest.issue,number:911,html_url:'https://github.com/'+repository+'/issues/911',body:imageChangeUrl({target:imageTarget,revision:910,operation:'delete'}).searchParams.get('body')}};
assert.equal(applyImageChanges([imageExample],applyImageRequest(removeRequest,[imageExample],renamed)).length,0);
assert.throws(()=>applyImageRequest({...removeRequest,issue:{...removeRequest.issue,body:imageChangeUrl({target:imageTarget,revision:0,operation:'delete'}).searchParams.get('body')}},[imageExample],renamed));
assert.equal(photoKey({file:'media/immagini/Foto%20bella.png'}),'foto:file:Foto%20bella.png');
console.log('Gestione immagini verificata.');

// Homepage e pagina Anni condividono le stesse schede, anche senza JavaScript.
const homeYearsHtml=readFileSync(new URL('index.html',publicPath),'utf8');
const yearsPageHtml=readFileSync(new URL('anni.html',publicPath),'utf8');
assert.ok(homeYearsHtml.includes('class="years-grid" id="home-collection-grid"'));
assert.deepEqual(homeYearsHtml.match(/<article class="year-tile">[\s\S]*?<\/article>/g),yearsPageHtml.match(/<article class="year-tile">[\s\S]*?<\/article>/g));
console.log('Schede annate uniformate.');


const {wordAtlas,yearMetrics}=await import('../public/assets/editorial-data.js');
assert.deepEqual(wordAtlas([{text:'mare mare'},{text:'mare'}]),[{word:'mare',count:2}]);
assert.equal(wordAtlas([{text:'singola'}]).length,0);
for(const y of ['2025','2026','2027']){
 const metrics=yearMetrics(combined,y);
 assert.equal(metrics.monthly.length,12);
 assert.equal(metrics.total,metrics.monthly.reduce((a,b)=>a+b,0));
}
assert.equal(yearMetrics([],2027).total,0);
for(const name of ['index','cerca','anni','2025','2026','2027','galleria','canzoni','wrapped']){
 const html=readFileSync(new URL(name+'.html',publicPath),'utf8');
 assert.match(html, /assets\/editorial\.css\?v=\d+/);
}
console.log('Edizione editoriale verificata.');

// La pagina Canzoni dispone di un lettore unico e di un catalogo accessibile.
const songPage = readFileSync(new URL('canzoni.html', publicPath), 'utf8');
for (const id of ['song-player', 'songs-results', 'song-search', 'song-toggle', 'song-continuous', 'song-surprise']) {
 assert.ok(songPage.includes('id="' + id + '"'));
}
assert.match(songPage, /assets\/songs\.css\?v=\d+/);
const songPlayerSource = readFileSync(new URL('assets/songs.js', publicPath), 'utf8');
assert.ok(songPlayerSource.includes('export function updateSongStudio'));
assert.ok(songPlayerSource.includes('export function filterSongStudio'));
console.log('Lettore Canzoni verificato.');

const editorialCss=readFileSync(new URL('assets/editorial.css',publicPath),'utf8');
assert.ok(editorialCss.includes('--editorial-type:var(--type)'));
assert.ok(!/Georgia|Times New Roman|--editorial-serif/.test(editorialCss));
console.log('Tipografia Roboto uniforme verificata.');

const {findImageQuote}=await import('../public/assets/gallery-matches.js');
const samples=[
 {id:'image-test',title:'Quando avevo i capelli',transcript:'Quando avevo i capelli, le femmine mi cadevano intorno!'},
 {id:'file:nuovo',title:'La tecnologia è incredibile'}
];
assert.equal(findImageQuote({id:'home-01'},combined)?.id,'cit-2025-001');
assert.equal(findImageQuote(samples[1],[{id:'one',text:'Faccio qualcosa completamente diverso'}]),null);
assert.ok(findImageQuote(samples[0],combined));
console.log('Associazione automatica immagini-citazioni verificata.');

const {sortMediaItems,uploadTime,uploadLabel}=await import('../public/assets/media-sort.js');
const mediaCases=[
 {title:'B',file:'b.mp3',uploadedAt:'2026-03-01T10:00:00Z'},
 {title:'A',file:'a.mp3',uploadedAt:null},
 {title:'C',file:'c.mp3',uploadedAt:'2026-01-01T10:00:00Z'}
];
assert.deepEqual(sortMediaItems(mediaCases,'recent').map(x=>x.title),['B','C','A']);
assert.deepEqual(sortMediaItems(mediaCases,'oldest').map(x=>x.title),['C','B','A']);
assert.deepEqual(sortMediaItems(mediaCases,'title').map(x=>x.title),['A','B','C']);
assert.deepEqual(sortMediaItems(mediaCases,'votes',item=>item.title==='C'?4:0).map(x=>x.title),['C','B','A']);
assert.equal(uploadTime(mediaCases[1]),null);
assert.ok(uploadLabel(mediaCases[0]));
const galleryPage=readFileSync(new URL('galleria.html',publicPath),'utf8');
assert.ok(galleryPage.includes('id="gallery-sort"'));
assert.ok(galleryPage.includes('id="image-quote-link"'));
assert.ok(galleryPage.includes('id="image-share"'));
assert.ok(songPage.includes('id="song-sort"'));
assert.ok(songPage.includes('id="song-share"'));
console.log('Ordinamento media e condivisione verificati.');
await import('./live-check.mjs');


// Festività: ricorrenza annuale, estremi inclusi e mezzanotte italiana.
const { seasonalGreeting } = await import('../public/assets/seasonal-banner.js');
for (const year of [2026, 2027, 2030, 2040]) {
  const greeting = (date) => seasonalGreeting(new Date(year + date));
  assert.equal(greeting('-12-07T22:59:59Z'), null);
  assert.equal(greeting('-12-07T23:00:00Z').kind, 'christmas');
  assert.equal(greeting('-12-25T10:00:00Z').title, 'Buon Natale!');
  assert.equal(greeting('-12-31T22:59:59Z').kind, 'christmas');
  assert.equal(greeting('-12-31T23:00:00Z').title, 'Buon Anno ' + (year + 1) + '!');
  assert.equal(greeting('-01-01T10:00:00Z').title, 'Buon Anno ' + year + '!');
  assert.equal(greeting('-01-06T22:59:59Z').kind, 'new-year');
  assert.equal(greeting('-01-06T23:00:00Z'), null);
  assert.equal(greeting('-07-01T10:00:00Z'), null);
}
console.log('Banner stagionali verificati: Natale, Capodanno, ricorrenza annuale e fuso italiano.');
