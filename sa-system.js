// Super Admin panel - Global Settings, System Administration, Audit & Security.
// Depends on sa-core.js. Settings persist to localStorage; every change writes an audit entry.

SA.inline = (name, fields, submit) => '<form class="inline-form" data-sa-form="' + name + '" novalidate><p class="sa-err" role="alert" hidden style="grid-column:1/-1;margin:0;padding:9px 12px;border-radius:10px;background:#fee2e2;color:#7f1d1d;font-size:13px"></p>' + fields + '<div style="grid-column:1/-1;display:flex;justify-content:flex-end"><button class="btn">' + saE(submit) + '</button></div></form>';
SA.diff = (list, a, b, labels) => { Object.keys(labels).forEach(k => { if (String(a[k]) !== String(b[k])) list.push({field: labels[k], from: String(a[k]), to: String(b[k])}); }); return list; };

// =====================================================================
// Global Settings
// =====================================================================
SA.tabs['Global Settings'] = ['regional', 'academic', 'boards', 'features', 'fields'];
SA.views['Global Settings'] = () => {
  const g = SA.d.gs, tab = SA.curTab('Global Settings'), f = SA.fld;
  const tabs = SA.tabsHtml('Global Settings', [['regional', 'Regional'], ['academic', 'Academic Defaults'], ['boards', 'Board Configuration'], ['features', 'Feature Switches'], ['fields', 'Custom Fields']]);
  let body = '';
  if (tab === 'regional') body = SA.head('Regional settings', 'Defaults applied to every school unless the school overrides them.') + '<div class="card sa-card">' + SA.inline('gsreg',
    f('Country', 'country', g.regional.country, {req: true}) + f('Time zone', 'timezone', g.regional.timezone, {type: 'select', opts: ['Asia/Kolkata (UTC+05:30)', 'Asia/Dubai (UTC+04:00)', 'Asia/Singapore (UTC+08:00)', 'Europe/London (UTC+00:00)']}) +
    f('Language', 'language', g.regional.language, {type: 'select', opts: ['English (India)', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Bengali']}) + f('Date format', 'dateFormat', g.regional.dateFormat, {type: 'select', opts: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']}) +
    f('Currency', 'currency', g.regional.currency, {type: 'select', opts: ['INR (₹)', 'USD ($)', 'AED (د.إ)', 'SGD (S$)']}) + f('Number format', 'numberFormat', g.regional.numberFormat, {type: 'select', opts: ['Indian (12,34,567)', 'International (1,234,567)']}) +
    f('Week starts on', 'weekStart', g.regional.weekStart, {type: 'select', opts: ['Monday', 'Sunday', 'Saturday']}), 'Save regional settings') + '</div>';
  else if (tab === 'academic') body = SA.head('Academic defaults', 'Starting values used when a new school or academic year is created.') + '<div class="card sa-card">' + SA.inline('gsacad',
    f('Academic year starts in', 'yearStart', g.academic.yearStart, {type: 'select', opts: ['January', 'April', 'June', 'July', 'August']}) + f('Term structure', 'terms', g.academic.terms, {type: 'select', opts: ['2 terms (semesters)', '3 terms (trimesters)', '4 quarters']}) +
    f('Grading scale', 'gradingScale', g.academic.gradingScale, {type: 'select', opts: ['Percentage with letter grades', '10-point CGPA', '9-point scale (A1 to E)']}) + f('Minimum attendance (%)', 'attendanceThreshold', g.academic.attendanceThreshold, {type: 'number', req: true, attrs: 'min="50" max="100"'}) +
    f('Pass mark (%)', 'passMark', g.academic.passMark, {type: 'number', req: true, attrs: 'min="1" max="100"'}) + f('Working days', 'workingDays', g.academic.workingDays, {type: 'select', opts: ['Monday to Friday', 'Monday to Saturday', 'Sunday to Thursday']}) +
    f('Periods per day', 'periodsPerDay', g.academic.periodsPerDay, {type: 'number', req: true, attrs: 'min="4" max="12"'}), 'Save academic defaults') + '</div>';
  else if (tab === 'boards') body = SA.head('Board configuration', 'Education boards schools can be registered under.', SA.btn('+ Add board', 'board-add')) + SA.table(['Board', 'Full name', 'Grading', '#Schools', 'Enabled', ''], g.boards.map(b => '<tr><td><b>' + saE(b.name) + '</b></td><td>' + saE(b.fullName) + '</td><td>' + saE(b.grading) + '</td><td class="num">' + SA.d.schools.filter(s => s.board === b.name).length + '</td><td><label class="sa-switch"><input type="checkbox" data-sa-change="board-toggle" data-id="' + b.id + '"' + (b.enabled ? ' checked' : '') + '><i></i></label></td><td><div class="sa-rowact">' + SA.btn('Edit', 'board-edit', 'data-id="' + b.id + '"', 'sm alt') + SA.btn('Delete', 'board-delete', 'data-id="' + b.id + '"', 'sm alt') + '</div></td></tr>'));
  else if (tab === 'features') body = SA.head('Feature switches', 'Turn platform features on or off for all schools. Changes apply immediately.') + '<div class="card sa-card">' + g.features.map(x => '<div class="sa-setrow"><div><b>' + saE(x.label) + '</b><p>' + saE(x.desc) + '</p></div><label class="sa-switch"><input type="checkbox" data-sa-change="feature-toggle" data-key="' + x.key + '"' + (x.on ? ' checked' : '') + '><i></i><span>' + (x.on ? 'On' : 'Off') + '</span></label></div>').join('') + '</div>';
  else body = SA.head('Custom fields', 'Extra fields added to student, staff and school records.', SA.btn('+ Add custom field', 'field-add')) + SA.table(['Entity', 'Field label', 'Type', 'Required', ''], g.customFields.map(c => '<tr><td>' + saE(c.entity) + '</td><td><b>' + saE(c.label) + '</b></td><td>' + saE(c.type) + '</td><td>' + (c.required ? SA.tag('Required', 'warn') : SA.tag('Optional', 'mute')) + '</td><td><div class="sa-rowact">' + SA.btn('Delete', 'field-delete', 'data-id="' + c.id + '"', 'sm alt') + '</div></td></tr>'), 'No custom fields defined.');
  return SA.kpis([[g.regional.country, 'Country', g.regional.timezone], [g.regional.currency, 'Currency', g.regional.dateFormat], [g.boards.filter(b => b.enabled).length + ' / ' + g.boards.length, 'Boards enabled', 'Available to schools'], [g.features.filter(x => x.on).length + ' / ' + g.features.length, 'Features on', 'Platform-wide'], [g.customFields.length, 'Custom fields', 'Across records']]) + tabs + body;
};
SA.forms.gsreg = (f, form) => {
  const n = {}; Object.keys(SA.d.gs.regional).forEach(k => { n[k] = String(f.get(k) || '').trim(); });
  if (n.country.length < 2) return SA.err(form, 'Enter the country.');
  const ch = SA.diff([], SA.d.gs.regional, n, {country: 'Country', timezone: 'Time zone', language: 'Language', dateFormat: 'Date format', currency: 'Currency', numberFormat: 'Number format', weekStart: 'Week start'});
  SA.d.gs.regional = n; SA.save('gs');
  SA.audit('Settings', 'Regional settings changed', ch.length ? 'Regional settings updated: ' + ch.map(c => c.field).join(', ') + '.' : 'Regional settings saved with no changes.', {target: 'regional', changes: ch.length ? ch : null});
  SA.done(ch.length ? 'Regional settings saved' : 'No changes to save');
};
SA.forms.gsacad = (f, form) => {
  const a = SA.d.gs.academic, n = {yearStart: String(f.get('yearStart')), terms: String(f.get('terms')), gradingScale: String(f.get('gradingScale')), attendanceThreshold: parseInt(f.get('attendanceThreshold'), 10), passMark: parseInt(f.get('passMark'), 10), workingDays: String(f.get('workingDays')), periodsPerDay: parseInt(f.get('periodsPerDay'), 10)};
  if (!(n.attendanceThreshold >= 50 && n.attendanceThreshold <= 100)) return SA.err(form, 'Minimum attendance must be between 50 and 100.');
  if (!(n.passMark >= 1 && n.passMark <= 100)) return SA.err(form, 'Pass mark must be between 1 and 100.');
  if (!(n.periodsPerDay >= 4 && n.periodsPerDay <= 12)) return SA.err(form, 'Periods per day must be between 4 and 12.');
  const ch = SA.diff([], a, n, {yearStart: 'Year start', terms: 'Terms', gradingScale: 'Grading scale', attendanceThreshold: 'Minimum attendance', passMark: 'Pass mark', workingDays: 'Working days', periodsPerDay: 'Periods per day'});
  SA.d.gs.academic = n; SA.save('gs');
  SA.audit('Settings', 'Academic defaults changed', ch.length ? 'Academic defaults updated: ' + ch.map(c => c.field).join(', ') + '.' : 'Academic defaults saved with no changes.', {target: 'academic', changes: ch.length ? ch : null});
  SA.done(ch.length ? 'Academic defaults saved' : 'No changes to save');
};
SA.chg['feature-toggle'] = el => {
  const x = SA.d.gs.features.find(k => k.key === el.dataset.key); if (!x) return;
  x.on = el.checked; SA.save('gs');
  SA.audit('Settings', 'Feature switch changed', 'Feature switch "' + x.label + '" turned ' + (x.on ? 'on' : 'off') + ' platform-wide.', {target: x.key, status: x.on ? 'Success' : 'Warning', changes: [{field: x.label, from: x.on ? 'Off' : 'On', to: x.on ? 'On' : 'Off'}]});
  SA.done(x.label + ' ' + (x.on ? 'enabled' : 'disabled'));
};
SA.boardForm = id => { const b = id ? SA.d.gs.boards.find(x => x.id === id) : null, v = b || {}; return SA.form('board', SA.fld('Short name', 'name', v.name, {req: true}) + SA.fld('Grading scheme', 'grading', v.grading, {req: true}) + SA.fld('Full name', 'fullName', v.fullName, {req: true, full: true}) + SA.fld('Available to schools', 'enabled', b ? b.enabled : true, {type: 'checkbox'}), b ? 'Save board' : 'Add board', '<input type="hidden" name="id" value="' + saE(id || '') + '">'); };
SA.act['board-add'] = () => SA.openFn(() => ({title: 'Add board', eyebrow: 'Global Settings', html: SA.boardForm('')}));
SA.act['board-edit'] = el => SA.openFn(() => ({title: 'Edit board', eyebrow: 'Global Settings', html: SA.boardForm(el.dataset.id)}));
SA.forms.board = (f, form) => {
  const id = String(f.get('id') || ''), B = SA.d.gs.boards, g = k => String(f.get(k) || '').trim(), old = B.find(b => b.id === id);
  const v = {name: g('name'), fullName: g('fullName'), grading: g('grading'), enabled: f.get('enabled') === 'on'};
  if (v.name.length < 2 || v.fullName.length < 3 || v.grading.length < 2) return SA.err(form, 'Enter the board name, full name and grading scheme.');
  if (B.some(b => b.id !== id && b.name.toLowerCase() === v.name.toLowerCase())) return SA.err(form, 'A board with this name already exists.');
  if (old) { if (old.name !== v.name) SA.d.schools.forEach(s => { if (s.board === old.name) s.board = v.name; }); Object.assign(old, v); SA.save('schools'); }
  else B.push(Object.assign({id: 'BRD-' + (B.length + 10)}, v));
  SA.save('gs'); SA.audit('Settings', old ? 'Board updated' : 'Board added', 'Board ' + v.name + (old ? ' updated.' : ' added.'), {target: v.name});
  SA.ui.modalFn = null; SA.done(old ? 'Board updated' : 'Board added');
};
SA.chg['board-toggle'] = el => {
  const b = SA.d.gs.boards.find(x => x.id === el.dataset.id); if (!b) return;
  b.enabled = el.checked; SA.save('gs');
  SA.audit('Settings', 'Board availability changed', b.name + ' ' + (b.enabled ? 'enabled' : 'disabled') + ' for new schools.', {target: b.name, changes: [{field: 'Enabled', from: b.enabled ? 'No' : 'Yes', to: b.enabled ? 'Yes' : 'No'}]});
  SA.done(b.name + (b.enabled ? ' enabled' : ' disabled'));
};
SA.act['board-delete'] = el => {
  const b = SA.d.gs.boards.find(x => x.id === el.dataset.id); if (!b) return;
  const n = SA.d.schools.filter(s => s.board === b.name).length;
  if (n) { toast(n + ' school(s) use ' + b.name + '. Disable it instead.'); return; }
  SA.confirm({title: 'Delete ' + b.name + '?', msg: 'No school uses this board. It is removed from the list.', label: 'Delete board', tone: 'bad', cb: () => { SA.d.gs.boards = SA.d.gs.boards.filter(x => x.id !== b.id); SA.save('gs'); SA.audit('Settings', 'Board deleted', 'Board ' + b.name + ' removed.', {target: b.name, status: 'Warning'}); SA.done('Board deleted'); }});
};
SA.act['field-add'] = () => SA.openFn(() => ({title: 'Add custom field', eyebrow: 'Global Settings', html: SA.form('field', SA.fld('Entity', 'entity', 'Student', {type: 'select', opts: ['Student', 'Staff', 'School']}) + SA.fld('Field type', 'type', 'Text', {type: 'select', opts: ['Text', 'Number', 'Date', 'Dropdown', 'Yes / No']}) + SA.fld('Field label', 'label', '', {req: true, full: true}) + SA.fld('Required', 'required', false, {type: 'checkbox'}), 'Add field')}));
SA.forms.field = (f, form) => {
  const v = {entity: String(f.get('entity')), type: String(f.get('type')), label: String(f.get('label') || '').trim(), required: f.get('required') === 'on'};
  if (v.label.length < 3) return SA.err(form, 'Enter a field label (at least 3 characters).');
  if (SA.d.gs.customFields.some(c => c.entity === v.entity && c.label.toLowerCase() === v.label.toLowerCase())) return SA.err(form, 'This entity already has a field with that label.');
  SA.d.gs.customFields.push(Object.assign({id: 'CF-' + (SA.d.gs.customFields.length + 10)}, v)); SA.save('gs');
  SA.audit('Settings', 'Custom field added', v.entity + ' field "' + v.label + '" added.', {target: v.label});
  SA.ui.modalFn = null; SA.done('Custom field added');
};
SA.act['field-delete'] = el => {
  const c = SA.d.gs.customFields.find(x => x.id === el.dataset.id); if (!c) return;
  SA.confirm({title: 'Delete "' + c.label + '"?', msg: 'The field is removed from ' + saE(c.entity.toLowerCase()) + ' forms. Values already saved by schools are kept but hidden.', label: 'Delete field', tone: 'bad', cb: () => { SA.d.gs.customFields = SA.d.gs.customFields.filter(x => x.id !== c.id); SA.save('gs'); SA.audit('Settings', 'Custom field deleted', c.entity + ' field "' + c.label + '" removed.', {target: c.label, status: 'Warning'}); SA.done('Custom field deleted'); }});
};

