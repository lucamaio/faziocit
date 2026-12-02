// Riepilogo deterministico, senza dati o voti inventati.
export function buildWrapped(records, year, counts=null) {
 const editorial={'2025':['cit-2025-001','cit-2025-023','cit-2025-055','cit-2026-031','cit-2025-071'],'2026':['cit-2026-069','cit-2026-027','cit-2026-006','cit-2026-105','cit-2026-114']};
 const entries=records.filter(r=>r.period?.slice(0,4)===String(year));
 const monthly=Array(12).fill(0);
 const score=r=>{const n=counts?.['citazione:'+r.id];return Number.isSafeInteger(n)&&n>0?n:0;};
 entries.forEach(r=>monthly[Number(r.period.slice(5))-1]++);
 const selected=[],seen=new Set(),byId=new Map(entries.map(r=>[r.id,r]));
 const add=(r,kind)=>{if(r&&!seen.has(r.id)&&selected.length<5){seen.add(r.id);selected.push({record:r,kind,votes:score(r)});}};
 entries.filter(r=>score(r)>0).sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).forEach(r=>add(r,'voted'));
 (editorial[year]??[]).forEach(id=>add(byId.get(id),'editorial'));
 entries.filter(r=>r.feature).sort((a,b)=>a.id.localeCompare(b.id)).forEach(r=>add(r,'editorial'));
 const ordered=[...entries].sort((a,b)=>a.period.localeCompare(b.period)||a.id.localeCompare(b.id));
 const represented=new Set(selected.map(s=>s.record.period));
 ordered.forEach(r=>{if(!represented.has(r.period)&&selected.length<5){add(r,'archive');represented.add(r.period);}});
 ordered.forEach(r=>add(r,'archive'));
 return {total:entries.length,monthly,activeMonths:monthly.filter(Boolean).length,totalVotes:entries.reduce((n,r)=>n+score(r),0),countsAvailable:counts!==null,selected};
}
