/* Brokely — offline-first student finance. All data in localStorage.
   No server, no bank login, no tracking. Amounts = integer poisha. */
'use strict';
const C = window.BrokelyCore;
const LS_KEY = 'brokely.v1';
const $ = s => document.querySelector(s);
/* Shell elements are built once in HTML and never replaced: cache them. */
const elApp = document.getElementById('app'), elNav = document.getElementById('nav'),
  elSheet = document.getElementById('sheet'), elScrim = document.getElementById('scrim'),
  elToast = document.getElementById('toast');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const isoLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
  '-' + String(d.getDate()).padStart(2, '0');
const todayISO = () => isoLocal(new Date()); /* local date, never UTC */
const monthISO = () => todayISO().slice(0, 7);
const MAX_POISHA = 10000000000; /* 10 crore taka: sane cap, exact integer maths */
function parseAmt(str, allowNeg) {
  const t = String(str == null ? '' : str)
    .replace(/[\u09e6-\u09ef]/g, c => String(c.charCodeAt(0) - 0x09e6))
    .replace(/[,\s\u09f3$]/g, '').trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return 0;
  const v = Math.round(parseFloat(t) * 100);
  if (!allowNeg && v < 0) return 0;
  return Math.max(-MAX_POISHA, Math.min(MAX_POISHA, v));
}
const amtVal = id => parseAmt(val(id));

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Quote a value as a JS string literal inside a double-quoted inline handler.
   JSON.stringify escapes quotes/backslashes; & < " become entities the HTML
   parser decodes back before the handler runs, so names like O'Brien work. */
const jsq = s => JSON.stringify(String(s == null ? '' : s))
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const ICONS = ['coffee','food','bus','book','home','phone','headphones','cart','health','cap','briefcase','gift','bolt','drop','receipt','heart'];
/* Monochrome outline icon set (inline SVG, currentColor). No emojis. */
const ICON_PATHS = {
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-6h4v6"/>',
  plan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.8 20c1-3.4 3.3-5 6.2-5s5.2 1.6 6.2 5"/><circle cx="17.2" cy="9" r="2.7"/><path d="M16.2 15.2c2.6.3 4.4 1.9 5.2 4.8"/>',
  eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M4 4l16 16"/><path d="M9.9 6.2A9.5 9.5 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.3 3.7M6.1 8A16.6 16.6 0 0 0 2.5 12S6 18.2 12 18.2c1.2 0 2.3-.3 3.3-.7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  coffee: '<path d="M4 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z"/><path d="M16 11h1.5a3 3 0 0 1 0 6H16"/><path d="M7.5 3.5c0 1.2-1 1.6-1 2.8M11.5 3.5c0 1.2-1 1.6-1 2.8"/>',
  food: '<path d="M7 3v7M4.5 3v3.5a2.5 2.5 0 0 0 5 0V3M7 10v11"/><path d="M17 3c-1.8 1-2.6 3.4-2.6 6 0 2 .9 3 2.6 3v9M17 3v9"/>',
  bus: '<rect x="4" y="3.5" width="16" height="14" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="14.5" r="1.1"/><circle cx="16" cy="14.5" r="1.1"/><path d="M7 21l1.2-3.5M17 21l-1.2-3.5"/>',
  book: '<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M4 17a2 2 0 0 1 2-2h13"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  headphones: '<path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/>',
  cart: '<path d="M3 4h2.2l2.4 11.5h10.6L20.5 8H7"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  health: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  cap: '<path d="M2 9.5 12 4.5l10 5-10 5Z"/><path d="M6.5 12v4.5c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3V12"/><path d="M22 9.5V15"/>',
  briefcase: '<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8"/><path d="M3 13.5h18"/>',
  gift: '<rect x="4" y="11" width="16" height="10"/><path d="M12 11v10M3 7h18v4H3Z"/><path d="M12 7a3 3 0 1 1 3-3c0 2-3 3-3 3ZM12 7a3 3 0 1 0-3-3c0 2 3 3 3 3Z"/>',
  bolt: '<path d="M13 2.5 4.5 14H10l-1 7.5L17.5 10H12Z"/>',
  drop: '<path d="M12 3.5s6 6.8 6 10.8a6 6 0 0 1-12 0C6 10.3 12 3.5 12 3.5Z"/>',
  receipt: '<path d="M6 3h12v18l-2-1.6L14 21l-2-1.6L10 21l-2-1.6L6 21Z"/><path d="M9 8h6M9 12h6"/>',
  heart: '<path d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.3c0 6.2-8.5 11.2-8.5 11.2Z"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5h.01M18 14.5h.01"/>',
  bank: '<path d="M3 9.5 12 3.5l9 6"/><path d="M5.5 9.5V19M10 9.5V19M14 9.5V19M18.5 9.5V19"/><path d="M3 19h18M3 21.5h18"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1"/><path d="M3 9a2 2 0 0 1 2-2h15a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M16.5 14.5h.01"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  bell: '<path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.6 3H4.4Z"/><path d="M10 21.5a2.3 2.3 0 0 0 4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/>',
  'arrow-down': '<path d="M12 4v15M6 13.5l6 6 6-6"/>',
  'arrow-up': '<path d="M12 20V5M6 10.5l6-6 6 6"/>',
  'arrow-right': '<path d="M4 12h15M13.5 6l6 6-6 6"/>',
  swap: '<path d="M7 4 3.5 7.5 7 11M3.5 7.5H17"/><path d="m17 20 3.5-3.5L17 13M20.5 16.5H7"/>',
  repeat: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20.5 3v5h-5"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7"/><path d="M6.5 7l1 13.5h9l1-13.5"/><path d="M10 11v6M14 11v6"/>',
  pencil: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19Z"/><path d="m14.5 6.5 3 3"/>',
  leaf: '<path d="M5 19.5C5 11 11.5 4.5 20 4c.5 9-5 15-13.5 15"/><path d="M5 19.5C7.5 13.5 11.5 9.8 16 7.5"/>',
};
const EMOJI_ICON = { '☕':'coffee','🍛':'food','🚌':'bus','📚':'book','🏠':'home','📱':'phone',
  '🎧':'headphones','🛒':'cart','💊':'health','🎓':'cap','💼':'briefcase','🎁':'gift','⚡':'bolt',
  '💧':'drop','🧾':'receipt','❤️':'heart','❤':'heart','💵':'cash','🏦':'bank','💳':'card','👛':'wallet',
  '👥':'people','🤝':'people','⭐':'star','🎯':'plan','🙈':'eye-off','🌱':'leaf','⇄':'swap' };
