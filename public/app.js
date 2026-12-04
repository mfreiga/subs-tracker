const PASS_KEY = 'subs.pass';
const PER_MONTH = { week: 52 / 12, month: 1, quarter: 1 / 3, year: 1 / 12 };
const CYCLE_LABEL = { week: 'Weekly', month: 'Monthly', quarter: 'Quarterly', year: 'Yearly' };

// Set to true to enter a next payment date and see "in 3 days" etc. in the list.
// When false the list is sorted by price, most expensive first.
const SHOW_DATES = false;

let subs = [];
let filter = null; // selected payment method, or null for all

const $ = (s) => document.querySelector(s);
const money = (n, currency = 'EUR') => new Intl.NumberFormat('de-DE', { style: 'currency', currency }).format(n);
const eur = (n) => money(n);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// --- Exchange rates ----------------------------------------------------------
// Daily rates (1 EUR = x USD/EGP) from a free public service. The last ones are kept,
// so totals still work if it is down.

const RATES_KEY = 'subs.rates';
let rates = JSON.parse(localStorage.getItem(RATES_KEY) || '{"EUR":1}');

fetch('https://open.er-api.com/v6/latest/EUR')
  .then((r) => r.json())
  .then((d) => {
    if (d.result !== 'success') return;
    rates = d.rates;
    localStorage.setItem(RATES_KEY, JSON.stringify(rates));
    render();
  })
  .catch(() => {});

const currencyOf = (s) => s.currency || 'EUR';
const toEur = (s) => s.amount / (rates[currencyOf(s)] || NaN); // NaN until a rate is known

// --- Server sync -----------------------------------------------------------

async function api(method, id = '', body) {
  const res = await fetch(`/api/subs/${id}`, {
    method,
    headers: { 'X-Passphrase': encodeURIComponent(localStorage.getItem(PASS_KEY) || '') },
    body: body && JSON.stringify(body),
  });
  if (res.status === 401) {
    localStorage.removeItem(PASS_KEY);
    $('#lock').showModal();
    throw new Error('locked');
  }
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return method === 'GET' ? res.json() : null;
}

async function load() {
  try {
    subs = await api('GET');
    render();
  } catch (e) {
    if (e.message !== 'locked') alert('Could not load your subscriptions. Check your connection.');
  }
}

// Updates the screen right away, then saves (PUT) or deletes (DELETE) one subscription on the server.
function sync(method, id, body) {
  render();
  api(method, id, body).catch((e) => {
    if (e.message !== 'locked') alert('Could not save. Check your connection and try again.');
  });
}

$('#lockForm').addEventListener('submit', (e) => {
  localStorage.setItem(PASS_KEY, e.target.elements.pass.value);
  e.target.reset();
  load();
});
$('#lock').addEventListener('cancel', (e) => e.preventDefault()); // can't Esc past the lock

// Pick up changes made on another device when you come back to the tab.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('#dialog').open && !$('#lock').open) load();
});

// --- Dates ---------------------------------------------------------------

function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// Adds i billing cycles to a date, keeping the day of month (31st -> 30th/28th when needed).
function addCycles(base, cycle, i) {
  if (cycle === 'week') return new Date(base.getFullYear(), base.getMonth(), base.getDate() + 7 * i);
  const months = { month: 1, quarter: 3, year: 12 }[cycle] * i;
  const lastDay = new Date(base.getFullYear(), base.getMonth() + months + 1, 0).getDate();
  return new Date(base.getFullYear(), base.getMonth() + months, Math.min(base.getDate(), lastDay));
}

// The stored date rolls forward automatically once it has passed.
function nextPayment(sub) {
  const base = new Date(sub.next + 'T00:00');
  const t = today();
  let d = base;
  for (let i = 1; d < t; i++) d = addCycles(base, sub.cycle, i);
  return d;
}

function dueLabel(date) {
  const days = Math.round((date - today()) / 864e5);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 7) return `in ${days} days`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// --- Logos ---------------------------------------------------------------

