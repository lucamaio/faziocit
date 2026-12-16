import { homeData } from './home-data.js';

const dateLabel = new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeZone: 'UTC' });
const monthLabel = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdays = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

export function setupCalendar(records) {
  const get = (id) => document.getElementById('calendar-' + id);
  const status = get('status');
  if (!records.length) {
    status.hidden = false;
    get('content').hidden = true;
    status.textContent = 'Nessuna citazione disponibile.';
    return;
  }

  const todayParts = new Intl.DateTimeFormat('it-IT', {
    year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Europe/Rome'
  }).formatToParts(new Date());
  const todayPart = (type) => Number(todayParts.find((part) => part.type === type).value);
  const year = todayPart('year');
  const currentMonth = todayPart('month') - 1;
  const currentDay = todayPart('day');

  const monthSelect = get('month');
  const grid = get('days');
  const date = get('date');
  const credit = get('credit');
  const note = get('note');

  function selectDay(month, day) {
    const selected = new Date(Date.UTC(year, month, day));
    const isoDate = selected.toISOString().slice(0, 10);
    const quote = homeData(records, isoDate).daily;

    for (const button of grid.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(Number(button.textContent) === day));
    }
    date.dateTime = isoDate;
    date.textContent = dateLabel.format(selected);
    get('quote').textContent = quote.text;
    credit.textContent = quote.credit ?? '';
    credit.hidden = !quote.credit;
    note.textContent = quote.note ?? '';
    note.hidden = !quote.note;
    get('link').href = 'cerca.html#' + encodeURIComponent(quote.id);
  }

  function showMonth(month, day) {
    monthSelect.value = String(month);
    const first = new Date(Date.UTC(year, month, 1));
    const offset = (first.getUTCDay() + 6) % 7;
    const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells = weekdays.map((weekday) => {
      const label = document.createElement('span');
      label.textContent = weekday;
      label.setAttribute('aria-hidden', 'true');
      return label;
    });

    for (let n = 1; n <= dayCount; n++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = n;
      button.setAttribute('aria-label', dateLabel.format(new Date(Date.UTC(year, month, n))));
      if (n === 1) button.style.gridColumnStart = String(offset + 1);
      if (month === currentMonth && n === currentDay) button.setAttribute('aria-current', 'date');
      button.addEventListener('click', () => selectDay(month, n));
      cells.push(button);
    }
    grid.replaceChildren(...cells);
    selectDay(month, day);
  }

  const selectedDate = date.dateTime;
  const previousMonth = selectedDate?.slice(0, 4) === String(year) ? Number(selectedDate.slice(5, 7)) - 1 : currentMonth;
  const previousDay = selectedDate?.slice(0, 4) === String(year) ? Number(selectedDate.slice(8, 10)) : currentDay;
  monthSelect.replaceChildren(...Array.from({ length: 12 }, (_, month) =>
    new Option(monthLabel.format(new Date(Date.UTC(year, month, 1))), String(month))
  ));
  monthSelect.onchange = () => {
    const month = Number(monthSelect.value);
    showMonth(month, month === currentMonth ? currentDay : 1);
  };
  get('today').onclick = () => showMonth(currentMonth, currentDay);
  showMonth(previousMonth, previousDay);
  status.hidden = true;
  get('content').hidden = false;
}