function icon(name, cls) {
  const paths = ICON_PATHS[name] || ICON_PATHS.receipt;
  return `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}
/* Stored icon may be a name (new) or an emoji (existing user data). */
function iconFor(stored, cls) {
  return icon(ICON_PATHS[stored] ? stored : (EMOJI_ICON[stored] || 'receipt'), cls);
}
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00'), now = new Date();
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const diff = Math.round((day(d) - day(now)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const opts = { weekday: 'short', day: 'numeric', month: 'short' };
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString('en-GB', opts);
}
function daysUntil(iso) {
  const d = new Date(iso + 'T00:00:00'), now = new Date();
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((day(d) - day(now)) / 86400000);
}

const COLORS = ['#ff6a2b', '#9db89a', '#e0a458', '#8fa3c7', '#c79bb8', '#7fb5ad', '#d98c6a', '#a8a29a'];
const CURRENCIES = ['৳', 'ⓑ', '$', '€', '£', '₹', 'Rs', ''];

function defaultState(region) {
  const bd = region === 'bd';
  const acc = bd
    ? [['Cash', 'cash'], ['bKash', 'phone'], ['Nagad', 'phone'], ['Bank', 'bank']]
    : [['Cash', 'cash'], ['Bank', 'bank'], ['Card', 'card'], ['Wallet', 'wallet']];
  const spend = bd
    ? [['Cha & snacks', 'coffee'], ['Food & lunch', 'food'], ['Transport', 'bus'], ['Recharge & data', 'phone'], ['Rent & mess', 'home'], ['Books & photocopy', 'book'], ['Hangout', 'headphones'], ['Bills', 'receipt'], ['Health', 'health'], ['Other', 'heart']]
    : [['Food & drink', 'coffee'], ['Groceries', 'cart'], ['Transport', 'bus'], ['Rent & bills', 'home'], ['Study', 'book'], ['Fun', 'headphones'], ['Health', 'health'], ['Other', 'heart']];
  const source = [['Allowance', 'gift'], ['Tuition', 'cap'], ['Freelance', 'briefcase'], ['Family', 'heart'], ['Scholarship', 'cap'], ['Part-time', 'briefcase'], ['Gift', 'gift'], ['Other income', 'bolt']];
  const accounts = acc.map(([name, icon], i) => ({ id: uid() + i, name, icon, color: COLORS[i % 8], opening: 0, archived: false }));
  const categories = [
    ...spend.map(([name, icon], i) => ({ id: uid() + 's' + i, name, icon, kind: 'spend', color: COLORS[i % 8], archived: false })),
    ...source.map(([name, icon], i) => ({ id: uid() + 'i' + i, name, icon, kind: 'source', color: COLORS[(i + 3) % 8], archived: false })),
  ];
  const favDefs = bd ? [['Cha', 2000, 'coffee'], ['Rickshaw', 6000, 'bus'], ['Lunch', 12000, 'food'], ['Recharge', 10000, 'phone']]
                     : [['Coffee', 400, 'coffee'], ['Lunch', 1200, 'food'], ['Bus', 300, 'bus'], ['Snacks', 500, 'cart']];
  const favourites = favDefs.map(([name, amount, icon], i) => ({
    id: uid() + 'f' + i, name, amount, icon, type: 'expense',
    accountId: accounts[0].id, categoryId: categories[i % spend.length].id,
  }));
  return {
    v: 1, onboarded: false, sample: false,
    settings: { currency: '৳', region: bd ? 'bd' : 'global', theme: 'dark', hide: false, buffer: 0, cycleDay: 1, level: '', living: '', incomeType: '' },
    accounts, categories, favourites,
    transactions: [], budgets: [], goals: [], bills: [], splits: [],
  };
}

function sampleData(st) {
  const [cash, bk] = st.accounts;
  const cat = n => (st.categories.find(c => c.name.toLowerCase().includes(n)) || st.categories[0]).id;
  const d = off => { const x = new Date(); x.setDate(x.getDate() - off); return isoLocal(x); };
  st.sample = true;
  cash.opening = 45000; bk.opening = 12000;
  if (st.accounts[2]) st.accounts[2].opening = 200000;
  st.transactions = [
    { id: uid(), type: 'income', amount: 800000, accountId: bk.id, categoryId: cat('allowance'), note: 'Allowance', date: d(6) },
    { id: uid(), type: 'income', amount: 300000, accountId: cash.id, categoryId: cat('tuition'), note: 'Tuition', date: d(4) },
    { id: uid(), type: 'expense', amount: 12000, accountId: cash.id, categoryId: cat('food'), note: 'Lunch', date: d(0) },
    { id: uid(), type: 'expense', amount: 2000, accountId: cash.id, categoryId: cat('cha'), note: 'Cha', date: d(0) },
    { id: uid(), type: 'expense', amount: 4000, accountId: cash.id, categoryId: cat('transport'), note: 'Bus fare', date: d(1) },
    { id: uid(), type: 'borrow', amount: 50000, accountId: cash.id, person: 'Rahim', note: '', date: d(2) },
    { id: uid(), type: 'lend', amount: 30000, accountId: cash.id, person: 'Tanvir', note: '', date: d(2) },
  ];
  st.budgets = [{ id: uid(), categoryId: cat('food'), limit: 300000, rollover: true, createdMonth: monthISO(), coverAdjust: 0 }];
  st.goals = [{ id: uid(), name: 'New phone', target: 3000000, saved: 420000, kind: 'goal', icon: 'phone', deadline: d(-180) }];
  st.bills = [{ id: uid(), name: 'Internet', amount: 80000, due: d(-3), recurrence: 'monthly', accountId: bk.id, active: true }];
  return st;
}

/* Validate + repair a state object (import file or localStorage).
   Returns a safe state or null if the top-level shape is not Brokely.
   Money entries with invalid amount/date/type are dropped on recovery
   and rejected on import (strict=true) so nothing silently changes. */
function normalizeState(st, strict) {
  if (!st || typeof st !== 'object' || st.v !== 1) return null;
  for (const k of ['accounts', 'categories', 'transactions'])
    if (!Array.isArray(st[k])) return null;
  const base = defaultState(st.settings && st.settings.region === 'global' ? 'global' : 'bd');
  const out = Object.assign(base, st);
  const num = (v, dflt) => Number.isFinite(+v) ? Math.round(+v) : dflt;
  const str = (v, dflt) => typeof v === 'string' ? v : (dflt || '');
  const dateOk = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    !isNaN(new Date(v + 'T00:00:00')) &&
    isoLocal(new Date(v + 'T00:00:00')) === v;
  const seen = new Set();
  const idOk = x => x && typeof x.id === 'string' && x.id && !seen.has(x.id) &&
    (seen.add(x.id), true);
  out.accounts = st.accounts.filter(idOk).map(a => ({ id: a.id,
    name: str(a.name, 'Account').slice(0, 60) || 'Account', icon: str(a.icon, 'cash'),
    color: str(a.color, COLORS[0]), opening: Math.max(-MAX_POISHA, Math.min(MAX_POISHA, num(a.opening, 0))),
    archived: !!a.archived }));
  if (!out.accounts.length) return null;
  if (out.accounts.every(a => a.archived)) out.accounts[0].archived = false;
  out.categories = st.categories.filter(idOk).map(c => ({ id: c.id,
    name: str(c.name, 'Other').slice(0, 60) || 'Other', icon: str(c.icon, 'receipt'),
    kind: c.kind === 'source' ? 'source' : 'spend', color: str(c.color, COLORS[0]),
    archived: !!c.archived }));
  const accIds = new Set(out.accounts.map(a => a.id));
  const catIds = new Set(out.categories.map(c => c.id));
  const firstLive = out.accounts.find(a => !a.archived).id;
  let badTx = false;
  out.transactions = st.transactions.filter(tx => {
    const ok = idOk(tx) && C.TX_TYPES.includes(tx.type) &&
      Number.isFinite(+tx.amount) && +tx.amount > 0 && +tx.amount <= MAX_POISHA && dateOk(tx.date);
    if (!ok) badTx = true;
    return ok;
  }).map(tx => ({ id: tx.id, type: tx.type, amount: Math.round(+tx.amount),
    accountId: accIds.has(tx.accountId) ? tx.accountId : firstLive,
    toAccountId: accIds.has(tx.toAccountId) && tx.toAccountId !== tx.accountId ? tx.toAccountId : undefined,
    fee: Math.max(0, Math.min(MAX_POISHA, num(tx.fee, 0))),
    categoryId: catIds.has(tx.categoryId) ? tx.categoryId : undefined,
    person: str(tx.person).trim().slice(0, 60) || undefined,
    note: str(tx.note).slice(0, 120), date: tx.date,
    splitShare: tx.splitShare ? true : undefined,
    splitId: str(tx.splitId) || undefined, goalId: str(tx.goalId) || undefined }));
  if (strict && badTx) return null;
  const arr = k => Array.isArray(st[k]) ? st[k] : [];
  out.favourites = arr('favourites').filter(f => idOk(f) && +f.amount > 0).slice(0, 8)
    .map(f => ({ id: f.id, name: str(f.name, 'Favourite').slice(0, 60),
      amount: Math.min(MAX_POISHA, Math.round(+f.amount)), icon: str(f.icon, 'star'),
      type: f.type === 'income' ? 'income' : 'expense',
      accountId: accIds.has(f.accountId) ? f.accountId : firstLive,
      categoryId: catIds.has(f.categoryId) ? f.categoryId : undefined }));
  out.budgets = arr('budgets').filter(b => idOk(b) && catIds.has(b.categoryId) && +b.limit > 0)
    .map(b => ({ id: b.id, categoryId: b.categoryId,
      limit: Math.min(MAX_POISHA, Math.round(+b.limit)), rollover: !!b.rollover,
      createdMonth: /^\d{4}-\d{2}$/.test(b.createdMonth || '') ? b.createdMonth : monthISO(),
      coverAdjust: Math.max(-MAX_POISHA, Math.min(MAX_POISHA, num(b.coverAdjust, 0))),
      coverMonth: /^\d{4}-\d{2}$/.test(b.coverMonth || '') ? b.coverMonth
        : (b.coverAdjust ? monthISO() : undefined) }));
  out.goals = arr('goals').filter(g => idOk(g) && +g.target > 0)
    .map(g => ({ id: g.id, name: str(g.name, 'Goal').slice(0, 60),
      target: Math.min(MAX_POISHA, Math.round(+g.target)),
      saved: Math.max(0, Math.min(MAX_POISHA, num(g.saved, 0))),
      deadline: dateOk(g.deadline) ? g.deadline : '',
      kind: g.kind === 'semester' ? 'semester' : 'goal', icon: str(g.icon, 'plan') }));
  out.bills = arr('bills').filter(b => idOk(b) && +b.amount > 0 && dateOk(b.due))
    .map(b => ({ id: b.id, name: str(b.name, 'Bill').slice(0, 60),
      amount: Math.min(MAX_POISHA, Math.round(+b.amount)), due: b.due,
      recurrence: ['monthly', 'weekly', 'yearly', 'once'].includes(b.recurrence) ? b.recurrence : 'monthly',
      accountId: accIds.has(b.accountId) ? b.accountId : firstLive, active: b.active !== false }));
  out.splits = arr('splits').filter(sp => idOk(sp) && +sp.total > 0 && Array.isArray(sp.people))
    .map(sp => ({ id: sp.id, title: str(sp.title, 'Split').slice(0, 80),
      total: Math.min(MAX_POISHA, Math.round(+sp.total)),
      people: [...new Set(sp.people.map(x => str(x).trim().slice(0, 60)).filter(Boolean))],
      paidByMe: sp.paidByMe !== false, date: dateOk(sp.date) ? sp.date : todayISO(),
      settlements: (Array.isArray(sp.settlements) ? sp.settlements : [])
        .filter(x => x && str(x.person).trim() && +x.amount > 0)
        .map(x => ({ person: str(x.person).trim().slice(0, 60),
          amount: Math.min(MAX_POISHA, Math.round(+x.amount)),
          date: dateOk(x.date) ? x.date : todayISO() })) }))
    .filter(sp => sp.people.length);
  const set = (st.settings && typeof st.settings === 'object') ? st.settings : {};
  out.settings = { currency: CURRENCIES.includes(set.currency) ? set.currency : '৳',
    region: set.region === 'global' ? 'global' : 'bd',
    theme: set.theme === 'light' ? 'light' : 'dark', hide: !!set.hide,
    buffer: Math.max(0, Math.min(MAX_POISHA, num(set.buffer, 0))),
    cycleDay: Math.min(28, Math.max(1, num(set.cycleDay, 1))),
    level: str(set.level), living: str(set.living), incomeType: str(set.incomeType) };
  out.onboarded = !!st.onboarded; out.sample = !!st.sample; out.v = 1;
  return out;
}
let S;
try { S = normalizeState(JSON.parse(localStorage.getItem(LS_KEY))); } catch (e) { S = null; }
if (!S) S = defaultState('bd');
let view = 'today', actFilter = { q: '', type: 'all', mode: 'list', day: null, calOffset: 0 }, planTab = 'budgets';
let toastTimer = null;

let saveWarned = false;
function save() {
  clearCache(); /* any mutation invalidates derived numbers */
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); return true; }
  catch (e) {
    if (!saveWarned) { saveWarned = true;
      setTimeout(() => toast('Storage is full — export a backup from You'), 0); }
    return false;
  }
}
/* Derived numbers, computed once and reused until the next save/render.
   A single Today render used to recompute people 3x and balances per
   account; now everything below reads from one snapshot. All mutations
   go through save(), which clears it, so it can never go stale. */
let cache = null;
function clearCache() { cache = null; }
function derived() {
  if (cache) return cache;
  const accMap = new Map(S.accounts.map(a => [a.id, a]));
  const catMap = new Map(S.categories.map(c => [c.id, c]));
  const live = S.accounts.filter(a => !a.archived);
  const balances = new Map(S.accounts.map(a => [a.id, a.opening || 0]));
  for (const tx of S.transactions) {
    if (balances.has(tx.accountId)) balances.set(tx.accountId, balances.get(tx.accountId) + C.accountDelta(tx));
    if (balances.has(tx.toAccountId)) balances.set(tx.toAccountId, balances.get(tx.toAccountId) + C.destDelta(tx));
  }
  const total = live.reduce((sum, a) => sum + balances.get(a.id), 0);
  const ppl = C.peopleLedger(S.transactions, S.splits);
  let owed = 0, owedToMe = 0;
  for (const p of Object.values(ppl)) {
    if (p.net < 0) owed -= p.net; else owedToMe += p.net;
  }
  const personNames = [...new Set(S.transactions.map(t => t.person).filter(Boolean))];
  const personCanon = new Map();
  for (const t of S.transactions)
    if (t.person && !personCanon.has(t.person.toLowerCase()))
      personCanon.set(t.person.toLowerCase(), t.person);
  for (const sp of S.splits) for (const p of sp.people)
    if (!personCanon.has(p.toLowerCase())) personCanon.set(p.toLowerCase(), p);
  cache = { accMap, catMap, live, balances, total, people: ppl, owed, owedToMe,
    personNames, personCanon,
    sorted: [...S.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    safe: C.safeToSpend({ balance: total, bills: S.bills, goals: S.goals,
      owedNet: owed, buffer: S.settings.buffer || 0, today: new Date(),
      cycleDay: S.settings.cycleDay || 1 }) };
  return cache;
}
/* One person, one spelling: "rahim" joins Rahim's hisab, never a second one. */
function canonPerson(name) {
  const clean = String(name || '').trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  return derived().personCanon.get(clean.toLowerCase()) || clean;
}
const accById = id => derived().accMap.get(id) || S.accounts.find(a => a.id === id);
const catById = id => derived().catMap.get(id) || S.categories.find(c => c.id === id);
const liveAccounts = () => derived().live;
const accBalance = a => derived().balances.get(a.id) ?? C.accountBalance(a, S.transactions);
const balance = () => derived().total;
const people = () => derived().people;
const owedNet = () => derived().owed;
const owedToMe = () => derived().owedToMe;
const safe = () => derived().safe;
const sortedTx = () => derived().sorted;
const NUM_FMT = new Intl.NumberFormat('en-IN'); /* lakh-style grouping */
function moneyNum(poisha) {
  const abs = Math.abs(poisha), p = abs % 100;
  return NUM_FMT.format(Math.floor(abs / 100)) + (p ? '.' + String(p).padStart(2, '0') : '');
}
function money(poisha, opts) {
  opts = opts || {};
  if (S.settings.hide && !opts.show) return '<span class="money" aria-label="hidden">••••</span>';
  const sign = S.settings.currency;
  return `<span class="money">${poisha < 0 ? '−' : (opts.plus && poisha > 0 ? '+' : '')}${sign ? `<span class="sign">${esc(sign)}</span>` : ''}${moneyNum(poisha)}</span>`;
}
/* Plain-text money for toasts, aria-labels and textContent, where the
   HTML from money() would show up as literal tags. */
function moneyText(poisha, opts) {
  opts = opts || {};
  if (S.settings.hide && !opts.show) return '••••';
  return (poisha < 0 ? '−' : (opts.plus && poisha > 0 ? '+' : '')) +
    S.settings.currency + moneyNum(poisha);
}
const toastQueue = [];
let toastShowing = false, toastCurrent = null, toastGen = 0, toastDismissing = false;
function toast(msg, undoFn, actionLabel) {
  const item = { msg, undoFn, actionLabel: actionLabel || 'Undo' };
  /* Undo is time-critical: it jumps ahead of plain toasts and
     replaces a plain toast already on screen. */
  if (undoFn && toastShowing && toastCurrent && !toastCurrent.undoFn && !toastDismissing) {
    toastQueue.unshift(item);
    clearTimeout(toastTimer);
    toastDismissing = false;
    showNextToast();
    return;
  }
  if (undoFn) toastQueue.unshift(item); else toastQueue.push(item);
  if (!toastShowing) showNextToast();
}
function showNextToast() {
  const item = toastQueue.shift();
  const t = elToast;
  toastDismissing = false;
  if (!item) { toastShowing = false; toastCurrent = null; window._undo = null;
    t.classList.remove('on'); t.innerHTML = ''; t.setAttribute('inert', ''); return; }
  toastShowing = true; toastCurrent = item;
  const gen = ++toastGen;
  window._undo = item.undoFn || null;
  t.removeAttribute('inert');
  t.innerHTML = `<span class="toast-msg">${esc(item.msg)}</span>` +
    (item.undoFn ? `<button class="toast-undo" onclick="doUndo()">${esc(item.actionLabel)}</button>` : '') +
    '<button class="toast-x" aria-label="Dismiss" onclick="dismissToast()">' + icon('x') + '</button>';
  t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { if (gen === toastGen) dismissToast(); },
    item.undoFn ? 8000 : 3200);
}
function dismissToast() {
  if (!toastShowing || toastDismissing) return; /* double-tap cannot skip a toast */
  toastDismissing = true;
  clearTimeout(toastTimer);
  const t = elToast;
  t.classList.remove('on'); t.setAttribute('inert', '');
  const gen = toastGen;
  setTimeout(() => { if (gen === toastGen) showNextToast(); }, 260);
}
function doUndo() {
  const fn = window._undo;
  if (!fn) return;
  window._undo = null;
  fn();
  dismissToast(); render();
}
/* Reset/import/sample-clear: old undos must never resurrect old data. */
function clearToasts() {
  toastQueue.length = 0; toastGen++; toastShowing = false;
  toastCurrent = null; toastDismissing = false; window._undo = null;
  clearTimeout(toastTimer);
  const t = elToast;
  if (t) { t.classList.remove('on'); t.innerHTML = ''; t.setAttribute('inert', ''); }
}

function txLabel(tx) {
  const cat = catById(tx.categoryId);
  switch (tx.type) {
    case 'borrow': return `Borrowed from ${tx.person || 'someone'}`;
    case 'lend': return `Lent to ${tx.person || 'someone'}`;
    case 'repay': return `Paid back ${tx.person || ''}`.trim();
    case 'repaid': return `${tx.person || 'Someone'} paid you back`;
    case 'transfer': return `Move to ${accById(tx.toAccountId)?.name || 'account'}`;
    case 'goal': return tx.note || 'Goal saving';
    default: return tx.note || cat?.name || (tx.type === 'income' ? 'Money in' : 'Spending');
  }
}
function txIcon(tx) {
  if (['borrow', 'lend', 'repay', 'repaid'].includes(tx.type)) return icon('people');
  if (tx.type === 'transfer') return icon('swap');
  return iconFor(catById(tx.categoryId)?.icon || (tx.type === 'income' ? 'bolt' : 'receipt'));
}
function txRow(tx, actions) {
  const acc = accById(tx.accountId);
  const delta = C.accountDelta(tx);
  const cls = delta > 0 ? 'pos' : 'neg';
  return `<div class="row">
    <div class="badge">${txIcon(tx)}</div>
    <div class="grow"><div class="title">${esc(txLabel(tx))}</div>
    <div class="meta">${fmtDate(tx.date)} · ${esc(acc?.name || '')}${tx.fee ? ' · fee ' + money(tx.fee) : ''}</div></div>
    <div class="${cls}"><b>${money(delta, { plus: true })}</b></div>
    ${actions ? `<button class="iconbtn" style="width:38px;height:38px" aria-label="Actions for ${esc(txLabel(tx))}" onclick="txActions(${jsq(tx.id)})">${icon('more')}</button>` : ''}
  </div>`;
}

/* ---------- Views ---------- */
function topbar(title) {
  return `<div class="topbar"><div class="wordmark">br<span class="o">o</span>kely</div>
    <div style="display:flex;gap:9px">
      <button class="iconbtn ${S.settings.hide ? 'on' : ''}" aria-label="${S.settings.hide ? 'Show balances' : 'Hide balances'}"
        aria-pressed="${S.settings.hide}" onclick="toggleHide()">${icon(S.settings.hide ? 'eye-off' : 'eye')}</button>
      <button class="iconbtn ${view === 'people' ? 'on' : ''}" aria-label="People"
        ${view === 'people' ? 'aria-current="page"' : ''} onclick="go('people')">${icon('people')}</button>
    </div></div>${title ? `<h2 class="section" style="margin-top:0;font-size:26px">${title}</h2>` : ''}`;
}
function toggleHide() { S.settings.hide = !S.settings.hide; save(); render(); }

function duePill(b) {
  const d = daysUntil(b.due);
  if (!b.active) return '<span class="pill">Done</span>';
  if (d < 0) return `<span class="pill over">${icon('bell')} Overdue by ${-d} day${-d > 1 ? 's' : ''}</span>`;
  if (d === 0) return `<span class="pill warn">${icon('bell')} Due today</span>`;
  if (d === 1) return `<span class="pill warn">${icon('bell')} Due tomorrow</span>`;
  if (d <= 7) return `<span class="pill">${icon('bell')} Due in ${d} days</span>`;
  return `<span class="pill">${icon('calendar')} ${fmtDate(b.due)}</span>`;
}
function viewToday() {
  const sf = safe(), bal = balance(), owe = owedNet(), get = owedToMe();
  const pace = sf.perDay > 0 ? ['ok', 'On pace'] : ['over', 'Tight — pause spending'];
  const nextBill = S.bills.filter(b => b.active).sort((a, b) => a.due.localeCompare(b.due))[0];
  const recent = sortedTx().slice(0, 5);
  return `${topbar()}
  ${S.sample ? `<div class="card" style="padding:15px 20px"><b>Sample month</b> <span class="sub">— explore freely.</span>
    <button style="color:var(--ember);font-weight:700;float:right" onclick="clearSample()">Start fresh</button></div>` : ''}
  <div class="card">
    <div class="label">Total balance</div>
    <div class="hero-num" data-count="${bal}" data-count-key="bal">${money(bal)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <span class="pill"><span class="dot"></span>Across ${liveAccounts().length} accounts</span>
      ${owe ? `<button class="pill warn" onclick="go('people')"><span class="dot"></span>You owe ${money(owe)}</button>` : ''}
      ${get ? `<button class="pill" onclick="go('people')"><span class="dot"></span>Owes you ${money(get)}</button>` : ''}
    </div>
  </div>
  <div class="quick">
    <button onclick="openFlow('income')"><span class="qi">${icon('arrow-down')}</span>Add money</button>
    <button onclick="openFlow('borrow')"><span class="qi">${icon('people')}</span>Borrowed</button>
    <button onclick="openFlow('lend')"><span class="qi">${icon('arrow-right')}</span>Lent</button>
    <button onclick="openFlow('expense')"><span class="qi">${icon('arrow-up')}</span>Spent</button>
  </div>
  <button class="card press" style="width:100%;text-align:left" onclick="explainSafe()">
    <div class="label">Safe to spend today</div>
    <div class="hero-num" style="font-size:38px" data-count="${sf.perDay}" data-count-key="safe">${money(sf.perDay)}</div>
    <div class="bar"><i class="${pace[0] === 'ok' ? '' : pace[0]}" style="width:${Math.max(4, Math.min(100, sf.free > 0 ? 62 : 8))}%"></i></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <span class="pill ${pace[0]}"><span class="dot"></span>${pace[1]}</span>
      <span class="pill">${sf.daysLeft} days left</span>
      ${sf.goalSetAside ? `<span class="pill">Goals set aside ${money(sf.goalSetAside)}/mo</span>` : ''}
    </div>
    <div class="small" style="margin-top:10px">Tap to see the maths — balance − bills − goals − what you owe − buffer, ÷ days.</div>
  </button>
  <h2 class="section">One-tap favourites</h2>
  <div class="favs">
    ${S.favourites.map(f => `<div class="fav">
      <button class="fav-main" onclick="logFavourite(${jsq(f.id)})" aria-label="Log ${esc(f.name)} ${moneyText(f.amount, { show: true })}">
        <span class="fi">${iconFor(f.icon)}</span><span class="fn">${esc(f.name)}</span>
        <span class="fa">${money(f.amount)} · ${esc(accById(f.accountId)?.name || '')}</span></button>
      <button class="dots" onclick="favActions(${jsq(f.id)})" aria-label="Edit favourite ${esc(f.name)}">${icon('more')}</button>
    </div>`).join('')}
    ${S.favourites.length < 8 ? `<button class="fav add" onclick="favForm()"><span class="fi">${icon('plus')}</span><span class="fn">Add favourite</span><span class="fa">one tap later</span></button>` : ''}
  </div>
  ${nextBill ? `<h2 class="section">Next bill</h2><div class="card" style="padding:8px 20px">
    <div class="row"><div class="badge">${icon('receipt')}</div><div class="grow"><div class="title">${esc(nextBill.name)}</div>
    <div class="meta">Due ${fmtDate(nextBill.due)} · ${esc(nextBill.recurrence)}</div></div>
    <b>${money(nextBill.amount)}</b>
    <button class="chip" onclick="confirmBill(${jsq(nextBill.id)})">Pay</button></div>
    <div style="padding:0 2px 12px">${duePill(nextBill)}</div></div>` : ''}
  <h2 class="section">Recent</h2>
  <div class="card" style="padding:8px 20px">
    ${recent.length ? recent.map(tx => txRow(tx, true)).join('') : '<div class="empty"><div class="big">' + icon('leaf') + '</div>Nothing yet. Tap Add money when cash or bKash money comes in.</div>'}
  </div>`;
}

function viewActivity() {
  const f = actFilter;
  let txs = sortedTx();
  const isPeople = t => ['borrow', 'lend', 'repay', 'repaid'].includes(t.type);
  if (f.type === 'in') txs = txs.filter(t => C.isIncome(t));
  else if (f.type === 'out') txs = txs.filter(t => C.isSpending(t));
  else if (f.type === 'people') txs = txs.filter(isPeople);
  if (f.q) {
    const q = f.q.toLowerCase();
    txs = txs.filter(t => (txLabel(t) + ' ' + (t.note || '') + ' ' + (t.person || '') + ' ' + (catById(t.categoryId)?.name || '')).toLowerCase().includes(q));
  }
  if (f.day) txs = txs.filter(t => t.date === f.day);
  let tin = 0, tout = 0, borrowed = 0, lent = 0;
  for (const t of txs) {
    if (t.type === 'income') tin += t.amount;
    else if (t.type === 'expense') tout += t.amount;
    else if (t.type === 'borrow') borrowed += t.amount;
    else if (t.type === 'lend') lent += t.amount;
  }
  const filtered = f.type !== 'all' || !!f.q || !!f.day;
  let calHtml = '';
  if (f.mode === 'calendar') {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + (f.calOffset || 0));
    const y = base.getFullYear(), m = base.getMonth();
    const days = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay();
    const monthName = base.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    calHtml = `<div class="card cal-card">
      <div class="cal-head"><button class="iconbtn" aria-label="Previous month" onclick="calNav(-1)" ${(f.calOffset || 0) <= -36 ? 'disabled' : ''}>${icon('arrow-right', 'flip')}</button>
        <b>${monthName}</b>
        <button class="iconbtn" aria-label="Next month" onclick="calNav(1)" ${f.calOffset >= 0 ? 'disabled' : ''}>${icon('arrow-right')}</button></div>
      <div class="cal cal-week">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => `<span>${d}</span>`).join('')}</div>
      <div class="cal">${'<div></div>'.repeat(first)}`;
    const byDay = new Map(); /* one pass, not a scan per calendar cell */
    for (const t of S.transactions) {
      if (!t.date.startsWith(`${y}-${String(m + 1).padStart(2, '0')}-`)) continue;
      const cell = byDay.get(t.date) || { net: 0, people: false };
      if (t.type === 'income') cell.net += t.amount;
      else if (t.type === 'expense') cell.net -= t.amount;
      else if (isPeople(t)) cell.people = true;
      byDay.set(t.date, cell);
    }
    for (let d = 1; d <= days; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const cell = byDay.get(iso), net = cell ? cell.net : 0, peopleDay = cell ? cell.people : false;
      calHtml += `<button class="d ${iso === todayISO() ? 'today' : ''} ${f.day === iso ? 'sel' : ''}"
        aria-label="${fmtDate(iso)}${net ? ', net ' + moneyText(net, { show: true }) : ''}"
        onclick="actDay(${jsq(iso)})"><span class="dnum">${d}</span>
        ${net ? `<span class="amt ${net > 0 ? 'pos' : ''}">${money(net, { plus: true })}</span>` : ''}
        ${peopleDay ? '<span class="people-dot" title="Borrowed / lent this day"></span>' : ''}</button>`;
    }
    calHtml += `</div><p class="small" style="margin:10px 2px 0">Daily totals are income minus spending.
      Borrowed/lent money is marked with a dot and not counted.</p></div>`;
  }
  return `${topbar('Activity')}
  <div class="card"><div class="label">${filtered ? 'Filtered totals' : 'All time'} · income and spending only</div>
    <div style="display:flex;gap:22px;margin-top:6px;flex-wrap:wrap">
      <span>In <span class="pos"><b>${money(tin, { plus: true })}</b></span></span>
      <span>Out <b>${money(-tout)}</b></span>
      <span class="sub">${txs.length} entr${txs.length === 1 ? 'y' : 'ies'} shown</span></div>
    ${(borrowed || lent) ? `<div class="small" style="margin-top:6px">Not counted above:
      ${borrowed ? `borrowed <b>${money(borrowed, { plus: true })}</b>` : ''}${borrowed && lent ? ' · ' : ''}${lent ? `lent <b>${money(-lent)}</b>` : ''}
      — that money is tracked in People.</div>` : ''}</div>
  <div class="search-wrap">${icon('search')}
    <input placeholder="Search name, person, category…" value="${esc(f.q)}" aria-label="Search entries"
      oncompositionstart="this.dataset.composing='1'"
      oncompositionend="delete this.dataset.composing;actFilter.q=this.value;renderActivityList()"
      oninput="if(this.dataset.composing)return;actFilter.q=this.value;renderActivityList()">
    ${f.q ? `<button class="search-clear" aria-label="Clear search"
      onclick="actFilter.q='';render()">${icon('x')}</button>` : ''}</div>
  <div class="seg" data-seg="act-type" style="margin-bottom:12px">
    ${[['all', 'All'], ['in', 'In'], ['out', 'Out'], ['people', 'People']].map(([k, l]) =>
      `<button class="${f.type === k ? 'on' : ''}" onclick="actFilter.type=${jsq(k)};render()">${l}</button>`).join('')}
  </div>
  <div class="seg" data-seg="act-mode" style="margin-bottom:14px">
    <button class="${f.mode === 'list' ? 'on' : ''}" onclick="actFilter.mode='list';actFilter.day=null;render()">List</button>
    <button class="${f.mode === 'calendar' ? 'on' : ''}" onclick="actFilter.mode='calendar';render()">Calendar</button>
  </div>
  ${calHtml}
  ${f.day ? `<p class="small">Showing <b>${fmtDate(f.day)}</b>${f.q || f.type !== 'all' ? ' with the other filters above' : ''} ·
    <button style="color:var(--ember);font-weight:700" onclick="actFilter.day=null;render()">clear day</button></p>` : ''}
  <div class="card" id="act-list" style="padding:8px 20px;margin-top:12px">
    ${txs.length ? txs.map(tx => txRow(tx, true)).join('') : '<div class="empty">No entries match.</div>'}
  </div>`;
}
function renderActivityList() {
  const inp0 = document.querySelector('.search-wrap input');
  const start = inp0 ? inp0.selectionStart : null, end = inp0 ? inp0.selectionEnd : null;
  render();
  const inp = document.querySelector('.search-wrap input');
  if (inp && start !== null) { inp.focus({ preventScroll: true });
    try { inp.setSelectionRange(start, end); } catch (e) {} }
}
function actDay(iso) { actFilter.day = actFilter.day === iso ? null : iso; render(); }
function calNav(dir) { actFilter.calOffset = Math.max(-36, Math.min(0, (actFilter.calOffset || 0) + dir)); render(); }

function viewPlan() {
  const tabs = [['budgets', 'Budgets'], ['goals', 'Goals'], ['bills', 'Bills'], ['splits', 'Splits']];
  let body = '';
  if (planTab === 'budgets') {
    body = `<div class="grid2">${S.budgets.map(b => {
      const st = C.budgetState(b, S.transactions, monthISO());
      const cat = catById(b.categoryId);
      return `<button class="tile" onclick="budgetActions(${jsq(b.id)})">
        <div class="tile-ic">${iconFor(cat?.icon || 'receipt')}</div><div class="t">${esc(cat?.name || 'Budget')}</div>
        <div class="m">${money(st.spent)} of ${money(st.effective)}${b.rollover ? ' · rollover' : ''}</div>
        <div class="bar"><i class="${st.pct > 100 ? 'over' : st.pct > 80 ? 'warn' : ''}" style="width:${Math.min(100, st.pct)}%"></i></div>
        <div class="m">${st.left >= 0 ? money(st.left) + ' left' : money(-st.left) + ' over — tap to cover'}</div></button>`;
    }).join('')}</div>
    ${S.budgets.length ? '' : '<div class="empty">No budgets yet. A soft limit beats a guilt trip.</div>'}
    <button class="cta ghost" onclick="budgetForm()">+ New budget</button>`;
  } else if (planTab === 'goals') {
    body = S.goals.map(g => {
      const monthly = C.goalMonthly(g, new Date());
      const pct = g.target ? Math.min(100, Math.round(g.saved / g.target * 100)) : 0;
      const dd = g.deadline ? daysUntil(g.deadline) : null;
      return `<div class="card"><div style="display:flex;gap:13px;align-items:center">
        <div class="badge">${iconFor(g.icon || 'plan')}</div><div class="grow" style="flex:1">
        <div class="title" style="font-weight:600">${esc(g.name)} ${g.kind === 'semester' ? '<span class="pill">semester</span>' : ''}</div>
        <div class="meta sub">${money(g.saved)} of ${money(g.target)} · ${money(monthly)}/month</div>
        ${g.deadline ? `<div style="margin-top:7px"><span class="pill ${dd < 0 ? 'over' : dd <= 30 ? 'warn' : ''}">${icon('calendar')} ${fmtDate(g.deadline)}${dd >= 0 ? ' · ' + dd + ' days left' : ' · overdue'}</span></div>` : '<div class="meta sub">No deadline set</div>'}</div></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div style="display:flex;gap:8px">${g.saved >= g.target
          ? '<span class="pill"><span class="dot"></span>Goal reached</span>'
          : `<button class="chip" onclick="goalContribute(${jsq(g.id)})">Add money</button>`}
        <button class="chip" onclick="goalActions(${jsq(g.id)})" aria-label="Goal actions">${icon('more')}</button></div></div>`;
    }).join('') + `<button class="cta ghost" onclick="goalForm('goal')">+ New goal</button>
    <button class="cta ghost" onclick="goalForm('semester')">+ Semester / exam fee</button>`;
  } else if (planTab === 'bills') {
    body = `<div class="card" style="padding:8px 20px">${S.bills.length ? S.bills.map(b => `
      <div class="row"><div class="badge">${icon('receipt')}</div><div class="grow"><div class="title">${esc(b.name)}</div>
      <div class="meta">Due ${fmtDate(b.due)} · ${esc(b.recurrence)} · ${esc(accById(b.accountId)?.name || '')}</div>
      <div style="margin-top:6px">${duePill(b)}</div></div>
      <b>${money(b.amount)}</b>${b.active ? `<button class="chip" onclick="confirmBill(${jsq(b.id)})">Pay</button>` : ''}
      <button class="iconbtn" style="width:38px;height:38px" aria-label="Bill actions" onclick="billActions(${jsq(b.id)})">${icon('more')}</button></div>`).join('')
      : '<div class="empty">No bills. Rent, internet, recharge — add them once.</div>'}</div>
      <button class="cta ghost" onclick="billForm()">+ New bill</button>`;
  } else {
    body = (S.splits.length ? '' : '<div class="card empty"><div class="big">' + icon('people') + '</div>No splits yet. Split a dinner or rickshaw and Brokely tracks who owes their share.</div>') + S.splits.map(sp => {
      const shares = C.splitShares(sp.total, sp.people.length + 1);
      const settled = (sp.settlements || []).reduce((s, x) => s + x.amount, 0);
      const owed = sp.total - shares[0] - settled;
      return `<div class="card"><div class="title" style="font-weight:600">${esc(sp.title)}</div>
        <div class="sub">${money(sp.total)} split ${sp.people.length + 1} ways · your share ${money(shares[0])} · ${fmtDate(sp.date)}</div>
        <div class="sub" style="margin:6px 0">${[...sp.people.reduce((m, p, i) =>
          m.set(p, (m.get(p) || 0) + shares[i + 1]), new Map())]
          .map(([p, amt]) => `${esc(p)} ${money(amt)}`).join(' · ')}</div>
        ${owed > 0 ? `<span class="pill warn"><span class="dot"></span>${money(owed)} still to come back</span>
        <button class="chip" style="margin-left:8px" onclick="splitSettle(${jsq(sp.id)})">Got money back</button>`
        : '<span class="pill"><span class="dot"></span>Settled</span>'}
        <button class="chip" style="margin-left:8px" onclick="deleteSplit(${jsq(sp.id)})">Delete</button></div>`;
    }).join('') + settleUpCard() + `<button class="cta ghost" onclick="splitForm()">+ Split a bill</button>`;
  }
  return `${topbar('Plan')}
    <button class="card press" style="width:100%;text-align:left" onclick="go('people')">
      <div class="label" style="display:flex;align-items:center;gap:7px">${icon('people')} People</div>
      <div style="display:flex;gap:18px;margin-top:5px;flex-wrap:wrap">
        <span>You owe <b>${money(owedNet())}</b></span><span>Owes you <b class="pos">${money(owedToMe())}</b></span></div>
    </button>
    <div class="seg" data-seg="plan" style="margin-bottom:16px">${tabs.map(([k, l]) =>
      `<button class="${planTab === k ? 'on' : ''}" onclick="planTab=${jsq(k)};render()">${l}</button>`).join('')}</div>
    ${body}`;
}
function settleUpCard() {
  const ppl = people();
  const ME = '\u0000You';
  const balances = Object.create(null); balances[ME] = 0;
  Object.values(ppl).forEach(p => { balances[p.name] = -p.net; balances[ME] += p.net; });
  const moves = C.settleUp(balances).map(m => ({
    from: m.from === ME ? 'You' : m.from, to: m.to === ME ? 'You' : m.to, amount: m.amount }));
  if (!moves.length) return '';
  return `<div class="card"><div class="label">Settle up — fewest payments</div>
    ${moves.map(m => `<button class="kv kv-btn" onclick="personDetail(${jsq(m.from === 'You' ? m.to : m.from)})">
      <span>${esc(m.from)} ${icon('arrow-right')} ${esc(m.to)}</span><b>${money(m.amount)}</b></button>`).join('')}
    <p class="small" style="margin:8px 0 0">Tap a line to open that person's hisab and settle.</p></div>`;
}