// =====================================================================
// System Administration
// =====================================================================
SA.tabs['System Administration'] = ['backup', 'errors', 'updates', 'cache', 'queues', 'settings'];
SA.views['System Administration'] = () => {
  const d = SA.d, tab = SA.curTab('System Administration'), openErr = d.errors.filter(e => e.status === 'Open').length, avail = d.updates.filter(u => u.status === 'Available').length;
  const last = d.backups.find(b => b.status === 'Completed');
  const pending = d.queues.reduce((a, q) => a + q.pending, 0), failed = d.queues.reduce((a, q) => a + q.failed, 0);
  let body = '';
  if (tab === 'errors') body = SA.errorsTab();
  else if (tab === 'updates') body = SA.head('Platform updates', 'Installed version ' + d.sys.version + '. Updates are applied with a simulated install.') + SA.table(['Version', 'Released', 'Type', 'Notes', 'Status', ''], d.updates.map(u => '<tr><td><b>' + saE(u.version) + '</b></td><td>' + saFmtD(u.date) + '</td><td>' + saE(u.type) + '</td><td>' + saE(u.notes) + '</td><td>' + SA.tag(u.status) + '</td><td><div class="sa-rowact">' + (u.status === 'Available' ? SA.btn('Install now', 'update-install', 'data-id="' + u.id + '"', 'sm') : '') + '</div></td></tr>'));
  else if (tab === 'cache') body = SA.head('Cache management', 'Clearing a cache is safe; it is rebuilt on demand.', SA.btn('Clear all caches', 'cache-clear', 'data-id="all"', 'bad')) + SA.table(['Cache', '#Size (MB)', '#Items', 'TTL', 'Last cleared', ''], d.cache.map(c => '<tr><td><b>' + saE(c.name) + '</b></td><td class="num">' + c.size + '</td><td class="num">' + saNum(c.items) + '</td><td>' + saE(c.ttl) + '</td><td>' + saAgo(c.cleared) + '</td><td><div class="sa-rowact">' + SA.btn('Clear', 'cache-clear', 'data-id="' + c.id + '"', 'sm alt') + '</div></td></tr>'));
  else if (tab === 'queues') body = SA.head('Background queues', 'Jobs processed in the background. Pause, resume or retry failed jobs.') + SA.table(['Queue', '#Pending', '#Processing', '#Failed', '#Workers', 'Status', ''], d.queues.map(q => '<tr><td><b>' + saE(q.name) + '</b><small>' + q.rate + ' jobs/min</small></td><td class="num">' + q.pending + '</td><td class="num">' + q.processing + '</td><td class="num">' + (q.failed ? '<b class="over">' + q.failed + '</b>' : 0) + '</td><td class="num">' + q.workers + '</td><td>' + SA.tag(q.status) + '</td><td><div class="sa-rowact">' + SA.btn(q.status === 'Running' ? 'Pause' : 'Resume', 'queue-toggle', 'data-id="' + q.id + '"', 'sm alt') + (q.failed ? SA.btn('Retry failed', 'queue-retry', 'data-id="' + q.id + '"', 'sm') + SA.btn('Clear failed', 'queue-clear', 'data-id="' + q.id + '"', 'sm alt') : '') + '</div></td></tr>'));
  else if (tab === 'settings') { const s = d.sys, f = SA.fld; body = SA.head('System settings', 'Platform-wide operating controls. Saved settings persist after refresh.') + '<div class="card sa-card">' + SA.inline('syssettings',
    f('Maintenance mode (show notice to schools)', 'maintenance', s.maintenance, {type: 'checkbox'}) + f('Require two-factor for Super Admins', 'force2FA', s.force2FA, {type: 'checkbox'}) + f('Restrict sign-in to IP allow-list', 'ipAllowlist', s.ipAllowlist, {type: 'checkbox'}) +
    f('Backup schedule', 'backupSchedule', s.backupSchedule, {type: 'select', opts: ['Hourly', 'Daily', 'Weekly']}) + f('Backup time', 'backupTime', s.backupTime, {type: 'time'}) + f('Backup retention (days)', 'retentionDays', s.retentionDays, {type: 'number', attrs: 'min="7" max="365"'}) +
    f('Session timeout (minutes)', 'sessionTimeout', s.sessionTimeout, {type: 'number', attrs: 'min="5" max="240"'}) + f('Max failed sign-ins before lock', 'maxLoginAttempts', s.maxLoginAttempts, {type: 'number', attrs: 'min="3" max="10"'}) + f('Log retention (days)', 'logRetentionDays', s.logRetentionDays, {type: 'number', attrs: 'min="30" max="730"'}), 'Save system settings') + '</div>'; }
  else body = SA.head('Backup and restore', 'Scheduled ' + d.sys.backupSchedule.toLowerCase() + ' at ' + d.sys.backupTime + ' · retained ' + d.sys.retentionDays + ' days.' + (d.sys.lastRestore ? ' Last restore: ' + d.sys.lastRestore.id + ' on ' + saFmtDT(d.sys.lastRestore.time) + '.' : ''), SA.btn('Run backup now', 'backup-run')) + SA.table(['Backup', 'Time', 'Type', '#Size', 'Scope', 'Started by', 'Status', ''], d.backups.map(b => '<tr><td><b>' + saE(b.id) + '</b></td><td>' + saFmtDT(b.time) + '</td><td>' + saE(b.type) + '</td><td class="num">' + saE(b.size) + '</td><td>' + saE(b.scope) + '</td><td>' + saE(b.by) + '</td><td>' + SA.tag(b.status) + '</td><td><div class="sa-rowact">' + (b.status === 'Completed' ? SA.btn('Restore', 'backup-restore', 'data-id="' + b.id + '"', 'sm alt') : '') + (b.status !== 'Running' ? SA.btn('Delete', 'backup-delete', 'data-id="' + b.id + '"', 'sm alt') : '') + '</div></td></tr>'));
  return (d.sys.maintenance ? SA.banner('warn', '<b>Maintenance mode is on.</b> School portals show a maintenance notice (simulated).') : '') + SA.kpis([
    [d.sys.version, 'Platform version', avail ? avail + ' update(s) available' : 'Up to date'], [last ? saAgo(last.time) : 'Never', 'Last good backup', last ? last.size : ''], [openErr, 'Open errors', d.errors.filter(e => e.level === 'Critical' && e.status === 'Open').length + ' critical'], [saNum(pending), 'Queued jobs', failed + ' failed'],
    [d.sys.storageUsedGB + ' GB', 'Storage used', saPct(d.sys.storageUsedGB, d.sys.storageTotalGB) + '% of ' + d.sys.storageTotalGB + ' GB']]) +
    SA.tabsHtml('System Administration', [['backup', 'Backup & Restore'], ['errors', 'Error Logs', openErr || ''], ['updates', 'Updates', avail || ''], ['cache', 'Cache'], ['queues', 'Queues'], ['settings', 'System Settings']]) + body;
};
SA.forms.syssettings = (f, form) => {
  const s = SA.d.sys, n = {maintenance: f.get('maintenance') === 'on', force2FA: f.get('force2FA') === 'on', ipAllowlist: f.get('ipAllowlist') === 'on', backupSchedule: String(f.get('backupSchedule')), backupTime: String(f.get('backupTime') || '02:00'), retentionDays: parseInt(f.get('retentionDays'), 10), sessionTimeout: parseInt(f.get('sessionTimeout'), 10), maxLoginAttempts: parseInt(f.get('maxLoginAttempts'), 10), logRetentionDays: parseInt(f.get('logRetentionDays'), 10)};
  if (!(n.retentionDays >= 7 && n.retentionDays <= 365)) return SA.err(form, 'Backup retention must be 7 to 365 days.');
  if (!(n.sessionTimeout >= 5 && n.sessionTimeout <= 240)) return SA.err(form, 'Session timeout must be 5 to 240 minutes.');
  if (!(n.maxLoginAttempts >= 3 && n.maxLoginAttempts <= 10)) return SA.err(form, 'Failed sign-in limit must be 3 to 10.');
  if (!(n.logRetentionDays >= 30 && n.logRetentionDays <= 730)) return SA.err(form, 'Log retention must be 30 to 730 days.');
  const yn = v => v ? 'On' : 'Off', a = Object.assign({}, s, {maintenance: yn(s.maintenance), force2FA: yn(s.force2FA), ipAllowlist: yn(s.ipAllowlist)}), b = Object.assign({}, n, {maintenance: yn(n.maintenance), force2FA: yn(n.force2FA), ipAllowlist: yn(n.ipAllowlist)});
  const ch = SA.diff([], a, b, {maintenance: 'Maintenance mode', force2FA: 'Two-factor for Super Admins', ipAllowlist: 'IP allow-list', backupSchedule: 'Backup schedule', backupTime: 'Backup time', retentionDays: 'Backup retention', sessionTimeout: 'Session timeout', maxLoginAttempts: 'Failed sign-in limit', logRetentionDays: 'Log retention'});
  Object.assign(s, n); SA.save('sys');
  SA.audit('System', 'System settings changed', ch.length ? 'System settings updated: ' + ch.map(c => c.field).join(', ') + '.' : 'System settings saved with no changes.', {target: 'settings', status: ch.some(c => c.field === 'Maintenance mode') ? 'Warning' : 'Success', changes: ch.length ? ch : null});
  SA.done(ch.length ? 'System settings saved' : 'No changes to save');
};
SA.act['backup-run'] = () => {
  if (SA.d.backups.some(b => b.status === 'Running')) { toast('A backup is already running.'); return; }
  const n = SA.d.backups.reduce((m, b) => Math.max(m, parseInt(b.id.split('-')[1], 10) || 0), 100) + 1, b = {id: 'BKP-0' + n, time: saNow(), type: 'Manual', size: '—', status: 'Running', scope: 'All schools', by: SA.actor().name};
  SA.d.backups.unshift(b); SA.save('backups'); SA.done('Backup started…');
  setTimeout(() => { b.status = 'Completed'; b.size = (2.3 + Math.random() * 0.4).toFixed(1) + ' GB'; SA.save('backups'); SA.audit('System', 'Backup completed', 'Manual backup ' + b.id + ' completed for all schools (' + b.size + ').', {target: b.id}); if (state.panel === 'superadmin') SA.done('Backup ' + b.id + ' completed'); }, 2500);
};
SA.act['backup-restore'] = el => {
  const b = SA.d.backups.find(x => x.id === el.dataset.id); if (!b) return;
  SA.confirm({title: 'Restore ' + b.id + '?', msg: 'Replaces current platform data with the backup taken on <b>' + saFmtDT(b.time) + '</b>. Changes made after that time would be lost. This is a simulation: no data is actually replaced.', label: 'Restore backup', tone: 'bad', cb: () => { SA.d.sys.lastRestore = {id: b.id, time: saNow()}; SA.save('sys'); SA.audit('System', 'Restore initiated', 'Restore started from backup ' + b.id + ' (' + saFmtDT(b.time) + ').', {target: b.id, status: 'Warning'}); SA.done('Restore completed from ' + b.id + ' (simulated)'); }});
};
SA.act['backup-delete'] = el => {
  const b = SA.d.backups.find(x => x.id === el.dataset.id); if (!b) return;
  SA.confirm({title: 'Delete backup ' + b.id + '?', msg: 'The backup file is removed and cannot be restored later.', label: 'Delete backup', tone: 'bad', cb: () => { SA.d.backups = SA.d.backups.filter(x => x.id !== b.id); SA.save('backups'); SA.audit('System', 'Backup deleted', 'Backup ' + b.id + ' deleted.', {target: b.id, status: 'Warning'}); SA.done('Backup deleted'); }});
};
SA.errorsTab = () => SA.head('Error logs', 'Application errors and warnings by service.', SA.btn('Clear resolved', 'err-clear', '', 'alt')) +
  '<div class="sa-toolbar">' + SA.search('errs', 'Search service or message…') + SA.select('errs', 'level', 'All levels', ['Critical', 'Error', 'Warning']) + SA.select('errs', 'status', 'All statuses', ['Open', 'Resolved', 'Ignored']) + '</div><div id="saList" data-list="errs">' + SA.lists.errs() + '</div>';
