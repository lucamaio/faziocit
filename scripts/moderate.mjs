import { readFileSync, writeFileSync } from 'node:fs';
import { normalizeSearch, proposalTitle, readProposal, repository } from '../public/assets/proposal.js';

import { applyChanges } from '../public/assets/quote-changes.js';

const defaultPublic = new URL('../public/', import.meta.url);

export function applyProposal(issue, number, archive, community, changes = []) {
  if (issue.number !== number || issue.pull_request || issue.title !== proposalTitle) {
    throw new Error('Il numero non identifica una proposta di FazioCit.');
  }
  const source = `https://github.com/${repository}/issues/${number}`;
  if (issue.html_url !== source) throw new Error('La proposta appartiene a un altro repository.');
  if (community.some((record) => record.issue === number)) return { status: 'already-published', community };
  if (issue.state !== 'open') throw new Error('La proposta deve essere aperta.');

  const proposal = readProposal(issue.body);
  const normalized = normalizeSearch(proposal.text);
  const duplicate = applyChanges([...archive, ...community],changes).some((record) =>
    record.date === proposal.date && normalizeSearch(record.text) === normalized &&
    normalizeSearch(record.credit ?? '') === normalizeSearch(proposal.credit));
  if (duplicate) throw new Error('Una citazione con lo stesso testo, data e attribuzione è già nell’archivio.');

  const record = {
    id: `cit-proposta-${number}`, text: proposal.text, date: proposal.date, period: proposal.date.slice(0, 7),
    ...(proposal.credit ? { credit: proposal.credit } : {}),
    ...(proposal.note ? { note: proposal.note } : {}),
    issue: number, source,
  };
  return { status: 'added', community: [...community, record] };
}

if (process.argv[2]) {
  const [issueFile, rawNumber] = process.argv.slice(2);
  const number = Number(rawNumber);
  if (!/^\d+$/.test(rawNumber ?? '') || !Number.isSafeInteger(number) || number < 1) throw new Error('Numero di proposta non valido.');
  const load = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, defaultPublic), 'utf8'));
  const payload = JSON.parse(readFileSync(issueFile, 'utf8'));
  const issue = payload.issue ?? payload;
  const result = applyProposal(issue, number, load('archive'), load('community'), load('changes'));
  if (result.status === 'added') {
    writeFileSync(new URL('data/community.json', defaultPublic), JSON.stringify(result.community, null, 2) + '\n');
  }
  console.log(result.status);
}
