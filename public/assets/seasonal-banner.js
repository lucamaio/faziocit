// Festività ricorrenti: il giorno si calcola sempre nel fuso italiano.
const italianDate = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome', year: 'numeric', month: 'numeric', day: 'numeric'
});

export function seasonalGreeting(date = new Date()) {
  const values = Object.fromEntries(italianDate.formatToParts(date).map(({type,value}) => [type, Number(value)]));
  const {year, month, day} = values;
  if (month === 12 && day >= 8) return {kind: 'christmas', year, title: 'Buon Natale!', message: 'Tanti auguri da FazioCit, tra risate e citazioni memorabili.', symbol: '🎄'};
  if (month === 1 && day <= 6) return {kind: 'new-year', year, title: 'Buon Anno ' + year + '!', message: 'Un nuovo anno, nuove battute da ricordare. Auguri da FazioCit!', symbol: '✦'};
  return null;
}

export function installSeasonalBanner() {
  const header = document.querySelector('header.top');
  if (!header || document.getElementById('seasonal-banner')) return;
  const banner = document.createElement('aside');
  banner.id = 'seasonal-banner';
  banner.className = 'seasonal-banner';
  banner.hidden = true;
  banner.setAttribute('aria-label', 'Auguri di FazioCit');
  const inner = document.createElement('div');
  inner.className = 'wrap seasonal-banner-inner';
  const symbol = document.createElement('span');
  symbol.className = 'seasonal-banner-symbol';
  symbol.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('div');
  copy.className = 'seasonal-banner-copy';
  const title = document.createElement('strong');
  const message = document.createElement('span');
  copy.append(title, message);
  inner.append(symbol, copy);
  banner.append(inner);
  const anchor = document.querySelector('main > .hero, main > .wrapped-intro') ?? header;
  anchor.after(banner);

  let previous = '';
  function refresh() {
    const greeting = seasonalGreeting();
    const key = greeting ? greeting.kind + greeting.year : 'none';
    if (key === previous) return;
    previous = key;
    banner.hidden = !greeting;
    if (!greeting) return;
    banner.dataset.season = greeting.kind;
    symbol.textContent = greeting.symbol;
    title.textContent = greeting.title;
    message.textContent = greeting.message;
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
  // Aggiorna anche una scheda che rimane aperta durante il cambio di giorno.
  window.setInterval(refresh, 1000);
}
