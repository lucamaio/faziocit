import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { photoVote, quoteVote, voteTitle } from '../public/assets/vote.js';
import { applyChanges } from '../public/assets/quote-changes.js';
import { applyImageChanges } from '../public/assets/image-changes.js';

export function applyVote(event, targets, ledger) {
  const issue = event.issue;
  const voterId = issue?.user?.id;
  if (issue?.title !== voteTitle || issue.state !== 'open' || issue.user?.type !== 'User' ||
      !Number.isSafeInteger(voterId) || voterId < 1 || event.sender?.id !== voterId ||
      !Number.isSafeInteger(issue.number) || issue.number < 1) return 'invalid';

  if (ledger.some((vote) => vote.issue === issue.number)) return 'recorded';
  const target = typeof issue.body === 'string' && /(?:^|\n)<!-- faziocit-vote-v1 ([^\r\n]+) -->\s*$/.exec(issue.body)?.[1];
  if (!targets.has(target)) return 'invalid';

  const voter = createHash('sha256').update(`faziocit-vote:${voterId}`).digest('hex');
  if (ledger.some((vote) => vote.target === target && vote.voter === voter)) return 'duplicate';
  ledger.push({ target, voter, issue: issue.number });
  return 'added';
}

export function countVotes(ledger) {
  const counts = Object.create(null);
  for (const { target } of ledger) counts[target] = (counts[target] ?? 0) + 1;
  return counts;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const root = new URL('../', import.meta.url);
  const read = (file) => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
  const save = (file, value) => writeFileSync(new URL(file, root), `${JSON.stringify(value, null, 2)}\n`);
  const quotes = applyChanges([...read('public/data/archive.json'), ...read('public/data/community.json')],read('public/data/changes.json'));
  const photos = applyImageChanges([...read('public/data/gallery.json'), ...read('public/data/media.json').images],read('public/data/image-changes.json'));
  const targets = new Set([...quotes.map(quoteVote), ...photos.map(photoVote)]);
  const ledger = read('votes/ledger.json');
  const event = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const status = applyVote(event, targets, ledger);
  if (status === 'added') {
    save('votes/ledger.json', ledger);
    save('votes/counts.json', countVotes(ledger));
  }
  console.log(status);
}
