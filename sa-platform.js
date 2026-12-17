// Super Admin panel - Dashboard, School Management, User & Role Management.
// Depends on sa-core.js. All data lives in SA.d (persisted to localStorage via SA.save).

// =====================================================================
// Dashboard
// =====================================================================
SA.health = () => {
  const d = SA.d, issues = [];
  d.integrations.filter(i => i.enabled && (i.health === 'Degraded' || i.health === 'Down')).forEach(i => issues.push(i.name + ' is ' + i.health));
  if (d.errors.some(e => e.level === 'Critical' && e.status === 'Open')) issues.push('Critical error open');
  if (d.sys.maintenance) issues.push('Maintenance mode is on');
  return {ok: !issues.length, issues};
};
SA.alerts = () => {
  const d = SA.d, out = [];
  d.subs.forEach(s => {
    const st = SA.subStatus(s), left = saDaysLeft(s.expiry), sc = SA.school(s.schoolId);
    if (!sc || sc.status !== 'Active') return;
    if ((st === 'Active' || st === 'Trial') && left >= 0 && left <= (st === 'Trial' ? 10 : 30)) out.push({k: 'bad', t: '<b>' + saE(sc.name) + '</b>: ' + saE(SA.plan(s.planId)?.name) + (st === 'Trial' ? ' trial' : ' plan') + ' ends in ' + left + ' days' + (s.autoRenew ? '' : ' (auto-renew off)'), mod: 'Subscription & License', tab: 'subs', w: 1});
    else if (st === 'Active' && left > 30 && left <= 60) out.push({k: 'warn', t: '<b>' + saE(sc.name) + '</b>: ' + saE(SA.plan(s.planId)?.name) + ' plan renews in ' + left + ' days', mod: 'Subscription & License', tab: 'overview', w: 4});
  });
  d.schools.filter(s => s.status !== 'Active').forEach(s => out.push({k: s.status === 'Suspended' ? 'bad' : 'warn', t: '<b>' + saE(s.name) + '</b> is ' + s.status.toLowerCase(), mod: 'School Management', f: 'schools:status:' + s.status, w: 2}));
  d.integrations.filter(i => i.enabled && i.health !== 'Healthy').forEach(i => out.push({k: i.health === 'Down' ? 'bad' : 'warn', t: '<b>' + saE(i.name) + '</b> health is ' + saE(i.health) + ' (' + i.latency + ' ms)', mod: 'Integration Management', w: 3}));
  d.tickets.filter(t => !['Resolved', 'Closed'].includes(t.status) && (t.priority === 'Critical' || t.escalation !== 'None')).forEach(t => out.push({k: t.priority === 'Critical' ? 'bad' : 'warn', t: '<b>' + saE(t.id) + '</b> ' + saE(t.priority) + (t.escalation !== 'None' ? ' · escalated ' + t.escalation : '') + ': ' + saE(t.subject), mod: 'Support & Helpdesk', f: 'tickets:q:' + t.id, w: 2}));
  const locked = d.users.filter(u => u.status === 'Locked').length;
  if (locked) out.push({k: 'warn', t: '<b>' + locked + '</b> user account' + (locked > 1 ? 's are' : ' is') + ' locked', mod: 'User & Role Management', f: 'users:status:Locked', w: 5});
  const failed = d.backups.find(b => b.status === 'Failed' && Date.now() - new Date(b.time) < 7 * 864e5);
  if (failed) out.push({k: 'warn', t: 'Backup <b>' + saE(failed.id) + '</b> failed on ' + saFmtDT(failed.time), mod: 'System Administration', w: 5});
  d.errors.filter(e => e.level === 'Critical' && e.status === 'Open').forEach(e => out.push({k: 'bad', t: '<b>' + saE(e.service) + '</b>: ' + saE(e.message), mod: 'System Administration', tab: 'errors', w: 1}));
  return out.sort((a, b) => a.w - b.w);
};
SA.views.Dashboard = () => {
  const d = SA.d, act = d.schools.filter(s => s.status === 'Active');
  const effs = d.subs.map(s => ({s, st: SA.subStatus(s)}));
  const live = effs.filter(x => x.st === 'Active'), trial = effs.filter(x => x.st === 'Trial');
  const arr = live.reduce((a, x) => a + (x.s.amount || 0), 0);
  const expiring = effs.filter(x => (x.st === 'Active' || x.st === 'Trial') && saDaysLeft(x.s.expiry) >= 0 && saDaysLeft(x.s.expiry) <= 60);
  const openT = d.tickets.filter(t => !['Resolved', 'Closed'].includes(t.status)), urgent = openT.filter(t => t.priority === 'Critical' || t.priority === 'High');
  const h = SA.health(), queued = d.queues.reduce((a, q) => a + q.pending, 0);
  const alerts = SA.alerts();
  const boards = {}; d.schools.forEach(s => { boards[s.board] = (boards[s.board] || 0) + 1; });
  const planCol = {Starter: '#94a3b8', Standard: '#3b82a6', Premium: '#0d9488', Enterprise: '#102a43'};
  const planSegs = d.plans.map(p => [p.name, live.concat(trial).filter(x => x.s.planId === p.id).length, planCol[p.name] || '#eab308']).filter(x => x[1] > 0);
  const enrol = act.slice().sort((a, b) => b.students - a.students).map(s => [s.name, s.students]);
  const insights = [];
  if (expiring.length) insights.push('<b>' + expiring.length + ' subscription' + (expiring.length > 1 ? 's' : '') + '</b> worth ' + inr(expiring.reduce((a, x) => a + (x.s.amount || 0), 0)) + ' expire within 60 days. ' + expiring.filter(x => !x.s.autoRenew).map(x => saE(SA.sn(x.s.schoolId))).join(', ') + (expiring.some(x => !x.s.autoRenew) ? ' ha' + (expiring.filter(x => !x.s.autoRenew).length > 1 ? 've' : 's') + ' auto-renew switched off, so a renewal conversation is recommended.' : 'All have auto-renew on.'));
  const slow = d.integrations.filter(i => i.enabled && i.health !== 'Healthy');
  if (slow.length) insights.push(slow.map(i => '<b>' + saE(i.name) + '</b> (' + i.latency + ' ms)').join(' and ') + ' show elevated latency. Open support tickets mentioning payments or biometric sync are likely related.');
  const lowTrial = trial.map(x => ({x, u: d.usage.find(u => u.schoolId === x.s.schoolId)})).find(o => o.u);
  if (lowTrial) insights.push('<b>' + saE(SA.sn(lowTrial.x.s.schoolId)) + '</b> is on trial and uses ' + lowTrial.u.modules + ' modules. A guided onboarding session may help conversion before the trial ends in ' + saDaysLeft(lowTrial.x.s.expiry) + ' days.');
  const svc = [
    ['Web application', 'Healthy'],
    ['Database', 'Healthy'],
    ['Queue workers', d.queues.some(q => q.status === 'Paused') ? 'Degraded' : 'Healthy'],
    ['Email delivery', SA.int('INT-05')?.enabled ? SA.int('INT-05').health : 'Disconnected'],
    ['SMS gateway', SA.int('INT-03')?.enabled ? SA.int('INT-03').health : 'Disconnected'],
    ['Payments', SA.int('INT-07')?.enabled ? SA.int('INT-07').health : 'Disconnected'],
    ['Biometric sync', SA.int('INT-09')?.enabled ? SA.int('INT-09').health : 'Disconnected'],
    ['Backups', d.backups[0]?.status === 'Failed' ? 'Failed' : 'Healthy']
  ];
  return (d.sys.maintenance ? SA.banner('warn', '<b>Maintenance mode is on.</b> School portals show a maintenance notice (simulated).', SA.btn('Open System Administration', 'go', 'data-mod="System Administration" data-tab="settings"', 'sm alt')) : '') +
    SA.kpis([
      [d.schools.length, 'Schools on platform', act.length + ' active · ' + d.schools.filter(s => s.status === 'Suspended').length + ' suspended · ' + d.schools.filter(s => s.status === 'Inactive').length + ' inactive'],
      [saNum(act.reduce((a, s) => a + s.students, 0)), 'Students (active schools)', saNum(act.reduce((a, s) => a + s.staff, 0)) + ' staff members'],
      [d.users.filter(u => u.status === 'Active').length, 'Active users', d.users.length + ' accounts · ' + d.users.filter(u => u.scope === 'Platform').length + ' platform-level'],
      [live.length + trial.length, 'Live subscriptions', live.length + ' paid · ' + trial.length + ' trial'],
      [inr(arr), 'Annual recurring revenue', 'From active paid plans'],
      [expiring.length, 'Expiring in 60 days', expiring.length ? 'Review renewals' : 'Nothing due'],
      [openT.length, 'Open support tickets', urgent.length + ' critical or high'],
      ['<span style="color:' + (h.ok ? '#0f766e' : '#b45309') + '">' + (h.ok ? 'Operational' : 'Degraded') + '</span>', 'System health', saNum(queued) + ' jobs queued']
    ]) +
    '<div class="sa-cols wide"><div class="card sa-card"><h2>Needs attention</h2>' + (alerts.length ? alerts.slice(0, 8).map(a => '<div class="sa-alert"><span><span class="sa-dot ' + a.k + '"></span>' + a.t + '</span><button type="button" class="btn sm alt" data-sa="go" data-mod="' + saE(a.mod) + '"' + (a.tab ? ' data-tab="' + a.tab + '"' : '') + (a.f ? ' data-f="' + saE(a.f) + '"' : '') + '>Review</button></div>').join('') : '<div class="sa-empty-sm">All clear. Nothing needs attention right now.</div>') + '</div>' +
    '<div class="card sa-card sa-ai"><h2>AI system insights</h2><p class="muted" style="margin:0">Simulated insights generated from the platform data on this page.</p><ul>' + (insights.map(i => '<li>' + i + '</li>').join('') || '<li>No notable patterns today.</li>') + '</ul></div></div>' +
    '<div class="sa-cols c3"><div class="card sa-card"><h2>Schools by board</h2>' + SA.bars(Object.entries(boards).sort((a, b) => b[1] - a[1]).map(([b, n]) => [b, n])) + '</div>' +
    '<div class="card sa-card"><h2>Subscriptions by plan</h2>' + SA.donut(planSegs, String(live.length + trial.length)) + '</div>' +
    '<div class="card sa-card"><h2>Enrolment by school</h2>' + SA.bars(enrol.slice(0, 6), 'info') + '</div></div>' +
    '<div class="sa-cols"><div class="card sa-card"><button type="button" class="sa-link sa-more" data-sa="go" data-mod="Audit & Security">View audit log</button><h2>Recent activity</h2><div class="sa-feed">' + d.audit.slice(0, 6).map(a => '<div><span>' + saE(a.action) + ' <small>· ' + saE(SA.sn(a.school, a.schoolName)) + '</small><br><small>' + saE(a.desc.length > 90 ? a.desc.slice(0, 88) + '…' : a.desc) + '</small></span><small>' + saAgo(a.time) + '</small></div>').join('') + '</div></div>' +
    '<div class="card sa-card"><button type="button" class="sa-link sa-more" data-sa="go" data-mod="Support & Helpdesk">All tickets</button><h2>Latest support tickets</h2><div class="sa-feed">' + d.tickets.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5).map(t => '<div><span><button type="button" class="sa-link" data-sa="ticket-view" data-id="' + t.id + '">' + saE(t.id) + '</button> ' + saE(t.subject) + '<br><small>' + saE(SA.sn(t.schoolId, t.schoolName)) + ' · ' + saE(t.priority) + '</small></span>' + SA.tag(t.status) + '</div>').join('') + '</div></div></div>' +
    '<div class="sa-cols"><div class="card sa-card"><h2>Service status</h2><div class="sa-feed">' + svc.map(s => '<div><span>' + saE(s[0]) + '</span><span>' + SA.dot(s[1]) + '</span></div>').join('') + '</div></div>' +
    '<div class="card sa-card"><h2>Quick actions</h2><div class="sa-pill-row" style="margin-top:8px">' + SA.btn('+ Add school', 'school-add') + SA.btn('+ Create ticket', 'ticket-new', '', 'alt') + SA.btn('Run backup now', 'backup-run', '', 'alt') + SA.btn('Review subscriptions', 'go', 'data-mod="Subscription & License" data-tab="subs"', 'alt') + SA.btn('Open audit logs', 'go', 'data-mod="Audit & Security" data-tab="logs"', 'alt') + '</div><p class="muted">Quick actions open the same forms as the modules and write to the audit log.</p></div></div>';
};

