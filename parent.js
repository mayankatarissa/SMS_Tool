// Parent panel (vanilla JS). Reads the SAME shared data as the Principal, Teacher, Student and Accountant panels
// (students, daily legacy attendance, periodAttendance, assessmentResults, exams, timetable, pays, studentLeaves, parentMessages, teacherMeetings, applications).
// No separate copies of school records are created. Parents can only see children linked to their own account.

const PAR_ATT = {P:'Present', A:'Absent', L:'Late', E:'Excused', Partial:'Partially present'};
const PAR_DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const PAR_SUPPORT_CATS = ['Fees & payments','Attendance','Academic','Portal access','Contact details','Transport','Other'];
const PAR_PREF_CATS = [['attendance','Attendance alerts'],['exams','Examination notifications'],['fees','Fee reminders'],['events','Event notifications'],['academic','Academic alerts'],['updates','Important school updates']];
const PAR_PREF_OF = {Attendance:'attendance', Examination:'exams', Fee:'fees', Event:'events', Academic:'academic', 'School update':'updates'};
const PAR_FAQ = [
  ['How do I switch between my children?','Open the Parent Dashboard and choose a child at the top. Every page then shows that child’s records.'],
  ['How is attendance recorded?','Teachers record attendance separately for every timetable period. The daily summary is calculated from those period records. Attendance is view-only for parents. Use Parent Support if you have a question about a record.'],
  ['When do I see exam results?','Results appear in Academic Performance after the school has approved and published them.'],
  ['How do I pay fees online?','Open Fees & Payments and choose “Pay online”. This demo does not connect to a real payment gateway.'],
  ['How do I book a parent-teacher meeting?','Open Parent-Teacher Communication and book one of the available times for your child’s class.'],
  ['How do I apply for my child’s leave?','Open Leave Management, enter the dates and reason, and submit. The school will approve or reject it and you will see the decision there.'],
  ['Who can see my child’s information?','Only you and authorised school staff. Your account is linked only to your own children.'],
  ['How do I update my contact details?','Send a request from Parent Support. The school office will update the record and reply.']
];

let parentNotifPrefs = store.get('parentNotifPrefs', {attendance:true, exams:true, fees:true, events:true, academic:true, updates:true, email:true, sms:false, app:true});
let parentReminders = store.get('parentReminders', []);
let parentSupport = store.get('parentSupport', [{id:1, parentId:1, studentId:1, category:'Contact details', subject:'Update my phone number', details:'Please update my contact number on the school record.', status:'Resolved', createdAt:addDays(-6), responses:[{by:'School office', text:'Your contact details have been updated.', time:addDays(-5)}]}]);
const parSaveOwn = () => { store.set('parentNotifPrefs', parentNotifPrefs); store.set('parentReminders', parentReminders); store.set('parentSupport', parentSupport); };
const parFilter = {attMonth:'', ttMode:'Weekly', ttDay:'', notifCat:'', calType:''};

// ---------- helpers ----------
const parOff = '<div class="empty">Parent portal access is not enabled for this account. Contact the school office.</div>';
const parDate = d => { const x = new Date(d+'T00:00'); return isNaN(x) ? esc(d) : x.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); };
const parPct = r => Math.round(r.marks/r.max*100);
const parAvg = rows => rows.length ? Math.round(rows.reduce((a,r)=>a+r.marks/r.max*100,0)/rows.length) : 0;
const parTag = (text, ok) => `<span class="tag ${ok===true?'p':ok===false?'a':''}">${esc(text)}</span>`;
const parRows = (rows, cols, empty) => rows.length ? rows.join('') : `<tr><td colspan="${cols}">${esc(empty)}</td></tr>`;
const parBar = (pct, label, low) => `<div class="par-bar ${low?'low':''}"><span title="${esc(label)}">${esc(label)}</span><div class="par-track"><i style="width:${Math.min(100,pct)}%"></i></div><b>${pct}%</b></div>`;
const attRecords = s => { const dates=new Set([...(periodAttendance||[]).filter(row=>row.statuses&&['P','A','L','E'].includes(row.statuses[s.id])).map(row=>row.date),...Object.entries(attendance||{}).filter(([date,day])=>day&&['P','A','L','E'].includes(day[s.id])&&!(periodAttendance||[]).some(row=>row.date===date&&row.statuses&&row.statuses[s.id])).map(([date])=>date)]); return [...dates].sort((a,b)=>b.localeCompare(a)).map(date=>{const daily=studentDailyAttendance(s.id,date);const status=daily?.status==='Present'?(daily.rows?.some(row=>row.statuses[s.id]==='L')?'L':'P'):daily?.status==='Absent'?'A':daily?.status==='Excused'?'E':'P';return [date,{[s.id]:status}];}); };
const parPeriodRecords = s => {const rows=(periodAttendance||[]).filter(row=>row.statuses&&['P','A','L','E'].includes(row.statuses[s.id]));Object.entries(attendance||{}).forEach(([date,day])=>{const status=day?.[s.id];if(['P','A','L','E'].includes(status)&&!rows.some(row=>row.date===date))rows.push({date,class:s.cls,period:'Daily historical',subject:'Historical record',teacher:'Seeded demo data',statuses:{[s.id]:status},legacy:true});});return rows.sort((a,b)=>b.date.localeCompare(a.date)||String(a.period).localeCompare(String(b.period)));};
const parTodayStatus = s => {const d=studentDailyAttendance(s.id,today);return d?.status||'';};
const parChild = () => parentCurrentChild() || null;
const parTeachersFor = cls => { const m = new Map(); timetable.filter(t=>t.class===cls).forEach(t=>{ if (!m.has(t.teacher)) m.set(t.teacher, new Set()); m.get(t.teacher).add(t.subject); }); return [...m].map(([teacher,subs])=>({teacher, subjects:[...subs].join(', ')})); };
const parContext = s => `<div class="par-context"><span>Showing <b>${esc(s.name)}</b> · Class ${esc(s.cls)} · ${esc(s.admissionNo)}</span>${parentChildren().length>1?'<button type="button" class="btn sm alt" data-m="Parent Dashboard">Change child</button>':''}</div>`;
const parSubjects = rows => { const m = {}; rows.forEach(r=>{ (m[r.subject] ||= []).push(r); }); return Object.entries(m).map(([subject,x])=>({subject, avg:parAvg(x), grade:gradeFor(parAvg(x)), count:x.length})).sort((a,b)=>b.avg-a.avg); };
const parLeaves = s => studentLeaves.filter(l=>Number(l.studentId)===Number(s.id)).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));

function parentDashboard(){ return parentModuleView('Parent Dashboard'); }
function parentModuleView(m){
  if (!linkedParent()?.portalEnabled) return parOff;
  const s = parChild();
  if (!s) return '<div class="empty">No children are linked to this parent account. Contact the school office.</div>';
  const views = {'Parent Dashboard':parDashboard, 'Attendance Monitoring':parAttendance, 'Academic Performance':parAcademic, 'Timetable':parTimetable, 'Fees & Payments':parFees, 'Leave Management':parLeave, 'Parent-Teacher Communication':parCommunication, 'Notifications & Alerts':parNotifView, 'Calendar & Events':parCalendar, 'Documents':parDocuments, 'Parent Support':parSupportView};
  return (m==='Parent Dashboard' ? '' : parContext(s)) + (views[m] ? views[m](s) : '<div class="empty">This page is not available.</div>');
}