function viewPeople() {
  const ppl = Object.values(people()).sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
  const iOwe = ppl.filter(p => p.net < 0), oweMe = ppl.filter(p => p.net > 0), settled = ppl.filter(p => p.net === 0);
  const net = owedToMe() - owedNet();
  const personRow = (p, action) => `<div class="row">
    <button class="badge" onclick="personDetail(${jsq(p.name)})" aria-label="${esc(p.name)}">${esc(p.name[0] || '?')}</button>
    <button class="grow" style="text-align:left" onclick="personDetail(${jsq(p.name)})">
      <div class="title">${esc(p.name)}</div><div class="meta">since ${fmtDate(p.lastDate) || '—'}</div></button>
    <b class="${p.net > 0 ? 'pos' : ''}">${money(Math.abs(p.net))}</b>
    <button class="chip" onclick="settlePerson(${jsq(p.name)})">${action}</button></div>`;
  return `${topbar('People')}
  <div class="card"><div class="label">Net position</div>
    <div class="hero-num" style="font-size:36px" data-count="${net}" data-count-key="net" data-count-plus="1">${money(net, { plus: true })}</div>
    <div class="sub">${net >= 0 ? 'Overall, people owe you.' : 'Overall, you owe people.'}</div>
    <div style="display:flex;gap:8px;margin-top:14px">
      <button class="chip" onclick="openFlow('borrow')">+ Borrowed</button>
      <button class="chip" onclick="openFlow('lend')">+ Lent</button></div></div>
  <h2 class="section">You owe · ${money(owedNet())}</h2>
  <div class="card" style="padding:8px 20px">${iOwe.length ? iOwe.map(p => personRow(p, 'Pay back')).join('') : '<div class="empty">You owe nobody. Clean slate.</div>'}</div>
  <h2 class="section">Owes you · ${money(owedToMe())}</h2>
  <div class="card" style="padding:8px 20px">${oweMe.length ? oweMe.map(p => personRow(p, 'Got it back')).join('') : '<div class="empty">Nobody owes you right now.</div>'}</div>
  ${settled.length ? `<h2 class="section">Settled</h2><div class="card" style="padding:8px 20px">
    ${settled.map(p => `<div class="row"><div class="badge">${esc(p.name[0])}</div>
      <button class="grow" style="text-align:left" onclick="personDetail(${jsq(p.name)})"><div class="title">${esc(p.name)}</div>
      <div class="meta">all square</div></button><span class="pill"><span class="dot"></span>Settled</span></div>`).join('')}</div>` : ''}`;
}

