/* Principal panel: card directories and in-panel detail views (students, guardians, teachers, applications).
 * Everything renders inside #view, so the sidebar and header stay in place. Uses app.js / parent.js globals. */
const pdir = {cls:'__none', tab:'students', psub:'directory', query:'', filter:'', view:null, dtab:''};
let principalAppOpen = null;

const pdInitials = name => String(name||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const pdTag = (text,good) => `<span class="tag ${good?'p':'a'}">${esc(text)}</span>`;
const pdFacts = rows => `<dl class="pd-facts">${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v===0?0:v||'—')}</dd></div>`).join('')}</dl>`;
const pdTable = (heads,rows,empty) => rows.length?`<div class="table-wrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:`<div class="empty">${empty}</div>`;
const pdTabs = (tabs,active,attr) => `<div class="principal-directory-tabs" role="tablist">${tabs.map(([id,label,count])=>`<button type="button" role="tab" aria-selected="${active===id}" ${attr}="${id}" class="${active===id?'active':''}">${label}${count===undefined?'':`<span>${count}</span>`}</button>`).join('')}</div>`;
const pdCard = ({attr,title,sub,lines,tag,actions=''}) => `<article class="pd-card"><button type="button" class="pd-open" ${attr}><span class="pd-avatar" aria-hidden="true">${esc(pdInitials(title))}</span><span class="pd-title"><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>${tag}<span class="pd-lines">${lines.map(([k,v])=>`<span><em>${esc(k)}</em>${esc(v||'—')}</span>`).join('')}</span></button>${actions?`<div class="pd-actions">${actions}</div>`:''}</article>`;
const pdGrid = (cards,empty) => cards.length?`<div class="pd-grid">${cards.join('')}</div>`:`<div class="empty">${empty}</div>`;
const pdHead = (crumb,title,sub,actions) => `<nav class="pd-crumb"><button type="button" class="btn sm alt" data-pback="1">← Back</button><span>${esc(crumb)} / <b>${esc(title)}</b></span></nav><div class="pd-head"><span class="pd-avatar" aria-hidden="true">${esc(pdInitials(title))}</span><div><h2>${esc(title)}</h2><p class="muted">${esc(sub)}</p></div><div class="pd-head-actions">${actions}</div></div>`;

const pdStudentActions = s => `<button type="button" class="btn sm alt" data-sedit="${s.id}">Edit</button><button type="button" class="btn sm" data-promote="${s.id}">Promote</button><button type="button" class="btn sm alt" data-del="${s.id}">Delete</button>`;
const pdParentAction = p => p.virtual?`<button type="button" class="btn sm alt" data-parentcreate="${esc(p.name)}">Create profile</button>`:`<button type="button" class="btn sm alt" data-parentaccount="${p.id}">${p.portalEnabled?'Disable':'Enable'} portal</button>`;
function pdChildren(parent,pool=students){
  const ids=(parent.childIds||[]).map(Number), name=String(parent.name||'').trim().toLowerCase();
  return pool.filter(s=>ids.includes(Number(s.id))||Number(s.parentId)===Number(parent.id)||String(s.guardian||'').trim().toLowerCase()===name);
}
function pdMessages(ids,empty){
  const rows=parentMessages.filter(m=>!m.teacher&&ids.includes(Number(m.parentId))).slice().reverse().slice(0,8);
  return `<div class="message-list">${rows.map(m=>`<article><b>${m.from==='parent'?'From parent':'To parent'}: ${esc(parents.find(p=>Number(p.id)===Number(m.parentId))?.name||'Parent')}</b><p>${esc(m.text)}</p><small>${esc(m.time)}</small></article>`).join('')||`<div class="empty">${empty}</div>`}</div>`;
}
function pdMessageCard(list,empty){
  const real=list.filter(p=>!p.virtual);
  return `<div class="card principal-parent-communication"><h3>School-parent communication</h3>
    <form id="principalMessageForm" class="inline-form"><label>Parent / guardian<select name="parentId" required>${real.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')||'<option value="">Create a guardian profile first</option>'}</select></label><label>Message<textarea name="text" required maxlength="600" placeholder="Write a school update or reply…"></textarea></label><button class="btn" ${real.length?'':'disabled'}>Send message</button></form>
    ${pdMessages(real.map(p=>Number(p.id)),empty)}</div>`;
}

function pdStudentPage(s){
  const tabs=[['profile','Profile'],['academics','Academics'],['attendance','Attendance'],['fees','Fees'],['documents','Documents'],['welfare','Welfare & library'],['ai','AI summary']];
  const tab=pdir.dtab||'profile'; let body='';
  if(tab==='profile'){
    const guardians=parents.filter(p=>pdChildren(p,[s]).length);
    body=pdFacts([['Student ID',s.studentCode],['Admission number',s.admissionNo],['Roll number',s.roll],['Class / section',s.cls],['Enrolled',s.enrolled],['Status',s.status],['Guardian',s.guardian],['Relationship',s.relationship],['Guardian phone',s.phone]])
      +(guardians.length?`<h3>Linked guardian profiles</h3>${guardians.map(p=>`<button type="button" class="btn sm alt" data-popen="parent:${p.id}">${esc(p.name)}</button>`).join(' ')}`:'');
  }else if(tab==='academics'){
    body=`<h3>Enrollment & academic history</h3>${historyTable(s)}<h3>Published results</h3>${pdTable(['Assessment','Subject','Marks','Grade','Teacher remarks'],studentPublishedResults(s.id).map(r=>[esc(r.assessment),esc(r.subject),`${r.marks} / ${r.max}`,gradeFor(r.marks/r.max*100),esc(r.teacherRemarks||'—')]),'No published results yet.')}`;
  }else if(tab==='attendance'){
    const rows=studentAttendanceEntries(s.id).sort((a,b)=>b.date.localeCompare(a.date));
    body=pdFacts([['Attendance rate',rows.length?`${attendanceRate(s.id)}%`:'—'],['Entries on record',rows.length]])+pdTable(['Date','Period','Subject','Status'],rows.slice(0,30).map(r=>[esc(r.date),esc(r.period),esc(r.subject),({P:'Present',A:'Absent',L:'Late',E:'Excused'})[r.status]]),'No attendance recorded yet.');
  }else if(tab==='fees'){
    body=pdFacts([['Annual fee',inr(s.fee||0)],['Paid',inr(s.paid||0)],['Pending',inr((s.fee||0)-(s.paid||0))]])+'<h3>Receipts</h3>'+pdTable(['Receipt','Amount','Mode','Date'],pays.filter(p=>Number(p.sid)===Number(s.id)).map(p=>[esc(p.rcpt),inr(p.amt),esc(p.mode),esc(p.date)]),'No receipts recorded.');
  }else if(tab==='documents'){
    body=documentTable(s,true);
  }else if(tab==='welfare'){
    body='<h3>Complaints & discipline</h3>'+pdTable(['Category','Summary','Status','Date'],disciplineCases.filter(c=>Number(c.studentId)===Number(s.id)).map(c=>[esc(c.category),esc(c.summary),esc(c.status),esc(c.date)]),'No cases recorded.')
      +'<h3>Library loans</h3>'+pdTable(['Book','Due','Status'],libraryLoans.filter(l=>Number(l.studentId)===Number(s.id)).map(l=>[esc(libraryItems.find(b=>b.id===l.bookId)?.title||'Unknown'),esc(l.due),esc(l.status)]),'No library loans.');
  }else body='<div id="studentProfileDetail"></div>';
  return pdHead('Students',s.name,`${s.admissionNo||'—'} · Class ${s.cls} · ${s.status||'Active'}`,pdStudentActions(s))+pdTabs(tabs,tab,'data-pdtab')+body;
}
function pdParentPage(p){
  const kids=pdChildren(p), tabs=[['profile','Profile'],['children','Linked children',kids.length]];
  if(!p.virtual)tabs.push(['messages','Messages & AI draft'],['support','Support requests']);
  const tab=tabs.some(t=>t[0]===pdir.dtab)?pdir.dtab:'profile';
  const body=tab==='profile'?pdFacts([['Relationship',p.relationship],['Email',p.email],['Phone',p.phone],['Portal access',p.virtual?'Profile not yet created':p.portalEnabled?'Enabled':'Not created']])
    :tab==='children'?pdGrid(kids.map(s=>pdCard({attr:`data-popen="student:${s.id}"`,title:s.name,sub:`Class ${s.cls} · Roll ${s.roll}`,tag:pdTag(s.status||'Active',s.status==='Active'),lines:[['Admission no.',s.admissionNo],['Fees pending',inr((s.fee||0)-(s.paid||0))]]})),'No linked children.')
    :tab==='messages'?pdMessageCard([p],'No messages with this guardian yet.')
    :parentSupportCard(p.id);
  return pdHead('Parents / Guardians',p.name,p.relationship||'Parent / guardian',pdParentAction(p))+pdTabs(tabs,tab,'data-pdtab')+body;
}
function pdTeacherPage(name){
  const t=employees.find(e=>e.name===name), slots=timetable.filter(x=>x.teacher===name), tab=pdir.dtab||'profile';
  const body=tab==='profile'?pdFacts([['Role',t?.role||'Teacher'],['Employee ID',t?.id],['Employment status',t?.employmentStatus],['Email',t?.email],['Phone',t?.phone],['Subjects',[...new Set(slots.map(x=>x.subject))].join(', ')],['Assigned classes',[...new Set(slots.map(x=>x.class))].join(', ')]])
    :pdTable(['Class','Day','Period','Subject','Room'],slots.slice().sort((a,b)=>a.class.localeCompare(b.class)||a.day.localeCompare(b.day)).map(x=>[esc(x.class),esc(x.day),esc(x.period),esc(x.subject),esc(x.room||'—')]),'No timetable slots assigned.');
  return pdHead('Teachers',name,t?.role||'Teacher','')+pdTabs([['profile','Profile'],['classes','Assigned classes',slots.length]],tab,'data-pdtab')+body;
}

