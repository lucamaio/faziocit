export const repository = 'lucamaio/faziocit';
export const proposalTitle = 'Proposta di citazione';

export function normalizeSearch(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function cleanProposal(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('La proposta ha un formato non valido.');
  function field(key, label, limit, minimum = 0) {
    if (typeof data[key] !== 'string') throw new Error(`Il campo ${label} non è valido.`);
    const value = data[key].replace(/\r\n?/g, '\n').trim();
    if (value.length > limit || value.length < minimum || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)) {
      throw new Error(`Controlla il campo ${label}.`);
    }
    return value;
  }
  if (!validDate(data.date)) throw new Error('Inserisci una data valida.');
  const text = field('text', 'testo', 500, 3);
  if (!normalizeSearch(text)) throw new Error('Inserisci il testo della citazione.');
  return { text, date: data.date, credit: field('credit', 'attribuzione', 60), note: field('note', 'contesto', 160) };
}

export function proposalUrl(data) {
  const body = `<!-- faziocit-proposal-v1 -->\n\n\`\`\`json\n${JSON.stringify(cleanProposal(data), null, 2)}\n\`\`\``;
  const url = new URL(`https://github.com/${repository}/issues/new`);
  url.searchParams.set('title', proposalTitle);
  url.searchParams.set('body', body);
  if (url.href.length > 7600) throw new Error('La proposta è troppo lunga da trasferire a GitHub. Accorcia il testo o il contesto.');
  return url;
}

export function readProposal(body) {
  const source = typeof body === 'string' && body.replace(/\r\n/g, '\n').trim();
  const match = source && /^<!-- faziocit-proposal-v1 -->\n+```json\n([\s\S]+?)\n```$/.exec(source);
  if (!match) throw new Error('Apri la proposta dal modulo di FazioCit e mantieni il blocco JSON generato.');
  return cleanProposal(JSON.parse(match[1]));
}
