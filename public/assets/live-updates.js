// Watch the published GitHub Pages snapshot, not pending GitHub issues.
const interval = 5_000;
const subscribers = new Set();
let revision, snapshot, pending, timer;

async function json(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('Dati pubblicati non disponibili.');
  return response.json();
}

function deliver(subscriber) {
  try {
    subscriber.render(snapshot);
  } catch (error) {
    subscriber.error(error);
  }
}

async function refresh() {
  if (pending || document.hidden) return;
  pending = (async () => {
    try {
      const current = await json('data/revision.json?v=' + Math.floor(Date.now() / interval));
      if (!/^[a-f0-9]{64}$/.test(current?.revision)) throw new Error('Versione non valida.');
      if (current.revision === revision) return;
      const data = await json('data/live-' + current.revision + '.json');
      if (!['archive', 'community', 'changes', 'gallery', 'imageChanges'].every(key => Array.isArray(data?.[key])) ||
          !Array.isArray(data?.media?.images) || !Array.isArray(data?.media?.songs)) throw new Error('Archivio non valido.');
      revision = current.revision;
      snapshot = data;
      for (const subscriber of subscribers) deliver(subscriber);
    } catch (error) {
      // Keep the last complete snapshot during a deploy, network error or offline session.
      if (!snapshot) for (const subscriber of subscribers) subscriber.error(error);
    }
  })();
  try { await pending; } finally { pending = undefined; }
}

function schedule() {
  clearTimeout(timer);
  if (document.hidden) return;
  timer = setTimeout(async () => { await refresh(); schedule(); }, interval);
}

export function subscribePublished(render, error = () => {}) {
  const subscriber = { render, error };
  subscribers.add(subscriber);
  if (snapshot) deliver(subscriber);
  if (subscribers.size === 1) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
      schedule();
    });
    window.addEventListener('pageshow', () => { refresh(); schedule(); });
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    refresh();
    schedule();
  }
}