function pdListing(){
  if(pdir.cls==='__none')return `<div class="principal-directory-empty"><span>⌖</span><h3>Select a class to open its directory</h3><p>Choose one class card above to see its students, parents and assigned teachers.</p></div>`;
  const cls=pdir.cls, list=principalClassStudents(cls), guardians=principalParentsForClass(cls), teachers=principalTeachersForClass(cls);
  const q=pdir.query.trim().toLowerCase(), f=pdir.filter;
  let body='', sub='';
  if(pdir.tab==='students'){
    body=pdGrid(list.filter(s=>(!f||s.status===f)&&`${s.name} ${s.cls} ${s.roll} ${s.admissionNo||''} ${s.studentCode||''} ${s.guardian||''} ${s.phone||''}`.toLowerCase().includes(q))
      .map(s=>pdCard({attr:`data-popen="student:${s.id}"`,title:s.name,sub:`Class ${s.cls} · Roll ${s.roll}`,tag:pdTag(s.status||'Active',s.status==='Active'),lines:[['Admission no.',s.admissionNo],['Guardian',s.guardian],['Documents to verify',String((s.documents||[]).filter(d=>d.status!=='Verified').length)]],actions:pdStudentActions(s)})),'No students match this class and search.');
  }else if(pdir.tab==='parents'){
    sub=pdTabs([['directory','Directory'],['messages','Messages'],['support','Support requests']],pdir.psub,'data-psub');
    body=(pdir.psub==='messages'?pdMessageCard(guardians,'No messages for this class yet.'):pdir.psub==='support'?parentSupportCard():
      pdGrid(guardians.filter(p=>(!f||(f==='Enabled')===!!p.portalEnabled)&&`${p.name} ${p.email||''} ${p.phone||''} ${p.relationship||''} ${pdChildren(p,list).map(s=>s.name).join(' ')}`.toLowerCase().includes(q))
        .map(p=>pdCard({attr:`data-popen="parent:${esc(p.id)}"`,title:p.name,sub:p.relationship||'Parent / guardian',tag:pdTag(p.portalEnabled?'Portal enabled':'No portal',p.portalEnabled),lines:[['Phone',p.phone],['Children',pdChildren(p,list).map(s=>`${s.name} (${s.cls})`).join(', ')]],actions:pdParentAction(p)})),'No parents / guardians match this class and search.'));
  }else{
    const subjectsOf=n=>[...new Set(timetable.filter(x=>x.teacher===n&&(cls==='__all'||x.class===cls)).map(x=>x.subject))];
    body=pdGrid(teachers.filter(n=>(!f||subjectsOf(n).includes(f))&&`${n} ${subjectsOf(n).join(' ')}`.toLowerCase().includes(q)).map(n=>{
      const t=employees.find(e=>e.name===n);
      return pdCard({attr:`data-popen="teacher:${esc(n)}"`,title:n,sub:t?.role||'Teacher',tag:pdTag(t?.employmentStatus||'Assigned',!t||t.employmentStatus==='Active'),lines:[['Subjects',subjectsOf(n).join(', ')],['Classes',[...new Set(timetable.filter(x=>x.teacher===n&&(cls==='__all'||x.class===cls)).map(x=>x.class))].join(', ')]]});
    }),'No teachers match this class and search.');
  }
  $('#principalDirectoryTop').innerHTML=`<div class="principal-directory-heading"><h2>${esc(cls==='__all'?'All Classes':`Class ${cls}`)}</h2></div>${pdTabs([['students','Students',list.length],['parents','Parents / Guardians',guardians.length],['teachers','Teachers',teachers.length]],pdir.tab,'data-principal-tab')}${sub}`;
  return body;
}

function drawPrincipalDirectory(){
  const panel=$('#principalStudentGuardianContent'); if(!panel)return;
  pdir.query=$('#principalDirectorySearch').value;
  let page='';
  if(pdir.view){
    const {type,id}=pdir.view;
    const record=type==='student'?students.find(s=>String(s.id)===id)
      :type==='parent'?(parents.find(p=>String(p.id)===id)||principalParentsForClass('__all').find(p=>String(p.id)===id))
      :principalTeachersForClass('__all').includes(id)?id:null;
    if(record)page=type==='student'?pdStudentPage(record):type==='parent'?pdParentPage(record):pdTeacherPage(record);
    else pdir.view=null;
  }
  $('#principalDirectoryBrowse').hidden=!!page;
  if(!page){
    const [label,options]=pdir.tab==='students'?['Student status',['Active','Inactive','Graduated']]
      :pdir.tab==='parents'?['Portal access',['Enabled','Not created']]
      :['Subject',[...new Set(timetable.map(x=>x.subject))].sort()];
    if(!options.includes(pdir.filter))pdir.filter='';
    $('#principalDirectoryFilterLabel').textContent=label;
    $('#principalDirectoryStatus').innerHTML=`<option value="">All</option>${opts(options,pdir.filter)}`;
    $('#principalDirectoryClassCards').innerHTML=principalDirectoryClassCards(pdir.cls);
  }
  // Search and filter sit with the records; they stay outside the redrawn area so typing keeps focus.
  $('.principal-directory-filters').hidden=!!page||pdir.cls==='__none'||(pdir.tab==='parents'&&pdir.psub!=='directory');
  $('#principalDirectoryTop').innerHTML='';
  panel.innerHTML=page||pdListing();
  if(pdir.view?.type==='parent')window.setPrincipalDraftParent?.(pdir.view.id);
  window.dispatchEvent(new Event('principal-directory-updated'));
  const aiBox=$('#studentProfileDetail');
  if(aiBox&&pdir.view?.type==='student')window.mountStudentSummary?.(pdir.view.id);
}