function breakdowns() { /* where it went + where it came from, one scan */
  const spend = new Map(), source = new Map();
  for (const tx of S.transactions) {
    const map = tx.type === 'expense' ? spend : tx.type === 'income' ? source : null;
    if (!map) continue;
    const name = catById(tx.categoryId)?.name || tx.note || 'Other';
    const r = map.get(name) || { name, total: 0, count: 0 };
    r.total += tx.amount; r.count++; map.set(name, r);
  }
  const sorted = m => [...m.values()].sort((a, b) => b.total - a.total);
  return { went: sorted(spend), came: sorted(source) };
}
function viewYou() {
  const { went, came } = breakdowns();
  const sf = safe();
  const tin = came.reduce((s, x) => s + x.total, 0), tout = went.reduce((s, x) => s + x.total, 0);
  const kept = tin ? Math.round((tin - tout) / tin * 100) : 0;
  const bd = rows => rows.length ? rows.map(r => `<button class="row" style="width:100%;text-align:left" onclick="drillName(${jsq(r.name)})">
    <div class="grow"><div class="title">${esc(r.name)}</div><div class="meta">${r.count} time${r.count > 1 ? 's' : ''} · avg ${money(Math.round(r.total / r.count))}</div></div>
    <b>${money(r.total)}</b></button>`).join('') : '<div class="empty">Nothing yet.</div>';
  return `${topbar('You')}
  <div class="card"><div class="label">Insights</div>
    <div style="display:flex;gap:20px;margin:8px 0;flex-wrap:wrap">
      <span>Kept <b class="pos">${kept}%</b></span><span>In <b>${money(tin)}</b></span><span>Out <b>${money(tout)}</b></span></div>
    <div class="sub">Safe to spend ${money(sf.perDay)}/day · ${sf.daysLeft} days left in cycle.</div></div>
  <h2 class="section">Where it went</h2><div class="card" style="padding:8px 20px">${bd(went)}</div>
  <h2 class="section">Where it came from</h2><div class="card" style="padding:8px 20px">${bd(came)}</div>
  <h2 class="section">Accounts · ${money(balance())}</h2>
  <div class="grid2">${liveAccounts().map(a => `<button class="tile" onclick="accountActions(${jsq(a.id)})">
    <div class="tile-ic">${iconFor(a.icon)}</div><div class="t">${esc(a.name)}</div>
    <div class="m">${money(accBalance(a))}</div></button>`).join('')}</div>
  <button class="cta ghost" onclick="accountForm()">+ New account</button>
  <h2 class="section">Names</h2>
  <div class="card" style="padding:8px 20px">
    <div class="row"><div class="grow"><div class="title">Categories & sources</div>
    <div class="meta">${S.categories.filter(c => !c.archived).length} names — rename or merge anytime</div></div>
    <button class="chip" onclick="namesSheet()">Manage</button></div>
    <div class="row"><div class="grow"><div class="title">People</div>
    <div class="meta">You owe ${money(owedNet())} · Owes you ${money(owedToMe())}</div></div>
    <button class="chip" onclick="go('people')">Open</button></div>
  </div>
  <h2 class="section">Settings</h2>
  <div class="card" style="padding:8px 20px">
    <div class="row setting-stack"><div class="grow"><div class="title">Currency sign</div><div class="meta">Shown before amounts</div></div>
      <div class="chips" style="margin:0">${CURRENCIES.map(c =>
        `<button class="chip ${S.settings.currency === c ? 'on' : ''}" onclick="setCurrency(${jsq(c)})">${c || 'none'}</button>`).join('')}</div></div>
    <div class="row"><div class="grow"><div class="title">Region preset</div>
      <div class="meta">${S.settings.region === 'bd' ? 'Bangladesh — bKash, Nagad, cha' : 'Global'}</div></div>
      <button class="chip" onclick="switchRegion(${jsq(S.settings.region === 'bd' ? 'global' : 'bd')})">
      Switch to ${S.settings.region === 'bd' ? 'Global' : 'Bangladesh'}</button></div>
    <div class="row"><div class="grow"><div class="title">Appearance</div><div class="meta">Dark is home</div></div>
      <div class="seg" data-seg="theme" style="width:170px">
        <button class="${S.settings.theme === 'dark' ? 'on' : ''}" onclick="setTheme('dark')">Dark</button>
        <button class="${S.settings.theme === 'light' ? 'on' : ''}" onclick="setTheme('light')">Light</button></div></div>
    <div class="row"><div class="grow"><div class="title">Hide balances</div><div class="meta">For public transport eyes</div></div>
      <span class="switch-wrap"><span class="switch-state">${S.settings.hide ? 'On' : 'Off'}</span>
      <button class="switch ${S.settings.hide ? 'on' : ''}" role="switch" aria-checked="${S.settings.hide}"
        aria-label="Hide balances" onclick="toggleHide()"><i></i></button></span></div>
    <div class="row"><div class="grow"><div class="title">Safety buffer</div>
      <div class="meta">Kept out of safe-to-spend · ${money(S.settings.buffer || 0)}</div></div>
      <button class="chip" onclick="bufferForm()">Change</button></div>
    <div class="row"><div class="grow"><div class="title">Allowance day</div>
      <div class="meta">Cycle restarts on day ${S.settings.cycleDay || 1}</div></div>
      <button class="chip" onclick="cycleForm()">Change</button></div>
  </div>
  ${window.brokelyInstalled && !brokelyInstalled() ? `<h2 class="section">Install</h2>
  <div class="card" style="padding:8px 20px">
    <div class="row"><div class="grow"><div class="title">Install Brokely</div>
    <div class="meta">Home-screen app, works offline</div></div>
    <button class="chip" onclick="brokelyInstall()">Install</button></div>
  </div>` : ''}
  <h2 class="section">Your data</h2>
  <div class="card" style="padding:8px 20px">
    <div class="row"><div class="grow"><div class="title">Export CSV</div><div class="meta">Every entry, with names</div></div>
      <button class="chip" onclick="exportCSV()">Export</button></div>
    <div class="row"><div class="grow"><div class="title">Backup (JSON)</div><div class="meta">Full restore file</div></div>
      <button class="chip" onclick="exportBackup()">Export</button>
      <button class="chip" onclick="importBackup()">Import</button></div>
    <div class="row"><div class="grow"><div class="title">Reset</div><div class="meta">Clear everything, start over</div></div>
      <button class="chip danger" onclick="resetAll()">Reset</button></div>
  </div>
  <p class="small" style="text-align:center;margin-top:18px">Your data stays on this device. No bank login, ever.<br>Brokely 1.2.3 · student money, sorted</p>`;
}
function drillName(name) { actFilter = { q: name, type: 'all', mode: 'list', day: null, calOffset: 0 }; go('activity'); }
function setCurrency(c) { S.settings.currency = c; save(); render(); }
function setTheme(t) { S.settings.theme = t; save(); render(); }
function switchRegion(region) {
  const fresh = defaultState(region);
  const have = new Set(S.categories.map(c => c.name.toLowerCase()));
  fresh.categories.forEach(c => { if (!have.has(c.name.toLowerCase())) S.categories.push(c); });
  const haveAcc = new Set(S.accounts.map(a => a.name.toLowerCase()));
  fresh.accounts.forEach(a => { if (!haveAcc.has(a.name.toLowerCase())) S.accounts.push(a); });
  S.settings.region = region; save(); render();
  toast(region === 'bd' ? 'Bangladesh preset on' : 'Global preset on');
}

/* ---------- Onboarding ---------- */
let ob = { step: 0, level: '', living: '', incomeType: '', region: 'bd', sample: null };
function viewOnboarding() {
  const steps = [
    { title: 'Student money, sorted.', sub: 'Know what you can spend today — without the guilt trip.', opts: null },
    { title: 'Where are you studying?', key: 'level', opts: ['School', 'College', 'University'] },
    { title: 'How do you live?', key: 'living', opts: ['Family home', 'Hall', 'Mess / hostel', 'Flat / roommates'] },
    { title: 'Money comes in as…', key: 'incomeType', opts: ['Allowance', 'Tuition / teaching', 'Freelance', 'Part-time', 'Irregular — it varies'] },
    { title: 'Your world', key: 'region', opts: [['bd', 'Bangladesh — ৳, bKash, Nagad, cha'], ['global', 'Global — Cash, Bank, Card']] },
    { title: 'Start how?', key: 'sample', opts: [[true, 'Sample month — explore first'], [false, 'Fresh — my real money']] },
  ];
  const s = steps[ob.step];
  return `<div class="onboard">
    <div class="wordmark" style="font-size:34px">br<span class="o">o</span>kely</div>
    <div class="progress-dots">${steps.map((_, i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>
    <h1 style="font-size:30px;letter-spacing:-.6px;margin:6px 0">${s.title}</h1>
    ${s.sub ? `<p class="sub" style="font-size:16px">${s.sub}</p>` : ''}
    <div style="margin-top:18px">
    ${s.opts ? s.opts.map(o => {
      const [val, label] = Array.isArray(o) ? o : [o, o];
      return `<button class="opt ${ob[s.key] === val ? 'on' : ''}" aria-pressed="${ob[s.key] === val}" onclick="obPick(${jsq(s.key)},${typeof val === 'boolean' ? val : `${jsq(val)}`})">${label}</button>`;
    }).join('') : ''}
    </div>
    <button class="cta" onclick="obNext()" ${(s.opts && ob[s.key] === '') || (s.key === 'sample' && ob.sample === null) ? 'disabled' : ''}>${ob.step === steps.length - 1 ? 'Start using Brokely' : 'Continue'}</button>
    ${s.opts && (ob[s.key] === '' || (s.key === 'sample' && ob.sample === null)) ? '<p class="small" style="text-align:center">Pick one to continue.</p>' : ''}
    ${ob.step > 0 ? '<button class="cta ghost" onclick="ob.step--;render()">Back</button>' : ''}
    <p class="small" style="text-align:center">Offline-first. No account, no bank login.</p>
  </div>`;
}
function obPick(key, val) { ob[key] = val; render(); }
let obDone = false;
function obNext() {
  if (ob.step < 5) { ob.step++; render(); return; }
  if (obDone) return; obDone = true;
  clearToasts();
  S = defaultState(ob.region);
  S.onboarded = true;
  S.settings.level = ob.level; S.settings.living = ob.living; S.settings.incomeType = ob.incomeType;
  if (ob.sample) sampleData(S);
  save(); view = 'today'; render();
  toast(ob.sample ? 'Sample month loaded' : 'Welcome to Brokely');
}
function clearSample() {
  if (!S.sample) return;
  clearToasts();
  const keep = S.settings;
  S = defaultState(keep.region); S.onboarded = true; S.settings = keep; save(); render();
  toast('Fresh start — your real money now');
}