// =====================================================================
// School Management
// =====================================================================
SA.tabs['School Management'] = ['directory', 'campuses', 'rollover'];
SA.qGroup['School Management'] = 'schools';
SA.nextYear = y => { const a = parseInt(y, 10) + 1; return a + '-' + String((a + 1) % 100).padStart(2, '0'); };
SA.views['School Management'] = () => {
  const d = SA.d.schools, c = s => d.filter(x => x.status === s).length, tab = SA.curTab('School Management');
  const body = tab === 'campuses' ? SA.campusTab() : tab === 'rollover' ? SA.rolloverTab() : SA.schoolDirectory();
  return SA.kpis([
    [d.length, 'Total schools', 'Across ' + new Set(d.map(s => s.state)).size + ' states'],
    [c('Active'), 'Active', 'Live on the platform'],
    [c('Suspended') + c('Inactive'), 'Suspended / inactive', c('Suspended') + ' suspended · ' + c('Inactive') + ' inactive'],
    [saNum(d.reduce((a, s) => a + s.students, 0)), 'Students', 'Registered across schools'],
    [saNum(d.reduce((a, s) => a + s.staff, 0)), 'Staff', 'Teaching and non-teaching'],
    [d.reduce((a, s) => a + s.campuses.length, 0), 'Campuses', 'Across all schools']
  ]) + SA.tabsHtml('School Management', [['directory', 'School Directory'], ['campuses', 'Campuses'], ['rollover', 'Academic Rollover']]) + body;
};
SA.schoolDirectory = () => SA.head('School directory', 'Institutions on the platform with their board, leadership, plan and status.', SA.btn('Export CSV', 'school-export', '', 'alt') + SA.btn('+ Add school', 'school-add')) +
  '<div class="sa-toolbar">' + SA.search('schools', 'Search by school, code, city or principal…') + SA.select('schools', 'status', 'All statuses', ['Active', 'Inactive', 'Suspended']) + SA.select('schools', 'board', 'All boards', SA_BOARDS) + SA.select('schools', 'type', 'All types', SA_TYPES) + '</div><div id="saList" data-list="schools">' + SA.lists.schools() + '</div>';
