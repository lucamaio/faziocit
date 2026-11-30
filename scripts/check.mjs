import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { validDate, cleanProposal, proposalTitle, proposalUrl, readProposal, repository } from '../public/assets/proposal.mjs';
import { applyProposal } from './moderate.mjs';

const publicPath = new URL('../public/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, publicPath), 'utf8'));
const archive = read('archive');
const community = read('community');
const gallery = read('gallery');
const sourceCounts = new Map();

assert.equal(archive.length, 243);
assert.equal(archive.filter((entry) => entry.date).length, 164);
assert.equal(archive.filter((entry) => !entry.date && entry.period).length, 77);
assert.equal(archive.filter((entry) => !entry.period).length, 2);
assert.equal(archive.filter((entry) => entry.sourcePeriod && entry.sourcePeriod !== entry.period).length, 3);
for (const record of archive) {
  assert.match(record.source, /^https:\/\/sites\.google\.com\/view\/faziocit\/(2025|2026|home-page|galleria)#h\./);
  assert.ok(record.original.startsWith(record.text));
  if (record.sourcePeriod) sourceCounts.set(record.sourcePeriod, (sourceCounts.get(record.sourcePeriod) ?? 0) + 1);
}
for (const [year, counts] of [[2025, [9, 3, 6, 6, 8, 14, 8, 4, 5, 4, 3, 5]], [2026, [4, 3, 4, 18, 12, 27, 46, 15, 14, 18, 5, 0]]]) {
  counts.forEach((count, month) => assert.equal(sourceCounts.get(`${year}-${String(month + 1).padStart(2, '0')}`) ?? 0, count));
}
const combined = [...archive, ...community];
assert.equal(new Set(combined.map((record) => record.id)).size, combined.length);
for (const record of combined) {
  assert.ok(record.text.trim());
  assert.ok(record.period === null || /^\d{4}-(0[1-9]|1[0-2])$/.test(record.period));
  if (record.date) {
    assert.ok(validDate(record.date));
    assert.equal(record.period, record.date.slice(0, 7));
  }
}
for (const record of community) {
  assert.ok(Number.isSafeInteger(record.issue) && record.issue > 0);
  assert.equal(record.id, `cit-proposta-${record.issue}`);
  assert.equal(record.source, `https://github.com/${repository}/issues/${record.issue}`);
  cleanProposal({ ...record, credit: record.credit ?? '', note: record.note ?? '' });
}
assert.equal(gallery.length, 28);
assert.equal(gallery.filter((record) => record.collection === 'gallery').length, 20);
assert.equal(gallery.filter((record) => record.collection === 'home').length, 8);
assert.equal(new Set(gallery.map((image) => image.id)).size, gallery.length);
for (const image of gallery) {
  assert.ok(image.width > 0 && image.height > 0);
  assert.ok(existsSync(new URL(`assets/gallery/${image.id}.webp`, publicPath)));
}
assert.equal(archive.filter((record) => record.feature).length, 8);
for (const record of archive.filter((record) => record.feature)) {
  assert.ok(gallery.some((image) => image.id === record.feature.image && image.title === record.feature.text));
}

const text = 'Una è una citazione di prova.\n<script>letterale</script>';
const data = { text, date: '2024-02-29', credit: 'FF', note: '' };
assert.equal(validDate('2025-02-29'), false);
assert.equal(validDate('2024-01-32'), false);
assert.throws(() => cleanProposal({ ...data, text: ' '.repeat(40) }));
assert.throws(() => readProposal('Contenuto non generato dal modulo.'));
const body = proposalUrl(data).searchParams.get('body');
assert.deepEqual(readProposal(body), data);
const issue = { number: 100, title: proposalTitle, body, state: 'open', html_url: `https://github.com/${repository}/issues/100` };
const approved = applyProposal(issue, 100, archive, []);
assert.equal(approved.community[0].text, text);
assert.equal(approved.community[0].period, '2024-02');
assert.equal(applyProposal({ ...issue, state: 'closed' }, 100, archive, approved.community).status, 'already-published');
assert.throws(() => applyProposal({ ...issue, state: 'closed' }, 100, archive, []));
assert.throws(() => applyProposal({ ...issue, pull_request: {} }, 100, archive, []));
assert.throws(() => applyProposal(issue, 100, [approved.community[0]], []), /già nell’archivio/);
console.log(`Archivio verificato: ${archive.length} citazioni storiche, ${community.length} approvate, ${gallery.length} immagini.`);
