// Super Admin panel - Reports & Analytics, Support & Helpdesk.
// Depends on sa-core.js. Reports are generated from the same seeded platform data; the assistant is a rule-based simulation.

// =====================================================================
// Reports & Analytics
// =====================================================================
SA.tabs['Reports & Analytics'] = ['usage', 'activity', 'custom'];
SA.ui.rep = {dataset: 'Schools', cols: null, school: '', status: ''};
SA.repDefs = {
  'Schools': {cols: ['School', 'Code', 'City', 'Board', 'Type', 'Status', 'Students', 'Staff', 'Plan'], rows: () => SA.d.schools.map(s => ({school: s.id, status: s.status, v: {School: s.name, Code: s.code, City: s.city, Board: s.board, Type: s.type, Status: s.status, Students: s.students, Staff: s.staff, Plan: SA.plan(SA.sub(s.id)?.planId)?.name || '—'}}))},
  'Users': {cols: ['Name', 'Email', 'Role', 'Level', 'School', 'Status', 'Last sign-in'], rows: () => SA.d.users.map(u => ({school: u.schoolId, status: u.status, v: {Name: u.name, Email: u.email, Role: u.role, Level: u.scope, School: SA.sn(u.schoolId), Status: u.status, 'Last sign-in': u.lastLogin ? saFmtDT(u.lastLogin) : 'Never'}}))},
  'Subscriptions': {cols: ['School', 'Plan', 'Status', 'Start', 'Expiry', 'Days left', 'Amount'], rows: () => SA.subRows().map(r => ({school: r.sc.id, status: r.st, v: {School: r.sc.name, Plan: r.plan?.name || '—', Status: r.st, Start: saFmtD(r.s.start), Expiry: saFmtD(r.s.expiry), 'Days left': r.left, Amount: inr(r.s.amount)}}))},
  'Support tickets': {cols: ['Ticket', 'Subject', 'School', 'Category', 'Priority', 'Status', 'Assignee', 'Created'], rows: () => SA.d.tickets.map(t => ({school: t.schoolId, status: t.status, v: {Ticket: t.id, Subject: t.subject, School: SA.sn(t.schoolId, t.schoolName), Category: t.category, Priority: t.priority, Status: t.status, Assignee: t.assigneeId ? SA.un(t.assigneeId) : 'Unassigned', Created: saFmtD(t.createdAt)}}))},
  'Audit logs': {cols: ['Time', 'User', 'Category', 'Action', 'School', 'Status'], rows: () => SA.d.audit.map(a => ({school: a.school, status: a.status, v: {Time: saFmtDT(a.time), User: SA.actorName(a), Category: a.category, Action: a.action, School: SA.sn(a.school, a.schoolName), Status: a.status}}))}
};
SA.repResult = () => {
  const r = SA.ui.rep, def = SA.repDefs[r.dataset]; if (!def) return {heads: [], rows: []};
  const heads = (r.cols || def.cols).filter(c => def.cols.includes(c));
  const rows = def.rows().filter(x => (!r.school || x.school === r.school) && (!r.status || x.status === r.status));
  return {heads, rows: rows.map(x => heads.map(h => x.v[h]))};
};
SA.reportTable = res => res.rows.length ? SA.table(res.heads, res.rows.slice(0, 100).map(row => '<tr>' + row.map(c => '<td>' + saE(c) + '</td>').join('') + '</tr>')) + '<p class="sa-count">' + res.rows.length + ' row(s)' + (res.rows.length > 100 ? ' (first 100 shown; export for all)' : '') + '</p>' : '<div class="empty">No rows match the selected filters.</div>';
SA.views['Reports & Analytics'] = () => {
  const d = SA.d, tab = SA.curTab('Reports & Analytics'), act = d.usage.filter(u => u.activeUsers > 0), tot = act.reduce((a, u) => a + u.activeUsers, 0);
  let body = '';
  if (tab === 'activity') {
    const max = Math.max(...d.dau), roles = {}; d.logins.filter(l => l.result === 'Success').forEach(l => { const r = SA.user(l.userId)?.role; if (r) roles[r] = (roles[r] || 0) + 1; });
    body = SA.head('User activity', 'Daily active users across all schools and recent sign-ins by role.', SA.btn('Export CSV', 'rep-export-act', '', 'alt')) + '<div class="sa-cols wide"><div class="card sa-card"><h2>Daily active users (last 14 days)</h2><div class="sa-spark">' + d.dau.map((v, i) => { const dt = new Date(Date.now() - (13 - i) * 864e5), wk = dt.getDay() === 0 || dt.getDay() === 6; return '<div title="' + v + ' users"><i class="' + (wk ? 'wk' : '') + '" style="height:' + Math.round(v / max * 100) + '%"></i>' + dt.getDate() + '</div>'; }).join('') + '</div><p class="muted">Grey bars are weekends.</p></div><div class="card sa-card"><h2>Recent sign-ins by role</h2>' + SA.bars(Object.entries(roles).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v])) + '</div></div>' +
      '<div class="card sa-card"><h2>Most active schools (30 days)</h2>' + SA.bars(act.slice().sort((a, b) => b.logins - a.logins).map(u => [SA.sn(u.schoolId), u.logins, 'info'])) + '</div>';
  } else if (tab === 'custom') {
    const r = SA.ui.rep, def = SA.repDefs[r.dataset], cols = r.cols || def.cols, nl = SA.ui.nl;
    const statuses = [...new Set(def.rows().map(x => x.status))];
    body = SA.head('Custom reports', 'Build a report from a dataset, or ask the report assistant.') +
      '<div class="card sa-card sa-ai" style="margin-bottom:16px"><h2>Natural-language report assistant</h2><p class="muted" style="margin:0 0 8px">Simulated: it maps your phrase to a predefined report. Try an example below.</p>' + SA.inline('nlreport', '<label style="grid-column:1/-1"><input name="q" placeholder="e.g. Show subscriptions expiring in the next 60 days" value="' + saE(nl?.q || '') + '" style="width:100%"></label>', 'Generate report') +
      '<div class="sa-pill-row">' + ['Subscriptions expiring soon', 'Suspended or inactive schools', 'Open critical tickets', 'Locked or inactive users', 'Failed sign-ins', 'Schools by student count'].map(x => '<button type="button" class="sa-pill" data-sa="nl-example" data-q="' + x + '">' + x + '</button>').join('') + '</div>' +
      (nl ? '<h3 style="margin:10px 0 4px">' + saE(nl.title) + '</h3><p class="muted" style="margin:0 0 6px">' + saE(nl.note) + '</p>' + SA.reportTable(nl.res) + (nl.res.rows.length ? SA.btn('Export this result', 'nl-export', '', 'sm alt') : '') : '') + '</div>' +
      '<div class="card sa-card" style="margin-bottom:16px"><h2>Report builder</h2><div class="sa-toolbar"><select data-sa-change="rep-set" data-k="dataset" aria-label="Dataset">' + Object.keys(SA.repDefs).map(k => '<option' + (k === r.dataset ? ' selected' : '') + '>' + k + '</option>').join('') + '</select><select data-sa-change="rep-set" data-k="school" aria-label="School"><option value="">All schools</option>' + d.schools.map(s => '<option value="' + s.id + '"' + (r.school === s.id ? ' selected' : '') + '>' + saE(s.name) + '</option>').join('') + '</select><select data-sa-change="rep-set" data-k="status" aria-label="Status"><option value="">Any status</option>' + statuses.map(s => '<option' + (r.status === s ? ' selected' : '') + '>' + saE(s) + '</option>').join('') + '</select></div>' +
      '<div class="sa-pill-row">' + def.cols.map(c => '<label class="sa-switch"><input type="checkbox" data-sa-change="rep-col" data-c="' + saE(c) + '"' + (cols.includes(c) ? ' checked' : '') + '><i></i><span>' + saE(c) + '</span></label>').join(' ') + '</div>' +
      '<div class="sa-actions" style="margin-bottom:10px">' + SA.btn('Export CSV', 'rep-export', '', 'alt') + SA.btn('Save report', 'rep-save') + '</div><div id="saRepOut">' + SA.reportTable(SA.repResult()) + '</div></div>' +
      '<div class="card sa-card"><h2>Saved reports</h2>' + SA.table(['Report', 'Dataset', 'Created', ''], d.savedReports.map(s => '<tr><td><b>' + saE(s.name) + '</b></td><td>' + saE(s.dataset) + '</td><td>' + saFmtD(s.createdAt) + '</td><td><div class="sa-rowact">' + SA.btn('Run', 'rep-run', 'data-id="' + s.id + '"', 'sm') + SA.btn('Delete', 'rep-delete', 'data-id="' + s.id + '"', 'sm alt') + '</div></td></tr>'), 'No saved reports yet.') + '</div>';
  } else {
    body = SA.head('School usage', 'Sign-ins, active users, storage and service usage per school over the last 30 days.', SA.btn('Export CSV', 'rep-export-usage', '', 'alt')) + SA.table(['School', '#Sign-ins', '#Active users', 'Storage', '#Modules used', '#API calls', '#SMS sent', 'Last active'], d.usage.filter(u => SA.school(u.schoolId)).map(u => { const p = SA.plan(SA.sub(u.schoolId)?.planId), pct = p ? saPct(u.storage, p.storage) : 0; return '<tr><td><b>' + saE(SA.sn(u.schoolId)) + '</b><small>' + SA.school(u.schoolId).status + '</small></td><td class="num">' + saNum(u.logins) + '</td><td class="num">' + saNum(u.activeUsers) + '</td><td style="min-width:130px">' + u.storage + ' GB' + (p ? ' of ' + p.storage : '') + SA.meter(pct) + '</td><td class="num">' + u.modules + ' / 12</td><td class="num">' + saNum(u.api) + '</td><td class="num">' + saNum(u.sms) + '</td><td>' + (u.lastActive < 24 ? saAgo(saHrs(u.lastActive)) : saAgo(saHrs(u.lastActive))) + '</td></tr>'; })) +
      '<div class="sa-cols" style="margin-top:16px"><div class="card sa-card"><h2>Active users by school</h2>' + SA.bars(act.slice().sort((a, b) => b.activeUsers - a.activeUsers).map(u => [SA.sn(u.schoolId), u.activeUsers])) + '</div><div class="card sa-card"><h2>SMS usage by school</h2>' + SA.bars(act.slice().sort((a, b) => b.sms - a.sms).map(u => [SA.sn(u.schoolId), u.sms, 'info'])) + '</div></div>';
  }
  return SA.kpis([[SA.d.schools.filter(s => s.status === 'Active').length, 'Active schools', 'Reporting usage'], [saNum(tot), 'Active users (30 d)', 'Across schools'], [saNum(d.usage.reduce((a, u) => a + u.logins, 0)), 'Sign-ins (30 d)', ''], [saNum(d.usage.reduce((a, u) => a + u.sms, 0)), 'SMS sent (30 d)', ''], [d.savedReports.length, 'Saved reports', '']]) + SA.tabsHtml('Reports & Analytics', [['usage', 'School Usage'], ['activity', 'User Activity'], ['custom', 'Custom Reports']]) + body;
};
SA.chg['rep-set'] = el => { const r = SA.ui.rep, k = el.dataset.k; r[k] = el.value; if (k === 'dataset') { r.cols = null; r.school = ''; r.status = ''; render(); } else { const o = $('#saRepOut'); if (o) o.innerHTML = SA.reportTable(SA.repResult()); } };
SA.chg['rep-col'] = el => { const r = SA.ui.rep, def = SA.repDefs[r.dataset], cur = (r.cols || def.cols).slice(); const c = el.dataset.c; if (el.checked && !cur.includes(c)) cur.push(c); if (!el.checked) { if (cur.length === 1) { el.checked = true; toast('Keep at least one column.'); return; } cur.splice(cur.indexOf(c), 1); } r.cols = def.cols.filter(x => cur.includes(x)); const o = $('#saRepOut'); if (o) o.innerHTML = SA.reportTable(SA.repResult()); };
SA.act['rep-export'] = () => { const res = SA.repResult(); SA.csv(SA.ui.rep.dataset.toLowerCase().replace(/\s+/g, '-') + '-report.csv', res.heads, res.rows); SA.audit('Reports', 'Report exported', SA.ui.rep.dataset + ' report exported (' + res.rows.length + ' rows).', {target: SA.ui.rep.dataset}); toast('Exported ' + res.rows.length + ' rows'); };
SA.act['rep-export-usage'] = () => { SA.csv('school-usage.csv', ['School', 'Sign-ins', 'Active users', 'Storage GB', 'Modules', 'API calls', 'SMS'], SA.d.usage.map(u => [SA.sn(u.schoolId), u.logins, u.activeUsers, u.storage, u.modules, u.api, u.sms])); SA.audit('Reports', 'Report exported', 'School usage report exported as CSV.', {target: 'School usage'}); toast('School usage exported'); };
SA.act['rep-export-act'] = () => { SA.csv('daily-active-users.csv', ['Day', 'Active users'], SA.d.dau.map((v, i) => [new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10), v])); toast('Activity exported'); };
SA.act['rep-save'] = () => SA.openFn(() => ({title: 'Save report', eyebrow: SA.ui.rep.dataset, html: SA.form('repsave', SA.fld('Report name', 'name', '', {req: true, full: true}), 'Save report')}));
SA.forms.repsave = (f, form) => {
  const name = String(f.get('name') || '').trim(), r = SA.ui.rep;
  if (name.length < 3) return SA.err(form, 'Enter a report name (at least 3 characters).');
  if (SA.d.savedReports.some(s => s.name.toLowerCase() === name.toLowerCase())) return SA.err(form, 'A saved report with this name already exists.');
  SA.d.savedReports.unshift({id: saNext('REP', SA.d.savedReports), name, dataset: r.dataset, cols: (r.cols || SA.repDefs[r.dataset].cols).slice(), school: r.school, status: r.status, createdAt: today}); SA.save('savedReports');
  SA.audit('Reports', 'Report saved', 'Custom report "' + name + '" saved.', {target: name}); SA.ui.modalFn = null; SA.done('Report saved');
};
SA.act['rep-run'] = el => { const s = SA.d.savedReports.find(x => x.id === el.dataset.id); if (!s) return; SA.ui.rep = {dataset: s.dataset, cols: s.cols.slice(), school: s.school || '', status: s.status || ''}; SA.done('Loaded "' + s.name + '"'); };
SA.act['rep-delete'] = el => { const s = SA.d.savedReports.find(x => x.id === el.dataset.id); if (!s) return; SA.confirm({title: 'Delete "' + s.name + '"?', msg: 'The saved report definition is removed.', label: 'Delete report', tone: 'bad', cb: () => { SA.d.savedReports = SA.d.savedReports.filter(x => x.id !== s.id); SA.save('savedReports'); SA.audit('Reports', 'Report deleted', 'Saved report "' + s.name + '" deleted.', {target: s.name, status: 'Warning'}); SA.done('Report deleted'); }}); };
SA.nlRun = text => {
  const t = text.toLowerCase(), pick = (ds, status, school, filter) => { const def = SA.repDefs[ds]; const rows = def.rows().filter(x => filter(x)); return {ds, rows, def}; };
  let ds, fn, title, note = 'Matched to a predefined report.';
  if (/expir|renew/.test(t)) { ds = 'Subscriptions'; title = 'Subscriptions expiring in the next 60 days'; fn = x => x.v['Days left'] >= 0 && x.v['Days left'] <= 60 && (x.status === 'Active' || x.status === 'Trial'); }
  else if (/suspend|inactive school|deactivat/.test(t) || (/school/.test(t) && /inactive/.test(t))) { ds = 'Schools'; title = 'Suspended or inactive schools'; fn = x => x.status !== 'Active'; }
  else if (/ticket/.test(t)) { ds = 'Support tickets'; const crit = /critical|urgent|high/.test(t); title = crit ? 'Open critical and high-priority tickets' : 'Open tickets'; fn = x => !['Resolved', 'Closed'].includes(x.status) && (!crit || ['Critical', 'High'].includes(x.v.Priority)); }
  else if (/failed|login|sign-?in|security/.test(t)) { ds = 'Audit logs'; title = 'Failed or flagged security events'; fn = x => x.status !== 'Success'; }
  else if (/locked|inactive user|user/.test(t)) { ds = 'Users'; title = 'Locked or inactive users'; fn = x => x.status !== 'Active'; }
  else if (/student|enrol|largest|biggest|school/.test(t)) { ds = 'Schools'; title = 'Schools by student count'; fn = () => true; }
  else return null;
  const def = SA.repDefs[ds]; let rows = def.rows().filter(fn);
  if (title === 'Schools by student count') rows.sort((a, b) => b.v.Students - a.v.Students);
  return {title, note, res: {heads: def.cols, rows: rows.map(x => def.cols.map(c => x.v[c]))}};
};
SA.forms.nlreport = (f, form) => {
  const q = String(f.get('q') || '').trim(); if (q.length < 4) return SA.err(form, 'Describe the report you need.');
  const r = SA.nlRun(q);
  SA.ui.nl = r ? Object.assign({q}, r) : {q, title: 'No matching report', note: 'The assistant could not map that request. Try one of the examples, or use the report builder.', res: {heads: [], rows: []}};
  if (r) SA.audit('Reports', 'Assistant report generated', 'Report assistant generated "' + r.title + '".', {target: r.title});
  render();
};
SA.act['nl-example'] = el => { const r = SA.nlRun(el.dataset.q); SA.ui.nl = r ? Object.assign({q: el.dataset.q}, r) : null; render(); };
SA.act['nl-export'] = () => { const n = SA.ui.nl; if (!n) return; SA.csv('assistant-report.csv', n.res.heads, n.res.rows); toast('Exported ' + n.res.rows.length + ' rows'); };