function principalApplicationsHTML(matched){
  const status=$('#appStatus')?.value||'';
  const actions=x=>{
    const verified=x.documents.length>0&&x.documents.every(d=>d.status==='Verified');
    return `${x.status==='Under review'?`<button type="button" class="btn sm" data-appstatus="${x.id}:Approved">Approve</button><button type="button" class="btn sm bad" data-appstatus="${x.id}:Declined">Decline</button>`:''}${x.status==='Approved'&&!x.studentId?`<button type="button" class="btn sm" data-convert="${x.id}" ${verified?'':'disabled'}>Create student</button>`:''}${x.studentId?'<span class="tag p">Student created</span>':''}`;
  };
  const open=applications.find(x=>x.id===principalAppOpen);
  if(open)return pdHead('Applications',open.name,`${open.id} · Class ${open.classApplied} · ${open.status}`,actions(open))
    +pdFacts([['Guardian',open.guardian],['Relationship',open.relationship],['Email',open.email],['Phone',open.phone],['Admission fee',inr(open.fee||0)],['Source',open.source]])
    +'<h3>Documents</h3>'+pdTable(['Document','Status',''],open.documents.map(d=>[esc(d.name),pdTag(d.status,d.status==='Verified'),`<button type="button" class="btn sm alt" data-appdoc="${open.id}:${esc(d.name)}">${d.status==='Verified'?'Verified':'Verify'}</button>`]),'No documents.');
  return pdGrid(matched.filter(x=>!status||x.status===status).map(x=>pdCard({attr:`data-appopen="${x.id}"`,title:x.name,sub:`${x.id} · Class ${x.classApplied}`,tag:pdTag(x.status,x.status==='Approved'),lines:[['Phone',x.phone],['Documents verified',`${x.documents.filter(d=>d.status==='Verified').length} / ${x.documents.length}`]],actions:actions(x)})),'No applications match this search.');
}

// Called first by the app.js click handler (Principal panel only). Returns true when handled.
function principalUiClick(t){
  const d=t.dataset;
  if(d.attclass!==undefined){pattClass=d.attclass;render();return true;}
  if(d.principalClass!==undefined){pdir.cls=d.principalClass;pdir.tab='students';pdir.filter='';drawer&&drawer();$('#principalStudentGuardianContent')?.scrollIntoView({behavior:'smooth',block:'start'});return true;}
  if(d.principalTab){pdir.tab=d.principalTab;pdir.psub='directory';pdir.filter='';drawer&&drawer();return true;}
  if(d.psub){pdir.psub=d.psub;drawer&&drawer();return true;}
  if(d.popen){const i=d.popen.indexOf(':');pdir.view={type:d.popen.slice(0,i),id:d.popen.slice(i+1)};pdir.dtab='';drawer&&drawer();$('#principalStudentGuardianContent')?.scrollIntoView({block:'start'});return true;}
  if(d.pdtab){pdir.dtab=d.pdtab;drawer&&drawer();return true;}
  if(d.appopen){principalAppOpen=d.appopen;drawer&&drawer();return true;}
  if(d.pback){pdir.view=null;principalAppOpen=null;drawer&&drawer();return true;}
  return false;
}

// ---------- class filters for attendance, timetable, marks and fees (kept while the page is open) ----------
let pattClass='__none', pattDate='', ptimeClass='';
const pfilters={}; // key -> {cls, q}

function principalAttendanceClassCards(){
  const card=(key,label,list,periods)=>`<button type="button" class="principal-class-card ${pattClass===key?'selected':''}" data-attclass="${esc(key)}" aria-pressed="${pattClass===key}">
    <span class="principal-class-card-top"><span class="principal-class-icon">${key==='__all'?'▦':'⌂'}</span><span class="principal-class-open">${pattClass===key?'Selected':'Open class'} →</span></span>
    <strong>${esc(label)}</strong><span class="principal-class-card-sub">${list} students · ${periods} periods submitted today</span></button>`;
  const todays=periodAttendance.filter(r=>r.date===today);
  return `<div class="principal-class-grid">${card('__all','All Classes',students.length,todays.length)}${principalDirectoryClasses().map(c=>card(c,c,principalClassStudents(c).length,todays.filter(r=>r.class===c).length)).join('')}</div>`;
}

const pfStudentOptions=f=>`<option value="">All students</option>${(state.panel==='teacher'?teacherAssignedStudents():students).filter(s=>!f.cls||s.cls===f.cls).sort((a,b)=>a.name.localeCompare(b.name)).map(s=>`<option value="${s.id}" ${String(s.id)===f.student?'selected':''}>${esc(s.name)}</option>`).join('')}`;
function principalFilterBar(key,placeholder,byStudent){
  const f=pfilters[key]||(pfilters[key]={cls:'',student:'',q:''});
  return `<div class="bar" data-pfilter="${key}"><select data-pf="cls" aria-label="${state.panel==='hr'?'Filter by department':'Filter by class'}"><option value="">${state.panel==='hr'?'All departments':'All classes'}</option>${opts(state.panel==='teacher'?teacherClasses():state.panel==='hr'?hrDepartments():principalDirectoryClasses(),f.cls)}</select>${byStudent?`<select data-pf="student" aria-label="Filter by student name">${pfStudentOptions(f)}</select>`:''}${placeholder?`<input type="search" data-pf="q" value="${esc(f.q)}" placeholder="${esc(placeholder)}">`:''}</div>`;
}

// Hides table rows (marked with data-cls) that don't match the bar in the same card.
function applyPrincipalFilter(bar){
  const f=pfilters[bar.dataset.pfilter], q=f.q.trim().toLowerCase(), card=bar.closest('.card');
  let shown=0;
  card.querySelectorAll('tr[data-cls]').forEach(row=>{
    const match=(!f.cls||row.dataset.cls===f.cls)&&(!f.student||row.dataset.student===f.student)&&row.textContent.toLowerCase().includes(q);
    row.hidden=!match; if(match)shown++;
  });
  let note=card.querySelector('.pf-empty');
  if(!note){note=document.createElement('p');note.className='muted pf-empty';note.textContent='No records match this filter.';card.querySelector('.table-wrap')?.after(note);}
  note.hidden=shown>0;
}
document.addEventListener('input',e=>{
  if(e.target.id==='timetableClass')ptimeClass=e.target.value;
  if(e.target.id==='attDate')pattDate=e.target.value;
  const hist=e.target.closest?.('[data-tfilter]');
  if(hist){tfilGet(hist.dataset.tfilter)[e.target.dataset.tf]=e.target.value;applyTeacherHistory(hist);return;}
  const cbar=e.target.closest?.('[data-cfilter]');
  if(cbar){(cfil[cbar.dataset.cfilter]||(cfil[cbar.dataset.cfilter]={q:'',status:''}))[e.target.dataset.cf]=e.target.value;applyCardFilter(cbar);return;}
  const bar=e.target.closest?.('[data-pfilter]'); if(!bar)return;
  const f=pfilters[bar.dataset.pfilter]; f[e.target.dataset.pf]=e.target.value;
  const names=bar.querySelector('[data-pf="student"]');
  if(e.target.dataset.pf==='cls'&&names){f.student='';names.innerHTML=pfStudentOptions(f);}
  applyPrincipalFilter(bar);
},true);