SA.filterSchools = () => {
  const q = SA.f('schools', 'q').toLowerCase(), st = SA.f('schools', 'status'), bd = SA.f('schools', 'board'), ty = SA.f('schools', 'type');
  return SA.d.schools.filter(s => (!st || s.status === st) && (!bd || s.board === bd) && (!ty || s.type === ty) && (!q || (s.name + ' ' + s.code + ' ' + s.city + ' ' + s.state + ' ' + SA.un(s.principalId)).toLowerCase().includes(q)));
};
SA.lists.schools = () => {
  const r = SA.filterSchools();
  const rows = r.map(s => {
    const sub = SA.sub(s.id), st = SA.subStatus(sub), pr = SA.user(s.principalId);
    const toggle = s.status === 'Active' ? SA.btn('Deactivate', 'school-status', 'data-id="' + s.id + '" data-status="Inactive"', 'sm alt') : SA.btn(s.status === 'Suspended' ? 'Reactivate' : 'Activate', 'school-status', 'data-id="' + s.id + '" data-status="Active"', 'sm');
    return '<tr data-sa="school-view" data-id="' + s.id + '"><td><b>' + saE(s.name) + '</b><small>' + saE(s.code) + ' · Est. ' + s.established + '</small></td><td>' + saE(s.city) + '<small>' + saE(s.state) + '</small></td><td>' + saE(s.board) + '<small>' + saE(s.type) + '</small></td><td>' + saE(pr?.name || '—') + '<small>' + saE(pr?.email || '') + '</small></td><td class="num">' + saNum(s.students) + '<small>' + saNum(s.staff) + ' staff</small></td><td>' + saE(SA.plan(sub?.planId)?.name || 'No plan') + '<small>' + (sub ? saE(st) : '') + '</small></td><td>' + SA.tag(s.status) + '</td><td><div class="sa-rowact">' + SA.btn('Edit', 'school-edit', 'data-id="' + s.id + '"', 'sm alt') + toggle + '</div></td></tr>';
  });
  return '<p class="sa-count">' + r.length + ' of ' + SA.d.schools.length + ' schools</p>' + SA.table(['School', 'Location', 'Board / type', 'Principal', '#Students', 'Plan', 'Status', ''], rows, 'No schools match the current search or filters.');
};
SA.campusTab = () => {
  const rows = [];
  SA.d.schools.forEach(s => s.campuses.forEach((c, i) => rows.push('<tr><td><b>' + saE(c.name) + '</b></td><td>' + saE(s.name) + '<small>' + saE(s.city) + '</small></td><td>' + saE(c.address) + '</td><td>' + SA.tag(s.status) + '</td><td><div class="sa-rowact">' + SA.btn('Remove', 'campus-del', 'data-id="' + s.id + '" data-i="' + i + '"', 'sm alt') + '</div></td></tr>')));
  return SA.head('Campuses', 'Every campus registered under a school.', SA.btn('+ Add campus', 'campus-add')) + SA.table(['Campus', 'School', 'Address', 'School status', ''], rows, 'No campuses registered.');
};
SA.rolloverTab = () => SA.head('Academic year rollover', 'Roll a school over to the next academic year. Classes, sections and fee structures are carried forward (simulated).') +
  SA.table(['School', 'Current year', 'Next year', '#Students', 'Status', ''], SA.d.schools.map(s => {
    const next = SA.nextYear(s.academicYear), done = parseInt(s.academicYear, 10) >= 2027;
    return '<tr><td><b>' + saE(s.name) + '</b><small>' + saE(s.code) + '</small></td><td>' + saE(s.academicYear) + '</td><td>' + (done ? '—' : saE(next)) + '</td><td class="num">' + saNum(s.students) + '</td><td>' + (done ? SA.tag('Up to date', 'ok') : s.status !== 'Active' ? SA.tag(s.status) : SA.tag('Ready', 'info')) + '</td><td><div class="sa-rowact">' + (done ? '' : SA.btn('Roll over to ' + next, 'school-rollover', 'data-id="' + s.id + '"' + (s.status !== 'Active' ? ' disabled' : ''), 'sm' + (s.status !== 'Active' ? ' alt' : ''))) + '</div></td></tr>';
  }), 'No schools.');

SA.schoolDetail = id => {
  const s = SA.school(id); if (!s) return {title: 'School not found', html: '<div class="empty">This school no longer exists.</div>'};
  const sub = SA.sub(id), st = SA.subStatus(sub), plan = SA.plan(sub?.planId), pr = SA.user(s.principalId), ad = SA.user(s.adminId);
  const users = SA.d.users.filter(u => u.schoolId === id), acts = SA.d.audit.filter(a => a.school === id).slice(0, 5);
  const sPct = plan ? saPct(s.students, plan.maxStudents) : 0, fPct = plan ? saPct(s.staff, plan.maxStaff) : 0;
  const stBtns = s.status === 'Active' ? SA.btn('Suspend', 'school-status', 'data-id="' + id + '" data-status="Suspended"', 'alt') + SA.btn('Deactivate', 'school-status', 'data-id="' + id + '" data-status="Inactive"', 'alt')
    : s.status === 'Inactive' ? SA.btn('Activate', 'school-status', 'data-id="' + id + '" data-status="Active"') + SA.btn('Delete school', 'school-delete', 'data-id="' + id + '"', 'bad')
    : SA.btn('Reactivate', 'school-status', 'data-id="' + id + '" data-status="Active"') + SA.btn('Deactivate', 'school-status', 'data-id="' + id + '" data-status="Inactive"', 'alt');
  return {title: s.name, eyebrow: s.code + ' · ' + s.city, wide: true, html:
    '<div class="sa-chips">' + SA.tag(s.status) + SA.tag(s.board, 'info') + SA.tag(s.type, 'mute') + (sub ? SA.tag((plan?.name || 'No plan') + ' · ' + st) : SA.tag('No subscription', 'warn')) + '</div>' +
    '<div class="sa-stats"><div><b>' + saNum(s.students) + '</b><span>Students</span></div><div><b>' + saNum(s.staff) + '</b><span>Staff</span></div><div><b>' + (s.staff ? (s.students / s.staff).toFixed(1) : '—') + '</b><span>Students per staff</span></div><div><b>' + s.campuses.length + '</b><span>Campuses</span></div><div><b>' + saE(s.academicYear) + '</b><span>Academic year</span></div></div>' +
    '<h3 class="sa-h3">Contact and location</h3><dl class="sa-kv"><div><dt>Address</dt><dd>' + saE(s.address) + ', ' + saE(s.city) + ', ' + saE(s.state) + ' ' + saE(s.pincode) + '</dd></div><div><dt>Phone</dt><dd>' + saE(s.phone) + '</dd></div><div><dt>Email</dt><dd>' + saE(s.email) + '</dd></div><div><dt>Website</dt><dd>' + (s.website ? saE(s.website) : '—') + '</dd></div><div><dt>Established</dt><dd>' + s.established + '</dd></div><div><dt>On platform since</dt><dd>' + saFmtD(s.createdAt) + '</dd></div></dl>' +
    '<h3 class="sa-h3">Leadership and administration</h3><dl class="sa-kv"><div><dt>Principal</dt><dd>' + saE(pr?.name || '—') + '<br><small>' + saE(pr?.email || '') + '</small></dd></div><div><dt>Administrative contact</dt><dd>' + saE(ad?.name || '—') + '<br><small>' + saE(ad?.email || '') + '</small></dd></div></dl>' +
    '<h3 class="sa-h3">Subscription</h3>' + (sub ? '<dl class="sa-kv"><div><dt>Plan</dt><dd>' + saE(plan?.name) + ' · ' + inr(sub.amount) + ' / ' + (sub.status === 'Trial' ? 'trial' : 'year') + '</dd></div><div><dt>Valid</dt><dd>' + saFmtD(sub.start) + ' to ' + saFmtD(sub.expiry) + '</dd></div><div><dt>Student usage</dt><dd>' + saNum(s.students) + ' of ' + saNum(plan?.maxStudents) + SA.meter(sPct) + '</dd></div><div><dt>Staff usage</dt><dd>' + saNum(s.staff) + ' of ' + saNum(plan?.maxStaff) + SA.meter(fPct) + '</dd></div></dl>' : '<div class="sa-empty-sm">No subscription assigned.</div>') +
    '<h3 class="sa-h3">Campuses</h3>' + (s.campuses.length ? SA.table(['Campus', 'Address', ''], s.campuses.map((c, i) => '<tr><td>' + saE(c.name) + '</td><td>' + saE(c.address) + '</td><td><div class="sa-rowact">' + SA.btn('Remove', 'campus-del', 'data-id="' + id + '" data-i="' + i + '"', 'sm alt') + '</div></td></tr>')) : '<div class="sa-empty-sm">No campuses yet.</div>') +
    '<div style="margin-top:8px">' + SA.btn('+ Add campus', 'campus-add', 'data-id="' + id + '"', 'sm alt') + '</div>' +
    '<h3 class="sa-h3">School users (' + users.length + ')</h3>' + SA.table(['Name', 'Role', 'Status'], users.map(u => '<tr><td>' + saE(u.name) + '<small>' + saE(u.email) + '</small></td><td>' + saE(u.role) + '</td><td>' + SA.tag(u.status) + '</td></tr>'), 'No users for this school.') +
    '<h3 class="sa-h3">Recent activity</h3><div class="sa-feed">' + (acts.map(a => '<div><span>' + saE(a.action) + '<br><small>' + saE(a.desc) + '</small></span><small>' + saAgo(a.time) + '</small></div>').join('') || '<div class="sa-empty-sm">No recorded activity.</div>') + '</div>' +
    '<div class="sa-footact">' + SA.btn('Edit school', 'school-edit', 'data-id="' + id + '"', 'alt') + SA.btn('Change plan', 'sub-change', 'data-id="' + id + '"', 'alt') + SA.btn('Roll over year', 'school-rollover', 'data-id="' + id + '"', 'alt') + stBtns + '</div>'};
};
SA.act['school-view'] = el => SA.openFn(() => SA.schoolDetail(el.dataset.id));

