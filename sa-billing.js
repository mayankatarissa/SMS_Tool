// Super Admin panel - Subscription & License, Integration Management.
// Depends on sa-core.js. All operations are frontend simulations backed by localStorage.

// =====================================================================
// Subscription & License
// =====================================================================
SA.tabs['Subscription & License'] = ['overview', 'plans', 'subs', 'history'];
SA.qGroup['Subscription & License'] = 'subs';
SA.subRows = () => SA.d.subs.map(s => ({s, sc: SA.school(s.schoolId), plan: SA.plan(s.planId), st: SA.subStatus(s), left: saDaysLeft(s.expiry)})).filter(r => r.sc);
SA.expiring = (days = 60) => SA.subRows().filter(r => (r.st === 'Active' || r.st === 'Trial') && r.left >= 0 && r.left <= days && r.sc.status === 'Active').sort((a, b) => a.left - b.left);
SA.views['Subscription & License'] = () => {
  const rows = SA.subRows(), tab = SA.curTab('Subscription & License'), exp = SA.expiring(60);
  const live = rows.filter(r => r.st === 'Active'), arr = live.reduce((a, r) => a + (r.s.amount || 0), 0);
  const banner = exp.length ? SA.banner('warn', '<b>' + exp.length + ' subscription' + (exp.length > 1 ? 's' : '') + ' expire within 60 days:</b> ' + exp.map(r => saE(r.sc.name) + ' (' + r.left + ' d)').join(', '), tab === 'subs' ? '' : SA.btn('Review', 'go', 'data-mod="Subscription & License" data-tab="subs" data-f="subs:status:expiring"', 'sm alt')) : '';
  const body = tab === 'plans' ? SA.plansTab() : tab === 'subs' ? SA.subsTab() : tab === 'history' ? SA.historyTab() : SA.subOverview(rows, exp);
  return banner + SA.kpis([
    [live.length, 'Active subscriptions', 'Paid plans in good standing'],
    [rows.filter(r => r.st === 'Trial').length, 'On trial', 'Converting soon'],
    [exp.length, 'Expiring in 60 days', exp.length ? 'Renewals due' : 'Nothing due'],
    [rows.filter(r => r.st === 'Expired' || r.st === 'Suspended').length, 'Expired / suspended', 'Need follow-up'],
    [inr(arr), 'Annual recurring revenue', 'Active paid plans']
  ]) + SA.tabsHtml('Subscription & License', [['overview', 'Overview'], ['plans', 'Plans'], ['subs', 'School Subscriptions', rows.length], ['history', 'History']]) + body;
};
SA.subOverview = (rows, exp) => {
  const colors = {Starter: '#94a3b8', Standard: '#3b82a6', Premium: '#0d9488', Enterprise: '#102a43'};
  const segs = SA.d.plans.map(p => [p.name, rows.filter(r => r.plan?.id === p.id && (r.st === 'Active' || r.st === 'Trial')).length, colors[p.name] || '#eab308']).filter(s => s[1] > 0);
  const usage = rows.filter(r => r.plan && r.sc.status === 'Active').map(r => ({r, p: saPct(r.sc.students, r.plan.maxStudents)})).sort((a, b) => b.p - a.p);
  const next90 = SA.expiring(90), renewing = next90.filter(r => r.s.autoRenew).reduce((a, r) => a + (r.plan?.price || 0), 0), risk = next90.filter(r => !r.s.autoRenew).reduce((a, r) => a + (r.plan?.price || 0), 0);
  return '<div class="sa-cols"><div class="card sa-card"><h2>Expiring soon</h2>' + (exp.length ? exp.map(r => '<div class="sa-alert"><span><b>' + saE(r.sc.name) + '</b><br><small class="muted">' + saE(r.plan?.name) + (r.st === 'Trial' ? ' trial' : ' plan') + ' · ends ' + saFmtD(r.s.expiry) + ' (' + r.left + ' days) · auto-renew ' + (r.s.autoRenew ? 'on' : 'off') + '</small></span><span class="sa-rowact">' + SA.btn('Send reminder', 'sub-remind', 'data-id="' + r.sc.id + '"', 'sm alt') + SA.btn(r.st === 'Trial' ? 'Convert' : 'Renew', 'sub-renew', 'data-id="' + r.sc.id + '"', 'sm') + '</span></div>').join('') : '<div class="sa-empty-sm">No subscriptions expire in the next 60 days.</div>') + '</div>' +
    '<div class="card sa-card"><h2>Plan distribution</h2>' + SA.donut(segs, String(segs.reduce((a, s) => a + s[1], 0))) + '</div></div>' +
    '<div class="sa-cols"><div class="card sa-card"><h2>Usage against plan limits</h2><p class="muted" style="margin:0 0 6px">Student count compared with each school’s plan limit.</p>' + SA.bars(usage.map(u => [u.r.sc.name, u.p, u.p >= 100 ? 'bad' : u.p >= 85 ? 'warn' : '', u.p + '%'])) + '</div>' +
    '<div class="card sa-card sa-ai"><h2>AI usage and cost tracking</h2><p class="muted" style="margin:0">Simulated projection from current subscription data.</p><ul><li>Renewals due in the next 90 days: <b>' + next90.length + '</b> worth ' + inr(next90.reduce((a, r) => a + (r.plan?.price || 0), 0)) + '.</li><li>Auto-renewing: <b>' + inr(renewing) + '</b>. At risk (auto-renew off): <b>' + inr(risk) + '</b>.</li><li>' + (usage[0] && usage[0].p >= 85 ? '<b>' + saE(usage[0].r.sc.name) + '</b> is at ' + usage[0].p + '% of its student limit; discuss an upgrade.' : 'No school is near its student limit.') + '</li></ul></div></div>';
};
SA.plansTab = () => SA.head('Subscription plans', 'Plans, feature limits and the number of schools on each.', SA.btn('+ Add plan', 'plan-add')) +
  '<div class="sa-cardgrid">' + SA.d.plans.map(p => {
    const n = SA.d.subs.filter(s => s.planId === p.id && SA.school(s.schoolId)).length;
    return '<div class="card sa-card sa-plan"><h2>' + saE(p.name) + '</h2><div class="price">' + inr(p.price) + '<small> / year</small></div><div class="muted">' + n + ' school' + (n === 1 ? '' : 's') + ' on this plan</div><ul><li>Up to <b>' + saNum(p.maxStudents) + '</b> students</li><li>Up to <b>' + saNum(p.maxStaff) + '</b> staff</li><li><b>' + saNum(p.storage) + ' GB</b> storage</li><li><b>' + saNum(p.sms) + '</b> SMS credits / year</li>' + p.features.map(x => '<li>' + saE(x) + '</li>').join('') + '</ul><div class="sa-rowact">' + SA.btn('Edit plan', 'plan-edit', 'data-id="' + p.id + '"', 'sm alt') + SA.btn('Delete', 'plan-delete', 'data-id="' + p.id + '"', 'sm alt') + '</div></div>';
  }).join('') + '</div>';