// ---------- Principal, Teacher, Student, Parent, Accountant and HR sidebars: Dashboard, then collapsible sections (one open at a time) ----------
const NAV_SECTIONS={principal:[
  ['Administration',['Fee Oversight','Discipline & Welfare']],
  ['People',['Student & Guardian Management','Admissions Management']],
  ['Academics',['Academic Management','Timetable','Student Attendance','ID Card Attendance','Examination & Assessment','Report Cards','Library']]
],parent:[
  ['My Child',['Attendance Monitoring','Academic Performance','Timetable','Leave Management']],
  ['School Services',['Fees & Payments','Documents','Calendar & Events']],
  ['Communication',['Parent-Teacher Communication','Notifications & Alerts','Parent Support']]
],student:[
  ['Academics',['Attendance','Homework & Assignments','Exams & Results','Library']],
  ['Campus Life',['Events & Calendar','Leave']],
  ['My Account',['Student Profile','Fees & Payments']]
],teacher:[
  ['Teaching',['Timetable','Attendance','Lesson Planning','Homework & Learning Materials']],
  ['Assessment',['Examination & Assessment','Gradebook & Performance','Results']],
  ['Students & Parents',['My Classes','Student Information','Parent-Teacher Meetings']],
  ['My Account',['Leave','Profile & Development']]
],accountant:[
  ['Fees',['Fee Allocation & Billing','Fee Configuration','Fee Dues & Defaulters','Concessions & Scholarships']],
  ['Finance',['Expense & Payment Management','Bank Reconciliation','Financial Accounting','Tax & Compliance']],
  ['Payroll & Reports',['Payroll Coordination','Financial Reports']]
],hr:[
  ['People',['Employee Management','Recruitment & Hiring','Onboarding','Separation & Exit']],
  ['Attendance & Pay',['Employee Attendance','Leave Management','Payroll Management & Compliance']],
  ['Growth & Insights',['Performance & Appraisal','Employee Welfare & Engagement','Employee Self-Service','HR Reports & Analytics']]
]};
let pnavOpen='', pnavMod='';
function sectionNavHTML(navItem){
  const sections=NAV_SECTIONS[state.panel], key=`${state.panel}/${state.mod}`;
  const current=sections.find(([,mods])=>mods.includes(state.mod))?.[0]||'';
  if(pnavMod!==key){pnavMod=key;pnavOpen=current;} // open the section of the page you are on
  return navItem(state.panel==='accountant'?'Finance Dashboard':dashboardModule(state.panel),'Dashboard')+sections.map(([name,mods])=>`<button type="button" class="nav-group${name===current?' has-current':''}" data-navgroup="${name}" aria-expanded="${name===pnavOpen}"><span>${name}</span><i aria-hidden="true">▾</i></button><div class="nav-sub"${name===pnavOpen?'':' hidden'}>${mods.map(m=>navItem(m,m==='Report Cards'?'Results':m)).join('')}</div>`).join('');
}
document.addEventListener('click',e=>{
  const head=e.target.closest('[data-navgroup]'); if(!head)return;
  pnavOpen=pnavOpen===head.dataset.navgroup?'':head.dataset.navgroup;
  document.querySelectorAll('#nav [data-navgroup]').forEach(b=>{const open=b.dataset.navgroup===pnavOpen;b.setAttribute('aria-expanded',open);b.nextElementSibling.hidden=!open;});
});


// ---------- Teacher panel: the same patterns, limited to the teacher's own classes and students ----------
const tdir={kind:'classes',cls:'__none',tabs:{classes:'students',students:'students'},view:null,dtab:'',query:''};
const tfil={}, cfil={}; // filter state per bar key
const tfilGet=k=>tfil[k]||(tfil[k]={q:'',date:''});

function teacherClassCards(selected,withAll=true,attr='data-tclass'){
  const classes=teacherClasses(), roster=teacherAssignedStudents(), schedule=teacherSchedule();
  if(!classes.length)return '<div class="empty">No classes are assigned to this teacher. Class and subject access follows the Principal’s timetable allocations.</div>';
  const card=(key,label,all)=>{
    const slots=schedule.filter(x=>all||x.class===key);
    return `<button type="button" class="principal-class-card ${selected===key?'selected':''}" ${attr}="${esc(key)}" aria-pressed="${selected===key}">
    <span class="principal-class-card-top"><span class="principal-class-icon">${all?'▦':'⌂'}</span><span class="principal-class-open">${selected===key?'Selected':'Open class'} <span aria-hidden="true">→</span></span></span>
    <strong>${esc(label)}</strong><span class="principal-class-card-sub">${all?'All my assigned classes':'Class & section'}</span>
    <span class="principal-class-counts"><span><b>${roster.filter(s=>all||s.cls===key).length}</b> Students</span><span><b>${new Set(slots.map(x=>x.subject)).size}</b> Subjects</span><span><b>${slots.length}</b> Periods</span></span></button>`;
  };
  return `<div class="principal-class-grid">${withAll?card('__all','All Classes',true):''}${classes.map(c=>card(c,c,false)).join('')}</div>`;
}
const tdClassStudents=cls=>teacherAssignedStudents().filter(s=>cls==='__all'||s.cls===cls);

function tdStudentCard(s,kind){
  const results=studentPublishedResults(s.id).filter(r=>teacherCanTeach(s.cls,r.subject));
  const avg=results.length?Math.round(results.reduce((sum,r)=>sum+r.marks/r.max*100,0)/results.length)+'%':'—';
  const lines=kind==='students'?[['Student ID',s.studentCode],['Attendance',attendanceRecordCount(s.id)?attendanceRate(s.id)+'%':'—'],['Published average',avg]]:[['Student ID',s.studentCode],['Admission no.',s.admissionNo]];
  return pdCard({attr:`data-topen="${s.id}"`,title:s.name,sub:`Class ${s.cls} · Roll ${s.roll}`,tag:pdTag(s.status||'Active',s.status==='Active'),lines});
}

function tdStudentPage(s){
  const tabs=[['profile','Profile'],['academics','Academics'],['attendance','Attendance'],['notes','Support notes']];
  const tab=tabs.some(t=>t[0]===tdir.dtab)?tdir.dtab:'profile'; let body='';
  if(tab==='profile'){
    body=pdFacts([['Student ID',s.studentCode],['Admission number',s.admissionNo],['Roll number',s.roll],['Class / section',s.cls],['Enrolled',s.enrolled],['Status',s.status]])
      +`<h3>Assigned subjects</h3><p>${esc(teacherSubjectsFor(s.cls).join(', ')||'No subject allocation.')}</p>`;
  }else if(tab==='academics'){
    body=`<h3>Enrollment & academic history</h3>${historyTable(s)}<h3>Published results in your subjects</h3>`
      +pdTable(['Assessment','Subject','Marks','Grade'],studentPublishedResults(s.id).filter(r=>teacherCanTeach(s.cls,r.subject)).map(r=>[esc(r.assessment),esc(r.subject),`${r.marks} / ${r.max}`,gradeFor(r.marks/r.max*100)]),'No published results for your subjects.');
  }else if(tab==='attendance'){
    const rows=studentAttendanceEntries(s.id).filter(r=>r.teacher===teacherName()).sort((a,b)=>b.date.localeCompare(a.date));
    body=pdFacts([['Attendance rate',attendanceRecordCount(s.id)?`${attendanceRate(s.id)}%`:'—'],['Periods you recorded',rows.length]])
      +pdTable(['Date','Period','Subject','Status'],rows.slice(0,30).map(r=>[esc(r.date),esc(r.period),esc(r.subject),({P:'Present',A:'Absent',L:'Late',E:'Excused'})[r.status]||esc(r.status)]),'No attendance recorded by you yet.');
  }else{
    body=pdTable(['Category','Note','Date'],teacherStudentNotes.filter(n=>Number(n.studentId)===Number(s.id)).sort((a,b)=>b.date.localeCompare(a.date)).map(n=>[esc(n.category),esc(n.text),esc(n.date)]),'No teacher notes for this student.');
  }
  return pdHead(tdir.kind==='students'?'Student information':'My classes',s.name,`${s.admissionNo||'—'} · Class ${s.cls} · ${s.status||'Active'}`,'')+pdTabs(tabs,tab,'data-tdtab')+body;
}