SA.schoolForm = id => {
  const s = id ? SA.school(id) : null, pr = s ? SA.user(s.principalId) : null, ad = s ? SA.user(s.adminId) : null, v = s || {};
  const f = SA.fld, plans = SA.d.plans.map(p => [p.id, p.name + ' (' + saNum(p.maxStudents) + ' students)']);
  return SA.form('school',
    f('School name', 'name', v.name, {req: true, full: true}) + f('School code', 'code', v.code, {req: true, ph: 'e.g. ABC-CITY-09', help: 'Uppercase letters, numbers and hyphens'}) + f('Established (year)', 'established', v.established, {type: 'number', req: true}) +
    f('School type', 'type', v.type || 'Private', {type: 'select', opts: SA_TYPES}) + f('Board', 'board', v.board || 'CBSE', {type: 'select', opts: SA_BOARDS}) +
    f('Students', 'students', v.students, {type: 'number', req: true, attrs: 'min="1"'}) + f('Staff', 'staff', v.staff, {type: 'number', req: true, attrs: 'min="1"'}) +
    (s ? '' : f('Initial plan (30-day trial)', 'plan', 'PLN-STD', {type: 'select', opts: plans, full: true})) +
    '<h3 class="sa-h3 full">Address and contact</h3>' + f('Address', 'address', v.address, {req: true, full: true}) + f('City', 'city', v.city, {req: true}) + f('State', 'state', v.state, {req: true}) + f('PIN code', 'pincode', v.pincode, {req: true, attrs: 'maxlength="6" inputmode="numeric"'}) + f('Phone', 'phone', v.phone, {type: 'tel', req: true, attrs: 'maxlength="10" inputmode="numeric"', ph: '10-digit mobile or landline'}) + f('School email', 'email', v.email, {type: 'email', req: true}) + f('Website', 'website', v.website, {ph: 'https://…'}) +
    '<h3 class="sa-h3 full">Principal and administrative contact</h3>' + f('Principal name', 'pName', pr?.name, {req: true}) + f('Principal email', 'pEmail', pr?.email, {type: 'email', req: true}) + f('Administrator name', 'aName', ad?.name, {req: true}) + f('Administrator email', 'aEmail', ad?.email, {type: 'email', req: true}),
    s ? 'Save changes' : 'Add school', '<input type="hidden" name="id" value="' + saE(id || '') + '">');
};
SA.act['school-add'] = () => SA.openFn(() => ({title: 'Add school', eyebrow: 'School Management', html: SA.schoolForm('')}));
SA.act['school-edit'] = el => SA.openFn(() => ({title: 'Edit school', eyebrow: SA.school(el.dataset.id)?.code || '', html: SA.schoolForm(el.dataset.id)}));
SA.forms.school = (f, form) => {
  const g = k => String(f.get(k) || '').trim(), id = g('id'), old = id ? SA.school(id) : null;
  const v = {name: g('name'), code: g('code').toUpperCase(), type: g('type'), board: g('board'), established: parseInt(g('established'), 10), students: parseInt(g('students'), 10), staff: parseInt(g('staff'), 10), address: g('address'), city: g('city'), state: g('state'), pincode: g('pincode'), phone: g('phone'), email: g('email'), website: g('website'), pName: g('pName'), pEmail: g('pEmail').toLowerCase(), aName: g('aName'), aEmail: g('aEmail').toLowerCase()};
  const S = SA.d.schools, others = S.filter(s => s.id !== id), thisYear = new Date().getFullYear();
  if (v.name.length < 3) return SA.err(form, 'Enter the school name (at least 3 characters).');
  if (others.some(s => s.name.toLowerCase() === v.name.toLowerCase())) return SA.err(form, 'A school with this name already exists.');
  if (!/^[A-Z0-9-]{4,16}$/.test(v.code)) return SA.err(form, 'School code must be 4 to 16 characters: capital letters, numbers or hyphens.');
  if (others.some(s => s.code === v.code)) return SA.err(form, 'This school code is already used by another school.');
  if (!(v.established >= 1800 && v.established <= thisYear)) return SA.err(form, 'Enter a valid year of establishment (1800 to ' + thisYear + ').');
  if (!(v.students >= 1 && v.students <= 20000)) return SA.err(form, 'Students must be a whole number between 1 and 20,000.');
  if (!(v.staff >= 1 && v.staff <= 2000)) return SA.err(form, 'Staff must be a whole number between 1 and 2,000.');
  if (!v.address || !v.city || !v.state) return SA.err(form, 'Address, city and state are required.');
  if (!SA.ok.pin(v.pincode)) return SA.err(form, 'PIN code must be 6 digits.');
  if (!/^\d{10}$/.test(v.phone)) return SA.err(form, 'Phone must be a 10-digit number.');
  if (!SA.ok.email(v.email)) return SA.err(form, 'Enter a valid school email address.');
  if (v.website && !SA.ok.url(v.website)) return SA.err(form, 'Website must start with http:// or https://.');
  if (v.pName.length < 2 || v.aName.length < 2) return SA.err(form, 'Enter the principal and administrator names.');
  if (!SA.ok.email(v.pEmail) || !SA.ok.email(v.aEmail)) return SA.err(form, 'Enter valid principal and administrator email addresses.');
  if (v.pEmail === v.aEmail) return SA.err(form, 'The principal and administrator need different email addresses.');
  const U = SA.d.users, ownIds = old ? [old.principalId, old.adminId] : [];
  const clash = [v.pEmail, v.aEmail].find(e => U.some(u => u.email.toLowerCase() === e && !ownIds.includes(u.id)));
  if (clash) return SA.err(form, clash + ' already belongs to another user account.');
  const pref = SA.d.plans.find(p => p.id === g('plan'));
  if (!old && pref && v.students > pref.maxStudents) return SA.err(form, 'The student count exceeds the ' + pref.name + ' plan limit (' + saNum(pref.maxStudents) + '). Choose a larger plan.');
  if (!old) {
    const sid = saNext('SCH', S), pid = saNext('USR', U);
    U.push({id: pid, name: v.pName, email: v.pEmail, role: 'Principal', scope: 'School', schoolId: sid, status: 'Active', designation: 'Principal', lastLogin: null, twoFA: false, phone: '', createdAt: today});
    const aid = saNext('USR', U);
    U.push({id: aid, name: v.aName, email: v.aEmail, role: 'School Admin', scope: 'School', schoolId: sid, status: 'Active', designation: 'School Administrator', lastLogin: null, twoFA: false, phone: '', createdAt: today});
    S.push({id: sid, name: v.name, code: v.code, type: v.type, board: v.board, status: 'Active', established: v.established, address: v.address, city: v.city, state: v.state, pincode: v.pincode, phone: v.phone, email: v.email, website: v.website, principalId: pid, adminId: aid, students: v.students, staff: v.staff, campuses: [{name: 'Main Campus', address: v.address + ', ' + v.city}], academicYear: '2026-27', createdAt: today});
    const plan = pref || SA.d.plans[1];
    SA.d.subs.push({id: saNext('SUB', SA.d.subs), schoolId: sid, planId: plan.id, status: 'Trial', start: today, expiry: saPlusDays(today, 30), autoRenew: false, amount: 0, cycle: 'Trial (30 days)'});
    ['schools', 'users', 'subs'].forEach(SA.save);
    SA.history(sid, 'Trial started', null, plan.id, 0, '30-day ' + plan.name + ' trial opened when the school was added.');
    SA.audit('School Management', 'School created', v.name + ' added with a 30-day ' + plan.name + ' trial. Principal and administrator accounts created.', {school: sid, target: v.code, changes: [{field: 'Status', from: '—', to: 'Active'}, {field: 'Plan', from: '—', to: plan.name + ' (Trial)'}]});
    SA.audit('User Management', 'User created', v.pName + ' (Principal) and ' + v.aName + ' (School Admin) added for ' + v.name + '.', {school: sid, target: pid});
    SA.ui.modalFn = null; SA.ui.f.schools = {q: v.name}; SA.ui.tab['School Management'] = 'directory';
    SA.done('School added: ' + v.name);
    return;
  }
  const changes = [], chk = (field, a, b) => { if (String(a ?? '') !== String(b ?? '')) changes.push({field, from: String(a ?? '—'), to: String(b ?? '—')}); };
  chk('Name', old.name, v.name); chk('Code', old.code, v.code); chk('Type', old.type, v.type); chk('Board', old.board, v.board); chk('City', old.city, v.city); chk('State', old.state, v.state); chk('Students', old.students, v.students); chk('Staff', old.staff, v.staff); chk('Phone', old.phone, v.phone); chk('Email', old.email, v.email);
  const pr = SA.user(old.principalId), ad = SA.user(old.adminId);
  chk('Principal', pr?.name, v.pName); chk('Administrator', ad?.name, v.aName);
  Object.assign(old, {name: v.name, code: v.code, type: v.type, board: v.board, established: v.established, students: v.students, staff: v.staff, address: v.address, city: v.city, state: v.state, pincode: v.pincode, phone: v.phone, email: v.email, website: v.website});
  if (pr) { pr.name = v.pName; pr.email = v.pEmail; } else { const nid = saNext('USR', U); U.push({id: nid, name: v.pName, email: v.pEmail, role: 'Principal', scope: 'School', schoolId: id, status: old.status === 'Active' ? 'Active' : 'Inactive', designation: 'Principal', lastLogin: null, twoFA: false, phone: '', createdAt: today}); old.principalId = nid; }
  if (ad) { ad.name = v.aName; ad.email = v.aEmail; } else { const nid = saNext('USR', U); U.push({id: nid, name: v.aName, email: v.aEmail, role: 'School Admin', scope: 'School', schoolId: id, status: old.status === 'Active' ? 'Active' : 'Inactive', designation: 'School Administrator', lastLogin: null, twoFA: false, phone: '', createdAt: today}); old.adminId = nid; }
  ['schools', 'users'].forEach(SA.save);
  SA.audit('School Management', 'School updated', changes.length ? v.name + ' details updated (' + changes.map(c => c.field).join(', ') + ').' : v.name + ' saved with no changes.', {school: id, target: old.code, changes: changes.length ? changes : null});
  SA.ui.modalFn = null; SA.done('School updated');
};
SA.act['school-status'] = el => {
  const s = SA.school(el.dataset.id), to = el.dataset.status; if (!s) return;
  const sub = SA.sub(s.id), expired = sub && SA.subStatus({...sub, status: sub.prevStatus || (sub.status === 'Suspended' ? 'Active' : sub.status)}) === 'Expired';
  const cfg = {
    Inactive: {title: 'Deactivate ' + s.name + '?', msg: 'School users will lose access and the school portals become unavailable (simulated). All data is retained and the school can be activated again later.', label: 'Deactivate', tone: 'bad', done: 'School deactivated'},
    Suspended: {title: 'Suspend ' + s.name + '?', msg: 'Suspends the school and its subscription. Users are blocked until the school is reactivated. Use this for non-payment or policy issues.', label: 'Suspend', tone: 'bad', done: 'School suspended'},
    Active: {title: (s.status === 'Suspended' ? 'Reactivate ' : 'Activate ') + s.name + '?', msg: 'Restores access for the school’s users.' + (expired ? ' Note: the subscription has expired, so renew it from Subscription &amp; License.' : ''), label: s.status === 'Suspended' ? 'Reactivate' : 'Activate', tone: '', done: 'School activated'}
  }[to];
  SA.confirm({title: cfg.title, msg: cfg.msg, label: cfg.label, tone: cfg.tone, cb: () => { SA.setSchoolStatus(s.id, to); SA.done(cfg.done); }});
};
SA.act['school-delete'] = el => {
  const s = SA.school(el.dataset.id); if (!s) return;
  if (s.status !== 'Inactive') { toast('Deactivate the school before deleting it.'); return; }
  SA.confirm({title: 'Delete ' + s.name + '?', msg: 'This permanently removes the school, its user accounts, subscription and billing history from the platform. Audit entries and support tickets are kept. This cannot be undone.', label: 'Delete school', tone: 'bad', cb: () => {
    const name = s.name, code = s.code, id = s.id, n = SA.d.users.filter(u => u.schoolId === id).length;
    SA.d.audit.forEach(a => { if (a.school === id) a.schoolName = name; });
    SA.d.tickets.forEach(t => { if (t.schoolId === id) { t.schoolName = name; const r = SA.user(t.requesterId); if (r) t.requesterName = r.name; } });
    SA.d.users = SA.d.users.filter(u => u.schoolId !== id); SA.d.schools = SA.d.schools.filter(x => x.id !== id);
    SA.d.subs = SA.d.subs.filter(x => x.schoolId !== id); SA.d.subHistory = SA.d.subHistory.filter(x => x.schoolId !== id);
    SA.d.integrations.forEach(i => { i.schools = i.schools.filter(x => x !== id); });
    ['users', 'schools', 'subs', 'subHistory', 'integrations', 'audit', 'tickets'].forEach(SA.save);
    SA.audit('School Management', 'School deleted', name + ' removed from the platform together with ' + n + ' user account(s).', {school: '', target: code, status: 'Warning', changes: [{field: 'School', from: name, to: 'Deleted'}]});
    SA.ui.modalFn = null; SA.done('School deleted');
  }});
};
SA.act['school-rollover'] = el => {
  const s = SA.school(el.dataset.id); if (!s) return;
  if (s.status !== 'Active') { toast('Only active schools can be rolled over.'); return; }
  if (parseInt(s.academicYear, 10) >= 2027) { toast(s.name + ' is already on ' + s.academicYear + '.'); return; }
  const next = SA.nextYear(s.academicYear);
  SA.confirm({title: 'Roll ' + s.name + ' over to ' + next + '?', msg: 'The academic year changes from <b>' + saE(s.academicYear) + '</b> to <b>' + saE(next) + '</b>. Classes, sections and fee structures are carried forward; attendance and marks stay in the closed year. Make sure results are published and a backup exists first.', label: 'Roll over', cb: () => {
    const from = s.academicYear; s.academicYear = next; SA.save('schools');
    SA.audit('School Management', 'Academic year rolled over', s.name + ' rolled over from ' + from + ' to ' + next + '.', {school: s.id, target: s.code, changes: [{field: 'Academic year', from, to: next}]});
    SA.done('Rolled over to ' + next);
  }});
};
SA.act['school-export'] = () => { const r = SA.filterSchools(); SA.csv('schools.csv', ['School', 'Code', 'Type', 'Board', 'Status', 'City', 'State', 'Principal', 'Students', 'Staff', 'Plan', 'Subscription'], r.map(s => [s.name, s.code, s.type, s.board, s.status, s.city, s.state, SA.un(s.principalId), s.students, s.staff, SA.plan(SA.sub(s.id)?.planId)?.name || '', SA.subStatus(SA.sub(s.id))])); toast('Exported ' + r.length + ' schools'); };
SA.act['campus-add'] = el => SA.openFn(() => ({title: 'Add campus', eyebrow: 'School Management', html: SA.form('campus', SA.fld('School', 'schoolId', el.dataset.id || '', {type: 'select', opts: SA.schoolOpts('Select a school…'), req: true, full: true}) + SA.fld('Campus name', 'name', '', {req: true}) + SA.fld('Address', 'address', '', {req: true}), 'Add campus')}));
SA.forms.campus = (f, form) => {
  const s = SA.school(String(f.get('schoolId'))), name = String(f.get('name') || '').trim(), address = String(f.get('address') || '').trim();
  if (!s) return SA.err(form, 'Select a school.');
  if (name.length < 3 || address.length < 3) return SA.err(form, 'Enter the campus name and address.');
  if (s.campuses.some(c => c.name.toLowerCase() === name.toLowerCase())) return SA.err(form, 'This school already has a campus with that name.');
  s.campuses.push({name, address}); SA.save('schools');
  SA.audit('School Management', 'Campus added', name + ' added to ' + s.name + '.', {school: s.id, target: s.code});
  SA.ui.modalFn = null; SA.done('Campus added');
};
SA.act['campus-del'] = el => {
  const s = SA.school(el.dataset.id), i = Number(el.dataset.i), c = s?.campuses[i]; if (!c) return;
  if (s.campuses.length === 1) { toast('A school must keep at least one campus.'); return; }
  SA.confirm({title: 'Remove ' + c.name + '?', msg: 'The campus is removed from ' + saE(s.name) + '. Records linked to it are not deleted.', label: 'Remove campus', tone: 'bad', cb: () => { s.campuses.splice(i, 1); SA.save('schools'); SA.audit('School Management', 'Campus removed', c.name + ' removed from ' + s.name + '.', {school: s.id, target: s.code, status: 'Warning'}); SA.done('Campus removed'); }});
};

