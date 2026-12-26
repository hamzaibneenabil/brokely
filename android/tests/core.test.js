/* Node tests for Brokely money maths. Run: node tests/core.test.js */
const C = require('../app/src/main/assets/js/core.js');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; } else { fail++; console.log('FAIL', name, 'got', g, 'want', w); }
}
const P = t => Math.round(t * 100); // taka -> poisha

// Classification: borrowed != income, lent != spending, transfer neither
eq('borrow not income', C.isIncome({ type: 'borrow', amount: P(500) }), false);
eq('lent not spending', C.isSpending({ type: 'lend', amount: P(200) }), false);
eq('transfer neither', [C.isIncome({ type: 'transfer' }), C.isSpending({ type: 'transfer' })], [false, false]);
eq('income is income', C.isIncome({ type: 'income' }), true);

// Balances incl. transfer fee
const cash = { id: 'cash', opening: P(450) }, bk = { id: 'bk', opening: P(120) };
const txs = [
  { type: 'income', amount: P(8000), accountId: 'bk' },
  { type: 'expense', amount: P(120), accountId: 'cash' },
  { type: 'borrow', amount: P(500), accountId: 'cash', person: 'Rahim' },
  { type: 'lend', amount: P(300), accountId: 'cash', person: 'Tanvir' },
  { type: 'transfer', amount: P(2000), fee: P(37), accountId: 'bk', toAccountId: 'cash' },
];
eq('cash balance', C.accountBalance(cash, txs), P(450 - 120 + 500 - 300 + 2000));
eq('bkash balance', C.accountBalance(bk, txs), P(120 + 8000 - 2037));
eq('total = sum, fee only loss', C.totalBalance([cash, bk], txs), P(450 + 120 + 8000 - 120 + 500 - 300 - 37));

// Exact split 100/3
eq('split 100/3', C.splitShares(P(100), 3), [3334, 3333, 3333]);
eq('split sums exact', C.splitShares(P(900), 3).reduce((a, b) => a + b, 0), P(900));

// Settle-up fewest payments
eq('settle', C.settleUp({ Tanvir: P(-400), Rahim: P(200), You: P(200) }),
  [{ from: 'Tanvir', to: 'Rahim', amount: P(200) }, { from: 'Tanvir', to: 'You', amount: P(200) }]);

// People ledger
const people = C.peopleLedger([
  { type: 'borrow', amount: P(500), person: 'Rahim', date: '2026-12-01' },
  { type: 'repay', amount: P(200), person: 'Rahim', date: '2026-12-05' },
  { type: 'lend', amount: P(300), person: 'Tanvir', date: '2026-12-02' },
], [{ title: 'Dinner', total: P(900), people: ['Rahim', 'Tanvir'], paidByMe: true, date: '2026-12-03', settlements: [] }]);
eq('Rahim net (owe 300, split owes 300)', people.Rahim.net, 0);
eq('Tanvir net owes 600', people.Tanvir.net, P(600));

// Safe-to-spend explain maths
const safe = C.safeToSpend({
  balance: P(6843), bills: [{ amount: P(800), due: '2026-12-28', active: true }, { amount: P(9999), due: '2027-03-01', active: true }],
  goals: [], owedNet: P(300), buffer: 0, today: new Date(2026, 11, 26), cycleDay: 1,
});
eq('bills reserved only in cycle', safe.billsReserved, P(800));
eq('free', safe.free, P(6843 - 800 - 300));
eq('days left to Jan 1', safe.daysLeft, 6);
eq('per day floor', safe.perDay, Math.floor(P(5743) / 6));

// Month-end bill advance
eq('Jan31 -> Feb28', C.advanceDue('2026-01-31', 'monthly'), '2026-02-28');
eq('weekly', C.advanceDue('2026-12-26', 'weekly'), '2027-01-02');

