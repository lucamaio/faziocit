import {shareContent} from './share.js?v=1';
import {photoVote} from './vote.js?v=2';
export function imageSource(record){return record.file??`assets/gallery/${record.id}.webp`;}

export function imageFilename(record){const raw=imageSource(record).split('/').at(-1);try{return decodeURIComponent(raw);}catch{return raw;}}

export function nextPhotoIndex(index,delta,length){return Math.max(0,Math.min(length-1,index+delta));}

export function createGalleryViewer(dialog,manage){
 const get=id=>document.getElementById(id);
 const viewer=get('photo-viewer'),image=get('gallery-image'),title=get('image-title'),transcript=get('image-transcript');
 const prev=get('image-prev'),next=get('image-next'),counter=get('image-position');
 const fullscreen=get('image-fullscreen'),fullLabel=get('image-fullscreen-label'),download=get('image-download'),close=get('image-close'),feedback=get('image-feedback');
 const related=get('image-quote-link'),share=get('image-share');
 let items=[],index=0,opener=null,fallback=false;
 function active(){return document.fullscreenElement===viewer||fallback;}
 function syncFullscreen(){fullscreen.setAttribute('aria-pressed',String(active()));fullLabel.textContent=active()?'Esci da schermo intero':'Schermo intero';}
 function render(){
   const record=items[index];if(!record)return;
   title.textContent=record.title;image.alt=record.title;feedback.textContent='';image.src=imageSource(record);
   transcript.textContent=record.transcript??'';transcript.hidden=!record.transcript;
   download.href=imageSource(record);download.download=imageFilename(record);
   if(related){
     related.hidden=!record.relatedQuote;
     if(record.relatedQuote){
       related.href='cerca.html#'+encodeURIComponent(record.relatedQuote.id);
       related.title=record.relatedQuote.text;
     }
   }
   counter.textContent=(index+1)+' / '+items.length;
   prev.disabled=index===0;next.disabled=index===items.length-1;
   viewer.scrollTop=0;
 }
 function move(delta){const target=nextPhotoIndex(index,delta,items.length);if(target!==index){index=target;render();}}
 async function exitFullscreen(){
   if(document.fullscreenElement===viewer){try{await document.exitFullscreen();}catch{}}
   fallback=false;dialog.classList.remove('photo-immersive');syncFullscreen();
 }
 async function toggleFullscreen(){
   if(active()){await exitFullscreen();return;}
   if(viewer.requestFullscreen&&document.fullscreenEnabled){try{await viewer.requestFullscreen();syncFullscreen();return;}catch{}}
   fallback=true;dialog.classList.add('photo-immersive');syncFullscreen();
 }
 share?.addEventListener('click',()=>{
   const record=items[index];if(!record)return;
   shareContent({title:record.title+' · FazioCit',url:'galleria.html#'+encodeURIComponent(photoVote(record))},share);
 });
 prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
 fullscreen.addEventListener('click',toggleFullscreen);
 for(const [id,operation] of [['image-rename','rename'],['image-remove','delete']]){
  get(id).addEventListener('click',async()=>{const record=items[index];if(!record)return;await exitFullscreen();dialog.close();manage(record,operation,opener);});
 }
 close.addEventListener('click',async()=>{await exitFullscreen();dialog.close();});
 dialog.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
   if(e.key==='Escape'&&fallback){e.preventDefault();exitFullscreen();}
 });
 dialog.addEventListener('cancel',e=>{if(active()){e.preventDefault();exitFullscreen();}});
 dialog.addEventListener('close',()=>{exitFullscreen();if(opener?.isConnected)opener.focus();else get('gallery-search')?.focus();});
 document.addEventListener('fullscreenchange',syncFullscreen);
 image.addEventListener('error',()=>{feedback.textContent='Immagine non disponibile.';});
 image.addEventListener('load',()=>{feedback.textContent='';});
 return {open(records,selected,trigger){items=[...records];index=items.indexOf(selected);if(index<0)return;opener=trigger;render();syncFullscreen();if(!dialog.open)dialog.showModal();close.focus();}};
}
