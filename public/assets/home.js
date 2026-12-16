import {homeData} from './home-data.js';
const get=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'UTC'});
const month=new Intl.DateTimeFormat('it-IT',{month:'long',timeZone:'UTC'});
const short=new Intl.DateTimeFormat('it-IT',{month:'short',timeZone:'UTC'});
const md=i=>new Date(Date.UTC(2026,i,1));
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function label(r){return [r.credit,r.date?fmt.format(new Date(r.date+'T00:00:00Z')):r.period?month.format(md(Number(r.period.slice(5))-1))+' '+r.period.slice(0,4):'Data non indicata'].filter(Boolean).join(' · ');}
function href(r){const y=r.period?.slice(0,4);return (/^(2025|2026|2027)$/.test(y)?y+'.html':'./')+'#'+encodeURIComponent(r.id);}
function show(prefix,r){get(prefix+'-quote').textContent=r.text;get(prefix+'-meta').textContent=label(r);get(prefix+'-link').href=href(r);}
export function setupHome(records){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=k=>parts.find(p=>p.type===k).value;
 const day=part('year')+'-'+part('month')+'-'+part('day'),d=homeData(records,day);
 get('home-total').textContent=d.total.toLocaleString('it-IT');get('home-periods').textContent=d.periodCount;get('home-years').textContent=d.yearCount;
 get('home-day').textContent=fmt.format(new Date(day+'T00:00:00Z'));
 if(d.daily){show('home-daily',d.daily);const copy=get('home-copy');copy.disabled=false;copy.onclick=async()=>{try{await navigator.clipboard.writeText('“'+d.daily.text+'” — '+label(d.daily));get('home-copy-status').textContent='Citazione copiata.';}catch{get('home-copy-status').textContent='Copia manualmente il testo della citazione.';}};}
 else{get('home-daily-quote').textContent='Nessuna citazione disponibile.';get('home-daily-meta').textContent='';get('home-copy').disabled=true;get('home-copy').onclick=null;}
 const shuffle=get('home-shuffle');let last=shuffle.dataset.last??null;
 if(d.ordered.length){shuffle.disabled=false;shuffle.onclick=()=>{const pool=d.ordered.length>1?d.ordered.filter(r=>r.id!==last):d.ordered;const r=pool[Math.floor(Math.random()*pool.length)];last=r.id;shuffle.dataset.last=last;show('home-random',r);get('home-random-link').hidden=false;};if(d.ordered.some(r=>r.id===last))show('home-random',d.ordered.find(r=>r.id===last));else{get('home-random-link').hidden=true;get('home-random-quote').textContent='Premi Mescola per scoprire una frase dall’archivio.';get('home-random-meta').textContent='';}}else{shuffle.disabled=true;shuffle.onclick=null;get('home-random-link').hidden=true;}
 if(d.anniversary.length){get('home-memory-heading').textContent='Accadde oggi.';show('home-memory',d.anniversary[0]);}
 else{const r=d.ordered.filter(r=>r.period?.slice(5)===day.slice(5,7)&&r.period.slice(0,4)<day.slice(0,4)).sort((a,b)=>(b.date??b.period).localeCompare(a.date??a.period))[0];if(r){get('home-memory-heading').textContent='In questo mese, negli anni passati.';show('home-memory',r);}else{get('home-memory-heading').textContent='Nessun anniversario oggi.';get('home-memory-quote').textContent='Non ci sono ancora ricordi di questa data negli anni passati.';get('home-memory-meta').textContent='';}}
 const year=get('home-year'),grid=get('home-month-grid');const previousYear=year.value;year.replaceChildren(...d.years.map(y=>new Option(y,y)));year.value=d.years.includes(previousYear)?previousYear:d.years.find(y=>d.monthly[y].some(Boolean))??d.years[0];year.disabled=false;
 function timeline(){const counts=d.monthly[year.value],max=Math.max(1,...counts),total=counts.reduce((s,n)=>s+n,0);get('home-timeline-note').textContent=total?total+' citazioni nel '+year.value+'. Seleziona un mese per consultarlo.':'Non ci sono ancora citazioni nel '+year.value+'.';
 grid.replaceChildren(...counts.map((n,i)=>{const btn=node('button','home-month');btn.type='button';btn.disabled=!n;btn.setAttribute('aria-label',month.format(md(i))+' '+year.value+': '+n+' citazioni');const bar=node('span','home-bar');bar.setAttribute('aria-hidden','true');bar.style.setProperty('--level',String(n/max));btn.append(node('span','',short.format(md(i))),node('strong','',String(n)),bar);btn.addEventListener('click',()=>{const y=get('year-filter'),m=get('month-filter'),q=get('quote-search');q.value='';const author=get('author-filter');if(author)author.value='';y.value=year.value;y.dispatchEvent(new Event('change'));m.value=String(i+1).padStart(2,'0');m.dispatchEvent(new Event('change'));get('archivio').scrollIntoView();q.focus({preventScroll:true});});return btn;}));}
 year.onchange=timeline;timeline();
 get('home-latest').replaceChildren(...(d.latest.length?d.latest.map(r=>{const a=node('a','home-latest-card');a.href=href(r);a.append(node('p','home-kicker',label(r)),node('blockquote','',r.text),node('span','home-inline','Leggi nell’archivio ↗'));return a;}):[node('p','','Nessuna citazione disponibile.')]));
}