SA.subsTab = () => SA.head('School subscriptions', 'Assign, change, renew and monitor each school’s plan.', SA.btn('Export CSV', 'sub-export', '', 'alt')) +
  '<div class="sa-toolbar">' + SA.search('subs', 'Search by school or plan…') + SA.select('subs', 'plan', 'All plans', SA.d.plans.map(p => [p.id, p.name])) + SA.select('subs', 'status', 'All statuses', ['Trial', 'Active', 'Expired', 'Suspended', ['expiring', 'Expiring soon (60 days)']]) + '</div><div id="saList" data-list="subs">' + SA.lists.subs() + '</div>';
SA.filterSubs = () => {
  const q = SA.f('subs', 'q').toLowerCase(), pl = SA.f('subs', 'plan'), st = SA.f('subs', 'status');
  return SA.subRows().filter(r => (!pl || r.s.planId === pl) && (!st || (st === 'expiring' ? (r.st === 'Active' || r.st === 'Trial') && r.left >= 0 && r.left <= 60 : r.st === st)) && (!q || (r.sc.name + ' ' + r.sc.code + ' ' + (r.plan?.name || '')).toLowerCase().includes(q)));
};
SA.lists.subs = () => {
  const r = SA.filterSubs();
  const rows = r.map(x => {
    const s = x.s, id = 'data-id="' + x.sc.id + '"', pct = x.plan ? saPct(x.sc.students, x.plan.maxStudents) : 0;
    const left = x.left < 0 ? 'Ended ' + (-x.left) + ' d ago' : x.left + ' days left';
    const stBtn = x.sc.status === 'Suspended' ? SA.btn('Reactivate', 'school-status', id + ' data-status="Active"', 'sm') : x.sc.status === 'Active' ? SA.btn('Suspend', 'school-status', id + ' data-status="Suspended"', 'sm alt') : '';
    return '<tr><td><b>' + saE(x.sc.name) + '</b><small>' + saE(s.id) + ' · school ' + saE(x.sc.status.toLowerCase()) + '</small></td><td>' + saE(x.plan?.name || '—') + '<small>' + (s.amount ? inr(s.amount) : 'Free trial') + '</small></td><td>' + SA.tag(x.st) + '</td><td>' + saFmtD(s.start) + '<small>to ' + saFmtD(s.expiry) + '</small></td><td class="' + (x.left < 0 ? 'over' : '') + '">' + left + '</td><td><label class="sa-switch"><input type="checkbox" data-sa-change="sub-auto" ' + id + (s.autoRenew ? ' checked' : '') + '><i></i></label></td><td style="min-width:110px">' + saNum(x.sc.students) + ' / ' + saNum(x.plan?.maxStudents) + SA.meter(pct) + '</td><td><div class="sa-rowact">' + SA.btn('Change plan', 'sub-change', id, 'sm alt') + SA.btn(x.st === 'Trial' ? 'Convert' : 'Renew', 'sub-renew', id, 'sm') + stBtn + '</div></td></tr>';
  });
  return '<p class="sa-count">' + r.length + ' of ' + SA.subRows().length + ' subscriptions</p>' + SA.table(['School', 'Plan', 'Status', 'Term', 'Remaining', 'Auto-renew', 'Student usage', ''], rows, 'No subscriptions match the current search or filters.');
};
SA.historyTab = () => SA.head('Subscription history', 'Every plan assignment, renewal, upgrade, downgrade and suspension.') +
  '<div class="sa-toolbar">' + SA.search('hist', 'Search notes or invoice numbers…') + SA.select('hist', 'school', 'All schools', SA.schoolOpts()) + SA.select('hist', 'action', 'All actions', ['Subscription created', 'Trial started', 'Plan assigned', 'Upgraded', 'Downgraded', 'Renewed', 'Suspended', 'Reactivated', 'Expired']) + '</div><div id="saList" data-list="hist">' + SA.lists.hist() + '</div>';
SA.lists.hist = () => {
  const q = SA.f('hist', 'q').toLowerCase(), sc = SA.f('hist', 'school'), ac = SA.f('hist', 'action');
  const r = SA.d.subHistory.filter(h => (!sc || h.schoolId === sc) && (!ac || h.action === ac) && (!q || (h.note + ' ' + h.invoice + ' ' + SA.sn(h.schoolId)).toLowerCase().includes(q))).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  return '<p class="sa-count">' + r.length + ' records</p>' + SA.table(['Date', 'School', 'Action', 'Plan', '#Amount', 'Invoice', 'By', 'Note'], r.map(h => '<tr><td>' + saFmtD(h.date) + '</td><td>' + saE(SA.sn(h.schoolId)) + '</td><td>' + SA.tag(h.action, ({Upgraded: 'ok', Renewed: 'ok', Downgraded: 'warn', Suspended: 'bad', Expired: 'bad'})[h.action] || 'info') + '</td><td>' + (h.from && h.from !== h.to ? saE(SA.plan(h.from)?.name || '—') + ' → ' : '') + saE(SA.plan(h.to)?.name || '—') + '</td><td class="num">' + (h.amount ? inr(h.amount) : '—') + '</td><td>' + saE(h.invoice || '—') + '</td><td>' + saE(h.by) + '</td><td>' + saE(h.note) + '</td></tr>'), 'No history records match.');
};
SA.act['sub-export'] = () => { const r = SA.filterSubs(); SA.csv('subscriptions.csv', ['School', 'Plan', 'Status', 'Start', 'Expiry', 'Days left', 'Auto-renew', 'Amount'], r.map(x => [x.sc.name, x.plan?.name || '', x.st, x.s.start, x.s.expiry, x.left, x.s.autoRenew ? 'Yes' : 'No', x.s.amount])); toast('Exported ' + r.length + ' subscriptions'); };

