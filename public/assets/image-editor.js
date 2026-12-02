import {imageChangeUrl,photoKey} from './image-changes.js';
export function createImageEditor(){
 const dialog=document.createElement('dialog');dialog.id='image-editor';dialog.setAttribute('aria-labelledby','image-editor-title');
 dialog.innerHTML='<div class="dialog-header"><h2 id="image-editor-title">Gestisci immagine</h2><button class="close-button" type="button" aria-label="Chiudi">×</button></div><p class="dialog-description">Le modifiche vengono pubblicate soltanto se confermate con l’account GitHub proprietario.</p><form><label class="image-rename-field">Titolo<input name="title" maxlength="160" required lang="it" spellcheck="true"></label><div class="image-delete-field" hidden><p>Rimuovi dalla Galleria questa immagine? Il file originale resta nel repository.</p><p class="image-delete-name"></p><label class="quote-delete-check"><input name="confirm" type="checkbox"> Confermo la rimozione</label></div><p class="form-error" role="alert" hidden></p><button class="button button-dark" type="submit">Continua su GitHub</button></form>';
 document.body.append(dialog);
 const form=dialog.querySelector('form'),title=form.elements.title,confirm=form.elements.confirm,renameField=dialog.querySelector('.image-rename-field'),deleteField=dialog.querySelector('.image-delete-field'),error=dialog.querySelector('.form-error'),submit=form.querySelector('button[type="submit"]');
 let record,operation,opener;
 dialog.querySelector('.close-button').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(opener?.isConnected&&opener.getClientRects().length)opener.focus();else document.getElementById('gallery-search')?.focus();});
 form.addEventListener('submit',event=>{
  event.preventDefault();error.hidden=true;
  try{
   if(operation==='delete'&&!confirm.checked)throw Error('Conferma la rimozione.');
   const payload={target:photoKey(record),revision:record.revision??0,operation};
   if(operation==='rename')payload.title=title.value;
   location.assign(imageChangeUrl(payload));
  }catch(e){error.textContent=e.message;error.hidden=false;}
 });
 return {open(r,op,trigger){
  record=r;operation=op;opener=trigger;const deleting=op==='delete';
  dialog.querySelector('h2').textContent=deleting?'Elimina immagine':'Modifica titolo';
  renameField.hidden=deleting;title.disabled=deleting;title.required=!deleting;title.value=r.title;
  deleteField.hidden=!deleting;confirm.disabled=!deleting;confirm.required=deleting;confirm.checked=false;
  deleteField.querySelector('.image-delete-name').textContent=r.title;
  error.hidden=true;submit.textContent=deleting?'Elimina tramite GitHub':'Salva tramite GitHub';
  dialog.showModal();(deleting?confirm:title).focus();if(!deleting)title.select();
 }};
}