// =====================================================================
// User & Role Management
// =====================================================================
SA.tabs['User & Role Management'] = ['users', 'roles'];
SA.qGroup['User & Role Management'] = 'users';
SA.views['User & Role Management'] = () => {
  const U = SA.d.users, tab = SA.curTab('User & Role Management'), n = f => U.filter(f).length;
  const kp = SA.kpis([
    [U.length, 'Total users', U.filter(u => u.scope === 'Platform').length + ' platform · ' + U.filter(u => u.scope === 'School').length + ' school-level'],
    [n(u => u.status === 'Active'), 'Active accounts', 'Can sign in'],
    [n(u => u.status === 'Inactive'), 'Inactive', 'Deactivated or school offline'],
    [n(u => u.status === 'Locked'), 'Locked', n(u => u.status === 'Locked') ? 'Needs identity check' : 'None'],
    [saPct(n(u => u.twoFA), U.length) + '%', 'Two-factor coverage', n(u => u.twoFA) + ' of ' + U.length + ' users']
  ]);
  return kp + SA.tabsHtml('User & Role Management', [['users', 'Users'], ['roles', 'Roles & Permissions']]) + (tab === 'roles' ? SA.rolesTab() : SA.usersTab());
};
SA.usersTab = () => {
  const U = SA.d.users;
  const byRole = SA_ROLES.map(r => [r[0], U.filter(u => u.role === r[0]).length, r[1] === 'Platform' ? 'info' : '']);
  return '<div class="sa-cols"><div class="card sa-card"><h2>Users by role</h2>' + SA.bars(byRole) + '</div><div class="card sa-card"><h2>Platform-level vs school-level</h2>' + SA.donut([['Platform staff', U.filter(u => u.scope === 'Platform').length, '#0d9488'], ['School personnel', U.filter(u => u.scope === 'School').length, '#102a43']], String(U.length)) + '<p class="muted">Platform-level users (Super Admin, Platform Support) manage the whole platform. School-level users only see their own school.</p></div></div>' +
    SA.head('User directory', 'Global users with their role, school association and status.', SA.btn('Export CSV', 'user-export', '', 'alt') + SA.btn('+ Add user', 'user-add')) +
    '<div class="sa-toolbar">' + SA.search('users', 'Search by name, email or school…') + SA.select('users', 'role', 'All roles', SA_ROLES.map(r => r[0])) + SA.select('users', 'scope', 'All levels', ['Platform', 'School']) + SA.select('users', 'school', 'All schools', SA.schoolOpts()) + SA.select('users', 'status', 'All statuses', ['Active', 'Inactive', 'Locked']) + '</div><div id="saList" data-list="users">' + SA.lists.users() + '</div>';
};
SA.filterUsers = () => {
  const q = SA.f('users', 'q').toLowerCase(), r = SA.f('users', 'role'), sc = SA.f('users', 'scope'), sh = SA.f('users', 'school'), st = SA.f('users', 'status');
  return SA.d.users.filter(u => (!r || u.role === r) && (!sc || u.scope === sc) && (!sh || u.schoolId === sh) && (!st || u.status === st) && (!q || (u.name + ' ' + u.email + ' ' + u.designation + ' ' + SA.sn(u.schoolId)).toLowerCase().includes(q)));
};
SA.lists.users = () => {
  const r = SA.filterUsers();
  const rows = r.map(u => {
    const tg = u.status === 'Locked' ? SA.btn('Unlock', 'user-status', 'data-id="' + u.id + '" data-to="Active"', 'sm') : u.status === 'Active' ? SA.btn('Deactivate', 'user-status', 'data-id="' + u.id + '" data-to="Inactive"', 'sm alt') : SA.btn('Activate', 'user-status', 'data-id="' + u.id + '" data-to="Active"', 'sm');
    return '<tr data-sa="user-view" data-id="' + u.id + '"><td><b>' + saE(u.name) + '</b><small>' + saE(u.email) + '</small></td><td>' + saE(u.role) + '<small>' + saE(u.designation) + '</small></td><td>' + SA.tag(u.scope, u.scope === 'Platform' ? 'info' : 'mute') + '</td><td>' + (u.schoolId ? saE(SA.sn(u.schoolId)) : '<span class="muted">Platform-wide</span>') + '</td><td>' + SA.tag(u.status) + '</td><td>' + (u.twoFA ? SA.tag('On', 'ok') : SA.tag('Off', 'mute')) + '</td><td>' + saAgo(u.lastLogin) + '</td><td><div class="sa-rowact">' + SA.btn('Edit', 'user-edit', 'data-id="' + u.id + '"', 'sm alt') + tg + '</div></td></tr>';
  });
  return '<p class="sa-count">' + r.length + ' of ' + SA.d.users.length + ' users</p>' + SA.table(['User', 'Role', 'Level', 'School', 'Status', '2FA', 'Last sign-in', ''], rows, 'No users match the current search or filters.');
};
SA.userDetail = id => {
  const u = SA.user(id); if (!u) return {title: 'User not found', html: '<div class="empty">This user no longer exists.</div>'};
  const perms = SA.d.rolePerms[u.role] || [], logins = SA.d.logins.filter(l => l.userId === id).slice(0, 5), acts = SA.d.audit.filter(a => a.actorId === id).slice(0, 5);
  const contact = SA.d.schools.find(s => s.principalId === id || s.adminId === id);
  const st = u.status === 'Locked' ? SA.btn('Unlock account', 'user-status', 'data-id="' + id + '" data-to="Active"') : u.status === 'Active' ? SA.btn('Deactivate', 'user-status', 'data-id="' + id + '" data-to="Inactive"', 'alt') : SA.btn('Activate', 'user-status', 'data-id="' + id + '" data-to="Active"');
  return {title: u.name, eyebrow: u.id + ' · ' + u.role, wide: true, html:
    '<div class="sa-chips">' + SA.tag(u.status) + SA.tag(u.scope + ' level', u.scope === 'Platform' ? 'info' : 'mute') + (u.twoFA ? SA.tag('Two-factor on', 'ok') : SA.tag('Two-factor off', 'warn')) + (contact ? SA.tag(contact.principalId === id ? 'Principal contact' : 'Admin contact', 'mute') : '') + '</div>' +
    '<dl class="sa-kv"><div><dt>Email</dt><dd>' + saE(u.email) + '</dd></div><div><dt>Phone</dt><dd>' + saE(u.phone || '—') + '</dd></div><div><dt>Role</dt><dd>' + saE(u.role) + '</dd></div><div><dt>Designation</dt><dd>' + saE(u.designation) + '</dd></div><div><dt>School</dt><dd>' + (u.schoolId ? saE(SA.sn(u.schoolId)) : 'Platform-wide') + '</dd></div><div><dt>Last sign-in</dt><dd>' + (u.lastLogin ? saFmtDT(u.lastLogin) + ' (' + saAgo(u.lastLogin) + ')' : 'Never') + '</dd></div><div><dt>Account created</dt><dd>' + saFmtD(u.createdAt) + '</dd></div></dl>' +
    '<h3 class="sa-h3">Permissions from the ' + saE(u.role) + ' role</h3><div class="sa-chips">' + (perms.map(p => SA.tag(p, 'mute')).join('') || '<span class="muted">No permissions assigned.</span>') + '</div>' +
    '<h3 class="sa-h3">Recent sign-ins</h3>' + SA.table(['Time', 'Result', 'Device', 'Location'], logins.map(l => '<tr><td>' + saFmtDT(l.time) + '</td><td>' + SA.tag(l.result) + '</td><td>' + saE(l.device) + '</td><td>' + saE(l.location) + '</td></tr>'), 'No sign-ins recorded.') +
    '<h3 class="sa-h3">Recent actions</h3><div class="sa-feed">' + (acts.map(a => '<div><span>' + saE(a.action) + '<br><small>' + saE(a.desc) + '</small></span><small>' + saAgo(a.time) + '</small></div>').join('') || '<div class="sa-empty-sm">No platform actions recorded for this user.</div>') + '</div>' +
    '<div class="sa-footact">' + SA.btn('Edit user', 'user-edit', 'data-id="' + id + '"', 'alt') + SA.btn('Send access reset link', 'user-reset', 'data-id="' + id + '"', 'alt') + st + SA.btn('Delete', 'user-delete', 'data-id="' + id + '"', 'bad') + '</div>'};
};
SA.act['user-view'] = el => SA.openFn(() => SA.userDetail(el.dataset.id));
SA.userForm = id => {
  const u = id ? SA.user(id) : null, v = u || {role: 'School Admin', status: 'Active'}, f = SA.fld, platform = v.role === 'Super Admin' || v.role === 'Platform Support';
  return SA.form('user',
    f('Full name', 'name', v.name, {req: true}) + f('Email address', 'email', v.email, {type: 'email', req: true}) +
    f('Mobile number', 'phone', v.phone, {type: 'tel', attrs: 'maxlength="10" inputmode="numeric"', help: 'Optional. 10 digits.'}) + f('Designation', 'designation', v.designation, {ph: 'e.g. Senior Accountant'}) +
    f('Role', 'role', v.role, {type: 'select', opts: SA_ROLES.map(r => [r[0], r[0] + ' (' + r[1].toLowerCase() + '-level)']), req: true, attrs: 'data-sa-change="user-role"'}) +
    f('School', 'schoolId', v.schoolId || '', {type: 'select', opts: SA.schoolOpts('— Platform-wide —'), attrs: platform ? 'disabled' : '', help: 'Required for school-level roles.'}) +
    f('Status', 'status', v.status, {type: 'select', opts: ['Active', 'Inactive', 'Locked']}) + f('Two-factor sign-in', 'twoFA', v.twoFA, {type: 'checkbox'}),
    u ? 'Save changes' : 'Add user', '<input type="hidden" name="id" value="' + saE(id || '') + '">');
};
SA.chg['user-role'] = el => {
  const sel = el.form.querySelector('[name="schoolId"]'); if (!sel) return;
  const platform = el.value === 'Super Admin' || el.value === 'Platform Support';
  sel.disabled = platform; if (platform) sel.value = '';
};
SA.act['user-add'] = () => SA.openFn(() => ({title: 'Add user', eyebrow: 'User & Role Management', html: SA.userForm('')}));
SA.act['user-edit'] = el => SA.openFn(() => ({title: 'Edit user', eyebrow: el.dataset.id, html: SA.userForm(el.dataset.id)}));
SA.lastSuperAdmin = id => SA.d.users.filter(u => u.role === 'Super Admin' && u.status === 'Active' && u.id !== id).length === 0;
SA.forms.user = (f, form) => {
  const g = k => String(f.get(k) || '').trim(), id = g('id'), old = id ? SA.user(id) : null;
  const v = {name: g('name'), email: g('email').toLowerCase(), phone: g('phone'), designation: g('designation'), role: g('role'), schoolId: g('schoolId'), status: g('status') || 'Active', twoFA: f.get('twoFA') === 'on'};
  const meta = SA_ROLES.find(r => r[0] === v.role), platform = meta && meta[1] === 'Platform';
  if (v.name.length < 2) return SA.err(form, 'Enter the user’s full name.');
  if (!SA.ok.email(v.email)) return SA.err(form, 'Enter a valid email address.');
  if (SA.d.users.some(u => u.id !== id && u.email.toLowerCase() === v.email)) return SA.err(form, 'Another user already has this email address.');
  if (v.phone && !SA.ok.phone(v.phone)) return SA.err(form, 'Mobile number must be 10 digits starting with 6 to 9.');
  if (!meta) return SA.err(form, 'Choose a role.');
  if (platform) v.schoolId = '';
  else if (!SA.school(v.schoolId)) return SA.err(form, 'School-level roles must be linked to a school.');
  if (old && old.id === SA.ACTOR && (v.role !== 'Super Admin' || v.status !== 'Active')) return SA.err(form, 'You cannot change your own role or deactivate your own account.');
  if (old && old.role === 'Super Admin' && (v.role !== 'Super Admin' || v.status !== 'Active') && SA.lastSuperAdmin(old.id)) return SA.err(form, 'At least one active Super Admin must remain.');
  const lead = old && SA.d.schools.find(s => s.principalId === old.id || s.adminId === old.id);
  if (lead && (v.role !== old.role || v.schoolId !== old.schoolId)) return SA.err(form, old.name + ' is the ' + (lead.principalId === old.id ? 'principal' : 'administrative') + ' contact of ' + lead.name + '. Their role and school can only change by editing the school.');
  const base = {name: v.name, email: v.email, phone: v.phone, designation: v.designation || v.role, role: v.role, scope: platform ? 'Platform' : 'School', schoolId: v.schoolId, status: v.status, twoFA: v.twoFA};
  if (!old) {
    const nu = Object.assign({id: saNext('USR', SA.d.users), lastLogin: null, createdAt: today}, base);
    SA.d.users.push(nu); SA.save('users');
    SA.audit('User Management', 'User created', v.name + ' added as ' + v.role + (v.schoolId ? ' for ' + SA.sn(v.schoolId) : ' (platform-level)') + '.', {school: v.schoolId, target: nu.id, changes: [{field: 'Role', from: '—', to: v.role}, {field: 'Status', from: '—', to: v.status}]});
    SA.ui.modalFn = null; SA.ui.f.users = {q: v.name}; SA.done('User added: ' + v.name); return;
  }
  const changes = [], chk = (field, a, b) => { if (String(a ?? '') !== String(b ?? '')) changes.push({field, from: String(a || '—'), to: String(b || '—')}); };
  chk('Name', old.name, v.name); chk('Email', old.email, v.email); chk('Role', old.role, v.role); chk('School', SA.sn(old.schoolId, ''), SA.sn(v.schoolId, '')); chk('Status', old.status, v.status); chk('Two-factor', old.twoFA ? 'On' : 'Off', v.twoFA ? 'On' : 'Off');
  const roleChanged = old.role !== v.role, statusChanged = old.status !== v.status;
  Object.assign(old, base); if (v.status !== 'Inactive') delete old.cascade;
  SA.save('users');
  SA.audit('User Management', roleChanged ? 'User role changed' : statusChanged ? 'User status changed' : 'User updated', roleChanged ? v.name + ' role changed from ' + changes.find(c => c.field === 'Role').from + ' to ' + v.role + '.' : v.name + ' profile updated.', {school: v.schoolId, target: old.id, changes: changes.length ? changes : null});
  SA.ui.modalFn = null; SA.done(roleChanged ? 'Role updated to ' + v.role : 'User updated');
};
SA.act['user-status'] = el => {
  const u = SA.user(el.dataset.id), to = el.dataset.to; if (!u) return;
  if (to !== 'Active' && u.id === SA.ACTOR) { toast('You cannot deactivate your own account.'); return; }
  if (to !== 'Active' && u.role === 'Super Admin' && SA.lastSuperAdmin(u.id)) { toast('At least one active Super Admin must remain.'); return; }
  const unlock = u.status === 'Locked', sch = u.schoolId && SA.school(u.schoolId);
  SA.confirm({title: (unlock ? 'Unlock ' : to === 'Active' ? 'Activate ' : 'Deactivate ') + u.name + '?', msg: to === 'Active' ? (unlock ? 'Clears the lock and lets the user sign in again. Verify the user’s identity before unlocking.' : 'The user can sign in again.') + (sch && sch.status !== 'Active' ? ' Note: ' + saE(sch.name) + ' is ' + sch.status.toLowerCase() + ', so access may still be limited.' : '') : 'The user can no longer sign in. Their records are kept and the account can be activated again.', label: unlock ? 'Unlock' : to === 'Active' ? 'Activate' : 'Deactivate', tone: to === 'Active' ? '' : 'bad', cb: () => {
    const from = u.status; u.status = to; delete u.cascade; SA.save('users');
    SA.audit('User Management', unlock ? 'Account unlocked' : 'User status changed', u.name + ' ' + (unlock ? 'unlocked' : 'changed from ' + from + ' to ' + to) + '.', {school: u.schoolId, target: u.id, changes: [{field: 'Status', from, to}]});
    SA.done(unlock ? 'Account unlocked' : 'User ' + (to === 'Active' ? 'activated' : 'deactivated'));
  }});
};
SA.act['user-reset'] = el => {
  const u = SA.user(el.dataset.id); if (!u) return;
  SA.confirm({title: 'Send access reset link?', msg: 'A one-time reset link is sent to <b>' + saE(u.email) + '</b> (simulated; no email is actually sent). The user’s current sessions stay active until they use the link.', label: 'Send link', cb: () => { SA.audit('Security', 'Access reset link sent', 'Reset link sent to ' + u.name + ' (' + u.email + ').', {school: u.schoolId, target: u.id}); SA.done('Reset link sent (simulated)'); }});
};
SA.act['user-delete'] = el => {
  const u = SA.user(el.dataset.id); if (!u) return;
  if (u.id === SA.ACTOR) { toast('You cannot delete your own account.'); return; }
  if (u.role === 'Super Admin' && SA.lastSuperAdmin(u.id)) { toast('At least one active Super Admin must remain.'); return; }
  const lead = SA.d.schools.find(s => s.principalId === u.id || s.adminId === u.id);
  if (lead) { toast(u.name + ' is a contact of ' + lead.name + '. Deactivate the account instead.'); return; }
  SA.confirm({title: 'Delete ' + u.name + '?', msg: 'The account is permanently removed. Audit history and past tickets are kept. Consider deactivating instead if the person may return.', label: 'Delete user', tone: 'bad', cb: () => {
    SA.d.tickets.forEach(t => { if (t.requesterId === u.id) t.requesterName = u.name; if (t.assigneeId === u.id) t.assigneeId = null; });
    SA.d.sessions = SA.d.sessions.filter(s => s.userId !== u.id);
    SA.d.users = SA.d.users.filter(x => x.id !== u.id); ['users', 'tickets', 'sessions'].forEach(SA.save);
    SA.audit('User Management', 'User deleted', u.name + ' (' + u.role + ') removed.', {school: u.schoolId, target: u.id, status: 'Warning'});
    SA.ui.modalFn = null; SA.done('User deleted');
  }});
};
SA.act['user-export'] = () => { const r = SA.filterUsers(); SA.csv('users.csv', ['Name', 'Email', 'Role', 'Level', 'School', 'Status', 'Two-factor', 'Last sign-in'], r.map(u => [u.name, u.email, u.role, u.scope, SA.sn(u.schoolId, ''), u.status, u.twoFA ? 'On' : 'Off', u.lastLogin || ''])); toast('Exported ' + r.length + ' users'); };

