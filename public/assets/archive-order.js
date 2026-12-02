export function chronological(a,b){
 if(!a.period||!b.period)return (a.period?-1:b.period?1:0)||a.id.localeCompare(b.id);
 return a.period.localeCompare(b.period)||(a.date??a.period).localeCompare(b.date??b.period)||a.id.localeCompare(b.id);
}

export function availableYears(records){
 const years=new Set(['2025','2026','2027']);
 for(const r of records)if(r.period)years.add(r.period.slice(0,4));
 return [...years].sort();
}

export function yearHref(year){
 return /^(2025|2026|2027)$/.test(year)?year+'.html':'cerca.html?anno='+encodeURIComponent(year);
}