/* ---------- Sheets & flows ---------- */
function req(id, ok) { const b = document.getElementById(id); if (b) b.disabled = !ok; }
const val = id => (document.getElementById(id)?.value || '').trim();
let lastFocus = null, sheetClearTimer = null;
let sheetSubmitted = '';
function sheetOnce(key) { /* rapid double-tap on a sheet CTA fires once */
  if (sheetSubmitted === key) return false;
  sheetSubmitted = key; return true;
}
function openSheet(html) {
  const sheet = elSheet;
  sheetSubmitted = '';
  clearTimeout(sheetClearTimer);
  if (!sheet.classList.contains('on')) lastFocus = document.activeElement;
  sheet.removeAttribute('inert'); sheet.removeAttribute('aria-hidden');
  sheet.innerHTML = '<div class="grab" aria-hidden="true"></div>' +
    '<button class="sheet-close" aria-label="Close" onclick="closeSheet()">' + icon('x') + '</button>' + html;
  sheet.style.transform = ''; elScrim.style.opacity = '';
  sheet.classList.add('on'); elScrim.classList.add('on');
  document.body.classList.add('sheet-open');
  sheet.classList.remove('content-in'); void sheet.offsetWidth;
  sheet.classList.add('content-in');
  sheet.scrollTop = 0;
  const titleEl = sheet.querySelector('.sheet-title');
  sheet.setAttribute('aria-label', titleEl ? titleEl.textContent.trim() : 'Panel');
  const auto = sheet.querySelector('[autofocus]');
  if (auto) setTimeout(() => auto.focus({ preventScroll: true }), 60);
  else sheet.querySelector('.sheet-close')?.focus({ preventScroll: true });
}
function closeSheet() {
  const sheet = elSheet;
  if (!sheet.classList.contains('on')) return;
  sheet.classList.remove('on', 'dragging'); elScrim.classList.remove('on');
  document.body.classList.remove('sheet-open');
  sheet.setAttribute('inert', ''); sheet.setAttribute('aria-hidden', 'true');
  requestAnimationFrame(() => { sheet.style.transform = ''; elScrim.style.opacity = ''; });
  /* Remove content once closed: no invisible operable controls, and
     hide-balances can never leak through a closed sheet. */
  clearTimeout(sheetClearTimer);
  sheetClearTimer = setTimeout(() => {
    if (!sheet.classList.contains('on')) sheet.innerHTML = '';
  }, 560);
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
/* Generic destructive-action confirmation. */
let pendingConfirm = null;
function confirmSheet(title, body, cta, fn) {
  pendingConfirm = fn;
  openSheet(`<h3 class="sheet-title">${esc(title)}</h3><p class="sub">${esc(body)}</p>
    <button class="cta danger-cta" onclick="doConfirm()">${esc(cta)}</button>
    <button class="cta ghost" onclick="closeSheet()">Keep it</button>`);
}
function doConfirm() { const fn = pendingConfirm; pendingConfirm = null; if (fn) fn(); }
/* Confirm, delete from list, toast with undo that restores in place.
   after(gone) may do extra cleanup and return its own undo step. */
function confirmDelete(list, id, title, body, cta, msg, after) {
  const i = list.findIndex(x => x.id === id), gone = list[i];
  if (!gone) return;
  confirmSheet(title, body, cta, () => {
    const undoAfter = after ? after(gone) : null;
    list.splice(i, 1); save(); closeSheet(); render();
    toast(msg, () => { list.splice(i, 0, gone); if (undoAfter) undoAfter(); save(); });
  });
}
elScrim.addEventListener('click', closeSheet);
document.addEventListener('keydown', e => {
  const sheet = elSheet;
  if (e.key === 'Escape') { closeSheet(); return; }
  if (e.key !== 'Tab' || !sheet.classList.contains('on')) return;
  /* aria-modal means Tab stays inside the sheet */
  const focusables = [...sheet.querySelectorAll(
    'button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null || el === document.activeElement);
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  else if (!sheet.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
});

/* Drag the sheet down to dismiss — follows the finger, springs back
   or closes with velocity, like iOS. */
(function sheetDrag() {
  const sheet = elSheet, scrim = elScrim;
  let startY = 0, dy = 0, lastY = 0, lastT = 0, vel = 0, dragging = false;
  sheet.addEventListener('pointerdown', e => {
    if (!e.target.closest('.grab, .sheet-title')) return;
    dragging = true; startY = lastY = e.clientY; lastT = performance.now(); dy = 0; vel = 0;
    sheet.classList.add('dragging');
    sheet.setPointerCapture(e.pointerId);
  });
  sheet.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now();
    vel = (e.clientY - lastY) / Math.max(1, now - lastT);
    lastY = e.clientY; lastT = now;
    dy = Math.max(0, e.clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
    scrim.style.opacity = String(Math.max(0, 1 - dy / 420));
  });
  const release = () => {
    if (!dragging) return;
    dragging = false; sheet.classList.remove('dragging');
    if (dy > 110 || vel > 0.55) closeSheet();
    else { sheet.style.transform = ''; scrim.style.opacity = ''; }
  };
  sheet.addEventListener('pointerup', release);
  sheet.addEventListener('pointercancel', release);
})();

let flow = null;
const FLOW_META = {
  income: { title: 'Add money', q: 'Where from?', cta: 'Add to balance', explain: 'Money that is yours — allowance, tuition, a gift. Your balance goes up.' },
  expense: { title: 'Spent', q: 'What is it for? Name it', cta: 'Log spending', explain: 'Name it once — next time it is one tap.' },
  borrow: { title: 'Borrowed', q: 'From whom?', cta: 'Add borrowed money', explain: 'Balance goes up, but this is not income. Safe-to-spend sets it aside — you will pay it back.' },
  lend: { title: 'Lent', q: 'To whom?', cta: 'Log lent money', explain: 'Balance goes down, but this is not spending. They owe you.' },
  transfer: { title: 'Move money', q: 'To which account?', cta: 'Move', explain: 'Between your own accounts. Only the fee (cash-out) leaves your total.' },
  repay: { title: 'Pay back', q: 'To whom?', cta: 'Pay back', explain: 'Returning borrowed money. Balance goes down; it is not spending.' },
  repaid: { title: 'Got it back', q: 'From whom?', cta: 'Add it back', explain: 'They returned your money. Balance goes up; it is not income.' },
};
function openFlow(type, prefill) {
  if (!FLOW_META[type]) type = 'expense';
  flow = Object.assign({ type, amount: '', accountId: liveAccounts()[0]?.id, toAccountId: liveAccounts()[1]?.id,
    categoryId: null, person: '', note: '', fee: '', date: todayISO() }, prefill || {});
  if (!liveAccounts().some(a => a.id === flow.accountId)) flow.accountId = liveAccounts()[0]?.id;
  if (!liveAccounts().some(a => a.id === flow.toAccountId) || flow.toAccountId === flow.accountId)
    flow.toAccountId = liveAccounts().find(a => a.id !== flow.accountId)?.id;
  if (flow.categoryId && catById(flow.categoryId)?.archived) flow.categoryId = null;
  renderFlow();
}
const PERSON_FLOWS = ['borrow', 'lend', 'repay', 'repaid'];
function flowCats() {
  const kind = flow.type === 'income' ? 'source' : 'spend';
  return S.categories.filter(c => !c.archived && c.kind === kind);
}
function recentNames() {
  const seen = [], out = [];
  sortedTx().forEach(tx => {
    if ((flow.type === 'expense' && tx.type === 'expense') || (flow.type === 'income' && tx.type === 'income')) {
      const key = tx.categoryId + tx.note;
      if (!seen.includes(key) && out.length < 4) { seen.push(key); out.push(tx); }
    }
  });
  return out;
}
function renderFlow() {
  const m = FLOW_META[flow.type];
  const amt = parseAmt(flow.amount);
  const delta = C.accountDelta({ type: flow.type, amount: amt, fee: parseAmt(flow.fee) });
  const peopleNames = derived().personNames;
  let nameSection = '';
  if (flow.type === 'expense' || flow.type === 'income') {
    const rec = recentNames();
    nameSection = `<div class="field"><span class="label">${m.q}</span>
      ${rec.length ? `<div class="chips">${rec.map(tx => `<button class="chip" onclick="flowRepeat(${jsq(tx.id)})">${icon('repeat')} ${esc(txLabel(tx))} ${money(tx.amount)}</button>`).join('')}</div>` : ''}
      <div class="chips">${flowCats().map(c => `<button class="chip ${flow.categoryId === c.id ? 'on' : ''}"
        onclick="flow.categoryId=${jsq(c.id)};flow.note=${jsq(c.name)};renderFlow()">${iconFor(c.icon)} ${esc(c.name)}</button>`).join('')}
        <button class="chip new" onclick="newNameForm()">+ New</button></div>
      <input placeholder="${flow.type === 'income' ? 'Or type a source — allowance, tuition, coaching…' : 'Or type a name — cha, photocopy, bus…'}"
        value="${esc(flow.note)}" oninput="flow.note=this.value;flowSuggest(this.value)"><div id="suggest" class="small"></div></div>`;
  } else if (PERSON_FLOWS.includes(flow.type)) {
    nameSection = `<div class="field"><span class="label">${m.q}</span>
      ${peopleNames.length ? `<div class="chips">${peopleNames.map(n =>
        `<button class="chip ${flow.person === n ? 'on' : ''}" onclick="flow.person=${jsq(n)};renderFlow()">${esc(n)}</button>`).join('')}</div>` : ''}
      <input placeholder="e.g. Rahim" value="${esc(flow.person)}" oninput="flow.person=this.value;validateFlow()"></div>`;
  }
  openSheet(`<h3 class="sheet-title">${m.title}</h3><p class="sub">${m.explain}</p>
    <div class="amount-wrap"><span class="amount-sign">${esc(S.settings.currency)}</span>
    <input class="amount-big" inputmode="decimal" placeholder="0" aria-label="Amount" value="${esc(flow.amount)}"
      oninput="flow.amount=this.value;flowPreview()" autofocus></div>
    <div class="chips" style="justify-content:center">${[20, 50, 100, 500].map(v =>
      `<button class="chip" onclick="flow.amount=${jsq(v)};renderFlow()">${money(v * 100, { show: true })}</button>`).join('')}</div>
    ${nameSection}
    <div class="field"><span class="label">${flow.type === 'transfer' ? 'From' : 'Account'}</span>
      <div class="chips">${liveAccounts().map(a => `<button class="chip ${flow.accountId === a.id ? 'on' : ''}"
        onclick="flow.accountId=${jsq(a.id)};renderFlow()">${iconFor(a.icon)} ${esc(a.name)} · ${money(accBalance(a))}</button>`).join('')}</div></div>
    ${flow.type === 'transfer' ? `<div class="field"><span class="label">To</span>
      <div class="chips">${liveAccounts().filter(a => a.id !== flow.accountId).map(a =>
        `<button class="chip ${flow.toAccountId === a.id ? 'on' : ''}" onclick="flow.toAccountId=${jsq(a.id)};renderFlow()">${iconFor(a.icon)} ${esc(a.name)}</button>`).join('')}</div></div>
      <div class="field"><span class="label">Fee (cash-out)</span>
      <input inputmode="decimal" placeholder="0 — optional" value="${esc(flow.fee)}" oninput="flow.fee=this.value;flowPreview()"></div>` : ''}
    <div class="field"><span class="label">Date</span>
      <input type="date" value="${flow.date}" max="${todayISO()}" aria-label="Date"
        onchange="flow.date=this.value;validateFlow()"></div>
    <p class="sub" id="flow-preview">New total: <b>${money(balance() + delta + (flow.type === 'transfer' ? amt : 0))}</b></p>
    <button class="cta" id="flow-cta" onclick="saveFlow()" ${flowValid() ? '' : 'disabled'}>${m.cta}</button>
    ${flowValid() ? '' : '<p class="small" style="text-align:center;margin-top:8px">Enter an amount' +
      (PERSON_FLOWS.includes(flow.type) ? ' and a person' : '') + ' to continue.</p>'}
    <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:12px">
      <input type="checkbox" id="save-fav" style="width:auto"> Save as favourite (one tap next time)</label>`);
}
function flowValid() {
  const amt = parseAmt(flow.amount);
  if (amt <= 0) return false;
  if (!liveAccounts().some(a => a.id === flow.accountId)) return false;
  if (PERSON_FLOWS.includes(flow.type) && !flow.person.trim()) return false;
  if (flow.type === 'transfer') {
    if (!liveAccounts().some(a => a.id === flow.toAccountId) ||
        flow.toAccountId === flow.accountId) return false;
    if (String(flow.fee).trim() && parseAmt(flow.fee) <= 0 &&
        !/^0(\.0{1,2})?$/.test(String(flow.fee).trim())) return false; /* no negative fee */
  }
  if (!flow.date || flow.date > todayISO()) return false; /* no future money */
  return true;
}
function validateFlow() { req('flow-cta', flowValid()); }
function flowPreview() { /* re-render only preview line to keep focus */
  validateFlow();
  const amt = parseAmt(flow.amount);
  const delta = C.accountDelta({ type: flow.type, amount: amt, fee: parseAmt(flow.fee) });
  const el = $('#flow-preview');
  if (el) el.innerHTML = `New total: <b>${money(balance() + delta + (flow.type === 'transfer' ? amt : 0))}</b>`;
}
function flowRepeat(txId) {
  const tx = S.transactions.find(t => t.id === txId);
  if (!tx) return;
  flow.amount = String(tx.amount / 100);
  flow.categoryId = catById(tx.categoryId)?.archived ? null : tx.categoryId;
  flow.accountId = liveAccounts().some(a => a.id === tx.accountId)
    ? tx.accountId : liveAccounts()[0]?.id;
  flow.note = tx.note || '';
  renderFlow();
}
function flowSuggest(v) {
  const el = $('#suggest'); if (!el || !v) { if (el) el.textContent = ''; return; }
  const hit = sortedTx().find(t => (t.note || '').toLowerCase().startsWith(v.toLowerCase()) && t.amount);
  if (!hit) { el.textContent = ''; return; }
  if (!catById(hit.categoryId)?.archived) flow.categoryId = hit.categoryId;
  if (liveAccounts().some(a => a.id === hit.accountId)) flow.accountId = hit.accountId;
  el.textContent = `Looks like ${txLabel(hit)} · ${moneyText(hit.amount)} · ${accById(flow.accountId)?.name || ''} — filled in for you.`;
}
function saveFlow() {
  if (!sheetOnce('saveFlow')) return;
  const amount = parseAmt(flow.amount);
  if (!flowValid()) { sheetSubmitted = ''; toast('Check the amount, person and date'); return; }
  let categoryId = flow.categoryId;
  if ((flow.type === 'expense' || flow.type === 'income') && flow.note.trim() && !categoryId) {
    const kind = flow.type === 'income' ? 'source' : 'spend';
    let cat = S.categories.find(c => c.kind === kind && c.name.toLowerCase() === flow.note.trim().toLowerCase());
    if (!cat) { cat = { id: uid(), name: flow.note.trim(), icon: 'receipt', kind, color: COLORS[0], archived: false }; S.categories.push(cat); }
    cat.archived = false; /* reusing a name brings it back */
    categoryId = cat.id;
  }
  const tx = { id: uid(), type: flow.type, amount, accountId: flow.accountId,
    toAccountId: flow.type === 'transfer' ? flow.toAccountId : undefined,
    fee: flow.type === 'transfer' ? parseAmt(flow.fee) : 0,
    categoryId: categoryId || undefined,
    person: PERSON_FLOWS.includes(flow.type) ? canonPerson(flow.person) : undefined,
    note: PERSON_FLOWS.includes(flow.type) ? '' : flow.note.trim(), date: flow.date || todayISO() };
  S.transactions.push(tx);
  let favId = null;
  if ($('#save-fav')?.checked && S.favourites.length < 8 && (flow.type === 'expense' || flow.type === 'income')) {
    favId = uid();
    S.favourites.push({ id: favId, name: flow.note.trim() || catById(categoryId)?.name || 'Favourite',
      amount, icon: catById(categoryId)?.icon || 'star', type: flow.type, accountId: flow.accountId, categoryId });
  }
  save(); closeSheet(); render();
  toast(`${FLOW_META[flow.type].title} ${moneyText(amount, { show: true })} saved`, () => {
    S.transactions = S.transactions.filter(t => t.id !== tx.id);
    if (favId) S.favourites = S.favourites.filter(f => f.id !== favId);
    save();
  });
}
function whatHappened() {
  openSheet(`<h3 class="sheet-title">What happened?</h3>
    <div class="field"><input id="quick-text" placeholder="Type it: cha 20 · borrowed 500 from Rahim · paid back 500 to Rahim"
      oninput="req('quick-go', !!C.parseQuickText(this.value))"
      onkeydown="if(event.key==='Enter')quickGo()"></div>
    <button class="cta ghost" id="quick-go" style="margin:0 0 16px" onclick="quickGo()" disabled>Use typed entry</button>
    ${[['income', 'arrow-down', 'I received money', 'Cash, bKash, bank — balance up'],
       ['borrow', 'people', 'I borrowed', 'From someone — tracked in People'],
       ['lend', 'arrow-right', 'I lent', 'To someone — they owe you'],
       ['expense', 'arrow-up', 'I spent', 'Cha, bus, lunch…'],
       ['transfer', 'swap', 'Move between accounts', 'Cash-out, top-up, shuffle']]
      .map(([t, i, title, sub]) => `<button class="pickrow" onclick="openFlow(${jsq(t)})">
        <span class="pic">${icon(i)}</span><span><span class="pt">${title}</span><br><span class="pm">${sub}</span></span></button>`).join('')}`);
}
function quickGo() {
  const text = $('#quick-text').value;
  const parsed = C.parseQuickText(text);
  if (!parsed) { toast('Add an amount — like "cha 20"'); return; }
  const acc = liveAccounts().find(a => parsed.accountHint && a.name.toLowerCase().includes(parsed.accountHint));
  const kind = parsed.type === 'income' ? 'source' : 'spend';
  const cat = S.categories.find(c => c.kind === kind && parsed.note &&
    (c.name.toLowerCase().includes(parsed.note.toLowerCase()) || parsed.note.toLowerCase().includes(c.name.toLowerCase().split(' ')[0])));
  openFlow(parsed.type, { amount: String(parsed.amount / 100), person: parsed.person || '',
    note: parsed.note || '', accountId: acc?.id || liveAccounts()[0]?.id, categoryId: cat?.id || null });
}
function explainSafe() {
  const sf = safe();
  openSheet(`<h3 class="sheet-title">Safe to spend — the maths</h3>
    <div class="kv"><span>Total balance</span><b>${money(sf.balance)}</b></div>
    <div class="kv"><span>− Bills due this cycle</span><b>${money(sf.billsReserved)}</b></div>
    <div class="kv"><span>− Goal set-asides / month</span><b>${money(sf.goalSetAside)}</b></div>
    <div class="kv"><span>− What you owe people</span><b>${money(sf.owed)}</b></div>
    <div class="kv"><span>− Safety buffer</span><b>${money(sf.buffer)}</b></div>
    <div class="kv"><span>= Free money</span><b>${money(sf.free)}</b></div>
    <div class="kv"><span>÷ Days left in cycle</span><b>${sf.daysLeft}</b></div>
    <div class="kv"><span>Safe per day</span><b class="pos">${money(sf.perDay)}</b></div>
    <button class="cta" onclick="closeSheet()">Got it</button>`);
}
function newNameForm() {
  const kind = flow.type === 'income' ? 'source' : 'spend';
  openSheet(`<h3 class="sheet-title">New ${kind === 'source' ? 'source' : 'spend'} name</h3>
    <div class="field"><span class="label">Name</span><input id="nn-name" placeholder="${kind === 'source' ? 'Coaching, Eid salami…' : 'Photocopy, rickshaw…'}" oninput="req('nn-save', !!this.value.trim())"></div>
    <div class="field"><span class="label">Icon</span><div class="chips" id="nn-icons">
      ${iconChips('nn-icons', ICONS, ICONS[0])}</div></div>
    <button class="cta" id="nn-save" onclick="saveNewName(${jsq(kind)})" disabled>Save name</button>
    <button class="cta ghost" onclick="renderFlow()">Back</button>`);
}
function pickChip(el, group) { document.querySelectorAll('#' + group + ' .chip').forEach(c => c.classList.remove('on')); el.classList.add('on'); }
const pickedId = group => document.querySelector('#' + group + ' .chip.on')?.dataset.id;
const pickedIcon = group => document.querySelector('#' + group + ' .chip.on')?.dataset.icon;
/* Account picker chips; selection is read back with pickedId(group). */
function accChips(group, selectedId, showBalance) {
  return liveAccounts().map(a => `<button class="chip ${a.id === selectedId ? 'on' : ''}" data-id="${esc(a.id)}"
    onclick="pickChip(this,'${group}')">${iconFor(a.icon)} ${esc(a.name)}${showBalance ? ' · ' + money(accBalance(a)) : ''}</button>`).join('');
}
function iconChips(group, icons, selected) {
  return icons.map(i => `<button class="chip icon-chip ${selected === i ? 'on' : ''}" data-icon="${i}"
    aria-label="${i} icon" onclick="pickChip(this,'${group}')">${icon(i)}</button>`).join('');
}
function saveNewName(kind) {
  const name = $('#nn-name').value.trim();
  if (!name) { toast('Give it a name'); return; }
  const iconName = pickedIcon('nn-icons') || 'receipt';
  let cat = S.categories.find(c => c.kind === kind && c.name.toLowerCase() === name.toLowerCase());
  if (!cat) { cat = { id: uid(), name, icon: iconName, kind, color: COLORS[S.categories.length % 8], archived: false }; S.categories.push(cat); }
  cat.archived = false; cat.icon = iconName; save();
  flow.categoryId = cat.id; flow.note = name; renderFlow();
  toast(`"${name}" saved — it will be here next time`);
}

/* ---------- Favourites, tx actions, people ---------- */
const favTapAt = {};
function logFavourite(id) {
  const f = S.favourites.find(x => x.id === id); if (!f || !(f.amount > 0)) return;
  const now = Date.now();
  if (now - (favTapAt[id] || 0) < 450) return; /* accidental double-tap */
  favTapAt[id] = now;
  if (!liveAccounts().some(a => a.id === f.accountId)) f.accountId = liveAccounts()[0]?.id;
  const tx = { id: uid(), type: f.type, amount: f.amount, accountId: f.accountId,
    categoryId: f.categoryId, note: f.name, date: todayISO() };
  S.transactions.push(tx); save(); render();
  toast(`${f.name} ${moneyText(f.amount, { show: true })} logged`, () => {
    S.transactions = S.transactions.filter(t => t.id !== tx.id); save();
  });
}
function favForm(editId) {
  const f = S.favourites.find(x => x.id === editId) || { name: '', amount: '', icon: 'star', type: 'expense', accountId: liveAccounts()[0]?.id };
  openSheet(`<h3 class="sheet-title">${editId ? 'Edit' : 'Add'} favourite</h3>
    <div class="field"><span class="label">Name</span><input id="fv-name" value="${esc(f.name)}" placeholder="Cha, bus, lunch…" oninput="checkFav()"></div>
    <div class="field"><span class="label">Amount</span><input id="fv-amt" inputmode="decimal" value="${f.amount ? f.amount / 100 : ''}" placeholder="0" oninput="checkFav()"></div>
    <div class="field"><span class="label">Icon</span><div class="chips" id="fv-icons">
      ${iconChips('fv-icons', ICONS, EMOJI_ICON[f.icon] || f.icon)}</div></div>
    <div class="field"><span class="label">Account</span><div class="chips" id="fv-acc">
      ${accChips('fv-acc', f.accountId)}</div></div>
    <button class="cta" id="fv-save" onclick="saveFav(${jsq(editId || '')})" ${f.name && f.amount ? '' : 'disabled'}>Save favourite</button>`);
}
function checkFav() { req('fv-save', !!val('fv-name') && amtVal('fv-amt') > 0); }
function saveFav(editId) {
  if (!sheetOnce('saveFav')) return;
  const name = $('#fv-name').value.trim();
  const amount = amtVal('fv-amt');
  if (!name || amount <= 0) { sheetSubmitted = ''; toast('Name and amount needed'); return; }
  const data = { name, amount, icon: pickedIcon('fv-icons') || 'star',
    type: 'expense', accountId: pickedId('fv-acc') || liveAccounts()[0]?.id };
  const apply = () => {
    if (editId) { const f0 = S.favourites.find(f => f.id === editId);
      if (!f0) { closeSheet(); render(); return; } Object.assign(f0, data); }
    else S.favourites.push({ id: uid(), ...data });
    save(); closeSheet(); render(); toast('Favourite saved');
  };
  if (amount >= 100000) confirmSheet('Big one-tap amount',
    `One tap will log ${moneyText(amount, { show: true })} for "${name}".`,
    'Save favourite', apply);
  else apply();
}
function favActions(id) {
  const i = S.favourites.findIndex(f => f.id === id);
  if (i < 0) return;
  openSheet(`<h3 class="sheet-title">${esc(S.favourites[i].name)}</h3>
    <button class="pickrow" onclick="favForm(${jsq(id)})"><span class="pt">Edit</span></button>
    <button class="pickrow" onclick="moveFav(${jsq(id)},-1)" ${i === 0 ? 'disabled' : ''}><span class="pt">Move earlier</span></button>
    <button class="pickrow" onclick="moveFav(${jsq(id)},1)" ${i >= S.favourites.length - 1 ? 'disabled' : ''}><span class="pt">Move later</span></button>
    <button class="pickrow" onclick="deleteFav(${jsq(id)})"><span class="pt danger">Delete</span></button>`);
}
function moveFav(id, dir) {
  const i = S.favourites.findIndex(f => f.id === id);
  if (i < 0 || i + dir < 0 || i + dir >= S.favourites.length) return;
  [S.favourites[i], S.favourites[i + dir]] = [S.favourites[i + dir], S.favourites[i]];
  save(); closeSheet(); render();
}
function deleteFav(id) {
  const gone = S.favourites.find(f => f.id === id); if (!gone) return;
  confirmDelete(S.favourites, id, `Delete favourite "${gone.name}"?`,
    'You can undo right after.', 'Delete favourite', 'Favourite deleted');
}
function txActions(id) {
  const tx = S.transactions.find(t => t.id === id); if (!tx) return;
  openSheet(`<h3 class="sheet-title">${esc(txLabel(tx))}</h3><p class="sub">${fmtDate(tx.date)} · ${money(C.accountDelta(tx), { plus: true })}</p>
    <button class="pickrow" onclick="editTx(${jsq(id)})"><span class="pt">Edit amount / date</span></button>
    <button class="pickrow" onclick="dupTx(${jsq(id)})"><span class="pt">Duplicate today</span></button>
    ${(tx.type === 'expense' || tx.type === 'income') ? `<button class="pickrow" onclick="starTx(${jsq(id)})"><span class="pt">Save as favourite</span></button>` : ''}
    <button class="pickrow" onclick="deleteTx(${jsq(id)})"><span class="pt danger">Delete</span></button>`);
}
function editTx(id) {
  const tx = S.transactions.find(t => t.id === id); if (!tx) return;
  openSheet(`<h3 class="sheet-title">Edit entry</h3>
    <div class="field"><span class="label">Amount</span><input id="et-amt" inputmode="decimal" value="${tx.amount / 100}" oninput="req('et-save', amtVal('et-amt') > 0)"></div>
    <div class="field"><span class="label">Date</span><input id="et-date" type="date" value="${tx.date}" max="${todayISO()}"></div>
    <div class="field"><span class="label">Note</span><input id="et-note" value="${esc(tx.note || '')}"></div>
    <button class="cta" id="et-save" onclick="saveEditTx(${jsq(id)})">Save</button>`);
}
function saveEditTx(id) {
  if (!sheetOnce('saveEditTx')) return;
  const tx = S.transactions.find(t => t.id === id); if (!tx) { closeSheet(); return; }
  const amount = amtVal('et-amt');
  const date = $('#et-date').value;
  if (amount <= 0 || !date || date > todayISO()) {
    sheetSubmitted = ''; toast('Amount and a past date needed'); return; }
  if (tx.splitShare && amount !== tx.amount) {
    sheetSubmitted = '';
    toast('Split amounts are fixed — remove or settle the split in Plan'); return; }
  if (tx.type === 'goal' && tx.goalId) { /* keep goal.saved in step */
    const g = S.goals.find(x => x.id === tx.goalId);
    if (g) g.saved = Math.max(0, g.saved + amount - tx.amount);
  }
  tx.amount = amount; tx.date = date; tx.note = $('#et-note').value.trim();
  save(); closeSheet(); render(); toast('Entry updated');
}
function dupTx(id) {
  if (!sheetOnce('dupTx')) return;
  const tx = S.transactions.find(t => t.id === id); if (!tx) return;
  /* A copy is a fresh entry: it must count in People on its own and
     not pretend to be part of the original split or goal set-aside. */
  const copy = { ...tx, id: uid(), date: todayISO() };
  delete copy.splitShare; delete copy.splitId; delete copy.goalId;
  S.transactions.push(copy);
  save(); closeSheet(); render(); toast('Duplicated for today');
}
function starTx(id) {
  if (!sheetOnce('starTx')) return;
  const tx = S.transactions.find(t => t.id === id); if (!tx) return;
  if (S.favourites.length >= 8) { toast('Favourites full (8) — remove one first'); return; }
  const apply = () => {
    S.favourites.push({ id: uid(), name: txLabel(tx), amount: tx.amount, icon: catById(tx.categoryId)?.icon || 'star',
      type: tx.type, accountId: tx.accountId, categoryId: tx.categoryId });
    save(); closeSheet(); render(); toast('Saved as favourite');
  };
  if (tx.amount >= 100000) confirmSheet('Big one-tap amount',
    `One tap will log ${moneyText(tx.amount, { show: true })} for "${txLabel(tx)}".`,
    'Save as favourite', apply);
  else apply();
}
function deleteTx(id) {
  const gone = S.transactions.find(t => t.id === id); if (!gone) return;
  if (gone.splitShare) { /* deleting one leg would break the split hisab */
    toast('Part of a split — remove or settle it in Plan'); return;
  }
  confirmDelete(S.transactions, id, `Delete "${txLabel(gone)}"?`,
    `${fmtDate(gone.date)} · ${moneyText(C.accountDelta(gone), { plus: true, show: true })}. Balances will change. You can undo right after.`,
    'Delete entry', 'Entry deleted', tx => {
      if (tx.type !== 'goal' || !tx.goalId) return null;
      const g = S.goals.find(x => x.id === tx.goalId);
      if (!g) return null;
      g.saved = Math.max(0, g.saved - tx.amount); /* money is back in balance */
      return () => { g.saved += tx.amount; };
    });
}
function personDetail(name) {
  const p = people()[name]; if (!p) return;
  const hist = sortedTx().filter(t => t.person === name);
  openSheet(`<h3 class="sheet-title">${esc(name)}</h3>
    <p class="sub">${p.net > 0 ? `Owes you <b class="pos">${money(p.net)}</b>` : p.net < 0 ? `You owe <b>${money(-p.net)}</b>` : 'All square'}</p>
    <div class="kv"><span>Borrowed from them</span><b>${money(p.borrowed)}</b></div>
    <div class="kv"><span>Lent to them</span><b>${money(p.lent)}</b></div>
    <div class="kv"><span>You paid back</span><b>${money(p.repaidByMe)}</b></div>
    <div class="kv"><span>They paid you back</span><b>${money(p.repaidToMe)}</b></div>
    ${p.splitOwedToMe ? `<div class="kv"><span>Split shares owed to you</span><b>${money(p.splitOwedToMe)}</b></div>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0">
      ${p.net !== 0 ? `<button class="chip" onclick="settlePerson(${jsq(name)})">${p.net < 0 ? 'Pay back' : 'Got it back'}</button>` : ''}
      <button class="chip" onclick="openFlow('borrow',{person:${jsq(name)}})">Borrow more</button>
      <button class="chip" onclick="openFlow('lend',{person:${jsq(name)}})">Lend more</button>
      <button class="chip" onclick="renamePerson(${jsq(name)})">Rename / merge</button></div>
    <h2 class="section" style="margin-top:6px">History</h2>
    ${hist.length ? hist.map(tx => txRow(tx, true)).join('') : '<div class="empty">No direct entries (split only).</div>'}`);
}
function settlePerson(name) {
  const p = people()[name]; if (!p || p.net === 0) return;
  const iOwe = p.net < 0, owed = Math.abs(p.net);
  openSheet(`<h3 class="sheet-title">${iOwe ? 'Pay back' : 'Got it back'} — ${esc(name)}</h3>
    <p class="sub">${iOwe ? 'You owe' : 'They owe you'} ${money(owed)}. Partial is fine.</p>
    <div class="amount-wrap"><span class="amount-sign">${esc(S.settings.currency)}</span>
    <input class="amount-big" id="sp-amt" inputmode="decimal" value="${owed / 100}"
      oninput="req('sp-save', amtVal('sp-amt') > 0 && amtVal('sp-amt') <= ${owed})"></div>
    <div class="field"><span class="label">Account</span><div class="chips" id="sp-acc">
      ${accChips('sp-acc', liveAccounts()[0]?.id)}</div></div>
    <button class="cta" id="sp-save" onclick="saveSettle(${jsq(name)},${iOwe})">${iOwe ? 'Pay back' : 'Got it back'}</button>`);
}
function saveSettle(name, iOwe) {
  if (!sheetOnce('saveSettle')) return;
  const p = people()[name];
  const amount = amtVal('sp-amt');
  if (!p || amount <= 0 || amount > Math.abs(p.net)) {
    sheetSubmitted = '';
    toast(p ? 'Amount must be up to ' + moneyText(Math.abs(p.net), { show: true })
            : 'Already settled'); return; }
  const tx = { id: uid(), type: iOwe ? 'repay' : 'repaid', amount,
    accountId: pickedId('sp-acc') || liveAccounts()[0]?.id,
    person: name, note: '', date: todayISO() };
  S.transactions.push(tx); save(); closeSheet(); render();
  toast(iOwe ? `Paid ${name} back` : `${name} paid you back`, () => {
    S.transactions = S.transactions.filter(t => t.id !== tx.id); save();
  });
}
function renamePerson(name) {
  openSheet(`<h3 class="sheet-title">Rename ${esc(name)}</h3>
    <p class="sub">Type an existing person's name to merge their hisab into one.</p>
    <div class="field"><input id="rp-name" value="${esc(name)}" oninput="req('rp-save', !!this.value.trim())"></div>
    <button class="cta" id="rp-save" onclick="saveRenamePerson(${jsq(name)})">Save</button>`);
}
function saveRenamePerson(old) {
  if (!sheetOnce('saveRenamePerson')) return;
  const typed = $('#rp-name').value.trim().replace(/\s+/g, ' '); if (!typed) return;
  const name = typed.toLowerCase() === old.toLowerCase() ? typed : canonPerson(typed);
  S.transactions.forEach(t => { if (t.person === old) t.person = name; });
  S.splits.forEach(sp => { sp.people = sp.people.map(p => p === old ? name : p);
    (sp.settlements || []).forEach(s => { if (s.person === old) s.person = name; }); });
  save(); closeSheet(); render(); toast('Renamed');
}

/* ---------- Plan actions ---------- */
function budgetForm() {
  const budgeted = new Set(S.budgets.map(b => b.categoryId));
  const cats = S.categories.filter(c => !c.archived && c.kind === 'spend' && !budgeted.has(c.id));
  if (!cats.length) {
    openSheet(`<h3 class="sheet-title">New budget</h3>
      <p class="sub">Every spend name already has a budget. Tap a budget to cover or delete it.</p>
      <button class="cta" onclick="closeSheet()">Got it</button>`);
    return;
  }
  openSheet(`<h3 class="sheet-title">New budget</h3>
    <div class="field"><span class="label">Category</span><div class="chips" id="bg-cat">
      ${cats.map((c, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-id="${esc(c.id)}" onclick="pickChip(this,'bg-cat')">${iconFor(c.icon)} ${esc(c.name)}</button>`).join('')}</div></div>
    <div class="field"><span class="label">Monthly limit</span><input id="bg-limit" inputmode="decimal" placeholder="0" oninput="req('bg-save', amtVal('bg-limit') > 0)"></div>
    <label class="small" style="display:flex;gap:8px;align-items:center">
      <input type="checkbox" id="bg-roll" style="width:auto" checked> Rollover unused money to next month</label>
    <button class="cta" id="bg-save" onclick="saveBudget()" disabled>Save budget</button>`);
}
function saveBudget() {
  if (!sheetOnce('saveBudget')) return;
  const limit = amtVal('bg-limit');
  const categoryId = pickedId('bg-cat');
  if (limit <= 0 || !categoryId || S.budgets.some(b => b.categoryId === categoryId)) {
    sheetSubmitted = ''; toast('Pick a name without a budget and set a limit'); return; }
  S.budgets.push({ id: uid(), categoryId,
    limit, rollover: $('#bg-roll').checked, createdMonth: monthISO(), coverAdjust: 0 });
  save(); closeSheet(); render(); toast('Budget set — soft limit, no guilt');
}
function budgetActions(id) {
  const b = S.budgets.find(x => x.id === id); if (!b) return;
  const st = C.budgetState(b, S.transactions, monthISO());
  const others = S.budgets.filter(x => x.id !== id);
  openSheet(`<h3 class="sheet-title">${esc(catById(b.categoryId)?.name || 'Budget')}</h3>
    <p class="sub">${money(st.spent)} of ${money(st.effective)} · ${st.left >= 0 ? money(st.left) + ' left' : money(-st.left) + ' over'}</p>
    ${st.left < 0 && others.length ? `<p class="label">Cover overspend from:</p>` + others.map(o => {
      const os = C.budgetState(o, S.transactions, monthISO());
      return `<button class="pickrow" onclick="coverBudget(${jsq(id)},${jsq(o.id)})"><span class="pt">${esc(catById(o.categoryId)?.name)}</span>
        <span class="pm">${money(os.left)} room</span></button>`;
    }).join('') : ''}
    <button class="pickrow" onclick="deleteBudget(${jsq(id)})"><span class="pt danger">Delete budget</span></button>`);
}
function coverBudget(toId, fromId) {
  if (!sheetOnce('coverBudget')) return;
  const to = S.budgets.find(b => b.id === toId), from = S.budgets.find(b => b.id === fromId);
  if (!to || !from) return;
  const need = -C.budgetState(to, S.transactions, monthISO()).left;
  const room = Math.max(0, C.budgetState(from, S.transactions, monthISO()).left);
  const move = Math.min(need, room);
  if (move <= 0) { sheetSubmitted = ''; toast('No room to cover from there'); return; }
  const mk = monthISO();
  [to, from].forEach(b => { if (b.coverMonth !== mk) { b.coverAdjust = 0; b.coverMonth = mk; } });
  to.coverAdjust = (to.coverAdjust || 0) + move;
  from.coverAdjust = (from.coverAdjust || 0) - move;
  save(); closeSheet(); render(); toast(`Covered ${moneyText(move, { show: true })} — back inside`);
}
function deleteBudget(id) {
  confirmDelete(S.budgets, id, 'Delete this budget?',
    'Spending history stays. You can undo right after.', 'Delete budget', 'Budget deleted');
}

function goalForm(kind) {
  openSheet(`<h3 class="sheet-title">${kind === 'semester' ? 'Semester / exam fee' : 'New goal'}</h3>
    <div class="field"><span class="label">Name</span><input id="gl-name" placeholder="${kind === 'semester' ? 'Semester fee' : 'New phone, cycle, course…'}" oninput="checkGoal()"></div>
    <div class="field"><span class="label">Target amount</span><input id="gl-target" inputmode="decimal" placeholder="0" oninput="checkGoal()"></div>
    <div class="field"><span class="label">Deadline (optional)</span><input id="gl-deadline" type="date"></div>
    <button class="cta" id="gl-save" onclick="saveGoal(${jsq(kind)})" disabled>Save</button>`);
}
function checkGoal() { req('gl-save', !!val('gl-name') && amtVal('gl-target') > 0); }
function saveGoal(kind) {
  if (!sheetOnce('saveGoal')) return;
  const name = $('#gl-name').value.trim();
  const target = amtVal('gl-target');
  if (!name || target <= 0) { sheetSubmitted = ''; toast('Name and target needed'); return; }
  S.goals.push({ id: uid(), name, target, saved: 0, deadline: $('#gl-deadline').value || '',
    kind, icon: kind === 'semester' ? 'cap' : 'plan' });
  save(); closeSheet(); render(); toast('Goal set');
}
function goalContribute(id) {
  const g = S.goals.find(x => x.id === id); if (!g) return;
  if (g.saved >= g.target) { toast('Goal already reached'); return; }
  openSheet(`<h3 class="sheet-title">Add to ${esc(g.name)}</h3>
    <p class="sub">${money(g.saved)} of ${money(g.target)} · suggested ${money(C.goalMonthly(g, new Date()))}/month</p>
    <div class="amount-wrap"><span class="amount-sign">${esc(S.settings.currency)}</span>
    <input class="amount-big" id="gc-amt" inputmode="decimal" placeholder="0"
      oninput="req('gc-save', amtVal('gc-amt') > 0)"></div>
    <div class="field"><span class="label">From account</span><div class="chips" id="gc-acc">
      ${accChips('gc-acc', liveAccounts()[0]?.id)}</div></div>
    <button class="cta" id="gc-save" onclick="saveGoalContribute(${jsq(id)})" disabled>Set aside</button>`);
}
function saveGoalContribute(id) {
  if (!sheetOnce('saveGoalContribute')) return;
  const g = S.goals.find(x => x.id === id); if (!g) { closeSheet(); return; }
  const wanted = amtVal('gc-amt');
  const amount = Math.min(wanted, Math.max(0, g.target - g.saved));
  if (amount <= 0) { sheetSubmitted = ''; toast('Enter an amount'); return; }
  g.saved += amount;
  const tx = { id: uid(), type: 'goal', amount, goalId: g.id,
    accountId: pickedId('gc-acc') || liveAccounts()[0]?.id,
    note: g.name, date: todayISO() };
  S.transactions.push(tx);
  save(); closeSheet(); render();
  toast(amount < wanted
    ? `Set aside ${moneyText(amount, { show: true })} — goal reached`
    : `Set aside for ${g.name}`, () => {
      g.saved -= amount;
      S.transactions = S.transactions.filter(t => t.id !== tx.id); save();
    });
}
function goalActions(id) {
  const g = S.goals.find(x => x.id === id); if (!g) return;
  openSheet(`<h3 class="sheet-title">${esc(g.name)}</h3>
    <button class="pickrow" onclick="deleteGoal(${jsq(id)})"><span class="pt danger">Delete goal</span></button>`);
}
function deleteGoal(id) {
  const gone = S.goals.find(g => g.id === id); if (!gone) return;
  /* Set-asides were deducted from accounts: deleting returns that money. */
  const setAsides = S.transactions.filter(t => t.type === 'goal' &&
    (t.goalId === id || (!t.goalId && t.note === gone.name)));
  confirmDelete(S.goals, id, `Delete goal "${gone.name}"?`,
    gone.saved ? 'Money set aside for it goes back into your accounts. You can undo right after.'
               : 'You can undo right after.',
    'Delete goal', 'Goal deleted — set-aside money returned', () => {
      const ids = new Set(setAsides.map(t => t.id));
      S.transactions = S.transactions.filter(t => !ids.has(t.id));
      return () => { S.transactions.push(...setAsides); };
    });
}

function billForm(editId) {
  const b = S.bills.find(x => x.id === editId) ||
    { name: '', amount: '', due: todayISO(), recurrence: 'monthly', accountId: liveAccounts()[0]?.id };
  openSheet(`<h3 class="sheet-title">${editId ? 'Edit' : 'New'} bill</h3>
    <div class="field"><span class="label">Name</span>
      <input id="bl-name" placeholder="Mess rent, internet, recharge…" value="${esc(b.name)}" oninput="checkBill()"></div>
    <div class="field"><span class="label">Amount</span>
      <input id="bl-amt" inputmode="decimal" placeholder="0" value="${b.amount ? b.amount / 100 : ''}" oninput="checkBill()"></div>
    <div class="field"><span class="label">Due date</span><input id="bl-due" type="date" value="${b.due}"></div>
    <div class="field"><span class="label">Repeats</span><div class="chips" id="bl-rec">
      ${['monthly', 'weekly', 'yearly', 'once'].map(r =>
        `<button class="chip ${b.recurrence === r ? 'on' : ''}" data-id="${esc(r)}" onclick="pickChip(this,'bl-rec')">${r}</button>`).join('')}</div></div>
    <div class="field"><span class="label">Pay from</span><div class="chips" id="bl-acc">
      ${accChips('bl-acc', b.accountId)}</div></div>
    <button class="cta" id="bl-save" onclick="saveBill(${jsq(editId || '')})" ${b.name && b.amount ? '' : 'disabled'}>Save bill</button>`);
}
function checkBill() { req('bl-save', !!val('bl-name') && amtVal('bl-amt') > 0); }
function saveBill(editId) {
  if (!sheetOnce('saveBill')) return;
  const name = val('bl-name'), amount = amtVal('bl-amt');
  if (!name || amount <= 0) { sheetSubmitted = ''; toast('Name and amount needed'); return; }
  const data = { name, amount, due: $('#bl-due').value || todayISO(),
    recurrence: pickedId('bl-rec') || 'monthly',
    accountId: pickedId('bl-acc') || liveAccounts()[0]?.id };
  if (editId) { const b0 = S.bills.find(b => b.id === editId);
    if (!b0) { closeSheet(); render(); return; } Object.assign(b0, data); }
  else S.bills.push({ id: uid(), ...data, active: true });
  save(); closeSheet(); render(); toast(editId ? 'Bill updated' : 'Bill added');
}
function confirmBill(id) {
  const b = S.bills.find(x => x.id === id); if (!b || !b.active) return;
  openSheet(`<h3 class="sheet-title">Pay ${esc(b.name)}?</h3>
    <p class="sub">${money(b.amount)} · due ${fmtDate(b.due)} · repeats ${esc(b.recurrence)}.
    ${b.recurrence === 'once' ? 'This closes the bill.' : 'Next due date moves forward.'}</p>
    <div class="field"><span class="label">Pay from</span><div class="chips" id="pb-acc">
      ${accChips('pb-acc', liveAccounts().some(x => x.id === b.accountId) ? b.accountId : liveAccounts()[0]?.id, true)}</div></div>
    <button class="cta" onclick="payBill(${jsq(id)}, pickedId('pb-acc'))">Pay ${money(b.amount, { show: true })}</button>
    <button class="cta ghost" onclick="closeSheet()">Not yet</button>`);
}
function payBill(id, accountId) {
  if (!sheetOnce('payBill')) return;
  const b = S.bills.find(x => x.id === id); if (!b || !b.active) return;
  if (!liveAccounts().some(a => a.id === accountId))
    accountId = liveAccounts().some(a => a.id === b.accountId) ? b.accountId : liveAccounts()[0]?.id;
  const cat = S.categories.find(c => c.name.toLowerCase().includes('bill')) || S.categories[0];
  const tx = { id: uid(), type: 'expense', amount: b.amount,
    accountId: accountId || b.accountId || liveAccounts()[0]?.id,
    categoryId: cat?.id, note: b.name, date: todayISO() };
  S.transactions.push(tx);
  const oldDue = b.due;
  if (b.recurrence === 'once') b.active = false; else b.due = C.advanceDue(b.due, b.recurrence);
  save(); closeSheet(); render();
  toast(`${b.name} paid`, () => {
    S.transactions = S.transactions.filter(t => t.id !== tx.id);
    b.due = oldDue; b.active = true; save();
  });
}
function billActions(id) {
  const b = S.bills.find(x => x.id === id); if (!b) return;
  openSheet(`<h3 class="sheet-title">${esc(b.name)}</h3>
    <p class="sub">${money(b.amount)} · due ${fmtDate(b.due)} · ${esc(b.recurrence)}</p>
    <div style="margin-bottom:14px">${duePill(b)}</div>
    ${b.active ? `<button class="pickrow" onclick="confirmBill(${jsq(id)})"><span class="pic">${icon('check')}</span><span class="pt">Pay now</span></button>` : ''}
    <button class="pickrow" onclick="billForm(${jsq(id)})"><span class="pic">${icon('pencil')}</span><span class="pt">Edit bill</span></button>
    <button class="pickrow" onclick="deleteBill(${jsq(id)})"><span class="pic">${icon('trash')}</span><span class="pt danger">Delete bill</span></button>`);
}
function deleteBill(id) {
  const gone = S.bills.find(b => b.id === id); if (!gone) return;
  confirmDelete(S.bills, id, `Delete bill "${gone.name}"?`,
    'Past payments stay in Activity. You can undo right after.',
    'Delete bill', 'Bill deleted');
}
function splitForm() {
  openSheet(`<h3 class="sheet-title">Split a bill</h3>
    <p class="sub">You pay now, everyone owes their exact share.</p>
    <div class="field"><span class="label">What</span><input id="sp-title" placeholder="Dinner, rickshaw, group order…"></div>
    <div class="field"><span class="label">Total amount</span><input id="sp-total" inputmode="decimal" placeholder="0" oninput="checkSplit()"></div>
    <div class="field"><span class="label">With whom (comma separated)</span><input id="sp-people" placeholder="Rahim, Tanvir" oninput="checkSplit()"></div>
    <div class="field"><span class="label">Paid from</span><div class="chips" id="sp-acc2">
      ${accChips('sp-acc2', liveAccounts()[0]?.id)}</div></div>
    <button class="cta" id="split-save" onclick="saveSplit()" disabled>Split it</button>`);
}
function checkSplit() {
  const names = val('sp-people').split(',').map(x => x.trim()).filter(Boolean);
  req('split-save', amtVal('sp-total') > 0 && names.length > 0);
}
function saveSplit() {
  if (!sheetOnce('saveSplit')) return;
  const title = $('#sp-title').value.trim() || 'Split';
  const total = amtVal('sp-total');
  const peopleNames = [...new Map($('#sp-people').value.split(',')
    .map(x => canonPerson(x)).filter(Boolean)
    .map(n => [n.toLowerCase(), n])).values()];
  if (total <= 0 || !peopleNames.length) {
    sheetSubmitted = ''; toast('Total and at least one person'); return; }
  const shares = C.splitShares(total, peopleNames.length + 1);
  const accId = pickedId('sp-acc2') || liveAccounts()[0]?.id;
  const cat = S.categories.find(c => c.name.toLowerCase().includes('food')) || S.categories[0];
  const splitId = uid();
  S.splits.push({ id: splitId, title, total, people: peopleNames, paidByMe: true, date: todayISO(), settlements: [] });
  S.transactions.push({ id: uid(), type: 'expense', amount: shares[0], accountId: accId,
    categoryId: cat?.id, note: title + ' (your share)', date: todayISO(), splitId });
  peopleNames.forEach((name, i) => {
    if (shares[i + 1] > 0) /* a 0 share needs no ledger row */
      S.transactions.push({ id: uid(), type: 'lend', amount: shares[i + 1],
        accountId: accId, person: name, note: title, date: todayISO(), splitShare: true, splitId });
  });
  save(); closeSheet(); render();
  toast(`Split done — your share ${moneyText(shares[0], { show: true })}`);
}
function splitOwedByPerson(sp) {
  const shares = C.splitShares(sp.total, sp.people.length + 1);
  const owed = new Map();
  sp.people.forEach((p, i) => owed.set(p, (owed.get(p) || 0) + shares[i + 1]));
  (sp.settlements || []).forEach(x =>
    owed.set(x.person, (owed.get(x.person) || 0) - x.amount));
  return owed;
}
function splitSettle(id) {
  const sp = S.splits.find(s => s.id === id); if (!sp) return;
  const rows = [...splitOwedByPerson(sp)].filter(([, left]) => left > 0);
  openSheet(`<h3 class="sheet-title">Got money back</h3><p class="sub">${esc(sp.title)}</p>
    ${rows.map(([p, left]) => `<button class="pickrow" onclick="saveSplitSettle(${jsq(id)},${jsq(p)},${left})">
        <span class="pt">${esc(p)}</span><span class="pm">${money(left)} — tap if fully repaid</span></button>`).join('')
      || '<div class="empty">All settled.</div>'}`);
}
function saveSplitSettle(id, person, amount) {
  if (!sheetOnce('saveSplitSettle')) return;
  const sp = S.splits.find(s => s.id === id); if (!sp) return;
  const left = splitOwedByPerson(sp).get(person) || 0;
  amount = Math.min(amount, left);
  if (amount <= 0) { toast('Already settled'); closeSheet(); render(); return; }
  sp.settlements = sp.settlements || [];
  const settlement = { person, amount, date: todayISO() };
  sp.settlements.push(settlement);
  const tx = { id: uid(), type: 'repaid', amount, accountId: liveAccounts()[0]?.id,
    person, note: sp.title, date: todayISO(), splitShare: true, splitId: sp.id };
  S.transactions.push(tx);
  save(); closeSheet(); render();
  toast(`${person} settled up`, () => {
    sp.settlements = sp.settlements.filter(x => x !== settlement);
    S.transactions = S.transactions.filter(t => t.id !== tx.id); save();
  });
}
function deleteSplit(id) {
  const gone = S.splits.find(sp => sp.id === id); if (!gone) return;
  /* Ledger txs were excluded from People (counted via the split).
     Unmark them so the hisab genuinely stays after the card goes. */
  const ledgerTxs = S.transactions.filter(t => t.splitShare &&
    (t.splitId === id || (!t.splitId && t.note === gone.title && gone.people.includes(t.person))));
  confirmDelete(S.splits, id, `Remove split "${gone.title}"?`,
    'The split card goes; who-owes-whom entries stay in People. You can undo right after.',
    'Remove split', 'Split removed — ledger entries stay in People', () => {
      ledgerTxs.forEach(t => { t.splitShare = undefined; });
      return () => { ledgerTxs.forEach(t => { t.splitShare = true; }); };
    });
}

/* ---------- Accounts, names, settings ---------- */
function accountForm() {
  openSheet(`<h3 class="sheet-title">New account</h3>
    <div class="field"><span class="label">Name</span><input id="ac-name" placeholder="bKash, Nagad, Bank, Cash…" oninput="req('ac-save', !!this.value.trim())"></div>
    <div class="field"><span class="label">Starting balance</span><input id="ac-open" inputmode="decimal" placeholder="0"></div>
    <div class="field"><span class="label">Icon</span><div class="chips" id="ac-icons">
      ${iconChips('ac-icons', ['cash', 'phone', 'bank', 'card', 'wallet'], 'cash')}</div></div>
    <button class="cta" id="ac-save" onclick="saveAccount()" disabled>Save account</button>`);
}
function saveAccount() {
  if (!sheetOnce('saveAccount')) return;
  const name = $('#ac-name').value.trim();
  if (!name) { sheetSubmitted = ''; toast('Name needed'); return; }
  if (S.accounts.some(a => !a.archived && a.name.toLowerCase() === name.toLowerCase())) {
    sheetSubmitted = ''; toast('An account with that name already exists'); return; }
  S.accounts.push({ id: uid(), name, icon: pickedIcon('ac-icons') || 'cash',
    color: COLORS[S.accounts.length % 8],
    opening: parseAmt($('#ac-open').value, true), archived: false });
  save(); closeSheet(); render(); toast('Account added');
}
function accountActions(id) {
  const a = accById(id); if (!a) return;
  openSheet(`<h3 class="sheet-title">${esc(a.name)}</h3>
    <p class="sub">Balance ${money(accBalance(a))}</p>
    <button class="pickrow" onclick="openFlow('income',{accountId:${jsq(id)}})"><span class="pt">Add money here</span></button>
    ${liveAccounts().length > 1
      ? `<button class="pickrow" onclick="archiveAccount(${jsq(id)})"><span class="pt danger">Archive account</span>
         <span class="pm">History keeps its name; balance leaves totals</span></button>`
      : '<p class="small">This is your only account — add another before archiving it.</p>'}`);
}
function archiveAccount(id) {
  const a = accById(id); if (!a) return;
  if (liveAccounts().length <= 1) { toast('Keep at least one account'); return; }
  confirmSheet(`Archive ${a.name}?`,
    'History keeps its name; its balance leaves your totals. Favourites and bills move to another account. You can undo right after.',
    'Archive account', () => {
      const fallback = liveAccounts().find(x => x.id !== id);
      const movedFavs = S.favourites.filter(f => f.accountId === id);
      const movedBills = S.bills.filter(b => b.accountId === id);
      movedFavs.forEach(f => { f.accountId = fallback.id; });
      movedBills.forEach(b => { b.accountId = fallback.id; });
      a.archived = true; save(); closeSheet(); render();
      toast('Account archived', () => {
        a.archived = false;
        movedFavs.forEach(f => { f.accountId = id; });
        movedBills.forEach(b => { b.accountId = id; });
        save();
      });
    });
}
function namesSheet() {
  const list = kind => S.categories.filter(c => !c.archived && c.kind === kind).map(c =>
    `<div class="row"><div class="badge">${iconFor(c.icon)}</div><div class="grow"><div class="title">${esc(c.name)}</div></div>
     <button class="chip" onclick="renameCat(${jsq(c.id)})">Rename</button>
     <button class="chip" onclick="archiveCat(${jsq(c.id)})">Archive</button></div>`).join('');
  openSheet(`<h3 class="sheet-title">Names</h3>
    <p class="sub">Rename keeps history. Rename into an existing name to merge.</p>
    <h2 class="section">Spend names</h2>${list('spend')}
    <h2 class="section">Source names</h2>${list('source')}`);
}
function renameCat(id) {
  const c = catById(id); if (!c) return;
  openSheet(`<h3 class="sheet-title">Rename ${esc(c.name)}</h3>
    <div class="field"><input id="rc-name" value="${esc(c.name)}" oninput="req('rc-save', !!this.value.trim())"></div>
    <button class="cta" id="rc-save" onclick="saveRenameCat(${jsq(id)})">Save</button>
    <button class="cta ghost" onclick="namesSheet()">Back</button>`);
}
function saveRenameCat(id) {
  if (!sheetOnce('saveRenameCat')) return;
  const c = catById(id), name = $('#rc-name').value.trim();
  if (!c || !name) { sheetSubmitted = ''; return; }
  const target = S.categories.find(x => x.id !== id && x.kind === c.kind &&
    x.name.toLowerCase() === name.toLowerCase() && !x.archived);
  if (target) { /* merge */
    S.transactions.forEach(t => { if (t.categoryId === id) t.categoryId = target.id; });
    S.budgets.forEach(b => { if (b.categoryId === id) b.categoryId = target.id; });
    const dupes = S.budgets.filter(b => b.categoryId === target.id);
    if (dupes.length > 1) { /* one budget per category, limits combine */
      dupes[0].limit = dupes.reduce((sum, b) => sum + b.limit, 0);
      S.budgets = S.budgets.filter(b => b === dupes[0] || b.categoryId !== target.id);
    }
    S.favourites.forEach(f => { if (f.categoryId === id) f.categoryId = target.id; });
    c.archived = true; toast(`Merged into ${target.name}`);
  } else { c.name = name; toast('Renamed — history kept'); }
  save(); namesSheet(); render();
}
function archiveCat(id) {
  const c = catById(id); if (!c) return;
  confirmSheet(`Archive "${c.name}"?`, 'Past entries keep this name. You can undo right after.',
    'Archive name', () => {
      c.archived = true; save(); closeSheet(); render();
      toast('Name archived', () => { c.archived = false; save(); });
    });
}
function bufferForm() {
  openSheet(`<h3 class="sheet-title">Safety buffer</h3>
    <p class="sub">Kept out of safe-to-spend, for surprises.</p>
    <div class="amount-wrap"><span class="amount-sign">${esc(S.settings.currency)}</span>
    <input class="amount-big" id="bf-amt" inputmode="decimal" value="${(S.settings.buffer || 0) / 100}"></div>
    <button class="cta" onclick="saveBuffer()">Save</button>`);
}
function saveBuffer() {
  if (!sheetOnce('saveBuffer')) return;
  S.settings.buffer = amtVal('bf-amt'); /* parseAmt rejects negatives */
  save(); closeSheet(); render(); toast('Buffer set');
}
function cycleForm() {
  openSheet(`<h3 class="sheet-title">Allowance day</h3>
    <p class="sub">The day your cycle restarts (1–28).</p>
    <div class="chips">${Array.from({ length: 28 }, (_, i) => i + 1).map(d =>
      `<button class="chip ${S.settings.cycleDay === d ? 'on' : ''}"
        onclick="S.settings.cycleDay=${d};save();closeSheet();render()">${d}</button>`).join('')}</div>`);
}
function resetAll() {
  confirmSheet('Clear everything and start over?',
    'All entries, people, budgets and goals on this device are erased. Export a backup first if unsure. This cannot be undone.',
    'Erase everything', () => {
      clearToasts();
      try { localStorage.removeItem(LS_KEY); } catch (e) {}
      S = defaultState('bd'); ob = { step: 0, level: '', living: '', incomeType: '', region: 'bd', sample: null };
      obDone = false; actFilter = { q: '', type: 'all', mode: 'list', day: null, calOffset: 0 };
      view = 'today'; save(); closeSheet(); render(); toast('Fresh start');
    });
}

/* ---------- Export / import ---------- */
function downloadFile(name, content, mime) {
  if (window.Android && Android.saveFile) { Android.saveFile(name, content, mime); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); /* Safari needs it in the DOM */
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Downloaded ' + name);
}
function exportCSV() {
  const rows = [['date', 'type', 'name', 'person', 'category', 'account', 'amount_taka', 'fee_taka', 'note']];
  sortedTx().forEach(tx => rows.push([tx.date, tx.type, txLabel(tx), tx.person || '',
    catById(tx.categoryId)?.name || '', accById(tx.accountId)?.name || '',
    ((tx.type === 'transfer' ? -(tx.fee || 0) : C.accountDelta(tx)) / 100).toFixed(2),
    ((tx.fee || 0) / 100).toFixed(2), tx.note || '']));
  downloadFile('brokely-export.csv', C.toCSV(rows), 'text/csv');
}
function exportBackup() {
  downloadFile('brokely-backup.json', JSON.stringify({ app: 'brokely', version: 1, exportedAt: new Date().toISOString(), state: S }, null, 2), 'application/json');
}
function importBackup() {
  openSheet(`<h3 class="sheet-title">Import backup</h3>
    <p class="sub">Pick your brokely-backup.json — or paste its contents. Current data is replaced only if the file is valid.</p>
    <div class="field"><input type="file" id="imp-file" accept=".json,application/json" style="padding:10px"></div>
    <div class="field"><textarea id="imp-text" rows="5" placeholder="…or paste backup JSON here"
      oninput="req('imp-go', !!this.value.trim())"></textarea></div>
    <button class="cta" id="imp-go" onclick="doImport()" disabled>Import</button>`);
  $('#imp-file').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const ta = $('#imp-text'); if (!ta) return;
      ta.value = t; req('imp-go', !!t.trim()); });
  });
}
function doImport() {
  if (!sheetOnce('doImport')) return;
  const previous = S;
  try {
    const parsed = JSON.parse($('#imp-text').value);
    const st = normalizeState(parsed.state || parsed, true);
    if (!st) throw new Error('bad');
    S = st;
    render(); /* prove it renders before persisting anything */
    clearToasts();
    save(); closeSheet(); render(); toast('Backup restored');
  } catch (e) {
    S = previous; sheetSubmitted = '';
    try { render(); } catch (e2) {}
    toast('That file is not a valid Brokely backup — nothing changed');
  }
}

/* ---------- Shell + motion ---------- */
const TAB_ORDER = { today: 0, activity: 1, plan: 2, you: 3, people: 4 };
const scrollPos = {}, prevCounts = {}, segPrev = {};
let animateDir = 'fade', navReady = false;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function go(v) {
  if (v === view) { window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); return; }
  scrollPos[view] = window.scrollY;
  const d = (TAB_ORDER[v] ?? 0) - (TAB_ORDER[view] ?? 0);
  animateDir = d > 0 ? 'next' : d < 0 ? 'prev' : 'fade';
  view = v;
  render();
  window.scrollTo(0, scrollPos[v] || 0); /* same frame as swap: no visible jump */
}

/* Nav is built once in HTML and never re-rendered: only the thumb glides.
   Geometry cannot change between pages. */
const navBtns = [...elNav.querySelectorAll('button[data-view]')];
const navThumb = elNav.querySelector('.thumb');
let navState = '';
function moveNavThumb(force) {
  const nav = elNav, thumb = navThumb;
  const state = view + '|' + S.onboarded;
  if (!force && state === navState) return; /* same page: geometry already set */
  navState = state;
  const btn = navBtns.find(b => b.dataset.view === view);
  nav.classList.toggle('hidden', !S.onboarded);
  if (S.onboarded) { nav.removeAttribute('inert'); nav.removeAttribute('aria-hidden'); }
  else { nav.setAttribute('inert', ''); nav.setAttribute('aria-hidden', 'true'); }
  navBtns.forEach(b => {
    const on = b.dataset.view === view;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (!btn) { thumb.style.opacity = '0'; return; }
  thumb.style.top = btn.offsetTop + 'px';
  thumb.style.height = btn.offsetHeight + 'px';
  thumb.style.width = btn.offsetWidth + 'px';
  thumb.style.transform = `translateX(${btn.offsetLeft}px)`;
  thumb.style.opacity = '1';
  if (!navReady) { /* first paint: place, don't glide from nowhere */
    nav.classList.add('no-anim');
    requestAnimationFrame(() => requestAnimationFrame(() => nav.classList.remove('no-anim')));
    navReady = true;
  }
}
function navRelayout() { /* viewport changed: re-place thumb, no glide */
  elNav.classList.add('no-anim'); moveNavThumb(true);
  requestAnimationFrame(() => elNav.classList.remove('no-anim'));
}
if (window.ResizeObserver) new ResizeObserver(navRelayout).observe(elNav);
let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(navRelayout);
});

/* Segmented controls get a sliding thumb, remembered across re-renders. */
function enhanceSegs() {
  document.querySelectorAll('.seg').forEach((seg, i) => {
    const btns = [...seg.querySelectorAll('button')];
    const btn = btns.find(b => b.classList.contains('on')); if (!btn) return;
    btns.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
    const key = seg.dataset.seg || ('seg' + i);
    const thumb = document.createElement('span'); thumb.className = 'thumb';
    seg.prepend(thumb);
    const place = b => {
      thumb.style.top = b.offsetTop + 'px'; thumb.style.height = b.offsetHeight + 'px';
      thumb.style.width = b.offsetWidth + 'px';
      thumb.style.transform = `translateX(${b.offsetLeft}px)`;
    };
    const prev = segPrev[key];
    if (prev && prev !== btn.textContent && !reducedMotion()) {
      const from = btns.find(b => b.textContent === prev);
      if (from) { seg.classList.add('no-anim'); place(from);
        requestAnimationFrame(() => { seg.classList.remove('no-anim'); place(btn); }); }
      else place(btn);
    } else place(btn);
    segPrev[key] = btn.textContent;
  });
}

/* Hero numbers count smoothly when the value changes. */
function animateCounts() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const key = el.dataset.countKey, target = parseInt(el.dataset.count, 10);
    const from = prevCounts[key];
    prevCounts[key] = target;
    if (from === undefined || from === target || S.settings.hide || reducedMotion()) return;
    cancelAnimationFrame(el._raf);
    const t0 = performance.now(), dur = Math.min(600, Math.max(300, Math.abs(target - from) / 90));
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(2, -10 * p);
      el.innerHTML = money(Math.round(from + (target - from) * e),
        el.dataset.countPlus ? { plus: true } : {});
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
    setTimeout(() => { if (prevCounts[key] === target)
      el.innerHTML = money(target, el.dataset.countPlus ? { plus: true } : {}); }, dur + 80);
  });
}