function domainOf(sub) {
  if (sub.site) return sub.site.replace(/^https?:\/\//, '').split('/')[0];
  return sub.name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com'; // best guess
}

function hue(str) {
  let h = 0;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

// Google returns a 16px globe when it has no icon; drop it so the letter shows instead.
window.checkLogo = (img) => { if (img.naturalWidth < 32) img.remove(); };

// --- Render --------------------------------------------------------------

function render() {
  const methods = [...new Set(subs.map((s) => s.method))].sort();
  if (filter && !methods.includes(filter)) filter = null;

  const monthlyOf = (s) => (toEur(s) || 0) * PER_MONTH[s.cycle];
  const converted = subs.some((s) => currencyOf(s) !== 'EUR');
  const shown = subs
    .filter((s) => !filter || s.method === filter)
    .map((s) => ({ ...s, due: nextPayment(s) }))
    .sort((a, b) => (SHOW_DATES ? a.due - b.due : monthlyOf(b) - monthlyOf(a)));

  const monthly = shown.reduce((sum, s) => sum + monthlyOf(s), 0);
  $('#monthly').textContent = (converted ? '≈ ' : '') + eur(monthly);
  $('#count').textContent = shown.length;

  $('#methods').innerHTML = methods.map((m) => `<option value="${esc(m)}">`).join('');

  $('#filters').innerHTML = methods.length < 2 ? '' : [null, ...methods].map((m) => {
    const total = subs.filter((s) => !m || s.method === m).reduce((sum, s) => sum + monthlyOf(s), 0);
    return `<button class="chip ${m === filter ? 'active' : ''}" data-method="${esc(m ?? '')}">
      ${esc(m ?? 'All')}<span>${eur(total)}</span></button>`;
  }).join('');

  $('#list').innerHTML = shown.map((s) => {
    const soon = (s.due - today()) / 864e5 < 3;
    return `<li class="item" data-id="${s.id}" style="--h:${hue(s.name)}">
      <div class="logo">${esc(s.name[0].toUpperCase())}
        <img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(s))}&sz=128"
             alt="" onload="checkLogo(this)" onerror="this.remove()">
      </div>
      <div class="info"><b>${esc(s.name)}</b><small>${esc(s.method)} · ${CYCLE_LABEL[s.cycle]}</small></div>
      <div class="due"><b>${money(s.amount, currencyOf(s))}</b>${SHOW_DATES ? `<small class="${soon ? 'soon' : ''}">${dueLabel(s.due)}</small>` : ''}</div>
      <button class="del" title="Delete" aria-label="Delete ${esc(s.name)}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
      </button>
    </li>`;
  }).join('');

  $('#empty').hidden = subs.length > 0;
}

// --- Form ----------------------------------------------------------------

const form = $('#form');

// Without dates the field stays hidden but still holds a date (today, or the saved one).
$('#nextField').hidden = !SHOW_DATES;
form.elements.next.required = SHOW_DATES;
const dialog = $('#dialog');
let editingId = null;

function openForm(sub) {
  editingId = sub?.id ?? null;
  $('#formTitle').textContent = sub ? 'Edit subscription' : 'New subscription';
  form.reset();
  if (sub) {
    for (const key of ['name', 'amount', 'cycle', 'method', 'site']) form.elements[key].value = sub[key] ?? '';
    form.elements.currency.value = currencyOf(sub);
    form.elements.next.value = nextPayment(sub).toLocaleDateString('sv'); // yyyy-mm-dd
  } else {
    form.elements.next.value = today().toLocaleDateString('sv');
  }
  dialog.showModal();
}

form.addEventListener('submit', () => {
  const f = form.elements;
  const data = {
    id: editingId ?? crypto.randomUUID(),
    name: f.name.value.trim(),
    amount: parseFloat(f.amount.value),
    currency: f.currency.value,
    cycle: f.cycle.value,
    next: f.next.value,
    method: f.method.value.trim(),
    site: f.site.value.trim(),
  };
  subs = editingId ? subs.map((s) => (s.id === editingId ? data : s)) : [...subs, data];
  sync('PUT', data.id, data);
});

$('#addBtn').onclick = () => openForm();
$('#cancelBtn').onclick = () => dialog.close();

$('#list').addEventListener('click', (e) => {
  const item = e.target.closest('.item');
  if (!item) return;
  const sub = subs.find((s) => s.id === item.dataset.id);
  if (e.target.closest('.del')) {
    if (confirm(`Delete ${sub.name}?`)) {
      subs = subs.filter((s) => s.id !== sub.id);
      sync('DELETE', sub.id);
    }
  } else {
    openForm(sub);
  }
});

$('#filters').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  filter = chip.dataset.method || null;
  render();
});

load();