SA.lists.errs = () => {
  const q = SA.f('errs', 'q').toLowerCase(), lv = SA.f('errs', 'level'), st = SA.f('errs', 'status');
  const r = SA.d.errors.filter(e => (!lv || e.level === lv) && (!st || e.status === st) && (!q || (e.service + ' ' + e.message).toLowerCase().includes(q)));
  return '<p class="sa-count">' + r.length + ' entries</p>' + SA.table(['Time', 'Level', 'Service', 'School', 'Message', 'Status', ''], r.map(e => '<tr><td>' + saFmtDT(e.time) + '</td><td>' + SA.tag(e.level) + '</td><td>' + saE(e.service) + '</td><td>' + saE(e.school ? SA.sn(e.school) : '—') + '</td><td>' + saE(e.message) + '</td><td>' + SA.tag(e.status) + '</td><td><div class="sa-rowact">' + (e.status === 'Open' ? SA.btn('Resolve', 'err-set', 'data-id="' + e.id + '" data-to="Resolved"', 'sm') + SA.btn('Ignore', 'err-set', 'data-id="' + e.id + '" data-to="Ignored"', 'sm alt') : SA.btn('Reopen', 'err-set', 'data-id="' + e.id + '" data-to="Open"', 'sm alt')) + '</div></td></tr>'), 'No errors match the filters.');
};
SA.act['err-set'] = el => { const e = SA.d.errors.find(x => x.id === el.dataset.id); if (!e) return; const from = e.status; e.status = el.dataset.to; SA.save('errors'); SA.audit('System', 'Error log updated', e.id + ' (' + e.service + ') marked ' + e.status + '.', {target: e.id, changes: [{field: 'Status', from, to: e.status}]}); SA.done('Marked ' + e.status.toLowerCase()); };
SA.act['err-clear'] = () => { const n = SA.d.errors.filter(e => e.status !== 'Open').length; if (!n) { toast('No resolved or ignored entries to clear.'); return; } SA.confirm({title: 'Clear ' + n + ' resolved/ignored entries?', msg: 'Open errors are kept.', label: 'Clear entries', tone: 'bad', cb: () => { SA.d.errors = SA.d.errors.filter(e => e.status === 'Open'); SA.save('errors'); SA.audit('System', 'Error logs cleared', n + ' resolved or ignored log entries cleared.', {target: 'errors', status: 'Warning'}); SA.done('Cleared ' + n + ' entries'); }}); };
SA.act['update-install'] = el => {
  const u = SA.d.updates.find(x => x.id === el.dataset.id); if (!u) return;
  SA.confirm({title: 'Install ' + u.version + '?', msg: u.notes + ' The install is simulated and takes a few seconds. A backup is recommended first.', label: 'Install update', cb: () => {
    u.status = 'Installing'; SA.save('updates'); SA.done('Installing ' + u.version + '…');
    setTimeout(() => { const from = SA.d.sys.version; u.status = 'Installed'; SA.d.sys.version = u.version; SA.save('updates'); SA.save('sys'); SA.audit('System', 'Update installed', 'Platform updated from ' + from + ' to ' + u.version + '.', {target: u.version, changes: [{field: 'Platform version', from, to: u.version}]}); if (state.panel === 'superadmin') SA.done('Updated to ' + u.version); }, 2500);
  }});
};
SA.act['cache-clear'] = el => {
  const all = el.dataset.id === 'all', c = SA.d.cache.find(x => x.id === el.dataset.id); if (!all && !c) return;
  SA.confirm({title: all ? 'Clear all caches?' : 'Clear ' + c.name + '?', msg: 'Pages may load slightly slower while the cache is rebuilt.', label: 'Clear', cb: () => {
    const list = all ? SA.d.cache : [c], mb = list.reduce((a, x) => a + x.size, 0); list.forEach(x => { x.size = 0; x.items = 0; x.cleared = saNow(); }); SA.save('cache');
    SA.audit('System', 'Cache cleared', (all ? 'All caches' : c.name) + ' cleared (' + mb + ' MB freed).', {target: all ? 'all' : c.name}); SA.done('Cache cleared (' + mb + ' MB freed)');
  }});
};
SA.act['queue-toggle'] = el => { const q = SA.d.queues.find(x => x.id === el.dataset.id); if (!q) return; q.status = q.status === 'Running' ? 'Paused' : 'Running'; SA.save('queues'); SA.audit('System', 'Queue ' + (q.status === 'Paused' ? 'paused' : 'resumed'), q.name + ' queue ' + q.status.toLowerCase() + '.', {target: q.id, status: q.status === 'Paused' ? 'Warning' : 'Success'}); SA.done(q.name + ' ' + q.status.toLowerCase()); };
SA.act['queue-retry'] = el => { const q = SA.d.queues.find(x => x.id === el.dataset.id); if (!q || !q.failed) return; const n = q.failed; q.pending += n; q.failed = 0; SA.save('queues'); SA.audit('System', 'Failed jobs retried', n + ' failed job(s) re-queued on ' + q.name + '.', {target: q.id}); SA.done(n + ' job(s) re-queued'); };
SA.act['queue-clear'] = el => { const q = SA.d.queues.find(x => x.id === el.dataset.id); if (!q || !q.failed) return; SA.confirm({title: 'Clear ' + q.failed + ' failed job(s)?', msg: 'Failed jobs on ' + saE(q.name) + ' are discarded and will not be retried.', label: 'Clear failed jobs', tone: 'bad', cb: () => { const n = q.failed; q.failed = 0; SA.save('queues'); SA.audit('System', 'Failed jobs cleared', n + ' failed job(s) discarded from ' + q.name + '.', {target: q.id, status: 'Warning'}); SA.done('Failed jobs cleared'); }}); };

