import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {readChange,changeTitle,applyChanges} from '../public/assets/quote-changes.js';
import {repository} from '../public/assets/proposal.js';

export function applyChangeRequest(event,records,changes){
 const issue=event.issue, owner=repository.split('/')[0];
 if(issue?.title!==changeTitle||issue.state!=='open'||issue.pull_request||issue.user?.login!==owner||event.sender?.login!==owner||issue.user?.id!==event.sender?.id||!Number.isSafeInteger(issue.number)||issue.number<1||issue.html_url!=='https://github.com/'+repository+'/issues/'+issue.number)throw Error('Solo il proprietario può modificare o eliminare citazioni.');
 if(changes.some(c=>c.issue===issue.number))return changes;
 const request=readChange(issue.body),current=applyChanges(records,changes).find(r=>r.id===request.id);
 if(!current)throw Error('Citazione non disponibile.');
 if((current.revision??0)!==request.revision)throw Error('La citazione è cambiata. Ricarica il sito e riprova.');
 return [...changes,{...request,issue:issue.number}];
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const root=new URL('../public/data/',import.meta.url);
 const read=name=>JSON.parse(readFileSync(new URL(name+'.json',root),'utf8'));
 const changes=read('changes'),event=JSON.parse(readFileSync(process.argv[2],'utf8'));
 const result=applyChangeRequest(event,[...read('archive'),...read('community')],changes);
 if(result!==changes)writeFileSync(new URL('changes.json',root),JSON.stringify(result,null,2)+'\n');
}