/* Sticky topbar shrinks once you scroll. */
let scrollRaf = 0;
window.addEventListener('scroll', () => {
  if (scrollRaf) return;
  scrollRaf = requestAnimationFrame(() => {
    document.body.classList.toggle('scrolled', window.scrollY > 24);
    scrollRaf = 0;
  });
}, { passive: true });

function render() {
  clearCache();
  document.body.classList.toggle('light', S.settings.theme === 'light');
  const app = elApp;
  if (!S.onboarded) {
    app.className = animateDir ? 'page-' + animateDir : '';
    app.innerHTML = viewOnboarding();
    [...app.children].forEach((c, i) => c.style.setProperty('--d', Math.min(i * 45, 270) + 'ms'));
    animateDir = null; moveNavThumb(); return;
  }
  app.innerHTML = { today: viewToday, activity: viewActivity, plan: viewPlan,
    people: viewPeople, you: viewYou }[view]();
  app.className = animateDir ? 'page-' + animateDir : '';
  if (animateDir) {
    [...app.children].forEach((c, i) => c.style.setProperty('--d', Math.min(i * 45, 270) + 'ms'));
    app.querySelectorAll('.row').forEach((r, i) =>
      r.style.setProperty('--rd', Math.min((i % 10) * 32, 288) + 'ms'));
  }
  animateDir = null;
  moveNavThumb();
  enhanceSegs();
  animateCounts();
  document.body.classList.toggle('scrolled', window.scrollY > 24);
}
window.BrokelyBack = function () {
  if (elSheet.classList.contains('on')) { closeSheet(); return true; }
  if (view !== 'today') { go('today'); return true; }
  return false;
};
render();
