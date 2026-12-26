/* Brokely core money maths — pure functions, no DOM.
   Amounts are integer poisha (1/100 of a taka) everywhere internally.
   Loaded in the WebView and unit-tested in Node (tests/core.test.js). */
(function (root) {
  'use strict';

  var TX_TYPES = ['expense', 'income', 'transfer', 'borrow', 'lend', 'repay', 'repaid', 'goal'];

  /* How a transaction moves the balance of its (source) account. */
  function accountDelta(tx) {
    switch (tx.type) {
      case 'income': case 'borrow': case 'repaid': return tx.amount;
      case 'expense': case 'lend': case 'repay': case 'goal': return -tx.amount;
      case 'transfer': return -(tx.amount + (tx.fee || 0));
      default: return 0;
    }
  }
  /* Destination account delta (transfers only). */
  function destDelta(tx) { return tx.type === 'transfer' ? tx.amount : 0; }

  /* Classification: borrowed is NOT income, lent is NOT spending,
     transfers and goal set-asides are neither. */
  function isIncome(tx) { return tx.type === 'income'; }
  function isSpending(tx) { return tx.type === 'expense'; }

  function accountBalance(account, txs) {
    var bal = account.opening || 0;
    txs.forEach(function (tx) {
      if (tx.accountId === account.id) bal += accountDelta(tx);
      if (tx.toAccountId === account.id) bal += destDelta(tx);
    });
    return bal;
  }
  /* One pass: live openings + deltas touching live accounts.
     Archived accounts are excluded entirely, exactly as summing
     accountBalance() over live accounts would do. */
  function totalBalance(accounts, txs) {
    var live = Object.create(null), total = 0;
    accounts.forEach(function (a) {
      if (!a.archived) { live[a.id] = true; total += a.opening || 0; }
    });
    txs.forEach(function (tx) {
      if (live[tx.accountId]) total += accountDelta(tx);
      if (live[tx.toAccountId]) total += destDelta(tx);
    });
    return total;
  }

  /* People hisab from borrow/lend/repay/repaid transactions + split shares.
     Returns { name: {borrowed, lent, repaidByMe, repaidToMe, splitOwedToMe,
     splitIOwe, net} } where net > 0 means they owe me. */
  function peopleLedger(txs, splits) {
    var people = Object.create(null);
    function p(name) {
      if (!people[name]) people[name] = { name: name, borrowed: 0, lent: 0, repaidByMe: 0, repaidToMe: 0, splitOwedToMe: 0, splitIOwe: 0, net: 0, lastDate: '' };
      return people[name];
    }
    txs.forEach(function (tx) {
      if (!tx.person || tx.splitShare) return; /* split shares counted via splits */
      var e = p(tx.person);
      if (tx.type === 'borrow') e.borrowed += tx.amount;
      else if (tx.type === 'lend') e.lent += tx.amount;
      else if (tx.type === 'repay') e.repaidByMe += tx.amount;
      else if (tx.type === 'repaid') e.repaidToMe += tx.amount;
      else return;
      if (tx.date > e.lastDate) e.lastDate = tx.date;
    });
    (splits || []).forEach(function (sp) {
      var shares = splitShares(sp.total, sp.people.length + 1);
      sp.people.forEach(function (name, i) {
        var e = p(name);
        if (sp.paidByMe !== false) e.splitOwedToMe += shares[i + 1];
        else if (i === 0) e.splitIOwe += shares[0]; /* my share, owed once */
        if (sp.date > e.lastDate) e.lastDate = sp.date;
      });
      (sp.settlements || []).forEach(function (s) {
        var e = p(s.person);
        if (sp.paidByMe !== false) e.repaidToMe += s.amount; else e.repaidByMe += s.amount;
      });
    });
    Object.keys(people).forEach(function (k) {
      var e = people[k];
      e.net = (e.lent + e.splitOwedToMe + e.repaidByMe) - (e.borrowed + e.splitIOwe + e.repaidToMe);
    });
    return people;
  }

  /* Exact split: ৳100 / 3 = 33.34 + 33.33 + 33.33 (first share takes remainder). */
  function splitShares(total, n) {
    if (n <= 0 || !(total > 0)) return n > 0 ? Array(n).fill(0) : [];
    var base = Math.floor(total / n), rem = total - base * n, out = [];
    for (var i = 0; i < n; i++) out.push(base + (i < rem ? 1 : 0));
    return out;
  }

  /* Fewest-payments settle-up. balances: {name: net} net>0 should receive.
     Returns [{from, to, amount}]. */
  function settleUp(balances) {
    var debtors = [], creditors = [];
    Object.keys(balances).forEach(function (name) {
      var v = balances[name];
      if (v < 0) debtors.push({ name: name, amt: -v });
      else if (v > 0) creditors.push({ name: name, amt: v });
    });
    debtors.sort(function (a, b) { return b.amt - a.amt; });
    creditors.sort(function (a, b) { return b.amt - a.amt; });
    var out = [], i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      var pay = Math.min(debtors[i].amt, creditors[j].amt);
      if (pay > 0) out.push({ from: debtors[i].name, to: creditors[j].name, amount: pay });
      debtors[i].amt -= pay; creditors[j].amt -= pay;
      if (debtors[i].amt === 0) i++;
      if (creditors[j].amt === 0) j++;
    }
    return out;
  }

  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }

  /* Next cycle date: cycleDay (1-28) of this or next month, strictly after today
     unless today is cycle day (then a full cycle ahead is wrong; use today+cycle). */
  function nextCycleDate(today, cycleDay) {
    cycleDay = Math.min(28, Math.max(1, cycleDay || 1));
    var y = today.getFullYear(), m = today.getMonth();
    var cand = new Date(y, m, Math.min(cycleDay, 28));
    if (cand <= today) cand = new Date(y, m + 1, Math.min(cycleDay, 28));
    return cand;
  }

  /* Required per month for a goal. */
  function goalMonthly(goal, today) {
    var left = Math.max(0, (goal.target || 0) - Math.max(0, goal.saved || 0));
    var dl = goal.deadline ? new Date(goal.deadline + 'T00:00:00') : null;
    if (!dl || isNaN(dl)) return Math.ceil(left / 12); /* no deadline: spread over a year */
    var months = Math.max(1, Math.ceil(daysBetween(today, dl) / 30));
    return Math.ceil(left / months);
  }

  /* Safe-to-spend with full explain breakdown.
     input: {balance, bills:[{amount,due}], goals, owedNet (amount I owe others, >=0),
             buffer, today, cycleDay} all poisha. */
  function safeToSpend(input) {
    var today = input.today, cycleEnd = nextCycleDate(today, input.cycleDay || 1);
    var daysLeft = Math.max(1, daysBetween(today, cycleEnd));
    var billsReserved = (input.bills || []).reduce(function (s, b) {
      return b.active !== false && new Date(b.due + 'T00:00:00') <= cycleEnd
        ? s + Math.max(0, b.amount || 0) : s;
    }, 0);
    var goalSetAside = (input.goals || []).reduce(function (s, g) { return s + goalMonthly(g, today); }, 0);
    var owed = Math.max(0, input.owedNet || 0);
    var buffer = Math.max(0, input.buffer || 0);
    var free = input.balance - billsReserved - goalSetAside - owed - buffer;
    return {
      balance: input.balance, billsReserved: billsReserved, goalSetAside: goalSetAside,
      owed: owed, buffer: buffer, free: free, daysLeft: daysLeft,
      perDay: Math.max(0, Math.floor(free / daysLeft)), cycleEnd: cycleEnd
    };
  }

  /* Advance a recurring bill due date; Jan 31 monthly -> Feb 28 (clamped). */
  function advanceDue(dueISO, recurrence) {
    var d = new Date(dueISO + 'T00:00:00');
    if (recurrence === 'weekly') d.setDate(d.getDate() + 7);
    else if (recurrence === 'monthly') {
      var day = d.getDate();
      d.setDate(1); d.setMonth(d.getMonth() + 1);
      var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));
    } else if (recurrence === 'yearly') {
      var yday = d.getDate(), ymon = d.getMonth();
      d.setDate(1); d.setFullYear(d.getFullYear() + 1);
      var ylast = new Date(d.getFullYear(), ymon + 1, 0).getDate();
      d.setMonth(ymon); d.setDate(Math.min(yday, ylast)); /* Feb 29 -> Feb 28 */
    }
    var mm = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd; /* local, not UTC */
  }

  /* Budget state for a month. spent = expenses in category that month.
     Rollover: unused room from previous months since createdMonth carries. */
  function budgetState(budget, txs, monthISO) {
    var byMonth = Object.create(null); /* spent per month, one pass */
    txs.forEach(function (tx) {
      if (tx.type === 'expense' && tx.categoryId === budget.categoryId) {
        var m = tx.date.slice(0, 7);
        byMonth[m] = (byMonth[m] || 0) + tx.amount;
      }
    });
    function spentIn(month) { return byMonth[month] || 0; }
    var spent = spentIn(monthISO), carry = 0;
    if (budget.rollover && budget.createdMonth && budget.createdMonth < monthISO) {
      var cur = budget.createdMonth;
      while (cur < monthISO) {
        carry += budget.limit - spentIn(cur);
        var y = +cur.slice(0, 4), m = +cur.slice(5, 7);
        m++; if (m > 12) { m = 1; y++; }
        cur = y + '-' + (m < 10 ? '0' : '') + m;
      }
      carry = Math.max(0, carry);
    }
    var cover = budget.coverMonth === monthISO ? (budget.coverAdjust || 0) : 0;
    var effective = Math.max(0, budget.limit + carry + cover);
    return { spent: spent, carry: carry, effective: effective, left: effective - spent,
             pct: effective > 0 ? Math.round(spent / effective * 100) : 0 };
  }

  var ACCOUNT_WORDS = ['bkash', 'nagad', 'rocket', 'bank', 'cash', 'card', 'wallet'];
  var ACCOUNT_RES = ACCOUNT_WORDS.map(function (a) { return new RegExp('\\b' + a + '\\b'); });

  /* Quick-text parser: "cha 20", "borrowed 500 from Rahim",
     "lent 200 tanvir", "received 1000 bkash", "coffee 120.50".
     Returns {type, amount(poisha), note, person, accountHint} or null. */
  function parseQuickText(text) {
    if (!text) return null;
    /* Bengali digits -> ASCII, so "cha \u09e8\u09e6" works too. */
    var raw = String(text).replace(/[\u09e6-\u09ef]/g, function (c) {
      return String(c.charCodeAt(0) - 0x09e6);
    }).trim();
    var t = ' ' + raw.toLowerCase() + ' ';
    var m = t.match(/(\d[\d,]*(?:\.\d{1,2})?)/);
    if (!m) return null;
    var amount = Math.round(parseFloat(m[1].replace(/,/g, '')) * 100);
    if (!(amount > 0)) return null;
    var accountHint = null;
    ACCOUNT_WORDS.forEach(function (a, i) {
      if (ACCOUNT_RES[i].test(t)) accountHint = a;
    });
    /* Whatever words remain after removing amount/keywords/account = person. */
    function personFrom(keywords) {
      var rest = ' ' + raw + ' ';
      rest = rest.replace(m[1], ' ');
      keywords.forEach(function (k) {
        rest = rest.replace(new RegExp('\\b' + k + '\\b', 'gi'), ' ');
      });
      rest = rest.replace(/\b(from|to|back|it|me|tk|taka)\b/gi, ' ')
        .replace(/\b(bkash|nagad|rocket|bank|cash|card|wallet)\b/gi, ' ')
        .replace(/[\d.,\u09f3$]/g, ' ').replace(/\s+/g, ' ').trim();
      return rest ? rest.split(' ').map(function (w) {
        return w[0].toUpperCase() + w.slice(1);
      }).join(' ') : null;
    }
    if (/\b(got|received)\b[^a-z]*\bback\b/.test(t) || /\b(got|received) it back\b/.test(t) || /\bpaid me back\b/.test(t) ||
        /\brepaid me\b/.test(t))
      return { type: 'repaid', amount: amount, person: personFrom(['got', 'received', 'paid', 'repaid']), accountHint: accountHint, note: '' };
    if (/\b(paid back|pay back|repaid|returned)\b/.test(t))
      return { type: 'repay', amount: amount, person: personFrom(['paid', 'pay', 'repaid', 'returned']), accountHint: accountHint, note: '' };
    if (/\b(borrowed|borrow|dhar)\b/.test(t))
      return { type: 'borrow', amount: amount, person: personFrom(['borrowed', 'borrow', 'dhar']), accountHint: accountHint, note: '' };
    if (/\b(lent|lend)\b/.test(t))
      return { type: 'lend', amount: amount, person: personFrom(['lent', 'lend']), accountHint: accountHint, note: '' };
    if (/\b(received|receive|got|income|salary|allowance|tuition)\b/.test(t))
      return { type: 'income', amount: amount, person: null, accountHint: accountHint,
        note: raw.replace(m[1], ' ').replace(/\b(received|receive|got|income|bkash|nagad|rocket|bank|cash|card|wallet)\b/gi, ' ').replace(/\s+/g, ' ').trim() };
    var note = raw.replace(m[1], ' ')
      .replace(/\b(bkash|nagad|rocket|bank|cash|card|wallet)\b/gi, ' ')
      .replace(/\s+/g, ' ').trim();
    return { type: 'expense', amount: amount, person: null, accountHint: accountHint, note: note };
  }

  /* CSV with formula-injection escaping. */
  function toCSV(rows) {
    function cell(v) {
      var s = String(v == null ? '' : v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
      return s;
    }
    return rows.map(function (r) { return r.map(cell).join(','); }).join('\n');
  }

  var NUM_FMT = typeof Intl !== 'undefined' ? new Intl.NumberFormat('en-IN') : null;
  function formatMoney(poisha, sign) {
    var neg = poisha < 0, abs = Math.abs(poisha);
    var taka = Math.floor(abs / 100), p = abs % 100;
    var s = NUM_FMT ? NUM_FMT.format(taka) : String(taka);
    if (p) s += '.' + (p < 10 ? '0' : '') + p;
    return (neg ? '−' : '') + (sign || '') + s;
  }

  var api = { TX_TYPES: TX_TYPES, accountDelta: accountDelta, destDelta: destDelta,
    isIncome: isIncome, isSpending: isSpending, accountBalance: accountBalance,
    totalBalance: totalBalance, peopleLedger: peopleLedger, splitShares: splitShares,
    settleUp: settleUp, nextCycleDate: nextCycleDate, goalMonthly: goalMonthly,
    safeToSpend: safeToSpend, advanceDue: advanceDue, budgetState: budgetState,
    parseQuickText: parseQuickText, toCSV: toCSV, formatMoney: formatMoney };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BrokelyCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
