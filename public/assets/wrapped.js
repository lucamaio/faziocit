import { subscribePublished } from './live-updates.js';
import { buildWrapped } from './wrapped-data.js';
import { applyChanges } from './quote-changes.js';
import { voteCountsUrl, quoteVote, voteUrl } from './vote.js?v=2';

const get=id=>document.getElementById(id);
const yearInput=get('wrapped-year');
const player=get('wrapped-player');
const slide=get('wrapped-slide');
const status=get('wrapped-status');
const prev=get('wrapped-prev');
const next=get('wrapped-next');
const share=get('wrapped-share');
const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat('it-IT',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,i,1))));
let records=[], counts=null, slides=[], current=0;
function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}
function link(text,href,cls='button button-quiet'){
  const el=node('a',cls,text);el.href=href;return el;
}
async function json(url){
  const res=await fetch(url,{cache:'no-store'});
  if(!res.ok)throw Error('Risorsa non disponibile');
  return res.json();
}
function quoteHref(r){
  const y=r.period.slice(0,4);
  return (/^(2025|2026|2027)$/.test(y)?y+'.html':'./')+'#'+encodeURIComponent(r.id);
}
function summaryList(items){
  const list=node('ol','wrapped-summary-list');
  items.forEach((q,i)=>{
    const row=node('li','wrapped-summary-row');
    const rank=node('span','wrapped-summary-rank',String(i+1).padStart(2,'0'));rank.setAttribute('aria-hidden','true');
    const content=node('div','wrapped-summary-content');
    content.append(link(q.record.text,quoteHref(q.record),'wrapped-summary-quote'));
    const reason=q.kind==='voted'?q.votes+(q.votes===1?' voto':' voti'):q.kind==='editorial'?'Selezione editoriale':'Dall’archivio';
    content.append(node('p','wrapped-summary-meta',reason+(q.record.credit?' · '+q.record.credit:'')));
    row.append(rank,content);list.append(row);
  });
  return list;
}
function render(){
  const item=slides[current];
  slide.dataset.theme=item.theme;
  slide.classList.toggle('wrapped-summary-slide',Boolean(item.summary));
  const inner=node('div','wrapped-slide-inner');
  inner.append(node('p','wrapped-kicker',item.kicker));
  inner.append(node('h2','wrapped-heading',item.heading));
  if(item.big!==undefined)inner.append(node('p','wrapped-number',String(item.big)));
  if(item.quote){
    const r=item.quote.record;
    inner.append(node('blockquote','wrapped-quote',r.text));
    const date=r.date?new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.date+'T00:00:00Z')):months[Number(r.period.slice(5))-1]+' '+r.period.slice(0,4);
    inner.append(node('p','wrapped-meta',[r.credit,date].filter(Boolean).join(' · ')));
    if(r.note)inner.append(node('p','wrapped-note',r.note));
    const actions=node('div','wrapped-actions');
    const y=r.period.slice(0,4);
    actions.append(link('Apri citazione',/^(2025|2026|2027)$/.test(y)?y+'.html#'+encodeURIComponent(r.id):'./#'+encodeURIComponent(r.id)));
    const vote=link('Vota ♡',voteUrl(quoteVote(r)));vote.target='_blank';vote.rel='noopener';actions.append(vote);
    inner.append(actions);
  }
  if(item.monthly){const chart=node('div','wrapped-month-chart');const max=Math.max(1,...item.monthly);item.monthly.forEach((n,i)=>{const cell=node('div','wrapped-month-cell'),track=node('span','wrapped-month-track'),bar=node('span','wrapped-month-fill');bar.style.height=(n/max*100)+'%';track.append(bar);cell.append(node('strong','',String(n)),track,node('span','',months[i].slice(0,3)));chart.append(cell);});inner.append(chart);}
  if(item.summary){
    inner.append(summaryList(item.summary));
    const actions=node('div','wrapped-actions');
    const replay=node('button','button button-quiet','Ricomincia ↺');replay.type='button';replay.addEventListener('click',()=>{current=0;render();next.focus();});
    actions.append(replay);
    if(item.action)actions.append(link(item.action.text,item.action.href));
    inner.append(actions);
  }
  if(item.text)inner.append(node('p','wrapped-note',item.text));
  if(item.action&&!item.summary)inner.append(link(item.action.text,item.action.href));
  slide.replaceChildren(inner);
  slide.scrollTop=0;
  const progress=get('wrapped-progress');
  progress.replaceChildren(...slides.map((_,i)=>node('span',i<=current?'is-seen':'')));
  prev.disabled=current===0;next.disabled=current===slides.length-1;
  get('wrapped-position').textContent=(current+1)+' / '+slides.length;
}
function chooseYear(preserve = false){
  const previous = current;
  const year=yearInput.value;
  const report=buildWrapped(records,year,counts);
  const url=new URL(location.href);url.searchParams.set('anno',year);history.replaceState(null,'',url);
  const archive=/^(2025|2026|2027)$/.test(year)?year+'.html':'./#archivio';
  const dateYear=Number(new Intl.DateTimeFormat('it-IT',{year:'numeric',timeZone:'Europe/Rome'}).format(new Date()));
  current=0;
  get('wrapped-player-year').textContent='FazioCit / '+year;
  get('wrapped-summary-jump').hidden=!report.selected.length;
  if(!report.total){
    slides=[{theme:'violet',kicker:'FazioCit Wrapped '+year,heading:'La storia deve ancora iniziare.',big:year,text:'Non ci sono ancora citazioni per questo anno. Il Wrapped si popolerà automaticamente con le nuove pubblicazioni.',action:{text:'Vai alla raccolta',href:archive}}];
  }else{
    const max=Math.max(...report.monthly);
    const topMonths=months.filter((_,i)=>report.monthly[i]===max).join(', ');
    slides=[
      {theme:'rose',kicker:'FazioCit Wrapped / '+year,heading:'Un anno da ricordare.',big:year,text:Number(year)>=dateYear?'Riepilogo provvisorio, aggiornato con le pubblicazioni.':'Rivivi le battute che hanno segnato l’anno.'},
      {theme:'lime',kicker:'I numeri dell’anno',heading:'Citazioni in archivio',big:report.total,text:report.activeMonths+' mesi con almeno una citazione. '+(report.countsAvailable?report.totalVotes+' voti pubblici sulle citazioni dell’anno.':'Conteggi dei voti momentaneamente non disponibili.')},
      {theme:'violet',kicker:'Il calendario delle risate',heading:topMonths,big:max,text:'Citazioni nel mese più ricco (o in ciascuno dei mesi a pari merito).'},
      {theme:'violet',kicker:'Il ritmo dell’anno',heading:'Dodici mesi di citazioni.',monthly:report.monthly,text:'Numero di citazioni per mese.'},
      ...report.selected.map((q,i)=>({theme:['night','rose','violet','lime','night'][i],kicker:q.kind==='voted'?'Tra le più votate':q.kind==='editorial'?'Selezione editoriale':'Dall’archivio',heading:q.kind==='voted'?q.votes+(q.votes===1?' voto':' voti'):'Una citazione da ricordare',quote:q})),
      {theme:'night',kicker:'Il meglio del '+year,heading:'Top '+report.selected.length+' citazioni',summary:report.selected,action:{text:'Apri l’archivio',href:archive}}
    ];
  }
  status.textContent=counts===null?'Riepilogo disponibile; voti non recuperati. Nessuna classifica inventata.':'';
  player.hidden=false;
  if (preserve === true) current = Math.min(previous, slides.length - 1);
  render();
}
function move(delta){const target=current+delta;if(target>=0&&target<slides.length){current=target;render();}}
prev.addEventListener('click',()=>move(-1));
next.addEventListener('click',()=>move(1));
player.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();move(e.key==='ArrowRight'?1:-1);});
yearInput.addEventListener('change',chooseYear);
get('wrapped-summary-jump').addEventListener('click',()=>{const i=slides.findIndex(s=>s.summary);if(i>=0){current=i;render();}});
const fullscreen=get('wrapped-fullscreen');
const fullscreenDialog=get('wrapped-fullscreen-dialog');
const playerHome=player.parentNode;
const playerNext=player.nextSibling;
function syncFullscreen(){
  const active=document.fullscreenElement===player||fullscreenDialog.open;
  fullscreen.setAttribute('aria-pressed',String(active));
  get('wrapped-fullscreen-label').textContent=active?'Esci da schermo intero':'Schermo intero';
}
fullscreen.addEventListener('click',async()=>{
  if(fullscreenDialog.open){fullscreenDialog.close();return;}
  if(document.fullscreenElement===player){await document.exitFullscreen().catch(()=>{});return;}
  if(player.requestFullscreen&&document.fullscreenEnabled){
    try{await player.requestFullscreen();syncFullscreen();return;}catch{}
  }
  fullscreenDialog.append(player);
  try{fullscreenDialog.showModal();syncFullscreen();fullscreen.focus();}
  catch{playerHome.insertBefore(player,playerNext);syncFullscreen();}
});
document.addEventListener('fullscreenchange',syncFullscreen);
fullscreenDialog.addEventListener('close',()=>{playerHome.insertBefore(player,playerNext);syncFullscreen();fullscreen.focus();});
share.addEventListener('click',async()=>{
  const url=new URL(location.href);url.searchParams.set('anno',yearInput.value);url.hash='';
  const feedback=get('wrapped-share-status');
  try{
    if(navigator.share){await navigator.share({title:'FazioCit Wrapped '+yearInput.value,url:url.href});feedback.textContent='';}
    else if(navigator.clipboard){await navigator.clipboard.writeText(url.href);feedback.textContent='Link copiato.';}
    else throw Error('Condivisione non disponibile');
  }catch(e){if(e.name!=='AbortError'){feedback.replaceChildren(node('span','','Link da condividere: '),link(url.href,url.href,'hero-link'));}}
});
let archiveSignature;
const votes = json(voteCountsUrl+'?v='+Math.floor(Date.now()/15000)).then(v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null).catch(()=>null);
subscribePublished(data => {
  const next = JSON.stringify([data.archive, data.community, data.changes]);
  if (next === archiveSignature) return;
  const initialized = archiveSignature !== undefined;
  archiveSignature = next;
  records = applyChanges([...data.archive, ...data.community], data.changes);
  const years = [...new Set(['2025','2026','2027',...records.map(r=>r.period?.slice(0,4)).filter(Boolean)])].sort((a,b)=>b.localeCompare(a));
  const preferred = initialized ? yearInput.value : new URLSearchParams(location.search).get('anno');
  yearInput.replaceChildren(...years.map(y=>new Option(y,y)));
  yearInput.value = years.includes(preferred) ? preferred : years.find(y=>records.some(r=>r.period?.startsWith(y+'-'))) ?? years[0];
  yearInput.disabled = false;
  share.disabled = false;
  chooseYear(initialized);
}, () => {status.textContent='Caricamento non riuscito. Riprovo automaticamente…';});
votes.then(value => {
  counts = value;
  if (archiveSignature !== undefined) chooseYear(true);
});