// =====================================================================
// Audit & Security
// =====================================================================
SA.tabs['Audit & Security'] = ['overview', 'logs', 'changes', 'logins', 'sessions'];
SA.qGroup['Audit & Security'] = 'audit';
SA.isSec = a => a.category === 'Security' || (a.category === 'Authentication' && a.status !== 'Success') || (a.category === 'Settings' && a.status === 'Warning');
SA.views['Audit & Security'] = () => {
  const d = SA.d, tab = SA.curTab('Audit & Security'), day = Date.now() - 864e5;
  const failed = d.logins.filter(l => l.result !== 'Success' && new Date(l.time) > day).length;
  const body = tab === 'logs' ? SA.logsTab() : tab === 'changes' ? SA.changesTab() : tab === 'logins' ? SA.loginsTab() : tab === 'sessions' ? SA.sessionsTab() : SA.secOverview();
  return SA.kpis([[d.audit.length, 'Audit entries', d.audit.filter(a => new Date(a.time) > day).length + ' in last 24 h'], [failed, 'Failed sign-ins (24 h)', failed ? 'Review login audit' : 'None'], [d.users.filter(u => u.status === 'Locked').length, 'Locked accounts', 'Policy lock-outs'], [d.sessions.length, 'Active sessions', 'Across the platform'], [d.audit.filter(SA.isSec).length, 'Security events', 'Flagged for review']]) +
    SA.tabsHtml('Audit & Security', [['overview', 'Security Overview'], ['logs', 'Activity Logs'], ['changes', 'Data Changes'], ['logins', 'Login Audit'], ['sessions', 'Sessions']]) + body;
};
SA.secOverview = () => {
  const d = SA.d, sec = d.audit.filter(SA.isSec), cats = {}; d.audit.forEach(a => { cats[a.category] = (cats[a.category] || 0) + 1; });
  const tips = [];
  if (d.users.some(u => u.status === 'Locked')) tips.push(d.users.filter(u => u.status === 'Locked').length + ' locked account(s) await an identity check.');
  if (d.logins.filter(l => !l.userId).length > 1) tips.push('Repeated sign-in attempts against unknown or admin accounts came from an unrecognised network.');
  const no2fa = d.users.filter(u => u.role === 'Super Admin' && !u.twoFA).length; tips.push(no2fa ? no2fa + ' Super Admin(s) have no two-factor sign-in.' : 'All Super Admins use two-factor sign-in.');
  return '<div class="sa-cols"><div class="card sa-card"><h2>Activity by category</h2>' + SA.bars(Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v])) + '</div><div class="card sa-card sa-ai"><h2>AI security monitoring</h2><p class="muted" style="margin:0">Simulated review of recent platform activity. This is not real-time monitoring.</p><ul>' + tips.map(t => '<li>' + saE(t) + '</li>').join('') + '</ul></div></div>' +
    '<div class="card sa-card"><h2>Security events</h2>' + SA.table(['Time', 'Event', 'School', 'Actor', 'Status'], sec.slice(0, 8).map(a => '<tr data-sa="audit-view" data-id="' + a.id + '"><td>' + saFmtDT(a.time) + '</td><td><b>' + saE(a.action) + '</b><small>' + saE(a.desc) + '</small></td><td>' + saE(SA.sn(a.school, a.schoolName)) + '</td><td>' + saE(SA.actorName(a)) + '</td><td>' + SA.tag(a.status) + '</td></tr>'), 'No security events.') + '</div>';
};
SA.logsTab = () => SA.head('Activity logs', 'Actions taken by Super Admins, support staff and the system.', SA.btn('Export CSV', 'audit-export', '', 'alt')) +
  '<div class="sa-toolbar">' + SA.search('audit', 'Search action, description, user or target…') + SA.select('audit', 'category', 'All categories', SA_AUDIT_CATS) + SA.select('audit', 'status', 'All statuses', ['Success', 'Warning', 'Failed']) + SA.select('audit', 'school', 'All schools', SA.schoolOpts()) + '</div><div id="saList" data-list="audit">' + SA.lists.audit() + '</div>';
