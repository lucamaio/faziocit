import { repository } from './proposal.js';

export const voteTitle = 'Voto per FazioCit';
export const voteCountsUrl = `https://raw.githubusercontent.com/${repository}/refs/heads/main/votes/counts.json`;
export const quoteVote = (record) => `citazione:${record.id}`;
export const photoVote = (record) => `foto:${record.id ?? `file:${record.file.split('/').at(-1)}`}`;

export function voteUrl(target) {
  const isQuote = target.startsWith('citazione:');
  const origin = 'https://lucamaio.github.io/faziocit/';
  const content = isQuote ? `${origin}#${target.slice('citazione:'.length)}` : `${origin}galleria.html#${encodeURIComponent(target)}`;
  const url = new URL(`https://github.com/${repository}/issues/new`);
  url.searchParams.set('title', voteTitle);
  url.searchParams.set('body', `Voto per [${isQuote ? 'questa citazione' : 'questa foto'} di FazioCit](<${content}>).\n\n<!-- faziocit-vote-v1 ${target} -->`);
  return url;
}
