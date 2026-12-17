/* STEP 27 - Accountant > Fee Dues & Defaulters > AI Follow-up Prioritization (built on AIPanel).
 * Priority is CALCULATED here from two factors only: outstanding amount and days overdue (plus reminder history to
 * spot accounts needing manual review). No personal characteristics (gender, guardian, address, category, etc.) are
 * used or sent. Student names are replaced by tokens (A1, A2...) before sending and restored locally afterwards.
 * AI summarises follow-up history, explains the order and drafts reminder messages. Nothing is sent or changed:
 * the Accountant uses the existing "Send reminder" button if they decide to follow up. */
(function () {
  'use strict';
  const { num, daysBetween } = AIPanel;
  const esc = AI.esc;
  const REVIEW_DAYS = 45, REVIEW_REMINDERS = 3;

  function accounts(cls, scope) {
    const tk = AIPanel.tokenizer('A');
    const list = students.map(s => {
      const bill = accountantState.bills.find(b => +b.studentId === +s.id);
      const balance = Math.max(0, num(s.fee) - num(s.paid));
      const due = bill?.dueDate || '';
      const overdueDays = due && due < today ? daysBetween(due, today) : 0;
      const rem = (accountantState.reminderHistory || []).filter(r => +r.studentId === +s.id);
      const lastPay = pays.filter(p => +p.sid === +s.id && num(p.amt) > 0).map(p => p.date).sort().pop() || '';
      return { s, balance, due, overdueDays, rem, lastPay };
    }).filter(a => a.balance > 0 && (!cls || a.s.cls === cls) && (scope !== 'overdue' || a.overdueDays > 0));
    const maxBal = Math.max(1, ...list.map(a => a.balance)), maxDays = Math.max(1, ...list.map(a => a.overdueDays));
    list.forEach(a => {
      a.score = Math.round((a.balance / maxBal) * 50 + (a.overdueDays / maxDays) * 50);
      a.review = [];
      if (a.overdueDays >= REVIEW_DAYS) a.review.push(`overdue ${a.overdueDays} days`);
      if (a.rem.length >= REVIEW_REMINDERS) a.review.push(`${a.rem.length} reminders already sent`);
      if (a.overdueDays > 0 && a.rem.length && !a.lastPay) a.review.push('reminded but no payment on record');
    });
    list.sort((x, y) => y.score - x.score).forEach((a, i) => { a.rank = i + 1; a.token = tk.token(a.s.id); });
    return { list, tk };
  }

  AIPanel.create({
    id: 'aiDuesHost', feature: 'accountant.duesPriority', title: 'AI follow-up prioritization',
    intro: 'Accounts are ranked by a fixed rule using only outstanding amount (50%) and days overdue (50%). AI summarises follow-up history, explains the order, flags accounts for manual review and drafts reminder messages for you to edit. Nothing is sent automatically.',
    button: 'Generate follow-up plan', busy: 'Prioritising overdue accounts…', maxTokens: 4000,
    when: () => state.panel === 'accountant' && state.mod === 'Fee Dues & Defaulters',
    anchor: view => view.querySelector('.acct-intro'),
    controls: [
      { key: 'cls', label: 'Class', options: () => [['', 'All classes'], ...[...new Set(students.map(s => s.cls))].sort().map(c => [c, c])] },
      { key: 'scope', label: 'Accounts', default: 'overdue', options: () => [['overdue', 'Overdue only'], ['all', 'All with balance']] }
    ],
    facts: S => {
      const { list, tk } = accounts(S.cls, S.scope);
      const top = list.slice(0, 15);
      const before = `<details class="air-saved" open><summary>Priority order from the fixed rule (${list.length} account(s)) · no AI used</summary>${list.length ? `<div class="table-wrap"><table><tr><th>#</th><th>Student</th><th>Class</th><th>Balance</th><th>Due date</th><th>Days overdue</th><th>Reminders</th><th>Score</th><th>Manual review</th></tr>${list.map(a => `<tr><td>${a.rank}</td><td>${esc(a.s.name)}</td><td>${esc(a.s.cls)}</td><td>${inr(a.balance)}</td><td>${esc(a.due || '—')}</td><td>${a.overdueDays}</td><td>${a.rem.length}</td><td>${a.score}</td><td>${a.review.length ? esc(a.review.join('; ')) : '—'}</td></tr>`).join('')}</table></div>` : ''}<p class="muted">Score = 50 × balance ÷ largest balance + 50 × days overdue ÷ longest overdue. Manual review: overdue ${REVIEW_DAYS}+ days, ${REVIEW_REMINDERS}+ reminders, or reminded with no payment recorded.</p></details>`;
      return {
        rows: list.length, before,
        payload: { today, accountsShown: top.length, totalAccounts: list.length, accounts: top.map(a => ({ ref: a.token, rank: a.rank, class: a.s.cls, balance: a.balance, dueDate: a.due, daysOverdue: a.overdueDays, priorityScore: a.score, lastPaymentDate: a.lastPay || null, reminders: a.rem.slice(-3).map(r => ({ date: r.date })), reminderCount: a.rem.length, manualReviewReasons: a.review })) },
        used: `${list.length} account(s) with a balance${S.cls ? ' in ' + S.cls : ''}${S.scope === 'overdue' ? ', overdue only' : ''} (top 15 sent). Only class, amounts, dates and reminder counts are sent; names are replaced by codes.`,
        scopeLabel: `${S.cls || 'All classes'} · ${list.length} account(s)`,
        empty: 'No accounts with an outstanding balance match this selection.',
        restore: t => tk.restore(t, id => students.find(s => String(s.id) === String(id))?.name)
      };
    },
    system: () => `You help a school Accountant plan fee follow-ups (school ERP). The accounts JSON is already ranked by a fixed rule (priorityScore from balance and days overdue only). Each account is identified by a code like A1; keep the codes exactly.
Write in markdown:
1. **Summary** - total accounts, how many overdue, the overall follow-up picture (2-3 sentences).
2. **Follow-up priority list** - a table: Rank | Code | Class | Balance (Rs) | Days overdue | Reminders | Suggested next step. Keep the given rank order; do not re-rank.
3. **Follow-up history** - one line per account that has reminders, summarising count and last date.
4. **Needs manual review** - only accounts with manualReviewReasons; quote the reasons. Say a staff member should review them; do not recommend penalties, legal action or service withdrawal.
5. **Suggested reminder messages** - three short polite templates (gentle first reminder, second reminder, overdue follow-up) using placeholders [Parent name], [Student name], [Amount], [Due date]. Respectful, no threats.
Rules: use only the supplied data; never invent amounts or dates; never use or infer personal characteristics; you cannot send messages or change balances.`,
    note: 'Ranking comes from a fixed rule; text is AI-generated. No reminder was sent and no balance was changed. Use the existing Send reminder button if you decide to follow up.'
  });
})();