SA.filterAudit = () => {
  const q = SA.f('audit', 'q').toLowerCase(), c = SA.f('audit', 'category'), st = SA.f('audit', 'status'), sc = SA.f('audit', 'school');
  return SA.d.audit.filter(a => (!c || a.category === c) && (!st || a.status === st) && (!sc || a.school === sc) && (!q || (a.action + ' ' + a.desc + ' ' + SA.actorName(a) + ' ' + a.target + ' ' + a.id).toLowerCase().includes(q)));
};
SA.lists.audit = () => {
  const r = SA.filterAudit();
  return '<p class="sa-count">' + r.length + ' of ' + SA.d.audit.length + ' entries</p>' + SA.table(['Time', 'User', 'Category', 'Action', 'School', 'Status'], r.slice(0, 100).map(a => '<tr data-sa="audit-view" data-id="' + a.id + '"><td>' + saFmtDT(a.time) + '</td><td>' + saE(SA.actorName(a)) + '</td><td>' + saE(a.category) + '</td><td><b>' + saE(a.action) + '</b><small>' + saE(a.desc) + '</small></td><td>' + saE(SA.sn(a.school, a.schoolName)) + '</td><td>' + SA.tag(a.status) + '</td></tr>'), 'No audit entries match the current filters.');
};
SA.act['audit-view'] = el => SA.openFn(() => {
  const a = SA.d.audit.find(x => x.id === el.dataset.id); if (!a) return {title: 'Entry not found', html: ''};
  return {title: a.action, eyebrow: a.id + ' · ' + a.category, html: '<div class="sa-chips">' + SA.tag(a.status) + SA.tag(a.category, 'mute') + '</div><dl class="sa-kv"><div><dt>Time</dt><dd>' + saFmtDT(a.time) + '</dd></div><div><dt>User</dt><dd>' + saE(SA.actorName(a)) + '</dd></div><div><dt>School</dt><dd>' + saE(SA.sn(a.school, a.schoolName)) + '</dd></div><div><dt>Target</dt><dd>' + saE(a.target || '—') + '</dd></div><div><dt>IP address</dt><dd>' + saE(a.ip) + '</dd></div></dl><h3 class="sa-h3">Description</h3><p style="margin:0">' + saE(a.desc) + '</p>' + (a.changes ? '<h3 class="sa-h3">Data changes</h3>' + SA.table(['Field', 'Before', 'After'], a.changes.map(c => '<tr><td>' + saE(c.field) + '</td><td>' + saE(c.from) + '</td><td>' + saE(c.to) + '</td></tr>')) : '')};
});
SA.act['audit-export'] = () => { const r = SA.filterAudit(); SA.csv('audit-log.csv', ['ID', 'Time', 'User', 'Category', 'Action', 'School', 'Description', 'Status'], r.map(a => [a.id, a.time, SA.actorName(a), a.category, a.action, SA.sn(a.school, a.schoolName), a.desc, a.status])); toast('Exported ' + r.length + ' entries'); };
SA.changesTab = () => SA.head('Data change history', 'Before and after values recorded for edits, status changes and configuration updates.') +
  '<div class="sa-toolbar">' + SA.search('chg', 'Search by field, value or target…') + '</div><div id="saList" data-list="chg">' + SA.lists.chg() + '</div>';