// =====================================================================
// Support & Helpdesk
// =====================================================================
SA.tabs['Support & Helpdesk'] = ['tickets', 'escalations', 'kb', 'announcements'];
SA.qGroup['Support & Helpdesk'] = 'tickets';
SA.tkOpen = t => !['Resolved', 'Closed'].includes(t.status);
SA.slaBreached = t => SA.tkOpen(t) && !t.thread.some(m => m.type === 'agent') && Date.now() > new Date(t.createdAt).getTime() + SA_SLA_HOURS[t.priority] * 36e5;
SA.views['Support & Helpdesk'] = () => {
  const T = SA.d.tickets, tab = SA.curTab('Support & Helpdesk'), open = T.filter(SA.tkOpen);
  const body = tab === 'escalations' ? SA.escTab() : tab === 'kb' ? SA.kbTab() : tab === 'announcements' ? SA.annTab() : SA.ticketsTab();
  return SA.kpis([[open.length, 'Open tickets', T.filter(t => t.status === 'Open').length + ' new · ' + T.filter(t => t.status === 'In Progress').length + ' in progress'], [T.filter(t => t.status === 'Awaiting School').length, 'Awaiting school', 'Reply needed from school'], [open.filter(t => t.priority === 'Critical' || t.priority === 'High').length, 'Critical / high', 'Open and urgent'], [T.filter(t => t.escalation !== 'None' && SA.tkOpen(t)).length, 'Escalated', 'L2 or L3'], [T.filter(SA.slaBreached).length, 'First-response SLA missed', 'No agent reply yet']]) +
    SA.tabsHtml('Support & Helpdesk', [['tickets', 'Tickets', open.length], ['escalations', 'Escalations'], ['kb', 'Knowledge Base'], ['announcements', 'Announcements']]) + body;
};
SA.ticketsTab = () => SA.head('Ticket directory', 'Support requests from schools, with priority, owner and status.', SA.btn('Export CSV', 'tk-export', '', 'alt') + SA.btn('+ Create ticket', 'ticket-new')) +
  '<div class="sa-toolbar">' + SA.search('tickets', 'Search ticket ID, subject, school or requester…') + SA.select('tickets', 'status', 'All statuses', [['active', 'Active (not closed)']].concat(SA_TICKET_STATUS)) + SA.select('tickets', 'priority', 'All priorities', SA_PRIORITIES) + SA.select('tickets', 'category', 'All categories', SA_TICKET_CATS) + SA.select('tickets', 'assignee', 'Any assignee', [['none', 'Unassigned']].concat(SA.d.users.filter(u => u.scope === 'Platform').map(u => [u.id, u.name]))) + '</div><div id="saList" data-list="tickets">' + SA.lists.tickets() + '</div>';
