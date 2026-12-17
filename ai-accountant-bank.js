/* STEP 29 - Accountant > Bank Reconciliation > AI Match Suggestions (AIPanel).
 * Candidate matches are SCORED deterministically from amount, transaction date, reference number and payment
 * description. AI only explains each suggestion and what to verify. "Use suggestion" just pre-selects the payment in
 * the existing matching dropdown; the Accountant must still press the existing "Match / review" button, which runs the
 * app's own amount and duplicate checks. Nothing is reconciled automatically. */
(function () {
  'use strict';
  const num = n => Number(n) || 0, esc = AI.esc;
  const dayDiff = (a, b) => Math.abs(Math.round((new Date(a) - new Date(b)) / 864e5));
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  function suggestions() {
    const used = new Set(accountantState.bankTransactions.filter(t => t.status === 'Reconciled' && t.linkedPaymentId != null).map(t => String(t.linkedPaymentId)));
    const pool = pays.filter(p => num(p.amt) > 0 && p.status !== 'Refunded' && !used.has(String(p.id)));
    return accountantState.bankTransactions.filter(t => t.status !== 'Reconciled').map((t, i) => {
      const cands = pool.map(p => {
        const name = students.find(s => +s.id === +p.sid)?.name || '', fields = [];
        let score = 0;
        if (num(p.amt) === num(t.amount)) { score += 45; fields.push('amount matches exactly'); }
        else if (num(t.amount) > 0 && Math.abs(num(p.amt) - num(t.amount)) / num(t.amount) <= 0.02) { score += 20; fields.push('amount within 2%'); }
        const d = t.date && p.date ? dayDiff(t.date, p.date) : 99;
        if (d <= 3) { score += 20; fields.push(`dates ${d} day(s) apart`); } else if (d <= 7) { score += 10; fields.push(`dates ${d} days apart`); }
        const ref = norm(t.reference), rc = norm(p.rcpt);
        if (ref && rc && (ref === rc || ref.includes(rc) || norm(t.description).includes(rc))) { score += 25; fields.push('reference / receipt number matches'); }
        if (name && norm(t.description).includes(norm(name))) { score += 10; fields.push('payer name appears in the description'); }
        return { p, score, fields, dateGap: d };
      }).filter(c => c.score >= 30).sort((a, b) => b.score - a.score).slice(0, 2);
      return { t, ref: 'T' + (i + 1), cands: cands.map(c => ({ ...c, confidence: c.score >= 75 ? 'High' : c.score >= 50 ? 'Medium' : 'Low' })) };
    });
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-aibank-use]'); if (!b) return;
    const [tid, pid] = b.dataset.aibankUse.split('|');
    const sel = [...document.querySelectorAll('#view [data-accountant-bank-link]')].find(s => s.dataset.accountantBankLink === tid);
    if (!sel) return toast('The matching dropdown for this transaction was not found.');
    sel.value = pid; sel.scrollIntoView({ block: 'center' }); sel.focus();
    toast('Payment pre-selected. Review it, then press "Match / review" to confirm.');
  });

  AIPanel.create({
    id: 'aiBankHost', feature: 'accountant.bankMatch', title: 'AI match suggestions',
    intro: 'Suggests possible ERP payment matches for unreconciled bank entries using amount, date, reference and description, with a confidence level and the fields that matched. You confirm every match yourself.',
    button: 'Explain suggestions', busy: 'Comparing statement entries…', maxTokens: 3500,
    when: () => state.panel === 'accountant' && state.mod === 'Bank Reconciliation',
    anchor: view => view.querySelector('.acct-intro'),
    scopeKey: () => accountantState.bankTransactions.filter(t => t.status !== 'Reconciled').length,
    facts: () => {
      const list = suggestions();
      const row = x => x.cands.length ? x.cands.map(c => `<tr><td>${x.ref}</td><td>${esc(x.t.date)} · ${esc(x.t.description)}<br><small>${esc(x.t.reference || '—')} · ${inr(x.t.amount)}</small></td><td>${esc(c.p.rcpt)} · ${inr(c.p.amt)} · ${esc(c.p.date)}</td><td>${c.confidence} (${c.score})</td><td>${esc(c.fields.join('; '))}</td><td><button type="button" class="btn sm alt" data-aibank-use="${esc(x.t.id)}|${esc(c.p.id)}">Use suggestion</button></td></tr>`).join('')
        : `<tr><td>${x.ref}</td><td>${esc(x.t.date)} · ${esc(x.t.description)}<br><small>${esc(x.t.reference || '—')} · ${inr(x.t.amount)}</small></td><td colspan="4">No likely ERP payment found. Review manually.</td></tr>`;
      const before = `<details class="air-saved" open><summary>Suggested matches from fixed scoring (${list.length} unreconciled entr${list.length === 1 ? 'y' : 'ies'}) · no AI used</summary>${list.length ? `<div class="table-wrap"><table><tr><th>Ref</th><th>Bank entry</th><th>Possible ERP payment</th><th>Confidence</th><th>Matching fields</th><th></th></tr>${list.map(row).join('')}</table></div>` : ''}<p class="muted">Score: exact amount 45, amount within 2% 20, date within 3 days 20 (7 days 10), reference 25, name in description 10. High ≥ 75, Medium ≥ 50.</p></details>`;
      return {
        rows: list.length, before,
        payload: { today, entries: list.map(x => ({ ref: x.ref, date: x.t.date, amount: num(x.t.amount), reference: x.t.reference || '', status: x.t.status, isDebit: num(x.t.amount) < 0, candidates: x.cands.map(c => ({ receipt: c.p.rcpt, amount: num(c.p.amt), date: c.p.date, mode: c.p.mode, confidence: c.confidence, score: c.score, matchedFields: c.fields })) })) },
        used: `${list.length} unreconciled bank entr${list.length === 1 ? 'y' : 'ies'} and unlinked ERP payments. Descriptions and payer names are not sent; only amounts, dates, references and which fields matched.`,
        scopeLabel: `${list.length} entr${list.length === 1 ? 'y' : 'ies'}`, empty: 'All bank transactions are reconciled. There is nothing to match.'
      };
    },
    system: () => `You help a school Accountant with bank reconciliation. The entries JSON lists unreconciled bank statement entries (T1, T2...) with candidate ERP payments already scored by a fixed rule.
For each entry, in markdown: state the best candidate (receipt number) with its confidence, explain in one sentence which fields matched and which did not, and list what the Accountant should verify (for example bank reference, payer, date gap). For entries with no candidate, or negative amounts (bank charges, debits), say they need manual review and suggest what to check. For Low confidence say clearly that it is uncertain and must not be reconciled without verification.
Finish with a short "Review order" list. Rules: use only the supplied data; do not invent receipts, payments or references; never say a transaction is reconciled - the Accountant confirms each match with the existing Match / review button.`,
    note: 'Suggestions only. No transaction has been reconciled. "Use suggestion" pre-selects a payment; you must press Match / review to confirm.'
  });
})();
