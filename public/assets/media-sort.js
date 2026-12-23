// Sort by first Git commit introducing each media file; undated entries stay last.
const titles = new Intl.Collator('it',{numeric:true,sensitivity:'base'});
export function uploadTime(item) {
 const ms=typeof item?.uploadedAt==='string'?Date.parse(item.uploadedAt):NaN;
 return Number.isFinite(ms)?ms:null;
}
export function uploadLabel(item) {
 const time=uploadTime(item);
 return time===null?null:new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeZone:'Europe/Rome'}).format(new Date(time));
}
export function sortMediaItems(items,mode='recent',votes=()=>0){
 return [...items].sort((a,b)=>{
  const fallback=()=>titles.compare(a.title??'',b.title??'')||(a.file??a.id??'').localeCompare(b.file??b.id??'');
  if(mode==='title')return fallback();
  if(mode==='title-desc')return titles.compare(b.title??'',a.title??'')||(a.file??a.id??'').localeCompare(b.file??b.id??'');
  if(mode==='votes'){const delta=votes(b)-votes(a);if(delta)return delta;}
  const at=uploadTime(a),bt=uploadTime(b);
  if(at===null&&bt!==null)return 1;if(bt===null&&at!==null)return -1;
  if(at!==null&&bt!==null&&at!==bt)return mode==='oldest'?at-bt:bt-at;
  return fallback();
 });
}