SA.rolesTab = () => {
  const P = SA.d.rolePerms;
  return SA.head('Roles and permission templates', 'Each role starts from a permission template. Changes apply to every user holding the role and are written to the audit log.', SA.btn('Restore defaults', 'perm-reset', '', 'alt')) +
    '<div class="sa-cardgrid" style="margin-bottom:18px">' + SA_ROLES.map(r => '<div class="card sa-card"><h2>' + saE(r[0]) + ' ' + SA.tag(r[1], r[1] === 'Platform' ? 'info' : 'mute') + '</h2><p class="muted" style="margin:0 0 8px">' + saE(r[2]) + '</p><b>' + SA.d.users.filter(u => u.role === r[0]).length + '</b> users · <b>' + (P[r[0]] || []).length + '</b> of ' + SA_PERMS.length + ' permissions</div>').join('') + '</div>' +
    '<div class="card sa-card"><h2>Permission matrix</h2><div class="table-wrap"><table class="sa-table sa-matrix"><thead><tr><th>Permission</th>' + SA_ROLES.map(r => '<th>' + saE(r[0]) + '</th>').join('') + '</tr></thead><tbody>' +
    SA_PERMS.map(p => '<tr><td>' + saE(p) + '</td>' + SA_ROLES.map(r => '<td><input type="checkbox" data-sa-change="perm-toggle" data-role="' + saE(r[0]) + '" data-perm="' + saE(p) + '" aria-label="' + saE(r[0] + ': ' + p) + '"' + ((P[r[0]] || []).includes(p) ? ' checked' : '') + (r[0] === 'Super Admin' ? ' disabled' : '') + '></td>').join('') + '</tr>').join('') + '</tbody></table></div><p class="muted">Super Admin always keeps every permission. Platform permissions should not be granted to school-level roles.</p></div>';
};
SA.chg['perm-toggle'] = el => {
  const role = el.dataset.role, perm = el.dataset.perm, on = el.checked, list = SA.d.rolePerms[role] ||= [];
  const meta = SA_ROLES.find(r => r[0] === role), platformPerm = SA_PERMS.indexOf(perm) < 8;
  if (on && meta[1] === 'School' && platformPerm) { el.checked = false; toast('Platform permissions cannot be granted to school-level roles.'); return; }
  if (on && !list.includes(perm)) list.push(perm);
  if (!on) SA.d.rolePerms[role] = list.filter(x => x !== perm);
  SA.save('rolePerms');
  SA.audit('Security', 'Role permissions changed', perm + ' ' + (on ? 'granted to' : 'removed from') + ' the ' + role + ' role.', {target: role, changes: [{field: perm, from: on ? 'No' : 'Yes', to: on ? 'Yes' : 'No'}]});
  SA.done(role + ': ' + perm + (on ? ' granted' : ' removed'));
};
SA.act['perm-reset'] = () => SA.confirm({title: 'Restore default permissions?', msg: 'All roles return to their standard permission templates. Custom changes are lost.', label: 'Restore defaults', tone: 'bad', cb: () => { SA.d.rolePerms = saDefaultPerms(); SA.save('rolePerms'); SA.audit('Security', 'Role permissions reset', 'All role permission templates restored to defaults.', {target: 'Roles', status: 'Warning'}); SA.done('Default permissions restored'); }});
