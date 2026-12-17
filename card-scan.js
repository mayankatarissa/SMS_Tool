/* ID card scan attendance (SIMULATION).
 * A scanner station in the Principal panel reads a student's ID card barcode (STU-001 …).
 * A real USB barcode scanner types the code and presses Enter, so it works with the scan box too.
 * The first scan of the day marks the student Present (or Late after the cut-off time) in the daily
 * attendance register, and shows an alert to the parent and the class teachers.
 * Teachers still take period-wise attendance themselves; scans only pre-fill it on request.
 * Everything is stored in this browser's localStorage (erp_cardScans): nothing is sent anywhere.
 * Loaded after app.js, parent.js and principal-directory.js. */
(function () {
  'use strict';
  const MOD = 'ID Card Attendance';
  const SIM = '<span class="scan-sim-badge" title="Demo only: no hardware or SMS is connected">Simulation</span>';
  const LOCATIONS = ['Main gate', 'Side gate', 'Bus bay'];

  let scans = store.get('cardScans', []);
  if (!Array.isArray(scans)) scans = [];
  let cfg = Object.assign({ location: 'Main gate', cutoff: '08:15', demoClock: '' }, store.get('cardScanConfig', {}));
  let lastResult = null;           // feedback for the most recent scan
  let cardClass = '';              // class filter on the ID cards tab
  const persist = () => { store.set('cardScans', scans); store.set('cardScanConfig', cfg); };

  // ---------- helpers ----------
  const pad = n => String(n).padStart(2, '0');
  const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const scanTime = () => cfg.demoClock || nowHM();
  const codeOf = s => s.studentCode || 'STU-' + pad3(s.id);
  function pad3(n) { return String(n).padStart(3, '0'); }
  const findByCode = raw => {
    const c = String(raw || '').trim().toUpperCase();
    if (!c) return null;
    return students.find(s => codeOf(s).toUpperCase() === c || String(s.admissionNo || '').toUpperCase() === c) || null;
  };
  const todayScans = () => scans.filter(x => x.date === today);
  const firstScanToday = sid => todayScans().find(x => Number(x.studentId) === Number(sid) && x.counted);
  const hm12 = t => { const [h, m] = String(t).split(':').map(Number); return ((h % 12) || 12) + ':' + pad(m) + (h < 12 ? ' AM' : ' PM'); };
  const teachersFor = cls => [...new Set(timetable.filter(t => t.class === cls).map(t => t.teacher))];
  const parentOf = s => parents.find(p => Number(p.id) === Number(s.parentId)) || parents.find(p => (p.childIds || []).map(Number).includes(Number(s.id)));

  // ---------- core: record a scan ----------
  function recordScan(raw, opts) {
    opts = opts || {};
    const s = findByCode(raw);
    const time = opts.time || scanTime();
    if (!s) { lastResult = { ok: false, msg: `Card "${String(raw).trim() || '(empty)'}" is not registered to any student.` }; beep(false); return lastResult; }
    if (s.status && s.status !== 'Active') { lastResult = { ok: false, msg: `${s.name}'s record is ${s.status}. Card not accepted.` }; beep(false); return lastResult; }
    const prior = firstScanToday(s.id);
    const status = time > cfg.cutoff ? 'L' : 'P';
    const rec = { id: Date.now() + '-' + s.id + '-' + Math.random().toString(36).slice(2, 6), date: today, time, studentId: s.id, cls: s.cls, location: opts.location || cfg.location, status, counted: !prior, simulated: !!opts.simulated };
    if (!prior) {
      attendance[today] = attendance[today] || {};
      if (!attendance[today][s.id] || attendance[today][s.id] === 'A') attendance[today][s.id] = status; // never overwrite approved leave (E) or an earlier mark
      const parent = parentOf(s);
      rec.notified = { parent: parent ? parent.name : null, teachers: teachersFor(s.cls) };
    }
    scans.unshift(rec);
    if (scans.length > 3000) scans.length = 3000;
    persist(); save();
    if (!opts.batch && rec.counted) logActivity(`${s.name} (${s.cls}) checked in by ID card at ${rec.location}`);
    lastResult = prior
      ? { ok: true, dup: true, s, rec, msg: `${s.name} already checked in at ${hm12(prior.time)}. Repeat scan logged; attendance unchanged.` }
      : { ok: true, s, rec, msg: `${s.name} · ${s.cls} marked ${status === 'L' ? 'LATE' : 'PRESENT'} at ${hm12(time)}.` };
    if (!opts.batch) beep(true);
    return lastResult;
  }

  function simulateMorning() {
    const pending = students.filter(s => (s.status || 'Active') === 'Active' && !firstScanToday(s.id) && !(attendance[today] && attendance[today][s.id] === 'E'));
    let n = 0;
    pending.forEach(s => {
      const h = hash(today + 'arrive' + s.id) % 100;
      if (h >= 92) return;                                  // ~8% do not arrive
      const mins = 7 * 60 + 40 + (h < 80 ? h % 33 : 36 + (h % 15)); // 07:40–08:12 mostly, some after 08:16
      recordScan(codeOf(s), { time: pad(Math.floor(mins / 60)) + ':' + pad(mins % 60), simulated: true, batch: true });
      n++;
    });
    logActivity(`Simulated morning arrivals: ${n} ID card check-ins`);
    lastResult = { ok: true, msg: `${n} simulated check-ins recorded. ${pending.length - n} students did not scan.` };
    beep(true);
  }

  // Re-apply today's scans: app.js clears today's daily register on load.
  todayScans().filter(x => x.counted).forEach(x => {
    attendance[today] = attendance[today] || {};
    if (!attendance[today][x.studentId]) attendance[today][x.studentId] = x.status;
  });

  // ---------- sound feedback (like a real scanner station) ----------
  function beep(ok) {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const ctx = beep.ctx || (beep.ctx = new A()); const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = ok ? 1320 : 220; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + (ok ? 0.09 : 0.35));
    } catch (e) { /* audio unavailable */ }
  }

  // ---------- Code 128-B barcode (SVG) ----------
  const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
  function barcodeSVG(text, height) {
    const vals = [104].concat([...String(text)].map(ch => Math.max(0, Math.min(94, ch.charCodeAt(0) - 32))));
    const check = vals.reduce((sum, v, i) => sum + (i ? v * i : v), 0) % 103;
    const seq = vals.concat([check, 106]);
    let x = 10, rects = '';
    seq.forEach(v => { [...C128[v]].forEach((w, i) => { w = Number(w); if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="${height}"/>`; x += w; }); });
    const width = x + 10;
    return `<svg class="scan-barcode" viewBox="0 0 ${width} ${height}" width="${width * 2}" height="${height * 2}" role="img" aria-label="Barcode ${esc(text)}" shape-rendering="crispEdges"><rect width="${width}" height="${height}" fill="#fff"/><g fill="#000">${rects}</g></svg>`;
  }
  window.SMTBarcode = { svg: barcodeSVG, patterns: C128 };

  // ---------- Principal: ID Card Attendance module ----------
  const statusChip = st => st === 'L' ? '<span class="tag scan-late">Late</span>' : '<span class="tag p">Present</span>';
  function feedRow(x) {
    const s = students.find(z => Number(z.id) === Number(x.studentId));
    if (!s) return '';
    const who = x.counted ? `Parent ${esc(x.notified && x.notified.parent || 'not linked')} · Teachers ${esc((x.notified && x.notified.teachers || []).join(', ') || 'none assigned')}` : 'Repeat scan · no new alert';
    return `<div class="activity scan-feed-row"><span><b>${esc(s.name)}</b> · ${esc(s.cls)} <small class="muted">${esc(codeOf(s))}</small><br><small>${esc(x.location)} · ${x.simulated ? 'simulated tap' : 'scanned'} · ${who}</small></span><span>${x.counted ? statusChip(x.status) : '<span class="tag">Repeat</span>'} <small>${hm12(x.time)}</small></span></div>`;
  }
  function scannerView() {
    const ts = todayScans(), counted = ts.filter(x => x.counted);
    const active = students.filter(s => (s.status || 'Active') === 'Active');
    const late = counted.filter(x => x.status === 'L').length;
    const classes = [...new Set(active.map(s => s.cls))].sort();
    const fb = lastResult ? `<div class="scan-feedback ${lastResult.ok ? (lastResult.dup ? 'dup' : 'ok') : 'bad'}" role="status">${esc(lastResult.msg)}</div>` : '';
    const scanTab = `<div class="card scan-station" data-ptab="Scanner station">
        <div class="bar"><h2>Scanner station ${SIM}</h2><small class="muted">Today · ${esc(today)}</small></div>
        <p class="muted">Scan a student ID card, or type the code on it (for example <code>STU-001</code>) and press Enter. A USB barcode scanner plugged into this computer works here too. The first scan of the day marks the student present in the daily register and alerts the parent and class teachers. Teachers still confirm period attendance themselves.</p>
        <div class="scan-controls">
          <label>Scanner location<select id="scanLocation">${LOCATIONS.map(l => `<option ${l === cfg.location ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>Late after<input type="time" id="scanCutoff" value="${esc(cfg.cutoff)}"></label>
          <label>Demo clock <small class="muted">(blank = real time)</small><input type="time" id="scanDemoClock" value="${esc(cfg.demoClock)}"></label>
        </div>
        <input id="scanInput" class="scan-input" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="Scan ID card or type STU-001 and press Enter" aria-label="Scanned ID card code">
        ${fb}
        <div class="scan-sim">
          <label>Simulate a card tap<select id="scanPick">${active.map(s => `<option value="${esc(codeOf(s))}">${esc(s.name)} · ${esc(s.cls)} · ${esc(codeOf(s))}</option>`).join('')}</select></label>
          <button type="button" class="btn sm" data-scan-tap>Tap card</button>
          <button type="button" class="btn sm alt" data-scan-morning>Simulate morning arrivals</button>
          <button type="button" class="btn sm alt" data-scan-clear>Clear today's scans</button>
        </div>
      </div>
      <div class="grid" data-ptab="Scanner station">
        <div class="card stat"><b>${counted.length} / ${active.length}</b><span>Checked in today</span></div>
        <div class="card stat"><b>${late}</b><span>Arrived late (after ${hm12(cfg.cutoff)})</span></div>
        <div class="card stat"><b>${active.length - counted.length}</b><span>Not scanned yet</span></div>
        <div class="card stat"><b>${counted.filter(x => x.notified && x.notified.parent).length}</b><span>Parent alerts sent (in-app)</span></div>
      </div>
      <div class="card" data-ptab="Scanner station"><h2>Live scan feed</h2>${ts.slice(0, 25).map(feedRow).join('') || '<p class="empty">No scans yet today. Scan a card or use Simulate morning arrivals.</p>'}</div>`;
    const report = `<div class="card" data-ptab="Today by class"><div class="bar"><h2>Today by class ${SIM}</h2></div>
        <p class="muted">Students who have not scanned are not marked absent automatically: the class teacher decides when taking period attendance.</p>
        <table><thead><tr><th>Class</th><th>Checked in</th><th>Late</th><th>Not scanned yet</th></tr></thead><tbody>${classes.map(c => {
          const roster = active.filter(s => s.cls === c), inn = roster.filter(s => firstScanToday(s.id)), lt = inn.filter(s => firstScanToday(s.id).status === 'L');
          const missing = roster.filter(s => !firstScanToday(s.id));
          return `<tr><td><b>${esc(c)}</b></td><td>${inn.length} / ${roster.length}</td><td>${lt.length}</td><td>${missing.map(s => esc(s.name) + (attendance[today] && attendance[today][s.id] === 'E' ? ' <small class="muted">(on leave)</small>' : '')).join(', ') || '<span class="muted">Everyone is in</span>'}</td></tr>`;
        }).join('')}</tbody></table></div>`;
    const cardList = active.filter(s => !cardClass || s.cls === cardClass);
    const cards = `<div class="card" data-ptab="Student ID cards"><div class="bar"><h2>Student ID cards</h2><span><label>Class<select id="scanCardClass"><option value="">All classes</option>${classes.map(c => `<option ${c === cardClass ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label> <button type="button" class="btn sm" data-scan-print>Print cards</button></span></div>
        <p class="muted">Each card carries a Code 128 barcode of the student ID. Print one and scan it with a USB barcode scanner on the Scanner station tab, or point a phone barcode app at the screen to check it.</p>
        <div class="scan-cards" id="scanCardPrint">${cardList.map(s => `<div class="scan-idcard"><div class="scan-idcard-head"><b>EduNext School</b><small>Student ID card</small></div><div class="scan-idcard-body"><span class="scan-idcard-photo" aria-hidden="true">${esc(s.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</span><div><b>${esc(s.name)}</b><small>Class ${esc(s.cls)} · Roll ${esc(s.roll ?? '')}</small><small>${esc(s.admissionNo || '')}</small></div></div>${barcodeSVG(codeOf(s), 44)}<div class="scan-idcard-code">${esc(codeOf(s))}</div></div>`).join('')}</div></div>`;
    return scanTab + report + cards;
  }

  // ---------- Teacher: alerts on dashboard and attendance pre-fill ----------
  function teacherScanCard() {
    const cls = teacherClasses();
    const roster = students.filter(s => (s.status || 'Active') === 'Active' && cls.includes(s.cls));
    const inn = roster.filter(s => firstScanToday(s.id));
    const recent = todayScans().filter(x => x.counted && cls.includes(x.cls)).slice(0, 6);
    const missing = roster.filter(s => !firstScanToday(s.id));
    return `<div class="card scan-teacher-card"><div class="bar"><h2>ID card check-ins today ${SIM}</h2><b>${inn.length} / ${roster.length}</b></div>
      ${recent.map(x => { const s = students.find(z => Number(z.id) === Number(x.studentId)); return `<div class="activity"><span>🔔 <b>${esc(s ? s.name : 'Student')}</b> · ${esc(x.cls)} checked in at ${esc(x.location)}</span><span>${statusChip(x.status)} <small>${hm12(x.time)}</small></span></div>`; }).join('') || '<p class="muted">No students from your classes have scanned in yet today.</p>'}
      ${missing.length ? `<p class="notice"><b>Not scanned yet (${missing.length}):</b> ${missing.slice(0, 12).map(s => esc(s.name) + ' (' + esc(s.cls) + ')').join(', ')}${missing.length > 12 ? '…' : ''}</p>` : ''}
      <button class="btn sm alt" data-m="Attendance">Take period attendance</button></div>`;
  }
  function decorateTeacherAttendance() {
    const form = document.getElementById('teacherAttendanceForm');
    if (!form || form.querySelector('.scan-prefill') || !form.querySelector('[data-mark-student]')) return;
    const cls = String(new FormData(form).get('class') || '');
    const roster = students.filter(s => (s.status || 'Active') === 'Active' && s.cls === cls);
    const inn = roster.filter(s => firstScanToday(s.id)).length;
    const box = document.createElement('div');
    box.className = 'notice scan-prefill';
    box.innerHTML = `<b>ID card scans ${SIM}:</b> ${inn} of ${roster.length} students in ${esc(cls)} checked in at the gate today. <button type="button" class="btn sm" data-scan-prefill>Pre-fill from scans</button><br><small>Scanned students are pre-marked Present or Late. Students who have not scanned are left blank for you to mark. Review, then submit as usual.</small>`;
    form.prepend(box);
    form.querySelectorAll('[data-attendance-row]').forEach(row => {
      const sc = firstScanToday(row.dataset.attendanceRow);
      const name = row.querySelector('.student-identity small');
      if (name) name.insertAdjacentHTML('beforeend', sc ? ` · <span class="scan-mini ok">scanned ${hm12(sc.time)}</span>` : ' · <span class="scan-mini">not scanned</span>');
    });
  }
  function prefillTeacherAttendance(form) {
    let n = 0;
    form.querySelectorAll('[data-attendance-row]').forEach(row => {
      const sc = firstScanToday(row.dataset.attendanceRow);
      if (!sc) return;
      const b = row.querySelector(`[data-mark-status="${sc.status === 'L' ? 'L' : 'P'}"]`);
      if (b) { b.click(); n++; }
    });
    toast(n ? `${n} students pre-filled from ID card scans. Review before submitting.` : 'No ID card scans for this class today.');
  }

  // ---------- Parent: alerts ----------
  function parentScanAlerts(s) {
    const since = addDays(-7);
    return scans.filter(x => x.counted && Number(x.studentId) === Number(s.id) && x.date >= since).map(x => ({
      cat: 'Attendance', title: x.status === 'L' ? 'Arrived late at school' : 'Arrived at school',
      text: `${s.name} scanned their ID card at the ${x.location.toLowerCase()} at ${hm12(x.time)}${x.status === 'L' ? ' (after the ' + hm12(cfg.cutoff) + ' cut-off)' : ''}. [ID card scan simulation]`,
      date: x.date, tone: x.status === 'L' ? 'warn' : ''
    }));
  }

  // ---------- wiring into the existing app ----------
  if (PANELS.principal && !PANELS.principal.mods[MOD]) PANELS.principal.mods[MOD] = 'Simulated ID card barcode scanning; automatic daily attendance; parent and teacher alerts; printable student ID cards';
  if (typeof NAV_SECTIONS !== 'undefined' && NAV_SECTIONS.principal) {
    const acad = NAV_SECTIONS.principal.find(([name]) => name === 'Academics');
    if (acad && !acad[1].includes(MOD)) acad[1].splice(acad[1].indexOf('Student Attendance') + 1, 0, MOD);
  }
  const origModuleView = moduleView;
  moduleView = function (p, m) { return state.panel === 'principal' && m === MOD ? scannerView() : origModuleView(p, m); };
  const origTeacherDashboard = teacherDashboard;
  teacherDashboard = function () { const html = origTeacherDashboard(); const i = html.indexOf('<div class="cols">'); return i < 0 ? html + teacherScanCard() : html.slice(0, i) + teacherScanCard() + html.slice(i); };
  if (typeof parNotifications === 'function') {
    const origPar = parNotifications;
    parNotifications = function (s) { return origPar(s).concat(parentScanAlerts(s)).sort((a, b) => String(b.date).localeCompare(String(a.date))); };
  }

  function afterRender() {
    if (state.panel === 'teacher' && state.mod === 'Attendance') decorateTeacherAttendance();
    if (state.panel === 'principal' && state.mod === MOD) {
      const inp = document.getElementById('scanInput');
      if (inp && inp.offsetParent !== null) inp.focus();
    }
    showIncomingAlert();
  }
  // A scan made in another tab reloads this tab (app.js storage listener). Show the newest relevant alert once.
  function showIncomingAlert() {
    if (!['teacher', 'parent'].includes(state.panel)) return;
    const latest = todayScans().find(x => x.counted);
    if (!latest || sessionStorage.getItem('smt_lastScanToast') === latest.id) return;
    const ageMs = Date.now() - Number(String(latest.id).split('-')[0]);
    if (!(ageMs >= 0 && ageMs < 60000)) return;
    const s = students.find(z => Number(z.id) === Number(latest.studentId));
    const relevant = state.panel === 'teacher' ? teacherClasses().includes(latest.cls) : parentChildren().some(c => Number(c.id) === Number(latest.studentId));
    if (!s || !relevant) return;
    sessionStorage.setItem('smt_lastScanToast', latest.id);
    setTimeout(() => toast(`🔔 ${s.name} checked in at ${latest.location} · ${hm12(latest.time)}`), 300);
  }
  if (window.AI && AI.onRender) AI.onRender(afterRender);
  else { const r = render; render = function () { const out = r.apply(this, arguments); afterRender(); return out; }; }

  document.addEventListener('keydown', e => {
    if (e.target && e.target.id === 'scanInput' && e.key === 'Enter') {
      e.preventDefault(); const v = e.target.value; e.target.value = '';
      recordScan(v); render();
    }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.id) return;
    if (t.id === 'scanLocation') { cfg.location = t.value; persist(); }
    else if (t.id === 'scanCutoff') { cfg.cutoff = t.value || '08:15'; persist(); render(); }
    else if (t.id === 'scanDemoClock') { cfg.demoClock = t.value; persist(); }
    else if (t.id === 'scanCardClass') { cardClass = t.value; render(); }
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-scan-tap],[data-scan-morning],[data-scan-clear],[data-scan-print],[data-scan-prefill]');
    if (!t) return;
    if (t.hasAttribute('data-scan-tap')) { const v = document.getElementById('scanPick')?.value; recordScan(v, { simulated: true }); render(); }
    else if (t.hasAttribute('data-scan-morning')) { simulateMorning(); render(); }
    else if (t.hasAttribute('data-scan-clear')) {
      if (!confirm("Clear today's ID card scans and the attendance marks they made?")) return;
      todayScans().filter(x => x.counted).forEach(x => { if (attendance[today] && (attendance[today][x.studentId] === 'P' || attendance[today][x.studentId] === 'L')) delete attendance[today][x.studentId]; });
      scans = scans.filter(x => x.date !== today); lastResult = null; persist(); save(); render(); toast("Today's scans cleared");
    }
    else if (t.hasAttribute('data-scan-print')) { document.body.classList.add('printing-cards'); window.print(); setTimeout(() => document.body.classList.remove('printing-cards'), 500); }
    else if (t.hasAttribute('data-scan-prefill')) { prefillTeacherAttendance(t.closest('form')); }
  });

  window.SMTCardScan = { recordScan, simulateMorning, scans: () => scans, barcodeSVG };
})();