// Budget rollover: new budget no phantom carry; old carries unused
const btx = [{ type: 'expense', amount: P(140), categoryId: 'food', date: '2026-12-10' }];
eq('new rollover budget not doubled',
  C.budgetState({ categoryId: 'food', limit: P(1000), rollover: true, createdMonth: '2026-12' }, btx, '2026-12').effective, P(1000));
eq('rollover carry',
  C.budgetState({ categoryId: 'food', limit: P(1000), rollover: true, createdMonth: '2026-11' }, btx, '2026-12').effective, P(2000));

// Quick text
eq('cha 20', C.parseQuickText('cha 20'), { type: 'expense', amount: P(20), person: null, accountHint: null, note: 'cha' });
eq('borrowed', C.parseQuickText('borrowed 500 from Rahim').person, 'Rahim');
eq('borrowed type', C.parseQuickText('borrowed 500 from Rahim').type, 'borrow');
eq('lent', C.parseQuickText('lent 200 tanvir').person, 'Tanvir');
eq('received bkash', [C.parseQuickText('received 1000 bkash').type, C.parseQuickText('received 1000 bkash').accountHint], ['income', 'bkash']);
eq('decimal', C.parseQuickText('coffee 120.50').amount, 12050);
eq('no amount null', C.parseQuickText('hello'), null);

// CSV injection escape + money format
eq('csv escape', C.toCSV([['=SUM(A1)', 'a,b']]), "'=SUM(A1),\"a,b\"");
eq('format', C.formatMoney(P(4820), '৳'), '৳4,820');
eq('format neg poisha', C.formatMoney(-3334, '৳'), '−৳33.34');

// v1.2.1 adversarial regressions (run under TZ=Asia/Dhaka too: bill dates
// must be local, never UTC-shifted)
eq('advance weekly local', C.advanceDue('2026-12-26', 'weekly'), '2027-01-02');
eq('advance Mar31 -> Apr30', C.advanceDue('2026-03-31', 'monthly'), '2026-04-30');
eq('advance leap yearly', C.advanceDue('2024-02-29', 'yearly'), '2025-02-28');
eq('quick comma amount', C.parseQuickText('received 1,000 bkash').amount, P(1000));
eq('quick dhar person', C.parseQuickText('dhar 500 Rahim Khan').person, 'Rahim Khan');
eq('quick paid back', [C.parseQuickText('paid back 500 to Rahim').type,
  C.parseQuickText('paid back 500 to Rahim').person], ['repay', 'Rahim']);
eq('quick got back', [C.parseQuickText('got 500 back from Rahim').type,
  C.parseQuickText('got 500 back from Rahim').person], ['repaid', 'Rahim']);
eq('quick bengali digits', C.parseQuickText('cha \u09e8\u09e6').amount, P(20));
eq('proto person survives',
  C.peopleLedger([{ type: 'lend', amount: P(100), person: '__proto__', date: '2026-12-01' }], [])['__proto__'].net, P(100));
eq('cover adjust month-scoped',
  C.budgetState({ categoryId: 'food', limit: P(1000), rollover: false,
    createdMonth: '2026-11', coverAdjust: P(500), coverMonth: '2026-11' }, [], '2026-12').effective, P(1000));
eq('cover adjust same month',
  C.budgetState({ categoryId: 'food', limit: P(1000), rollover: false,
    createdMonth: '2026-11', coverAdjust: P(500), coverMonth: '2026-12' }, [], '2026-12').effective, P(1500));
eq('negative buffer clamped', C.safeToSpend({ balance: P(1000), bills: [], goals: [],
  owedNet: 0, buffer: -P(500), today: new Date(2026, 11, 26), cycleDay: 1 }).buffer, 0);
eq('split paidByMe false owed once',
  Object.values(C.peopleLedger([], [{ title: 'x', total: P(900), people: ['A', 'B'],
    paidByMe: false, date: '2026-12-01', settlements: [] }]))
    .reduce((s2, p2) => s2 + p2.splitIOwe, 0), P(300));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
