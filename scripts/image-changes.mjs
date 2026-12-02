import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {repository} from '../public/assets/proposal.js';
import {imageChangeTitle,readImageChange,applyImageChanges,photoKey} from '../public/assets/image-changes.js';
export function applyImageRequest(event,records,changes){
 const issue=event.issue,owner=repository.split('/')[0];
 if(issue?.title!==imageChangeTitle||issue.state!=='open'||issue.pull_request||issue.user?.login!==owner||event.sender?.login!==owner||!Number.isSafeInteger(issue.user?.id)||issue.user.id<1||issue.user.id!==event.sender?.id||!Number.isSafeInteger(issue.number)||issue.number<1||issue.html_url!=='https://github.com/'+repository+'/issues/'+issue.number)throw Error('Solo il proprietario può gestire le immagini.');
 if(changes.some(c=>c.issue===issue.number))return changes;
 const request=readImageChange(issue.body),record=applyImageChanges(records,changes).find(r=>photoKey(r)===request.target);
 if(!record)throw Error('Immagine non disponibile.');
 if((record.revision??0)!==request.revision)throw Error('Immagine già modificata. Ricarica la Galleria.');
 return [...changes,{...request,issue:issue.number}];
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const root=new URL('../public/data/',import.meta.url);
 const read=name=>JSON.parse(readFileSync(new URL(name+'.json',root),'utf8'));
 const changes=read('image-changes');
 const result=applyImageRequest(JSON.parse(readFileSync(process.argv[2],'utf8')),[...read('media').images,...read('gallery')],changes);
 if(result!==changes)writeFileSync(new URL('image-changes.json',root),JSON.stringify(result,null,2)+'\n');
}
