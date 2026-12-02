export function homeData(records,day){
 const ordered=[...records].sort((a,b)=>a.id.localeCompare(b.id));
 const dated=ordered.filter(r=>r.period);
 const years=[...new Set(['2025','2026','2027',...dated.map(r=>r.period.slice(0,4))])].sort((a,b)=>b.localeCompare(a));
 const monthly=Object.fromEntries(years.map(y=>[y,Array(12).fill(0)]));
 dated.forEach(r=>monthly[r.period.slice(0,4)][Number(r.period.slice(5))-1]++);
 const hash=[...day].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2166136261);
 return {ordered,years,monthly,total:records.length,periodCount:new Set(dated.map(r=>r.period)).size,yearCount:years.filter(y=>monthly[y].some(Boolean)).length,daily:ordered.length?ordered[hash%ordered.length]:null,anniversary:dated.filter(r=>r.date?.slice(5)===day.slice(5)&&r.date<day).sort((a,b)=>b.date.localeCompare(a.date)),latest:[...dated].sort((a,b)=>b.period.localeCompare(a.period)||(b.date??'').localeCompare(a.date??'')||a.id.localeCompare(b.id)).slice(0,3)};
}
