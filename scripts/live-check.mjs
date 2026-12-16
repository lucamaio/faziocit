import assert from 'node:assert/strict';

const original = { document: globalThis.document, window: globalThis.window, fetch: globalThis.fetch,
  setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
const doc = new EventTarget();
doc.hidden = false;
const win = new EventTarget();
let timer, activeRevision = 'a'.repeat(64), failure = false, snapshotReads = 0, markerReads = 0;
const snapshots = Object.fromEntries(['a','b'].map((revision, i) => [revision.repeat(64), {
  archive: [], community: i ? [{ id: 'cit-proposta-1', text: 'Nuova citazione' }] : [],
  changes: [], gallery: [], imageChanges: [], media: { images: i ? [{ file: 'foto.png' }] : [], songs: [] }
}]));
const settle = () => new Promise(resolve => setImmediate(resolve));

try {
  globalThis.document = doc;
  globalThis.window = win;
  globalThis.setTimeout = (callback, delay) => { assert.equal(delay, 5000); timer = callback; return 1; };
  globalThis.clearTimeout = () => { timer = undefined; };
  globalThis.fetch = async (url, options) => {
    assert.equal(options.cache, 'no-store');
    if (failure) return { ok: false };
    if (url.startsWith('data/revision.json?')) {
      markerReads++;
      return { ok: true, json: async () => ({ revision: activeRevision }) };
    }
    snapshotReads++;
    assert.equal(url, 'data/live-' + activeRevision + '.json');
    return { ok: true, json: async () => snapshots[activeRevision] };
  };
  const { subscribePublished } = await import('../public/assets/live-updates.js');
  const first = [], second = [], errors = [];
  subscribePublished(data => first.push(data), error => errors.push(error));
  subscribePublished(data => second.push(data), error => errors.push(error));
  await settle();
  assert.equal(first.length, 1);
  assert.equal(second.length, 1);
  assert.equal(snapshotReads, 1);

  await timer(); // Same version: no duplicate network payload or DOM update.
  assert.equal(markerReads, 2);
  assert.equal(snapshotReads, 1);
  assert.equal(first.length, 1);

  activeRevision = 'b'.repeat(64);
  await timer(); // New quote and photo arrive in the same deployed snapshot.
  assert.equal(first.length, 2);
  assert.equal(second.length, 2);
  assert.equal(first[1].community[0].text, 'Nuova citazione');
  assert.equal(first[1].media.images[0].file, 'foto.png');

  failure = true;
  await timer();
  assert.equal(first.length, 2);
  assert.equal(errors.length, 0); // Keep the last valid view during outages.
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(timer, undefined);
  failure = false;
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  await settle();
  assert.equal(first.length, 2);
  assert.ok(timer);
  console.log('Aggiornamento automatico verificato: 5 secondi, snapshot solo su modifica, errori temporanei e scheda nascosta.');
} finally {
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
  }
}