function tdListing(){
  const cls=tdir.cls, tab=tdir.tabs[tdir.kind], q=tdir.query.trim().toLowerCase();
  if(tab==='students'){
    if(cls==='__none')return `<div class="principal-directory-empty"><span>⌖</span><h3>Select a class to open its students</h3><p>Choose one class card above to see the students you teach.</p></div>`;
    return pdGrid(tdClassStudents(cls).filter(s=>`${s.name} ${s.cls} ${s.roll} ${s.admissionNo||''} ${s.studentCode||''}`.toLowerCase().includes(q)).map(s=>tdStudentCard(s,tdir.kind)),'No assigned students match this class and search.');
  }
  if(tab==='subjects'){
    if(cls==='__none')return `<div class="principal-directory-empty"><span>⌖</span><h3>Select a class to see its subjects</h3><p>Choose one class card above.</p></div>`;
    const groups=new Map();
    teacherSchedule().filter(x=>cls==='__all'||x.class===cls).forEach(x=>{const k=`${x.class}|${x.subject}`;if(!groups.has(k))groups.set(k,{cls:x.class,subject:x.subject,periods:0,rooms:new Set()});const g=groups.get(k);g.periods++;if(x.room)g.rooms.add(x.room);});
    return pdTable(['Class','Subject','Weekly periods','Rooms'],[...groups.values()].sort((a,b)=>a.cls.localeCompare(b.cls)||a.subject.localeCompare(b.subject)).map(g=>[esc(g.cls),esc(g.subject),g.periods,esc([...g.rooms].join(', ')||'—')]),'No subjects are allocated to you.');
  }
  const ids=new Set(tdClassStudents(cls==='__none'?'__all':cls).map(s=>Number(s.id)));
  return pdTable(['Student','Category','Note','Date'],teacherStudentNotes.filter(n=>ids.has(Number(n.studentId))).sort((a,b)=>b.date.localeCompare(a.date)).map(n=>[esc(students.find(s=>Number(s.id)===Number(n.studentId))?.name||'Student'),esc(n.category),esc(n.text),esc(n.date)]),'No teacher notes have been added.');
}

function drawTeacherDirectory(){
  const panel=$('#teacherDirContent'); if(!panel)return;
  if(tdir.cls!=='__all'&&tdir.cls!=='__none'&&!teacherClasses().includes(tdir.cls))tdir.cls='__none';
  tdir.query=$('#teacherStudentSearch').value;
  let page='';
  if(tdir.view){
    const s=teacherAssignedStudents().find(x=>String(x.id)===String(tdir.view));
    if(s)page=tdStudentPage(s); else tdir.view=null;
  }
  const tab=tdir.tabs[tdir.kind], notesKind=tdir.kind==='students';
  $('#teacherDirBrowse').hidden=!!page;
  $('#teacherDirTop').hidden=!!page;
  // Search sits with the records; it stays outside the redrawn area so typing keeps focus.
  $('#teacherDirFilters').hidden=!!page||tab!=='students'||tdir.cls==='__none';
  if(!page){
    $('#teacherDirClassCards').innerHTML=teacherClassCards(tdir.cls);
    const count=tdir.cls==='__none'?undefined:tdClassStudents(tdir.cls).length;
    const title=tdir.cls==='__none'?(notesKind?'Student information':'My classes'):tdir.cls==='__all'?'All Classes':`Class ${tdir.cls}`;
    $('#teacherDirTop').innerHTML=`<div class="principal-directory-heading"><h2>${esc(title)}</h2></div>${pdTabs([['students','Students',count],notesKind?['notes','Support notes']:['subjects','Subjects & periods']],tab,'data-ttab')}`;
  }
  panel.innerHTML=page||tdListing();
}

function teacherDirectoryShell(kind){
  if(tdir.kind!==kind){tdir.kind=kind;tdir.view=null;}
  drawer=()=>drawTeacherDirectory();
  const notes=kind==='students';
  return `<div class="principal-directory" id="teacherDirectoryWorkspace">
    <div id="teacherDirBrowse">
      <div class="principal-directory-toolbar"><div><p class="eyebrow">${notes?'STUDENT INFORMATION':'MY CLASSES'}</p><h2>${notes?'Student information':'Class directory'}</h2><p class="muted">${notes?'Only students in your Principal-assigned classes are shown. Parent contact details and internal discipline records are not included.':'Select a class, then open any student card to see the full record.'}</p></div>${notes?`<div class="principal-directory-actions"><button class="btn" id="addTeacherNote" ${teacherAssignedStudents().length?'':'disabled'}>Add student note</button></div>`:''}</div>
      <div id="teacherDirClassCards"></div>
    </div>
    <section class="card principal-directory-panel">
      <div id="teacherDirTop"></div>
      <div class="principal-directory-filters" id="teacherDirFilters"><label class="principal-search-field"><span>Search selected class</span><input id="teacherStudentSearch" type="search" value="${esc(tdir.query)}" placeholder="Search name, admission number or roll…"></label></div>
      <div id="teacherDirContent"></div>
    </section>
  </div>`;
}

// Table rows marked data-f (and data-date, when they have one) are filtered by the search / date bar in the same card.
function rowFilterBar(key,placeholder,withDate){
  const f=tfilGet(key);
  return `<div class="bar" data-tfilter="${key}"><input type="search" data-tf="q" value="${esc(f.q)}" placeholder="${esc(placeholder)}" aria-label="Search records">${withDate?`<label>Date <input type="date" data-tf="date" value="${esc(f.date)}" aria-label="Filter by date"></label>`:''}</div>`;
}
function applyTeacherHistory(bar){
  const card=bar.closest('.card'), f=tfilGet(bar.dataset.tfilter), q=f.q.trim().toLowerCase(), rows=card.querySelectorAll('tr[data-f]');
  if(!rows.length)return;
  let shown=0;
  rows.forEach(row=>{const ok=(!f.date||row.dataset.date===f.date)&&row.textContent.toLowerCase().includes(q);row.hidden=!ok;if(ok)shown++;});
  let note=card.querySelector('.pf-empty');
  if(!note){note=document.createElement('p');note.className='muted pf-empty';note.textContent='No records match this filter.';card.querySelector('.table-wrap')?.after(note);}
  note.hidden=shown>0;
}
// Card lists (e.g. assignments): items marked data-ftext / data-fstatus are filtered by the bar in the same card.
function cardFilterBar(key,placeholder,statuses){
  const f=cfil[key]||(cfil[key]={q:'',status:''});
  return `<div class="bar" data-cfilter="${key}"><input type="search" data-cf="q" value="${esc(f.q)}" placeholder="${esc(placeholder)}" aria-label="Search">${statuses?`<select data-cf="status" aria-label="Filter by status"><option value="">All statuses</option>${opts(statuses,f.status)}</select>`:''}</div>`;
}
function applyCardFilter(bar){
  const card=bar.closest('.card'), f=cfil[bar.dataset.cfilter]||{q:'',status:''}, q=(f.q||'').trim().toLowerCase(), items=card.querySelectorAll('[data-ftext]');
  if(!items.length)return;
  let shown=0;
  items.forEach(el=>{const ok=(!f.status||el.dataset.fstatus===f.status)&&el.dataset.ftext.includes(q);el.style.display=ok?'':'none';if(ok)shown++;});
  let note=card.querySelector('.cf-empty');
  if(!note){note=document.createElement('p');note.className='muted cf-empty';note.textContent='No records match this filter.';bar.after(note);}
  note.hidden=shown>0;
}

// Called by the app.js click handler (Teacher panel only). Returns true when handled.
function teacherUiClick(t){
  const d=t.dataset;
  if(d.tclass!==undefined){tdir.cls=d.tclass;tdir.view=null;drawer&&drawer();$('#teacherDirContent')?.scrollIntoView({behavior:'smooth',block:'start'});return true;}
  if(d.ttab){tdir.tabs[tdir.kind]=d.ttab;drawer&&drawer();return true;}
  if(d.topen){tdir.view=d.topen;tdir.dtab='';drawer&&drawer();$('#teacherDirContent')?.scrollIntoView({block:'start'});return true;}
  if(d.tdtab){tdir.dtab=d.tdtab;drawer&&drawer();return true;}
  if(d.pback&&tdir.view){tdir.view=null;drawer&&drawer();return true;}
  if(d.tattclass!==undefined){teacherSelectedClass=d.tattclass;store.set('teacherSelectedClass',teacherSelectedClass);teacherSelectedPeriod='';render();return true;}
  return false;
}