SA.filterTickets = () => {
  const q = SA.f('tickets', 'q').toLowerCase(), st = SA.f('tickets', 'status'), pr = SA.f('tickets', 'priority'), ca = SA.f('tickets', 'category'), as = SA.f('tickets', 'assignee');
  return SA.d.tickets.filter(t => (!st || (st === 'active' ? SA.tkOpen(t) : t.status === st)) && (!pr || t.priority === pr) && (!ca || t.category === ca) && (!as || (as === 'none' ? !t.assigneeId : t.assigneeId === as)) && (!q || (t.id + ' ' + t.subject + ' ' + SA.sn(t.schoolId, t.schoolName) + ' ' + SA.un(t.requesterId, t.requesterName)).toLowerCase().includes(q))).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};
SA.lists.tickets = () => {
  const r = SA.filterTickets();
  return '<p class="sa-count">' + r.length + ' of ' + SA.d.tickets.length + ' tickets</p>' + SA.table(['Ticket', 'School / requester', 'Category', 'Priority', 'Status', 'Assigned to', 'Updated'], r.map(t => '<tr data-sa="ticket-view" data-id="' + t.id + '"><td><b>' + saE(t.id) + '</b><small>' + saE(t.subject) + '</small></td><td>' + saE(SA.sn(t.schoolId, t.schoolName)) + '<small>' + saE(SA.un(t.requesterId, t.requesterName)) + '</small></td><td>' + saE(t.category) + '</td><td>' + SA.tag(t.priority) + (t.escalation !== 'None' ? ' ' + SA.tag(t.escalation) : '') + '</td><td>' + SA.tag(t.status) + (SA.slaBreached(t) ? '<small class="over">SLA missed</small>' : '') + '</td><td>' + (t.assigneeId ? saE(SA.un(t.assigneeId)) : '<span class="muted">Unassigned</span>') + '</td><td>' + saAgo(t.updatedAt) + '</td></tr>'), 'No tickets match the current search or filters.');
};
SA.act['tk-export'] = () => { const r = SA.filterTickets(); SA.csv('tickets.csv', ['Ticket', 'Subject', 'School', 'Requester', 'Category', 'Priority', 'Status', 'Assignee', 'Escalation', 'Created'], r.map(t => [t.id, t.subject, SA.sn(t.schoolId, t.schoolName), SA.un(t.requesterId, t.requesterName), t.category, t.priority, t.status, SA.un(t.assigneeId, 'Unassigned'), t.escalation, t.createdAt])); toast('Exported ' + r.length + ' tickets'); };
SA.tkMsg = (t, type, by, text) => { t.thread.push({id: 'M' + Date.now() + t.thread.length, time: saNow(), type, by, text}); t.updatedAt = saNow(); };
SA.ticketDetail = id => {
  const t = SA.ticket(id); if (!t) return {title: 'Ticket not found', html: '<div class="empty">This ticket no longer exists.</div>'};
  const f = SA.fld, agents = SA.d.users.filter(u => u.scope === 'Platform' && u.status === 'Active');
  const due = new Date(new Date(t.createdAt).getTime() + SA_SLA_HOURS[t.priority] * 36e5);
  const label = {requester: 'School', agent: 'Reply', note: 'Internal note', system: 'System'};
  return {title: t.subject, eyebrow: t.id + ' · ' + t.category, wide: true, html:
    '<div class="sa-chips">' + SA.tag(t.status) + SA.tag(t.priority) + (t.escalation !== 'None' ? SA.tag('Escalated ' + t.escalation) : '') + (SA.slaBreached(t) ? SA.tag('First-response SLA missed', 'bad') : '') + '</div>' +
    '<dl class="sa-kv"><div><dt>School</dt><dd>' + saE(SA.sn(t.schoolId, t.schoolName)) + '</dd></div><div><dt>Requester</dt><dd>' + saE(SA.un(t.requesterId, t.requesterName)) + '<br><small>' + saE(SA.user(t.requesterId)?.email || '') + '</small></dd></div><div><dt>Assigned to</dt><dd>' + (t.assigneeId ? saE(SA.un(t.assigneeId)) : 'Unassigned') + '</dd></div><div><dt>Created</dt><dd>' + saFmtDT(t.createdAt) + '</dd></div><div><dt>First-response target</dt><dd>' + saFmtDT(due) + ' (' + SA_SLA_HOURS[t.priority] + ' h)</dd></div><div><dt>Last updated</dt><dd>' + saFmtDT(t.updatedAt) + '</dd></div></dl>' +
    '<h3 class="sa-h3">Description</h3><p style="margin:0">' + saE(t.description) + '</p><h3 class="sa-h3">Conversation</h3><div class="sa-thread">' + t.thread.map(m => '<div class="sa-msg ' + m.type + '"><header><span>' + saE(label[m.type]) + (m.by ? ' · ' + saE(SA.un(m.by, m.type === 'requester' ? t.requesterName : '')) : '') + '</span><span>' + saFmtDT(m.time) + '</span></header><p>' + saE(m.text) + '</p></div>').join('') + '</div>' +
    SA.form('tkreply', f('Add to ticket', 'type', 'agent', {type: 'select', opts: [['agent', 'Reply to school'], ['note', 'Internal note'], ['requester', 'Log a school reply']]}) + f('Message', 'text', '', {type: 'textarea', rows: 3, full: true, req: true}), 'Post', '<input type="hidden" name="id" value="' + t.id + '">') +
    '<h3 class="sa-h3">Update ticket</h3>' + SA.form('tkupdate', f('Status', 'status', t.status, {type: 'select', opts: SA_TICKET_STATUS}) + f('Priority', 'priority', t.priority, {type: 'select', opts: SA_PRIORITIES}) + f('Assigned to', 'assignee', t.assigneeId || '', {type: 'select', opts: [['', 'Unassigned']].concat(agents.map(u => [u.id, u.name + ' · ' + u.role]))}), 'Save changes', '<input type="hidden" name="id" value="' + t.id + '">') +
    '<div class="sa-footact">' + (SA.tkOpen(t) ? SA.btn('Escalate', 'tk-escalate', 'data-id="' + t.id + '"', 'alt') + SA.btn('Resolve', 'tk-quick', 'data-id="' + t.id + '" data-to="Resolved"') : t.status === 'Resolved' ? SA.btn('Close ticket', 'tk-quick', 'data-id="' + t.id + '" data-to="Closed"') + SA.btn('Reopen', 'tk-quick', 'data-id="' + t.id + '" data-to="Open"', 'alt') : SA.btn('Reopen', 'tk-quick', 'data-id="' + t.id + '" data-to="Open"', 'alt')) + '</div>'};
};
SA.act['ticket-view'] = el => SA.openFn(() => SA.ticketDetail(el.dataset.id));
SA.forms.tkreply = (f, form) => {
  const t = SA.ticket(String(f.get('id'))), text = String(f.get('text') || '').trim(), type = String(f.get('type')); if (!t) return;
  if (text.length < 3) return SA.err(form, 'Write a message (at least 3 characters).');
  SA.tkMsg(t, type, type === 'requester' ? t.requesterId : SA.ACTOR, text);
  if (type === 'agent' && t.status === 'Open') t.status = 'In Progress';
  if (type === 'agent' && !t.assigneeId) t.assigneeId = SA.ACTOR;
  if (type === 'requester' && t.status === 'Awaiting School') t.status = 'In Progress';
  SA.save('tickets'); SA.audit('Support', type === 'note' ? 'Internal note added' : type === 'agent' ? 'Ticket reply sent' : 'School reply logged', t.id + ': ' + (type === 'note' ? 'internal note added.' : type === 'agent' ? 'reply sent to ' + SA.un(t.requesterId, t.requesterName) + '.' : 'school reply logged.'), {school: t.schoolId, target: t.id});
  SA.done(type === 'note' ? 'Note added' : 'Message posted');
};
SA.forms.tkupdate = (f, form) => {
  const t = SA.ticket(String(f.get('id'))); if (!t) return;
  const n = {status: String(f.get('status')), priority: String(f.get('priority')), assigneeId: String(f.get('assignee')) || null}, ch = [];
  if (n.status !== t.status) ch.push({field: 'Status', from: t.status, to: n.status});
  if (n.priority !== t.priority) ch.push({field: 'Priority', from: t.priority, to: n.priority});
  if ((n.assigneeId || null) !== (t.assigneeId || null)) ch.push({field: 'Assignee', from: SA.un(t.assigneeId, 'Unassigned'), to: SA.un(n.assigneeId, 'Unassigned')});
  if (!ch.length) return SA.err(form, 'Nothing has changed.');
  Object.assign(t, n); SA.tkMsg(t, 'system', '', ch.map(c => c.field + ': ' + c.from + ' → ' + c.to).join(' · ')); SA.save('tickets');
  SA.audit('Support', ch.some(c => c.field === 'Status') ? 'Ticket status changed' : 'Ticket updated', t.id + ' updated (' + ch.map(c => c.field).join(', ') + ').', {school: t.schoolId, target: t.id, changes: ch});
  SA.done('Ticket updated');
};
SA.act['tk-quick'] = el => {
  const t = SA.ticket(el.dataset.id), to = el.dataset.to; if (!t) return;
  SA.confirm({title: (to === 'Resolved' ? 'Resolve ' : to === 'Closed' ? 'Close ' : 'Reopen ') + t.id + '?', msg: to === 'Closed' ? 'A closed ticket is archived. The school can raise a new ticket if the issue returns.' : to === 'Resolved' ? 'Marks the issue as resolved and notifies the requester (simulated).' : 'The ticket returns to Open.', label: to === 'Open' ? 'Reopen' : to === 'Closed' ? 'Close ticket' : 'Resolve', cb: () => {
    const from = t.status; t.status = to; SA.tkMsg(t, 'system', '', 'Status: ' + from + ' → ' + to); SA.save('tickets');
    SA.audit('Support', 'Ticket status changed', t.id + ' marked ' + to + '.', {school: t.schoolId, target: t.id, changes: [{field: 'Status', from, to}]}); SA.done(t.id + ' ' + to.toLowerCase());
  }});
};
SA.act['tk-escalate'] = el => {
  const t = SA.ticket(el.dataset.id); if (!t) return; const next = t.escalation === 'None' ? 'L2' : t.escalation === 'L2' ? 'L3' : null;
  if (!next) { toast(t.id + ' is already at the highest level (L3).'); return; }
  SA.confirm({title: 'Escalate ' + t.id + ' to ' + next + '?', msg: next === 'L2' ? 'L2 hands the ticket to the platform operations lead for review.' : 'L3 flags the ticket for senior management attention.', label: 'Escalate', cb: () => {
    const from = t.escalation; t.escalation = next; if (next === 'L2' && SA.agents().some(u => u.role === 'Super Admin')) t.assigneeId = SA.agents().find(u => u.role === 'Super Admin' && u.id !== SA.ACTOR)?.id || t.assigneeId;
    SA.tkMsg(t, 'system', '', 'Escalated ' + from + ' → ' + next); SA.save('tickets');
    SA.audit('Support', 'Ticket escalated', t.id + ' escalated to ' + next + '.', {school: t.schoolId, target: t.id, status: 'Warning', changes: [{field: 'Escalation', from, to: next}]}); SA.done(t.id + ' escalated to ' + next);
  }});
};
SA.act['ticket-new'] = () => SA.openFn(() => {
  const f = SA.fld, agents = SA.d.users.filter(u => u.scope === 'Platform' && u.status === 'Active');
  return {title: 'Create support ticket', eyebrow: 'Support & Helpdesk', wide: true, html: SA.form('ticket',
    f('School', 'schoolId', '', {type: 'select', opts: SA.schoolOpts('Select a school…'), req: true}) + f('Requester', 'requesterId', '', {type: 'select', opts: [['', 'Select a requester…']].concat(SA.d.users.filter(u => u.scope === 'School').map(u => [u.id, u.name + ' · ' + SA.sn(u.schoolId)])), req: true}) +
    f('Subject', 'subject', '', {req: true, full: true}) + f('Description', 'description', '', {type: 'textarea', rows: 4, full: true, req: true}) +
    f('Category', 'category', 'Technical Issue', {type: 'select', opts: SA_TICKET_CATS}) + f('Priority', 'priority', 'Medium', {type: 'select', opts: SA_PRIORITIES}) + f('Assign to', 'assignee', '', {type: 'select', opts: [['', 'Unassigned']].concat(agents.map(u => [u.id, u.name]))}) +
    '<div class="sa-f" style="align-content:end"><button type="button" class="btn alt" data-sa="tk-ai">Suggest category and priority (AI, simulated)</button></div>', 'Create ticket')};
});
SA.classify = text => {
  const t = text.toLowerCase();
  const category = /invoice|billing|plan|subscription|renew|refund|suspend/.test(t) ? 'Billing & Subscription' : /login|log in|locked|password|otp|access|account|sign in/.test(t) ? 'Account & Access' : /report|export|data|download/.test(t) ? 'Data & Reports' : /sms|email|biometric|gateway|api|webhook|sync|payment/.test(t) ? 'Integration' : /training|guide|how to|walkthrough|rollover|onboard/.test(t) ? 'Training & Onboarding' : /feature|would like|request|suggest/.test(t) ? 'Feature Request' : 'Technical Issue';
  const priority = /breach|data loss|outage|all schools|security/.test(t) ? 'Critical' : /cannot|can't|failing|failed|down|urgent|locked|not working|not receiving/.test(t) ? 'High' : /feature|request|how to|question|guide|would like/.test(t) ? 'Low' : 'Medium';
  return {category, priority};
};
SA.act['tk-ai'] = el => { const form = el.form, txt = form.elements.subject.value + ' ' + form.elements.description.value; if (txt.trim().length < 6) { toast('Enter a subject or description first.'); return; } const r = SA.classify(txt); form.elements.category.value = r.category; form.elements.priority.value = r.priority; toast('AI suggestion: ' + r.category + ', ' + r.priority + ' priority'); };
SA.forms.ticket = (f, form) => {
  const g = k => String(f.get(k) || '').trim(), s = SA.school(g('schoolId')), u = SA.user(g('requesterId'));
  if (!s) return SA.err(form, 'Select the school.');
  if (!u || u.scope !== 'School') return SA.err(form, 'Select a requester.');
  if (u.schoolId !== s.id) return SA.err(form, u.name + ' belongs to ' + SA.sn(u.schoolId) + ', not ' + s.name + '. Choose a matching requester.');
  if (g('subject').length < 5) return SA.err(form, 'Enter a subject (at least 5 characters).');
  if (g('description').length < 10) return SA.err(form, 'Describe the issue (at least 10 characters).');
  const n = SA.d.tickets.reduce((m, t) => Math.max(m, parseInt(t.id.split('-')[1], 10) || 0), 1000) + 1, id = 'TKT-' + n, as = g('assignee') || null;
  const t = {id, subject: g('subject'), category: g('category'), priority: g('priority'), status: as ? 'In Progress' : 'Open', schoolId: s.id, requesterId: u.id, assigneeId: as, escalation: 'None', createdAt: saNow(), updatedAt: saNow(), description: g('description'), thread: [], schoolName: '', requesterName: ''};
  SA.tkMsg(t, 'requester', u.id, g('description')); SA.d.tickets.unshift(t); SA.save('tickets');
  SA.audit('Support', 'Ticket created', id + ' created for ' + s.name + ' (' + t.priority + ', ' + t.category + ').', {school: s.id, target: id});
  SA.ui.modalFn = null; SA.ui.f.tickets = {q: id}; SA.ui.tab['Support & Helpdesk'] = 'tickets'; SA.done('Ticket ' + id + ' created');
};
SA.escTab = () => {
  const r = SA.d.tickets.filter(t => t.escalation !== 'None').sort((a, b) => (SA.tkOpen(b) - SA.tkOpen(a)) || b.escalation.localeCompare(a.escalation));
  return SA.head('Escalations', 'Tickets raised to L2 (operations lead) or L3 (senior management). Open the ticket to escalate further.') + SA.table(['Ticket', 'School', 'Level', 'Priority', 'Status', 'Owner', 'Updated'], r.map(t => '<tr data-sa="ticket-view" data-id="' + t.id + '"><td><b>' + saE(t.id) + '</b><small>' + saE(t.subject) + '</small></td><td>' + saE(SA.sn(t.schoolId, t.schoolName)) + '</td><td>' + SA.tag(t.escalation) + '</td><td>' + SA.tag(t.priority) + '</td><td>' + SA.tag(t.status) + '</td><td>' + saE(SA.un(t.assigneeId, 'Unassigned')) + '</td><td>' + saAgo(t.updatedAt) + '</td></tr>'), 'No escalated tickets.');
};
SA.kbTab = () => SA.head('Knowledge base', 'Help articles used by support staff and shared with schools.', SA.btn('+ New article', 'kb-add')) + '<div class="sa-toolbar">' + SA.search('kb', 'Search articles…') + SA.select('kb', 'category', 'All categories', SA_TICKET_CATS) + SA.select('kb', 'status', 'All statuses', ['Published', 'Draft']) + '</div><div id="saList" data-list="kb">' + SA.lists.kb() + '</div>';
SA.lists.kb = () => {
  const q = SA.f('kb', 'q').toLowerCase(), c = SA.f('kb', 'category'), st = SA.f('kb', 'status');
  const r = SA.d.kb.filter(a => (!c || a.category === c) && (!st || a.status === st) && (!q || (a.title + ' ' + a.body).toLowerCase().includes(q)));
  return '<p class="sa-count">' + r.length + ' articles</p>' + SA.table(['Article', 'Category', 'Status', '#Views', 'Updated', ''], r.map(a => '<tr data-sa="kb-view" data-id="' + a.id + '"><td><b>' + saE(a.title) + '</b><small>' + saE(a.body.length > 90 ? a.body.slice(0, 88) + '…' : a.body) + '</small></td><td>' + saE(a.category) + '</td><td>' + SA.tag(a.status) + '</td><td class="num">' + a.views + '</td><td>' + saFmtD(a.updated) + '</td><td><div class="sa-rowact">' + SA.btn('Edit', 'kb-edit', 'data-id="' + a.id + '"', 'sm alt') + SA.btn('Delete', 'kb-delete', 'data-id="' + a.id + '"', 'sm alt') + '</div></td></tr>'), 'No articles match the current search or filters.');
};
SA.act['kb-view'] = el => { const a = SA.d.kb.find(x => x.id === el.dataset.id); if (a && a.status === 'Published') { a.views++; SA.save('kb'); } SA.openFn(() => { const x = SA.d.kb.find(k => k.id === el.dataset.id); return x ? {title: x.title, eyebrow: x.category + ' · ' + x.status, html: '<p style="margin-top:0;white-space:pre-wrap">' + saE(x.body) + '</p><p class="muted">Updated ' + saFmtD(x.updated) + ' · ' + x.views + ' views</p><div class="sa-footact">' + SA.btn('Edit article', 'kb-edit', 'data-id="' + x.id + '"', 'alt') + '</div>'} : {title: 'Article not found', html: ''}; }); };
SA.kbForm = id => { const a = id ? SA.d.kb.find(x => x.id === id) : null, v = a || {}; return SA.form('kb', SA.fld('Title', 'title', v.title, {req: true, full: true}) + SA.fld('Category', 'category', v.category || SA_TICKET_CATS[0], {type: 'select', opts: SA_TICKET_CATS}) + SA.fld('Status', 'status', v.status || 'Draft', {type: 'select', opts: ['Published', 'Draft']}) + SA.fld('Article text', 'body', v.body, {type: 'textarea', rows: 7, full: true, req: true}), a ? 'Save article' : 'Add article', '<input type="hidden" name="id" value="' + saE(id || '') + '">'); };
SA.act['kb-add'] = () => SA.openFn(() => ({title: 'New article', eyebrow: 'Knowledge base', html: SA.kbForm('')}));
SA.act['kb-edit'] = el => SA.openFn(() => ({title: 'Edit article', eyebrow: 'Knowledge base', html: SA.kbForm(el.dataset.id)}));
SA.forms.kb = (f, form) => {
  const id = String(f.get('id') || ''), g = k => String(f.get(k) || '').trim(), old = SA.d.kb.find(x => x.id === id);
  const v = {title: g('title'), category: g('category'), status: g('status'), body: g('body')};
  if (v.title.length < 5) return SA.err(form, 'Enter a title (at least 5 characters).');
  if (v.body.length < 20) return SA.err(form, 'The article text needs at least 20 characters.');
  if (SA.d.kb.some(a => a.id !== id && a.title.toLowerCase() === v.title.toLowerCase())) return SA.err(form, 'An article with this title already exists.');
  if (old) Object.assign(old, v, {updated: today}); else SA.d.kb.unshift(Object.assign({id: saNext('KB', SA.d.kb), views: 0, updated: today}, v));
  SA.save('kb'); SA.audit('Support', old ? 'Article updated' : 'Article created', 'Knowledge base article "' + v.title + '" ' + (old ? 'updated' : 'created') + ' (' + v.status + ').', {target: v.title});
  SA.ui.modalFn = null; SA.done(old ? 'Article updated' : 'Article added');
};
SA.act['kb-delete'] = el => { const a = SA.d.kb.find(x => x.id === el.dataset.id); if (!a) return; SA.confirm({title: 'Delete "' + a.title + '"?', msg: 'The article is permanently removed from the knowledge base.', label: 'Delete article', tone: 'bad', cb: () => { SA.d.kb = SA.d.kb.filter(x => x.id !== a.id); SA.save('kb'); SA.audit('Support', 'Article deleted', 'Knowledge base article "' + a.title + '" deleted.', {target: a.title, status: 'Warning'}); SA.done('Article deleted'); }}); };
SA.annTab = () => SA.head('Platform announcements', 'Messages to schools about maintenance, releases and notices.', SA.btn('+ New announcement', 'ann-add')) + '<div class="sa-cardgrid">' + (SA.d.announcements.map(a => '<div class="card sa-card"><h2>' + saE(a.title) + '</h2><div class="sa-chips">' + SA.tag(a.status) + SA.tag(a.type, 'mute') + '</div><p class="muted" style="margin:0 0 8px">' + saE(a.body) + '</p><small class="muted">To: ' + saE(a.audience) + '<br>' + (a.status === 'Scheduled' ? 'Goes out ' : 'Dated ') + saFmtD(a.date) + ' · ' + saE(a.author) + '</small><div class="sa-rowact" style="justify-content:flex-start;margin-top:10px">' + (a.status !== 'Published' && a.status !== 'Archived' ? SA.btn('Publish now', 'ann-set', 'data-id="' + a.id + '" data-to="Published"', 'sm') : '') + (a.status !== 'Archived' ? SA.btn('Archive', 'ann-set', 'data-id="' + a.id + '" data-to="Archived"', 'sm alt') : '') + SA.btn('Delete', 'ann-delete', 'data-id="' + a.id + '"', 'sm alt') + '</div></div>').join('') || '<div class="empty">No announcements yet.</div>') + '</div>';
SA.act['ann-add'] = () => SA.openFn(() => ({title: 'New announcement', eyebrow: 'Support & Helpdesk', html: SA.form('ann', SA.fld('Title', 'title', '', {req: true, full: true}) + SA.fld('Type', 'type', 'Notice', {type: 'select', opts: ['Notice', 'Maintenance', 'Release']}) + SA.fld('Audience', 'audience', 'All schools', {type: 'select', opts: ['All schools', 'Schools with subscriptions expiring within 60 days'].concat(SA.d.schools.map(s => s.name))}) + SA.fld('Send', 'status', 'Published', {type: 'select', opts: [['Published', 'Publish now'], ['Scheduled', 'Schedule for a date']]}) + SA.fld('Date', 'date', today, {type: 'date'}) + SA.fld('Message', 'body', '', {type: 'textarea', rows: 4, full: true, req: true}), 'Create announcement')}));
SA.forms.ann = (f, form) => {
  const g = k => String(f.get(k) || '').trim(), v = {title: g('title'), type: g('type'), audience: g('audience'), status: g('status'), date: g('date') || today, body: g('body')};
  if (v.title.length < 5) return SA.err(form, 'Enter a title (at least 5 characters).');
  if (v.body.length < 10) return SA.err(form, 'The message needs at least 10 characters.');
  if (v.status === 'Scheduled' && v.date <= today) return SA.err(form, 'Choose a future date to schedule the announcement.');
  if (v.status === 'Published') v.date = today;
  SA.d.announcements.unshift(Object.assign({id: saNext('ANN', SA.d.announcements), author: SA.actor().name}, v)); SA.save('announcements');
  SA.audit('Support', v.status === 'Published' ? 'Announcement published' : 'Announcement scheduled', '"' + v.title + '" ' + (v.status === 'Published' ? 'published to ' : 'scheduled for ') + v.audience + '.', {target: v.title});
  SA.ui.modalFn = null; SA.done(v.status === 'Published' ? 'Announcement published' : 'Announcement scheduled');
};
SA.act['ann-set'] = el => { const a = SA.d.announcements.find(x => x.id === el.dataset.id); if (!a) return; const to = el.dataset.to, from = a.status; a.status = to; if (to === 'Published') a.date = today; SA.save('announcements'); SA.audit('Support', 'Announcement ' + to.toLowerCase(), '"' + a.title + '" ' + to.toLowerCase() + '.', {target: a.title, changes: [{field: 'Status', from, to}]}); SA.done('Announcement ' + to.toLowerCase()); };
SA.act['ann-delete'] = el => { const a = SA.d.announcements.find(x => x.id === el.dataset.id); if (!a) return; SA.confirm({title: 'Delete this announcement?', msg: '"' + saE(a.title) + '" is permanently removed.', label: 'Delete', tone: 'bad', cb: () => { SA.d.announcements = SA.d.announcements.filter(x => x.id !== a.id); SA.save('announcements'); SA.audit('Support', 'Announcement deleted', '"' + a.title + '" deleted.', {target: a.title, status: 'Warning'}); SA.done('Announcement deleted'); }}); };