SA.lists.chg = () => {
  const q = SA.f('chg', 'q').toLowerCase(), rows = [];
  SA.d.audit.filter(a => a.changes).forEach(a => a.changes.forEach(c => { if (!q || (c.field + ' ' + c.from + ' ' + c.to + ' ' + a.target + ' ' + a.action).toLowerCase().includes(q)) rows.push('<tr data-sa="audit-view" data-id="' + a.id + '"><td>' + saFmtDT(a.time) + '</td><td>' + saE(a.action) + '<small>' + saE(a.target) + '</small></td><td>' + saE(c.field) + '</td><td>' + saE(c.from) + '</td><td>' + saE(c.to) + '</td><td>' + saE(SA.actorName(a)) + '</td></tr>'); }));
  return '<p class="sa-count">' + rows.length + ' changes</p>' + SA.table(['Time', 'Record', 'Field', 'Before', 'After', 'Changed by'], rows.slice(0, 120), 'No data changes match.');
};
SA.loginsTab = () => SA.head('Login audit', 'Sign-in attempts across the platform.') +
  '<div class="sa-toolbar">' + SA.search('logins', 'Search user, IP or location…') + SA.select('logins', 'result', 'All results', ['Success', 'Failed', 'Locked']) + '</div><div id="saList" data-list="logins">' + SA.lists.logins() + '</div>';
