import {homeData} from './home-data.js';
import {shareContent} from './share.js?v=1';
const weekdays=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
const w=new Intl.DateTimeFormat('it-IT',{weekday:'long',timeZone:'UTC'});
const m=new Intl.DateTimeFormat('it-IT',{month:'long',timeZone:'UTC'});
const full=new Intl.DateTimeFormat('it-IT',{dateStyle:'full',timeZone:'UTC'});
const ONE_DAY=86400000;let cancelClock=null,isExporting=false;
export function quoteForDate(records,year,month,day){
 const date=new Date(Date.UTC(year,month,day)),iso=date.toISOString().slice(0,10);
 return {date,iso,quote:homeData(records,iso).daily};
}
function romeToday(){
 const parts=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'numeric',day:'numeric',timeZone:'Europe/Rome'}).formatToParts(new Date());
 const get=type=>Number(parts.find(p=>p.type===type).value);
 return new Date(Date.UTC(get('year'),get('month')-1,get('day')));
}
function key(date){return date.toISOString().slice(0,10);}
function days(year,month){return new Date(Date.UTC(year,month+1,0)).getUTCDate();}
function valid(date){return date.getUTCFullYear()>=1900&&date.getUTCFullYear()<=2100;}
export function setupCalendar(records){
 const el=id=>document.getElementById('calendar-'+id);
 if(cancelClock){cancelClock();cancelClock=null;}
 if(!records?.length){el('status').hidden=false;el('status').textContent='Non ci sono ancora citazioni disponibili.';el('content').hidden=true;return;}
 const parse=text=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text||''))return null;
  const d=new Date(text+'T00:00:00Z');return Number.isNaN(d.valueOf())||key(d)!==text||!valid(d)?null:d;
 };
 let today=romeToday(),selected=parse(el('date').dateTime)||parse(new URLSearchParams(location.search).get('data'))||today;
 if(!valid(selected))selected=new Date(Date.UTC(2026,0,1));
 const monthSelect=el('month'),yearInput=el('year'),grid=el('days');
 monthSelect.replaceChildren(...Array.from({length:12},(_,i)=>new Option(m.format(new Date(Date.UTC(2026,i,1))),String(i))));
 function sheet(){
  const y=selected.getUTCFullYear(),mm=selected.getUTCMonth(),d=selected.getUTCDate(),item=quoteForDate(records,y,mm,d);
  el('date').dateTime=item.iso;el('date').textContent=full.format(selected);
  el('weekday').textContent=w.format(selected);el('month-name').textContent=m.format(selected);
  el('year-name').textContent=String(y);el('big-day').textContent=String(d);el('year-stamp').textContent=String(y);
  el('quote').textContent=item.quote.text;
  el('sheet').dataset.length=item.quote.text.length>360?'very-long':item.quote.text.length>210?'long':'regular';
  el('credit').hidden=!item.quote.credit;el('credit').textContent=item.quote.credit?'— '+item.quote.credit:'';
  el('note').hidden=!item.quote.note;el('note').textContent=item.quote.note||'';
  el('link').href='cerca.html#'+encodeURIComponent(item.quote.id);
  monthSelect.value=String(mm);yearInput.value=String(y);
  el('prev').disabled=y===1900&&mm===0&&d===1;el('next').disabled=y===2100&&mm===11&&d===31;
  const url=new URL(location.href);url.searchParams.set('data',item.iso);history.replaceState(null,'',url.pathname+url.search+url.hash);
 }
 function gridMonth(){
  const y=selected.getUTCFullYear(),mm=selected.getUTCMonth(),offset=(new Date(Date.UTC(y,mm,1)).getUTCDay()+6)%7;
  const cells=weekdays.map(name=>{const span=document.createElement('span');span.textContent=name;span.setAttribute('aria-hidden','true');return span;});
  for(let d=1;d<=days(y,mm);d++){
   const button=document.createElement('button');button.type='button';button.textContent=String(d);button.dataset.day=String(d);
   button.setAttribute('aria-label',full.format(new Date(Date.UTC(y,mm,d))));
   if(d===1)button.style.gridColumnStart=String(offset+1);
   if(key(new Date(Date.UTC(y,mm,d)))===key(today))button.setAttribute('aria-current','date');
   button.addEventListener('click',()=>pick(new Date(Date.UTC(y,mm,d))));cells.push(button);
  }grid.replaceChildren(...cells);
 }
 function highlight(){for(const b of grid.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.day)===selected.getUTCDate()));}
 function pick(d){if(!valid(d))return;const change=d.getUTCMonth()!==selected.getUTCMonth()||d.getUTCFullYear()!==selected.getUTCFullYear();selected=d;if(change)gridMonth();sheet();highlight();}
 monthSelect.onchange=()=>{const mm=Number(monthSelect.value);pick(new Date(Date.UTC(selected.getUTCFullYear(),mm,Math.min(selected.getUTCDate(),days(selected.getUTCFullYear(),mm)))));};
 yearInput.onchange=()=>{const y=Number(yearInput.value);if(!Number.isInteger(y)||y<1900||y>2100){yearInput.value=String(selected.getUTCFullYear());return;}const mm=selected.getUTCMonth();pick(new Date(Date.UTC(y,mm,Math.min(selected.getUTCDate(),days(y,mm)))));};
 el('today').onclick=()=>{today=romeToday();pick(today);};
 el('prev').onclick=()=>pick(new Date(selected.getTime()-ONE_DAY));
 el('next').onclick=()=>pick(new Date(selected.getTime()+ONE_DAY));
 el('share').onclick=()=>{
  const entry=quoteForDate(records,selected.getUTCFullYear(),selected.getUTCMonth(),selected.getUTCDate());
  const url=new URL('calendario.html',location.href);url.searchParams.set('data',entry.iso);
  shareContent({title:'FazioCit · '+full.format(selected),text:entry.quote.text,url:url.href},el('share'));
 };
 el('export').onclick=async()=>{
  if(isExporting)return;isExporting=true;el('export').disabled=true;const feedback=el('export-status');feedback.textContent='Preparazione del PDF…';
  try{
   const range=el('export-range').value,y=selected.getUTCFullYear(),mm=selected.getUTCMonth(),entries=[];
   const add=(year,month,day)=>entries.push(quoteForDate(records,year,month,day));
   if(range==='day')add(y,mm,selected.getUTCDate());
   else if(range==='month'){for(let d=1;d<=days(y,mm);d++)add(y,mm,d);}
   else{for(let month=0;month<12;month++)for(let d=1;d<=days(y,month);d++)add(y,month,d);}
   const suffix=range==='day'?key(selected):range==='month'?y+'-'+String(mm+1).padStart(2,'0'):String(y);
   const {downloadCalendarPdf}=await import('./calendar-pdf.js?v=1');
   await downloadCalendarPdf(entries,'FazioCit-calendario-'+suffix+'.pdf');
   feedback.textContent='PDF creato: '+entries.length+(entries.length===1?' pagina.':' pagine.');
  }catch(error){console.error(error);feedback.textContent='Non è stato possibile generare il PDF.';}
  finally{isExporting=false;el('export').disabled=false;}
 };
 let previousToday=today;
 const clock=setInterval(()=>{if(document.hidden)return;const now=romeToday();if(key(now)!==key(previousToday)){const following=key(selected)===key(previousToday);previousToday=now;today=now;if(following&&valid(now))pick(now);else gridMonth();}},60000);
 cancelClock=()=>clearInterval(clock);
 gridMonth();sheet();highlight();el('content').hidden=false;el('status').hidden=true;
}