// ---------- 1. Parent Dashboard ----------
function parDashboard(s){
  const kids = parentChildren(), parent = linkedParent(), results = studentPublishedResults(s.id), rate = attendanceRate(s.id), recs = attRecords(s), due = s.fee - s.paid;
  const upcoming = exams.filter(e=>e.class===s.cls && e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  const prefsOn = n => parentNotifPrefs[PAR_PREF_OF[n.cat]] !== false;
  const notes = parNotifications(s).filter(prefsOn).slice(0,4);
  const events = parCalendarItems(s).filter(e=>e.type!=='Examination').slice(0,4);
  const updates = publishedSchoolRecords('News & Announcements').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
  const todayStatus = parTodayStatus(s);
  return `<div class="card par-switch"><h2>${kids.length>1?'Select a child':'Your child'}</h2>
      <div class="par-pills" role="group" aria-label="Select child">${kids.map(k=>`<button type="button" class="par-pill ${Number(k.id)===Number(s.id)?'on':''}" aria-pressed="${Number(k.id)===Number(s.id)}" data-par-child="${k.id}">${esc(k.name)}<small>Class ${esc(k.cls)} · ${esc(k.admissionNo)}</small></button>`).join('')}</div>
      <p class="muted">${kids.length>1?'Choose a child to update every page in this portal.':'Only children linked to your account are shown.'}</p></div>
    <div class="grid">
      <div class="card stat"><b>${esc(s.cls)}</b><span>Class / section · ${esc(store.get('currentAcademicYear','2026–27'))}</span></div>
      <div class="card stat"><b>${recs.length?rate+'%':'—'}</b><span>Attendance ${recs.length?'to date':'not recorded yet'}</span></div>
      <div class="card stat"><b>${results.length?parAvg(results)+'%':'—'}</b><span>Published academic average</span></div>
      <div class="card stat"><b>${inr(due)}</b><span>Pending fee dues</span></div></div>
    <div class="cols"><div class="card"><h2>Child overview</h2><div class="table-wrap"><table>
        <tr><th>Name</th><td>${esc(s.name)}</td></tr><tr><th>Class / roll</th><td>${esc(s.cls)} · Roll ${esc(s.roll)}</td></tr>
        <tr><th>Admission no.</th><td>${esc(s.admissionNo)}</td></tr><tr><th>Status</th><td>${esc(s.status)} · enrolled ${parDate(s.enrolled)}</td></tr>
        <tr><th>Parent / guardian</th><td>${esc(parent.name)} (${esc(parent.relationship)})</td></tr></table></div></div>
      <div class="card"><h2>Attendance summary</h2>
        <div class="activity"><span>Today</span><b>${todayStatus?esc(PAR_ATT[todayStatus]||todayStatus):'Not marked yet'}</b></div>
        <div class="activity"><span>Present / late days</span><b>${recs.filter(([,d])=>d[s.id]==='P'||d[s.id]==='L').length}</b></div>
        <div class="activity"><span>Days absent</span><b>${recs.filter(([,d])=>d[s.id]==='A').length}</b></div>
        ${recs.length&&rate<75?`<p class="notice">Attendance is ${rate}%, below the 75% school threshold.</p>`:''}
        <button class="btn sm alt" data-m="Attendance Monitoring">View attendance</button></div></div>
    <div class="cols"><div class="card"><h2>Academic performance</h2>${parSubjects(results).slice(0,4).map(x=>parBar(x.avg,x.subject,x.avg<60)).join('')||'<div class="empty">Published results will appear here.</div>'}<button class="btn sm alt" data-m="Academic Performance">View performance</button></div>
      <div class="card"><h2>Upcoming examinations</h2>${upcoming.map(e=>`<div class="activity"><span><b>${esc(e.name)}</b><br><small>${parDate(e.date)} · Class ${esc(e.class)}</small></span><button class="btn sm alt" data-m="Academic Performance">Details</button></div>`).join('')||'<div class="empty">No examinations are scheduled.</div>'}</div></div>
    <div class="cols"><div class="card"><h2>Fee status</h2>
        <div class="activity"><span>Annual fee</span><b>${inr(s.fee)}</b></div><div class="activity"><span>Paid</span><b>${inr(s.paid)}</b></div><div class="activity"><span>Pending dues</span><b>${inr(due)}</b></div>
        ${due>0?`<p class="notice">Fee dues of ${inr(due)} are pending for ${esc(s.name)}.</p>`:'<p class="muted">All fees are paid. Thank you.</p>'}<button class="btn sm alt" data-m="Fees & Payments">View fees</button></div>
      <div class="card"><h2>Notifications</h2>${notes.map(n=>`<p class="notice"><b>${esc(n.title)}</b><br>${esc(n.text)}</p>`).join('')||'<p class="muted">You are up to date.</p>'}<button class="btn sm alt" data-m="Notifications & Alerts">All notifications</button></div></div>
    <div class="cols"><div class="card"><h2>Upcoming events</h2>${events.map(e=>`<div class="activity"><span><b>${esc(e.title)}</b><br><small>${esc(e.type)} · ${parDate(e.date)}</small></span></div>`).join('')||'<div class="empty">No upcoming events.</div>'}<button class="btn sm alt" data-m="Calendar & Events">Open calendar</button></div>
      <div class="card"><h2>School updates</h2>${updates.map(n=>`<article class="notice"><b>${esc(n.title)}</b><div>${esc(n.description||'School announcement')}</div><small>${parDate(n.date)}</small></article>`).join('')||'<div class="empty">No published updates right now.</div>'}</div></div>`;
}

// ---------- 2. Attendance Monitoring (view only) ----------
function parAttendance(s){
  const recs=attRecords(s),periods=parPeriodRecords(s),rate=attendanceRate(s.id),months=[...new Set(recs.map(([d])=>d.slice(0,7)))];
  const f=months.includes(parFilter.attMonth)?parFilter.attMonth:'',shown=recs.filter(([d])=>!f||d.startsWith(f));
  const dailyStatus=date=>studentDailyAttendance(s.id,date);
  const presentDays=recs.filter(([date])=>dailyStatus(date)?.present>0).length;
  const absentDays=recs.filter(([date])=>dailyStatus(date)?.absent>0&&dailyStatus(date)?.present===0).length;
  const excusedDays=recs.filter(([date])=>dailyStatus(date)?.excused>0&&dailyStatus(date)?.present===0&&dailyStatus(date)?.absent===0).length;
  const ok=r=>r.filter(([,d])=>d[s.id]==='P'||d[s.id]==='L').length,cnt=(r,v)=>r.filter(([,d])=>d[s.id]===v).length;
  const label=mo=>new Date(mo+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const absences=recs.filter(([date])=>dailyStatus(date)?.status==='Absent').slice(0,5);
  return `<div class="grid"><div class="card stat"><b>${periods.length?rate+'%':'—'}</b><span>Period attendance rate</span></div><div class="card stat"><b>${periods.filter(row=>row.statuses[s.id]==='P'||row.statuses[s.id]==='L').length}</b><span>Periods present / late</span></div><div class="card stat"><b>${periods.filter(row=>row.statuses[s.id]==='A').length}</b><span>Periods absent</span></div><div class="card stat"><b>${recs.length}</b><span>Days with attendance</span></div></div>
    ${periods.length&&rate<75?`<p class="notice">${esc(s.name)}’s period attendance is ${rate}%, below the 75% school threshold.</p>`:''}
    <div class="card" data-ptab="Overview"><h2>Absence notifications</h2>${absences.map(([date])=>`<p class="notice">${esc(s.name)} was absent for all recorded periods on <b>${parDate(date)}</b>.</p>`).join('')||'<p class="muted">No fully absent days have been recorded.</p>'}</div><br>
    <div class="card" data-ptab="Overview"><h2>Monthly daily summary</h2><div class="table-wrap"><table><tr><th>Month</th><th>Days recorded</th><th>Days present / partial</th><th>Days absent</th><th>Excused only</th></tr>${parRows(months.map(mo=>{const dates=recs.filter(([date])=>date.startsWith(mo));return `<tr><td>${esc(label(mo))}</td><td>${dates.length}</td><td>${dates.filter(([date])=>dailyStatus(date)?.present>0).length}</td><td>${dates.filter(([date])=>dailyStatus(date)?.status==='Absent').length}</td><td>${dates.filter(([date])=>dailyStatus(date)?.status==='Excused').length}</td></tr>`;}),5,'No attendance has been recorded yet.')}</table></div></div><br>
    <div class="card" data-ptab="Period history"><div class="bar"><h2>Period-wise attendance history</h2><label>Month<select id="parAttMonth"><option value="">All months</option>${months.map(mo=>`<option value="${mo}" ${mo===f?'selected':''}>${esc(label(mo))}</option>`).join('')}</select></label></div>
      <p class="muted">Each row represents one timetable period. Attendance is view-only for parents.</p>${rowFilterBar('parattp','Search period, subject or teacher…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Period</th><th>Class</th><th>Subject</th><th>Teacher</th><th>Status</th></tr>${parRows(periods.filter(row=>!f||row.date.startsWith(f)).map(row=>`<tr data-f data-date="${esc(row.date)}"><td>${parDate(row.date)}</td><td>${esc(row.period)}</td><td>${esc(row.class)}</td><td>${esc(row.subject)}</td><td>${esc(row.teacher)}</td><td>${parTag(PAR_ATT[row.statuses[s.id]],row.statuses[s.id]==='P'||row.statuses[s.id]==='L')}</td></tr>`),6,'No period attendance records for this selection.')}</table></div></div>`;
}

// ---------- 3. Academic Performance ----------
function parAcademic(s){
  const results = studentPublishedResults(s.id), subjects = parSubjects(results), avg = parAvg(results);
  const assessments = [...new Set(results.map(r=>r.assessment))].map(a=>({a, avg:parAvg(results.filter(r=>r.assessment===a))}));
  const schedule = exams.filter(e=>e.class===s.cls).sort((a,b)=>a.date.localeCompare(b.date));
  const withRemarks = results.filter(r=>r.teacherRemarks||r.principalRemarks);
  return `<div class="grid"><div class="card stat"><b>${results.length?avg+'%':'—'}</b><span>Published average</span></div><div class="card stat"><b>${results.length?gradeFor(avg):'—'}</b><span>Overall grade</span></div><div class="card stat"><b>${subjects.length}</b><span>Subjects with results</span></div><div class="card stat"><b>${schedule.filter(e=>e.date>=today).length}</b><span>Upcoming examinations</span></div></div>
    <div class="cols" data-ptab="Performance"><div class="card"><h2>Subject performance</h2>${subjects.map(x=>parBar(x.avg,`${x.subject} (${x.grade})`,x.avg<60)).join('')||'<div class="empty">Published results will appear here.</div>'}</div>
      <div class="card"><h2>Performance trend</h2>${assessments.length>1?assessments.map(x=>parBar(x.avg,x.a,x.avg<60)).join('')+'<p class="muted">Average by assessment, in the order published.</p>':assessments.length?parBar(assessments[0].avg,assessments[0].a)+'<p class="muted">A trend appears once more assessments are published.</p>':'<div class="empty">No trend data yet.</div>'}</div></div>
    <div class="card" data-ptab="Exam schedule"><h2>Examination schedule & instructions</h2><div class="table-wrap"><table><tr><th>Examination</th><th>Date</th><th>Class</th><th>Instructions</th><th>Status</th></tr>${parRows(schedule.map(e=>`<tr><td>${esc(e.name)}</td><td>${parDate(e.date)}</td><td>${esc(e.class)}</td><td>${esc(e.instructions||'Bring required stationery and arrive before the scheduled start time.')}</td><td>${parTag(e.published?'Results published':e.status,e.published)}</td></tr>`),5,'No examinations are scheduled for this class.')}</table></div></div><br>
    <div class="card" data-ptab="Results & report card"><div class="bar"><h2>Examination results & grades</h2><button class="btn alt" data-par-report="all" ${results.length?'':'disabled'}>Download report card</button></div>
      ${rowFilterBar('paracad','Search subject or assessment…',false)}<div class="table-wrap"><table><tr><th>Assessment</th><th>Subject</th><th>Marks</th><th>Percentage</th><th>Grade</th></tr>${parRows(results.map(r=>`<tr data-f><td>${esc(r.assessment)}</td><td>${esc(r.subject)}</td><td>${r.marks} / ${r.max}</td><td>${parPct(r)}%</td><td>${gradeFor(parPct(r))}</td></tr>`),5,'Published results will appear here.')}</table></div>
      <p class="muted">Only results published by the school are shown. Grades: A 90–100 · B 75–89 · C 60–74 · D below 60. Marks cannot be edited from this portal.</p></div><br>
    <div class="card" data-ptab="Results & report card"><h2>Teacher remarks</h2>${withRemarks.map(r=>`<article class="notice"><b>${esc(r.subject)} · ${esc(r.assessment)}</b><div>${esc(r.teacherRemarks||'—')}</div>${r.principalRemarks?`<small>Principal: ${esc(r.principalRemarks)}</small>`:''}</article>`).join('')||'<p class="muted">No remarks have been published.</p>'}</div><br>
    <div class="card" data-ptab="Results & report card"><h2>Report card</h2><p class="muted">EduNext School · ${esc(store.get('currentAcademicYear','2026–27'))} · ${esc(s.name)} · Class ${esc(s.cls)}</p>${results.length?`<p>Overall: <b>${avg}%</b> · Grade <b>${gradeFor(avg)}</b></p>`:'<p class="muted">The report card is available once results are published.</p>'}<button class="btn sm" data-par-report="all" ${results.length?'':'disabled'}>Download report card</button></div><br>
    <div class="card" data-ptab="Academic history"><h2>Academic history</h2>${historyTable(s)}</div>`;
}

// ---------- 4. Timetable (subjects, class and teacher name only) ----------
function parTimetable(s){
  const slots = timetable.filter(t=>t.class===s.cls).sort((a,b)=>String(a.period).localeCompare(String(b.period)));
  const todayName = new Date().toLocaleDateString('en-US',{weekday:'long'}), day = PAR_DAYS.includes(parFilter.ttDay) ? parFilter.ttDay : (PAR_DAYS.includes(todayName) ? todayName : 'Monday');
  const updates = recentActivities.filter(a=>/timetable/i.test(a.text));
  const weekly = `<div class="table-wrap"><table><tr><th>Day</th><th>Subjects and teachers</th></tr>${PAR_DAYS.map(d=>{const r=slots.filter(t=>t.day===d);return `<tr><td>${d}</td><td>${r.map(t=>`<div>${esc(t.subject)} <small class="muted">· ${esc(t.teacher)}</small></div>`).join('')||'<span class="muted">No classes</span>'}</td></tr>`;}).join('')}</table></div>`;
  const daily = `<div class="table-wrap"><table><tr><th>Subject</th><th>Class</th><th>Teacher</th></tr>${parRows(slots.filter(t=>t.day===day).map(t=>`<tr><td>${esc(t.subject)}</td><td>${esc(t.class)}</td><td>${esc(t.teacher)}</td></tr>`),3,'No classes are scheduled for this day.')}</table></div>`;
  return `<div class="card"><div class="bar"><h2>Class timetable · ${esc(s.cls)}</h2><label>View<select id="parTtMode">${opts(['Weekly','Daily'],parFilter.ttMode)}</select></label>${parFilter.ttMode==='Daily'?`<label>Day<select id="parTtDay">${opts(PAR_DAYS,day)}</select></label>`:''}</div>${slots.length?(parFilter.ttMode==='Daily'?daily:weekly):'<div class="empty">No timetable has been published for this class.</div>'}</div><br>
    <div class="card"><h2>Timetable changes & updates</h2>${updates.map(u=>`<div class="activity"><span>${esc(u.text)}</span><small>${esc(u.time)}</small></div>`).join('')||'<p class="muted">No timetable changes have been announced.</p>'}</div>`;
}

// ---------- 5. Fees & Payments ----------
function parFees(s){
  const due = s.fee - s.paid, tx = pays.filter(p=>Number(p.sid)===Number(s.id)).sort((a,b)=>b.date.localeCompare(a.date));
  const status = due===0 ? 'Paid' : s.paid ? 'Partially paid' : 'Pending';
  const notes = []; if (due>0) notes.push(`Fee dues of ${inr(due)} are pending for ${s.name}.`); if (tx[0]) notes.push(`Last payment: ${inr(tx[0].amt)} on ${tx[0].date} (receipt ${tx[0].rcpt}).`);
  return `<div class="grid"><div class="card stat"><b>${inr(s.fee)}</b><span>Annual fee</span></div><div class="card stat"><b>${inr(s.paid)}</b><span>Paid to date</span></div><div class="card stat"><b>${inr(due)}</b><span>Pending dues</span></div><div class="card stat"><b>${esc(status)}</b><span>Payment status</span></div></div>
    <div class="card" data-ptab="Fee statement"><h2>Fee statement & breakdown</h2><div class="table-wrap"><table><tr><th>Fee item</th><th>Amount</th><th>Payment status</th></tr>
      <tr><td>Annual school fee · ${esc(s.cls)}</td><td>${inr(s.fee)}</td><td>${parTag(status,due===0)}</td></tr><tr><td>Payments received</td><td>${inr(s.paid)}</td><td>${tx.length} transaction(s)</td></tr><tr><td>Outstanding dues</td><td>${inr(due)}</td><td>${due===0?'No dues':'Pending'}</td></tr></table></div>
      <p class="muted">Fee figures come from the school’s student fee record.</p><button class="btn" data-par-open="parPayDialog" ${due<=0?'disabled':''}>Pay online</button></div><br>
    <div class="card" data-ptab="Fee statement"><h2>Fee notifications</h2>${notes.map(n=>`<p class="notice">${esc(n)}</p>`).join('')||'<p class="muted">No fee notifications.</p>'}</div><br>
    <div class="card" data-ptab="Payments & receipts"><h2>Payment history & receipts</h2>${rowFilterBar('parfees','Search receipt or payment mode…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Receipt</th><th>Amount</th><th>Mode</th><th>Status</th><th></th></tr>${parRows(tx.map(p=>`<tr data-f data-date="${esc(p.date)}"><td>${parDate(p.date)}</td><td>${esc(p.rcpt)}</td><td>${inr(p.amt)}</td><td>${esc(p.mode)}</td><td>${parTag('Paid',true)}</td><td><button class="btn sm alt" data-par-receipt="${p.id}">Download receipt</button></td></tr>`),6,'No payments have been recorded.')}</table></div></div>
    <dialog id="parPayDialog" class="simple-dialog"><h2>Pay fees online</h2><p>${esc(s.name)} · outstanding <b>${inr(due)}</b></p><p class="muted">Demo payment: no real gateway is connected and no money is charged. The payment is recorded so the school’s Accountant can see it.</p>
      <form id="parPayForm" class="inline-form"><label>Amount (₹)<input type="number" name="amt" min="1" max="${Math.max(due,1)}" step="1" value="${due}" required></label><label>Payment method<select name="mode"><option>UPI</option><option>Card</option><option>Net banking</option></select></label><button class="btn">Pay now</button><button type="button" class="btn alt" data-par-close="parPayDialog">Cancel</button></form></dialog>`;
}

// ---------- 6. Leave Management ----------
function parLeave(s){
  const leaves = parLeaves(s), decided = leaves.filter(l=>l.status!=='Pending').slice(0,3);
  return `<div class="card" data-ptab="Apply for leave"><h2>Apply for ${esc(s.name)}’s leave</h2><p class="muted">Enter the dates and reason. The school reviews the request and the decision appears below.</p>
      <form id="parLeaveForm" class="inline-form"><label>Start date<input type="date" name="start" min="${today}" required></label><label>End date<input type="date" name="end" min="${today}" required></label><label>Reason<textarea name="reason" required maxlength="500"></textarea></label><button class="btn">Submit leave application</button></form></div><br>
    ${decided.map(l=>`<p class="notice" data-ptab="Leave history">Leave ${esc(l.status.toLowerCase())} for ${parDate(l.start)} to ${parDate(l.end)}${l.message?': '+esc(l.message):''}</p>`).join('')}
    <div class="card" data-ptab="Leave history"><h2>Leave application history</h2>${rowFilterBar('parleave','Search reason or status…',false)}<div class="table-wrap"><table><tr><th>Submitted</th><th>Dates</th><th>Reason</th><th>Status</th><th>School response</th></tr>${parRows(leaves.map(l=>`<tr data-f><td>${parDate(l.createdAt)}</td><td>${parDate(l.start)} to ${parDate(l.end)}</td><td>${esc(l.reason)}</td><td>${parTag(l.status,l.status==='Approved'?true:l.status==='Rejected'?false:undefined)}</td><td>${esc(l.message||'—')}</td></tr>`),5,'No leave applications yet.')}</table></div></div>`;
}

// ---------- 7. Parent-Teacher Communication ----------
function parCommunication(s){
  const parent = linkedParent(), teachers = parTeachersFor(s.cls);
  const msgs = parentMessages.filter(m=>Number(m.parentId)===Number(parent.id) && (!m.studentId || Number(m.studentId)===Number(s.id))).sort((a,b)=>Number(a.id)-Number(b.id));
  const who = m => m.from==='parent' ? `You → ${esc(m.teacher||'School office')}` : m.from==='teacher' ? esc(m.teacher) : 'School';
  const available = teacherMeetings.filter(x=>x.status==='Available' && x.class===s.cls && x.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
  const mine = teacherMeetings.filter(x=>x.status!=='Available' && Number(x.parentId)===Number(parent.id) && Number(x.studentId)===Number(s.id)).sort((a,b)=>b.date.localeCompare(a.date));
  return `<div class="card" data-ptab="Messages"><h2>Messages</h2><p class="muted">School messages, class messages and your conversations with ${esc(s.name)}’s teachers.</p><div class="message-list">${msgs.map(m=>`<article><b>${who(m)}</b><p>${esc(m.text)}</p><small>${esc(m.time)}</small></article>`).join('')||'<div class="empty">No messages yet.</div>'}</div>
      <form id="parMessageForm" class="inline-form"><label>Send to<select name="to"><option value="school">School office</option>${teachers.map(t=>`<option value="${esc(t.teacher)}">${esc(t.teacher)} · ${esc(t.subjects)}</option>`).join('')}</select></label><label>Message<textarea name="text" required maxlength="600"></textarea></label><button class="btn">Send message</button></form>
      <p class="muted">Only teachers who teach ${esc(s.name)}’s class are listed. No private teacher details are shared.</p></div><br>
    <div class="card" data-ptab="Meetings"><h2>Book a parent-teacher meeting</h2><p class="muted">Available times for Class ${esc(s.cls)}.</p><div class="table-wrap"><table><tr><th>Teacher</th><th>Date & time</th><th>Duration</th><th>Book for</th><th></th></tr>${parRows(available.map(x=>`<tr><td>${esc(x.teacher)}</td><td>${parDate(x.date)} · ${esc(x.time)}</td><td>${esc(x.duration||20)} min</td><td><select id="meetingChild-${esc(x.id)}"><option value="${s.id}">${esc(s.name)}</option></select></td><td><button type="button" class="btn sm" data-book-meeting="${esc(x.id)}">Book slot</button></td></tr>`),5,'No meeting times are available right now.')}</table></div></div><br>
    <div class="card" data-ptab="Meetings"><h2>Meeting schedule & notes</h2><div class="table-wrap"><table><tr><th>Teacher</th><th>Date & time</th><th>Status</th><th>Meeting notes / follow-up</th></tr>${parRows(mine.map(x=>`<tr><td>${esc(x.teacher)}</td><td>${parDate(x.date)} · ${esc(x.time)}</td><td>${parTag(x.status,x.status==='Completed'?true:x.status==='Cancelled'?false:undefined)}</td><td>${esc(x.followUp||'—')}</td></tr>`),4,'No meetings booked yet.')}</table></div><p class="muted">Only the follow-up shared by the teacher is shown here.</p></div>`;
}

// ---------- 8. Notifications & Alerts ----------
function parNotifications(s){
  const n = [], add = (cat,title,text,date,tone) => n.push({cat,title,text,date:date||today,tone:tone||''}), parent = linkedParent();
  const recs = attRecords(s), rate = attendanceRate(s.id), results = studentPublishedResults(s.id), due = s.fee - s.paid;
  if (parTodayStatus(s)==='Absent') add('Attendance','Absent today',`${s.name} was marked absent today.`,today,'bad');
  recs.filter(([,d])=>d[s.id]==='A').slice(0,3).forEach(([d])=>add('Attendance','Absence recorded',`${s.name} was absent on ${parDate(d)}.`,d));
  if (recs.length && rate<75) add('Attendance','Low attendance',`Attendance is ${rate}%, below the 75% threshold.`,today,'bad');
  exams.filter(e=>e.class===s.cls && e.date>=today && e.date<=addDays(30)).forEach(e=>add('Examination',e.name,`Scheduled for ${parDate(e.date)}.`,e.date));
  results.slice(-3).forEach(r=>add('Academic','Result published',`${r.assessment} · ${r.subject}: ${r.marks}/${r.max} (${gradeFor(parPct(r))}).`));
  if (results.length && parAvg(results)<60) add('Academic','Academic alert',`The published average is ${parAvg(results)}%. Consider speaking with the class teacher.`,today,'bad');
  if (due>0) add('Fee','Fee reminder',`${inr(due)} is pending for ${s.name}.`,today,'warn');
  pays.filter(p=>Number(p.sid)===Number(s.id)).slice(-2).forEach(p=>add('Fee','Payment received',`${inr(p.amt)} received (receipt ${p.rcpt}).`,p.date));
  parCalendarItems(s).filter(e=>e.type==='School event').slice(0,3).forEach(e=>add('Event',e.title,`On ${parDate(e.date)}.`,e.date));
  publishedSchoolRecords('News & Announcements').slice(0,3).forEach(x=>add('School update',x.title,x.description||'School announcement',x.date));
  parLeaves(s).filter(l=>l.status!=='Pending').slice(0,3).forEach(l=>add('Leave',`Leave ${l.status.toLowerCase()}`,`${parDate(l.start)} to ${parDate(l.end)}${l.message?' · '+l.message:''}`,l.createdAt,l.status==='Rejected'?'bad':''));
  teacherMeetings.filter(m=>Number(m.parentId)===Number(parent.id)&&Number(m.studentId)===Number(s.id)&&m.status!=='Available').forEach(m=>add('Meeting',`Meeting ${m.status.toLowerCase()}`,`${m.teacher} · ${parDate(m.date)} ${m.time}${m.followUp?' · Follow-up: '+m.followUp:''}`,m.date));
  parDocList(s).all.filter(d=>d.status==='Verified').slice(0,2).forEach(d=>add('Document','Document verified',`${d.name} has been verified by the school.`,d.date||today));
  return n.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
function parNotifView(s){
  const all = parNotifications(s), cats = [...new Set(all.map(x=>x.cat))], f = cats.includes(parFilter.notifCat) ? parFilter.notifCat : '';
  const shown = all.filter(x=>(!f||x.cat===f) && parentNotifPrefs[PAR_PREF_OF[x.cat]] !== false);
  return `<div class="card" data-ptab="Alerts"><div class="bar"><h2>Alerts & notifications</h2><label>Category<select id="parNotifCat"><option value="">All categories</option>${cats.map(c=>`<option ${c===f?'selected':''}>${esc(c)}</option>`).join('')}</select></label></div>
      ${cardFilterBar('parnotif','Search alerts…')}${shown.map(x=>`<article class="par-notif ${x.tone}" data-ftext="${esc((x.cat+' '+x.title+' '+x.text).toLowerCase())}"><div><span class="chip">${esc(x.cat)}</span><b>${esc(x.title)}</b><p>${esc(x.text)}</p></div><small>${parDate(x.date)}</small></article>`).join('')||'<div class="empty">No notifications for this selection.</div>'}</div><br>
    <div class="card" data-ptab="Preferences"><h2>Notification preferences</h2><p class="muted">Choose which alerts you receive for your children. Leave, meeting and document updates are always shown.</p>
      <div class="par-prefs">${PAR_PREF_CATS.map(([k,l])=>`<label class="par-pref"><input type="checkbox" data-par-pref="${k}" ${parentNotifPrefs[k]!==false?'checked':''}> ${esc(l)}</label>`).join('')}</div>
      <h3>Delivery channels</h3><div class="par-prefs">${[['app','In-app'],['email','Email'],['sms','SMS']].map(([k,l])=>`<label class="par-pref"><input type="checkbox" data-par-pref="${k}" ${parentNotifPrefs[k]?'checked':''}> ${l}</label>`).join('')}</div><p class="muted">Email and SMS delivery are previews in this demo.</p></div>`;
}

// ---------- 9. Calendar & Events ----------
function parCalendarItems(s){
  const parent = linkedParent();
  const items = [
    ...exams.filter(e=>e.class===s.cls).map(e=>({id:`exam-${e.id}`,title:e.name,type:'Examination',date:e.date,description:e.instructions||'Check the examination schedule and arrive prepared.'})),
    ...teacherMeetings.filter(m=>Number(m.parentId)===Number(parent.id)&&Number(m.studentId)===Number(s.id)&&['Booked','Completed'].includes(m.status)).map(m=>({id:`ptm-${m.id}`,title:`Parent-teacher meeting · ${m.teacher}`,type:'Parent-teacher meeting',date:m.date,description:`Booked for ${s.name} at ${m.time}${m.status==='Completed'?' (completed)':''}.`})),
    ...teacherMeetings.filter(m=>m.status==='Available'&&m.class===s.cls).map(m=>({id:`ptm-open-${m.id}`,title:`Meeting time available · ${m.teacher}`,type:'Parent-teacher meeting',date:m.date,description:`${m.time} (${m.duration||20} min). Book it from Parent-Teacher Communication.`})),
    ...publishedSchoolRecords('Events & Calendar').map(e=>({id:`event-${e.id}`,title:e.title,type:/holiday|break/i.test(e.title)?'Holiday':'School event',date:e.date,description:e.description||'School event details will be shared by the school.'})),
    {id:'academic-term-2',title:'Term 2 begins',type:'Academic date',date:'2027-01-04',description:'First day of Term 2.'}
  ];
  if (!items.some(e=>/winter break/i.test(e.title))) items.push({id:'holiday-winter-break',title:'Winter break',type:'Holiday',date:'2026-12-25',description:'School holiday; Term 2 resumes on 4 January.'});
  return items.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
}
function parCalendar(s){
  const all = parCalendarItems(s), types = [...new Set(all.map(e=>e.type))], f = types.includes(parFilter.calType) ? parFilter.calType : '', items = all.filter(e=>!f||e.type===f);
  const mine = all.filter(e=>parentReminders.includes(e.id));
  const count = t => all.filter(e=>e.type===t).length;
  return `<div class="grid"><div class="card stat"><b>${all.length}</b><span>Upcoming dates</span></div><div class="card stat"><b>${count('Examination')}</b><span>Examination dates</span></div><div class="card stat"><b>${count('Parent-teacher meeting')}</b><span>Meeting dates</span></div><div class="card stat"><b>${count('School event')+count('Holiday')}</b><span>Events & holidays</span></div></div>
    ${mine.length?`<div class="card"><h2>Important reminders</h2>${mine.map(e=>`<div class="activity"><span><b>${esc(e.title)}</b><br><small>${esc(e.type)} · ${parDate(e.date)}</small></span><button class="btn sm alt" data-par-reminder="${esc(e.id)}">Remove</button></div>`).join('')}</div><br>`:''}
    <div class="card student-calendar"><div class="student-calendar-heading"><div><h2>School calendar</h2><p class="muted">Examinations, parent-teacher meetings, events and holidays for Class ${esc(s.cls)}.</p></div><label class="bar-label">Show<select id="parCalType"><option value="">All dates</option>${types.map(t=>`<option ${t===f?'selected':''}>${esc(t)}</option>`).join('')}</select></label></div>
      ${cardFilterBar('parcal','Search events…')}${items.map(e=>{const d=new Date(e.date+'T00:00'),on=parentReminders.includes(e.id);return `<article class="student-calendar-item" data-ftext="${esc((e.title+' '+e.type+' '+e.description).toLowerCase())}"><div class="student-calendar-date"><b>${d.toLocaleDateString('en-IN',{day:'2-digit'})}</b><span>${d.toLocaleDateString('en-IN',{month:'short'})}</span></div>
        <div class="student-calendar-info"><span class="chip">${esc(e.type)}</span><div class="student-calendar-title"><h3>${esc(e.title)}</h3><button type="button" class="student-reminder-icon ${on?'is-set':''}" data-par-reminder="${esc(e.id)}" aria-label="${on?'Remove':'Set'} reminder for ${esc(e.title)}" title="${on?'Reminder set':'Set reminder'}">${reminderBell}</button></div><p>${esc(e.description)}</p><small>${d.toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</small></div>
        <div class="student-calendar-actions"><button type="button" class="btn sm alt" data-par-event="${esc(e.id)}">Details →</button></div></article>`;}).join('')||'<div class="empty">No upcoming dates for this selection.</div>'}</div>
    <dialog id="parEventDialog" class="simple-dialog"><div id="parEventDetail"></div><button type="button" class="btn alt" data-par-close="parEventDialog">Close</button></dialog>`;
}

// ---------- 10. Documents (view / download only) ----------
function parDocList(s){
  const parent = linkedParent(), apps = applications.filter(a=>Number(a.studentId)===Number(s.id)||(a.name===s.name&&(a.guardian||'')===parent.name));
  const own = (s.documents||[]).map(d=>({name:d.name, status:d.status, date:d.uploadedAt, url:d.dataUrl, kind:'student'}));
  const adm = apps.flatMap(a=>(a.documents||[]).map(d=>({name:d.name, status:d.status, date:'', url:'', kind:'admission', ref:a.id})));
  const all = [...own, ...adm], cert = all.filter(d=>/certificate/i.test(d.name));
  return {all, certificates:cert, student:own.filter(d=>!cert.includes(d)), admission:adm.filter(d=>!cert.includes(d))};
}
function parDocTable(rows, empty){
  return `<div class="table-wrap"><table><tr><th>Document</th><th>Date / reference</th><th>Status</th><th></th></tr>${parRows(rows.map(d=>`<tr><td>${esc(d.name)}</td><td>${esc(d.date?parDate(d.date):d.ref||'—')}</td><td>${parTag(d.status,d.status==='Verified')}</td><td>${d.url?`<a class="btn sm alt" href="${esc(d.url)}" target="_blank" rel="noopener">View</a>`:'<span class="muted">Held by the school</span>'}</td></tr>`),4,empty)}</table></div>`;
}
function parDocuments(s){
  const docs = parDocList(s), results = studentPublishedResults(s.id), terms = [...new Set(results.map(r=>r.assessment))], tx = pays.filter(p=>Number(p.sid)===Number(s.id)).sort((a,b)=>b.date.localeCompare(a.date));
  const notes = docs.all.map(d=>d.status==='Verified'?`${d.name} has been verified by the school.`:`${d.name} is waiting for school verification.`);
  return `<div class="card" data-ptab="Report cards & receipts"><h2>Report cards</h2><div class="table-wrap"><table><tr><th>Report card</th><th>Year</th><th></th></tr>${parRows([...terms.map(t=>`<tr><td>${esc(t)} report card</td><td>${esc(store.get('currentAcademicYear','2026–27'))}</td><td><button class="btn sm alt" data-par-report="${esc(t)}">Download</button></td></tr>`),...(results.length?[`<tr><td>Consolidated report card</td><td>${esc(store.get('currentAcademicYear','2026–27'))}</td><td><button class="btn sm alt" data-par-report="all">Download</button></td></tr>`]:[])],3,'Report cards appear once results are published.')}</table></div></div><br>
    <div class="card" data-ptab="Report cards & receipts"><h2>Fee receipts</h2><div class="table-wrap"><table><tr><th>Receipt</th><th>Date</th><th>Amount</th><th></th></tr>${parRows(tx.map(p=>`<tr><td>${esc(p.rcpt)}</td><td>${parDate(p.date)}</td><td>${inr(p.amt)}</td><td><button class="btn sm alt" data-par-receipt="${p.id}">Download</button></td></tr>`),4,'No receipts yet.')}</table></div></div><br>
    <div class="card" data-ptab="Certificates & documents"><h2>Certificates</h2>${parDocTable(docs.certificates,'No certificates are on file.')}</div><br>
    <div class="card" data-ptab="Certificates & documents"><h2>Student documents</h2>${parDocTable(docs.student,'No student documents are on file.')}</div><br>
    <div class="card" data-ptab="Certificates & documents"><h2>Admission documents</h2>${parDocTable(docs.admission,'No admission documents are linked to this child.')}</div><br>
    <div class="card" data-ptab="Notifications"><h2>Document notifications</h2>${notes.map(n=>`<p class="notice">${esc(n)}</p>`).join('')||'<p class="muted">No document updates.</p>'}</div>`;
}

// ---------- 11. Parent Support ----------
function parSupportView(s){
  const parent = linkedParent(), mine = parentSupport.filter(r=>Number(r.parentId)===Number(parent.id)).sort((a,b)=>Number(b.id)-Number(a.id));
  return `<div class="card par-faq" data-ptab="FAQ & assistant"><h2>Frequently asked questions</h2>${PAR_FAQ.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div><br>
    <div class="card" data-ptab="Support requests"><h2>Submit a support request</h2><form id="parSupportForm" class="inline-form"><label>Category<select name="category">${opts(PAR_SUPPORT_CATS)}</select></label><label>Subject<input name="subject" required maxlength="120"></label><label>Details<textarea name="details" required maxlength="1000"></textarea></label><button class="btn">Submit request</button></form><p class="muted">Related child: ${esc(s.name)}.</p></div><br>
    <div class="card" data-ptab="Support requests"><h2>My support requests</h2>${mine.map(r=>{const kid=students.find(x=>Number(x.id)===Number(r.studentId));return `<article class="case"><div><b>${esc(r.subject)}</b>${parTag(r.status,r.status==='Resolved'?true:undefined)}<p class="muted">${esc(r.category)}${kid?' · '+esc(kid.name):''} · ${parDate(r.createdAt)}</p><p>${esc(r.details)}</p>${(r.responses||[]).map(x=>`<div class="message-list"><article><b>${esc(x.by)}</b><p>${esc(x.text)}</p><small>${esc(x.time)}</small></article></div>`).join('')||'<p class="muted">No response yet.</p>'}</div></article>`;}).join('')||'<div class="empty">You have not submitted any support requests.</div>'}</div>`;
}

// ---------- small hooks used by the Principal and Teacher panels ----------
function studentLeaveReviewCard(){
  const pend = studentLeaves.filter(l=>l.status==='Pending'), done = studentLeaves.filter(l=>l.status!=='Pending').slice(0,5), nm = id => students.find(x=>Number(x.id)===Number(id));
  return `<br><div class="card"><h2>Student leave requests</h2><p class="muted">Requests submitted by parents and students. Decisions appear in the parent portal.</p><div class="table-wrap"><table><tr><th>Student</th><th>Dates</th><th>Reason</th><th>Submitted by</th><th></th></tr>${parRows(pend.map(l=>`<tr><td>${esc(nm(l.studentId)?.name||'Student')}<br><small>${esc(nm(l.studentId)?.cls||'')}</small></td><td>${esc(l.start)} to ${esc(l.end)}</td><td>${esc(l.reason)}</td><td>${l.appliedBy==='parent'?'Parent':'Student'}</td><td><button class="btn sm" data-par-leave="${l.id}:Approved">Approve</button> <button class="btn sm bad" data-par-leave="${l.id}:Rejected">Reject</button></td></tr>`),5,'No pending leave requests.')}</table></div>
    ${done.length?`<h3>Recent decisions</h3>${done.map(l=>`<div class="activity"><span>${esc(nm(l.studentId)?.name||'Student')} · ${esc(l.start)} to ${esc(l.end)}</span>${parTag(l.status,l.status==='Approved')}</div>`).join('')}`:''}</div>`;
}
function parentSupportCard(onlyParentId){
  const nm = id => parents.find(p=>Number(p.id)===Number(id))?.name || 'Parent', kid = id => students.find(s=>Number(s.id)===Number(id))?.name || '';
  return `<br><div class="card"><h2>Parent support requests</h2><p class="muted">Requests from the Parent Support module. Replies are visible to the parent.</p>${parentSupport.filter(r=>onlyParentId===undefined||Number(r.parentId)===Number(onlyParentId)).sort((a,b)=>Number(b.id)-Number(a.id)).map(r=>`<article class="case"><div><b>${esc(r.subject)}</b>${parTag(r.status,r.status==='Resolved'?true:undefined)}<p class="muted">${esc(nm(r.parentId))}${kid(r.studentId)?' · '+esc(kid(r.studentId)):''} · ${esc(r.category)} · ${esc(r.createdAt)}</p><p>${esc(r.details)}</p>${(r.responses||[]).map(x=>`<div class="message-list"><article><b>${esc(x.by)}</b><p>${esc(x.text)}</p><small>${esc(x.time)}</small></article></div>`).join('')}</div><div><button class="btn sm" data-par-support-reply="${r.id}">Respond</button></div></article>`).join('')||'<div class="empty">No support requests from parents.</div>'}</div>
    <dialog id="parSupportReplyDialog" class="simple-dialog"><h2>Respond to support request</h2><form id="parSupportReplyForm" class="inline-form"><input type="hidden" name="id"><label>Response<textarea name="text" required maxlength="800"></textarea></label><label>Status<select name="status">${opts(['Open','In progress','Resolved'],'In progress')}</select></label><button class="btn">Send response</button><button type="button" class="btn alt" data-par-close="parSupportReplyDialog">Cancel</button></form></dialog>`;
}
function teacherParentMessagesCard(){
  const classes = new Set(teacherClasses()), me = teacherName();
  const msgs = parentMessages.filter(m=>m.teacher===me && students.some(s=>Number(s.id)===Number(m.studentId) && classes.has(s.cls))).sort((a,b)=>Number(b.id)-Number(a.id));
  const par = id => parents.find(p=>Number(p.id)===Number(id))?.name || 'Parent', kid = id => students.find(s=>Number(s.id)===Number(id))?.name || 'Student';
  return `<br><div class="card" data-ptab="Messages from parents"><h2>Messages from parents</h2><p class="muted">Messages parents send to you about students in your classes. Parent contact details are not shared.</p><div class="table-wrap"><table><tr><th>When</th><th>From</th><th>Student</th><th>Message</th><th></th></tr>${parRows(msgs.map(m=>`<tr><td>${esc(m.time)}</td><td>${m.from==='teacher'?'You':esc(par(m.parentId))}</td><td>${esc(kid(m.studentId))}</td><td>${esc(m.text)}</td><td>${m.from==='parent'?`<button class="btn sm" data-par-reply="${m.parentId}:${m.studentId}">Reply</button>`:''}</td></tr>`),5,'No messages from parents.')}</table></div></div>
    <dialog id="parReplyDialog" class="simple-dialog"><h2>Reply to parent</h2><form id="parReplyForm" class="inline-form"><input type="hidden" name="parentId"><input type="hidden" name="studentId"><label>Reply<textarea name="text" required maxlength="600"></textarea></label><button class="btn">Send reply</button><button type="button" class="btn alt" data-par-close="parReplyDialog">Cancel</button></form></dialog>`;
}

// ---------- events ----------
const parCsvReport = (s, which) => {
  const rows = studentPublishedResults(s.id).filter(r=>which==='all'||r.assessment===which);
  downloadCSV(`${slug(s.name)}-${slug(which==='all'?'report-card':which)}.csv`, [['Student',s.name],['Class',s.cls],['Admission number',s.admissionNo],['Academic year',store.get('currentAcademicYear','2026–27')],[],['Assessment','Subject','Marks','Percentage','Grade','Teacher remarks','Principal remarks'],...rows.map(r=>[r.assessment,r.subject,`${r.marks}/${r.max}`,`${parPct(r)}%`,gradeFor(parPct(r)),r.teacherRemarks,r.principalRemarks])]);
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  const isParent = state.panel==='parent', s = isParent ? parChild() : null;
  if (d.parClose){ $('#'+d.parClose)?.close(); return; }
  if (d.parOpen){ $('#'+d.parOpen)?.showModal(); return; }
  if (d.parChild && isParent){
    if (!parentChildren().some(k=>Number(k.id)===Number(d.parChild))){ toast('That child is not linked to your account.'); return; }
    store.set('parentChildId', Number(d.parChild)); render(); toast('Showing '+parChild().name); return;
  }
  if (d.parReport && s){ if (!studentPublishedResults(s.id).length){ toast('No published results yet.'); return; } parCsvReport(s, d.parReport); return; }
  if (d.parReceipt && s){
    const p = pays.find(x=>Number(x.id)===Number(d.parReceipt) && Number(x.sid)===Number(s.id)); if (!p){ toast('Receipt not found.'); return; }
    downloadCSV(`${p.rcpt||'receipt'}.csv`, [['School fee receipt'],['Student',s.name],['Admission number',s.admissionNo],['Receipt',p.rcpt],['Date',p.date],['Amount',inr(p.amt)],['Payment mode',p.mode],['Status','Paid']]); return;
  }
  if (d.parReminder && s){
    const id = d.parReminder; parentReminders = parentReminders.includes(id) ? parentReminders.filter(x=>x!==id) : [...parentReminders, id];
    parSaveOwn(); render(); toast(parentReminders.includes(id) ? 'Reminder set' : 'Reminder removed'); return;
  }
  if (d.parEvent && s){
    const ev = parCalendarItems(s).find(x=>x.id===d.parEvent); if (!ev){ toast('Event details are no longer available.'); return; }
    $('#parEventDetail').innerHTML = `<span class="chip">${esc(ev.type)}</span><h2>${esc(ev.title)}</h2><p class="muted">${esc(new Date(ev.date+'T00:00').toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'}))}</p><p>${esc(ev.description)}</p>`;
    $('#parEventDialog').showModal(); return;
  }
  if (d.parLeave && state.panel==='principal'){
    const [id,status] = d.parLeave.split(':'), l = studentLeaves.find(x=>String(x.id)===id);
    if (!l || l.status!=='Pending'){ toast('This leave request is no longer pending.'); return; }
    l.status = status; l.message = status==='Approved' ? 'Approved by the school.' : 'Not approved. Please contact the school office.';
    save(); logActivity(`Leave ${status.toLowerCase()} for ${students.find(x=>Number(x.id)===Number(l.studentId))?.name||'student'}`); render(); toast('Leave '+status.toLowerCase()); return;
  }
  if (d.parSupportReply && state.panel==='principal'){ const f = $('#parSupportReplyForm'); f.reset(); f.elements.id.value = d.parSupportReply; $('#parSupportReplyDialog').showModal(); return; }
  if (d.parReply && state.panel==='teacher'){ const [pid,sid] = d.parReply.split(':'), f = $('#parReplyForm'); f.reset(); f.elements.parentId.value = pid; f.elements.studentId.value = sid; $('#parReplyDialog').showModal(); return; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (state.panel==='parent'){
    if (t.id==='parAttMonth'){ parFilter.attMonth = t.value; render(); }
    if (t.id==='parTtMode'){ parFilter.ttMode = t.value; render(); }
    if (t.id==='parTtDay'){ parFilter.ttDay = t.value; render(); }
    if (t.id==='parNotifCat'){ parFilter.notifCat = t.value; render(); }
    if (t.id==='parCalType'){ parFilter.calType = t.value; render(); }
    if (t.dataset.parPref){ parentNotifPrefs[t.dataset.parPref] = t.checked; parSaveOwn(); toast('Notification preference saved'); render(); }
  }
});
// Forms: captured first so the shared submit handler in app.js does not also run for them.
const PAR_FORMS = {
  parPayForm: f => {
    const s = parChild(); if (!s) return; const due = s.fee - s.paid, amt = Number(f.get('amt'));
    if (!(amt>0) || amt>due){ toast('Enter an amount up to the pending dues of '+inr(due)+'.'); return; }
    s.paid += amt; pays.push({id:Date.now(), sid:s.id, amt, mode:'Online · '+f.get('mode'), date:today, rcpt:'RC-'+(1001+pays.length)});
    save(); logActivity(`Online fee payment of ${inr(amt)} for ${s.name}`); render(); toast('Payment recorded (demo gateway)');
  },
  parLeaveForm: f => {
    const s = parChild(), parent = linkedParent(), start = String(f.get('start')), end = String(f.get('end')), reason = String(f.get('reason')).trim();
    if (!s) return; if (start>end){ toast('The end date must be on or after the start date.'); return; }
    studentLeaves.unshift({id:Date.now(), studentId:s.id, start, end, reason, status:'Pending', message:'Awaiting school review.', createdAt:today, appliedBy:'parent', parentId:parent.id});
    save(); logActivity(`Leave requested for ${s.name} by parent`); render(); toast('Leave application submitted');
  },
  parMessageForm: f => {
    const s = parChild(), parent = linkedParent(), to = String(f.get('to')), text = String(f.get('text')).trim(); if (!s || !text) return;
    const msg = {id:Date.now(), parentId:parent.id, from:'parent', studentId:s.id, text, time:new Date().toLocaleString()};
    if (to!=='school'){ if (!parTeachersFor(s.cls).some(t=>t.teacher===to)){ toast('Choose a teacher of your child’s class.'); return; } msg.teacher = to; }
    parentMessages.push(msg); save(); render(); toast(to==='school' ? 'Message sent to the school' : 'Message sent to '+to);
  },
  parSupportForm: f => {
    const s = parChild(), parent = linkedParent(); if (!s) return;
    parentSupport.push({id:Date.now(), parentId:parent.id, studentId:s.id, category:String(f.get('category')), subject:String(f.get('subject')).trim(), details:String(f.get('details')).trim(), status:'Open', createdAt:today, responses:[]});
    parSaveOwn(); logActivity(`Parent support request: ${String(f.get('subject')).trim()}`); render(); toast('Support request submitted');
  },
  parSupportReplyForm: f => {
    if (state.panel!=='principal') return; const r = parentSupport.find(x=>String(x.id)===String(f.get('id'))); if (!r){ toast('Request not found.'); return; }
    r.responses.push({by:'School office', text:String(f.get('text')).trim(), time:today}); r.status = String(f.get('status')); parSaveOwn(); render(); toast('Response sent to parent');
  },
  parReplyForm: f => {
    if (state.panel!=='teacher') return; const kid = students.find(s=>Number(s.id)===Number(f.get('studentId')));
    if (!kid || !teacherClasses().includes(kid.cls)){ toast('This student is not in your classes.'); return; }
    parentMessages.push({id:Date.now(), parentId:Number(f.get('parentId')), from:'teacher', teacher:teacherName(), studentId:kid.id, text:String(f.get('text')).trim(), time:new Date().toLocaleString()});
    save(); render(); toast('Reply sent to parent');
  }
};
document.addEventListener('submit', e => {
  const h = PAR_FORMS[e.target.id]; if (!h) return;
  e.preventDefault(); e.stopPropagation(); h(new FormData(e.target));
}, true);