SA.lists.logins = () => {
  const q = SA.f('logins', 'q').toLowerCase(), rs = SA.f('logins', 'result');
  const r = SA.d.logins.filter(l => (!rs || l.result === rs) && (!q || (SA.un(l.userId, l.who) + ' ' + l.ip + ' ' + l.location + ' ' + l.device).toLowerCase().includes(q)));
  return '<p class="sa-count">' + r.length + ' sign-in records</p>' + SA.table(['Time', 'User', 'School', 'Result', 'IP address', 'Device', 'Location'], r.map(l => '<tr><td>' + saFmtDT(l.time) + '</td><td>' + saE(SA.un(l.userId, l.who)) + '</td><td>' + saE(l.userId ? SA.sn(SA.user(l.userId)?.schoolId || '') : '—') + '</td><td>' + SA.tag(l.result) + '</td><td>' + saE(l.ip) + '</td><td>' + saE(l.device) + '</td><td>' + saE(l.location) + '</td></tr>'), 'No sign-in records match.');
};
SA.sessionsTab = () => SA.head('Active sessions', 'Signed-in sessions. Terminating a session signs that user out (simulated).') + SA.table(['User', 'Role', 'Device', 'IP address', 'Location', 'Started', 'Last active', ''], SA.d.sessions.map(s => { const u = SA.user(s.userId); return '<tr><td><b>' + saE(u?.name || 'Removed user') + '</b>' + (s.userId === SA.ACTOR ? '<small>This session</small>' : '') + '</td><td>' + saE(u?.role || '—') + '</td><td>' + saE(s.device) + '</td><td>' + saE(s.ip) + '</td><td>' + saE(s.location) + '</td><td>' + saAgo(s.started) + '</td><td>' + saAgo(s.last) + '</td><td><div class="sa-rowact">' + (s.userId === SA.ACTOR ? '' : SA.btn('Terminate', 'session-end', 'data-id="' + s.id + '"', 'sm alt')) + '</div></td></tr>'; }), 'No active sessions.');
SA.act['session-end'] = el => {
  const s = SA.d.sessions.find(x => x.id === el.dataset.id); if (!s) return; const u = SA.user(s.userId);
  SA.confirm({title: 'Terminate this session?', msg: saE(u?.name || 'The user') + ' on ' + saE(s.device) + ' (' + saE(s.location) + ') is signed out immediately (simulated).', label: 'Terminate session', tone: 'bad', cb: () => { SA.d.sessions = SA.d.sessions.filter(x => x.id !== s.id); SA.save('sessions'); SA.audit('Security', 'Session terminated', 'Session of ' + (u?.name || 'a user') + ' on ' + s.device + ' ended by an administrator.', {school: u?.schoolId || '', target: s.id}); SA.done('Session terminated'); }});
};