// ---- plan assignment, upgrade / downgrade simulation ----
SA.planPreview = (sid, pid, status) => {
  const s = SA.school(sid), sub = SA.sub(sid), np = SA.plan(pid), op = SA.plan(sub?.planId);
  if (!s || !np) return {html: '', block: 'Choose a plan.'};
  const eff = SA.subStatus(sub), mid = !!(sub && eff === 'Active' && status === 'Active' && op && op.id !== np.id);
  let block = '';
  if (s.students > np.maxStudents) block = s.name + ' has ' + saNum(s.students) + ' students, above the ' + np.name + ' limit of ' + saNum(np.maxStudents) + '.';
  else if (s.staff > np.maxStaff) block = s.name + ' has ' + saNum(s.staff) + ' staff, above the ' + np.name + ' limit of ' + saNum(np.maxStaff) + '.';
  else if (status === 'Trial' && sub && eff === 'Active') block = 'A school on a paid active plan cannot be moved back to a trial.';
  let title, detail, kind;
  if (status === 'Trial') { title = '30-day trial'; detail = 'No charge. The trial runs 30 days from the chosen start date.'; kind = 'info'; }
  else if (mid) {
    const left = Math.max(0, saDaysLeft(sub.expiry)), diff = np.price - op.price;
    title = diff > 0 ? 'Upgrade' : 'Downgrade'; kind = diff > 0 ? 'ok' : 'warn';
    detail = diff > 0 ? 'Effective immediately. Pro-rated charge today: ' + inr(Math.round(diff * left / 365)) + ' for the ' + left + ' remaining days. The term still ends ' + saFmtD(sub.expiry) + '.' : 'Effective immediately. A pro-rated credit of ' + inr(Math.round(-diff * left / 365)) + ' is applied to the next invoice. The term still ends ' + saFmtD(sub.expiry) + '.';
  } else { title = op && op.id === np.id ? 'Renewal' : op ? 'New term on ' + np.name : 'New subscription'; detail = 'A new 12-month term starts on the chosen date. Invoice amount: ' + inr(np.price) + '.'; kind = 'info'; }
  const lim = '<br><small>' + saE(np.name) + ' limits: ' + saNum(np.maxStudents) + ' students (school has ' + saNum(s.students) + '), ' + saNum(np.maxStaff) + ' staff (school has ' + saNum(s.staff) + '), ' + saNum(np.storage) + ' GB storage.</small>';
  return {block, html: '<div class="sa-banner ' + (block ? 'bad' : kind) + '"><span><b>' + saE(title) + '.</b> ' + (block ? saE(block) : detail) + lim + '</span></div>'};
};
SA.act['sub-change'] = el => {
  const sid = el.dataset.id, sc = SA.school(sid); if (!sc) return;
  const sub = SA.sub(sid), status = el.dataset.status || 'Active', plan = sub?.planId || 'PLN-STD';
  SA.openFn(() => {
    const f = SA.fld, cur = SA.sub(sid);
    return {title: 'Change plan: ' + sc.name, eyebrow: 'Subscription & License', html: SA.form('subchange',
      '<div class="full sa-banner">' + (cur ? 'Current: <b>' + saE(SA.plan(cur.planId)?.name || '—') + '</b> · ' + saE(SA.subStatus(cur)) + ' · ends ' + saFmtD(cur.expiry) : 'This school has no subscription yet.') + '</div>' +
      f('Plan', 'plan', plan, {type: 'select', opts: SA.d.plans.map(p => [p.id, p.name + ' · ' + inr(p.price) + '/yr']), req: true, attrs: 'data-sa-change="plan-preview"'}) +
      f('Subscription type', 'status', status, {type: 'select', opts: [['Active', 'Paid (12 months)'], ['Trial', 'Trial (30 days)']], attrs: 'data-sa-change="plan-preview"'}) +
      f('Start date', 'start', today, {type: 'date', req: true}) + f('Auto-renew', 'autoRenew', cur ? cur.autoRenew : true, {type: 'checkbox'}) +
      '<div id="saPlanPreview" class="full">' + SA.planPreview(sid, plan, status).html + '</div>', 'Apply plan', '<input type="hidden" name="schoolId" value="' + saE(sid) + '">')};
  });
};
SA.chg['plan-preview'] = el => { const f = el.form, box = f.querySelector('#saPlanPreview'); if (box) box.innerHTML = SA.planPreview(f.elements.schoolId.value, f.elements.plan.value, f.elements.status.value).html; };
SA.forms.subchange = (f, form) => {
  const sid = String(f.get('schoolId')), s = SA.school(sid), np = SA.plan(String(f.get('plan'))), status = String(f.get('status')), start = String(f.get('start')), auto = f.get('autoRenew') === 'on';
  if (!s || !np) return SA.err(form, 'Choose a plan.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || isNaN(new Date(start + 'T00:00'))) return SA.err(form, 'Enter a valid start date.');
  if (saDaysLeft(start) > 30) return SA.err(form, 'The start date cannot be more than 30 days in the future.');
  if (s.status !== 'Active') return SA.err(form, 'Activate ' + s.name + ' before changing its plan.');
  const pv = SA.planPreview(sid, np.id, status); if (pv.block) return SA.err(form, pv.block);
  let sub = SA.sub(sid); const op = SA.plan(sub?.planId), eff = SA.subStatus(sub), oldLabel = sub ? (op?.name || '—') + ' · ' + eff : '—';
  const mid = !!(sub && eff === 'Active' && status === 'Active' && op && op.id !== np.id);
  if (!sub) { sub = {id: saNext('SUB', SA.d.subs), schoolId: sid, planId: np.id, status: 'Active', start, expiry: start, autoRenew: auto, amount: 0, cycle: 'Annual'}; SA.d.subs.push(sub); }
  let action, amount = 0, note, inv = '';
  if (status === 'Trial') { Object.assign(sub, {planId: np.id, status: 'Trial', start, expiry: saPlusDays(start, 30), amount: 0, cycle: 'Trial (30 days)'}); action = 'Trial started'; note = '30-day ' + np.name + ' trial started.'; }
  else if (mid) {
    const left = Math.max(0, saDaysLeft(sub.expiry)), diff = np.price - op.price;
    action = diff > 0 ? 'Upgraded' : 'Downgraded'; sub.planId = np.id; sub.amount = np.price;
    amount = diff > 0 ? Math.round(diff * left / 365) : 0; if (amount) inv = SA.invoiceNo();
    note = diff > 0 ? 'Upgraded from ' + op.name + ' with a pro-rated charge for ' + left + ' days.' : 'Downgraded from ' + op.name + '; pro-rated credit of ' + inr(Math.round(-diff * left / 365)) + ' on the next invoice.';
  } else {
    const same = op && op.id === np.id;
    Object.assign(sub, {planId: np.id, status: 'Active', start, expiry: saPlusDays(start, 365), amount: np.price, cycle: 'Annual'});
    action = same ? 'Renewed' : op ? 'Plan assigned' : 'Subscription created'; amount = np.price; inv = SA.invoiceNo();
    note = (same ? 'Renewed ' : 'Assigned ') + np.name + ' for 12 months from ' + saFmtD(start) + '.';
  }
  sub.autoRenew = auto; delete sub.prevStatus; SA.save('subs');
  SA.history(sid, action, op?.id || null, np.id, amount, note, inv);
  SA.audit('Subscription', action === 'Upgraded' ? 'Plan upgraded' : action === 'Downgraded' ? 'Plan downgraded' : action === 'Trial started' ? 'Trial started' : 'Plan assigned', s.name + ': ' + note, {school: sid, target: sub.id, changes: [{field: 'Subscription', from: oldLabel, to: np.name + ' · ' + SA.subStatus(sub)}, {field: 'Expiry', from: '—', to: saFmtD(sub.expiry)}]});
  SA.ui.modalFn = null; SA.done(action === 'Upgraded' ? 'Upgraded to ' + np.name : action === 'Downgraded' ? 'Downgraded to ' + np.name : 'Plan applied: ' + np.name);
};
SA.act['sub-renew'] = el => {
  const sc = SA.school(el.dataset.id), sub = SA.sub(el.dataset.id), plan = SA.plan(sub?.planId); if (!sc || !sub || !plan) return;
  if (sc.status === 'Suspended') { toast('Reactivate ' + sc.name + ' before renewing.'); return; }
  if (SA.subStatus(sub) === 'Trial') { SA.act['sub-change']({dataset: {id: sc.id, status: 'Active'}}); return; }
  const expired = SA.subStatus(sub) === 'Expired', newExpiry = saPlusDays(expired ? today : sub.expiry, 365);
  SA.confirm({title: 'Renew ' + sc.name + '?', msg: 'Extends the <b>' + saE(plan.name) + '</b> plan by 12 months to <b>' + saFmtD(newExpiry) + '</b> and raises an invoice for <b>' + inr(plan.price) + '</b> (simulated).' + (sc.status !== 'Active' ? ' Note: the school is ' + saE(sc.status.toLowerCase()) + '; activate it from School Management.' : ''), label: 'Renew subscription', cb: () => {
    const oldExp = sub.expiry, inv = SA.invoiceNo();
    if (expired) sub.start = today;
    sub.expiry = newExpiry; sub.status = 'Active'; sub.amount = plan.price; delete sub.prevStatus; SA.save('subs');
    SA.history(sc.id, 'Renewed', plan.id, plan.id, plan.price, 'Renewed for 12 months.', inv);
    SA.audit('Subscription', 'Subscription renewed', sc.name + ' renewed on the ' + plan.name + ' plan until ' + saFmtD(newExpiry) + '.', {school: sc.id, target: sub.id, changes: [{field: 'Expiry', from: saFmtD(oldExp), to: saFmtD(newExpiry)}]});
    SA.done('Renewed until ' + saFmtD(newExpiry));
  }});
};
SA.act['sub-remind'] = el => {
  const sc = SA.school(el.dataset.id), sub = SA.sub(el.dataset.id); if (!sc || !sub) return;
  const ad = SA.user(sc.adminId);
  SA.audit('Subscription', 'Renewal reminder sent', 'Renewal reminder sent to ' + (ad?.name || 'the school administrator') + ' at ' + sc.name + '. Plan ends ' + saFmtD(sub.expiry) + '.', {school: sc.id, target: sub.id});
  SA.done('Reminder sent to ' + (ad?.email || sc.email) + ' (simulated)');
};
SA.chg['sub-auto'] = el => {
  const sub = SA.sub(el.dataset.id), sc = SA.school(el.dataset.id); if (!sub) return;
  sub.autoRenew = el.checked; SA.save('subs');
  SA.audit('Subscription', 'Auto-renew changed', 'Auto-renew ' + (el.checked ? 'enabled' : 'disabled') + ' for ' + sc.name + '.', {school: sc.id, target: sub.id, changes: [{field: 'Auto-renew', from: el.checked ? 'Off' : 'On', to: el.checked ? 'On' : 'Off'}]});
  SA.done('Auto-renew ' + (el.checked ? 'on' : 'off') + ' for ' + sc.name);
};

// ---- plan catalogue ----
SA.planForm = id => {
  const p = id ? SA.plan(id) : null, v = p || {}, f = SA.fld;
  return SA.form('plan', f('Plan name', 'name', v.name, {req: true}) + f('Price per year (₹)', 'price', v.price, {type: 'number', req: true, attrs: 'min="0"'}) + f('Student limit', 'maxStudents', v.maxStudents, {type: 'number', req: true, attrs: 'min="1"'}) + f('Staff limit', 'maxStaff', v.maxStaff, {type: 'number', req: true, attrs: 'min="1"'}) + f('Storage (GB)', 'storage', v.storage, {type: 'number', req: true, attrs: 'min="1"'}) + f('SMS credits per year', 'sms', v.sms, {type: 'number', req: true, attrs: 'min="0"'}) +
    f('Features (one per line)', 'features', (v.features || []).join('\n'), {type: 'textarea', rows: 5, full: true, req: true}), p ? 'Save plan' : 'Add plan', '<input type="hidden" name="id" value="' + saE(id || '') + '">');
};
SA.act['plan-add'] = () => SA.openFn(() => ({title: 'Add plan', eyebrow: 'Subscription & License', html: SA.planForm('')}));
SA.act['plan-edit'] = el => SA.openFn(() => ({title: 'Edit plan', eyebrow: SA.plan(el.dataset.id)?.name || '', html: SA.planForm(el.dataset.id)}));
SA.forms.plan = (f, form) => {
  const id = String(f.get('id') || ''), old = id ? SA.plan(id) : null, g = k => String(f.get(k) || '').trim(), n = k => parseInt(g(k), 10);
  const v = {name: g('name'), price: n('price'), maxStudents: n('maxStudents'), maxStaff: n('maxStaff'), storage: n('storage'), sms: n('sms'), features: g('features').split('\n').map(x => x.trim()).filter(Boolean)};
  if (v.name.length < 3) return SA.err(form, 'Enter a plan name (at least 3 characters).');
  if (SA.d.plans.some(p => p.id !== id && p.name.toLowerCase() === v.name.toLowerCase())) return SA.err(form, 'A plan with this name already exists.');
  if (!(v.price >= 0) || !(v.maxStudents >= 1) || !(v.maxStaff >= 1) || !(v.storage >= 1) || !(v.sms >= 0)) return SA.err(form, 'Price and limits must be valid numbers (limits at least 1).');
  if (!v.features.length) return SA.err(form, 'List at least one feature.');
  if (old) {
    const changes = [], chk = (field, a, b) => { if (String(a) !== String(b)) changes.push({field, from: String(a), to: String(b)}); };
    chk('Name', old.name, v.name); chk('Price', inr(old.price), inr(v.price)); chk('Student limit', old.maxStudents, v.maxStudents); chk('Staff limit', old.maxStaff, v.maxStaff); chk('Storage (GB)', old.storage, v.storage); chk('SMS credits', old.sms, v.sms);
    Object.assign(old, v); SA.save('plans');
    SA.audit('Subscription', 'Plan updated', old.name + ' plan details updated' + (changes.length ? ' (' + changes.map(c => c.field).join(', ') + ').' : '.') + ' Existing subscriptions keep their current amount until renewal.', {target: old.id, changes: changes.length ? changes : null});
    SA.ui.modalFn = null; SA.done('Plan updated'); return;
  }
  const np = Object.assign({id: 'PLN-' + v.name.slice(0, 3).toUpperCase() + (SA.d.plans.length + 1)}, v);
  SA.d.plans.push(np); SA.save('plans');
  SA.audit('Subscription', 'Plan created', np.name + ' plan added at ' + inr(np.price) + ' per year.', {target: np.id});
  SA.ui.modalFn = null; SA.done('Plan added');
};
SA.act['plan-delete'] = el => {
  const p = SA.plan(el.dataset.id); if (!p) return;
  const n = SA.d.subs.filter(s => s.planId === p.id && SA.school(s.schoolId)).length;
  if (n) { toast(p.name + ' is used by ' + n + ' school(s). Move them to another plan first.'); return; }
  if (SA.d.plans.length <= 1) { toast('At least one plan must remain.'); return; }
  SA.confirm({title: 'Delete the ' + p.name + ' plan?', msg: 'No school uses this plan. It will be removed from the plan catalogue.', label: 'Delete plan', tone: 'bad', cb: () => { SA.d.plans = SA.d.plans.filter(x => x.id !== p.id); SA.save('plans'); SA.audit('Subscription', 'Plan deleted', p.name + ' plan removed from the catalogue.', {target: p.id, status: 'Warning'}); SA.done('Plan deleted'); }});
};

// =====================================================================
// Integration Management
// =====================================================================
SA.tabs['Integration Management'] = ['directory', 'logs'];
SA.qGroup['Integration Management'] = 'ints';
SA.INT_CATS = ['API', 'Webhooks', 'SMS', 'Email', 'Payments', 'Biometric'];
SA.isSecret = k => /key|secret|token/i.test(k);
SA.views['Integration Management'] = () => {
  const I = SA.d.integrations, tab = SA.curTab('Integration Management');
  const kp = SA.kpis([
    [I.filter(i => i.status === 'Connected').length, 'Connected', 'of ' + I.length + ' available'],
    [I.filter(i => i.enabled).length, 'Enabled', 'In use by schools'],
    [I.filter(i => i.enabled && i.health !== 'Healthy').length, 'Needs attention', 'Degraded or down'],
    [I.filter(i => i.status === 'Disconnected').length, 'Disconnected', 'Not configured or retired'],
    [saNum(I.reduce((a, i) => a + i.calls, 0)), 'Calls (24 h)', 'Across connected services']
  ]);
  return kp + SA.tabsHtml('Integration Management', [['directory', 'Integration Directory'], ['logs', 'Integration Logs']]) + (tab === 'logs' ? SA.intLogsTab() : SA.intDirectory());
};
SA.intDirectory = () => {
  const cur = SA.f('ints', 'cat');
  return SA.head('Integration directory', 'Third-party and platform services available to schools. All connections here are simulations; no credentials are collected.') +
    '<div class="sa-pill-row">' + [''].concat(SA.INT_CATS).map(c => '<button type="button" class="sa-pill ' + (cur === c ? 'on' : '') + '" data-sa="int-cat" data-cat="' + c + '">' + (c || 'All') + (c ? ' (' + SA.d.integrations.filter(i => i.category === c).length + ')' : '') + '</button>').join('') + '</div>' +
    '<div class="sa-toolbar">' + SA.search('ints', 'Search integrations…') + SA.select('ints', 'status', 'All statuses', ['Connected', 'Disconnected']) + SA.select('ints', 'health', 'Any health', ['Healthy', 'Degraded', 'Down']) + '</div><div id="saList" data-list="ints">' + SA.lists.ints() + '</div>';
};
SA.act['int-cat'] = el => { (SA.ui.f.ints ||= {}).cat = el.dataset.cat; render(); };
SA.lists.ints = () => {
  const q = SA.f('ints', 'q').toLowerCase(), c = SA.f('ints', 'cat'), st = SA.f('ints', 'status'), h = SA.f('ints', 'health');
  const r = SA.d.integrations.filter(i => (!c || i.category === c) && (!st || i.status === st) && (!h || i.health === h) && (!q || (i.name + ' ' + i.provider + ' ' + i.category + ' ' + i.desc).toLowerCase().includes(q)));
  if (!r.length) return '<div class="empty">No integrations match the current search or filters.</div>';
  return '<p class="sa-count">' + r.length + ' of ' + SA.d.integrations.length + ' integrations</p><div class="sa-cardgrid">' + r.map(i => '<div class="card sa-card sa-int"><header><div><h3>' + saE(i.name) + '</h3><small class="muted">' + saE(i.category) + ' · ' + saE(i.provider) + '</small></div>' + SA.tag(i.status) + '</header><p>' + saE(i.desc) + '</p><div>' + (i.status === 'Connected' ? SA.dot(i.health) + ' · ' + i.latency + ' ms · ' + SA.int(i.id).schools.length + ' school(s)' : '<span class="muted">Not connected</span>') + '</div><footer><span>Last sync: ' + saAgo(i.lastSync) + '</span><span class="sa-rowact"><label class="sa-switch"><input type="checkbox" data-sa-change="int-toggle" data-id="' + i.id + '"' + (i.enabled ? ' checked' : '') + (i.status !== 'Connected' ? ' disabled' : '') + '><i></i><span>' + (i.enabled ? 'Enabled' : 'Disabled') + '</span></label>' + SA.btn('Manage', 'int-view', 'data-id="' + i.id + '"', 'sm alt') + '</span></footer></div>').join('') + '</div>';
};
SA.intLogsTab = () => SA.head('Integration logs', 'Events, retries and errors reported by connected services.') +
  '<div class="sa-toolbar">' + SA.search('intlogs', 'Search log messages…') + SA.select('intlogs', 'int', 'All integrations', SA.d.integrations.map(i => [i.id, i.name])) + SA.select('intlogs', 'level', 'All levels', ['Info', 'Warning', 'Error']) + '</div><div id="saList" data-list="intlogs">' + SA.lists.intlogs() + '</div>';
SA.lists.intlogs = () => {
  const q = SA.f('intlogs', 'q').toLowerCase(), it = SA.f('intlogs', 'int'), lv = SA.f('intlogs', 'level');
  const r = SA.d.intLogs.filter(l => (!it || l.intId === it) && (!lv || l.level === lv) && (!q || (l.event + ' ' + l.message).toLowerCase().includes(q)));
  return '<p class="sa-count">' + r.length + ' log entries</p>' + SA.table(['Time', 'Integration', 'Level', 'Event', 'Message'], r.slice(0, 80).map(l => '<tr><td>' + saFmtDT(l.time) + '</td><td>' + saE(SA.int(l.intId)?.name || l.intId) + '</td><td>' + SA.tag(l.level) + '</td><td>' + saE(l.event) + '</td><td>' + saE(l.message) + '</td></tr>'), 'No log entries match.');
};
SA.intLog = (intId, level, event, message) => {
  SA.d.intLogs.unshift({id: 'LOG-' + (1000 + SA.d.intLogs.length + 1), time: saNow(), intId, level, event, message});
  if (SA.d.intLogs.length > 150) SA.d.intLogs.length = 150;
  SA.save('intLogs');
};
SA.intDetail = id => {
  const i = SA.int(id); if (!i) return {title: 'Integration not found', html: '<div class="empty">This integration no longer exists.</div>'};
  const logs = SA.d.intLogs.filter(l => l.intId === id).slice(0, 5), tr = SA.ui.testResult && SA.ui.testResult.id === id ? SA.ui.testResult.html : '';
  const conn = i.status === 'Connected';
  return {title: i.name, eyebrow: i.category + ' · ' + i.provider, wide: true, html:
    '<p class="muted" style="margin-top:0">' + saE(i.desc) + '</p><div class="sa-chips">' + SA.tag(i.status) + (conn ? SA.tag(i.health) : '') + SA.tag(i.enabled ? 'Enabled' : 'Disabled', i.enabled ? 'ok' : 'mute') + '</div>' +
    '<div class="sa-stats"><div><b>' + (conn ? i.latency + ' ms' : '—') + '</b><span>Avg latency</span></div><div><b>' + (conn ? i.uptime + '%' : '—') + '</b><span>Uptime (30 d)</span></div><div><b>' + saNum(i.calls) + '</b><span>Calls (24 h)</span></div><div><b>' + i.schools.length + '</b><span>Schools using it</span></div></div>' +
    '<h3 class="sa-h3">Health and synchronisation</h3><dl class="sa-kv"><div><dt>Last synchronisation</dt><dd>' + (i.lastSync ? saFmtDT(i.lastSync) + ' (' + saAgo(i.lastSync) + ')' : 'Never') + '</dd></div><div><dt>Last connection test</dt><dd>' + (i.lastTest ? saFmtDT(i.lastTest) : 'Never') + '</dd></div></dl>' +
    '<h3 class="sa-h3">Configuration overview</h3>' + SA.table(['Setting', 'Value'], Object.entries(i.config).map(([k, v]) => '<tr><td>' + saE(k) + '</td><td>' + saE(v) + '</td></tr>')) + '<p class="muted">Secrets are always shown masked. This demo never asks for or stores real credentials.</p>' +
    '<h3 class="sa-h3">Schools using this integration</h3><div class="sa-chips">' + (i.schools.length ? i.schools.map(s => SA.tag(SA.sn(s), 'mute')).join('') : '<span class="muted">No schools are using this integration.</span>') + '</div>' +
    '<h3 class="sa-h3">Connection test</h3><div id="saTestOut">' + (tr || '<span class="muted">Run a simulated test to check reachability, authentication and response time.</span>') + '</div>' +
    '<h3 class="sa-h3">Recent log entries</h3>' + SA.table(['Time', 'Level', 'Event', 'Message'], logs.map(l => '<tr><td>' + saFmtDT(l.time) + '</td><td>' + SA.tag(l.level) + '</td><td>' + saE(l.event) + '</td><td>' + saE(l.message) + '</td></tr>'), 'No log entries yet.') +
    '<div class="sa-footact">' + SA.btn('Test connection', 'int-test', 'data-id="' + id + '"', 'alt') + SA.btn('Sync now', 'int-sync', 'data-id="' + id + '"', 'alt') + SA.btn('Configure', 'int-config', 'data-id="' + id + '"', 'alt') + (conn ? SA.btn('Disconnect', 'int-disconnect', 'data-id="' + id + '"', 'bad') : SA.btn('Connect', 'int-connect', 'data-id="' + id + '"')) + '</div>'};
};
SA.act['int-view'] = el => { SA.ui.testResult = null; SA.openFn(() => SA.intDetail(el.dataset.id)); };
SA.setIntEnabled = (i, on) => {
  i.enabled = on; SA.save('integrations'); SA.intLog(i.id, 'Info', on ? 'Enabled' : 'Disabled', i.name + ' ' + (on ? 'enabled' : 'disabled') + ' by Platform Admin.');
  SA.audit('Integration', on ? 'Integration enabled' : 'Integration disabled', i.name + ' ' + (on ? 'enabled' : 'disabled') + ' for the platform.', {target: i.id, status: on ? 'Success' : 'Warning', changes: [{field: 'Enabled', from: on ? 'No' : 'Yes', to: on ? 'Yes' : 'No'}]});
};
SA.chg['int-toggle'] = el => {
  const i = SA.int(el.dataset.id); if (!i) return;
  if (i.status !== 'Connected') { el.checked = false; toast('Connect ' + i.name + ' first.'); return; }
  if (el.checked) { SA.setIntEnabled(i, true); SA.done(i.name + ' enabled'); return; }
  el.checked = true;
  SA.confirm({title: 'Disable ' + i.name + '?', msg: i.schools.length ? 'Schools currently using it (' + saE(i.schools.map(s => SA.sn(s)).join(', ')) + ') will stop using this service until it is enabled again.' : 'No schools are using it right now.', label: 'Disable', tone: 'bad', cb: () => { SA.setIntEnabled(i, false); SA.done(i.name + ' disabled'); }});
};
SA.act['int-test'] = el => {
  const i = SA.int(el.dataset.id), out = $('#saTestOut'); if (!i || !out) return;
  if (i.status !== 'Connected') { toast('Connect ' + i.name + ' before testing.'); return; }
  if (SA.testing) return; SA.testing = true;
  const steps = ['Resolving service endpoint', 'Authenticating with stored credentials', 'Sending test request', 'Validating response'], down = i.health === 'Down';
  const draw = (n, failAt) => { const o = $('#saTestOut'); if (!o) return false; o.innerHTML = '<ol class="sa-steps">' + steps.map((s, k) => '<li class="' + (failAt === k ? 'fail' : k < n ? 'done' : '') + '">' + (failAt === k ? '✕' : k < n ? '✓' : k === n ? '<span class="sa-spin"></span>' : '○') + ' ' + saE(s) + '</li>').join('') + '</ol>'; return true; };
  draw(0, -1); let n = 0;
  const tick = () => {
    n++;
    if (!draw(n, down && n === 3 ? 2 : -1) && n < 4) { SA.testing = false; return; }
    if (down && n === 3) return finish();
    if (n < 4) return setTimeout(tick, 550);
    finish();
  };
  const finish = () => {
    const ms = down ? 0 : Math.max(40, i.latency + Math.round((Math.random() - 0.5) * 40)), warn = !down && i.health === 'Degraded';
    i.lastTest = saNow(); if (!down) i.latency = ms; SA.save('integrations');
    SA.intLog(i.id, down ? 'Error' : warn ? 'Warning' : 'Info', 'Connection test', down ? 'Test failed: the service did not respond within 10 s.' : 'Test completed in ' + ms + ' ms' + (warn ? ' (slower than normal).' : '.'));
    SA.audit('Integration', 'Connection test', i.name + (down ? ' test failed (no response).' : ' test completed in ' + ms + ' ms' + (warn ? ' with elevated latency.' : '.')), {target: i.id, status: down ? 'Failed' : warn ? 'Warning' : 'Success'});
    SA.ui.testResult = {id: i.id, html: '<div class="sa-banner ' + (down ? 'bad' : warn ? 'warn' : 'ok') + '"><span><b>' + (down ? 'Test failed.' : warn ? 'Reachable, but slow.' : 'Connection successful.') + '</b> ' + (down ? 'No response from the service. Check the configuration or try again later.' : 'Response in ' + ms + ' ms at ' + saFmtDT(i.lastTest) + '.') + ' (Simulated)</span></div>'};
    SA.testing = false; toast(down ? 'Connection test failed' : 'Connection test finished');
    if (SA.ui.modalFn && state.panel === 'superadmin') SA.showModal();
  };
  setTimeout(tick, 550);
};
SA.act['int-sync'] = el => {
  const i = SA.int(el.dataset.id); if (!i) return;
  if (i.status !== 'Connected' || !i.enabled) { toast(i.name + ' must be connected and enabled to sync.'); return; }
  toast('Synchronising ' + i.name + '…');
  setTimeout(() => {
    i.lastSync = saNow(); SA.save('integrations'); SA.intLog(i.id, 'Info', 'Manual sync', 'Manual synchronisation completed.');
    SA.audit('Integration', 'Manual sync', i.name + ' synchronised manually.', {target: i.id});
    if (state.panel === 'superadmin') SA.done(i.name + ' synchronised');
  }, 900);
};
SA.act['int-config'] = el => {
  const id = el.dataset.id;
  SA.openFn(() => {
    const i = SA.int(id); if (!i) return {title: 'Integration not found', html: ''};
    const rows = Object.entries(i.config).map(([k, v], n) => SA.isSecret(k)
      ? '<label class="sa-f"><span>' + saE(k) + '</span><input value="' + saE(v) + '" readonly aria-readonly="true"><small>' + SA.btn(/^Not/.test(v) ? 'Generate key (simulated)' : 'Rotate key (simulated)', 'int-rotate', 'data-id="' + id + '" data-k="' + saE(k) + '"', 'sm alt') + '</small></label>'
      : SA.fld(k, 'cfg_' + n, v, {req: true})).join('');
    return {title: 'Configure ' + i.name, eyebrow: 'Integration Management', html: SA.form('intcfg', rows, 'Save configuration', '<input type="hidden" name="id" value="' + saE(id) + '">')};
  });
};
SA.forms.intcfg = (f, form) => {
  const i = SA.int(String(f.get('id'))); if (!i) return;
  const entries = Object.entries(i.config), changes = [];
  const next = {};
  for (let n = 0; n < entries.length; n++) {
    const [k, v] = entries[n];
    if (SA.isSecret(k)) { next[k] = v; continue; }
    const val = String(f.get('cfg_' + n) || '').trim();
    if (!val || /^not (set|configured)$/i.test(val)) return SA.err(form, 'Enter a value for “' + k + '”.');
    if (/url|endpoint/i.test(k) && /^https?:/i.test(v) !== false && !SA.ok.url(val) && /^https?:/i.test(v)) return SA.err(form, '“' + k + '” must be a valid http(s) URL.');
    if (/retry/i.test(k) && !(/^\d+$/.test(val) && Number(val) <= 10)) return SA.err(form, 'Retry attempts must be a whole number from 0 to 10.');
    if (val !== v) changes.push({field: k, from: v, to: val});
    next[k] = val;
  }
  i.config = next; SA.save('integrations');
  SA.intLog(i.id, 'Info', 'Configuration saved', 'Configuration updated (' + (changes.map(c => c.field).join(', ') || 'no changes') + ').');
  SA.audit('Integration', 'Integration configured', i.name + ' configuration updated' + (changes.length ? ' (' + changes.map(c => c.field).join(', ') + ').' : ' with no changes.'), {target: i.id, changes: changes.length ? changes : null});
  SA.openFn(() => SA.intDetail(i.id)); SA.done('Configuration saved');
};
SA.act['int-rotate'] = el => {
  const i = SA.int(el.dataset.id), k = el.dataset.k; if (!i || !(k in i.config)) return;
  SA.confirm({title: (/^Not/.test(i.config[k]) ? 'Generate' : 'Rotate') + ' ' + k.toLowerCase() + '?', msg: 'A new masked credential is generated (simulated). Real services would need the new value pasted into the provider.', label: 'Continue', cb: () => {
    i.config[k] = '••••••••' + Math.random().toString(16).slice(2, 6); SA.save('integrations');
    SA.audit('Security', 'Credential rotated', k + ' rotated for ' + i.name + '.', {target: i.id});
    SA.intLog(i.id, 'Info', 'Credential rotated', k + ' rotated.');
    SA.openFn(() => SA.intDetail(i.id)); SA.done(k + ' rotated (simulated)');
  }});
};
SA.act['int-connect'] = el => {
  const i = SA.int(el.dataset.id); if (!i) return;
  const missing = Object.entries(i.config).filter(([k, v]) => !SA.isSecret(k) && /^not (set|configured)$/i.test(v));
  if (missing.length) { toast('Complete the configuration first.'); SA.act['int-config']({dataset: {id: i.id}}); return; }
  SA.confirm({title: 'Connect ' + i.name + '?', msg: 'Starts a simulated authorisation using the saved configuration. No real credentials are requested and no external service is contacted.', label: 'Connect', cb: () => {
    toast('Connecting to ' + i.name + '…');
    setTimeout(() => {
      Object.keys(i.config).forEach(k => { if (SA.isSecret(k) && /^Not/.test(i.config[k])) i.config[k] = '••••••••' + Math.random().toString(16).slice(2, 6); });
      Object.assign(i, {status: 'Connected', enabled: true, health: 'Healthy', lastSync: saNow(), lastTest: saNow(), latency: 90 + Math.round(Math.random() * 120), uptime: 99.9});
      SA.save('integrations'); SA.intLog(i.id, 'Info', 'Connected', i.name + ' connected successfully.');
      SA.audit('Integration', 'Integration connected', i.name + ' connected (simulated).', {target: i.id, changes: [{field: 'Status', from: 'Disconnected', to: 'Connected'}]});
      if (state.panel === 'superadmin') SA.done(i.name + ' connected');
    }, 900);
  }});
};
SA.act['int-disconnect'] = el => {
  const i = SA.int(el.dataset.id); if (!i) return;
  SA.confirm({title: 'Disconnect ' + i.name + '?', msg: (i.schools.length ? 'This affects ' + saE(i.schools.map(s => SA.sn(s)).join(', ')) + '. ' : '') + 'The integration is disabled and stops synchronising until it is connected again. Stored configuration is kept.', label: 'Disconnect', tone: 'bad', cb: () => {
    Object.assign(i, {status: 'Disconnected', enabled: false, health: '—'}); SA.save('integrations');
    SA.intLog(i.id, 'Warning', 'Disconnected', i.name + ' disconnected by Platform Admin.');
    SA.audit('Integration', 'Integration disconnected', i.name + ' disconnected.', {target: i.id, status: 'Warning', changes: [{field: 'Status', from: 'Connected', to: 'Disconnected'}]});
    SA.done(i.name + ' disconnected');
  }});
};