// ---------- Accountant: choosing a class limits the student (or bill) list in the same form ----------
document.addEventListener('change',e=>{
  const sel=e.target.closest?.('[data-studentclass]'); if(!sel)return;
  const target=sel.closest('form')?.querySelector(`select[name="${sel.dataset.studentclass}"]`); if(!target)return;
  const cls=sel.value;
  if(sel.dataset.kind==='bill')target.innerHTML=accountantState.bills.filter(b=>accountantBillBalance(b)>0&&(!cls||accountantStudent(b.studentId)?.cls===cls)).map(b=>`<option value="${esc(b.id)}">${esc(b.id)} · ${esc(accountantStudentName(b.studentId))} · balance ${inr(accountantBillBalance(b))}</option>`).join('');
  else target.innerHTML=students.filter(s=>!cls||s.cls===cls).map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}${sel.dataset.showfee?` · ${inr(s.fee)}`:''}</option>`).join('');
});

// ---------- HR: Employee Management as department cards, employee cards and a full record view ----------
const hrdir={dept:'__none',view:null,dtab:'',q:'',status:''};
const hrDepartments=()=>[...new Set(employees.map(e=>e.department||'Other'))].sort();
function hrDeptCards(selected){
  const card=(key,label,all)=>{
    const group=employees.filter(e=>all||(e.department||'Other')===key);
    return `<button type="button" class="principal-class-card ${selected===key?'selected':''}" data-hrdept="${esc(key)}" aria-pressed="${selected===key}">
    <span class="principal-class-card-top"><span class="principal-class-icon">${all?'▦':'⌂'}</span><span class="principal-class-open">${selected===key?'Selected':'Open department'} <span aria-hidden="true">→</span></span></span>
    <strong>${esc(label)}</strong><span class="principal-class-card-sub">${all?'Every department':'Department'}</span>
    <span class="principal-class-counts"><span><b>${group.length}</b> Employees</span><span><b>${group.filter(e=>e.employmentStatus==='Active').length}</b> Active</span></span></button>`;
  };
  return `<div class="principal-class-grid">${card('__all','All Departments',true)}${hrDepartments().map(x=>card(x,x,false)).join('')}</div>`;
}
function hrEmployeePage(e){
  const tabs=[['profile','Profile'],['employment','Employment'],['documents','Documents']];
  const tab=tabs.some(t=>t[0]===hrdir.dtab)?hrdir.dtab:'profile'; let body='';
  if(tab==='profile')body=pdFacts([['Employee ID',e.id],['Name',e.name],['Role',e.role],['Department',e.department],['Email',e.email],['Phone',e.phone],['Joined on',e.joinedOn]]);
  else if(tab==='employment')body=pdFacts([['Employment status',e.employmentStatus],['Onboarding',e.onboardingStatus||'Complete'],['Portal access',e.accessEnabled?'Enabled':'Disabled'],['Exit date',e.exitDate]]);
  else body=(e.documents||[]).length?`<div class="pd-docs">${e.documents.map(doc=>`<p>${doc.fileData?`<a href="${esc(doc.fileData)}" download="${esc(doc.fileName)}">${esc(doc.fileName)}</a>`:esc(doc.fileName||doc.name||'Document')}</p>`).join('')}</div>`:'<div class="empty">No documents have been attached to this employee.</div>';
  return pdHead('Employee directory',e.name,`${e.id} · ${e.role||''} · ${e.employmentStatus||''}`,'')+pdTabs(tabs,tab,'data-hrdtab')+body;
}
function drawHrDirectory(){
  const panel=$('#hrDirContent'); if(!panel)return;
  const known=hrDepartments();
  if(hrdir.dept!=='__all'&&hrdir.dept!=='__none'&&!known.includes(hrdir.dept))hrdir.dept='__none';
  hrdir.q=$('#hrEmployeeSearch').value; hrdir.status=$('#hrEmployeeStatus').value;
  let page='';
  if(hrdir.view){const e=employees.find(x=>String(x.id)===String(hrdir.view)); if(e)page=hrEmployeePage(e); else hrdir.view=null;}
  $('#hrDirBrowse').hidden=!!page; $('#hrDirTop').hidden=!!page;
  $('#hrDirFilters').hidden=!!page||hrdir.dept==='__none';
  if(!page){
    $('#hrDirDeptCards').innerHTML=hrDeptCards(hrdir.dept);
    const group=hrdir.dept==='__none'?null:employees.filter(e=>hrdir.dept==='__all'||(e.department||'Other')===hrdir.dept);
    $('#hrDirTop').innerHTML=`<div class="principal-directory-heading"><h2>${hrdir.dept==='__none'?'Employees':hrdir.dept==='__all'?'All Departments':esc(hrdir.dept)}</h2>${group?`<span class="muted">${group.length} employee${group.length===1?'':'s'}</span>`:''}</div>`;
    const q=hrdir.q.trim().toLowerCase();
    panel.innerHTML=!group?`<div class="principal-directory-empty"><span>⌖</span><h3>Select a department to open its employees</h3><p>Choose one department card above.</p></div>`
      :pdGrid(group.filter(e=>(!hrdir.status||e.employmentStatus===hrdir.status)&&`${e.name} ${e.id} ${e.role} ${e.email||''}`.toLowerCase().includes(q)).map(e=>pdCard({attr:`data-hropen="${esc(e.id)}"`,title:e.name,sub:`${e.role||''} · ${e.department||''}`,tag:pdTag(e.employmentStatus||'—',e.employmentStatus==='Active'),lines:[['Employee ID',e.id],['Portal access',e.accessEnabled?'Enabled':'Disabled'],['Contact',e.email]]})),'No employees match this department and search.');
  }else panel.innerHTML=page;
}
function hrEmployeesDirectoryShell(){
  drawer=()=>drawHrDirectory();
  const statuses=[...new Set(employees.map(e=>e.employmentStatus).filter(Boolean))];
  return `<div class="principal-directory" id="hrDirectoryWorkspace" data-ptab="Directory">
    <div id="hrDirBrowse">
      <div class="principal-directory-toolbar"><div><p class="eyebrow">EMPLOYEE MANAGEMENT</p><h2>Employee directory</h2><p class="muted">Teacher and staff records share employee IDs with attendance, leave and payroll. Teacher profile edits update this directory.</p></div></div>
      <div id="hrDirDeptCards"></div>
    </div>
    <section class="card principal-directory-panel">
      <div id="hrDirTop"></div>
      <div class="principal-directory-filters" id="hrDirFilters"><label class="principal-search-field"><span>Search selected department</span><input id="hrEmployeeSearch" type="search" value="${esc(hrdir.q)}" placeholder="Search name, employee ID or role…"></label><label class="principal-search-field"><span>Employment</span><select id="hrEmployeeStatus"><option value="">All statuses</option>${opts(statuses,hrdir.status)}</select></label></div>
      <div id="hrDirContent"></div>
    </section>
  </div>`;
}
document.addEventListener('input',e=>{if((e.target.id==='hrEmployeeSearch'||e.target.id==='hrEmployeeStatus')&&typeof drawer==='function'&&drawer)drawer();});
function hrUiClick(t){
  const d=t.dataset;
  if(d.hrdept!==undefined){hrdir.dept=d.hrdept;hrdir.view=null;drawer&&drawer();$('#hrDirContent')?.scrollIntoView({behavior:'smooth',block:'start'});return true;}
  if(d.hropen){hrdir.view=d.hropen;hrdir.dtab='';drawer&&drawer();$('#hrDirContent')?.scrollIntoView({block:'start'});return true;}
  if(d.hrdtab){hrdir.dtab=d.hrdtab;drawer&&drawer();return true;}
  if(d.pback&&hrdir.view){hrdir.view=null;drawer&&drawer();return true;}
  return false;
}


// ---------- Accountant: Fee Allocation & Billing as class-first student fee records ----------
const feedir={cls:'__none',view:null,dtab:'summary',q:'',status:''};
const feeClasses=()=>[...new Set(students.map(s=>s.cls))].sort();
const feeBills=s=>accountantState.bills.filter(b=>Number(b.studentId)===Number(s.id));
const feeBalance=s=>Math.max(0,Number(s.fee||0)-Number(s.paid||0));
const feeStatusOf=s=>!Number(s.fee)?'Not allocated':feeBalance(s)?'Balance due':'Paid';
const feeOpenBills=s=>feeBills(s).filter(b=>accountantBillBalance(b)>0);
const feeYears=['2026-27','2025-26','2027-28'];

function feeClassCards(selected){
  const card=(key,label,all)=>{
    const group=students.filter(s=>all||s.cls===key), ids=new Set(group.map(s=>Number(s.id)));
    const due=group.reduce((sum,s)=>sum+feeBalance(s),0), bills=accountantState.bills.filter(b=>ids.has(Number(b.studentId))).length;
    return `<button type="button" class="principal-class-card ${selected===key?'selected':''}" data-feecls="${esc(key)}" aria-pressed="${selected===key}">
    <span class="principal-class-card-top"><span class="principal-class-icon">${all?'▦':'⌂'}</span><span class="principal-class-open">${selected===key?'Selected':'Open class'} <span aria-hidden="true">→</span></span></span>
    <strong>${esc(label)}</strong><span class="principal-class-card-sub">${all?'Every class':'Class & section'}</span>
    <span class="principal-class-counts"><span><b>${group.length}</b> Students</span><span><b>${inr(due)}</b> Due</span><span><b>${bills}</b> Bills</span></span></button>`;
  };
  return `<div class="principal-class-grid">${card('__all','All Classes',true)}${feeClasses().map(c=>card(c,c,false)).join('')}</div>`;
}

function feeStudentCard(s){
  const status=feeStatusOf(s), open=feeOpenBills(s).length>0;
  return pdCard({attr:`data-feeopen="${s.id}"`,title:s.name,sub:`Class ${s.cls} · ${s.admissionNo||''}`,tag:pdTag(status,status==='Paid'),lines:[['Annual fee',inr(s.fee)],['Paid',inr(s.paid)],['Balance',inr(feeBalance(s))]],actions:open?`<button type="button" class="btn sm" data-feeact="pay" data-sid="${s.id}">Record payment</button>`:''});
}

function feePage(s){
  const tabs=[['summary','Summary'],['bills','Bills'],['payments','Payments'],['receipts','Receipts']];
  const tab=tabs.some(t=>t[0]===feedir.dtab)?feedir.dtab:'summary';
  const bills=feeBills(s).slice().sort((x,y)=>String(x.dueDate).localeCompare(String(y.dueDate)));
  const payments=[...pays,...accountantState.paymentAttempts].filter(p=>Number(p.sid)===Number(s.id)).sort((x,y)=>String(y.date).localeCompare(String(x.date)));
  let body='';
  if(tab==='summary'){
    const alloc=accountantState.allocations.filter(x=>Number(x.studentId)===Number(s.id)).slice(-1)[0], next=feeOpenBills(s)[0], structure=accountantFeeStructure(s.cls);
    body=pdFacts([['Student ID',s.admissionNo],['Class / section',s.cls],['Annual fee payable',inr(s.fee)],['Paid',inr(s.paid)],['Balance',inr(feeBalance(s))],['Next due date',next?.dueDate||'—'],['Allocation year',alloc?.academicYear||'Not allocated'],['Concession applied',alloc?inr(alloc.concession||0):'—']])
      +`<h3>Class fee structure · ${esc(s.cls)}</h3>`+pdTable(['Fee head','Amount'],(structure?.feeHeads||[]).map(h=>[esc(h.name),inr(h.amount)]),'No fee heads are configured for this class.');
  }else if(tab==='bills'){
    body=pdTable(['Bill','Installment','Amount','Paid','Due date','Status',''],bills.map(b=>[esc(b.id),esc(b.installment||'—'),inr(b.amount),inr(b.paidAmount),esc(b.dueDate),accountantStatus(b.status),`<button class="btn sm alt" data-acct-bill-print="${esc(b.id)}">Print</button>`]),'No bills have been generated for this student.');
  }else if(tab==='payments'){
    body=pdTable(['Payment','Bill','Amount','Method','Reference','Date','Status'],payments.map(p=>[esc(p.paymentId||p.id),esc(p.billId||'Opening balance'),inr(p.amt),esc(p.mode),esc(p.reference||'—'),esc(p.date),accountantStatus(p.status||'Paid')]),'No payments recorded for this student.');
  }else{
    body=pdTable(['Receipt','Amount','Method','Date',''],payments.filter(p=>Number(p.amt)>0&&p.status!=='Refunded'&&p.rcpt).map(p=>[esc(p.rcpt),inr(p.amt),esc(p.mode),esc(p.date),`<button class="btn sm alt" data-acct-receipt="${p.id}">Download</button>`]),'No receipts yet. Recording a payment creates one.');
  }
  const actions=`<div class="principal-directory-actions"><button type="button" class="btn sm alt" data-feeact="alloc" data-sid="${s.id}">Add fees</button><button type="button" class="btn sm alt" data-feeact="bill" data-sid="${s.id}">Generate bill</button><button type="button" class="btn sm" data-feeact="pay" data-sid="${s.id}" ${feeOpenBills(s).length?'':'disabled'}>Record payment</button></div>`;
  return pdHead('Fee records',s.name,`${s.admissionNo||'—'} · Class ${s.cls} · ${feeStatusOf(s)}`,actions)+pdTabs(tabs,tab,'data-feedtab')+body;
}

// Dialogs reuse the original forms (same ids and field names), so the existing submit handlers do the saving.
function feeDialog(kind,sid){
  const student=sid?accountantStudent(sid):null;
  if(kind==='pay'){
    const open=feeOpenBills(student);
    return `<h2>Record payment · ${esc(student.name)}</h2><p class="muted">A successful full or partial payment updates the bill balance and creates a receipt record.</p>
    <form id="accountantPaymentForm" class="inline-form"><label>Bill<select name="billId" required>${open.map(b=>`<option value="${esc(b.id)}">${esc(b.id)} · balance ${inr(accountantBillBalance(b))}</option>`).join('')}</select></label>
      <label>Payment amount<input name="amount" type="number" min="1" step="1" required></label>
      <label>Payment method<select name="method">${['Cash','UPI','Bank Transfer','Cheque','Online Payment Gateway'].map(m=>`<option>${m}</option>`).join('')}</select></label>
      <label>Demo transaction result<select name="result"><option>Successful</option><option>Failed</option></select></label>
      <label>Transaction / reference<input name="reference" maxlength="60" placeholder="Optional"></label>
      <label>Payment date<input name="date" type="date" value="${today}" required></label>
      <div class="acct-wide fee-dialog-actions"><button class="btn">Record payment & issue receipt</button><button type="button" class="btn alt" data-dlgclose>Cancel</button></div></form>`;
  }
  const cls=student?student.cls:feedir.cls, group=student?[student]:students.filter(s=>s.cls===cls);
  const checklist=checked=>`<fieldset class="acct-wide fee-checklist"><legend>Students · ${esc(cls)} ${student?'':`<label><input type="checkbox" data-checkall ${group.every(checked)?'checked':''}> Select all</label>`}</legend>${group.map(s=>`<label class="fee-check"><input type="checkbox" name="studentIds" value="${s.id}" ${checked(s)?'checked':''}> ${esc(s.name)} <small>${esc(s.admissionNo||'')}</small></label>`).join('')}</fieldset>`;
  const actions=label=>`<div class="acct-wide fee-dialog-actions"><button class="btn">${label}</button><button type="button" class="btn alt" data-dlgclose>Cancel</button></div>`;
  if(kind==='alloc'){
    const structure=accountantFeeStructure(cls), year=store.get('currentAcademicYear','2026–27').replace('–','-');
    return `<h2>Add fees · Class ${esc(cls)}</h2><p class="muted">The class fee structure (${inr(accountantFeeTotal(structure))} per student) is the starting amount.</p>
    <form id="accountantAllocationForm" class="inline-form"><input type="hidden" name="className" value="${esc(cls)}">
      <label>Academic year<select name="academicYear">${feeYears.map(y=>`<option ${y===year?'selected':''}>${y}</option>`).join('')}</select></label>
      <label>Per-student adjustment (+/-)<input name="adjustment" type="number" step="100" value="0"></label>
      <label class="acct-wide">Reason for adjustment<input name="adjustmentReason" maxlength="100" placeholder="Optional"></label>
      ${checklist(()=>true)}
      <div class="acct-wide">${pdTable(['Fee head','Amount'],(structure?.feeHeads||[]).map(h=>[esc(h.name),inr(h.amount)]),'No fee heads are configured for this class.')}</div>
      ${actions('Save fees')}</form>`;
  }
  return `<h2>Generate bills · Class ${esc(cls)}</h2><p class="muted">Bills are payment requests; a receipt is created only after a payment. Students who already have a bill for ${feeYears[0]} are left unchecked.</p>
    <form id="accountantBillForm" class="inline-form">
      <label>Installments<select name="installments">${[1,2,3,4,6].map(n=>`<option>${n}</option>`).join('')}</select></label>
      <label>First due date<input name="dueDate" type="date" value="${addDays(14)}" required></label>
      <label>Academic year<select name="academicYear">${feeYears.map(y=>`<option>${y}</option>`).join('')}</select></label>
      ${checklist(s=>!feeBills(s).some(b=>b.academicYear===feeYears[0]))}
      ${actions('Generate bill(s)')}</form>`;
}
function feeOpenDialog(kind,sid){
  const host=$('#feeDialogHost'); if(!host)return;
  host.innerHTML=`<dialog class="simple-dialog">${feeDialog(kind,sid)}</dialog>`;
  const dlg=host.firstElementChild; dlg.addEventListener('close',()=>{host.innerHTML='';}); dlg.showModal();
}

const feeMatch=(s,q)=>!q||[s.name,s.admissionNo,s.studentCode,s.roll,s.cls].filter(Boolean).join(' ').toLowerCase().includes(q);
function drawFeeWorkspace(){
  const panel=$('#feeContent'); if(!panel)return;
  if(feedir.cls!=='__all'&&feedir.cls!=='__none'&&!feeClasses().includes(feedir.cls))feedir.cls='__none';
  feedir.q=$('#feeSearch').value.trim(); feedir.status=$('#feeStatus').value;
  const q=feedir.q.toLowerCase(), none=feedir.cls==='__none';
  let page=''; if(feedir.view){const s=accountantStudent(feedir.view); if(s)page=feePage(s); else feedir.view=null;}
  const group=none?(q?students.slice():null):students.filter(s=>feedir.cls==='__all'||s.cls===feedir.cls);
  $('#feeBrowse').hidden=!!page;                        // class cards stay put while typing, so the search box never jumps
  $('#feeTop').hidden=!!page; $('#feeFilters').hidden=!!page;
  if(page){panel.innerHTML=page;return;}
  $('#feeClassCards').innerHTML=feeClassCards(feedir.cls);
  if(!group){
    $('#feeTop').innerHTML='<div class="principal-directory-heading"><h2>Students</h2></div>';
    panel.innerHTML='<div class="principal-directory-empty"><span>⌕</span><h3>Find a student</h3><p>Type a student ID or name in the search box above, or choose a class card.</p></div>';
    return;
  }
  const single=!none&&feedir.cls!=='__all';
  const list=group.filter(s=>(!feedir.status||feeStatusOf(s)===feedir.status)&&feeMatch(s,q))
    .sort((a,b)=>(String(b.admissionNo).toLowerCase()===q)-(String(a.admissionNo).toLowerCase()===q));
  const title=none?`Search results · ${list.length}`:feedir.cls==='__all'?'All Classes':`Class ${esc(feedir.cls)}`;
  $('#feeTop').innerHTML=`<div class="principal-directory-heading"><h2>${title}</h2>${!none?`<div class="principal-directory-actions"><button type="button" class="btn sm alt" data-feeact="alloc" ${single?'':'disabled'}>Add fees</button><button type="button" class="btn sm" data-feeact="bill" ${single?'':'disabled'}>Generate bills</button></div>`:''}</div>${!none&&!single?'<p class="muted">Select a single class to add fees or generate bills for it.</p>':''}`;
  panel.innerHTML=pdGrid(list.map(feeStudentCard),'No student matches this search.');
}
function feeWorkspaceShell(){
  drawer=()=>drawFeeWorkspace();
  return `<div class="acct-intro acct-intro-slim"><div><p class="eyebrow">Fee workflow</p><h2>Fees</h2><p class="muted">Find a student, open the profile, then add fees, generate bills, record payments and download receipts.</p></div></div>
  <div class="principal-directory" id="feeWorkspace" data-ptab="Fee records">
    <div id="feeBrowse"><h3 class="fee-browse-title">Choose a class</h3><div id="feeClassCards"></div></div>
    <section class="card principal-directory-panel" id="feePanel">
      <div id="feeTop"></div>
      <div class="principal-directory-filters" id="feeFilters"><label class="principal-search-field"><span>Find a student</span><input id="feeSearch" type="search" value="${esc(feedir.q)}" placeholder="Type a student ID, name or class…" autocomplete="off"></label><label class="principal-search-field"><span>Status</span><select id="feeStatus"><option value="">All</option>${opts(['Paid','Balance due','Not allocated'],feedir.status)}</select></label></div>
      <div id="feeContent"></div>
    </section>
    <div id="feeDialogHost"></div>
  </div>`;
}
document.addEventListener('input',e=>{if((e.target.id==='feeSearch'||e.target.id==='feeStatus')&&typeof drawer==='function'&&drawer){if(e.target.id==='feeSearch')feedir.view=null;drawer();}});
document.addEventListener('change',e=>{
  const all=e.target.closest?.('[data-checkall]'); if(!all)return;
  all.closest('fieldset')?.querySelectorAll('input[name="studentIds"]').forEach(c=>{c.checked=all.checked;});
});
function feeUiClick(t){
  if(state.mod!=='Fee Allocation & Billing')return false;
  const d=t.dataset;
  if(d.dlgclose!==undefined){t.closest('dialog')?.close();return true;}
  if(d.feecls!==undefined){feedir.cls=d.feecls;feedir.view=null;drawer&&drawer();$('#feeContent')?.scrollIntoView({behavior:'smooth',block:'start'});return true;}
  if(d.feeopen){feedir.view=d.feeopen;feedir.dtab='summary';drawer&&drawer();$('#feeContent')?.scrollIntoView({block:'start'});return true;}
  if(d.feedtab){feedir.dtab=d.feedtab;drawer&&drawer();return true;}
  if(d.pback&&feedir.view){feedir.view=null;drawer&&drawer();return true;}
  if(d.feeact){
    if(!d.sid&&(feedir.cls==='__none'||feedir.cls==='__all')){toast('Select a single class first.');return true;}
    feeOpenDialog(d.feeact,d.sid||null);return true;
  }
  return false;
}
