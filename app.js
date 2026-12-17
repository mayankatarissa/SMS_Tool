const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){
    try {
      const saved = JSON.parse(localStorage.getItem('erp_'+k));
      if (saved != null) return saved;
      const shared = JSON.parse(localStorage.getItem('erp_schoolData') || 'null');
      return k==='schoolData' ? shared ?? d : shared?.[k] ?? d;
    } catch { return d; }
  },
  set(k, v){ try { localStorage.setItem('erp_'+k, JSON.stringify(v)); } catch {} },
  clear(){
    try {
      [...Object.keys(localStorage).filter(k=>k.startsWith('erp_')),'websiteEnquiries','schoolPublicContent']
        .forEach(k=>localStorage.removeItem(k));
    } catch {}
  }
};
let schoolData = store.get('schoolData', {});
const sharedStore = {
  get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const inr = n => '₹' + Number(n).toLocaleString('en-IN');
// Local calendar date (YYYY-MM-DD). toISOString() is UTC, which in India shows yesterday's date until 05:30 IST.
const localISO = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today = localISO(new Date());
const addDays = n => { const d=new Date(); d.setDate(d.getDate()+n); return localISO(d); };
const attendanceSeed = () => {
  const records = {};
  let offset = 1, weekdays = 0;
  while (weekdays < 10) {
    const date = addDays(-offset), day = new Date(`${date}T00:00:00`).getDay();
    if (day !== 0 && day !== 6) {
      records[date] = Object.fromEntries(Array.from({length:8},(_,i)=>{
        const studentId = i+1;
        const status = studentId===7&&weekdays%2===0?'A':studentId===5&&weekdays===6?'E':studentId===4&&weekdays===2?'L':'P';
        return [studentId,status];
      }));
      weekdays++;
    }
    offset++;
  }
  return records;
};
function attendanceSeedEmployee(){
  const records = {};
  let offset = 0, weekdays = 0;
  while (weekdays < 10) {
    const date = addDays(-offset), day = new Date(`${date}T00:00:00`).getDay();
    if (day !== 0 && day !== 6) {
      records[date] = Object.fromEntries(employees.map((employee,i)=>[
        employee.id, i===3&&weekdays===4?'A':i===1&&weekdays===7?'L':'P'
      ]));
      weekdays++;
    }
    offset++;
  }
  return records;
}
const NAMES = ['Ms. Sharma','Mr. Iyer','Ms. Rao','Neha Kapoor','Rakesh Mehta','Kiran Das'];
const STAT = ['Pending','In progress','Approved','Completed'], PRI = ['High','Medium','Low'];
const hash = s => [...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0, 7);
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const split = d => { const [s, ai] = d.split('|'); return {subs: s.split(';').map(x=>x.trim()), ai}; };
const opts = (arr, sel) => arr.map(o=>`<option ${o===sel?'selected':''}>${esc(o)}</option>`).join('');
const safeWebUrl = value => { try { const url=new URL(String(value)); return ['http:','https:'].includes(url.protocol)?url.href:''; } catch { return ''; } };
const reminderBell = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1800); }
function downloadCSV(filename,rows){
  const blob=new Blob([rows.map(row=>row.map(cell=>'"'+String(cell??'').replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=filename; a.click(); URL.revokeObjectURL(a.href);
}
function downloadFile(filename,content,type='text/plain'){
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

// ---------- data ----------
let students = store.get('students', [
  ['Aarav Sharma','4-A',25000,15000],['Riya Sharma','4-A',25000,25000],['Kabir Verma','5-B',28000,10000],
  ['Ananya Iyer','5-B',28000,28000],['Dev Malhotra','6-A',30000,12000],['Isha Kapoor','6-A',30000,30000],
  ['Rahul Nair','7-C',32000,8000],['Sara Khan','7-C',32000,20000]
].map((a,i)=>({id:i+1,name:a[0],cls:a[1],roll:i%2+1,fee:a[2],paid:a[3],phone:'98'+(76543210+i*1111)})));
const studentGuardians = ['Priya Sharma','Priya Sharma','Anil Verma','Suresh Iyer','Kavita Malhotra','Rohan Kapoor','Deepa Nair','Imran Khan'];
students.forEach((s,i)=>{
  s.admissionNo ||= `ADM-2026-${String(i+1).padStart(3,'0')}`;
  s.enrolled ||= '2026-04-01';
  s.status ||= 'Active';
  s.guardian ||= studentGuardians[i]||`Guardian ${s.id}`;
  s.relationship ||= i<2?'Mother':'Parent';
  s.documents ||= [];
  s.academicHistory ||= [{year:'2025–26',class:s.cls,result:'Promoted'}];
});
let attendance = store.get('attendance', attendanceSeed());
let periodAttendance = store.get('periodAttendance', []);
if(!Array.isArray(periodAttendance))periodAttendance=[];
let pays = store.get('pays', [
  {id:1,sid:1,amt:15000,mode:'UPI',date:addDays(-20),rcpt:'RC-1001'},
  {id:2,sid:2,amt:25000,mode:'Cash',date:addDays(-12),rcpt:'RC-1002'},
  {id:3,sid:3,amt:10000,mode:'Cheque',date:addDays(-5),rcpt:'RC-1003'},
  {id:4,sid:4,amt:28000,mode:'UPI',date:addDays(-18),rcpt:'RC-1004'},
  {id:5,sid:5,amt:12000,mode:'Cash',date:addDays(-16),rcpt:'RC-1005'},
  {id:6,sid:6,amt:30000,mode:'Bank',date:addDays(-14),rcpt:'RC-1006'},
  {id:7,sid:7,amt:8000,mode:'UPI',date:addDays(-10),rcpt:'RC-1007'},
  {id:8,sid:8,amt:20000,mode:'Cheque',date:addDays(-8),rcpt:'RC-1008'}
]);
let applications = store.get('applications', [
  {id:'APP-2026-001',name:'Tara Mehta',classApplied:'3-A',email:'vandana@example.com',phone:'9876543210',guardian:'Vandana Mehta',status:'Under review',fee:15000,documents:[{name:'Birth certificate',status:'Submitted'}],studentId:null}
]);
let parents = store.get('parents', [
  {id:1,name:'Priya Sharma',email:'priya@example.com',phone:'9876543210',relationship:'Mother',childIds:[1,2],portalEnabled:true}
]);
let parentMessages = store.get('parentMessages', [{id:1,parentId:1,from:'school',text:'Welcome to the EduNext parent portal. You can follow attendance, results, fees and school updates for your children here.',time:new Date().toLocaleString()}]);
let disciplineCases = store.get('disciplineCases', [
  {id:1,studentId:3,category:'Classroom conduct',summary:'Repeated classroom disruption',notes:'Teacher statement received; follow-up scheduled.',action:'Parent meeting requested',status:'In review',parentContacted:false,date:addDays(-2)}
]);
let assessmentResults = store.get('assessmentResults', [
  {id:1,studentId:1,examId:1,subject:'English',assessment:'Term 1',marks:86,max:100,teacherRemarks:'Strong participation',principalRemarks:'',enteredBy:'Ms. Sharma',approved:true,published:true},
  {id:2,studentId:1,examId:1,subject:'Mathematics',assessment:'Term 1',marks:91,max:100,teacherRemarks:'Excellent progress',principalRemarks:'',enteredBy:'Mr. Iyer',approved:true,published:true},
  {id:3,studentId:2,examId:1,subject:'English',assessment:'Term 1',marks:88,max:100,teacherRemarks:'Consistent effort',principalRemarks:'',enteredBy:'Ms. Sharma',approved:true,published:true},
  {id:4,studentId:1,examId:1,subject:'Science',assessment:'Term 1',marks:82,max:100,teacherRemarks:'Good understanding of experiments',principalRemarks:'',enteredBy:'Ms. Rao',approved:true,published:true},
  {id:5,studentId:2,examId:1,subject:'Mathematics',assessment:'Term 1',marks:95,max:100,teacherRemarks:'Outstanding problem solving',principalRemarks:'',enteredBy:'Mr. Iyer',approved:true,published:true},
  {id:6,studentId:2,examId:1,subject:'Science',assessment:'Term 1',marks:90,max:100,teacherRemarks:'Curious and well prepared',principalRemarks:'',enteredBy:'Ms. Rao',approved:true,published:true}
]);
assessmentResults.forEach(r=>{if(typeof r.published!=='boolean')r.published=r.approved!==false;});
let exams = store.get('exams', [
  {id:1,name:'Term 1 Examination',class:'4-A',date:addDays(-15),status:'Results published',published:true},
  {id:2,name:'Mathematics Unit Test',class:'5-B',date:addDays(9),status:'Scheduled',published:false},
  {id:3,name:'Term 2 Assessment',class:'4-A',date:'2027-01-12',status:'Scheduled',published:false}
]);
// Demo weekly timetable for class 4-A (Monday periods 1-2 already exist below).
function seedTimetable(){
  const periods=['09:00–09:45','09:50–10:35','10:50–11:35','11:40–12:25'],days=['Monday','Tuesday','Wednesday','Thursday','Friday'];
  const subj=[['English','Ms. Sharma','TCH-042','EMP-042'],['Mathematics','Mr. Iyer','TCH-018','EMP-018'],['Science','Ms. Rao','TCH-027','EMP-027']],out=[];
  days.forEach((day,di)=>periods.forEach((period,pi)=>{if(day==='Monday'&&pi<2)return;const [subject,teacher,teacherId,employeeId]=subj[(di*2+pi)%subj.length];out.push({id:100+di*10+pi,class:'4-A',day,period,subject,teacher,teacherId,employeeId});}));
  return out;
}
let timetable = store.get('timetable', [
  {id:1,class:'4-A',day:'Monday',period:'09:00–09:45',subject:'English',teacher:'Ms. Sharma',teacherId:'TCH-042',employeeId:'EMP-042'},
  {id:2,class:'4-A',day:'Monday',period:'09:50–10:35',subject:'Mathematics',teacher:'Mr. Iyer',teacherId:'TCH-018',employeeId:'EMP-018'},
  {id:3,class:'5-B',day:'Monday',period:'09:00–09:45',subject:'Science',teacher:'Ms. Rao',teacherId:'TCH-027',employeeId:'EMP-027'},
  ...seedTimetable()
]);
// Demo seed: period attendance for today and the previous school days, so dashboards are not empty
// on a fresh demo. Slots taught by the signed-in demo teacher (TCH-042) are left open today so the
// Teacher > Attendance workflow can still be demonstrated.
if(localStorage.getItem('erp_periodAttendance')===null && !periodAttendance.length){
  const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  for(let back=0,made=0;made<6&&back<14;back++){
    const d=new Date(); d.setDate(d.getDate()-back);
    const dayName=days[d.getDay()]; if(dayName==='Sunday') continue;
    const date=localISO(d); made++;
    timetable.filter(slot=>slot.day===dayName && !(back===0 && slot.teacherId==='TCH-042')).forEach(slot=>{
      const roster=students.filter(st=>st.cls===slot.class); if(!roster.length) return;
      const statuses={}; roster.forEach(st=>{ const h=hash(date+slot.period+st.id)%100; statuses[st.id]=h<88?'P':h<93?'L':h<97?'A':'E'; });
      periodAttendance.push({id:`${date}-${slug(slot.class)}-${slug(slot.period)}`,date,class:slot.class,period:slot.period,subject:slot.subject,teacher:slot.teacher,teacherId:slot.teacherId,employeeId:slot.employeeId,timetableDay:dayName,submittedAt:new Date(date+'T10:00:00').toISOString(),submittedBy:slot.teacher,statuses,seeded:true});
    });
  }
}
let libraryItems = store.get('libraryItems', [
  {id:1,title:'The Blue Umbrella',category:'Fiction',copies:8,issued:3},
  {id:2,title:'A Short History of Nearly Everything',category:'Science',copies:5,issued:2},
  {id:3,title:'Mathematics for Middle School',category:'Reference',copies:12,issued:4}
]);
let libraryLoans = store.get('libraryLoans', [
  {id:1,studentId:1,bookId:1,issued:addDays(-4),due:addDays(10),status:'Issued'},
  {id:2,studentId:2,bookId:1,issued:addDays(-3),due:addDays(11),status:'Issued'},
  {id:3,studentId:3,bookId:1,issued:addDays(-2),due:addDays(12),status:'Issued'},
  {id:4,studentId:4,bookId:2,issued:addDays(-5),due:addDays(9),status:'Issued'},
  {id:5,studentId:5,bookId:2,issued:addDays(-3),due:addDays(11),status:'Issued'},
  {id:6,studentId:6,bookId:3,issued:addDays(-4),due:addDays(10),status:'Issued'},
  {id:7,studentId:7,bookId:3,issued:addDays(-3),due:addDays(11),status:'Issued'},
  {id:8,studentId:8,bookId:3,issued:addDays(-2),due:addDays(12),status:'Issued'},
  {id:9,studentId:2,bookId:3,issued:addDays(-1),due:addDays(13),status:'Issued'}
]);
let feeRequests = store.get('feeRequests', [
  {id:1,studentId:3,type:'Concession',amount:5000,reason:'Sibling concession request',status:'Pending'},
  {id:2,studentId:5,type:'Refund',amount:2500,reason:'Duplicate payment review',status:'Pending'}
]);
let libraryFines = store.get('libraryFines', []);
let recentActivities = store.get('recentActivities', [
  {text:'Term 1 marks approved and published',time:'Today'},
  {text:'Admission application APP-2026-001 received',time:'Today'},
  {text:'Attendance submitted for class 4-A',time:'Yesterday'}
]);
let lowAttendanceAlertsEnabled = store.get('lowAttendanceAlertsEnabled',true);
let studentSubmissions = store.get('studentSubmissions', []);
let studentLeaves = store.get('studentLeaves', []);
const teacherName = () => PANELS.teacher.user;
const teacherSchedule = () => timetable.filter(slot=>slot.teacher?.trim().toLowerCase()===teacherName().trim().toLowerCase());
const teacherClasses = () => [...new Set(teacherSchedule().map(slot=>slot.class))];
const teacherSubjectsFor = cls => [...new Set(teacherSchedule().filter(slot=>slot.class===cls).map(slot=>slot.subject))];
const teacherAssignedStudents = () => students.filter(student=>student.status==='Active'&&teacherClasses().includes(student.cls));
const teacherCanTeach = (cls,subject) => teacherSchedule().some(slot=>slot.class===cls&&slot.subject===subject);
const assignmentSeed = [
  {id:'teacher-assignment-1',title:'Reading response: The Blue Umbrella',class:'4-A',subject:'English',owner:'Ms. Sharma',date:addDays(6),instructions:'Write a short response describing the main character and your favourite scene.',fileName:'',fileData:'',studentIds:[]},
  {id:'teacher-assignment-2',title:'Vocabulary practice',class:'4-A',subject:'English',owner:'Ms. Sharma',date:addDays(9),instructions:'Choose ten words from this week’s reading and use each in a sentence.',fileName:'',fileData:'',studentIds:[]}
];
let teacherAssignments=store.get('teacherAssignments',null);
if(!Array.isArray(teacherAssignments)){
  const legacy=store.get('rec_teacher_Homework & Assignments',[]);
  teacherAssignments=legacy.filter(item=>item.owner?.trim().toLowerCase()===teacherName().trim().toLowerCase())
    .map(item=>{
      const slot=teacherSchedule().find(x=>x.subject===item.subject);
      return slot?{id:item.id,title:item.title,class:slot.class,subject:item.subject,owner:item.owner,date:item.date,instructions:item.instructions||'',fileName:'',fileData:'',studentIds:[]}:null;
    }).filter(Boolean);
  if(!teacherAssignments.length)teacherAssignments=assignmentSeed;
}
let teacherMaterials=store.get('teacherMaterials',null);
if(!Array.isArray(teacherMaterials)){
  teacherMaterials=store.get('rec_teacher_Learning Materials',[])
    .filter(item=>item.owner?.trim().toLowerCase()===teacherName().trim().toLowerCase())
    .map(item=>{
      const slot=teacherSchedule().find(x=>x.subject===item.subject);
      return slot?{id:item.id,title:item.title,class:slot.class,subject:item.subject,type:item.type||'Notes',description:item.description||'',url:item.url||'',fileName:'',fileData:''}:null;
    }).filter(Boolean);
  if(!teacherMaterials.length)teacherMaterials=[
    {id:'teacher-material-1',title:'Reading comprehension notes',class:'4-A',subject:'English',type:'Notes',description:'Review how to identify characters, setting and the main idea.',url:'',fileName:'',fileData:''},
    {id:'teacher-material-2',title:'Vocabulary practice resource',class:'4-A',subject:'English',type:'Useful link',description:'Use the resource to review context clues and word meanings.',url:'https://www.khanacademy.org/ela',fileName:'',fileData:''}
  ];
}
let teacherLessons=store.get('teacherLessons',[]);
let teacherAssessments=store.get('teacherAssessments',[]);
let teacherQuestions=store.get('teacherQuestions',[
  {id:'teacher-question-1',class:'4-A',subject:'English',category:'Reading',prompt:'What is the main idea of the passage?',marks:4},
  {id:'teacher-question-2',class:'4-A',subject:'English',category:'Vocabulary',prompt:'Use the word “curious” in a sentence.',marks:2}
]);
let teacherStudentNotes=store.get('teacherStudentNotes',[]);
let teacherAttendanceSubmissions=store.get('teacherAttendanceSubmissions',[]);
let teacherMeetings=store.get('teacherMeetings',[
  {id:'teacher-meeting-1',teacher:'Ms. Sharma',class:'4-A',date:'2026-12-20',time:'15:00',duration:20,status:'Available',studentId:null,parentId:null,teacherNotes:'',followUp:''}
]);
let teacherLeaves=store.get('teacherLeaves',[]);
let teacherProfile=store.get('teacherProfile',{
  id:'TCH-042',name:'Ms. Sharma',employeeId:'EMP-042',email:'sharma@edunext.edu',phone:'9876543210',
  qualification:'B.Ed. · English',experience:'8 years',development:'Inclusive classroom practices; literacy assessment',documents:[]
});
teacherProfile.documents||=[];
let employees=store.get('employees',[
  {id:'EMP-042',teacherId:'TCH-042',name:'Ms. Sharma',role:'English Teacher',department:'Academics',email:'sharma@edunext.edu',phone:'9876543210',qualification:'B.Ed. · English',experience:'8 years',monthlySalary:52000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2018-06-01',documents:[]},
  {id:'EMP-018',teacherId:'TCH-018',name:'Mr. Iyer',role:'Mathematics Teacher',department:'Academics',email:'iyer@edunext.edu',phone:'9876543211',qualification:'M.Sc. Mathematics · B.Ed.',experience:'10 years',monthlySalary:58000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2016-04-01',documents:[]},
  {id:'EMP-027',teacherId:'TCH-027',name:'Ms. Rao',role:'Science Teacher',department:'Academics',email:'rao@edunext.edu',phone:'9876543212',qualification:'M.Sc. Biology · B.Ed.',experience:'6 years',monthlySalary:48000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2020-06-01',documents:[]},
  {id:'EMP-061',name:'Neha Kapoor',role:'HR Manager',department:'Human Resources',email:'neha@edunext.edu',phone:'9876543213',qualification:'MBA · Human Resources',experience:'7 years',monthlySalary:62000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2019-04-01',documents:[]},
  {id:'EMP-075',name:'Rakesh Mehta',role:'Accountant',department:'Finance',email:'rakesh@edunext.edu',phone:'9876543214',qualification:'M.Com.',experience:'9 years',monthlySalary:55000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2017-04-01',documents:[]},
  {id:'EMP-088',name:'Kiran Das',role:'Librarian',department:'Library',email:'kiran@edunext.edu',phone:'9876543215',qualification:'M.Lib.I.Sc.',experience:'2 years',monthlySalary:38000,employmentStatus:'Onboarding',accessEnabled:false,onboardingStatus:'In progress',joinedOn:addDays(3),documents:[]}
]);
let employeeAttendance=store.get('employeeAttendance',attendanceSeedEmployee());
let payrollRuns=store.get('payrollRuns',[
  {id:'PAYRUN-2026-11',period:'2026-11',status:'Draft',createdAt:addDays(-4),employeeIds:employees.filter(e=>e.employmentStatus==='Active').map(e=>e.id)}
]);
let salaryPayments=store.get('salaryPayments',[]);
// Legacy demo payroll records were incorrectly marked paid at HR finalization. Only retain Paid when the Accountant recorded a payment date.
salaryPayments.forEach(payment=>{if(payment.status==='Paid'&&!payment.paidAt&&!payment.paidDate)payment.status='Pending';});
let recruitmentCandidates=store.get('recruitmentCandidates',[
  {id:'CAN-101',name:'Aarav Sharma',role:'Mathematics Teacher',source:'Website',stage:'Interview',interviewDate:'2026-12-08'},
  {id:'CAN-102',name:'Meera Nair',role:'Primary Teacher',source:'Referral',stage:'Screening',interviewDate:''},
  {id:'CAN-103',name:'Kabir Rao',role:'School Counsellor',source:'Advertisement',stage:'Applied',interviewDate:''}
]);
let hrJobOpenings=store.get('hrJobOpenings',[
  {id:'JOB-101',title:'Mathematics Teacher',department:'Academics',type:'Full-time',location:'Campus',description:'Teach middle and secondary school mathematics.',status:'Open',createdAt:'2026-11-20'},
  {id:'JOB-102',title:'Primary Teacher',department:'Academics',type:'Full-time',location:'Campus',description:'Support foundational learning in primary grades.',status:'Open',createdAt:'2026-11-24'},
  {id:'JOB-103',title:'School Counsellor',department:'Student Welfare',type:'Full-time',location:'Campus',description:'Support student wellbeing and counselling programmes.',status:'Open',createdAt:'2026-11-28'}
]);
let hrAppraisals=store.get('hrAppraisals',[
  {id:'APR-101',employeeId:'EMP-042',cycle:'2026 Annual Review',rating:'4/5',status:'Manager review',feedback:'Strong classroom engagement and lesson planning.'},
  {id:'APR-102',employeeId:'EMP-075',cycle:'2026 Annual Review',rating:'5/5',status:'Completed',feedback:'Excellent accuracy and timely financial reporting.'}
]);
let hrEngagement=store.get('hrEngagement',[
  {id:'WEL-101',employeeId:'EMP-042',type:'Feedback',subject:'Staff room facilities',status:'Open',date:'2026-12-01',details:'Request for additional seating.'},
  {id:'WEL-102',employeeId:'EMP-075',type:'Recognition',subject:'Monthly appreciation',status:'Completed',date:'2026-11-28',details:'Recognised for year-end preparation.'},
  {id:'WEL-103',employeeId:'EMP-088',type:'Grievance',subject:'Joining documentation support',status:'In review',date:'2026-12-02',details:'Needs help completing document checklist.'}
]);
let hrSelfServiceRequests=store.get('hrSelfServiceRequests',[
  {id:'ESS-101',employeeId:'EMP-042',type:'Profile update',details:'Update emergency contact number',status:'Pending',date:'2026-12-02'},
  {id:'ESS-102',employeeId:'EMP-075',type:'Payslip copy',details:'November 2026 payslip',status:'Completed',date:'2026-11-30'}
]);
let websiteEnquiries = sharedStore.get('websiteEnquiries', []);
if(!attendance||typeof attendance!=='object'||!Object.keys(attendance).length)attendance=attendanceSeed();
if(!employeeAttendance||typeof employeeAttendance!=='object'||!Object.keys(employeeAttendance).length)employeeAttendance=attendanceSeedEmployee();
teacherProfile.id||='TCH-042';
const teacherEmployee=employees.find(employee=>employee.id===teacherProfile.employeeId);
if(teacherEmployee){
  Object.assign(teacherEmployee,{teacherId:teacherProfile.id,name:teacherProfile.name,email:teacherProfile.email,phone:teacherProfile.phone,qualification:teacherProfile.qualification,experience:teacherProfile.experience,documents:teacherProfile.documents});
}
PANELS.teacher.user=teacherProfile.name;
const parentIdForName=name=>{
  let parent=parents.find(item=>item.name.trim().toLowerCase()===String(name||'').trim().toLowerCase());
  if(!parent){
    const id=parents.reduce((max,item)=>Math.max(max,Number(item.id)||0),0)+1;
    parent={id,name:String(name||'Parent'),email:'',phone:'',relationship:'Parent',childIds:[],portalEnabled:true};
    parents.push(parent);
  }
  return parent;
};
parents.forEach(parent=>{parent.childIds=(parent.childIds||[]).map(Number).filter(id=>students.some(student=>Number(student.id)===id));});
students.forEach(student=>{
  const parent=parentIdForName(student.guardian);
  student.parentId=parent.id;
  student.studentCode||=`STU-${String(student.id).padStart(3,'0')}`;
  student.guardian=parent.name;
  student.relationship=parent.relationship||student.relationship||'Parent';
  parent.childIds=[...new Set([...parent.childIds.map(Number),Number(student.id)])];
});
// Keep seeded daily records as historical demo data only. Today's attendance starts unmarked.
delete attendance[today];
teacherAttendanceSubmissions=teacherAttendanceSubmissions.filter(item=>!String(item.id||'').startsWith('ATT-SUB-TEACHER-'));
teacherAttendanceSubmissions.forEach(item=>{
  const employee=employees.find(entry=>entry.teacherId===item.teacherId||entry.name===item.teacher);
  if(employee){item.teacherId=employee.teacherId;item.employeeId=employee.id;}
});
pays.forEach(payment=>{
  payment.sid=Number(payment.sid??payment.studentId);
  payment.studentId=payment.sid;
  payment.paymentId??=payment.id;
});
let nextPaymentId=pays.reduce((max,payment)=>Math.max(max,Number(payment.id)||0),0)+1;
let nextReceipt= pays.reduce((max,payment)=>Math.max(max,Number(String(payment.rcpt||'').replace(/\D/g,''))||1000),1000)+1;
students.forEach(student=>{
  const total=pays.filter(payment=>Number(payment.sid)===Number(student.id)).reduce((sum,payment)=>sum+Number(payment.amt||0),0);
  const openingAmount=Number(student.paid||0)-total;
  if(openingAmount>0){
    pays.push({id:nextPaymentId,sid:Number(student.id),studentId:Number(student.id),paymentId:nextPaymentId,amt:openingAmount,mode:'Existing balance',date:student.enrolled||today,rcpt:`RC-${nextReceipt}`});
    nextPaymentId++;nextReceipt++;
  }
  student.paid=Math.max(0,total+Math.max(0,openingAmount));
});
libraryLoans.forEach(loan=>{loan.studentId=Number(loan.studentId);loan.bookId=Number(loan.bookId);});
libraryItems.forEach(book=>{book.issued=libraryLoans.filter(loan=>Number(loan.bookId)===Number(book.id)&&loan.status==='Issued').length;});
const employeeIdForTeacher=name=>employees.find(employee=>employee.name.trim().toLowerCase()===String(name||'').trim().toLowerCase())?.id||'';
timetable.forEach(slot=>{
  const employee=employees.find(item=>item.name.trim().toLowerCase()===String(slot.teacher||'').trim().toLowerCase());
  if(employee){slot.teacherId=employee.teacherId;slot.employeeId=employee.id;}
});
teacherAssignments.forEach(assignment=>{
  const employee=employees.find(item=>item.name===assignment.owner);
  if(employee){assignment.teacherId=employee.teacherId;assignment.employeeId=employee.id;}
});
assessmentResults.forEach(result=>{
  result.studentId=Number(result.studentId);
  result.examId??=result.studentId===3?2:1;
  result.teacherId??=employees.find(employee=>employee.name===result.enteredBy)?.teacherId||'';
});
assessmentResults.forEach(result=>{
  const exam=exams.find(item=>Number(item.id)===Number(result.examId));
  if(exam&&result.published){exam.published=true;exam.status='Results published';}
});
teacherMeetings.forEach(meeting=>{
  const employee=employees.find(item=>item.name===meeting.teacher);
  if(employee){meeting.teacherId=employee.teacherId;meeting.employeeId=employee.id;}
});
applications=applications.filter(application=>!(application.id==='APP-2026-001'&&students.some(student=>student.name.toLowerCase()===application.name.toLowerCase()&&student.cls===application.classApplied)));
// Published news/events now come from the Website panel records (see data.js). schoolPublicContent is kept only as a derived copy.
let schoolEvents=publicWebsiteContent();
sharedStore.set('schoolPublicContent',schoolEvents);
const linkedParent = () => parents.find(p=>p.id===Number(store.get('parentUserId',parents[0]?.id))) || parents[0];
const childrenFor = parent => students.filter(s=>parent?.childIds?.map(Number).includes(Number(s.id)));
const parentChildren = () => { const parent=linkedParent(); return parent?.portalEnabled?childrenFor(parent):[]; };
const parentCurrentChild = () => {
  const children=parentChildren();
  return children.find(student=>Number(student.id)===Number(store.get('parentChildId',children[0]?.id)))||children[0];
};
const currentStudent = () => students.find(s=>Number(s.id)===Number(store.get('studentUserId',students[0]?.id)));
const accountantFeeStructureSeed = [...new Set(students.map(student=>student.cls))].map(cls=>{
  const annualFee=Number(students.find(student=>student.cls===cls)?.fee||0);
  const tuition=Math.round(annualFee*.68/100)*100;
  const annual=Math.round(annualFee*.12/100)*100;
  const examination=Math.round(annualFee*.08/100)*100;
  const library=Math.round(annualFee*.04/100)*100;
  return {className:cls,academicYear:'2026-27',feeHeads:[
    {name:'Tuition fee',amount:tuition},{name:'Annual fee',amount:annual},
    {name:'Examination fee',amount:examination},{name:'Library fee',amount:library},
    {name:'Activities & other',amount:annualFee-tuition-annual-examination-library}
  ],installmentCount:4,installmentDueDays:[10,10,10,10],lateFee:{mode:'fixed',amount:250,graceDays:7,frequency:'monthly'}};
});
const accountantSeed={
  feeStructures:accountantFeeStructureSeed,
  allocations:students.map(student=>({id:`ALLOC-${student.id}-2026`,studentId:Number(student.id),academicYear:'2026-27',amount:Number(student.fee||0),adjustment:0,concession:0,date:student.enrolled||today})),
  bills:students.map((student,index)=>({id:`BILL-2026-${String(index+1).padStart(3,'0')}`,studentId:Number(student.id),academicYear:'2026-27',amount:Number(student.fee||0),paidAmount:Number(student.paid||0),createdAt:addDays(-20+index),dueDate:addDays(index%3===0?-8:12+index),status:Number(student.paid||0)>=Number(student.fee||0)?'Paid':Number(student.paid||0)?'Partially Paid':'Pending'})),
  paymentAttempts:[{id:'PAY-ATTEMPT-FAIL-01',paymentId:'PAY-ATTEMPT-FAIL-01',sid:8,studentId:8,billId:'BILL-2026-008',amt:0,mode:'Online Payment Gateway',date:addDays(-1),reference:'DEMO-DECLINED',rcpt:'',status:'Failed'}],
  expenses:[
    {id:'EXP-2026-101',category:'Utilities',description:'Electricity and water · November',amount:18400,date:addDays(-12),method:'Bank Transfer',recipient:'City Utilities',status:'Paid',approvedBy:'Rakesh Mehta',paidAt:addDays(-11)},
    {id:'EXP-2026-102',category:'School supplies',description:'Classroom stationery restock',amount:9200,date:addDays(-3),method:'UPI',recipient:'Bright Stationers',status:'Pending',submittedBy:'School Office'},
    {id:'EXP-2026-103',category:'Maintenance',description:'Science laboratory safety inspection',amount:12500,date:addDays(-1),method:'Bank Transfer',recipient:'SafeLab Services',status:'Pending',submittedBy:'Facilities Manager'}
  ],
  vendors:[
    {id:'VEN-101',name:'Bright Stationers',contact:'orders@brightstationers.example',phone:'9876501101',category:'School supplies',openingBalance:0},
    {id:'VEN-102',name:'City Utilities',contact:'billing@cityutilities.example',phone:'9876501102',category:'Utilities',openingBalance:0},
    {id:'VEN-103',name:'SafeLab Services',contact:'accounts@safelab.example',phone:'9876501103',category:'Maintenance',openingBalance:12500}
  ],
  vendorInvoices:[
    {id:'VIN-2026-011',vendorId:'VEN-101',description:'Term 2 classroom supplies',amount:14200,date:addDays(-5),dueDate:addDays(9),status:'Pending'},
    {id:'VIN-2026-012',vendorId:'VEN-102',description:'November utility statement',amount:18400,date:addDays(-12),dueDate:addDays(-2),status:'Paid'}
  ],
  bankTransactions:pays.slice(0,5).map((payment,index)=>({id:`BANK-${payment.id}`,date:payment.date,description:`Student fee · ${students.find(student=>Number(student.id)===Number(payment.sid))?.name||'Student'}`,amount:Number(payment.amt),reference:payment.rcpt,linkedPaymentId:payment.id,status:index<3?'Reconciled':'Pending'})).concat([
    {id:'BANK-UNMATCHED-01',date:addDays(-2),description:'Parent fee deposit · reference pending',amount:7500,reference:'NEFT-40192',linkedPaymentId:null,status:'Unmatched'},
    {id:'BANK-CHARGE-01',date:addDays(-1),description:'Bank service charge',amount:-350,reference:'CHG-1204',linkedPaymentId:null,status:'Review'}
  ]),
  reconciliationHistory:[],
  budgets:[
    {category:'Utilities',period:'2026-12',amount:40000},
    {category:'School supplies',period:'2026-12',amount:25000},
    {category:'Maintenance',period:'2026-12',amount:30000},
    {category:'Events & activities',period:'2026-12',amount:20000}
  ],
  budgetHistory:[],
  cashTransactions:[{id:'CASH-OPEN-2026',date:addDays(-30),type:'Opening balance',description:'Petty cash opening balance',amount:15000}],
  openingCash:15000,
  recurringExpenses:[{id:'REC-UTIL-01',category:'Utilities',description:'Monthly electricity and water',amount:18000,frequency:'Monthly',nextDue:addDays(12)}],
  journals:[
    {id:'JRN-2026-011',date:addDays(-12),reference:'EXP-2026-101',description:'November utilities paid',debitAccount:'Utilities expense',creditAccount:'Bank',amount:18400,status:'Posted'},
    {id:'JRN-2026-012',date:addDays(-5),reference:'FEE-COLLECTION',description:'Student fee receipts',debitAccount:'Bank',creditAccount:'Tuition income',amount:pays.slice(0,3).reduce((sum,payment)=>sum+Number(payment.amt||0),0),status:'Posted'}
  ],
  accounts:[
    {code:'1001',name:'Cash',type:'Asset',opening:15000},
    {code:'1010',name:'Bank',type:'Asset',opening:420000},
    {code:'2001',name:'Vendor payables',type:'Liability',opening:12500},
    {code:'4001',name:'Tuition income',type:'Income',opening:0},
    {code:'5001',name:'Utilities expense',type:'Expense',opening:0},
    {code:'5002',name:'School supplies',type:'Expense',opening:0},
    {code:'5003',name:'Salary expense',type:'Expense',opening:0}
  ],
  taxConfig:{financialYear:'2026-27',institutionName:'EduNext School Demo',gstin:'',tan:'',pan:'',gstApplicable:false,gstRate:'',tdsApplicable:true},
  taxRecords:[
    {id:'TAX-2026-001',type:'TDS',reference:'TDS-SAMPLE-11',description:'Vendor service deduction · review sample',amount:250,date:addDays(-18),status:'Pending review',section:'194C · configurable'},
    {id:'TAX-2026-002',type:'GST',reference:'GST-SAMPLE-11',description:'Input tax document · treatment not configured',amount:0,date:addDays(-9),status:'Review required',section:'Tax treatment pending'}
  ],
  taxConfigHistory:[],
  configurationHistory:[],
  compliance:[
    {id:'CMP-2026-001',name:'Monthly TDS statement review',dueDate:addDays(8),status:'Due Soon',owner:'Rakesh Mehta'},
    {id:'CMP-2026-002',name:'Annual institution accounts review',dueDate:'2027-03-31',status:'Pending',owner:'Finance Office'},
    {id:'CMP-2026-003',name:'November bank reconciliation',dueDate:addDays(-2),status:'Pending',owner:'Rakesh Mehta'}
  ],
  reminderHistory:[]
};
let accountantState=store.get('accountantState',accountantSeed);
['feeStructures','allocations','bills','paymentAttempts','expenses','vendors','vendorInvoices','bankTransactions','reconciliationHistory','budgets','budgetHistory','cashTransactions','recurringExpenses','journals','accounts','taxRecords','configurationHistory','taxConfigHistory','compliance','reminderHistory'].forEach(key=>{
  if(!Array.isArray(accountantState[key]))accountantState[key]=accountantSeed[key];
});
accountantState.taxConfig={...accountantSeed.taxConfig,...(accountantState.taxConfig||{})};
const seedExpansionFlag = 'erp_seedExpansion_v1';
if (!localStorage.getItem(seedExpansionFlag)) {
  const mergeSeed = (target, rows, key = 'id') => {
    const seen = new Set(target.map(item => String(item?.[key])));
    rows.forEach(item => { if (!seen.has(String(item[key]))) { target.push(item); seen.add(String(item[key])); } });
  };
  const classFees = {'4-A':25000,'5-B':28000,'6-A':30000,'7-C':32000};
  const extraNames = [
    'Vihaan Patel','Myra Desai','Arjun Menon','Diya Nair','Reyansh Gupta','Aadhya Rao',
    'Ishaan Khanna','Anika Bose','Atharv Shah','Saanvi Reddy','Kabir Joshi','Meera Pillai',
    'Vivaan Sethi','Kiara Thomas','Advik Kulkarni','Sara Fernandes','Rudra Bhat','Ira Mukherjee',
    'Ayaan Kapoor','Tara Iyer','Dhruv Malhotra','Navya Das','Arnav Chawla','Anvi George'
  ];
  const guardianNames = [
    'Rajesh Patel','Sunita Patel','Manoj Menon','Lakshmi Menon','Amit Gupta','Pooja Gupta',
    'Vikram Khanna','Ritu Khanna','Sanjay Shah','Nisha Shah','Prakash Sethi','Maya Sethi'
  ];
  const firstExtraStudentId=students.reduce((max,student)=>Math.max(max,Number(student.id)||0),0)+1;
  const extraStudents = extraNames.map((name,index) => {
    const cls = ['4-A','5-B','6-A','7-C'][index % 4];
    const guardian = guardianNames[Math.floor(index / 2)];
    const fee = classFees[cls];
    const paid = Math.round(fee * ([.6,.8,.4,.7,.5,.9][index % 6]));
    return {
      id:firstExtraStudentId+index,name,cls,roll:Math.floor(index/4)+3,fee,paid,
      phone:'98'+String(71000000+index*137).slice(-8),
      admissionNo:`ADM-2026-${String(firstExtraStudentId+index).padStart(3,'0')}`,
      enrolled:'2026-04-01',status:'Active',guardian,
      relationship:'Parent',documents:[],
      academicHistory:[{year:'2025–26',class:cls,result:'Promoted'}],
      studentCode:`STU-${String(firstExtraStudentId+index).padStart(3,'0')}`
    };
  });
  mergeSeed(students,extraStudents);

  // Each new guardian is linked to exactly two siblings; student records retain the same parent IDs.
  let nextParentId = parents.reduce((max,parent)=>Math.max(max,Number(parent.id)||0),0)+1;
  guardianNames.forEach((name,index)=>{
    const childIds=[firstExtraStudentId+index*2,firstExtraStudentId+index*2+1];
    let parent=parents.find(item=>item.name.toLowerCase()===name.toLowerCase());
    if(!parent){
      parent={id:nextParentId++,name,email:`${name.toLowerCase().replace(/\s+/g,'.')}@example.com`,phone:'98765'+String(22000+index*137).slice(-5),relationship:'Parent',childIds:[],portalEnabled:true};
      parents.push(parent);
    }
    parent.childIds=[...new Set([...(parent.childIds||[]).map(Number),...childIds])];
    childIds.forEach(id=>{
      const student=students.find(item=>Number(item.id)===id);
      if(student){student.parentId=parent.id;student.guardian=parent.name;student.relationship=parent.relationship||'Parent';}
    });
  });

  // Expand the existing attendance dates without replacing any attendance already entered.
  const attendanceDates=Object.keys(attendance).sort().slice(-10);
  extraStudents.forEach((student,index)=>attendanceDates.forEach((date,dayIndex)=>{
    attendance[date] ||= {};
    if(!attendance[date][student.id]){
      const pattern=(index+dayIndex*3)%17;
      attendance[date][student.id]=pattern===0?'A':pattern===7?'L':pattern===12?'E':'P';
    }
  }));

  // Add realistic fee receipts for the newly seeded students; totals match each student's paid balance.
  let nextPayId=pays.reduce((max,payment)=>Math.max(max,Number(payment.id)||0),0)+1;
  let nextReceipt=pays.reduce((max,payment)=>Math.max(max,Number(String(payment.rcpt||'').replace(/\D/g,''))||1000),1000)+1;
  extraStudents.forEach((student,index)=>{
    const first=Math.round(student.paid*.6),second=student.paid-first;
    if(first>0)pays.push({id:nextPayId++,sid:student.id,studentId:student.id,paymentId:nextPayId-1,amt:first,mode:index%2?'UPI':'Bank',date:addDays(-35+index%10),rcpt:`RC-${nextReceipt++}`});
    if(second>0)pays.push({id:nextPayId++,sid:student.id,studentId:student.id,paymentId:nextPayId-1,amt:second,mode:index%3?'UPI':'Cash',date:addDays(-12+index%8),rcpt:`RC-${nextReceipt++}`});
  });

  // Add published term assessments for all four existing classes.
  const publishedExamByClass={'4-A':1};
  let nextExamId=exams.reduce((max,exam)=>Math.max(max,Number(exam.id)||0),0)+1;
  ['5-B','6-A','7-C'].forEach((cls,index)=>{
    const id=nextExamId++;
    exams.push({id,name:'Term 1 Examination',class:cls,date:addDays(-18+index),status:'Results published',published:true});
    publishedExamByClass[cls]=id;
  });
  const subjectTeachers={
    English:{name:'Ms. Sharma',teacherId:'TCH-042',employeeId:'EMP-042'},
    Mathematics:{name:'Mr. Iyer',teacherId:'TCH-018',employeeId:'EMP-018'},
    Science:{name:'Ms. Rao',teacherId:'TCH-027',employeeId:'EMP-027'},
    'Social Studies':{name:'Ms. Fernandes',teacherId:'TCH-033',employeeId:'EMP-033'},
    Computer:{name:'Mr. Banerjee',teacherId:'TCH-034',employeeId:'EMP-034'}
  };
  const subjects=Object.keys(subjectTeachers);
  const resultRows=[];
  students.forEach((student,index)=>{
    const examId=publishedExamByClass[student.cls];
    if(!examId)return;
    subjects.forEach((subject,subjectIndex)=>{
      const exists=assessmentResults.some(result=>Number(result.studentId)===Number(student.id)&&Number(result.examId)===Number(examId)&&result.subject===subject);
      if(!exists){
        const marks=68+((index*7+subjectIndex*9)%31);
        resultRows.push({id:2000+Number(student.id)*10+subjectIndex,studentId:Number(student.id),examId,subject,assessment:'Term 1',marks,max:100,teacherRemarks:marks>=85?'Very good understanding and consistent effort':marks>=75?'Good progress; continue regular practice':'Making progress; additional revision is recommended',principalRemarks:'',enteredBy:subjectTeachers[subject].name,teacherId:subjectTeachers[subject].teacherId,approved:true,published:true});
      }
    });
  });
  mergeSeed(assessmentResults,resultRows);
  exams.forEach(exam=>{if(assessmentResults.some(result=>Number(result.examId)===Number(exam.id)&&result.published)){exam.published=true;exam.status='Results published';}});

  // Add two subject teachers and three non-teaching staff, with employee IDs used by HR and timetable records.
  const extraEmployees=[
    {id:'EMP-033',teacherId:'TCH-033',name:'Ms. Fernandes',role:'Social Studies Teacher',department:'Academics',email:'fernandes@edunext.edu',phone:'9876543220',qualification:'M.A. History · B.Ed.',experience:'5 years',monthlySalary:46000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2021-06-01',documents:[]},
    {id:'EMP-034',teacherId:'TCH-034',name:'Mr. Banerjee',role:'Computer Teacher',department:'Academics',email:'banerjee@edunext.edu',phone:'9876543221',qualification:'MCA · B.Ed.',experience:'4 years',monthlySalary:45000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2022-06-01',documents:[]},
    {id:'EMP-091',name:'Anita Thomas',role:'School Counsellor',department:'Student Welfare',email:'anita.thomas@edunext.edu',phone:'9876543222',qualification:'M.A. Psychology',experience:'6 years',monthlySalary:50000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2020-04-01',documents:[]},
    {id:'EMP-092',name:'Suresh Nair',role:'Transport Coordinator',department:'Transport',email:'suresh.nair@edunext.edu',phone:'9876543223',qualification:'B.Com.',experience:'8 years',monthlySalary:39000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2018-04-01',documents:[]},
    {id:'EMP-093',name:'Pooja Mehta',role:'School Coordinator',department:'Administration',email:'pooja.mehta@edunext.edu',phone:'9876543224',qualification:'B.A. · Administration',experience:'5 years',monthlySalary:42000,employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',joinedOn:'2021-04-01',documents:[]}
  ];
  mergeSeed(employees,extraEmployees);
  const employeeDates=Object.keys(employeeAttendance).sort().slice(-10);
  extraEmployees.forEach((employee,index)=>employeeDates.forEach((date,dayIndex)=>{
    employeeAttendance[date] ||= {};
    if(!employeeAttendance[date][employee.id])employeeAttendance[date][employee.id]=(index===2&&dayIndex===4)?'L':(index===3&&dayIndex===7)?'A':'P';
  }));
  payrollRuns.forEach(run=>{run.employeeIds=[...new Set([...(run.employeeIds||[]),...extraEmployees.filter(employee=>employee.employmentStatus==='Active').map(employee=>employee.id)])];});

  // Complete the timetable for the existing sections while keeping teacher and employee IDs aligned.
  const days=['Monday','Tuesday','Wednesday','Thursday','Friday'];
  const periods=['09:00–09:45','09:50–10:35','10:50–11:35','11:40–12:25'];
  let nextSlotId=timetable.reduce((max,slot)=>Math.max(max,Number(slot.id)||0),100)+1;
  ['5-B','6-A','7-C'].forEach((cls,classIndex)=>subjects.forEach((subject,subjectIndex)=>{
    const slotIndex=classIndex*5+subjectIndex+1;
    const day=days[Math.floor(slotIndex/4)%days.length],period=periods[slotIndex%4];
    const teacher=subjectTeachers[subject];
    if(!timetable.some(slot=>slot.class===cls&&slot.day===day&&slot.period===period)){
      timetable.push({id:nextSlotId++,class:cls,day,period,subject,teacher:teacher.name,teacherId:teacher.teacherId,employeeId:teacher.employeeId});
    }
  }));
  // Add the two missing subjects to 4-A without altering its existing timetable.
  [['Social Studies','Wednesday','12:30–13:15'],['Computer','Thursday','12:30–13:15']].forEach(([subject,day,period])=>{
    const teacher=subjectTeachers[subject];
    if(!timetable.some(slot=>slot.class==='4-A'&&slot.subject===subject))timetable.push({id:nextSlotId++,class:'4-A',day,period,subject,teacher:teacher.name,teacherId:teacher.teacherId,employeeId:teacher.employeeId});
  });

  // Shared class assignments are visible to the matching students and teacher class lists.
  const assignmentSeeds=[];
  ['4-A','5-B','6-A','7-C'].forEach((cls,index)=>{
    const assignmentSubject=['English','Mathematics','Science','English'][index];
    const teacher=subjectTeachers[assignmentSubject];
    assignmentSeeds.push(
      {id:`SEED-ASG-${cls}-01`,title:'Term 2 revision worksheet',class:cls,subject:assignmentSubject,owner:teacher.name,teacherId:teacher.teacherId,employeeId:teacher.employeeId,date:addDays(5+index),instructions:'Complete the revision questions in your notebook and bring your work to the next class.',fileName:'',fileData:'',studentIds:[]},
      {id:`SEED-ASG-${cls}-02`,title:'Class reading and reflection',class:cls,subject:'English',owner:'Ms. Sharma',teacherId:'TCH-042',employeeId:'EMP-042',date:addDays(9+index),instructions:'Read the assigned passage and write a short reflection in your own words.',fileName:'',fileData:'',studentIds:[]}
    );
  });
  mergeSeed(teacherAssignments,assignmentSeeds);

  // Add a wider library catalogue and issue sample books to the new students.
  const extraBooks=[
    {id:4,title:'The Secret Garden',category:'Fiction',copies:20,issued:0},
    {id:5,title:'Our Planet and Environment',category:'Science',copies:20,issued:0},
    {id:6,title:'Mathematics Made Clear',category:'Reference',copies:20,issued:0},
    {id:7,title:'Stories from Indian History',category:'History',copies:20,issued:0},
    {id:8,title:'Computer Basics for Schools',category:'Technology',copies:20,issued:0}
  ];
  mergeSeed(libraryItems,extraBooks);
  let nextLoanId=libraryLoans.reduce((max,loan)=>Math.max(max,Number(loan.id)||0),0)+1;
  extraStudents.forEach((student,index)=>libraryLoans.push({id:nextLoanId++,studentId:Number(student.id),bookId:4+(index%5),issued:addDays(-14+(index%7)),due:addDays(7+(index%7)),status:'Issued'}));
  libraryItems.forEach(book=>{book.issued=libraryLoans.filter(loan=>Number(loan.bookId)===Number(book.id)&&loan.status==='Issued').length;});

  // Additional linked activity across student, parent, finance and welfare panels.
  const extraCases=extraStudents.filter((student,index)=>index%8===2).map((student,index)=>({id:300+index,studentId:Number(student.id),category:index%2?'Academic support':'Attendance follow-up',summary:index%2?'Additional support requested in Mathematics':'Attendance follow-up with family',notes:'Class teacher has shared the concern with the school office.',action:'Review with class teacher',status:'In review',parentContacted:true,date:addDays(-4+index)}));
  mergeSeed(disciplineCases,extraCases);
  const extraLeaves=extraStudents.filter((student,index)=>index%9===4).map((student,index)=>({id:400+index,studentId:Number(student.id),start:addDays(-8+index),end:addDays(-7+index),reason:'Family commitment',status:index%2?'Approved':'Pending',submittedAt:addDays(-9+index),reviewedBy:index%2?'Principal':''}));
  mergeSeed(studentLeaves,extraLeaves);
  const extraSubmissions=extraStudents.filter((student,index)=>index%7===1).map((student,index)=>({id:`SEED-SUB-${student.id}`,assignmentId:`SEED-ASG-${student.cls}-01`,studentId:Number(student.id),submittedAt:addDays(-2+index),fileName:'revision-work.pdf',status:index%2?'Reviewed':'Submitted',feedback:index%2?'Good effort. Review the corrections noted in class.':''}));
  mergeSeed(studentSubmissions,extraSubmissions);
  const extraParentMessages=guardianNames.map((name,index)=>({id:500+index,parentId:parents.find(parent=>parent.name===name)?.id,from:'school',text:'Welcome to the EduNext parent portal. Your linked children’s attendance, academic updates and fee information are available here.',time:addDays(-index)}));
  mergeSeed(parentMessages,extraParentMessages);

  // Extend Accountant records using the same student, payment and employee identifiers.
  const existingAllocationIds=new Set(accountantState.allocations.map(item=>String(item.id)));
  const existingBillIds=new Set(accountantState.bills.map(item=>String(item.id)));
  extraStudents.forEach((student,index)=>{
    const allocationId=`ALLOC-${student.id}-2026`,billId=`BILL-2026-${String(student.id).padStart(3,'0')}`;
    if(!existingAllocationIds.has(allocationId))accountantState.allocations.push({id:allocationId,studentId:Number(student.id),academicYear:'2026-27',amount:Number(student.fee),adjustment:0,concession:0,date:student.enrolled});
    if(!existingBillIds.has(billId))accountantState.bills.push({id:billId,studentId:Number(student.id),academicYear:'2026-27',amount:Number(student.fee),paidAmount:Number(student.paid),createdAt:addDays(-20+index),dueDate:addDays(index%3===0?-8:12+index),status:student.paid>=student.fee?'Paid':student.paid?'Partially Paid':'Pending'});
  });
  const extraStudentIdSet=new Set(extraStudents.map(student=>Number(student.id)));
  const newBankRows=pays.filter(payment=>extraStudentIdSet.has(Number(payment.sid))).map(payment=>({id:`BANK-SEED-${payment.id}`,date:payment.date,description:`Student fee · ${students.find(student=>Number(student.id)===Number(payment.sid))?.name||'Student'}`,amount:Number(payment.amt),reference:payment.rcpt,linkedPaymentId:payment.id,status:'Pending'}));
  mergeSeed(accountantState.bankTransactions,newBankRows);

  const extraAppraisals=extraEmployees.map((employee,index)=>({id:`APR-SEED-${employee.id}`,employeeId:employee.id,cycle:'2026 Annual Review',rating:index%2?'4/5':'5/5',status:index%2?'Manager review':'Completed',feedback:'Reliable contribution to school operations and positive collaboration with colleagues.'}));
  mergeSeed(hrAppraisals,extraAppraisals);
  mergeSeed(hrEngagement,[
    {id:'WEL-SEED-EMP-091',employeeId:'EMP-091',type:'Feedback',subject:'Counselling room resources',status:'In review',date:addDays(-3),details:'Request for additional student wellbeing resources.'},
    {id:'WEL-SEED-EMP-092',employeeId:'EMP-092',type:'Recognition',subject:'Transport safety coordination',status:'Completed',date:addDays(-6),details:'Recognised for completing the term transport safety review.'}
  ]);

  // Persist a one-time marker; the normal save() below writes all expanded collections.
  localStorage.setItem(seedExpansionFlag,'1');
}

const employeeAttendanceRate = employeeId=>{
  const days=Object.values(employeeAttendance).filter(day=>['P','A','L','E'].includes(day?.[employeeId]));
  return days.length?Math.round(days.filter(day=>day[employeeId]==='P'||day[employeeId]==='L').length/days.length*100):0;
};
const save = () => {
  store.set('students',students); store.set('attendance',attendance); store.set('periodAttendance',periodAttendance); store.set('pays',pays);
  store.set('applications',applications); store.set('parents',parents); store.set('parentMessages',parentMessages);
  store.set('disciplineCases',disciplineCases); store.set('assessmentResults',assessmentResults);
  store.set('exams',exams); store.set('timetable',timetable); store.set('libraryItems',libraryItems);
  store.set('libraryLoans',libraryLoans); store.set('feeRequests',feeRequests); store.set('libraryFines',libraryFines); store.set('recentActivities',recentActivities);
  store.set('lowAttendanceAlertsEnabled',lowAttendanceAlertsEnabled);
  store.set('studentSubmissions',studentSubmissions); store.set('studentLeaves',studentLeaves);
  store.set('studentReminders',studentReminders);
  store.set('teacherAssignments',teacherAssignments); store.set('teacherMaterials',teacherMaterials);
  store.set('teacherLessons',teacherLessons); store.set('teacherAssessments',teacherAssessments);
  store.set('teacherQuestions',teacherQuestions); store.set('teacherStudentNotes',teacherStudentNotes);
  store.set('teacherAttendanceSubmissions',teacherAttendanceSubmissions);
  store.set('teacherMeetings',teacherMeetings); store.set('teacherLeaves',teacherLeaves);
  store.set('teacherProfile',teacherProfile);
  store.set('employees',employees);store.set('employeeAttendance',employeeAttendance);
  store.set('payrollRuns',payrollRuns);store.set('salaryPayments',salaryPayments);
  store.set('accountantState',accountantState);
  store.set('recruitmentCandidates',recruitmentCandidates);store.set('hrJobOpenings',hrJobOpenings);store.set('hrAppraisals',hrAppraisals);
  store.set('hrEngagement',hrEngagement);store.set('hrSelfServiceRequests',hrSelfServiceRequests);
  try{
    // Merge public Careers submissions made in another tab since this page loaded.
    const latestCandidates=JSON.parse(localStorage.getItem('erp_recruitmentCandidates')||'[]');
    if(Array.isArray(latestCandidates))latestCandidates.forEach(item=>{if(item&&!recruitmentCandidates.some(x=>String(x.id)===String(item.id)))recruitmentCandidates.unshift(item);});
  }catch(error){}
  try{
    // Merge enquiries submitted on the public site since this page loaded, so they are never overwritten.
    const latest=JSON.parse(localStorage.getItem('websiteEnquiries')||'[]');
    if(Array.isArray(latest))latest.forEach(item=>{if(item&&!websiteEnquiries.some(x=>String(x.id)===String(item.id)))websiteEnquiries.unshift(item);});
  }catch(error){}
  schoolEvents=publicWebsiteContent();
  schoolData={
    students,parents,attendance,periodAttendance,pays,applications,assessmentResults,exams,timetable,
    libraryItems,libraryLoans,feeRequests,libraryFines,teacherAssignments,teacherMaterials,
    teacherLessons,teacherAssessments,teacherQuestions,teacherStudentNotes,teacherAttendanceSubmissions,
    teacherMeetings,teacherLeaves,teacherProfile,studentSubmissions,studentLeaves,studentReminders,parentMessages,
    employees,employeeAttendance,payrollRuns,salaryPayments,accountantState,recruitmentCandidates,hrJobOpenings,hrAppraisals,hrEngagement,hrSelfServiceRequests,recentActivities,lowAttendanceAlertsEnabled,
    websiteEnquiries,schoolPublicContent:schoolEvents,academicYears:store.get('academicYears',['2025–26','2026–27']),currentAcademicYear:store.get('currentAcademicYear','2026–27'),academicTerms:store.get('academicTerms',[{id:1,name:'Term 1',range:'Apr–Sep'},{id:2,name:'Term 2',range:'Oct–Mar'}]),academicCurriculum:store.get('academicCurriculum',[])
  };
  store.set('schoolData',schoolData);
  sharedStore.set('websiteEnquiries',websiteEnquiries);
  sharedStore.set('schoolPublicContent',schoolEvents);
};
const logActivity = text => {
  recentActivities.unshift({text,time:'Just now'});
  recentActivities = recentActivities.slice(0,12);
  store.set('recentActivities',recentActivities);
  schoolData.recentActivities=recentActivities;
  store.set('schoolData',schoolData);
};

function demoRecords(p,m){
  if(p==='teacher'&&m==='Homework & Assignments')return [
    {id:1,title:'Fractions practice worksheet',pri:'Medium',owner:'Ms. Sharma',date:addDays(3),status:'Pending',subject:'Mathematics',instructions:'Complete questions 1–10 and show your working.',attachment:'Fractions practice worksheet.pdf'},
    {id:2,title:'Reading response: The Blue Umbrella',pri:'Low',owner:'Ms. Sharma',date:addDays(6),status:'Pending',subject:'English',instructions:'Write a short response describing the main character and your favourite scene.',attachment:'Reading response guide.pdf'},
    {id:3,title:'Plant life cycle diagram',pri:'Medium',owner:'Mr. Iyer',date:addDays(-2),status:'In progress',subject:'Science',instructions:'Label each stage of the plant life cycle and add one sentence per stage.',attachment:'Plant life cycle reference.pdf'}
  ];
  if(p==='teacher'&&m==='Learning Materials')return [
    {id:1,title:'Fractions: equivalent fractions notes',pri:'Medium',owner:'Ms. Sharma',date:addDays(1),status:'Approved',type:'Notes',description:'Review numerator, denominator and equivalent fractions.'},
    {id:2,title:'Plant life cycle worksheet',pri:'Low',owner:'Mr. Iyer',date:addDays(2),status:'Approved',type:'Worksheet',description:'Label the stages and check your answers with the class notes.'},
    {id:3,title:'Maths practice video',pri:'Low',owner:'Ms. Sharma',date:addDays(4),status:'Approved',type:'Video',description:'A short revision video for fractions.'}
  ];
  if(p==='website'&&m==='News & Announcements')return websiteContentSeed('news');
  if(p==='website'&&m==='Events & Calendar')return websiteContentSeed('events');
  return null;
}
function recs(p, m){
  const k='rec_'+p+'_'+m,h=hash(k),demo=demoRecords(p,m);let r=store.get(k);
  if(demo){
    const {subs,ai}=split(PANELS[p].mods[m]),titles=(ai?[...subs,'AI: '+ai]:subs).map(s=>s[0].toUpperCase()+s.slice(1));
    const generated=r&&r.length===titles.length&&r.every((x,i)=>x.id===i+1&&x.title===titles[i]&&x.pri===PRI[(h+i)%3]&&x.owner===NAMES[(h+i*3)%NAMES.length]&&x.status===STAT[(h+i*5)%4]);
    const legacy=p==='website'&&websiteContentIsLegacySeed(m==='News & Announcements'?'news':'events',r);
    if(!r||generated||legacy){r=demo;store.set(k,r);}
  }
  if(!r){
    const {subs,ai}=split(PANELS[p].mods[m]),list=ai?[...subs,'AI: '+ai]:subs;
    r=list.map((s,i)=>({id:i+1,title:s[0].toUpperCase()+s.slice(1),pri:PRI[(h+i)%3],owner:NAMES[(h+i*3)%NAMES.length],date:addDays((h+i*7)%30-10),status:STAT[(h+i*5)%4]}));
    store.set(k,r);
  }
  let repairedOwner=false;
  r.forEach((item,i)=>{
    if(!item.owner||item.owner==='undefined'){
      item.owner=NAMES[(h+i*3)%NAMES.length];
      repairedOwner=true;
    }
  });
  if(repairedOwner)store.set(k,r);
  return r;
}
const saveRecs = (p,m,r) => {
  store.set('rec_'+p+'_'+m, r);
  if(p==='website'){schoolEvents=publicWebsiteContent();sharedStore.set('schoolPublicContent',schoolEvents);}
};

// ---------- state / nav ----------
const dashboardModule = panel => panel==='accountant'?'Fee Allocation & Billing':panel==='student'?'Student Dashboard':panel==='parent'?'Parent Dashboard':panel==='hr'?'HR Dashboard':'Dashboard';
function readRoute(){
  const [rawPanel, ...rawModule] = location.hash.slice(1).split('/');
  let panel, mod;
  try {
    panel = decodeURIComponent(rawPanel || '');
    mod = decodeURIComponent(rawModule.join('/') || dashboardModule(panel));
  } catch { return null; }
  if (!PANELS[panel]) return null;
  return {panel, mod: PANELS[panel].mods[mod] ? mod : dashboardModule(panel)};
}
const route = readRoute();
const initialPanel = route?.panel || store.get('panel','principal');
let state = {panel:initialPanel, mod:route?.mod || dashboardModule(initialPanel)};
let drawer = null, pendingQ = '', ctx = {sort:'date', dir:1};
const $q = () => ($('#q')?.value || '').toLowerCase();
function goTo(panel, mod){
  if (!PANELS[panel]) return;
  state = {panel, mod: PANELS[panel].mods[mod] ? mod : dashboardModule(panel)};
  store.set('panel', panel);
  const hash = `#${encodeURIComponent(panel)}/${encodeURIComponent(state.mod)}`;
  if (location.hash !== hash) location.hash = hash;
  save();
  render();
}

// ---------- sidebar icons / dashboard banner ----------
const NAV_ICONS = [
  [/dashboard/i,'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'],
  [/fee|payment|payroll|financ|account|receipt|refund|expense|bank|billing|subscription|concession|dues/i,'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'],
  [/attendance|leave/i,'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>'],
  [/timetable|calendar|event|meeting/i,'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
  [/exam|report|result|grade|performance|analytics|appraisal/i,'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  [/communicat|notif|message|support|help|news/i,'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
  [/library|academic|lesson|homework|subject|resource|material|class|learning|training|curriculum/i,'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V21h16"/>'],
  [/student|parent|user|employee|staff|teacher|profile|child|admission|recruit|onboard|welfare/i,'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 5a3.5 3.5 0 0 1 0 6.5M22 20a6 6 0 0 0-4-5.6"/>'],
  [/security|audit|discipline|compliance/i,'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'],
  [/setting|system|integration|management/i,'<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>']
];
const navIcon = m => `<svg viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS.find(([re])=>re.test(m))?.[1] || '<path d="M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6"/>'}</svg>`;
const welcomeBanner = p => `<div class="welcome"><div><p>${esc(p.name)} portal</p><h2>Welcome back, ${esc(p.user)}</h2></div><span>${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span></div>`;

function render(){
  const basePanel = PANELS[state.panel];
  const signedInName=state.panel==='student'?currentStudent()?.name:state.panel==='parent'?linkedParent()?.name:state.panel==='teacher'?teacherProfile.name:basePanel.user;
  const p = {...basePanel,user:signedInName||basePanel.user};
  drawer = null;
  $('.gs').hidden = state.mod!==dashboardModule(state.panel);
  const roleSwitcher=$('#roleSwitcher');
  if(state.panel==='student'){
    const active=currentStudent();
    roleSwitcher.innerHTML=`<label>Student<select id="demoStudentId">${students.map(student=>`<option value="${student.id}" ${Number(student.id)===Number(active?.id)?'selected':''}>${esc(student.name)} · ${esc(student.cls)}</option>`).join('')}</select></label>`;
  }else if(state.panel==='parent'){
    const parent=linkedParent(),children=parentChildren(),child=parentCurrentChild();
    roleSwitcher.innerHTML=`<label>Parent<select id="demoParentId">${parents.filter(item=>item.portalEnabled).map(item=>`<option value="${item.id}" ${Number(item.id)===Number(parent?.id)?'selected':''}>${esc(item.name)}</option>`).join('')}</select></label><label>Child<select id="demoParentChildId">${children.map(student=>`<option value="${student.id}" ${Number(student.id)===Number(child?.id)?'selected':''}>${esc(student.name)} · ${esc(student.cls)}</option>`).join('')}</select></label>`;
  }else roleSwitcher.innerHTML='';
  const navItem=(m,label=m)=>`<button data-m="${esc(m)}" class="${m===state.mod?'on':''}"${m===state.mod?' aria-current="page"':''}>${navIcon(m)}<span>${esc(label)}</span></button>`;
  $('#nav').innerHTML = NAV_SECTIONS[state.panel] ? sectionNavHTML(navItem) : Object.keys(p.mods).map(m=>navItem(m)).join('');
  $('#title').textContent = state.mod; $('#crumb').textContent = p.name; $('#panelName').textContent = p.name+' portal';
  $('#who').textContent = p.user; $('#avatar').textContent = p.user.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const teacherAccess=employees.find(employee=>employee.id===teacherProfile.employeeId);
  $('#view').innerHTML = state.panel==='teacher'&&(!teacherAccess||teacherAccess.employmentStatus!=='Active'||!teacherAccess.accessEnabled)
    ? '<div class="card"><h2>Teacher portal access disabled</h2><p class="muted">This employee record is inactive. Contact HR or the school administrator.</p></div>'
    : state.mod===dashboardModule(state.panel) ? welcomeBanner(p) + dashboard(p) : moduleView(p, state.mod);
  if (pendingQ && $('#q')){ $('#q').value = pendingQ; } pendingQ = '';
  drawer && drawer(); $('#side').classList.remove('open');
  $('#nav .on')?.scrollIntoView({block:'nearest'});
}

function dashboard(p){
  if (state.panel==='superadmin') return saDashboard();
  if (state.panel==='principal') return principalDashboard();
  if (state.panel==='teacher') return teacherDashboard();
  if (state.panel==='parent') return parentDashboard();
  if (state.panel==='student') return studentDashboard();
  if (state.panel==='hr') return hrDashboard();
  if (state.panel==='accountant') return accountantFeeWorkflowView();
  const all = Object.keys(p.mods).filter(m=>m!=='Dashboard'&&p.mods[m]!=='live').flatMap(m=>recs(state.panel,m).map(r=>({...r,mod:m})));
  const cnt = s => all.filter(r=>r.status===s).length;
  const over = all.filter(r=>r.date<today && r.status!=='Completed').length;
  let stats = [[all.length,'Records'],[cnt('Pending'),'Pending'],[cnt('Completed'),'Completed'],[over,'Overdue']];
  if (['principal','teacher','accountant','parent','student'].includes(state.panel)){
    const due = students.reduce((a,s)=>a+s.fee-s.paid,0), pr = periodAttendance.filter(row=>row.date===today).reduce((sum,row)=>sum+Object.values(row.statuses||{}).filter(status=>status==='P'||status==='L').length,0);
    stats = stats.concat([[students.length,'Students'],[pr+' / '+students.length,'Present today'],[inr(pays.reduce((a,x)=>a+x.amt,0)),'Fees collected'],[inr(due),'Fees due']]);
  }
  const by = {}; all.forEach(r=>{ if(r.status!=='Completed') by[r.mod]=(by[r.mod]||0)+1; });
  const top = Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,8), mx = Math.max(1,...top.map(t=>t[1]));
  const soon = all.filter(r=>r.status!=='Completed').sort((a,b)=>a.date<b.date?-1:1).slice(0,7);
  const moduleCards=Object.entries(p.mods).filter(([m])=>m!=='Dashboard').map(([m,d])=>`<div class="card" data-m="${esc(m)}"><h2>${esc(m)}</h2><span class="stat"><span>${d==='live'?'Live school data':recs(state.panel,m).length+' records'}</span></span>${state.panel==='principal'?`<button class="btn sm alt" data-m="${esc(m)}">Open module</button>`:`<a class="mod-link" data-page href="modules/${slug(state.panel)}/${(typeof MODULE_FOLDERS!=='undefined'&&MODULE_FOLDERS[state.panel]?.[m])||slug(m)}/index.html">View module folder</a>`}</div>`).join('');
  return `<div class="grid">${stats.map(s=>`<div class="card stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>
  <div class="cols"><div class="card"><h2>Open items by module</h2>${top.map(([m,n])=>`<div class="hb" data-m="${esc(m)}"><span>${esc(m)}</span><i style="width:${n/mx*100}px"></i><span>${n}</span></div>`).join('')||'<div class="empty">Nothing open.</div>'}</div>
  <div class="card"><h2>Due soon</h2>${soon.map(r=>`<button class="li" data-m="${esc(r.mod)}" data-q="${esc(r.title)}">${esc(r.title)}<br><small>${esc(r.mod)} · ${r.date} · ${esc(r.owner)}</small></button>`).join('')}</div></div>
  <h2>All modules</h2><br><div class="mods">${moduleCards}</div>`;
}
let accountantUiState=store.get('accountantUiState',{feeStep:'allocation',feeHistory:'allocations',expenseTab:'expenses',accountingTab:'accounts'});
const accountantSteps=[['allocation','Fee allocation'],['bills','Bill generation'],['payment','Payment management'],['receipts','Receipt history'],['history','History']];
const accountantStatus=status=>`<span class="tag ${['Paid','Approved','Reconciled','Filed','Completed','Posted'].includes(status)?'p':['Pending','Pending review','Due Soon','Partially Paid','Unmatched','Review'].includes(status)?'a':''}">${esc(status||'Pending')}</span>`;
const accountantFeeStructure=className=>accountantState.feeStructures.find(item=>item.className===className)||accountantState.feeStructures[0];
const accountantFeeTotal=structure=>(structure?.feeHeads||[]).reduce((sum,head)=>sum+Number(head.amount||0),0);
const accountantStudent=id=>students.find(student=>Number(student.id)===Number(id));
const accountantStudentName=id=>accountantStudent(id)?.name||'Unknown student';
const acctRowAttrs=sid=>`data-cls="${esc(accountantStudent(sid)?.cls||'')}" data-student="${sid}"`; // rows filterable by class / student
const acctClassOptions=()=>[...new Set(students.map(s=>s.cls))].sort().map(c=>`<option>${esc(c)}</option>`).join('');
const accountantBillBalance=bill=>Math.max(0,Number(bill.amount||0)-Number(bill.paidAmount||0));
const accountantTabs=(key,items,current)=>`<div class="acct-tabs" role="tablist">${items.map(([value,label])=>`<button type="button" class="btn sm ${current===value?'':'alt'}" data-acct-tab="${key}" data-acct-value="${value}" aria-selected="${current===value}">${label}</button>`).join('')}</div>`;
const accountantSaveActivity=message=>{save();logActivity(message);};
function accountantEnsureAccount(name,type){
  let account=accountantState.accounts.find(item=>item.name===name);
  if(!account){account={code:`D${String(accountantState.accounts.length+1).padStart(3,'0')}`,name,type,opening:0};accountantState.accounts.push(account);}
  return account;
}
function accountantFeeWorkflowView(){
  return feeWorkspaceShell(); // class-first student fee records (see principal-directory.js)
}
function accountantPaymentTable(withFilter=false){
  const records=[...pays,...accountantState.paymentAttempts].slice().reverse();
  return `${withFilter?principalFilterBar('acctfees','Search payment, bill or student…',true):''}<div class="table-wrap"><table><tr><th>Payment ID</th><th>Student</th><th>Bill</th><th>Amount</th><th>Method</th><th>Reference</th><th>Date</th><th>Status</th></tr>${records.map(payment=>`<tr ${acctRowAttrs(payment.sid)}><td>${esc(payment.paymentId||payment.id)}</td><td>${esc(accountantStudentName(payment.sid))}</td><td>${esc(accountantState.bills.find(bill=>bill.id===payment.billId)?.id||'Opening balance')}</td><td>${inr(payment.amt)}</td><td>${esc(payment.mode)}</td><td>${esc(payment.reference||'—')}</td><td>${esc(payment.date)}</td><td>${accountantStatus(payment.status||'Paid')}</td></tr>`).join('')||'<tr><td colspan="8">No payments recorded.</td></tr>'}</table></div>`;
}
function accountantReceiptTable(){
  const receipts=pays.filter(payment=>Number(payment.amt)>0&&payment.status!=='Refunded');
  return `<section class="card"><h2>Step 4 · Receipts</h2><p class="muted">Receipts are linked to successful payments.</p>${principalFilterBar('acctfees','Search receipt or student…',true)}<div class="table-wrap"><table><tr><th>Receipt number</th><th>Student</th><th>Payment</th><th>Method</th><th>Reference</th><th>Date</th><th></th></tr>${receipts.slice().reverse().map(payment=>`<tr ${acctRowAttrs(payment.sid)}><td>${esc(payment.rcpt||'—')}</td><td>${esc(accountantStudentName(payment.sid))}</td><td>${inr(payment.amt)}</td><td>${esc(payment.mode)}</td><td>${esc(payment.reference||'—')}</td><td>${esc(payment.date)}</td><td><button class="btn sm alt" data-acct-receipt="${payment.id}">Download</button></td></tr>`).join('')||'<tr><td colspan="7">No receipts exist yet. Recording a payment creates one.</td></tr>'}</table></div></section>`;
}
function accountantModuleView(module){
  return ({
    'Fee Allocation & Billing':accountantFeeWorkflowView,
    'Finance Dashboard':accountantFinanceDashboardView,
    'Financial Reports':accountantReportsView,
    'Fee Configuration':accountantFeeConfigurationView,
    'Fee Dues & Defaulters':accountantDuesView,
    'Concessions & Scholarships':accountantConcessionsView,
    'Bank Reconciliation':accountantBankView,
    'Expense & Payment Management':accountantExpensesView,
    'Financial Accounting':accountantAccountingView,
    'Payroll Coordination':accountantPayrollView,
    'Tax & Compliance':accountantTaxView
  })[module]?.()||accountantFeeWorkflowView();
}
function accountantFinanceDashboardView(){
  const totalAllocated=accountantState.allocations.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const totalBilled=accountantState.bills.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const collected=pays.reduce((sum,payment)=>sum+Number(payment.amt||0),0);
  const outstanding=students.reduce((sum,student)=>sum+Math.max(0,Number(student.fee||0)-Number(student.paid||0)),0);
  const todayCollection=pays.filter(payment=>payment.date===today).reduce((sum,payment)=>sum+Number(payment.amt||0),0);
  const month= today.slice(0,7);
  const monthCollection=pays.filter(payment=>String(payment.date).slice(0,7)===month).reduce((sum,payment)=>sum+Number(payment.amt||0),0);
  const pending=accountantState.expenses.filter(item=>item.status==='Pending').length+salaryPayments.filter(payment=>!['Approved','Paid','Rejected'].includes(payment.status)).length+accountantState.vendorInvoices.filter(item=>item.status==='Pending').length+feeRequests.filter(request=>request.status==='Pending').length;
  const selectedClass=store.get('accountantDashboardClass','');
  const classes=[...new Set(students.map(student=>student.cls))].sort();
  const outstandingByClass=classes.map(cls=>{const group=students.filter(student=>student.cls===cls);return {cls,group,due:group.reduce((sum,student)=>sum+Math.max(0,student.fee-student.paid),0),count:group.filter(student=>student.fee>student.paid).length};});
  const monthBuckets=Array.from({length:6},(_,index)=>{const date=new Date();date.setDate(1);date.setMonth(date.getMonth()-5+index);const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;return {key,label:date.toLocaleDateString('en-IN',{month:'short'}),amount:pays.filter(payment=>String(payment.date).slice(0,7)===key).reduce((sum,payment)=>sum+Number(payment.amt||0),0)};});
  const maxCollection=Math.max(1,...monthBuckets.map(item=>item.amount));
  const selected=outstandingByClass.find(item=>item.cls===selectedClass);
  const expensePending=accountantState.expenses.filter(item=>item.status==='Pending');
  return `<div class="acct-intro"><div><p class="eyebrow">Finance overview</p><h2>School finance at a glance</h2><p class="muted">Live totals are calculated from the shared student, payment, bill, expense and HR payroll demo records.</p></div></div>
    <div class="grid">${[[inr(totalAllocated),'Fees allocated'],[inr(totalBilled),'Amount billed'],[inr(collected),'Amount collected'],[inr(outstanding),'Outstanding fees'],[inr(todayCollection),"Today's collection"],[inr(monthCollection),'Monthly collection'],[pending,'Pending approvals']].map(([value,label])=>`<div class="card stat"><b>${value}</b><span>${label}</span></div>`).join('')}</div>
    <div class="cols" data-ptab="Overview"><section class="card"><h2>Class-wise outstanding fees</h2><p class="muted">Select a class to review student-level balances.</p><div class="table-wrap"><table><tr><th>Class / section</th><th>Students with dues</th><th>Outstanding</th><th></th></tr>${outstandingByClass.map(item=>`<tr><td>${esc(item.cls)}</td><td>${item.count}</td><td>${inr(item.due)}</td><td><button class="btn sm alt" data-acct-class="${esc(item.cls)}">View details</button></td></tr>`).join('')}</table></div>
      ${selected?`<h3>${esc(selected.cls)} · student balances</h3><div class="table-wrap"><table><tr><th>Student</th><th>Student ID</th><th>Total fees</th><th>Paid</th><th>Balance</th><th>Due date</th><th>Status</th></tr>${selected.group.map(student=>{const bill=accountantState.bills.find(item=>Number(item.studentId)===Number(student.id));const balance=Math.max(0,student.fee-student.paid);return `<tr><td>${esc(student.name)}</td><td>${esc(student.admissionNo)}</td><td>${inr(student.fee)}</td><td>${inr(student.paid)}</td><td>${inr(balance)}</td><td>${esc(bill?.dueDate||'—')}</td><td>${accountantStatus(balance?'Pending':'Paid')}</td></tr>`}).join('')}</table></div><button class="btn sm alt" data-acct-class="">Close details</button>`:''}</section>
      <section class="card"><h2>Monthly collection trend</h2><p class="muted">Recorded tuition payments by month.</p>${monthBuckets.map(item=>`<div class="acct-chart-row"><span>${esc(item.label)}</span><div class="acct-chart-track"><i style="width:${Math.max(1,item.amount/maxCollection*100)}%"></i></div><b>${inr(item.amount)}</b></div>`).join('')}<h3>Daily collection · last 7 days</h3>${accountantDailyCollectionBars()}</section></div>
    <div class="cols" data-ptab="Collections"><section class="card"><h2>Collection by fee category</h2><div class="table-wrap"><table><tr><th>Fee category</th><th>Configured annual total</th></tr>${[...new Set(accountantState.feeStructures.flatMap(item=>item.feeHeads.map(head=>head.name)))].map(name=>{const amount=accountantState.feeStructures.reduce((sum,item)=>sum+Number(item.feeHeads.find(head=>head.name===name)?.amount||0)*students.filter(student=>student.cls===item.className).length,0);return `<tr><td>${esc(name)}</td><td>${inr(amount)}</td></tr>`}).join('')}</table></div></section>
      <section class="card"><h2>Payment method breakdown</h2>${['Cash','UPI','Bank Transfer','Cheque','Online Payment Gateway','Bank','Existing balance'].map(method=>{const amount=pays.filter(payment=>payment.mode===method).reduce((sum,payment)=>sum+Number(payment.amt||0),0);return amount?`<div class="acct-chart-row"><span>${esc(method)}</span><div class="acct-chart-track"><i style="width:${Math.max(4,amount/Math.max(1,collected)*100)}%"></i></div><b>${inr(amount)}</b></div>`:''}).join('')||'<p class="empty">No payment methods recorded.</p>'}</section></div>
    <div class="cols" data-ptab="Activity"><section class="card"><h2>Recent transactions</h2>${accountantPaymentTable()}</section><section class="card"><h2>Pending approvals & alerts</h2><p>${pending} expense or salary request(s) require review.</p>${expensePending.slice(0,4).map(item=>`<div class="activity"><span>${esc(item.description)} · ${inr(item.amount)}</span>${accountantStatus(item.status)}</div>`).join('')||'<p class="muted">No pending general expenses.</p>'}<p class="notice">${students.filter(student=>student.fee>student.paid).length} student account(s) have outstanding balances.</p></section></div>
    <section class="card" data-ptab="Activity"><h2>Recent receipts</h2><div class="table-wrap"><table><tr><th>Receipt</th><th>Student</th><th>Amount</th><th>Date</th></tr>${pays.filter(payment=>Number(payment.amt)>0&&payment.status!=='Refunded').slice().reverse().slice(0,5).map(payment=>`<tr><td>${esc(payment.rcpt)}</td><td>${esc(accountantStudentName(payment.sid))}</td><td>${inr(payment.amt)}</td><td>${esc(payment.date)}</td></tr>`).join('')}</table></div></section>`;
}
function accountantFeeConfigurationView(){
  const className=store.get('accountantConfigClass',accountantState.feeStructures[0]?.className||'');
  const structure=accountantFeeStructure(className),heads=structure?.feeHeads||[];
  return `<div class="acct-intro"><div><p class="eyebrow">Fee setup</p><h2>Academic-year fee configuration</h2><p class="muted">Edit the demo class structure, installment schedule and late-fee rules. Tax treatment remains configurable separately.</p></div></div>
    <section class="card" data-ptab="Configure"><form id="accountantFeeConfigForm" class="inline-form"><label>Academic year<input name="academicYear" value="${esc(structure?.academicYear||'2026-27')}" required></label>
      <label>Class / section<select id="accountantConfigClass" name="className">${accountantState.feeStructures.map(item=>`<option ${item.className===className?'selected':''}>${esc(item.className)}</option>`).join('')}</select></label>
      ${heads.map(head=>`<div class="acct-fee-head"><label>Fee head<input name="feeHeadName" value="${esc(head.name)}" required maxlength="60"></label><label>Amount (₹)<input name="feeHeadAmount" type="number" min="0" step="100" value="${Number(head.amount)}" required></label></div>`).join('')}
      <div class="acct-fee-head"><label>Optional additional fee head<input name="extraFeeHeadName" maxlength="60" placeholder="Optional fee"></label><label>Amount (₹)<input name="extraFeeHeadAmount" type="number" min="0" step="100" value="0"></label></div>
      <label>Installment count<select name="installmentCount">${[1,2,3,4,6].map(count=>`<option ${Number(structure?.installmentCount)===count?'selected':''}>${count}</option>`).join('')}</select></label>
      <label>Installment due days (comma-separated)<input name="installmentDueDays" value="${(structure?.installmentDueDays||[]).join(',')}" placeholder="10,10,10,10"></label>
      <label>Late fee type<select name="lateMode">${['fixed','percentage'].map(mode=>`<option ${structure?.lateFee?.mode===mode?'selected':''}>${mode}</option>`).join('')}</select></label>
      <label>Late fee value<input name="lateAmount" type="number" min="0" step="0.5" value="${Number(structure?.lateFee?.amount||0)}"></label>
      <label>Grace period (days)<input name="graceDays" type="number" min="0" value="${Number(structure?.lateFee?.graceDays||0)}"></label>
      <label>Late fee frequency<select name="frequency">${['one-time','monthly','weekly'].map(value=>`<option ${structure?.lateFee?.frequency===value?'selected':''}>${value}</option>`).join('')}</select></label>
      <p class="acct-wide"><b>Annual total per student:</b> ${inr(accountantFeeTotal(structure))} · ${students.filter(student=>student.cls===className).length} students</p>
      <button class="btn acct-wide">Save fee configuration</button></form></section>
    <section class="card" data-ptab="Class comparison"><h2>Class-wise fee comparison</h2>${principalFilterBar('acctcfg','',false)}<div class="table-wrap"><table><tr><th>Class</th><th>Students</th><th>Fee heads</th><th>Annual total per student</th><th>Installments</th></tr>${accountantState.feeStructures.map(item=>`<tr data-cls="${esc(item.className)}"><td>${esc(item.className)}</td><td>${students.filter(student=>student.cls===item.className).length}</td><td>${item.feeHeads.map(head=>`${esc(head.name)}: ${inr(head.amount)}`).join('<br>')}</td><td>${inr(accountantFeeTotal(item))}</td><td>${item.installmentCount}</td></tr>`).join('')}</table></div></section>
    <section class="card" data-ptab="History"><h2>Configuration history</h2>${(accountantState.configurationHistory||[]).length?`<div class="table-wrap"><table><tr><th>Date</th><th>Class</th><th>Academic year</th><th>Updated by</th></tr>${accountantState.configurationHistory.map(item=>`<tr><td>${esc(item.date)}</td><td>${esc(item.className)}</td><td>${esc(item.academicYear)}</td><td>${esc(item.updatedBy)}</td></tr>`).join('')}</table></div>`:'<p class="muted">Saved configuration changes will appear here.</p>'}</section>`;
}
function accountantDuesView(){
  const classFilter=store.get('accountantDuesClass',''),statusFilter=store.get('accountantDuesStatus','All balances');
  const dues=students.map(student=>({student,balance:Math.max(0,student.fee-student.paid),bill:accountantState.bills.find(item=>Number(item.studentId)===Number(student.id))})).filter(item=>item.balance>0&&(!classFilter||item.student.cls===classFilter)&& (statusFilter==='All balances'||(statusFilter==='Overdue'&&item.bill?.dueDate<today)||(statusFilter==='Not overdue'&&item.bill?.dueDate>=today)));
  const overdue=dues.filter(item=>item.bill?.dueDate<today);
  return `<div class="acct-intro"><div><p class="eyebrow">Receivables</p><h2>Fee dues & defaulters</h2><p class="muted">Balances are based on the same student fee and payment records used by the parent and student fee panels.</p></div><button class="btn alt" id="accountantDuesExport">Export dues report</button></div>
    <div class="grid"><div class="card stat"><b>${inr(dues.reduce((sum,item)=>sum+item.balance,0))}</b><span>Total outstanding</span></div><div class="card stat"><b>${dues.length}</b><span>Students with dues</span></div><div class="card stat"><b>${overdue.length}</b><span>Overdue accounts</span></div><div class="card stat"><b>${accountantState.reminderHistory.length}</b><span>Reminders sent</span></div></div>
    
    <section class="card" data-ptab="Student dues"><h2>Student-wise dues</h2><div class="bar"><label>Class / section<select id="accountantDuesClass"><option value="">All classes</option>${[...new Set(students.map(student=>student.cls))].sort().map(cls=>`<option ${classFilter===cls?'selected':''}>${esc(cls)}</option>`).join('')}</select></label><label>Academic year<select><option>2026-27</option><option>2025-26</option></select></label><label>Payment status<select id="accountantDuesStatus">${['All balances','Overdue','Not overdue'].map(value=>`<option ${statusFilter===value?'selected':''}>${value}</option>`).join('')}</select></label></div>${rowFilterBar('acctdues','Search student or ID…',false)}<div class="table-wrap"><table><tr><th>Student</th><th>Student ID</th><th>Class</th><th>Total fees</th><th>Paid</th><th>Balance</th><th>Due date</th><th>Status</th><th></th></tr>${dues.map(item=>`<tr data-f><td>${esc(item.student.name)}</td><td>${esc(item.student.admissionNo)}</td><td>${esc(item.student.cls)}</td><td>${inr(item.student.fee)}</td><td>${inr(item.student.paid)}</td><td>${inr(item.balance)}</td><td>${esc(item.bill?.dueDate||'—')}</td><td>${accountantStatus(item.bill?.dueDate<today?'Overdue':'Pending')}</td><td><button class="btn sm alt" data-acct-reminder="${item.student.id}">Send reminder</button></td></tr>`).join('')||'<tr><td colspan="9">No outstanding balances for this filter.</td></tr>'}</table></div></section>
    <section class="card" data-ptab="Reminder history"><h2>Reminder history</h2><div class="table-wrap"><table><tr><th>Student</th><th>Class</th><th>Sent</th><th>Message</th></tr>${accountantState.reminderHistory.slice().reverse().map(item=>`<tr><td>${esc(accountantStudentName(item.studentId))}</td><td>${esc(accountantStudent(item.studentId)?.cls||'—')}</td><td>${esc(item.date)}</td><td>${esc(item.message)}</td></tr>`).join('')||'<tr><td colspan="4">No reminders sent.</td></tr>'}</table></div></section>`;
}
function accountantConcessionsView(){
  const rows=feeRequests.filter(request=>['Concession','Scholarship'].includes(request.type)).map(request=>`<tr ${acctRowAttrs(request.studentId)}><td>${esc(accountantStudentName(request.studentId))}</td><td>${esc(accountantStudent(request.studentId)?.cls||'—')}</td><td>${esc(request.type)}</td><td>${inr(request.amount)}</td><td>${esc(request.reason)}</td><td>${esc(request.validity||'—')}</td><td>${accountantStatus(request.status)}</td><td>${request.status==='Pending'?`<button class="btn sm" data-acct-concession="${request.id}:Approved">Approve</button> <button class="btn sm bad" data-acct-concession="${request.id}:Declined">Decline</button>`:'—'}</td></tr>`).join('');
  return `<div class="acct-intro"><div><p class="eyebrow">Review & approval</p><h2>Concessions & scholarships</h2><p class="muted">Requests remain pending until an Accountant reviews them. Approved amounts update the linked student's fee balance.</p></div></div>
    <section class="card" data-ptab="Applications"><h2>Applications & decisions</h2>${principalFilterBar('acctconc','Search reason or type…',true)}<div class="table-wrap"><table><tr><th>Student</th><th>Class</th><th>Type</th><th>Amount</th><th>Reason</th><th>Validity</th><th>Status</th><th>Action</th></tr>${rows||'<tr><td colspan="8">No concession or scholarship requests.</td></tr>'}</table></div>
      <p class="muted">Requests approved earlier are included in fee allocations and student balances. Do not treat demo approvals as eligibility decisions.</p></section>
    <section class="card" data-ptab="New request"><h2>Submit a demo request</h2><form id="accountantConcessionForm" class="inline-form"><label>Class / section<select data-studentclass="studentId"><option value="">All classes</option>${acctClassOptions()}</select></label><label>Student<select name="studentId">${students.map(student=>`<option value="${student.id}">${esc(student.name)} · ${esc(student.cls)}</option>`).join('')}</select></label><label>Request type<select name="type"><option>Concession</option><option>Scholarship</option></select></label><label>Requested amount<input name="amount" type="number" min="1" required></label><label>Reason<input name="reason" maxlength="180" required></label><label>Validity through<input name="validity" type="date"></label><button class="btn">Submit for approval</button></form></section>`;
}
function accountantBankView(){
  const unmatched=accountantState.bankTransactions.filter(item=>item.status!=='Reconciled').length;
  return `<div class="acct-intro"><div><p class="eyebrow">Banking</p><h2>Bank reconciliation</h2><p class="muted">Demo bank transactions can be matched to recorded ERP payments or reviewed as unmatched items.</p></div><button class="btn alt" id="accountantBankExport">Export reconciliation</button></div>
    <div class="grid"><div class="card stat"><b>${accountantState.bankTransactions.length}</b><span>Statement transactions</span></div><div class="card stat"><b>${accountantState.bankTransactions.filter(item=>item.status==='Reconciled').length}</b><span>Reconciled</span></div><div class="card stat"><b>${unmatched}</b><span>Pending review</span></div></div>
    <section class="card" data-ptab="Accounts"><h2>School bank accounts</h2><div class="table-wrap"><table><tr><th>Account</th><th>Bank</th><th>Account number</th><th>Currency</th><th>Demo balance</th></tr><tr><td>Operating account</td><td>EduNext Demo Bank</td><td>•••• 2048</td><td>INR</td><td>${inr(420000)}</td></tr><tr><td>Petty cash</td><td>Cash book</td><td>—</td><td>INR</td><td>${inr(accountantState.openingCash+accountantState.cashTransactions.reduce((sum,item)=>sum+(item.type==='Outflow'?-Number(item.amount):Number(item.amount)),0))}</td></tr></table></div></section>
    <section class="card" data-ptab="Statement matching"><h2>Import statement CSV</h2><p class="muted">Expected columns: date, description, amount, reference. Rows are stored locally for this browser demo.</p><form id="accountantBankImportForm" class="inline-form"><label class="acct-wide">CSV statement<input name="statement" type="file" accept=".csv,text/csv" required></label><button class="btn">Import transactions</button></form></section>
    <section class="card" data-ptab="Statement matching"><h2>Statement matching</h2>${rowFilterBar('acctbank','Search description or reference…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Description</th><th>Reference</th><th>Amount</th><th>ERP payment match</th><th>Status</th><th></th></tr>${accountantState.bankTransactions.map(item=>`<tr data-f data-date="${esc(item.date)}"><td>${esc(item.date)}</td><td>${esc(item.description)}</td><td>${esc(item.reference||'—')}</td><td>${inr(item.amount)}</td><td>${item.status==='Reconciled'?esc(item.linkedPaymentId):`<select data-accountant-bank-link="${esc(item.id)}"><option value="">Choose matching payment</option>${pays.filter(payment=>Number(payment.amt)>0&&payment.status!=='Refunded').map(payment=>`<option value="${payment.id}" ${String(payment.id)===String(item.linkedPaymentId)?'selected':''}>${esc(payment.rcpt)} · ${esc(accountantStudentName(payment.sid))} · ${inr(payment.amt)}</option>`).join('')}</select>`}</td><td>${accountantStatus(item.status)}</td><td>${item.status==='Reconciled'?'Matched':`<button class="btn sm" data-acct-bank-match="${esc(item.id)}">Match / review</button>`}</td></tr>`).join('')||'<tr><td colspan="7">No bank transactions available.</td></tr>'}</table></div></section>
    <section class="card" data-ptab="History"><h2>Reconciliation history</h2><div class="table-wrap"><table><tr><th>Date</th><th>Transaction</th><th>ERP payment</th><th>Action</th></tr>${accountantState.reconciliationHistory.map(item=>`<tr><td>${esc(item.date)}</td><td>${esc(item.bankId)}</td><td>${esc(item.paymentId||'—')}</td><td>${esc(item.action)}</td></tr>`).join('')||'<tr><td colspan="4">Reconciled transactions will be recorded here.</td></tr>'}</table></div></section>`;
}
function accountantExpensesView(){
  const tab=accountantUiState.expenseTab||'expenses';
  const tabs=[['expenses','General expenses'],['salary','Salary payments'],['vendors','Vendors & invoices'],['cash','Petty cash & recurring'],['budgets','Budgets'],['approvals','Approvals & history']];
  const expenseRows=accountantState.expenses.slice().reverse().map(item=>`<tr data-f data-date="${esc(item.date)}"><td>${esc(item.id)}</td><td>${esc(item.category)}</td><td>${esc(item.description)}</td><td>${esc(item.recipient)}</td><td>${inr(item.amount)}</td><td>${esc(item.date)}</td><td>${accountantStatus(item.status)}</td><td>${item.status==='Pending'?`<button class="btn sm" data-acct-expense="${esc(item.id)}:Approved">Approve</button> <button class="btn sm bad" data-acct-expense="${esc(item.id)}:Rejected">Reject</button>`:item.status==='Approved'?`<button class="btn sm" data-acct-expense-paid="${esc(item.id)}">Record payment</button>`:item.status==='Paid'?`<button class="btn sm alt" data-acct-voucher="${esc(item.id)}">Voucher</button>`:'—'}</td></tr>`).join('');
  let body='';
  if(tab==='expenses')body=`<section class="card"><h2>Record general expense</h2><form id="accountantExpenseForm" class="inline-form"><label>Category<select name="category">${['Utilities','Internet & telephone','Maintenance','Repairs','Cleaning & housekeeping','Stationery & office supplies','Laboratory supplies','Library purchases','Sports equipment','School events','Transportation','Other operational expense'].map(value=>`<option>${value}</option>`).join('')}</select></label><label>Description / purpose<input name="description" maxlength="160" required></label><label>Recipient / vendor<input name="recipient" maxlength="120" required></label><label>Amount<input name="amount" type="number" min="1" required></label><label>Date<input name="date" type="date" value="${today}" required></label><label>Payment method<select name="method">${['Cash','UPI','Bank Transfer','Cheque'].map(value=>`<option>${value}</option>`).join('')}</select></label><label>Supporting document<input name="document" type="file"></label><button class="btn">Submit for approval</button></form></section>
    <section class="card"><h2>Expense history</h2>${rowFilterBar('acctexp','Search category, recipient or description…',true)}<div class="table-wrap"><table><tr><th>Transaction</th><th>Category</th><th>Description</th><th>Recipient</th><th>Amount</th><th>Date</th><th>Status</th><th>Action</th></tr>${expenseRows||'<tr><td colspan="8">No expenses recorded.</td></tr>'}</table></div></section>`;
  if(tab==='salary')body=accountantSalaryPaymentsCard();
  if(tab==='vendors')body=`<section class="card"><h2>Vendor directory</h2><div class="table-wrap"><table><tr><th>Vendor</th><th>Vendor ID</th><th>Category</th><th>Contact</th><th>Phone</th><th>Opening balance</th></tr>${accountantState.vendors.map(vendor=>`<tr><td>${esc(vendor.name)}</td><td>${esc(vendor.id)}</td><td>${esc(vendor.category)}</td><td>${esc(vendor.contact)}</td><td>${esc(vendor.phone)}</td><td>${inr(vendor.openingBalance)}</td></tr>`).join('')}</table></div>
    <h3>Vendor invoices & payments</h3><div class="table-wrap"><table><tr><th>Invoice</th><th>Vendor</th><th>Description</th><th>Amount</th><th>Due date</th><th>Status</th><th></th></tr>${accountantState.vendorInvoices.map(invoice=>`<tr><td>${esc(invoice.id)}</td><td>${esc(accountantState.vendors.find(vendor=>vendor.id===invoice.vendorId)?.name||'Unknown')}</td><td>${esc(invoice.description)}</td><td>${inr(invoice.amount)}</td><td>${esc(invoice.dueDate)}</td><td>${accountantStatus(invoice.status)}</td><td>${invoice.status==='Pending'?`<button class="btn sm" data-acct-vendor="${esc(invoice.id)}:Approved">Approve</button>`:invoice.status==='Approved'?`<button class="btn sm" data-acct-vendor-paid="${esc(invoice.id)}">Pay</button>`:'—'}</td></tr>`).join('')}</table></div></section>
    <section class="card"><h2>Add vendor invoice</h2><form id="accountantVendorForm" class="inline-form"><label>Vendor<select name="vendorId">${accountantState.vendors.map(vendor=>`<option value="${esc(vendor.id)}">${esc(vendor.name)}</option>`).join('')}</select></label><label>Invoice description<input name="description" required></label><label>Amount<input name="amount" type="number" min="1" required></label><label>Invoice date<input name="date" type="date" value="${today}" required></label><label>Due date<input name="dueDate" type="date" value="${addDays(14)}" required></label><label>Supporting document<input name="document" type="file"></label><button class="btn">Submit invoice for approval</button></form></section>`;
  if(tab==='cash'){
    const cashBalance=accountantState.openingCash+accountantState.cashTransactions.reduce((sum,item)=>sum+(item.type==='Outflow'?-Number(item.amount):Number(item.amount)),0);
    body=`<section class="card"><h2>Petty cash · balance ${inr(cashBalance)}</h2><form id="accountantCashForm" class="inline-form"><label>Transaction type<select name="type"><option>Inflow</option><option>Outflow</option></select></label><label>Description<input name="description" required></label><label>Amount<input name="amount" type="number" min="1" required></label><label>Date<input name="date" type="date" value="${today}" required></label><button class="btn">Add cash transaction</button></form><div class="table-wrap"><table><tr><th>Date</th><th>Type</th><th>Description</th><th>Amount</th></tr>${accountantState.cashTransactions.slice().reverse().map(item=>`<tr><td>${esc(item.date)}</td><td>${esc(item.type)}</td><td>${esc(item.description)}</td><td>${inr(item.amount)}</td></tr>`).join('')}</table></div></section>
    <section class="card"><h2>Recurring expenses</h2><form id="accountantRecurringForm" class="inline-form"><label>Category<input name="category" required></label><label>Description<input name="description" required></label><label>Amount<input name="amount" type="number" min="1" required></label><label>Frequency<select name="frequency"><option>Monthly</option><option>Quarterly</option><option>Annual</option></select></label><label>Next due<input name="nextDue" type="date" value="${addDays(30)}"></label><button class="btn">Add recurring expense</button></form><div class="table-wrap"><table><tr><th>Category</th><th>Description</th><th>Amount</th><th>Frequency</th><th>Next due</th></tr>${accountantState.recurringExpenses.map(item=>`<tr><td>${esc(item.category)}</td><td>${esc(item.description)}</td><td>${inr(item.amount)}</td><td>${esc(item.frequency)}</td><td>${esc(item.nextDue)}</td></tr>`).join('')}</table></div></section>`;
  }
  if(tab==='budgets')body=`<section class="card"><h2>Expense budgets</h2><form id="accountantBudgetForm" class="inline-form"><label>Category<input name="category" required></label><label>Period (YYYY-MM)<input name="period" type="month" value="${today.slice(0,7)}" required></label><label>Budget amount<input name="amount" type="number" min="1" required></label><button class="btn">Set budget</button></form><div class="table-wrap"><table><tr><th>Category</th><th>Period</th><th>Budget</th><th>Actual spending</th><th>Remaining</th></tr>${accountantState.budgets.map(budget=>{const actual=accountantState.expenses.filter(item=>item.category===budget.category&&String(item.date).slice(0,7)===budget.period&&item.status==='Paid').reduce((sum,item)=>sum+Number(item.amount),0);return `<tr><td>${esc(budget.category)}</td><td>${esc(budget.period)}</td><td>${inr(budget.amount)}</td><td>${inr(actual)}</td><td>${inr(budget.amount-actual)}</td></tr>`}).join('')}</table></div><h3>Budget changes</h3><div class="table-wrap"><table><tr><th>Date</th><th>Category</th><th>Period</th><th>Previous</th><th>New</th></tr>${accountantState.budgetHistory.map(item=>`<tr><td>${esc(item.date)}</td><td>${esc(item.category)}</td><td>${esc(item.period)}</td><td>${inr(item.previousAmount)}</td><td>${inr(item.amount)}</td></tr>`).join('')||'<tr><td colspan="5">No budget changes recorded.</td></tr>'}</table></div></section>`;
  if(tab==='approvals')body=`<section class="card"><h2>Payment approvals</h2><p class="muted">Only approved requests can be recorded as paid.</p><div class="table-wrap"><table><tr><th>Request</th><th>Recipient</th><th>Purpose</th><th>Amount</th><th>Submitted</th><th>Status</th><th>Action</th></tr>${accountantState.expenses.filter(item=>['Pending','Approved','Rejected','Paid'].includes(item.status)).map(item=>`<tr><td>${esc(item.id)}</td><td>${esc(item.recipient)}</td><td>${esc(item.description)}</td><td>${inr(item.amount)}</td><td>${esc(item.submittedBy||'Rakesh Mehta')}</td><td>${accountantStatus(item.status)}${item.approvedBy?`<small> · ${esc(item.approvedBy)} ${esc(item.approvalDate||'')}</small>`:''}</td><td>${item.status==='Pending'?`<button class="btn sm" data-acct-expense="${esc(item.id)}:Approved">Approve</button> <button class="btn sm bad" data-acct-expense="${esc(item.id)}:Rejected">Reject</button>`:item.status==='Approved'?`<button class="btn sm" data-acct-expense-paid="${esc(item.id)}">Record payment</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="7">No expense requests.</td></tr>'}</table></div><h3>Refund requests</h3><div class="table-wrap"><table><tr><th>Student</th><th>Reason</th><th>Amount</th><th>Status</th><th>Action</th></tr>${feeRequests.filter(request=>request.type==='Refund').map(request=>`<tr><td>${esc(accountantStudentName(request.studentId))}</td><td>${esc(request.reason)}</td><td>${inr(request.amount)}</td><td>${accountantStatus(request.status)}</td><td>${request.status==='Pending'?`<button class="btn sm" data-acct-refund="${request.id}:Approved">Approve</button> <button class="btn sm bad" data-acct-refund="${request.id}:Declined">Decline</button>`:request.status==='Approved'?`<button class="btn sm" data-acct-refund-paid="${request.id}">Record refund</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="5">No refund requests.</td></tr>'}</table></div><h3>Salary requests from HR</h3>${accountantSalaryPaymentsCard()}</section>`;
  return `<div class="acct-intro"><div><p class="eyebrow">Outflows</p><h2>Expense & payment management</h2><p class="muted">Payment requests require review before demo disbursement. Salary processing stays with HR.</p></div><button class="btn alt" id="accountantExpenseExport">Export financial history</button></div>${accountantTabs('expenseTab',tabs,tab)}${body}`;
}
function accountantSalaryPaymentsCard(){
  return `<div class="table-wrap"><table><tr><th>Payroll period</th><th>Employee</th><th>Payment ID</th><th>Amount</th><th>Status</th><th>Action</th></tr>${salaryPayments.map(payment=>`<tr><td>${esc(payrollRuns.find(run=>run.id===payment.payrollId)?.period||'—')}</td><td>${esc(employees.find(employee=>employee.id===payment.employeeId)?.name||payment.employeeId)}</td><td>${esc(payment.paymentId)}</td><td>${inr(payment.amount)}</td><td>${accountantStatus(payment.status||'Pending')}</td><td>${payment.status==='Pending'?`<button class="btn sm" data-acct-salary-approve="${esc(payment.paymentId)}">Approve</button>`:payment.status==='Approved'?`<button class="btn sm" data-salary-paid="${esc(payment.paymentId)}">Record payment</button>`:payment.status==='Paid'?`<button class="btn sm alt" data-acct-salary-voucher="${esc(payment.paymentId)}">Voucher</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="6">Finalized payroll from HR will appear here.</td></tr>'}</table></div>`;
}
function accountantReportsView(){
  const type=store.get('accountantReportType','Fee collection'),classFilter=store.get('accountantReportClass','');
  const reportTypes=['Fee collection','Class-wise fee collection','Student fee ledger','Outstanding fees','Defaulter report','Fee category','Concession & scholarship','Payment method','Receipt report','Bank reconciliation','Expense report','Salary payment','Income report','Cash flow','Financial accounting','Tax & compliance'];
  let columns=[],rows=[];
  if(type==='Fee collection'||type==='Student fee ledger'||type==='Outstanding fees'||type==='Defaulter report'){
    columns=['Student','Student ID','Class','Total fees','Paid','Balance','Due date','Status'];
    rows=students.map(student=>{const bill=accountantState.bills.find(item=>Number(item.studentId)===Number(student.id));return [student.name,student.admissionNo,student.cls,student.fee,student.paid,Math.max(0,student.fee-student.paid),bill?.dueDate||'—',student.fee<=student.paid?'Paid':bill?.dueDate<today?'Overdue':'Pending'];});
    if(type==='Defaulter report')rows=rows.filter(row=>row[5]>0&&row[6]<today);
    if(type==='Outstanding fees')rows=rows.filter(row=>row[5]>0);
  }else if(type==='Class-wise fee collection'){
    columns=['Class','Students','Fees allocated','Collected','Outstanding'];
    rows=[...new Set(students.map(student=>student.cls))].map(cls=>{const group=students.filter(student=>student.cls===cls);return [cls,group.length,group.reduce((sum,student)=>sum+student.fee,0),group.reduce((sum,student)=>sum+student.paid,0),group.reduce((sum,student)=>sum+Math.max(0,student.fee-student.paid),0)];});
  }else if(type==='Fee category'){
    columns=['Class','Fee category','Configured amount'];
    rows=accountantState.feeStructures.flatMap(structure=>structure.feeHeads.map(head=>[structure.className,head.name,head.amount]));
  }else if(type==='Concession & scholarship'){
    columns=['Student','Class','Type','Amount','Reason','Status'];
    rows=feeRequests.map(item=>[accountantStudentName(item.studentId),accountantStudent(item.studentId)?.cls||'—',item.type,item.amount,item.reason,item.status]);
  }else if(type==='Payment method'){
    columns=['Payment method','Transactions','Total collected'];
    rows=[...new Set(pays.map(payment=>payment.mode))].map(method=>{const group=pays.filter(payment=>payment.mode===method);return [method,group.length,group.reduce((sum,payment)=>sum+Number(payment.amt||0),0)];});
  }else if(type==='Receipt report'){
    columns=['Receipt','Student','Class','Amount','Method','Date'];
    rows=pays.map(payment=>[payment.rcpt,accountantStudentName(payment.sid),accountantStudent(payment.sid)?.cls||'—',payment.amt,payment.mode,payment.date]);
  }else if(type==='Bank reconciliation'){
    columns=['Date','Description','Reference','Amount','Linked payment','Status'];
    rows=accountantState.bankTransactions.map(item=>[item.date,item.description,item.reference,item.amount,item.linkedPaymentId||'—',item.status]);
  }else if(type==='Expense report'){
    columns=['Date','Category','Description','Recipient','Amount','Status'];
    rows=accountantState.expenses.map(item=>[item.date,item.category,item.description,item.recipient,item.amount,item.status]);
  }else if(type==='Salary payment'){
    columns=['Payroll period','Employee','Payment ID','Amount','Date','Status'];
    rows=salaryPayments.map(item=>[payrollRuns.find(run=>run.id===item.payrollId)?.period||'—',employees.find(employee=>employee.id===item.employeeId)?.name||item.employeeId,item.paymentId,item.amount,item.date||'—',item.status]);
  }else if(type==='Income report'||type==='Cash flow'){
    columns=['Date','Type','Reference','Description','Amount'];
    rows=pays.map(payment=>[payment.date,'Income',payment.rcpt,`${accountantStudentName(payment.sid)} · ${payment.mode}`,payment.amt]).concat(accountantState.expenses.filter(item=>item.status==='Paid').map(item=>[item.paidAt||item.date,'Expense',item.id,item.description,-Number(item.amount)]));
  }else if(type==='Financial accounting'){
    columns=['Date','Reference','Description','Debit account','Credit account','Amount','Status'];
    rows=accountantState.journals.map(item=>[item.date,item.reference,item.description,item.debitAccount,item.creditAccount,item.amount,item.status]);
  }else{
    columns=['Type','Reference','Description','Amount','Date','Status'];
    rows=accountantState.taxRecords.map(item=>[item.type,item.reference,item.description,item.amount,item.date,item.status]);
  }
  const classColumn=['Class-wise fee collection','Fee category'].includes(type)?0:
    type==='Concession & scholarship'?1:
    ['Student fee ledger','Outstanding fees','Defaulter report','Fee collection','Receipt report'].includes(type)?2:-1;
  const from=store.get('accountantReportFrom',''),to=store.get('accountantReportTo',''),search=String(store.get('accountantReportSearch','')).toLowerCase();
  const dateColumn=columns.findIndex(column=>/date|due/i.test(column));
  const filtered=rows.filter(row=>
    (!classFilter||classColumn<0||row[classColumn]===classFilter)&&
    (!from||dateColumn<0||String(row[dateColumn])>=from)&&
    (!to||dateColumn<0||String(row[dateColumn])<=to)&&
    (!search||row.join(' ').toLowerCase().includes(search))
  );
  const amountColumn=type==='Class-wise fee collection'?4:['Fee collection','Student fee ledger','Outstanding fees','Defaulter report'].includes(type)?5:columns.findIndex(column=>/amount|balance|collected|outstanding|fees/i.test(column));
  const total=filtered.reduce((sum,row)=>sum+(Number(row[amountColumn])||0),0);
  return `<div class="acct-intro"><div><p class="eyebrow">Reports & analytics</p><h2>Financial reports</h2><p class="muted">Choose a report to filter, review, print or download a local CSV extract.</p></div><button class="btn alt" id="accountantReportExport">Download CSV</button><button class="btn alt" id="accountantReportPrint">Print</button></div>
    <div class="bar"><label>Report<select id="accountantReportType">${reportTypes.map(value=>`<option ${type===value?'selected':''}>${esc(value)}</option>`).join('')}</select></label><label>Class / section<select id="accountantReportClass"><option value="">All classes</option>${[...new Set(students.map(student=>student.cls))].sort().map(cls=>`<option ${classFilter===cls?'selected':''}>${esc(cls)}</option>`).join('')}</select></label><label>From<input id="accountantReportFrom" type="date" value="${esc(from)}"></label><label>To<input id="accountantReportTo" type="date" value="${esc(to)}"></label><label>Search<input id="accountantReportSearch" type="search" value="${esc(search)}" placeholder="Search report rows"></label></div>
    <div class="grid"><div class="card stat"><b>${filtered.length}</b><span>Report rows</span></div><div class="card stat"><b>${inr(total)}</b><span>${['Class-wise fee collection','Fee collection','Student fee ledger','Outstanding fees','Defaulter report'].includes(type)?'Outstanding / balance total':'Amount total'}</span></div></div>
    <section class="card" data-ptab="Report"><h2>${esc(type)}</h2><div class="table-wrap"><table><tr>${columns.map(column=>`<th>${esc(column)}</th>`).join('')}</tr>${filtered.map(row=>`<tr>${row.map((cell,index)=>`<td>${typeof cell==='number'&&/amount|fees|paid|balance|collected|outstanding/i.test(columns[index]||'')?inr(cell):esc(cell??'—')}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${columns.length}">No records match the selected report filters.</td></tr>`}</table></div></section>
    <div class="cols" data-ptab="Trends & notes"><section class="card"><h2>Monthly collections</h2>${accountantMonthlyCollectionBars()}</section><section class="card"><h2>Report notes</h2><p class="muted">Reports use the current demo records. Values are illustrative and are not statutory financial statements or tax filings.</p><p><b>Academic year:</b> ${esc(store.get('currentAcademicYear','2026–27'))}</p></section></div>`;
}
function accountantMonthlyCollectionBars(){
  const values=Array.from({length:6},(_,index)=>{const date=new Date();date.setDate(1);date.setMonth(date.getMonth()-5+index);const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;return {label:date.toLocaleDateString('en-IN',{month:'short',year:'2-digit'}),value:pays.filter(payment=>String(payment.date).slice(0,7)===key).reduce((sum,payment)=>sum+Number(payment.amt||0),0)};});
  const max=Math.max(1,...values.map(item=>item.value));
  return values.map(item=>`<div class="acct-chart-row"><span>${esc(item.label)}</span><div class="acct-chart-track"><i style="width:${Math.max(1,item.value/max*100)}%"></i></div><b>${inr(item.value)}</b></div>`).join('');
}
function accountantDailyCollectionBars(){
  const values=Array.from({length:7},(_,index)=>{const date=addDays(index-6);return {date,label:new Date(`${date}T00:00:00`).toLocaleDateString('en-IN',{weekday:'short'}),value:pays.filter(payment=>payment.date===date).reduce((sum,payment)=>sum+Number(payment.amt||0),0)};});
  const max=Math.max(1,...values.map(item=>item.value));
  return values.map(item=>`<div class="acct-chart-row"><span>${esc(item.label)}</span><div class="acct-chart-track"><i style="width:${Math.max(1,item.value/max*100)}%"></i></div><b>${inr(item.value)}</b></div>`).join('');
}
function accountantExportVisible(filename){
  const rows=[...$('#view').querySelectorAll('table')].flatMap(table=>[...table.querySelectorAll('tr')].map(row=>[...row.querySelectorAll('th,td')].map(cell=>cell.innerText.trim())));
  downloadCSV(filename,rows);
}
function accountantAccountingView(){
  const tab=accountantUiState.accountingTab||'accounts';
  const tabs=[['accounts','Chart of accounts'],['cash','Cash book'],['bank','Bank book'],['ledgers','Subsidiary ledgers'],['journals','Journal entries'],['trial','Trial balance'],['statements','Statements']];
  const movement=account=>accountantState.journals.filter(entry=>entry.status==='Posted').reduce((result,entry)=>{
    if(entry.debitAccount===account.name)result.debit+=Number(entry.amount||0);
    if(entry.creditAccount===account.name)result.credit+=Number(entry.amount||0);
    return result;
  },{debit:0,credit:0});
  const accountRows=accountantState.accounts.map(account=>{
    const change=movement(account),normalDebit=['Asset','Expense'].includes(account.type);
    const balance=Number(account.opening||0)+(normalDebit?change.debit-change.credit:change.credit-change.debit);
    return {account,change,balance};
  });
  let body='';
  if(tab==='accounts')body=`<section class="card"><h2>Chart of accounts</h2><p class="muted">Illustrative account balances from demo journals. This is not a statutory accounting system.</p><div class="table-wrap"><table><tr><th>Code</th><th>Account</th><th>Category</th><th>Opening balance</th><th>Debits</th><th>Credits</th><th>Demo balance</th></tr>${accountRows.map(({account,change,balance})=>`<tr><td>${esc(account.code)}</td><td>${esc(account.name)}</td><td>${esc(account.type)}</td><td>${inr(account.opening)}</td><td>${inr(change.debit)}</td><td>${inr(change.credit)}</td><td>${inr(balance)}</td></tr>`).join('')}</table></div></section>`;
  if(tab==='cash'||tab==='bank'){
    const accountName=tab==='cash'?'Cash':'Bank';
    const rows=accountantState.journals.filter(entry=>entry.debitAccount===accountName||entry.creditAccount===accountName);
    body=`<section class="card"><h2>${tab==='cash'?'Cash book':'Bank book'} · ${accountName}</h2><div class="table-wrap"><table><tr><th>Date</th><th>Reference</th><th>Description</th><th>Debit</th><th>Credit</th><th>Status</th></tr>${rows.map(entry=>`<tr><td>${esc(entry.date)}</td><td>${esc(entry.reference)}</td><td>${esc(entry.description)}</td><td>${entry.debitAccount===accountName?inr(entry.amount):'—'}</td><td>${entry.creditAccount===accountName?inr(entry.amount):'—'}</td><td>${accountantStatus(entry.status)}</td></tr>`).join('')||'<tr><td colspan="6">No posted entries for this account.</td></tr>'}</table></div></section>`;
  }
  if(tab==='ledgers')body=`<section class="card"><h2>Student subsidiary ledger</h2>${principalFilterBar('acctledger','Search student or ID…',true)}<div class="table-wrap"><table><tr><th>Student</th><th>Student ID</th><th>Class</th><th>Annual fee</th><th>Payments / refunds</th><th>Balance</th></tr>${students.map(student=>`<tr data-cls="${esc(student.cls)}" data-student="${student.id}"><td>${esc(student.name)}</td><td>${esc(student.admissionNo)}</td><td>${esc(student.cls)}</td><td>${inr(student.fee)}</td><td>${inr(pays.filter(payment=>Number(payment.sid)===Number(student.id)).reduce((sum,payment)=>sum+Number(payment.amt||0),0))}</td><td>${inr(Math.max(0,student.fee-student.paid))}</td></tr>`).join('')}</table></div><h3>Vendor subsidiary ledger</h3><div class="table-wrap"><table><tr><th>Vendor</th><th>Invoices</th><th>Paid</th><th>Outstanding</th></tr>${accountantState.vendors.map(vendor=>{const invoices=accountantState.vendorInvoices.filter(item=>item.vendorId===vendor.id);return `<tr><td>${esc(vendor.name)}</td><td>${invoices.length}</td><td>${inr(invoices.filter(item=>item.status==='Paid').reduce((sum,item)=>sum+Number(item.amount),0))}</td><td>${inr(invoices.filter(item=>item.status!=='Paid').reduce((sum,item)=>sum+Number(item.amount),0))}</td></tr>`}).join('')}</table></div></section>`;
  if(tab==='journals')body=`<section class="card"><h2>Journal entries</h2><form id="accountantJournalForm" class="inline-form"><label>Date<input name="date" type="date" value="${today}" required></label><label>Reference<input name="reference" maxlength="60" required></label><label>Description<input name="description" maxlength="150" required></label><label>Debit account<select name="debitAccount">${accountantState.accounts.map(account=>`<option>${esc(account.name)}</option>`).join('')}</select></label><label>Credit account<select name="creditAccount">${accountantState.accounts.map(account=>`<option>${esc(account.name)}</option>`).join('')}</select></label><label>Amount<input name="amount" type="number" min="1" required></label><button class="btn">Save balanced demo entry</button></form>
    <div class="table-wrap"><table><tr><th>Date</th><th>Reference</th><th>Description</th><th>Debit</th><th>Credit</th><th>Amount</th><th>Status</th></tr>${accountantState.journals.slice().reverse().map(entry=>`<tr><td>${esc(entry.date)}</td><td>${esc(entry.reference)}</td><td>${esc(entry.description)}</td><td>${esc(entry.debitAccount)}</td><td>${esc(entry.creditAccount)}</td><td>${inr(entry.amount)}</td><td>${accountantStatus(entry.status)}</td></tr>`).join('')}</table></div></section>`;
  if(tab==='trial')body=`<section class="card"><h2>Trial balance · demo</h2><div class="table-wrap"><table><tr><th>Account</th><th>Debit balance</th><th>Credit balance</th></tr>${accountRows.map(({account,balance})=>`<tr><td>${esc(account.code)} · ${esc(account.name)}</td><td>${balance>0&&['Asset','Expense'].includes(account.type)?inr(balance):'—'}</td><td>${balance>0&&!['Asset','Expense'].includes(account.type)?inr(balance):'—'}</td></tr>`).join('')}<tr><th>Total</th><th>${inr(accountRows.filter(row=>['Asset','Expense'].includes(row.account.type)).reduce((sum,row)=>sum+Math.max(0,row.balance),0))}</th><th>${inr(accountRows.filter(row=>!['Asset','Expense'].includes(row.account.type)).reduce((sum,row)=>sum+Math.max(0,row.balance),0))}</th></tr></table></div></section>`;
  if(tab==='statements'){
    const income=accountRows.filter(row=>row.account.type==='Income').reduce((sum,row)=>sum+row.balance,0);
    const expenses=accountRows.filter(row=>row.account.type==='Expense').reduce((sum,row)=>sum+row.balance,0);
    const assets=accountRows.filter(row=>row.account.type==='Asset').reduce((sum,row)=>sum+row.balance,0);
    const liabilities=accountRows.filter(row=>row.account.type==='Liability').reduce((sum,row)=>sum+row.balance,0);
    body=`<section class="card"><h2>Income & expenditure · demo</h2><div class="grid"><div class="card stat"><b>${inr(income)}</b><span>Recorded income</span></div><div class="card stat"><b>${inr(expenses)}</b><span>Recorded expenditure</span></div><div class="card stat"><b>${inr(income-expenses)}</b><span>Net demo result</span></div></div><h2>Balance sheet summary</h2><div class="table-wrap"><table><tr><th>Assets</th><th>Liabilities</th><th>Net assets (demo)</th></tr><tr><td>${inr(assets)}</td><td>${inr(liabilities)}</td><td>${inr(assets-liabilities)}</td></tr></table></div><p class="muted">Opening balances and sample journals only. No statutory reporting or backend ledger is connected.</p></section>`;
  }
  return `<div class="acct-intro"><div><p class="eyebrow">Books & ledgers</p><h2>Financial accounting</h2><p class="muted">Demo chart of accounts, cash and bank books, journals and trial balance. Not integrated statutory accounting.</p></div><button class="btn alt" id="accountantAccountingExport">Export ledger</button></div>${accountantTabs('accountingTab',tabs,tab)}${body}`;
}
function accountantPayrollView(){
  const finalized=payrollRuns.filter(run=>run.status==='Finalized'||salaryPayments.some(payment=>payment.payrollId===run.id));
  const total=salaryPayments.reduce((sum,payment)=>sum+Number(payment.amount||0),0);
  const paid=salaryPayments.filter(payment=>payment.status==='Paid').reduce((sum,payment)=>sum+Number(payment.amount||0),0);
  return `<div class="acct-intro"><div><p class="eyebrow">HR handoff</p><h2>Payroll coordination</h2><p class="muted">HR owns salary calculation and finalization. Accountant reviews approved payroll payment requests and records disbursement.</p></div><button class="btn alt" id="accountantPayrollExport">Export payroll summary</button></div>
    <div class="grid"><div class="card stat"><b>${finalized.length}</b><span>Finalized HR payroll runs</span></div><div class="card stat"><b>${inr(total)}</b><span>Salary payment requests</span></div><div class="card stat"><b>${inr(paid)}</b><span>Recorded disbursements</span></div><div class="card stat"><b>${salaryPayments.filter(payment=>payment.status==='Pending').length}</b><span>Awaiting approval</span></div></div>
    <section class="card" data-ptab="Payroll runs"><h2>HR payroll summaries</h2><div class="table-wrap"><table><tr><th>Payroll period</th><th>Run ID</th><th>Status</th><th>Employees</th><th>Payment requests</th><th>Total payable</th></tr>${finalized.map(run=>{const runPayments=salaryPayments.filter(payment=>payment.payrollId===run.id);return `<tr><td>${esc(run.period)}</td><td>${esc(run.id)}</td><td>${accountantStatus(run.status)}</td><td>${run.employeeIds?.length||runPayments.length}</td><td>${runPayments.length}</td><td>${inr(runPayments.reduce((sum,payment)=>sum+Number(payment.amount||0),0))}</td></tr>`}).join('')||'<tr><td colspan="6">No finalized HR payroll has been sent to the Accountant yet.</td></tr>'}</table></div></section>
    <section class="card" data-ptab="Salary payments"><h2>Employee-wise payment coordination</h2>${accountantSalaryPaymentsCard()}<p class="muted">Salary components and deductions remain part of the HR payroll record; the Accountant records payment status only.</p></section>`;
}
function accountantTaxView(){
  const config=accountantState.taxConfig;
  return `<div class="acct-intro"><div><p class="eyebrow">Review workflow</p><h2>Tax & compliance</h2><p class="muted">Configurable India-oriented demo records. Tax treatment and rates are not assumed and no government portal is connected.</p></div></div>
    <section class="card" data-ptab="Institution details"><h2>Institution details & applicability</h2><form id="accountantTaxConfigForm" class="inline-form"><label>Institution name<input name="institutionName" value="${esc(config.institutionName||'EduNext School Demo')}" required></label><label>Financial year<input name="financialYear" value="${esc(config.financialYear)}" required></label><label>GSTIN (if registered)<input name="gstin" value="${esc(config.gstin||'')}" placeholder="Not configured"></label><label>TAN (if applicable)<input name="tan" value="${esc(config.tan||'')}" placeholder="Not configured"></label><label>PAN (institution)<input name="pan" value="${esc(config.pan||'')}" placeholder="Not configured"></label><label class="inline-control"><input name="gstApplicable" type="checkbox" ${config.gstApplicable?'checked':''}> GST configured for this demo</label><label>GST rate, if reviewed (%)<input name="gstRate" type="number" min="0" max="100" step="0.01" value="${esc(config.gstRate||'')}" placeholder="Not configured"></label><label class="inline-control"><input name="tdsApplicable" type="checkbox" ${config.tdsApplicable?'checked':''}> TDS records enabled</label><button class="btn">Save tax configuration</button></form><p class="muted">Transaction-level tax status must be reviewed before a rate is applied. Blank rates remain unconfigured.</p><h3>Configuration history</h3>${accountantState.taxConfigHistory.length?`<div class="table-wrap"><table><tr><th>Date</th><th>Previous financial year</th><th>Updated by</th></tr>${accountantState.taxConfigHistory.map(item=>`<tr><td>${esc(item.date)}</td><td>${esc(item.previous?.financialYear||'—')}</td><td>${esc(item.updatedBy)}</td></tr>`).join('')}</table></div>`:'<p class="muted">Tax configuration changes will be retained here.</p>'}</section>
    <section class="card" data-ptab="Tax records"><h2>Tax records & supporting documents</h2><form id="accountantTaxRecordForm" class="inline-form"><label>Tax type<select name="type"><option>GST</option><option>TDS</option><option>Income tax / institution</option></select></label><label>Reference<input name="reference" required></label><label>Description<input name="description" required></label><label>Amount (₹)<input name="amount" type="number" min="0" required></label><label>Date<input name="date" type="date" value="${today}" required></label><label>Section / treatment note<input name="section" placeholder="Specify after review"></label><label>Supporting document<input name="document" type="file"></label><button class="btn">Add for review</button></form>
    <div class="table-wrap"><table><tr><th>Type</th><th>Reference</th><th>Description</th><th>Amount</th><th>Date</th><th>Section / treatment</th><th>Document</th><th>Status</th><th></th></tr>${accountantState.taxRecords.map(item=>`<tr><td>${esc(item.type)}</td><td>${esc(item.reference)}</td><td>${esc(item.description)}</td><td>${inr(item.amount)}</td><td>${esc(item.date)}</td><td>${esc(item.section||'Not configured')}</td><td>${esc(item.documentName||'—')}</td><td>${accountantStatus(item.status)}</td><td>${['Filed','Completed'].includes(item.status)?'—':`<button class="btn sm alt" data-acct-tax-status="${esc(item.id)}">Mark reviewed</button>`}</td></tr>`).join('')}</table></div></section>
    <section class="card" data-ptab="Compliance calendar"><h2>Compliance calendar</h2><div class="table-wrap"><table><tr><th>Activity</th><th>Due date</th><th>Owner</th><th>Status</th><th></th></tr>${accountantState.compliance.map(item=>`<tr><td>${esc(item.name)}</td><td>${esc(item.dueDate)}</td><td>${esc(item.owner)}</td><td>${accountantStatus(item.status)}</td><td>${item.status==='Completed'?`<button class="btn sm alt" data-acct-compliance="${esc(item.id)}:Pending">Reopen</button>`:`<button class="btn sm" data-acct-compliance="${esc(item.id)}:Completed">Mark complete</button>`}</td></tr>`).join('')}</table></div><p class="muted">Review filing details and supporting documents before marking an item completed. Dates and records are fictional demo data.</p></section>`;
}
function hrDashboard(){
  const active=employees.filter(employee=>employee.employmentStatus==='Active');
  const todayStatuses=employees.map(employee=>employeeAttendance[today]?.[employee.id]).filter(Boolean);
  const present=todayStatuses.filter(status=>status==='P'||status==='L').length;
  const pendingLeaves=teacherLeaves.filter(leave=>leave.status==='Pending').length;
  const pendingOnboarding=employees.filter(employee=>employee.onboardingStatus!=='Complete'&&employee.employmentStatus==='Onboarding').length;
  const drafts=payrollRuns.filter(run=>run.status==='Draft').length;
  return `<div class="grid"><div class="card stat"><b>${active.length}</b><span>Active employees</span></div><div class="card stat"><b>${employees.length-active.length}</b><span>Onboarding / separated</span></div><div class="card stat"><b>${todayStatuses.length?Math.round(present/todayStatuses.length*100):0}%</b><span>Employee attendance today</span></div><div class="card stat"><b>${pendingLeaves}</b><span>Leave requests awaiting review</span></div><div class="card stat"><b>${pendingOnboarding}</b><span>Onboarding in progress</span></div><div class="card stat"><b>${drafts}</b><span>Payroll runs to finalize</span></div></div>
    <div class="cols"><div class="card"><h2>Workforce <button class="btn sm alt" data-m="Employee Management">View directory</button></h2><div class="table-wrap"><table><tr><th>Employee</th><th>Role</th><th>Status</th><th>Attendance</th></tr>${employees.map(employee=>`<tr><td>${esc(employee.name)} · ${esc(employee.id)}</td><td>${esc(employee.role)}</td><td>${esc(employee.employmentStatus)}</td><td>${employeeAttendanceRate(employee.id)}%</td></tr>`).join('')}</table></div></div><div class="card"><h2>Recent payroll activity <button class="btn sm alt" data-m="Payroll Management & Compliance">Open payroll</button></h2><div class="table-wrap"><table><tr><th>Period</th><th>Status</th><th>Salary payments</th></tr>${payrollRuns.map(run=>`<tr><td>${esc(run.period)}</td><td>${esc(run.status)}</td><td>${salaryPayments.filter(payment=>payment.payrollId===run.id).length}</td></tr>`).join('')}</table></div></div></div>`;
}

function principalDashboard(){
  const todaysPeriodRows=periodAttendance.filter(row=>row.date===today).flatMap(record=>students.filter(student=>student.cls===record.class).map(student=>record.statuses?.[student.id]).filter(status=>['P','A','L','E'].includes(status)));
  const present=todaysPeriodRows.filter(status=>status==='P'||status==='L').length;
  const absent=todaysPeriodRows.filter(status=>status==='A').length;
  const excused=todaysPeriodRows.filter(status=>status==='E').length;
  const marked=present+absent+excused;
  const totalFees = students.reduce((sum,s)=>sum+s.fee,0);
  const collected = students.reduce((sum,s)=>sum+s.paid,0);
  const due = totalFees-collected;
  const publishedResults=assessmentResults.filter(result=>studentPublishedResults(result.studentId).some(published=>published.id===result.id));
  const average = publishedResults.length
    ? Math.round(publishedResults.reduce((sum,r)=>sum+r.marks/r.max*100,0)/publishedResults.length)
    : 0;
  const pendingDocs = students.reduce((sum,s)=>sum+s.documents.filter(d=>d.status!=='Verified').length,0);
  const pendingApps = applications.filter(a=>a.status==='Under review').length;
  const pendingApplicationDocs=applications.reduce((sum,a)=>sum+a.documents.filter(d=>d.status!=='Verified').length,0);
  const approvals = pendingApps+pendingDocs+exams.filter(x=>x.status==='Marks pending').length+
    disciplineCases.filter(x=>x.status==='In review').length+feeRequests.filter(x=>x.status==='Pending').length+pendingApplicationDocs;
  const enquiries = sharedStore.get('websiteEnquiries',[]).length;
  const lowAttendance = students.filter(s=>attendanceRate(s.id)<75 && attendanceRate(s.id)>0);
  const feesPct = totalFees ? Math.round(collected/totalFees*100) : 0;
  return `<div class="grid">
    <div class="card stat"><b>${students.length}</b><span>Students enrolled</span></div>
    <div class="card stat"><b>${employees.filter(employee=>employee.employmentStatus==='Active').length}</b><span>Active staff members</span></div>
    <div class="card stat"><b>${marked?Math.round(present/marked*100):0}%</b><span>Period attendance today · ${present} present / late, ${absent} absent, ${excused} excused</span></div>
    <div class="card stat"><b>${average}%</b><span>Academic performance average</span></div>
    <div class="card stat"><b>${inr(collected)}</b><span>Fees collected · ${inr(due)} pending</span></div>
    <div class="card stat"><b>${enquiries} / ${applications.length}</b><span>Enquiries / applications</span></div>
  </div>
  <div class="cols" data-ptab="Overview">
    <div class="card"><h2>Reports & analytics</h2><p class="muted">School-wide summaries, available here on the dashboard.</p>
      <div class="metric-row"><span>Attendance</span><b>${marked?Math.round(present/marked*100):0}%</b></div>
      <div class="meter"><i style="width:${marked?Math.round(present/marked*100):0}%"></i></div>
      <div class="metric-row"><span>Fee collection</span><b>${feesPct}%</b></div>
      <div class="meter"><i style="width:${feesPct}%"></i></div>
      <div class="metric-row"><span>Academic average</span><b>${average}%</b></div>
      <div class="meter"><i style="width:${average}%"></i></div>
      <div class="metric-row"><span>Applications under review</span><b>${pendingApps}</b></div>
    </div>
    <div class="card"><h2>Pending approvals <span class="tag ${approvals?'a':'p'}">${approvals}</span></h2>
      ${approvalLink('Admissions Management',pendingApps+pendingApplicationDocs,'Applications / documents to review')}
      ${approvalLink('Student & Guardian Management',pendingDocs,'Student documents to verify')}
      ${approvalLink('Examination & Assessment',exams.filter(x=>x.status==='Marks pending').length,'Exam marks to approve')}
      ${approvalLink('Discipline & Welfare',disciplineCases.filter(x=>x.status==='In review').length,'Discipline cases in review')}
      ${approvalLink('Fee Oversight',feeRequests.filter(x=>x.status==='Pending').length,'Concessions / refunds to review')}
      ${approvals===0?'<p class="empty">No approvals are waiting.</p>':''}
    </div>
  </div>
  <div class="cols" data-ptab="Notifications & activity">
    <div class="card"><h2>Notifications</h2>
      <label class="inline-control"><input id="lowAttendanceSwitch" type="checkbox" ${lowAttendanceAlertsEnabled?'checked':''}> Low-attendance notifications</label>
      ${lowAttendanceAlertsEnabled
        ? (lowAttendance.length?lowAttendance.map(s=>`<p class="notice">${esc(s.name)} · ${attendanceRate(s.id)}% attendance</p>`).join(''):'<p class="muted">No students are currently below the attendance threshold.</p>')
        : '<p class="muted">Low-attendance notifications are disabled.</p>'}
      <p class="notice">${pendingApps} admission application(s) need review.</p>
    </div>
    <div class="card"><h2>Recent activities</h2>${recentActivities.slice(0,5).map(a=>`<div class="activity"><span>${esc(a.text)}</span><small>${esc(a.time)}</small></div>`).join('')||'<div class="empty">No recent activity.</div>'}</div>
  </div>
  <div class="card" data-ptab="Overview"><h2>Attendance overview</h2><p class="muted">${today}: ${present} present / late, ${absent} absent, ${excused} excused, ${todaysPeriodRows.length? 'Period-wise records submitted' : 'No periods submitted yet'}.</p>
    <button class="btn sm alt" data-m="Student Attendance">Open attendance report</button>
    <button class="btn sm alt" data-m="Fee Oversight">Open fee report</button>
    <button class="btn sm alt" data-m="Examination & Assessment">Open examination report</button>
  </div>`;
}
const approvalLink = (module,count,label) => `<button class="approval-row" data-m="${esc(module)}"><span>${esc(label)}</span><b>${count}</b></button>`;
function studentAttendanceEntries(studentId){
  const periodRows=periodAttendance.filter(row=>row.statuses&&['P','A','L','E'].includes(row.statuses[studentId]));
  const periodDates=new Set(periodRows.map(row=>row.date));
  const legacyRows=Object.entries(attendance||{}).filter(([date,day])=>!periodDates.has(date)&&['P','A','L','E'].includes(day?.[studentId])).map(([date,day])=>({date,status:day[studentId],class:students.find(student=>Number(student.id)===Number(studentId))?.cls||'',period:'Daily historical',subject:'Historical record',teacher:'Seeded demo data',legacy:true}));
  return [...periodRows.map(row=>({date:row.date,status:row.statuses[studentId],period:row.period,subject:row.subject,teacher:row.teacher,class:row.class,legacy:false})),...legacyRows];
}
function attendanceRate(studentId){
  const rows=studentAttendanceEntries(studentId);
  return rows.length?Math.round(rows.filter(row=>row.status==='P'||row.status==='L').length/rows.length*100):0;
}
function attendanceRecordCount(studentId){return studentAttendanceEntries(studentId).length;}
function studentDailyAttendance(studentId,date){
  const rows=periodAttendance.filter(row=>row.date===date&&row.statuses&&['P','A','L','E'].includes(row.statuses[studentId]));
  if(!rows.length){const status=attendance[date]?.[studentId];return status?{total:1,present:status==='P'||status==='L'?1:0,absent:status==='A'?1:0,excused:status==='E'?1:0,status,rows:[]}:null;}
  const present=rows.filter(row=>row.statuses[studentId]==='P'||row.statuses[studentId]==='L').length;
  const absent=rows.filter(row=>row.statuses[studentId]==='A').length;
  const excused=rows.filter(row=>row.statuses[studentId]==='E').length;
  return {total:rows.length,present,absent,excused,status:present===rows.length?'Present':present===0&&excused===rows.length?'Excused':present===0?'Absent':'Partial',rows};
}
function teacherAttendanceSlots(){
  const dayName=new Date(`${today}T00:00:00`).toLocaleDateString('en-US',{weekday:'long'});
  const mine=teacherSchedule();
  const todays=mine.filter(slot=>slot.day===dayName);
  return todays.slice().sort((a,b)=>String(a.period).localeCompare(String(b.period)));
}
function periodAttendanceKey(row){return `${row.date}|${row.class}|${row.period}`;}
function studentAssignmentsFor(s){
  return teacherAssignments
    .filter(a=>a.class===s.cls&&(!a.studentIds?.length||a.studentIds.map(Number).includes(Number(s.id))))
    .map(a=>({...a,subject:a.subject||'General',instructions:a.instructions||'Follow the instructions shared in class.',attachment:a.attachment||''}));
}
function studentPublishedResults(studentId){
  return assessmentResults.filter(r=>Number(r.studentId)===Number(studentId)&&r.published===true&&
    (!r.examId||exams.some(e=>Number(e.id)===Number(r.examId)&&e.published)));
}
function publishedSchoolRecords(module){
  const key=module==='News & Announcements'?'news':module==='Events & Calendar'?'events':'';
  if(key)return publicWebsiteContent()[key].map(item=>({
    id:`public-${key}-${item.d}-${slug(item.t)}`,title:item.t,date:item.d,status:'Approved',category:item.c||'School event',
    type:item.type||item.c||'School event',description:[item.x,item.h,item.p].filter(Boolean).join(' · ')
  }));
  return recs('website',module).filter(r=>['Approved','Completed'].includes(r.status)&&!r.title.startsWith('AI:'));
}
function studentCalendarItems(s){
  const items=[
    ...exams.filter(e=>e.class===s.cls).map(e=>({id:`exam-${e.id}`,title:e.name,type:'Examination',date:e.date,description:e.instructions||'Check the examination schedule and arrive prepared.'})),
    ...studentAssignmentsFor(s).map(a=>({id:`assignment-${a.id}`,title:a.title,type:'Assignment deadline',date:a.date,description:a.instructions})),
    ...publishedSchoolRecords('Events & Calendar').map(e=>({id:`event-${e.id}`,title:e.title,type:e.type||'School event',date:e.date,description:e.description||'School event details will be shared by the school.'}))
  ];
  if(!items.some(e=>e.title.toLowerCase().includes('winter break')))items.push({id:'holiday-winter-break',title:'Winter break',type:'Holiday',date:'2026-12-25',description:'School holiday; Term 2 resumes on 4 January.'});
  return items.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
}
function studentDashboard(){
  const s=currentStudent();
  if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const results=studentPublishedResults(s.id),average=results.length?Math.round(results.reduce((sum,r)=>sum+r.marks/r.max*100,0)/results.length):0;
  const assignments=studentAssignmentsFor(s).filter(a=>a.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  const upcomingExams=exams.filter(e=>e.class===s.cls&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  const notices=publishedSchoolRecords('News & Announcements').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
  const allEvents=studentCalendarItems(s),events=allEvents.slice(0,4),due=s.fee-s.paid,rate=attendanceRate(s.id),attendanceDays=attendanceRecordCount(s.id);
  const alerts=[];
  if(due>0)alerts.push(`Fee dues of ${inr(due)} are pending.`);
  if(attendanceDays&&rate<75)alerts.push(`Attendance is ${rate}%, below the 75% school threshold.`);
  const pendingLeave=studentLeaves.filter(l=>Number(l.studentId)===Number(s.id)&&l.status==='Pending').length;
  if(pendingLeave)alerts.push(`${pendingLeave} leave application(s) are awaiting review.`);
  studentLeaves.filter(l=>Number(l.studentId)===Number(s.id)&&['Approved','Rejected'].includes(l.status)).slice(0,2)
    .forEach(l=>alerts.push(`Leave ${l.status.toLowerCase()} for ${l.start} to ${l.end}${l.message?`: ${l.message}`:''}`));
  const reminderItems=allEvents.filter(e=>hasStudentReminder(s.id,e.id));
  reminderItems.forEach(e=>alerts.push(`Reminder: ${e.title} · ${e.date}`));
  return `<div class="grid">
    <div class="card stat"><b>${esc(s.cls)}</b><span>Class / section · ${esc(store.get('currentAcademicYear','2026–27'))}</span></div>
    <div class="card stat"><b>${attendanceDays?rate+'%':'—'}</b><span>Attendance ${attendanceDays?'to date':'not recorded yet'}</span></div>
    <div class="card stat"><b>${results.length?average+'%':'—'}</b><span>Published academic average</span></div>
    <div class="card stat"><b>${inr(due)}</b><span>Fee balance</span></div>
  </div>
  <div id="aiTutorHost"></div>
  <div class="cols"><div class="card"><h2>Upcoming assignments</h2>${assignments.map(a=>`<div class="activity"><span><b>${esc(a.title)}</b><br><small>${esc(a.subject)} · Due ${esc(a.date)}</small></span><button class="btn sm alt" data-m="Homework & Assignments">Open</button></div>`).join('')||'<div class="empty">No upcoming assignments.</div>'}</div>
    <div class="card"><h2>Upcoming examinations</h2>${upcomingExams.map(e=>`<div class="activity"><span><b>${esc(e.name)}</b><br><small>${esc(e.date)} · ${esc(e.class)}</small></span><button class="btn sm alt" data-m="Exams & Results">Details</button></div>`).join('')||'<div class="empty">No examinations are scheduled.</div>'}</div></div>
  <div class="cols"><div class="card"><h2>Recent examination results</h2>${results.slice().sort((a,b)=>Number(b.id)-Number(a.id)).slice(0,4).map(r=>`<div class="activity"><span>${esc(r.assessment)} · ${esc(r.subject)}</span><b>${r.marks}/${r.max} · ${gradeFor(r.marks/r.max*100)}</b></div>`).join('')||'<div class="empty">Published results will appear here.</div>'}<button class="btn sm alt" data-m="Exams & Results">View results</button></div>
    <div class="card"><h2>School notices & announcements</h2>${notices.map(n=>`<article class="notice"><b>${esc(n.title)}</b><div>${esc(n.description||'School announcement')}</div><small>${esc(n.date)}</small></article>`).join('')||'<div class="empty">No published notices right now.</div>'}</div></div>
  <div class="cols"><div class="card"><h2>Upcoming events</h2>${events.map(e=>`<div class="activity"><span><b>${esc(e.title)}</b><br><small>${esc(e.type)} · ${esc(e.date)}</small></span></div>`).join('')||'<div class="empty">No upcoming events.</div>'}<button class="btn sm alt" data-m="Events & Calendar">Open calendar</button></div>
    <div class="card"><h2>Important notifications</h2>${alerts.map(a=>`<p class="notice">${esc(a)}</p>`).join('')||'<p class="muted">You are up to date. New school notices and reminders will appear here.</p>'}
      <button class="btn sm alt" data-m="Fees & Payments">View fees</button></div></div>`;
}
let studentReminders=store.get('studentReminders',[]);
studentReminders=(Array.isArray(studentReminders)?studentReminders:[]).map(reminder=>
  reminder&&typeof reminder==='object'
    ?{studentId:Number(reminder.studentId),eventId:String(reminder.eventId)}
    :{studentId:Number(store.get('studentUserId',students[0]?.id)),eventId:String(reminder)}
).filter(reminder=>Number.isFinite(reminder.studentId)&&reminder.eventId);
const hasStudentReminder=(studentId,eventId)=>studentReminders.some(reminder=>
  Number(reminder.studentId)===Number(studentId)&&String(reminder.eventId)===String(eventId)
);
function removeStudentRecords(studentId){
  const id=Number(studentId),student=students.find(item=>Number(item.id)===id);
  if(!student)return false;
  students=students.filter(item=>Number(item.id)!==id);
  parents.forEach(parent=>{
    parent.childIds=(parent.childIds||[]).filter(childId=>Number(childId)!==id);
    if(!parent.childIds.length)parent.portalEnabled=false;
  });
  Object.values(attendance).forEach(day=>{if(day)delete day[id];});
  pays=pays.filter(payment=>Number(payment.sid)!==id);
  assessmentResults=assessmentResults.filter(result=>Number(result.studentId)!==id);
  disciplineCases=disciplineCases.filter(item=>Number(item.studentId)!==id);
  feeRequests=feeRequests.filter(item=>Number(item.studentId)!==id);
  libraryLoans=libraryLoans.filter(loan=>Number(loan.studentId)!==id);
  libraryFines=libraryFines.filter(fine=>Number(fine.studentId)!==id);
  studentSubmissions=studentSubmissions.filter(item=>Number(item.studentId)!==id);
  studentLeaves=studentLeaves.filter(item=>Number(item.studentId)!==id);
  teacherStudentNotes=teacherStudentNotes.filter(item=>Number(item.studentId)!==id);
  studentReminders=studentReminders.filter(item=>Number(item.studentId)!==id);
  teacherAssignments.forEach(item=>{item.studentIds=(item.studentIds||[]).filter(studentId=>Number(studentId)!==id);});
  teacherMaterials.forEach(item=>{if(Array.isArray(item.studentIds))item.studentIds=item.studentIds.filter(studentId=>Number(studentId)!==id);});
  teacherMeetings.forEach(meeting=>{
    if(Number(meeting.studentId)===id)Object.assign(meeting,{status:'Available',studentId:null,parentId:null});
  });
  applications.forEach(application=>{
    if(Number(application.studentId)===id)Object.assign(application,{status:'Withdrawn',studentId:null,parentId:null});
  });
  libraryItems.forEach(book=>{
    book.issued=libraryLoans.filter(loan=>Number(loan.bookId)===Number(book.id)&&loan.status==='Issued').length;
  });
  if(Number(store.get('studentUserId'))===id)store.set('studentUserId',students[0]?.id||'');
  if(Number(store.get('parentChildId'))===id){
    const parent=parents.find(item=>item.portalEnabled&&item.childIds.length);
    store.set('parentUserId',parent?.id||'');
    store.set('parentChildId',parent?.childIds[0]||'');
  }
  save();
  return true;
}
function studentAttendanceView(){
  const s=currentStudent();if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const entries=studentAttendanceEntries(s.id).sort((a,b)=>b.date.localeCompare(a.date)||String(a.period||'').localeCompare(String(b.period||'')));
  const dates=[...new Set(entries.map(row=>row.date))];
  const present=entries.filter(row=>row.status==='P'||row.status==='L').length,absent=entries.filter(row=>row.status==='A').length,excused=entries.filter(row=>row.status==='E').length;
  return `<div class="grid"><div class="card stat"><b>${entries.length?attendanceRate(s.id)+'%':'—'}</b><span>Period attendance</span></div><div class="card stat"><b>${present}</b><span>Periods present / late</span></div><div class="card stat"><b>${absent}</b><span>Periods absent</span></div><div class="card stat"><b>${dates.length}</b><span>Days with records</span></div></div>
    ${entries.length&&attendanceRate(s.id)<75?`<p class="notice">Your period attendance is ${attendanceRate(s.id)}%, below the 75% school threshold.</p>`:''}
    <div class="card" data-ptab="Daily summary"><h2>Daily attendance summary</h2>${rowFilterBar('stuattd','Search date or status…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Periods marked</th><th>Present / late</th><th>Absent</th><th>Daily status</th></tr>${dates.map(date=>{const d=studentDailyAttendance(s.id,date);return `<tr data-f data-date="${esc(date)}"><td>${esc(date)}</td><td>${d.total}</td><td>${d.present}</td><td>${d.absent}</td><td><span class="tag ${d.status==='Present'?'p':d.status==='Absent'?'a':''}">${esc(d.status)}</span></td></tr>`}).join('')||'<tr><td colspan="5">No attendance has been recorded yet.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Period history"><h2>Period-wise attendance history</h2><p class="muted">Attendance is recorded separately in each class period and is view-only here.</p>${rowFilterBar('stuattp','Search period, subject or teacher…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Period</th><th>Subject</th><th>Teacher</th><th>Status</th></tr>${entries.map(row=>`<tr data-f data-date="${esc(row.date)}"><td>${esc(row.date)}</td><td>${esc(row.period||'Daily record')}</td><td>${esc(row.subject||'—')}</td><td>${esc(row.teacher||'—')}</td><td><span class="tag ${row.status==='P'||row.status==='L'?'p':row.status==='A'?'a':''}">${esc(({P:'Present',A:'Absent',L:'Late',E:'Excused'})[row.status]||row.status)}</span></td></tr>`).join('')||'<tr><td colspan="5">No attendance records have been entered yet.</td></tr>'}</table></div></div>`;
}

function studentProfileView(){
  const s = currentStudent();
  if(!s) return '<div class="empty">No student profile is linked to this account.</div>';
  const guardian=parents.find(p=>(p.childIds||[]).map(Number).includes(Number(s.id)));
  const slots=timetable.filter(t=>t.class===s.cls),subjectMap=new Map();
  slots.forEach(t=>{if(!subjectMap.has(t.subject))subjectMap.set(t.subject,{subject:t.subject,teacher:t.teacher,period:t.period});});
  return `<div class="card" data-ptab="Personal information"><h2>Personal information</h2><div class="table-wrap"><table>
    <tr><th>Student</th><td>${esc(s.name)}</td><th>Student ID</th><td>${esc(s.studentCode||`STU-${String(s.id).padStart(3,'0')}`)}</td></tr><tr><th>Admission no.</th><td>${esc(s.admissionNo)}</td><th>Class / section</th><td>${esc(s.cls)} · Roll ${esc(s.roll)}</td></tr><tr><th>Academic year</th><td>${esc(store.get('currentAcademicYear','2026–27'))}</td><th>Status</th><td>${esc(s.status)}</td></tr>
    <tr><th>Enrolled</th><td>${esc(s.enrolled)}</td><th>Parent / guardian</th><td>${esc(guardian?.name||s.guardian)} · ${esc(guardian?.relationship||s.relationship)}</td></tr><tr><th>Parent contact</th><td colspan="3">${esc(guardian?.phone||s.phone)}</td></tr>
    </table></div></div>
  <div class="card" data-ptab="Documents"><h2>Uploaded documents</h2>${documentTable(s)}
    <form id="documentUpload" class="inline-form">
      <label>Document type<select name="category" required><option>Birth certificate</option><option>Previous report card</option><option>Transfer certificate</option><option>Address proof</option><option>Identity document</option><option>Other</option></select></label>
      <label>Choose file<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required></label>
      <button class="btn">Upload document</button>
    </form><p class="muted">PDF or image, up to 2 MB. Uploaded documents are visible to the Principal for verification.</p>
  </div>
  <div class="card" data-ptab="Subjects & history"><h2>Academic information & subjects</h2><p class="muted">${esc(store.get('currentAcademicYear','2026–27'))} · Class ${esc(s.cls)}</p>
    <div class="table-wrap"><table><tr><th>Subject</th><th>Teacher</th><th>Scheduled period</th></tr>${[...subjectMap.values()].map(x=>`<tr><td>${esc(x.subject)}</td><td>${esc(x.teacher)}</td><td>${esc(x.period)}</td></tr>`).join('')||'<tr><td colspan="3">No subjects have been allocated yet.</td></tr>'}</table></div>
    <h3>Academic history</h3>${historyTable(s)}</div>
  <div class="card" data-ptab="Timetable"><h2>Class timetable</h2><div class="table-wrap"><table><tr><th>Day</th><th>Period</th><th>Subject</th><th>Teacher</th></tr>${slots.map(t=>`<tr><td>${esc(t.day)}</td><td>${esc(t.period)}</td><td>${esc(t.subject)}</td><td>${esc(t.teacher)}</td></tr>`).join('')||'<tr><td colspan="4">No timetable has been published for this class.</td></tr>'}</table></div></div>`;
}
function studentHomeworkView(){
  const s=currentStudent();if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const assignments=studentAssignmentsFor(s),ownSubmissions=studentSubmissions.filter(x=>Number(x.studentId)===Number(s.id));
  const cards=assignments.map(a=>{
    const history=ownSubmissions.filter(x=>String(x.assignmentId)===String(a.id)).sort((x,y)=>y.submittedAt.localeCompare(x.submittedAt)),latest=history[0];
    return `<article class="student-assignment" data-ftext="${esc((a.title+' '+a.subject+' '+(a.owner||'')).toLowerCase())}" data-fstatus="${latest?'Submitted':'Not submitted'}"><div class="student-assignment-head"><div><h3>${esc(a.title)}</h3><span class="muted">${esc(a.subject)} · ${esc(a.owner)} · Due ${esc(a.date)}</span></div><span class="tag ${latest?'p':'a'}">${latest?'Submitted':'Not submitted'}</span></div>
      <details><summary>Instructions and attachment</summary><p>${esc(a.instructions)}</p>${a.fileData?`<p><a href="${esc(a.fileData)}" download="${esc(a.fileName||'assignment-attachment')}">${esc(a.fileName||'Download attachment')}</a></p>`:a.attachment?`<p>Sample attachment: <b>${esc(a.attachment)}</b> <button type="button" class="btn sm alt" data-student-download="${esc(a.id)}">Download assignment brief</button></p>`:'<p class="muted">No attachment provided.</p>'}</details>
      <p><b>Submission status:</b> ${latest?esc(latest.status):'Not submitted'}${latest?` · ${esc(new Date(latest.submittedAt).toLocaleString())}`:''}</p>
      <p><b>Teacher feedback:</b> ${esc(latest?.feedback||'No feedback yet.')}</p>
      ${history.length?`<details><summary>Submission history (${history.length})</summary><div class="table-wrap"><table><tr><th>Submitted</th><th>File</th><th>Status</th><th>Feedback</th></tr>${history.map(h=>`<tr><td>${esc(new Date(h.submittedAt).toLocaleString())}</td><td>${h.fileData?`<a href="${esc(h.fileData)}" download="${esc(h.fileName)}">${esc(h.fileName)}</a>`:esc(h.fileName)}</td><td>${esc(h.status)}</td><td>${esc(h.feedback||'—')}</td></tr>`).join('')}</table></div></details>`:''}
      <button type="button" class="btn sm" data-student-submit="${a.id}">${latest?'Submit again':'Submit assignment'}</button></article>`;
  }).join('');
  const resources=teacherMaterials.filter(r=>r.class===s.cls);
  return `<div class="card" data-ptab="Assignments"><h2>Homework & assignments</h2><p class="muted">Review instructions and due dates, then upload your work. Your submission history and teacher feedback appear here.</p>${cardFilterBar('stuhw','Search title or subject…',['Submitted','Not submitted'])}${cards||'<div class="empty">No assignments have been shared.</div>'}</div>
    <div class="card" data-ptab="Study resources"><h2>Notes & study resources</h2><div class="student-resource-grid">${resources.map(r=>`<article class="student-resource"><span class="chip">${esc(r.type||'Learning material')}</span><h3>${esc(r.title)}</h3><p>${esc(r.description||'Learning material shared by your teacher.')}</p>${r.fileData?`<a href="${esc(r.fileData)}" download="${esc(r.fileName||'learning-material')}">${esc(r.fileName||'Download file')}</a>`:''}${safeWebUrl(r.url)?`<p><a href="${esc(safeWebUrl(r.url))}" target="_blank" rel="noopener">Open resource</a></p>`:''}<small>${esc(r.owner||'Class teacher')}</small></article>`).join('')}
      <article class="student-resource"><span class="chip">Useful link</span><h3>Khan Academy · Fractions</h3><p>Practice fraction arithmetic and review worked examples.</p><a href="https://www.khanacademy.org/math/arithmetic/fraction-arithmetic" target="_blank" rel="noopener">Open learning resource</a></article>
      <article class="student-resource"><span class="chip">Worksheet</span><h3>Revision checklist</h3><p>Review class notes, practise the examples, and ask your teacher about any questions.</p></article></div></div>
    <dialog id="studentAssignmentDialog" class="simple-dialog"><h2 id="studentAssignmentTitle">Submit assignment</h2><form id="studentAssignmentForm" class="inline-form">
      <input type="hidden" name="assignmentId"><label>Upload your work<input name="file" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" required></label>
      <label>Note to teacher<textarea name="note" maxlength="500"></textarea></label><div><button class="btn">Submit work</button> <button type="button" class="btn alt" id="closeStudentAssignment">Cancel</button></div></form></dialog>`;
}

function studentExamsView(){
  const s=currentStudent();
  if(!s)return '<div class="empty">No student profile is linked to this account.</div>';

  const schedule=exams.filter(e=>e.class===s.cls).sort((a,b)=>a.date.localeCompare(b.date));
  const results=studentPublishedResults(s.id);
  const average=results.length?Math.round(results.reduce((sum,r)=>sum+r.marks/r.max*100,0)/results.length):0;
  const principalRemark=results.find(r=>String(r.principalRemarks||'').trim())?.principalRemarks||'';

  return `<div class="grid">
    <div class="card stat"><b>${schedule.filter(e=>e.date>=today).length}</b><span>Upcoming examinations</span></div>
    <div class="card stat"><b>${results.length}</b><span>Published subject results</span></div>
    <div class="card stat"><b>${results.length?average+'%':'—'}</b><span>Published average</span></div>
  </div>

  <div class="card" data-ptab="Exam schedule">
    <h2>Examination schedule & instructions</h2>
    <div class="table-wrap">
      <table>
        <tr><th>Examination</th><th>Date</th><th>Class</th><th>Instructions</th><th>Status</th></tr>
        ${schedule.map(e=>`<tr>
          <td>${esc(e.name)}</td>
          <td>${esc(e.date)}</td>
          <td>${esc(e.class)}</td>
          <td>${esc(e.instructions||'Bring required stationery and arrive before the scheduled start time.')}</td>
          <td><span class="tag ${e.published?'p':'a'}">${e.published?'Results published':esc(e.status)}</span></td>
        </tr>`).join('')||'<tr><td colspan="5">No examinations are scheduled for your class.</td></tr>'}
      </table>
    </div>
  </div>

  <div class="card" data-ptab="Results & report card">
    <div class="bar">
      <h2>Published results & report card</h2>
      <button class="btn alt" id="downloadStudentReport" ${results.length?'':'disabled'}>Download report card</button>
    </div>
    ${rowFilterBar('stuexam','Search subject or assessment…',false)}

    <div class="table-wrap">
      <table>
        <tr>
          <th>Assessment</th>
          <th>Subject</th>
          <th>Marks</th>
          <th>Percentage</th>
          <th>Grade</th>
          <th>Teacher remarks</th>
        </tr>
        ${results.map(r=>`<tr data-f>
          <td>${esc(r.assessment)}</td>
          <td>${esc(r.subject)}</td>
          <td>${r.marks} / ${r.max}</td>
          <td>${Math.round(r.marks/r.max*100)}%</td>
          <td>${gradeFor(r.marks/r.max*100)}</td>
          <td>${esc(r.teacherRemarks||'—')}</td>
        </tr>`).join('')||'<tr><td colspan="6">Published examination results will appear here.</td></tr>'}
      </table>
    </div>

    <div class="principal-remarks">
      <h3>Principal's Remarks</h3>
      <p>${esc(principalRemark||'No remarks added yet.')}</p>
    </div>

    <p class="muted">Only results published by the school are shown. Grades: A 90–100 · B 75–89 · C 60–74 · D below 60.</p>
  </div>`;
}

function studentFeesView(){
  const s=currentStudent();if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const due=s.fee-s.paid,transactions=pays.filter(p=>Number(p.sid)===Number(s.id)).sort((a,b)=>b.date.localeCompare(a.date));
  return `<div class="grid"><div class="card stat"><b>${inr(s.fee)}</b><span>Annual fee structure</span></div><div class="card stat"><b>${inr(s.paid)}</b><span>Paid to date</span></div><div class="card stat"><b>${inr(due)}</b><span>Outstanding balance</span></div></div>
    ${due>0?'<p class="notice">Fee payment is pending. Please contact the school office for assistance.</p>':'<p class="notice">Your recorded fee balance is fully paid.</p>'}
    <div class="card" data-ptab="Fee breakdown"><h2>Fee breakdown</h2><div class="table-wrap"><table><tr><th>Fee item</th><th>Amount</th><th>Payment status</th></tr><tr><td>Annual school fee · ${esc(s.cls)}</td><td>${inr(s.fee)}</td><td><span class="tag ${due===0?'p':'a'}">${due===0?'Paid':s.paid?'Partially paid':'Pending'}</span></td></tr><tr><td>Payments received</td><td>${inr(s.paid)}</td><td>${transactions.length} transaction(s)</td></tr><tr><td>Outstanding dues</td><td>${inr(due)}</td><td>${due===0?'No dues':'Pending'}</td></tr></table></div><p class="muted">Fee figures are taken from the Principal Panel student fee record.</p><button class="btn" id="openStudentPayment" ${due<=0?'disabled':''}>Online payment option</button></div>
    <div class="card" data-ptab="Payments & receipts"><h2>Payment history & receipts</h2>${rowFilterBar('stufees','Search receipt or payment mode…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Receipt</th><th>Amount</th><th>Mode</th><th>Status</th><th></th></tr>${transactions.map(p=>`<tr data-f data-date="${esc(p.date)}"><td>${esc(p.date)}</td><td>${esc(p.rcpt)}</td><td>${inr(p.amt)}</td><td>${esc(p.mode)}</td><td><span class="tag p">Paid</span></td><td><button class="btn sm alt" data-student-receipt="${p.id}">Download receipt</button></td></tr>`).join('')||'<tr><td colspan="6">No payments have been recorded.</td></tr>'}</table></div></div>
    <dialog id="studentPaymentDialog" class="simple-dialog"><h2>Online payment</h2><p>Outstanding balance: <b>${inr(due)}</b></p><p class="muted">This frontend demo does not connect to a payment gateway. No charge will be made.</p><button type="button" class="btn" id="studentPaymentProceed">Continue to payment</button> <button type="button" class="btn alt" id="closeStudentPayment">Close</button></dialog>`;
}
function studentLeaveView(){
  const s=currentStudent();if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const leaves=studentLeaves.filter(l=>Number(l.studentId)===Number(s.id)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  return `<div class="card" data-ptab="Apply for leave"><h2>Apply for leave</h2><p class="muted">Submit dates and a reason for the school to review. You can check the decision below.</p>
    <form id="studentLeaveForm" class="inline-form"><label>Start date<input type="date" name="start" min="${today}" required></label><label>End date<input type="date" name="end" min="${today}" required></label><label>Reason<textarea name="reason" required maxlength="500"></textarea></label><button class="btn">Submit leave application</button></form></div>
    <div class="card" data-ptab="Previous applications"><h2>Previous leave applications</h2><div class="table-wrap"><table><tr><th>Submitted</th><th>Dates</th><th>Reason</th><th>Status</th><th>Update</th></tr>${leaves.map(l=>`<tr><td>${esc(l.createdAt)}</td><td>${esc(l.start)} to ${esc(l.end)}</td><td>${esc(l.reason)}</td><td><span class="tag ${l.status==='Approved'?'p':l.status==='Rejected'?'a':''}">${esc(l.status)}</span></td><td>${esc(l.message||'—')}</td></tr>`).join('')||'<tr><td colspan="5">No leave applications yet.</td></tr>'}</table></div></div>`;
}
function studentLibraryView(){
  const s=currentStudent();if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const ownLoans=libraryLoans.filter(l=>Number(l.studentId)===Number(s.id)),fines=libraryFines.filter(f=>Number(f.studentId)===Number(s.id));
  return `<div class="card" data-ptab="Catalogue"><h2>Book catalogue</h2>${rowFilterBar('stulib','Search title or category…',false)}<div class="table-wrap"><table><tr><th>Book</th><th>Category</th><th>Availability</th><th></th></tr>${libraryItems.map(b=>{const reserved=ownLoans.some(l=>Number(l.bookId)===Number(b.id)&&['Issued','Reserved'].includes(l.status));return `<tr data-f><td>${esc(b.title)}</td><td>${esc(b.category)}</td><td>${Math.max(0,b.copies-b.issued)} available</td><td><button class="btn sm alt" data-student-reserve="${b.id}" ${reserved?'disabled':''}>${reserved?'Already borrowed / reserved':'Reserve book'}</button></td></tr>`}).join('')||'<tr><td colspan="4">No books are listed in the catalogue.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="My loans & reservations"><h2>My borrowed books & reservations</h2><div class="table-wrap"><table><tr><th>Book</th><th>Issued</th><th>Due</th><th>Status</th></tr>${ownLoans.map(l=>{const b=libraryItems.find(x=>Number(x.id)===Number(l.bookId));return `<tr><td>${esc(b?.title||'Library book')}</td><td>${esc(l.issued||'—')}</td><td>${esc(l.due||'—')}</td><td>${esc(l.status)}</td></tr>`}).join('')||'<tr><td colspan="4">No borrowing or reservation records are linked to your account.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Fines"><h2>My library fines</h2><div class="table-wrap"><table><tr><th>Book</th><th>Overdue</th><th>Fine</th><th>Status</th></tr>${fines.map(f=>`<tr><td>${esc(f.bookTitle)}</td><td>${f.daysLate} day(s)</td><td>${inr(f.amount)}</td><td>${esc(f.status)}</td></tr>`).join('')||'<tr><td colspan="4">No fines are recorded for your account.</td></tr>'}</table></div></div>`;
}
function studentCalendarView(){
  const s=currentStudent();if(!s)return '<div class="empty">No student profile is linked to this account.</div>';
  const items=studentCalendarItems(s);
  const examCount=items.filter(e=>e.type==='Examination').length,assignmentCount=items.filter(e=>e.type==='Assignment deadline').length;
  return `<div class="grid student-calendar-summary">
      <div class="card stat"><b>${items.length}</b><span>Upcoming dates</span></div>
      <div class="card stat"><b>${examCount}</b><span>Examinations</span></div>
      <div class="card stat"><b>${assignmentCount}</b><span>Assignment deadlines</span></div>
    </div>
    <div class="card student-calendar">
      <div class="student-calendar-heading"><div><h2>Events & academic calendar</h2><p class="muted">School events, exams, assignment deadlines, holidays and key dates for ${esc(s.cls)}.</p></div><span class="chip">${items.length} upcoming</span></div>
      ${items.map(e=>{const date=new Date(e.date+'T00:00'),reminded=hasStudentReminder(s.id,e.id);return `<article class="student-calendar-item">
        <div class="student-calendar-date"><b>${date.toLocaleDateString('en-IN',{day:'2-digit'})}</b><span>${date.toLocaleDateString('en-IN',{month:'short'})}</span></div>
        <div class="student-calendar-info"><span class="chip">${esc(e.type)}</span><div class="student-calendar-title"><h3>${esc(e.title)}</h3><button type="button" class="student-reminder-icon ${reminded?'is-set':''}" data-student-reminder="${esc(e.id)}" aria-label="${reminded?'Remove':'Set'} reminder for ${esc(e.title)}" title="${reminded?'Reminder set':'Set reminder'}">${reminderBell}</button></div><p>${esc(e.description)}</p><small>${date.toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</small></div>
        <div class="student-calendar-actions"><button type="button" class="btn sm alt" data-student-event-details="${esc(e.id)}" aria-label="View details for ${esc(e.title)}">Details →</button></div>
      </article>`}).join('')||'<div class="empty">No upcoming school dates.</div>'}
    </div>
    <dialog id="studentEventDialog" class="simple-dialog"><div id="studentEventDetail"></div><div class="student-event-dialog-actions"><button type="button" class="btn student-reminder-dialog" id="studentEventReminder">${reminderBell}<span id="studentEventReminderLabel">Set reminder</span></button><button type="button" class="btn alt" id="closeStudentEventDetails">Close</button></div></dialog>`;
}
function documentTable(s,allowVerify=false){
  if(!s.documents.length) return '<div class="empty">No documents submitted yet.</div>';
  return `<div class="table-wrap"><table><tr><th>Document</th><th>Submitted</th><th>Status</th><th></th></tr>${s.documents.map(d=>`<tr><td>${esc(d.name)}</td><td>${esc(d.uploadedAt||'—')}</td><td><span class="tag ${d.status==='Verified'?'p':'a'}">${esc(d.status)}</span></td><td>${d.dataUrl?`<a class="btn sm alt" href="${esc(d.dataUrl)}" target="_blank" rel="noopener">View</a>`:''}${allowVerify&&d.status!=='Verified'?` <button class="btn sm" data-docverify="${s.id}:${d.id}">Verify</button>`:''}</td></tr>`).join('')}</table></div>`;
}
function historyTable(s){
  return s.academicHistory?.length?`<table><tr><th>Year</th><th>Class</th><th>Outcome</th></tr>${s.academicHistory.map(h=>`<tr><td>${esc(h.year)}</td><td>${esc(h.class)}</td><td>${esc(h.result)}</td></tr>`).join('')}</table>`:'<div class="empty">No academic history recorded.</div>';
}
function studentComplaintView(){
  const student=currentStudent(),own=disciplineCases.filter(c=>Number(c.studentId)===Number(student?.id));
  return `<div class="card"><h2>Student complaints & replies</h2><p class="muted">Raise a concern privately and follow school updates here.</p>
    ${own.map(c=>`<article class="case"><div><b>${esc(c.category)}</b><span class="tag ${c.status==='Resolved'?'p':'a'}">${esc(c.status)}</span><p>${esc(c.summary)}</p><p>${esc(c.notes)}</p>${(c.updates||[]).map(u=>`<div class="message-list"><article><b>${esc(u.by)}</b><p>${esc(u.text)}</p><small>${esc(u.time)}</small></article></div>`).join('')}</div></article>`).join('')||'<div class="empty">You have not submitted a complaint.</div>'}
    <form id="complaintForm" class="inline-form"><label>Category<select name="category">${opts(['Student complaint','Bullying concern','Classroom concern','Wellbeing concern','Other'])}</select></label><label>Summary<input name="summary" required maxlength="160"></label><label>Details<textarea name="notes" required maxlength="1000"></textarea></label><button class="btn">Submit complaint</button></form></div>`;
}
function admissionsView(){
  drawer=()=>{
    websiteEnquiries=sharedStore.get('websiteEnquiries',[]);
    const q=($('#aq')?.value||'').toLowerCase(), status=$('#enquiryStatus')?.value||'';
    const enquiries=websiteEnquiries.filter(e=>(!status||e.status===status)&&(`${e.name} ${e.email} ${e.phone} ${e.subject} ${e.message}`).toLowerCase().includes(q));
    $('#enquiryTable').innerHTML=enquiries.length?`<div class="table-wrap"><table><tr><th>Parent / applicant</th><th>Contact</th><th>Enquiry</th><th>Received</th><th>Status</th><th></th></tr>${enquiries.map(e=>{const exists=applications.some(application=>String(application.enquiryId)===String(e.id));return `<tr><td>${esc(e.name)}${e.studentName?`<br>Student: ${esc(e.studentName)}`:''}</td><td>${esc(e.email)}<br>${esc(e.phone)}</td><td><b>${esc(e.subject||e.desiredClass||'Admission enquiry')}</b><p class="cell-message">${esc(e.message||'—')}</p></td><td>${esc(e.submittedAt?.slice(0,10)||'—')}</td><td><span class="tag ${e.status==='Closed'?'p':'a'}">${esc(e.status||'New')}</span></td><td>${e.source==='Admissions'&&e.studentName?`${exists?'<span class="tag p">Application created</span>':`<button class="btn sm" data-create-application="${esc(e.id)}">Create application</button>`} `:''}<button class="btn sm alt" data-enquiry="${esc(e.id)}">Next status</button></td></tr>`}).join('')}</table></div>`:'<div class="empty">No website enquiries match these filters.</div>';
    const a=applications.filter(x=>(`${x.name} ${x.classApplied} ${x.email} ${x.phone} ${x.status}`).toLowerCase().includes(q));
    $('#applicationTable').innerHTML=principalApplicationsHTML(a);
  };
  return `<div class="bar"><input id="aq" type="search" placeholder="Search enquiries and applications…"><select id="appStatus"><option value="">All application statuses</option>${opts(['Under review','Approved','Declined'])}</select><select id="enquiryStatus"><option value="">All enquiry statuses</option>${opts(['New','Contacted','Closed'])}</select></div>
    <div class="card" data-ptab="Website enquiries"><h2>Website enquiries</h2><p class="muted">Contact and admissions forms from the public website appear here with submitted contact details.</p><div id="enquiryTable"></div></div>
    <div class="card" data-ptab="Applications"><h2>Applications</h2><p class="muted">Review applications, verify documents, approve or decline, then create the student record.</p><div id="applicationTable"></div></div>`;
}
function parentsView(){
  drawer=()=>{
    const q=($('#parentSearch')?.value||'').toLowerCase();
    const matched=parents.filter(p=>(p.name+p.email+p.phone+p.relationship+childrenFor(p).map(s=>s.name).join(' ')).toLowerCase().includes(q));
    const rows=matched.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.email)}<br>${esc(p.phone)}</td><td>${esc(p.relationship)}</td><td>${childrenFor(p).map(s=>`${esc(s.name)} (${esc(s.cls)})`).join('<br>')||'No linked children'}</td><td><span class="tag ${p.portalEnabled?'p':'a'}">${p.portalEnabled?'Enabled':'Not created'}</span></td><td><button class="btn sm alt" data-parentaccount="${p.id}">${p.portalEnabled?'Disable':'Create'} portal account</button></td></tr>`).join('');
    $('#parentTable').innerHTML=rows?`<div class="table-wrap"><table><tr><th>Parent profile</th><th>Contact</th><th>Relationship</th><th>Linked children</th><th>Portal account</th><th></th></tr>${rows}</table></div>`:'<div class="empty">No parent profiles match your search.</div>';
  };
  return `<div class="bar"><input id="parentSearch" type="search" placeholder="Search parent or linked child…"></div>
    <div class="card"><h2>Parents & guardians</h2><div id="parentTable"></div></div>
    <div class="card"><h2>Parent profiles</h2><p class="muted">Relationships are stored on each profile. Linked children are fetched from the student records.</p><button class="btn" id="addParent">Add parent / guardian</button></div>
    <dialog id="recordDialog" aria-labelledby="recordDialogTitle"><form id="parentAddForm">
      <div class="dialog-head"><div><p class="eyebrow">Parent profile</p><h2 id="recordDialogTitle">Add parent / guardian</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
      <label class="record-field">Name<input name="name" required></label><label class="record-field">Email<input name="email" type="email" required></label>
      <label class="record-field">Phone<input name="phone" required pattern="[0-9]{10}"></label><label class="record-field">Relationship<input name="relationship" required placeholder="e.g. Mother"></label>
      <label class="record-field">Link children<select name="childIds" multiple size="4" required>${students.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('')}</select></label>
      <div class="dialog-actions"><button class="btn" id="saveBtn">Create profile</button><button type="button" class="btn alt" id="cancel">Cancel</button></div>
    </form></dialog>
    <div class="card"><h2>School-parent communication</h2>
      <form id="principalMessageForm" class="inline-form"><label>Parent<select name="parentId" required>${parents.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label><label>Message<textarea name="text" required maxlength="600"></textarea></label><button class="btn">Send message</button></form>
      <div class="message-list">${parentMessages.filter(m=>!m.teacher).slice().reverse().slice(0,8).map(m=>{const p=parents.find(x=>Number(x.id)===Number(m.parentId));return `<article><b>${m.from==='parent'?'From parent':'To parent'}: ${esc(p?.name||'Parent')}</b><p>${esc(m.text)}</p><small>${esc(m.time)}</small></article>`}).join('')||'<div class="empty">No messages yet.</div>'}</div>
    </div>`;
}
function academicView(){
  const classes=[...new Set(students.map(s=>s.cls))];
  const years=store.get('academicYears',['2025–26','2026–27']), current=store.get('currentAcademicYear','2026–27');
  const terms=store.get('academicTerms',[{id:1,name:'Term 1',range:'Apr–Sep'},{id:2,name:'Term 2',range:'Oct–Mar'}]);
  const curriculum=store.get('academicCurriculum',[{id:1,subject:'English',outcome:'Reading fluency and written expression'},{id:2,subject:'Mathematics',outcome:'Number sense and problem solving'},{id:3,subject:'Science',outcome:'Inquiry, observation and evidence'},{id:4,subject:'Social Studies',outcome:'Community and civic awareness'}]);
  const allocations=[...new Map(timetable.map(x=>[`${x.class}|${x.subject}|${x.teacher}`,x])).values()];
  const academicDates=[...exams.map(exam=>({date:exam.date,title:exam.name})),...publishedSchoolRecords('Events & Calendar').map(event=>({date:event.date,title:event.title}))].sort((a,b)=>a.date.localeCompare(b.date));
  return `<div class="grid" data-ptab="Year, terms & classes"><div class="card"><h2>Academic year</h2><b>${esc(current)}</b><p class="muted">${esc(years.join(' · '))}</p><button class="btn sm" id="rolloverYear">Start next academic year</button><form id="academicYearForm" class="inline-form"><input name="year" placeholder="e.g. 2027–28" required><button class="btn sm alt">Add year</button></form></div><div class="card"><h2>Terms</h2>${terms.map(t=>`<p>${esc(t.name)} · ${esc(t.range)} <button class="btn sm alt" data-termdelete="${t.id}">Delete</button></p>`).join('')}<form id="termForm" class="inline-form"><input name="name" placeholder="Term name" required><input name="range" placeholder="Date range" required><button class="btn sm">Add term</button></form></div><div class="card"><h2>Classes & sections</h2><p>${classes.length} active class-sections</p><p class="muted">${classes.map(esc).join(', ')}</p></div></div>
  <div class="card" data-ptab="Teacher allocation"><h2>Subjects & teacher allocation</h2><div class="table-wrap"><table><tr><th>Class / section</th><th>Subject</th><th>Teacher</th></tr>${allocations.map(x=>`<tr><td>${esc(x.class)}</td><td>${esc(x.subject)}</td><td>${esc(x.teacher)}</td></tr>`).join('')||'<tr><td colspan="3">No allocations yet.</td></tr>'}</table></div><p class="muted">Allocations are shared with the Teacher timetable and timetable module.</p></div>
  <div class="card" data-ptab="Curriculum"><h2>Curriculum & learning outcomes</h2><div class="table-wrap"><table><tr><th>Subject</th><th>Learning outcome</th><th></th></tr>${curriculum.map(c=>`<tr><td>${esc(c.subject)}</td><td>${esc(c.outcome)}</td><td><button class="btn sm alt" data-curriculumdelete="${c.id}">Delete</button></td></tr>`).join('')}</table></div><form id="curriculumForm" class="inline-form"><input name="subject" placeholder="Subject" required><input name="outcome" placeholder="Learning outcome" required><button class="btn">Add curriculum item</button></form></div>
  <div class="card" data-ptab="Calendar"><h2>Academic calendar</h2><ul>${academicDates.map(item=>`<li>${esc(item.title)} · ${esc(item.date)}</li>`).join('')||'<li>No academic dates published.</li>'}</ul></div>`;
}

function timetableView(){
  drawer=()=>{
    const view=$('#timetableView')?.value||'Class timetable';
    const cls=$('#timetableClass')?.value||'';
    const ordered=timetable.filter(x=>!cls||x.class===cls).sort((a,b)=>view==='Teacher timetable'?a.teacher.localeCompare(b.teacher)||a.day.localeCompare(b.day)||a.period.localeCompare(b.period):a.class.localeCompare(b.class)||a.day.localeCompare(b.day)||a.period.localeCompare(b.period));
    const rows=ordered.map(x=>`<tr><td>${esc(x.class)}</td><td>${esc(x.day)}</td><td>${esc(x.period)}</td><td>${esc(x.subject)}</td><td>${esc(x.teacher)}</td><td>${esc(x.room||'—')}</td><td><button class="btn sm alt" data-timetableedit="${x.id}">Edit</button> <button class="btn sm bad" data-timetabledelete="${x.id}">Delete</button></td></tr>`).join('');
    const clashes=[];
    timetable.forEach((a,i)=>timetable.slice(i+1).forEach(b=>{if(a.day===b.day&&a.period===b.period){if(a.teacher===b.teacher)clashes.push(`Teacher ${a.teacher} has a conflict on ${a.day} at ${a.period}.`);if(a.class===b.class)clashes.push(`Class ${a.class} has a conflict on ${a.day} at ${a.period}.`);if(a.room&&b.room&&a.room.toLowerCase()===b.room.toLowerCase())clashes.push(`Room ${a.room} has a conflict on ${a.day} at ${a.period}.`);}}));
    $('#timetableTable').innerHTML=rows?`<div class="table-wrap"><table><tr><th>Class / section</th><th>Day</th><th>Period</th><th>Subject</th><th>Teacher</th><th>Room</th><th>Actions</th></tr>${rows}</table></div>`:'<div class="empty">No timetable entries yet.</div>';
    $('#timetableConflicts').innerHTML=clashes.length?clashes.map(esc).join('<br>'):'No conflicts detected in the current timetable.';
    $('#timetableLabel').textContent=view==='Teacher timetable'?'Teacher timetables are listed by assigned teacher.':'Class and section timetables are listed by schedule.';
  };
  return `<div class="bar"><select id="timetableView">${opts(['Class timetable','Teacher timetable'])}</select><select id="timetableClass" aria-label="Filter by class"><option value="">All classes</option>${opts(principalDirectoryClasses(),ptimeClass)}</select><button class="btn alt" id="checkTimetable">Check conflicts</button><button class="btn" id="addTimetableSlot">Add subject slot</button></div>
    <div class="card"><h2>Subject schedule</h2><p id="timetableLabel" class="muted"></p><div id="timetableTable"></div><div id="timetableConflicts" class="muted"></div>
    </div><dialog id="recordDialog" aria-labelledby="recordDialogTitle"><form id="timetableForm">
    <div class="dialog-head"><div><p class="eyebrow">Timetable</p><h2 id="recordDialogTitle">Add subject slot</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
    <label class="record-field">Class / section<select name="class" required>${opts([...new Set(students.map(student=>student.cls))].sort())}</select></label><label class="record-field">Day<select name="day">${opts(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'])}</select></label>
    <label class="record-field">Period<input name="period" required placeholder="10:40–11:25"></label><label class="record-field">Room<input name="room" maxlength="40"></label><label class="record-field">Subject<input name="subject" required></label>
    <label class="record-field">Teacher<select name="teacher" required>${opts(employees.filter(employee=>employee.teacherId&&employee.employmentStatus==='Active').map(employee=>employee.name))}</select></label><div class="dialog-actions"><button class="btn" id="saveBtn">Add subject slot</button><button type="button" class="btn alt" id="cancel">Cancel</button></div></form></dialog>`;
}
function examinationsView(){
  const rows=exams.map(e=>{
    const examResults=assessmentResults.filter(r=>Number(r.examId)===Number(e.id)||(!r.examId&&students.find(s=>s.id===r.studentId)?.cls===e.class));
    const drafts=examResults.filter(r=>r.enteredBy&&!r.submittedForApproval&&!r.approved).length;
    const approval=drafts?`<span class="tag a">${drafts} teacher draft(s)</span>`:`<button class="btn sm alt" data-examaction="${e.id}:approve">Approve marks</button>`;
    return `<tr><td>${esc(e.name)}</td><td>${esc(e.class)}</td><td>${esc(e.date)}</td><td>${esc(e.status)}</td><td>${e.published?'<span class="tag p">Published</span>':`${approval} <button class="btn sm" data-examaction="${e.id}:publish">Publish results</button>`}</td></tr>`;
  }).join('');
  return `<div class="bar"><button class="btn" id="addExam">Schedule exam</button><button class="btn alt" id="addMarks">Enter marks</button></div>
    <div class="card" data-ptab="Exam schedule"><h2>Exam setup & schedule</h2><div class="table-wrap"><table><tr><th>Exam</th><th>Class</th><th>Date</th><th>Status</th><th>Actions</th></tr>${rows||'<tr><td colspan="5">No exams scheduled.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Assessment setup"><h2>Teacher assessment configurations</h2><div class="table-wrap"><table><tr><th>Assessment</th><th>Class</th><th>Subject</th><th>Date</th><th>Maximum marks</th><th>Weightage</th></tr>${teacherAssessments.map(a=>`<tr><td>${esc(a.title)}</td><td>${esc(a.class)}</td><td>${esc(a.subject)}</td><td>${esc(a.date)}</td><td>${esc(a.maxMarks)}</td><td>${esc(a.weightage)}%</td></tr>`).join('')||'<tr><td colspan="6">Teacher assessment configurations will appear here.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Marks & approval"><h2>Assessment marks</h2>${principalFilterBar('marks','Search subject or assessment…',true)}<div class="table-wrap"><table><tr><th>Student</th><th>Assessment</th><th>Subject</th><th>Marks</th><th>Teacher remarks</th><th>Approval</th></tr>${assessmentResults.map(r=>{const s=students.find(x=>x.id===r.studentId);const status=r.approved?'<span class="tag p">Approved</span>':r.enteredBy&&!r.submittedForApproval?'<span class="tag a">Teacher draft</span>':`<button class="btn sm alt" data-markapprove="${r.id}">Approve</button>`;return `<tr data-cls="${esc(s?.cls||'')}" data-student="${r.studentId}"><td>${esc(s?.name||'Unknown')}</td><td>${esc(r.assessment)}</td><td>${esc(r.subject)}</td><td>${r.marks} / ${r.max} (${Math.round(r.marks/r.max*100)}%)</td><td>${esc(r.teacherRemarks)}</td><td>${status}</td></tr>`}).join('')||'<tr><td colspan="6">No marks entered.</td></tr>'}</table></div>
    <p class="muted">Grading: A 90–100 · B 75–89 · C 60–74 · D below 60. Assessment weightage: Term 1 40%, Term 2 60%.</p></div>
    <dialog id="recordDialog" aria-labelledby="recordDialogTitle"><div class="dialog-head"><div><p class="eyebrow">Examination & assessment</p><h2 id="recordDialogTitle">Schedule exam</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
      <form id="examForm">
        <label class="record-field">Exam name<input name="name" required></label><label class="record-field">Class / section<select name="class" required>${opts([...new Set(students.map(student=>student.cls))].sort())}</select></label><label class="record-field">Date<input name="date" type="date" required></label>
        <div class="dialog-actions"><button class="btn" id="saveBtn">Schedule exam</button><button type="button" class="btn alt" id="cancel">Cancel</button></div></form>
      <form id="marksForm" hidden>
        <label class="record-field">Student<select name="studentId">${students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label class="record-field">Assessment<input name="assessment" required value="Term 1"></label>
        <label class="record-field">Scheduled exam<select name="examId" required>${exams.map(e=>`<option value="${e.id}">${esc(e.name)} · ${esc(e.class)}</option>`).join('')}</select></label>
        <label class="record-field">Subject<select name="subject" required>${opts([...new Set(timetable.map(slot=>slot.subject))])}</select></label><label class="record-field">Marks<input name="marks" type="number" min="0" max="100" required></label><label class="record-field">Teacher remarks<input name="teacherRemarks"></label>
        <div class="dialog-actions"><button class="btn" id="saveBtn">Save marks</button><button type="button" class="btn alt" id="cancel">Cancel</button></div></form>
    </dialog>`;
}
function reportCardsView(){
  const teacher=state.panel==='teacher', pool=teacher?teacherAssignedStudents():students;
  const cls=$('#reportClass')?.value||'', list=pool.filter(x=>!cls||x.cls===cls);
  const wanted=Number($('#reportStudent')?.value), selected=Number((list.find(x=>Number(x.id)===wanted)||list[0])?.id), s=list.find(x=>Number(x.id)===selected);
  const rows=studentPublishedResults(selected).filter(r=>Number(r.max)>0);
  const avg=rows.length?Math.round(rows.reduce((sum,r)=>sum+(Number(r.marks)/Number(r.max))*100,0)/rows.length):0;
  const principalRemark=rows.find(r=>String(r.principalRemarks||'').trim())?.principalRemarks||'';
  return `<div class="bar"><label>Class<select id="reportClass"><option value="">All classes</option>${opts([...new Set(pool.map(x=>x.cls))].sort(),cls)}</select></label><label>Student<select id="reportStudent">${list.map(x=>`<option value="${x.id}" ${x.id===selected?'selected':''}>${esc(x.name)} · ${esc(x.cls)}</option>`).join('')}</select></label><button class="btn" id="printReport">Download / print report card</button></div>
    ${s?`<section class="card report-card"><p class="eyebrow">EduNext School · ${esc(store.get('currentAcademicYear','2026–27'))}</p><h2>Student report card</h2><p>${esc(s.name)} · Class ${esc(s.cls)} · ${esc(s.admissionNo)}</p>
      <div class="table-wrap"><table><tr><th>Subject</th><th>Assessment</th><th>Marks</th><th>Grade</th><th>Teacher remarks</th></tr>${rows.map(r=>`<tr><td>${esc(r.subject)}</td><td>${esc(r.assessment)}</td><td>${r.marks} / ${r.max} (${Math.round(r.marks/r.max*100)}%)</td><td>${gradeFor(r.marks/r.max*100)}</td><td>${esc(r.teacherRemarks)}</td></tr>`).join('')||'<tr><td colspan="5">No assessment marks available.</td></tr>'}</table></div><p><b>Overall percentage:</b> ${avg}%</p><p><b>Principal remarks:</b> ${esc(principalRemark||'No remarks added yet.')}</p>
      ${teacher?'':`<form id="remarksForm" class="inline-form"><label>Principal remarks<textarea name="principalRemarks">${esc(rows[0]?.principalRemarks||'')}</textarea></label><button class="btn">Save remarks</button></form>`}</section>`:'<div class="empty">No student selected.</div>'}`;
}
const gradeFor = pct => pct>=90?'A':pct>=75?'B':pct>=60?'C':'D';
function feeOversightView(){
  const collected=students.reduce((sum,s)=>sum+s.paid,0), due=students.reduce((sum,s)=>sum+s.fee-s.paid,0);
  const rows=students.map(s=>`<tr data-cls="${esc(s.cls)}"><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${inr(s.fee)}</td><td>${inr(s.paid)}</td><td>${inr(s.fee-s.paid)}</td></tr>`).join('');
  const structures=[...new Set(students.map(s=>s.cls))].map(cls=>{const group=students.filter(s=>s.cls===cls);return `<tr data-cls="${esc(cls)}"><td>${esc(cls)}</td><td>${group.length}</td><td>${inr(group[0].fee)}</td></tr>`}).join('');
  const requests=feeRequests.map(r=>{const s=students.find(x=>x.id===r.studentId);return `<tr data-cls="${esc(s?.cls||'')}"><td>${esc(s?.name||'Student')}</td><td>${esc(r.type)}</td><td>${inr(r.amount)}</td><td>${esc(r.reason)}</td><td>${esc(r.status)}</td><td>${r.status==='Pending'?`<button class="btn sm" data-feerequest="${r.id}:Approved">Approve</button> <button class="btn sm bad" data-feerequest="${r.id}:Declined">Decline</button>`:''}</td></tr>`}).join('');
  return `<div class="grid"><div class="card stat"><b>${inr(collected)}</b><span>Collection</span></div><div class="card stat"><b>${inr(due)}</b><span>Pending dues</span></div><div class="card stat"><b>${students.filter(s=>s.fee>s.paid).length}</b><span>Accounts with dues</span></div></div>
    <div class="card" data-ptab="Fee structures"><h2>Fee structures by class</h2>${principalFilterBar('feeStructures')}<div class="table-wrap"><table><tr><th>Class / section</th><th>Students</th><th>Annual fee</th></tr>${structures||'<tr><td colspan="3">No fee structures configured.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Collection & dues"><h2>Fee collection & pending dues</h2>${principalFilterBar('feeDues','Search student…')}<div class="table-wrap"><table><tr><th>Student</th><th>Class</th><th>Annual fee</th><th>Collected</th><th>Pending</th></tr>${rows||'<tr><td colspan="5">No student fee records.</td></tr>'}</table></div><button class="btn alt" id="exportFees">Export fee report</button></div>
    <div class="card" data-ptab="Concessions & refunds"><h2>Concession & refund approvals</h2>${principalFilterBar('feeRequests','Search student or reason…')}<div class="table-wrap"><table><tr><th>Student</th><th>Request</th><th>Amount</th><th>Reason</th><th>Status</th><th></th></tr>${requests||'<tr><td colspan="6">No requests.</td></tr>'}</table></div></div>`;
}
function libraryView(){
  const rows=libraryItems.map(b=>`<tr><td>${esc(b.title)}</td><td>${esc(b.category)}</td><td>${b.copies}</td><td>${b.issued}</td><td>${b.copies-b.issued}</td></tr>`).join('');
  const loans=libraryLoans.map(l=>{const s=students.find(x=>x.id===l.studentId),b=libraryItems.find(x=>x.id===l.bookId);return `<tr><td>${esc(s?.name||'Unknown')}</td><td>${esc(b?.title||'Unknown')}</td><td>${esc(l.due)}</td><td>${esc(l.status)}</td><td>${l.status!=='Returned'?`<button class="btn sm alt" data-loanreturn="${l.id}">${l.status==='Reserved'?'Cancel reservation':'Return'}</button> ${l.status==='Issued'?`<button class="btn sm" data-loanrenew="${l.id}">Renew</button>`:''}`:'—'}</td></tr>`}).join('');
  const fines=libraryFines.map(f=>{const s=students.find(x=>x.id===f.studentId);return `<tr><td>${esc(s?.name||'Unknown')}</td><td>${esc(f.bookTitle)}</td><td>${f.daysLate} day(s)</td><td>${inr(f.amount)}</td><td>${esc(f.status)}</td><td>${f.status==='Pending'?`<button class="btn sm alt" data-finepaid="${f.id}">Mark paid</button>`:'—'}</td></tr>`}).join('');
  return `<div class="bar"><button class="btn" id="addBook">Add book</button><button class="btn alt" id="addLoan">Issue book</button><button class="btn alt" id="addReservation">Reserve book</button></div>
    <div class="card" data-ptab="Catalogue"><h2>Book catalogue & inventory</h2><div class="table-wrap"><table><tr><th>Book</th><th>Category</th><th>Copies</th><th>Issued</th><th>Available</th></tr>${rows||'<tr><td colspan="5">No books in catalogue.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Issue & return"><h2>Issue, return & renew</h2><div class="table-wrap"><table><tr><th>Student</th><th>Book</th><th>Due</th><th>Status</th><th></th></tr>${loans||'<tr><td colspan="5">No active loans.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Fines & report"><h2>Fines & library report</h2><div class="table-wrap"><table><tr><th>Student</th><th>Book</th><th>Overdue</th><th>Fine</th><th>Status</th><th></th></tr>${fines||'<tr><td colspan="6">No fines recorded.</td></tr>'}</table></div><p class="muted">${libraryItems.length} titles · ${libraryItems.reduce((sum,b)=>sum+b.copies,0)} copies · ${libraryItems.reduce((sum,b)=>sum+b.issued,0)} currently issued.</p></div>
    <dialog id="recordDialog" aria-labelledby="recordDialogTitle"><div class="dialog-head"><div><p class="eyebrow">Library</p><h2 id="recordDialogTitle">Add library book</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
      <form id="bookForm"><label class="record-field">Book title<input name="title" required></label><label class="record-field">Category<input name="category" required></label><label class="record-field">Copies<input name="copies" type="number" min="1" value="1" required></label><div class="dialog-actions"><button class="btn" id="saveBtn">Add book</button><button type="button" class="btn alt" id="cancel">Cancel</button></div></form>
      <form id="loanForm" hidden><label class="record-field">Student<select name="studentId">${students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label class="record-field">Available book<select name="bookId">${libraryItems.filter(b=>b.copies>b.issued).map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join('')}</select></label><div class="dialog-actions"><button class="btn" id="saveBtn">Issue book</button><button type="button" class="btn alt" id="cancel">Cancel</button></div></form>
      <form id="reserveForm" hidden><label class="record-field">Student<select name="studentId">${students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label class="record-field">Book<select name="bookId">${libraryItems.map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join('')}</select></label><div class="dialog-actions"><button class="btn" id="saveBtn">Reserve book</button><button type="button" class="btn alt" id="cancel">Cancel</button></div></form>
    </dialog>`;
}
function disciplineView(){
  const rows=disciplineCases.map(c=>{const s=students.find(x=>x.id===c.studentId);return `<article class="case"><div><b>${esc(s?.name||'Student')} · ${esc(c.category)}</b><span class="tag ${c.status==='Resolved'?'p':'a'}">${esc(c.status)}</span><p>${esc(c.summary)}</p><p class="muted">${esc(c.notes)}</p><p><b>Action:</b> ${esc(c.action||'Not recorded')} ${c.parentContacted?'· Parent contacted':''}</p>${(c.updates||[]).map(u=>`<div class="message-list"><article><b>${esc(u.by)}</b><p>${esc(u.text)}</p><small>${esc(u.time)}</small></article></div>`).join('')}<small>${esc(c.date)}</small></div><div><button class="btn sm alt" data-caseupdate="${c.id}">Reply / add update</button><button class="btn sm alt" data-caseparent="${c.id}">Contact parent</button></div></article>`}).join('');
  return `<div class="bar"><button class="btn alt" id="exportDiscipline">Export discipline report</button></div><div class="grid"><div class="card stat"><b>${disciplineCases.filter(c=>c.status!=='Resolved').length}</b><span>Open complaints / incidents</span></div><div class="card stat"><b>${disciplineCases.filter(c=>c.status==='Resolved').length}</b><span>Resolved cases</span></div></div>
    <div class="card" data-ptab="Cases"><h2>Student complaints & discipline incidents</h2><p class="muted">Record, investigate and reply to complaints here. Keep follow-up and parent communication with the case.</p>${rows||'<div class="empty">No complaints or incidents recorded.</div>'}</div>
    <div class="card" data-ptab="Record incident"><h2>Record a complaint or incident</h2><form id="caseForm" class="inline-form"><label>Student<select name="studentId">${students.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('')}</select></label><label>Category<select name="category">${opts(['Student complaint','Classroom conduct','Bullying concern','Property damage','Attendance concern','Wellbeing concern'])}</select></label><label>Summary<input name="summary" required maxlength="160"></label><label>Investigation notes<textarea name="notes" required></textarea></label><label>Action taken<input name="action"></label><button class="btn">Submit complaint / incident</button></form></div>`;
}

function teacherDashboard(){
  const classes=teacherClasses(),roster=teacherAssignedStudents(),schedule=teacherSchedule();
  const submitted=new Set(periodAttendance.filter(x=>x.date===today&&x.teacherId===teacherProfile.id).map(x=>`${x.class}|${x.period}`));
  const todayNameForAttendance=new Date().toLocaleDateString('en-US',{weekday:'long'});
  const attendancePending=schedule.filter(slot=>slot.day===todayNameForAttendance&&!submitted.has(`${slot.class}|${slot.period}`)).length;
  const assignmentIds=teacherAssignments.map(a=>String(a.id));
  const unreviewed=studentSubmissions.filter(s=>assignmentIds.includes(String(s.assignmentId))&&roster.some(r=>Number(r.id)===Number(s.studentId))&&s.status==='Submitted').length;
  const marksDrafts=assessmentResults.filter(r=>r.enteredBy===teacherName()&&!r.submittedForApproval&&!r.approved).length;
  const upcoming=teacherAssignments.filter(a=>a.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  const upcomingExams=exams.filter(e=>classes.includes(e.class)&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  const notices=publishedSchoolRecords('News & Announcements').slice(0,3);
  const meetings=teacherMeetings.filter(m=>m.teacher===teacherName()&&m.date>=today&&['Available','Booked'].includes(m.status)).slice(0,3);
  const todayName=new Date().toLocaleDateString('en-US',{weekday:'long'});
  const todaySlots=schedule.filter(slot=>slot.day===todayName);
  return `<div class="grid">
      <div class="card stat"><b>${classes.length}</b><span>Assigned classes</span></div>
      <div class="card stat"><b>${[...new Set(schedule.map(x=>x.subject))].length}</b><span>Assigned subjects</span></div>
      <div class="card stat"><b>${roster.length}</b><span>Assigned students</span></div>
      <div class="card stat"><b>${attendancePending}</b><span>Attendance periods to submit today</span></div>
      <div class="card stat"><b>${unreviewed}</b><span>Submissions to review</span></div>
      <div class="card stat"><b>${marksDrafts}</b><span>Marks drafts to submit</span></div>
    </div>
    <div class="cols"><div class="card"><h2>Today’s timetable · ${esc(todayName)}</h2>${todaySlots.length?todaySlots.map(slot=>`<div class="activity"><span><b>${esc(slot.period)}</b> · ${esc(slot.subject)}</span><small>${esc(slot.class)}${slot.room?` · ${esc(slot.room)}`:''}</small></div>`).join(''):'<div class="empty">No classes are scheduled for today.</div>'}<button class="btn sm alt" data-m="Timetable">View weekly timetable</button></div>
      <div class="card"><h2>Upcoming assignments</h2>${upcoming.map(item=>`<div class="activity"><span><b>${esc(item.title)}</b><br><small>${esc(item.class)} · ${esc(item.subject)}</small></span><small>Due ${esc(item.date)}</small></div>`).join('')||'<div class="empty">No assignments due soon.</div>'}<button class="btn sm alt" data-m="Homework & Learning Materials">Manage assignments</button></div></div>
    <div class="cols"><div class="card"><h2>Parent-teacher meetings</h2>${meetings.map(item=>`<div class="activity"><span>${esc(item.status==='Available'?'Available slot':students.find(s=>Number(s.id)===Number(item.studentId))?.name||'Meeting')} · ${esc(item.class)}</span><small>${esc(item.date)} · ${esc(item.time)}</small></div>`).join('')||'<div class="empty">No upcoming meeting slots.</div>'}<button class="btn sm alt" data-m="Parent-Teacher Meetings">Open meetings</button></div>
      <div class="card"><h2>Upcoming examinations</h2>${upcomingExams.map(item=>`<div class="activity"><span><b>${esc(item.name)}</b><br><small>${esc(item.class)} · ${esc(item.status)}</small></span><small>${esc(item.date)}</small></div>`).join('')||'<div class="empty">No examinations are scheduled for your classes.</div>'}<button class="btn sm alt" data-m="Examination & Assessment">Open assessments</button></div></div>
    <div class="card"><h2>School notices</h2>${notices.map(item=>`<article class="notice"><b>${esc(item.title)}</b><p>${esc(item.description||'School announcement')}</p><small>${esc(item.date)}</small></article>`).join('')||'<div class="empty">No published notices right now.</div>'}</div>`;
}
function teacherClassesView(){
  return teacherDirectoryShell('classes');
}
function teacherStudentInformationView(){
  const roster=teacherAssignedStudents();
  return teacherDirectoryShell('students')+`<dialog id="teacherNoteDialog" class="simple-dialog"><h2>Add student note</h2><form id="teacherNoteForm" class="inline-form"><label>Assigned student<select name="studentId" required>${roster.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('')}</select></label><label>Note type<select name="category">${opts(['Academic progress','Learning support','Positive recognition','Family meeting follow-up'])}</select></label><label>Note<textarea name="text" maxlength="800" required></textarea></label><button class="btn">Save note</button><button type="button" class="btn alt" data-teacher-close="teacherNoteDialog">Cancel</button></form></dialog>`;
}
let teacherSelectedClass=store.get('teacherSelectedClass',teacherClasses()[0]||'');
let teacherSelectedPeriod=store.get('teacherSelectedPeriod','');
function teacherAttendanceView(){
  const slots=teacherAttendanceSlots(),classes=[...new Set(slots.map(slot=>slot.class))];
  const cls=classes.includes(teacherSelectedClass)?teacherSelectedClass:(teacherSelectedClass=classes[0]||'');
  const classSlots=slots.filter(slot=>slot.class===cls);
  const selected=classSlots.find(slot=>String(slot.id)===String(teacherSelectedPeriod))||classSlots[0]||null;
  if(selected)teacherSelectedPeriod=String(selected.id);
  const roster=students.filter(student=>student.status==='Active'&&student.cls===cls).sort((a,b)=>Number(a.roll)-Number(b.roll));
  const existing=selected&&periodAttendance.find(row=>row.date===today&&row.class===cls&&String(row.period)===String(selected.period));
  const statuses=existing?.statuses||{};
  const markedCount=roster.filter(student=>['P','A','L','E'].includes(statuses[student.id])).length;
  return `${teacherClassCards(cls,false,'data-tattclass')}<div class="attendance-selectors" data-ptab="Mark attendance"><label>Class period<select id="teacherAttendancePeriod">${classSlots.map(slot=>`<option value="${esc(slot.id)}" ${selected&&String(slot.id)===String(selected.id)?'selected':''}>${esc(slot.period)} · ${esc(slot.subject)}${!slots.some(x=>x.day===new Date(`${today}T00:00:00`).toLocaleDateString('en-US',{weekday:'long'}))?' · '+esc(slot.day):''}</option>`).join('')}</select></label></div>
    ${selected?`<div class="card teacher-attendance-card" data-ptab="Mark attendance"><div class="attendance-heading"><div><span class="attendance-kicker">TODAY · ${esc(today)}</span><h2>${esc(cls)} <span>·</span> ${esc(selected.period)}</h2><p class="muted">${esc(selected.subject)} · ${esc(teacherName())}</p></div><span class="attendance-lock ${existing?'submitted':'pending'}">${existing?'Submitted':'Not submitted'}</span></div>
      <form id="teacherAttendanceForm"><input type="hidden" name="class" value="${esc(cls)}"><input type="hidden" name="slotId" value="${esc(selected.id)}">
      ${existing?`<div class="attendance-summary"><strong>Attendance submitted</strong><span>${roster.length} students · ${esc(new Date(existing.submittedAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}))}</span></div>`:`<div class="attendance-toolbar"><div class="attendance-progress"><strong id="attendanceMarkedCount">${markedCount}</strong><span>of ${roster.length} marked</span><small id="attendancePendingCount">${roster.length-markedCount} pending</small></div><button class="btn alt" id="markAllPresent" type="button" ${!roster.length?'disabled':''}>Mark all present</button></div>`}
      <div class="quick-attendance-list">${roster.map(student=>{const value=existing?statuses[student.id]||'':statuses[student.id]||'';return `<article class="quick-attendance-row" data-attendance-row="${student.id}"><div class="student-identity"><span class="student-roll">${esc(student.roll)}</span><div><strong>${esc(student.name)}</strong><small>${esc(student.studentCode||student.admissionNo||'Student')}</small></div></div>${existing?`<span class="attendance-final ${value==='P'?'present':value==='A'?'absent':value==='L'?'late':'excused'}">${esc(({P:'Present',A:'Absent',L:'Late',E:'Excused'})[value]||'Not marked')}</span>`:`<input type="hidden" name="student-${student.id}" value="${esc(value)}"><div class="quick-status-buttons" role="group" aria-label="Attendance for ${esc(student.name)}">${[['P','P'],['A','A'],['L','L'],['E','E']].map(([status,label])=>`<button type="button" class="quick-status ${value===status?'selected '+({P:'present',A:'absent',L:'late',E:'excused'}[status]):''}" data-mark-student="${student.id}" data-mark-status="${status}" aria-pressed="${value===status?'true':'false'}" title="${({P:'Present',A:'Absent',L:'Late',E:'Excused'})[status]}">${label}</button>`).join('')}</div>`}</article>`}).join('')||'<p class="empty">No active students are enrolled in this class.</p>'}</div>
      ${existing?`<p class="notice">This period is locked after submission. Contact the Principal if a correction is required.</p>`:roster.length?'<div class="attendance-submit-bar"><span>Review pending students before submitting.</span><button class="btn" type="submit">Submit attendance</button></div>':''}</form></div>`:'<div class="card" data-ptab="Mark attendance"><p class="empty">No timetable periods are assigned to your teacher profile. Ask the Principal to assign your classes and periods in Timetable Management.</p></div>'}
    ${teacherAttendanceHistoryCard(cls)}`;
}
function teacherAttendanceHistoryCard(cls){
  const rows=periodAttendance.filter(r=>(r.teacherId===teacherProfile.id||r.teacher===teacherName())&&r.class===cls).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.period).localeCompare(String(a.period)));
  const count=(r,c)=>Object.values(r.statuses||{}).filter(v=>v===c).length;
  return `<div class="card" data-ptab="History"><h2>Attendance history${cls?' · '+esc(cls):''}</h2>${rowFilterBar('atthist','Search period or subject…',true)}<div class="table-wrap"><table><tr><th>Date</th><th>Period</th><th>Subject</th><th>Present</th><th>Absent</th><th>Late</th><th>Excused</th></tr>${rows.map(r=>`<tr data-f data-date="${esc(r.date)}"><td>${esc(r.date)}</td><td>${esc(r.period)}</td><td>${esc(r.subject||'—')}</td><td>${count(r,'P')}</td><td>${count(r,'A')}</td><td>${count(r,'L')}</td><td>${count(r,'E')}</td></tr>`).join('')||'<tr><td colspan="7">No attendance has been submitted for this class yet.</td></tr>'}</table></div></div>`;
}

function teacherTimetableView(){
  const schedule=teacherSchedule().slice().sort((a,b)=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(a.day)-['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(b.day)||a.period.localeCompare(b.period));
  const day=new Date().toLocaleDateString('en-US',{weekday:'long'});
  return `<div class="grid"><div class="card stat"><b>${schedule.length}</b><span>Assigned weekly periods</span></div><div class="card stat"><b>${schedule.filter(x=>x.day===day).length}</b><span>Periods today</span></div><div class="card stat"><b>${[...new Set(schedule.map(x=>x.class))].length}</b><span>Assigned classes</span></div></div>
    <div class="card"><h2>My weekly timetable</h2><p class="muted">Read-only schedule from Principal Academic Management.</p>${principalFilterBar('ttime','Search day, subject or room…',false)}<div class="table-wrap"><table><tr><th>Day</th><th>Period</th><th>Class</th><th>Subject</th><th>Room</th></tr>${schedule.map(slot=>`<tr data-cls="${esc(slot.class)}"><td>${esc(slot.day)}</td><td>${esc(slot.period)}</td><td>${esc(slot.class)}</td><td>${esc(slot.subject)}</td><td>${esc(slot.room||'—')}</td></tr>`).join('')||'<tr><td colspan="5">No timetable entries are assigned to you.</td></tr>'}</table></div></div>`;
}
function teacherLessonPlanningView(){
  const lessons=teacherLessons.filter(item=>teacherCanTeach(item.class,item.subject)).sort((a,b)=>b.date.localeCompare(a.date));
  const classes=teacherClasses(),subjects=teacherSubjectsFor(classes[0]||'');
  return `<div class="bar"><button type="button" class="btn" id="addTeacherLesson" ${classes.length?'':'disabled'}>Create lesson plan</button></div>
    <div class="grid"><div class="card stat"><b>${lessons.length}</b><span>Lesson plans</span></div><div class="card stat"><b>${lessons.filter(x=>x.status==='Completed').length}</b><span>Completed lessons</span></div><div class="card stat"><b>${subjects.length}</b><span>Assigned subjects</span></div></div>
    <div class="card"><h2>Lesson plans & syllabus coverage</h2>${principalFilterBar('tlessons','Search topic or subject…',false)}<div class="table-wrap"><table><tr><th>Date</th><th>Class</th><th>Subject</th><th>Topic / objective</th><th>Resources</th><th>Status</th></tr>${lessons.map(item=>`<tr data-cls="${esc(item.class)}"><td>${esc(item.date)}</td><td>${esc(item.class)}</td><td>${esc(item.subject)}</td><td><b>${esc(item.topic)}</b><br>${esc(item.objective)}</td><td>${esc(item.resources||'—')}</td><td>${item.status==='Completed'?'<span class="tag p">Completed</span>':`<button class="btn sm alt" data-teacher-lesson-complete="${esc(item.id)}">Mark completed</button>`}</td></tr>`).join('')||'<tr><td colspan="6">No lesson plans have been added.</td></tr>'}</table></div></div>
    <dialog id="teacherLessonDialog" class="simple-dialog"><h2>Create lesson plan</h2><form id="teacherLessonForm" class="inline-form"><label>Class<select id="teacherLessonClass" name="class" required>${classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Subject<select id="teacherLessonSubject" name="subject" required>${subjects.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Lesson date<input type="date" name="date" value="${today}" required></label><label>Plan template<select id="teacherLessonTemplate" name="template"><option value="">Custom plan</option><option value="Reading comprehension">Reading comprehension</option><option value="Vocabulary practice">Vocabulary practice</option><option value="Revision lesson">Revision lesson</option></select></label><label>Topic<input name="topic" maxlength="120" required></label><label>Learning objective<textarea name="objective" maxlength="500" required></textarea></label><label>Activities / resources<textarea name="resources" maxlength="500"></textarea></label><button class="btn">Save lesson plan</button><button type="button" class="btn alt" data-teacher-close="teacherLessonDialog">Cancel</button></form></dialog>`;
}
function updateTeacherSubjectOptions(classId,subjectId){
  const classSelect=$('#'+classId),subjectSelect=$('#'+subjectId);
  if(!classSelect||!subjectSelect)return;
  const previous=subjectSelect.value,subjects=teacherSubjectsFor(classSelect.value);
  subjectSelect.innerHTML=subjects.map(subject=>`<option>${esc(subject)}</option>`).join('');
  if(subjects.includes(previous))subjectSelect.value=previous;
}
function updateTeacherStudentOptions(classId,studentId){
  const classSelect=$('#'+classId),studentSelect=$('#'+studentId);
  if(!classSelect||!studentSelect)return;
  const selected=new Set([...studentSelect.selectedOptions].map(option=>option.value));
  studentSelect.innerHTML=teacherAssignedStudents().filter(student=>student.cls===classSelect.value)
    .map(student=>`<option value="${student.id}" ${selected.has(String(student.id))?'selected':''}>${esc(student.name)} · ${esc(student.cls)}</option>`).join('');
}
function updateTeacherMarkOptions(cls){
  const studentSelect=$('#teacherMarksStudent'),subjectSelect=$('#teacherMarksSubject');
  if(!studentSelect||!subjectSelect||!cls)return;
  const roster=teacherAssignedStudents().filter(s=>s.cls===cls),subjects=teacherSubjectsFor(cls);
  studentSelect.innerHTML=roster.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('');
  subjectSelect.innerHTML=subjects.map(subject=>`<option>${esc(subject)}</option>`).join('');
}
function teacherAssignmentSubmissionRows(assignment){
  const roster=teacherAssignedStudents().filter(s=>s.cls===assignment.class&&(!assignment.studentIds?.length||assignment.studentIds.map(Number).includes(Number(s.id))));
  return studentSubmissions.filter(sub=>String(sub.assignmentId)===String(assignment.id)&&roster.some(s=>Number(s.id)===Number(sub.studentId)))
    .sort((a,b)=>String(b.submittedAt).localeCompare(String(a.submittedAt)));
}
function teacherHomeworkView(){
  const classes=teacherClasses(),assignments=teacherAssignments.filter(a=>teacherCanTeach(a.class,a.subject)),materials=teacherMaterials.filter(r=>teacherCanTeach(r.class,r.subject));
  const rows=assignments.map(a=>{const submissions=teacherAssignmentSubmissionRows(a);return `<tr data-cls="${esc(a.class)}"><td><b>${esc(a.title)}</b><br><small>${esc(a.instructions)}</small></td><td>${esc(a.class)} · ${esc(a.subject)}</td><td>${esc(a.date)}</td><td>${submissions.length} submission(s)</td><td>${submissions.filter(s=>s.status==='Submitted').length} to review</td></tr>
    ${submissions.map(sub=>`<tr class="submission-row" data-cls="${esc(a.class)}"><td>${esc(students.find(s=>Number(s.id)===Number(sub.studentId))?.name||'Assigned student')}</td><td>${sub.fileData?`<a href="${esc(sub.fileData)}" download="${esc(sub.fileName)}">${esc(sub.fileName||'Download submission')}</a>`:esc(sub.fileName||'No file')}</td><td>${esc(sub.submittedAt?.slice(0,10)||'—')}</td><td><span class="tag ${sub.status==='Reviewed'?'p':'a'}">${esc(sub.status)}</span></td><td><button class="btn sm alt" data-teacher-feedback="${esc(sub.id)}">Feedback</button></td></tr>`).join('')}`;
  }).join('');
  const subjectOptions=teacherSubjectsFor(classes[0]||'');
  return `<div class="bar"><button type="button" class="btn" id="addTeacherAssignment" ${classes.length?'':'disabled'}>Add assignment</button><button type="button" class="btn alt" id="addTeacherMaterial" ${classes.length?'':'disabled'}>Share learning material</button></div>
    <div class="card" data-ptab="Assignments & submissions"><h2>Assignments & student submissions</h2><p class="muted">Assignments are shared with the Student Panel. Submission files and feedback stay linked to the same student records.</p>${principalFilterBar('thomework','',false)}<div class="table-wrap"><table><tr><th>Assignment</th><th>Class / subject</th><th>Due</th><th>Submissions</th><th>Review status</th></tr>${rows||'<tr><td colspan="5">No assignments for your allocated subjects.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Learning materials"><h2>Notes & learning materials</h2><div class="student-resource-grid">${materials.map(item=>`<article class="student-resource"><span class="chip">${esc(item.type)}</span><h3>${esc(item.title)}</h3><p>${esc(item.class)} · ${esc(item.subject)}</p><p>${esc(item.description||'')}</p>${item.fileName?`<small>${esc(item.fileName)}</small>`:''}${safeWebUrl(item.url)?`<p><a href="${esc(safeWebUrl(item.url))}" target="_blank" rel="noopener">${esc(item.url)}</a></p>`:''}</article>`).join('')||'<div class="empty">No learning materials have been shared.</div>'}</div></div>
    <dialog id="teacherWorkDialog" class="simple-dialog"><div class="dialog-head"><div><p class="eyebrow">Classroom work</p><h2 id="teacherWorkTitle">Add assignment</h2></div><button type="button" class="btn alt" data-teacher-close="teacherWorkDialog">×</button></div>
      <form id="teacherAssignmentForm" class="inline-form"><label>Assignment title<input name="title" maxlength="120" required></label><label>Class<select id="teacherAssignmentClass" name="class" required>${classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Subject<select id="teacherAssignmentSubject" name="subject" required>${subjectOptions.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Due date<input name="date" type="date" min="${today}" required></label><label>Instructions<textarea name="instructions" maxlength="1000" required></textarea></label><label>Assign to specific students (optional)<select id="teacherAssignmentStudents" name="studentIds" multiple size="4">${teacherAssignedStudents().filter(s=>s.cls===classes[0]).map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('')}</select><small>Leave empty to assign to the whole selected class.</small></label><label>Attachment<input name="file" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"></label><button class="btn">Publish assignment</button><button type="button" class="btn alt" data-teacher-close="teacherWorkDialog">Cancel</button></form>
      <form id="teacherMaterialForm" class="inline-form" hidden><label>Material title<input name="title" maxlength="120" required></label><label>Class<select id="teacherMaterialClass" name="class" required>${classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Subject<select id="teacherMaterialSubject" name="subject" required>${subjectOptions.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Material type<select name="type">${opts(['Notes','Worksheet','Video','Useful link','Document'])}</select></label><label>Description<textarea name="description" maxlength="800" required></textarea></label><label>Resource URL<input name="url" type="url" placeholder="https://…"></label><label>Upload file<input name="file" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"></label><button class="btn">Share with students</button><button type="button" class="btn alt" data-teacher-close="teacherWorkDialog">Cancel</button></form>
    </dialog>
    <dialog id="teacherFeedbackDialog" class="simple-dialog"><h2>Review student submission</h2><p id="teacherFeedbackStudent" class="muted"></p><form id="teacherFeedbackForm" class="inline-form"><input type="hidden" name="submissionId"><label>Feedback<textarea name="feedback" maxlength="800" required></textarea></label><label>Submission status<select name="status">${opts(['Reviewed','Needs revision'],'Reviewed')}</select></label><button class="btn">Save feedback</button><button type="button" class="btn alt" data-teacher-close="teacherFeedbackDialog">Cancel</button></form></dialog>`;
}
function teacherExaminationView(){
  const classes=teacherClasses(),subjectOptions=teacherSubjectsFor(classes[0]||''),assignedExams=exams.filter(e=>classes.includes(e.class));
  const assignedMarks=assessmentResults.filter(r=>{const s=students.find(x=>Number(x.id)===Number(r.studentId));return s&&teacherCanTeach(s.cls,r.subject);});
  const questionRows=teacherQuestions.filter(q=>teacherCanTeach(q.class,q.subject)).map(q=>`<tr><td><input type="checkbox" data-teacher-question="${esc(q.id)}" aria-label="Select question"></td><td>${esc(q.category)}</td><td>${esc(q.class)} · ${esc(q.subject)}</td><td>${esc(q.prompt)}</td><td>${esc(q.marks)}</td></tr>`).join('');
  return `<div class="bar"><button type="button" class="btn" id="addTeacherAssessment" ${classes.length?'':'disabled'}>Configure assessment</button><button type="button" class="btn" id="aiPaperOpen" ${classes.length?'':'disabled'}>✨ AI question paper</button><button type="button" class="btn alt" id="addTeacherQuestion" ${subjectOptions.length?'':'disabled'}>Add question</button><button type="button" class="btn alt" id="createTeacherPaper" ${teacherQuestions.length?'':'disabled'}>Create paper from selected</button><button type="button" class="btn" id="enterTeacherMarks" ${assignedExams.length?'':'disabled'}>Enter marks</button></div>
    <div class="card" data-ptab="Schedule"><h2>Principal examination schedule</h2><div class="table-wrap"><table><tr><th>Examination</th><th>Class</th><th>Date</th><th>Status</th><th>Results</th></tr>${assignedExams.map(e=>`<tr><td>${esc(e.name)}</td><td>${esc(e.class)}</td><td>${esc(e.date)}</td><td>${esc(e.status)}</td><td>${e.published?'<span class="tag p">Published</span>':`<span class="tag a">${assessmentResults.filter(r=>Number(r.examId)===Number(e.id)&&r.enteredBy===teacherName()).length} teacher mark(s)</span>`}</td></tr>`).join('')||'<tr><td colspan="5">No exams are scheduled for your assigned classes.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Assessments & questions"><h2>Assessments & question bank</h2><p class="muted">Assessment plans and question papers are teacher-created; marks are submitted to the Principal for approval.</p><div class="table-wrap"><table><tr><th>Assessment / paper</th><th>Class</th><th>Subject</th><th>Date</th><th>Marks / questions</th><th>Status</th></tr>${teacherAssessments.filter(a=>teacherCanTeach(a.class,a.subject)).map(a=>`<tr><td>${esc(a.title)}</td><td>${esc(a.class)}</td><td>${esc(a.subject)}</td><td>${esc(a.date||'—')}</td><td>${a.maxMarks||a.questions?.length||'—'}</td><td><span class="tag ${a.status==='Published'?'p':'a'}">${esc(a.status)}</span></td></tr>`).join('')||'<tr><td colspan="6">No assessment plans have been configured.</td></tr>'}</table></div>
      <h3>Question bank</h3><div class="table-wrap"><table><tr><th>Select</th><th>Category</th><th>Class / subject</th><th>Question</th><th>Marks</th></tr>${questionRows||'<tr><td colspan="5">No questions are available for your assigned subjects.</td></tr>'}</table></div>
    </div>
    <div class="card" data-ptab="My marks"><h2>Marks entered by you</h2>${principalFilterBar('tmarks','Search subject or assessment…',true)}<div class="table-wrap"><table><tr><th>Student</th><th>Exam / assessment</th><th>Subject</th><th>Marks</th><th>Grade</th><th>Approval</th><th></th></tr>${assignedMarks.filter(r=>r.enteredBy===teacherName()).map(r=>{const s=students.find(x=>Number(x.id)===Number(r.studentId));return `<tr data-cls="${esc(s?.cls||'')}" data-student="${r.studentId}"><td>${esc(s?.name||'')}</td><td>${esc(r.assessment)}</td><td>${esc(r.subject)}</td><td>${r.marks} / ${r.max}</td><td>${gradeFor(r.marks/r.max*100)}</td><td>${r.approved?'<span class="tag p">Approved</span>':r.submittedForApproval?'<span class="tag a">Awaiting Principal</span>':'<span class="tag a">Draft</span>'}</td><td>${r.approved?'':`<button class="btn sm alt" data-edit-teacher-mark="${r.id}">Edit</button> ${r.submittedForApproval?'':`<button class="btn sm" data-submit-teacher-mark="${r.id}">Submit for approval</button>`}`}</td></tr>`}).join('')||'<tr><td colspan="7">You have not entered marks yet.</td></tr>'}</table></div></div>
    <dialog id="aiPaperDialog" class="simple-dialog"></dialog>
    <dialog id="teacherAssessmentDialog" class="simple-dialog"><h2>Configure assessment</h2><form id="teacherAssessmentForm" class="inline-form"><label>Title<input name="title" maxlength="120" required></label><label>Class<select id="teacherAssessmentClass" name="class" required>${classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Subject<select id="teacherAssessmentSubject" name="subject" required>${subjectOptions.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Date<input type="date" name="date" value="${today}" required></label><label>Maximum marks<input type="number" name="maxMarks" min="1" max="1000" value="100" required></label><label>Weightage (%)<input type="number" name="weightage" min="0" max="100" value="0" required></label><label>Instructions<textarea name="instructions" maxlength="500"></textarea></label><button class="btn">Save assessment</button><button type="button" class="btn alt" data-teacher-close="teacherAssessmentDialog">Cancel</button></form></dialog>
    <dialog id="teacherQuestionDialog" class="simple-dialog"><h2>Add question to bank</h2><form id="teacherQuestionForm" class="inline-form"><label>Class<select id="teacherQuestionClass" name="class" required>${classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Subject<select id="teacherQuestionSubject" name="subject" required>${subjectOptions.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Category<input name="category" maxlength="80" required></label><label>Question<textarea name="prompt" maxlength="1000" required></textarea></label><label>Marks<input type="number" name="marks" min="1" max="100" value="1" required></label><button class="btn">Add question</button><button type="button" class="btn alt" data-teacher-close="teacherQuestionDialog">Cancel</button></form></dialog>
    <dialog id="teacherMarksDialog" class="simple-dialog"><h2 id="teacherMarksTitle">Enter assessment marks</h2><form id="teacherMarksForm" class="inline-form"><input type="hidden" name="recordId"><label>Scheduled examination<select id="teacherMarksExam" name="examId" required>${assignedExams.map(e=>`<option value="${e.id}">${esc(e.name)} · ${esc(e.class)}</option>`).join('')}</select></label><label>Student<select id="teacherMarksStudent" name="studentId" required>${teacherAssignedStudents().map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('')}</select></label><label>Subject<select id="teacherMarksSubject" name="subject" required>${subjectOptions.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><label>Assessment name<input name="assessment" maxlength="120" required></label><label>Marks obtained<input type="number" name="marks" min="0" required></label><label>Maximum marks<input type="number" name="max" min="1" max="1000" value="100" required></label><label>Teacher remarks<textarea name="teacherRemarks" maxlength="500"></textarea></label><button class="btn">Save marks</button><button type="button" class="btn alt" data-teacher-close="teacherMarksDialog">Cancel</button></form></dialog>`;
}
function teacherGradebookView(){
  const roster=teacherAssignedStudents(),rows=assessmentResults.filter(r=>{const s=roster.find(x=>Number(x.id)===Number(r.studentId));return s&&teacherCanTeach(s.cls,r.subject);});
  const average=rows.length?Math.round(rows.reduce((sum,r)=>sum+r.marks/r.max*100,0)/rows.length):null;
  const groups=[...new Set(rows.map(r=>`${students.find(s=>Number(s.id)===Number(r.studentId))?.cls} · ${r.subject}`))];
  return `<div class="grid"><div class="card stat"><b>${rows.length}</b><span>Assigned-subject results</span></div><div class="card stat"><b>${average===null?'—':average+'%'}</b><span>Average performance</span></div><div class="card stat"><b>${rows.filter(r=>!r.approved).length}</b><span>Awaiting approval</span></div></div>
    <div class="card" data-ptab="Results"><h2>Gradebook & performance</h2><p class="muted">Only results for students and subjects assigned to you are shown. Approved marks are read-only.</p>${principalFilterBar('tgrades','Search subject or assessment…',true)}<div class="table-wrap"><table><tr><th>Student</th><th>Class</th><th>Exam / assessment</th><th>Subject</th><th>Marks</th><th>Percentage</th><th>Grade</th><th>Teacher remarks</th><th>Review</th></tr>${rows.map(r=>{const s=students.find(x=>Number(x.id)===Number(r.studentId));return `<tr data-cls="${esc(s?.cls||'')}" data-student="${r.studentId}"><td>${esc(s?.name||'')}</td><td>${esc(s?.cls||'')}</td><td>${esc(r.assessment)}</td><td>${esc(r.subject)}</td><td>${r.marks} / ${r.max}</td><td>${Math.round(r.marks/r.max*100)}%</td><td>${gradeFor(r.marks/r.max*100)}</td><td>${esc(r.teacherRemarks||'—')}</td><td>${r.approved?'<span class="tag p">Approved</span>':r.submittedForApproval?'<span class="tag a">Awaiting approval</span>':r.enteredBy===teacherName()?'<span class="tag a">Draft</span>':'<span class="tag a">Pending</span>'}</td></tr>`}).join('')||'<tr><td colspan="9">No results are available for your allocated subjects.</td></tr>'}</table></div></div>
    <div class="card" data-ptab="Class progress"><h2>Class progress summary</h2><div class="table-wrap"><table><tr><th>Class / subject</th><th>Assessments</th><th>Average</th></tr>${groups.map(key=>{const [cls,subject]=key.split(' · '),items=rows.filter(r=>{const s=students.find(x=>Number(x.id)===Number(r.studentId));return s?.cls===cls&&r.subject===subject;});return `<tr><td>${esc(key)}</td><td>${items.length}</td><td>${Math.round(items.reduce((sum,r)=>sum+r.marks/r.max*100,0)/items.length)}%</td></tr>`}).join('')||'<tr><td colspan="3">No class performance data yet.</td></tr>'}</table></div></div>`;
}
function teacherMeetingsView(){
  const assigned=new Set(teacherClasses()),meetings=teacherMeetings.filter(m=>m.teacher===teacherName()&&assigned.has(m.class)).sort((a,b)=>a.date.localeCompare(b.date));
  const classes=teacherClasses(),roster=teacherAssignedStudents();
  return `<div class="bar"><button type="button" class="btn" id="addTeacherMeeting" ${classes.length?'':'disabled'}>Add availability</button></div>
    <div class="card" data-ptab="Availability & bookings"><h2>Parent-teacher availability & bookings</h2><p class="muted">Parents can book available times for their own linked child from Parent-Teacher Communication.</p>${principalFilterBar('tmeet','Search student or notes…',false)}<div class="table-wrap"><table><tr><th>Date / time</th><th>Class</th><th>Student / parent</th><th>Status</th><th>Meeting notes</th><th></th></tr>${meetings.map(m=>{const student=students.find(s=>Number(s.id)===Number(m.studentId)),parent=parents.find(p=>Number(p.id)===Number(m.parentId));return `<tr data-cls="${esc(m.class)}"><td>${esc(m.date)} · ${esc(m.time)} (${esc(m.duration||20)} min)</td><td>${esc(m.class)}</td><td>${esc(student?.name||'—')}<br><small>${esc(parent?.name||'')}</small></td><td><span class="tag ${m.status==='Completed'?'p':m.status==='Available'?'':'a'}">${esc(m.status)}</span></td><td>${esc(m.teacherNotes||'—')}${m.followUp?`<br><small>Follow-up: ${esc(m.followUp)}</small>`:''}</td><td>${m.status==='Available'?'<span class="muted">Awaiting booking</span>':`<button class="btn sm alt" data-edit-teacher-meeting="${esc(m.id)}">Notes</button> ${m.status==='Booked'?`<button class="btn sm" data-teacher-meeting-status="${esc(m.id)}:Completed">Complete</button> <button class="btn sm bad" data-teacher-meeting-status="${esc(m.id)}:Cancelled">Cancel</button>`:''}`}</td></tr>`}).join('')||'<tr><td colspan="6">No meeting times have been scheduled.</td></tr>'}</table></div></div>
    <dialog id="teacherMeetingDialog" class="simple-dialog"><h2>Add meeting availability</h2><form id="teacherMeetingForm" class="inline-form"><label>Class<select name="class" required>${classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Date<input type="date" name="date" min="${today}" required></label><label>Start time<input type="time" name="time" required></label><label>Duration<select name="duration">${opts(['15','20','30','45'],'20')}</select></label><button class="btn">Publish availability</button><button type="button" class="btn alt" data-teacher-close="teacherMeetingDialog">Cancel</button></form></dialog>
    <dialog id="teacherMeetingNotesDialog" class="simple-dialog"><h2>Meeting notes & follow-up</h2><form id="teacherMeetingNotesForm" class="inline-form"><input type="hidden" name="meetingId"><label>Teacher notes<textarea name="teacherNotes" maxlength="1000" required></textarea></label><label>Parent-visible follow-up<textarea name="followUp" maxlength="600"></textarea><small>Only the follow-up message is shown to the linked parent.</small></label><button class="btn">Save meeting notes</button><button type="button" class="btn alt" data-teacher-close="teacherMeetingNotesDialog">Cancel</button></form></dialog>`;
}
function teacherLeaveView(){
  const leaves=teacherLeaves.filter(x=>x.employeeId===teacherProfile.employeeId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const usedDays=leaves.filter(x=>x.status==='Approved'&&x.type==='Annual leave').reduce((sum,x)=>{
    const start=Date.parse(x.start),end=Date.parse(x.end);
    return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?sum+Math.round((end-start)/864e5)+1:sum;
  },0);
  return `<div class="bar"><button type="button" class="btn" id="applyTeacherLeave">Apply for leave</button></div>
    <div class="grid"><div class="card stat"><b>${Math.max(0,14-usedDays)}</b><span>Available annual leave days (demo)</span></div><div class="card stat"><b>${leaves.filter(x=>x.status==='Approved').length}</b><span>Approved requests</span></div><div class="card stat"><b>${leaves.filter(x=>x.status==='Pending').length}</b><span>Awaiting HR</span></div></div>
    <div class="card"><h2>Leave application history</h2><p class="muted">Requests are sent to HR for review. Approval status is shared with HR Leave Management.</p><div class="table-wrap"><table><tr><th>Submitted</th><th>Leave type</th><th>Dates</th><th>Reason / coverage</th><th>Status</th><th>HR update</th></tr>${leaves.map(l=>`<tr><td>${esc(l.createdAt)}</td><td>${esc(l.type)}</td><td>${esc(l.start)} to ${esc(l.end)}</td><td>${esc(l.reason)}${l.coverage?`<br><small>Coverage: ${esc(l.coverage)}</small>`:''}</td><td><span class="tag ${l.status==='Approved'?'p':l.status==='Rejected'?'a':''}">${esc(l.status)}</span></td><td>${esc(l.hrNote||'—')}</td></tr>`).join('')||'<tr><td colspan="6">No leave applications have been submitted.</td></tr>'}</table></div></div>
    <dialog id="teacherLeaveDialog" class="simple-dialog"><h2>Apply for leave</h2><form id="teacherLeaveForm" class="inline-form"><label>Leave type<select name="type">${opts(['Annual leave','Sick leave','Personal leave','Other'])}</select></label><label>Start date<input type="date" name="start" min="${today}" required></label><label>End date<input type="date" name="end" min="${today}" required></label><label>Reason<textarea name="reason" maxlength="600" required></textarea></label><label>Class coverage plan<textarea name="coverage" maxlength="600"></textarea></label><button class="btn">Submit to HR</button><button type="button" class="btn alt" data-teacher-close="teacherLeaveDialog">Cancel</button></form></dialog>`;
}
function teacherProfileView(){
  const courses=teacherProfile.development?teacherProfile.development.split(';').map(x=>x.trim()).filter(Boolean):[];
  return `<div class="bar"><button type="button" class="btn" id="editTeacherProfile">Edit profile</button></div>
    <div class="card" data-ptab="Profile"><h2>Teacher profile</h2><div class="table-wrap"><table><tr><th>Name</th><td>${esc(teacherProfile.name)}</td></tr><tr><th>Employee ID</th><td>${esc(teacherProfile.employeeId)}</td></tr><tr><th>Email</th><td>${esc(teacherProfile.email)}</td></tr><tr><th>Phone</th><td>${esc(teacherProfile.phone)}</td></tr><tr><th>Qualification</th><td>${esc(teacherProfile.qualification)}</td></tr><tr><th>Experience</th><td>${esc(teacherProfile.experience)}</td></tr></table></div></div>
      <div class="card" data-ptab="Professional development"><h2>Professional development</h2>${courses.map(course=>`<p class="notice">${esc(course)}</p>`).join('')||'<div class="empty">No training records have been added.</div>'}<h3>Qualifications & training documents</h3><div class="table-wrap"><table><tr><th>Document</th><th>Type</th><th>Uploaded</th></tr>${teacherProfile.documents.map(doc=>`<tr><td>${doc.fileData?`<a href="${esc(doc.fileData)}" download="${esc(doc.fileName)}">${esc(doc.fileName)}</a>`:esc(doc.fileName)}</td><td>${esc(doc.category)}</td><td>${esc(doc.date)}</td></tr>`).join('')||'<tr><td colspan="3">No professional documents uploaded.</td></tr>'}</table></div><p class="muted">Employee profile data is shared with HR Employee Management.</p></div>
    <div class="card" data-ptab="Teaching allocation"><h2>Teaching allocation</h2><div class="table-wrap"><table><tr><th>Class</th><th>Subjects</th><th>Weekly periods</th></tr>${teacherClasses().map(cls=>`<tr><td>${esc(cls)}</td><td>${teacherSubjectsFor(cls).map(esc).join(', ')}</td><td>${teacherSchedule().filter(slot=>slot.class===cls).length}</td></tr>`).join('')||'<tr><td colspan="3">No timetable allocation is available.</td></tr>'}</table></div></div>
    <dialog id="teacherProfileDialog" class="simple-dialog"><h2>Update teacher profile</h2><form id="teacherProfileForm" class="inline-form"><label>Name<input name="name" value="${esc(teacherProfile.name)}" readonly></label><label>Email<input name="email" type="email" value="${esc(teacherProfile.email)}" required></label><label>Phone<input name="phone" pattern="[0-9]{10}" value="${esc(teacherProfile.phone)}" required></label><label>Qualification<input name="qualification" maxlength="160" value="${esc(teacherProfile.qualification)}" required></label><label>Experience<input name="experience" maxlength="80" value="${esc(teacherProfile.experience)}" required></label><label>Training / development (separate entries with semicolons)<textarea name="development" maxlength="800">${esc(teacherProfile.development)}</textarea></label><label>Document type<select name="documentCategory">${opts(['Qualification','Training certificate','Other'])}</select></label><label>Upload a PDF or image<input name="document" type="file" accept=".pdf,.png,.jpg,.jpeg"></label><button class="btn">Save profile</button><button type="button" class="btn alt" data-teacher-close="teacherProfileDialog">Cancel</button></form></dialog>`;
}
function hrEmployeesView(){
  return hrEmployeesDirectoryShell();
  return `<div class="card"><h2>Employee directory</h2><p class="muted">Teacher and staff records share employee IDs with attendance, leave and payroll. Teacher profile edits update this directory.</p><div class="table-wrap"><table><tr><th>Employee ID</th><th>Name</th><th>Role / department</th><th>Employment</th><th>Portal access</th><th>Contact</th><th>Documents</th></tr>${employees.map(employee=>`<tr><td>${esc(employee.id)}</td><td>${esc(employee.name)}</td><td>${esc(employee.role)} · ${esc(employee.department)}</td><td>${esc(employee.employmentStatus)}</td><td>${employee.accessEnabled?'Enabled':'Disabled'}</td><td>${esc(employee.email)}<br>${esc(employee.phone)}</td><td>${(employee.documents||[]).map(doc=>doc.fileData?`<a href="${esc(doc.fileData)}" download="${esc(doc.fileName)}">${esc(doc.fileName)}</a>`:esc(doc.fileName||doc.name||'Document')).join('<br>')||'—'}</td></tr>`).join('')}</table></div></div>`;
}
function hrEmployeeAttendanceView(){
  const present=employees.filter(employee=>['P','L'].includes(employeeAttendance[today]?.[employee.id])).length;
  const absent=employees.filter(employee=>employeeAttendance[today]?.[employee.id]==='A').length;
  return `<div class="grid"><div class="card stat"><b>${present}</b><span>Present / late today</span></div><div class="card stat"><b>${absent}</b><span>Absent today</span></div><div class="card stat"><b>${employees.length-present-absent}</b><span>Not marked / excused</span></div></div><div class="card"><h2>Employee attendance · ${esc(today)}</h2><p class="muted">Attendance is keyed by the same employee ID used by Teacher Profile, HR leave and payroll.</p>${principalFilterBar('hratt','Search employee…',false)}<div class="table-wrap"><table><tr><th>Employee ID</th><th>Employee</th><th>Department</th><th>Status</th><th>Attendance rate</th><th>Update</th></tr>${employees.map(employee=>{const value=employeeAttendance[today]?.[employee.id];return `<tr data-cls="${esc(employee.department||'Other')}"><td>${esc(employee.id)}</td><td>${esc(employee.name)}</td><td>${esc(employee.department)}</td><td>${esc(({P:'Present',A:'Absent',L:'Late',E:'Excused'})[value]||'Not marked')}</td><td>${employeeAttendanceRate(employee.id)}%</td><td>${['P','A','L','E'].map(status=>`<button class="btn sm ${status==='A'?'bad':'alt'}" data-employee-attendance="${esc(employee.id)}:${status}">${status}</button>`).join(' ')}</td></tr>`}).join('')}</table></div></div>`;
}
function hrOnboardingView(){
  return `<div class="card" data-ptab="Checklist"><h2>Employee onboarding</h2><p class="muted">Completing the checklist activates the corresponding employee record and demo access.</p>${principalFilterBar('hronb','Search employee…',false)}<div class="table-wrap"><table><tr><th>Employee</th><th>Role</th><th>Joining date</th><th>Checklist</th><th>Access</th><th></th></tr>${employees.map(employee=>`<tr data-cls="${esc(employee.department||'Other')}"><td>${esc(employee.name)} · ${esc(employee.id)}</td><td>${esc(employee.role)}</td><td>${esc(employee.joinedOn)}</td><td>${esc(employee.onboardingStatus||'Complete')}</td><td>${employee.accessEnabled?'Enabled':'Disabled'}</td><td>${employee.employmentStatus==='Onboarding'?`<button class="btn sm" data-onboarding-complete="${esc(employee.id)}">Complete onboarding</button>`:'—'}</td></tr>`).join('')}</table></div></div>`;
}
function hrPayrollView(){
  const runs=payrollRuns.slice().sort((a,b)=>b.period.localeCompare(a.period));
  return `<div class="card" data-ptab="Payroll runs"><h2>Payroll runs</h2><p class="muted">Finalizing a run creates pending salary payment records for the Accountant to process.</p><div class="table-wrap"><table><tr><th>Period</th><th>Eligible employees</th><th>Gross payroll</th><th>Status</th><th>Salary payments</th><th></th></tr>${runs.map(run=>{
    const eligible=employees.filter(employee=>employee.employmentStatus==='Active'&&(run.employeeIds||[]).includes(employee.id));
    const amount=eligible.reduce((sum,employee)=>sum+Number(employee.monthlySalary||0),0);
    const paid=salaryPayments.filter(payment=>payment.payrollId===run.id);
    return `<tr><td>${esc(run.period)}</td><td>${eligible.length}</td><td>${inr(amount)}</td><td>${esc(run.status)}</td><td>${paid.length}</td><td>${run.status==='Draft'?`<button class="btn sm" data-payroll-finalize="${esc(run.id)}">Finalize payroll</button>`:'Finalized'}</td></tr>`;
  }).join('')}</table></div></div>
  <div class="card" data-ptab="Salary payments"><h2>Finalized salary payments</h2>${principalFilterBar('hrpay','Search employee or payment…',false)}<div class="table-wrap"><table><tr><th>Payment ID</th><th>Employee</th><th>Payroll period</th><th>Amount</th><th>Date</th><th>Status</th></tr>${salaryPayments.map(payment=>`<tr data-cls="${esc(employees.find(e=>e.id===payment.employeeId)?.department||'Other')}"><td>${esc(payment.paymentId)}</td><td>${esc(payment.employeeId)} · ${esc(employees.find(employee=>employee.id===payment.employeeId)?.name||'Employee')}</td><td>${esc(payrollRuns.find(run=>run.id===payment.payrollId)?.period||'—')}</td><td>${inr(payment.amount)}</td><td>${esc(payment.date)}</td><td>${esc(payment.status)}</td></tr>`).join('')||'<tr><td colspan="6">No finalized salary payments yet.</td></tr>'}</table></div></div>`;
}
function hrSeparationView(){
  return `<div class="card"><h2>Separation & access</h2><p class="muted">Separating an employee updates the shared employment status and disables demo portal access.</p>${principalFilterBar('hrsep','Search employee…',false)}<div class="table-wrap"><table><tr><th>Employee</th><th>Role</th><th>Status</th><th>Portal access</th><th>Action</th></tr>${employees.map(employee=>`<tr data-cls="${esc(employee.department||'Other')}"><td>${esc(employee.id)} · ${esc(employee.name)}</td><td>${esc(employee.role)}</td><td>${esc(employee.employmentStatus)}</td><td>${employee.accessEnabled?'Enabled':'Disabled'}</td><td>${employee.employmentStatus==='Active'?`<button class="btn sm bad" data-employee-separate="${esc(employee.id)}">Record separation</button>`:esc(employee.exitDate||'—')}</td></tr>`).join('')}</table></div></div>`;
}
function hrTeacherLeaveView(){
  return `<div class="card"><h2>Employee leave applications</h2><p class="muted">Teacher leave requests use the same employee ID and approval status in Teacher and HR panels.</p>${principalFilterBar('hrleave','Search employee or reason…',false)}<div class="table-wrap"><table><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Reason / coverage</th><th>Status</th><th>HR note</th><th>Actions</th></tr>${teacherLeaves.map(leave=>{const employee=employees.find(item=>item.id===leave.employeeId);return `<tr data-cls="${esc(employee?.department||'Other')}"><td>${esc(employee?.name||leave.teacher||'Employee')} · ${esc(leave.employeeId)}</td><td>${esc(leave.type)}</td><td>${esc(leave.start)} to ${esc(leave.end)}</td><td>${esc(leave.reason)}${leave.coverage?`<br><small>${esc(leave.coverage)}</small>`:''}</td><td><span class="tag ${leave.status==='Approved'?'p':leave.status==='Rejected'?'a':''}">${esc(leave.status)}</span></td><td>${esc(leave.hrNote||'—')}</td><td>${leave.status==='Pending'?`<button class="btn sm" data-hr-teacher-leave="${esc(leave.id)}:Approved">Approve</button> <button class="btn sm bad" data-hr-teacher-leave="${esc(leave.id)}:Rejected">Reject</button>`:'—'}</td></tr>`}).join('')||'<tr><td colspan="7">No employee leave applications.</td></tr>'}</table></div></div>`;
}


function hrRecruitmentView(){
  const stages=['Applied','Screening','Interview','Selected','Offered','Hired','Rejected'];
  const openings=hrJobOpenings.filter(job=>job.status==='Open');
  return `<div class="card" data-ptab="Open positions"><div class="bar"><div><h2>Open positions</h2><p class="muted">Manage vacancies shown on the public Careers page. Closing a position prevents new applications.</p></div><div class="actions"><a class="btn alt" href="public-website/careers.html" target="_blank" rel="noopener">Preview public page</a><button class="btn" id="hrAddOpening">Add position</button></div></div>${principalFilterBar('hropen','Search position…',false)}<div class="table-wrap"><table><tr><th>Position</th><th>Department</th><th>Employment</th><th>Applications</th><th>Status</th><th>Action</th></tr>${hrJobOpenings.map(job=>`<tr data-cls="${esc(job.department||'')}"><td><b>${esc(job.title)}</b><br><small>${esc(job.id)}</small></td><td>${esc(job.department||'—')}</td><td>${esc(job.type||'Full-time')}</td><td>${recruitmentCandidates.filter(candidate=>candidate.jobId===job.id||candidate.role===job.title).length}</td><td><span class="tag ${job.status==='Open'?'p':'a'}">${esc(job.status)}</span></td><td><button class="btn sm alt" data-hr-opening-toggle="${esc(job.id)}">${job.status==='Open'?'Close':'Reopen'}</button></td></tr>`).join('')||'<tr><td colspan="6">No positions configured.</td></tr>'}</table></div></div>
  <div class="card" data-ptab="Applicant pipeline"><div class="bar"><div><h2>Recruitment pipeline</h2><p class="muted">Public Careers applications and manually added applicants appear in the same pipeline. Hiring decisions remain with HR.</p></div><button class="btn" id="hrAddCandidate">Add applicant</button></div>${principalFilterBar('hrcand','Search candidate or position…',false)}<div class="table-wrap"><table><tr><th>Candidate</th><th>Position</th><th>Contact</th><th>Source</th><th>Stage</th><th>Action</th></tr>${recruitmentCandidates.map(candidate=>`<tr data-cls="${esc(hrJobOpenings.find(job=>job.id===candidate.jobId||job.title===candidate.role)?.department||'')}"><td><b>${esc(candidate.name)}</b><br><small>${esc(candidate.id)}</small></td><td>${esc(candidate.role)}</td><td>${esc(candidate.email||'—')}<br>${esc(candidate.phone||'')}</td><td>${esc(candidate.source)}</td><td><span class="tag">${esc(candidate.stage)}</span></td><td><button class="btn sm alt" data-hr-candidate-details="${esc(candidate.id)}">Details</button> ${candidate.resumeData?`<button class="btn sm alt" data-hr-candidate-resume="${esc(candidate.id)}">Resume</button>`:''} ${!['Hired','Rejected'].includes(candidate.stage)?`<button class="btn sm" data-hr-candidate-next="${esc(candidate.id)}">Advance</button>`:''} ${candidate.stage!=='Rejected'&&candidate.stage!=='Hired'?`<button class="btn sm bad" data-hr-candidate-reject="${esc(candidate.id)}">Reject</button>`:''}</td></tr>`).join('')||'<tr><td colspan="6">No applicants yet.</td></tr>'}</table></div><p class="muted">Pipeline stages: ${stages.join(' → ')}. Moving a candidate to Hired creates an employee record in Onboarding; HR completes verification before access is enabled.</p></div>`;
}
function hrReportsView(){
  const departmentFilter=store.get('hrReportDepartmentFilter','All departments');
  const periodFilter=store.get('hrReportPeriodFilter','Last 90 days');
  const departments=[...new Set(employees.map(e=>e.department||'Other'))].sort();
  const scopedEmployees=employees.filter(e=>departmentFilter==='All departments'||(e.department||'Other')===departmentFilter);
  const employeeIds=new Set(scopedEmployees.map(e=>e.id));
  const active=scopedEmployees.filter(e=>e.employmentStatus==='Active').length;
  const periodDays=periodFilter==='Last 30 days'?30:periodFilter==='Last 90 days'?90:periodFilter==='Last 12 months'?365:Infinity;
  const cutoff=Number.isFinite(periodDays)?new Date(`${addDays(-periodDays)}T00:00:00`):null;
  const inPeriod=value=>{
    if(!cutoff||!value)return true;
    const parsed=new Date(`${String(value).slice(0,10)}T00:00:00`);
    return !Number.isNaN(parsed.getTime())&&parsed>=cutoff;
  };
  const attendanceEntries=Object.entries(employeeAttendance||{}).filter(([date])=>inPeriod(date));
  const attendanceCounts={Present:0,Late:0,Absent:0,Excused:0};
  attendanceEntries.forEach(([,record])=>{
    scopedEmployees.forEach(employee=>{
      const status=record?.[employee.id];
      if(status==='P')attendanceCounts.Present++;
      else if(status==='L')attendanceCounts.Late++;
      else if(status==='A')attendanceCounts.Absent++;
      else if(status==='E')attendanceCounts.Excused++;
    });
  });
  const attendanceTotal=Object.values(attendanceCounts).reduce((a,b)=>a+b,0);
  const attendanceRate=attendanceTotal?Math.round((attendanceCounts.Present+attendanceCounts.Late)/attendanceTotal*100):0;
  const leaves=teacherLeaves.filter(l=>{
    const employeeId=l.employeeId||employees.find(e=>e.teacherId&&e.teacherId===l.teacherId)?.id;
    return (!employeeId||employeeIds.has(employeeId))&&inPeriod(l.start||l.date);
  });
  const leaveCounts={Pending:0,Approved:0,Rejected:0};
  leaves.forEach(l=>{if(leaveCounts[l.status]!==undefined)leaveCounts[l.status]++;});
  const stages=['Applied','Screening','Interview','Selected','Offered','Hired','Rejected'];
  const recruitmentCounts=Object.fromEntries(stages.map(stage=>[stage,recruitmentCandidates.filter(c=>c.stage===stage).length]));
  const payments=salaryPayments.filter(p=>employeeIds.has(p.employeeId));
  const paidAmount=payments.filter(p=>p.status==='Paid').reduce((sum,p)=>sum+Number(p.amount||0),0);
  const pendingAmount=payments.filter(p=>p.status!=='Paid').reduce((sum,p)=>sum+Number(p.amount||0),0);
  const salaryCommitment=scopedEmployees.filter(e=>e.employmentStatus==='Active').reduce((sum,e)=>sum+Number(e.monthlySalary||0),0);
  const deptRows=departments.filter(d=>departmentFilter==='All departments'||d===departmentFilter).map(department=>{
    const group=scopedEmployees.filter(e=>(e.department||'Other')===department);
    const ids=new Set(group.map(e=>e.id));
    const records=attendanceEntries.flatMap(([,record])=>group.map(e=>record?.[e.id]).filter(v=>['P','L','A','E'].includes(v)));
    const attended=records.filter(v=>v==='P'||v==='L').length;
    return {department,count:group.length,active:group.filter(e=>e.employmentStatus==='Active').length,attendance:records.length?Math.round(attended/records.length*100):0,salary:group.filter(e=>e.employmentStatus==='Active').reduce((sum,e)=>sum+Number(e.monthlySalary||0),0)};
  });
  const appraisalRatings={'5/5':0,'4/5':0,'3/5':0,'2/5':0,'1/5':0};
  hrAppraisals.filter(a=>employeeIds.has(a.employeeId)).forEach(a=>{
    const rating=String(a.rating||'').trim();
    if(appraisalRatings[rating]!==undefined)appraisalRatings[rating]++;
  });
  const statusCounts={};
  scopedEmployees.forEach(e=>{const status=e.employmentStatus||'Other';statusCounts[status]=(statusCounts[status]||0)+1;});
  const barChart=(title,subtitle,items,format=value=>String(value))=>{
    const max=Math.max(1,...items.map(item=>Number(item.value)||0));
    return `<div class="card"><h3>${title}</h3><p class="muted">${subtitle}</p><div style="display:grid;gap:13px;margin-top:16px">${items.map(item=>`<div><div style="display:flex;justify-content:space-between;gap:12px;font-size:13px;margin-bottom:5px"><span>${esc(item.label)}</span><b>${esc(format(item.value))}</b></div><div style="height:10px;background:#edf2f7;border-radius:20px;overflow:hidden"><div style="height:100%;width:${Math.max(0,Math.min(100,(Number(item.value)||0)/max*100))}%;background:${item.color||'#0d9488'};border-radius:20px"></div></div></div>`).join('')||'<p class="empty">No report data available.</p>'}</div></div>`;
  };
  const donutChart=(title,subtitle,items)=>{
    const total=items.reduce((sum,item)=>sum+Number(item.value||0),0);
    let offset=0;
    const colors=['#0f766e','#0d9488','#eab308','#b3402f','#64748b'];
    const stops=items.map((item,index)=>{
      const start=total?offset/total*100:0;offset+=Number(item.value||0);
      const end=total?offset/total*100:0;
      return `${item.color||colors[index%colors.length]} ${start}% ${end}%`;
    });
    const gradient=total?`conic-gradient(${stops.join(',')})`:'#e2e8f0';
    return `<div class="card"><h3>${title}</h3><p class="muted">${subtitle}</p><div style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;margin-top:16px"><div style="width:150px;height:150px;flex:none;border-radius:50%;background:${gradient};display:grid;place-items:center"><div style="width:94px;height:94px;border-radius:50%;background:#fff;display:grid;place-content:center;text-align:center"><b style="font-size:23px">${total}</b><small class="muted">Total</small></div></div><div style="display:grid;gap:10px;min-width:150px;flex:1">${items.map((item,index)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px"><span style="display:flex;align-items:center;gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${item.color||colors[index%colors.length]}"></i>${esc(item.label)}</span><b>${Number(item.value||0)}</b></div>`).join('')}</div></div></div>`;
  };
  const rows=[
    ['Report','Value'],
    ['Total employees',scopedEmployees.length],
    ['Active employees',active],
    ['Average attendance',`${attendanceRate}%`],
    ['Attendance records',attendanceTotal],
    ['Leave applications',leaves.length],
    ['Pending leave applications',leaveCounts.Pending],
    ['Recruitment applicants',recruitmentCandidates.length],
    ['Paid salary amount',paidAmount],
    ['Salary awaiting payment',pendingAmount],
    ['Monthly salary commitment',salaryCommitment]
  ];
  const maxDept=Math.max(1,...deptRows.map(d=>d.count));
  return `<div class="card">
    <div class="bar"><div><h2>HR Reports & Analytics</h2><p class="muted">Workforce and operational reports aggregated from HR records. Individual employee names are not displayed.</p></div><button class="btn alt" id="hrExportReports">Export report CSV</button></div>
    <div class="bar" style="justify-content:flex-start;gap:12px;flex-wrap:wrap;margin:14px 0 18px">
      <label style="font-size:13px;color:var(--mut)">Department <select id="hrReportDepartment"><option ${departmentFilter==='All departments'?'selected':''}>All departments</option>${departments.map(d=>`<option ${departmentFilter===d?'selected':''}>${esc(d)}</option>`).join('')}</select></label>
      <label style="font-size:13px;color:var(--mut)">Reporting period <select id="hrReportPeriod">${['Last 30 days','Last 90 days','Last 12 months','All time'].map(p=>`<option ${periodFilter===p?'selected':''}>${p}</option>`).join('')}</select></label>
      <span class="muted" style="font-size:12px">Filters update the related reports and charts.</span>
    </div>
    <div class="grid">
      <div class="card stat"><b>${scopedEmployees.length}</b><span>Total employees</span></div>
      <div class="card stat"><b>${active}</b><span>Active employees</span></div>
      <div class="card stat"><b>${attendanceRate}%</b><span>Attendance rate · selected period</span></div>
      <div class="card stat"><b>${leaves.length}</b><span>Leave applications</span></div>
      <div class="card stat"><b>${recruitmentCandidates.length}</b><span>Active recruitment pipeline</span></div>
      <div class="card stat"><b>${inr(pendingAmount)}</b><span>Salary awaiting payment</span></div>
    </div>
  </div>
  <div class="cols">
    ${barChart('Department-wise workforce','Employee headcount by department',deptRows.map(d=>({label:d.department,value:d.count})))}
    ${donutChart('Employee attendance distribution',`Aggregated attendance marks · ${periodFilter}`,[{label:'Present',value:attendanceCounts.Present,color:'#0f766e'},{label:'Late',value:attendanceCounts.Late,color:'#eab308'},{label:'Absent',value:attendanceCounts.Absent,color:'#b3402f'},{label:'Excused',value:attendanceCounts.Excused,color:'#64748b'}])}
  </div>
  <div class="cols">
    ${donutChart('Leave application status',`Applications in ${periodFilter.toLowerCase()}`,[{label:'Pending',value:leaveCounts.Pending,color:'#eab308'},{label:'Approved',value:leaveCounts.Approved,color:'#0f766e'},{label:'Rejected',value:leaveCounts.Rejected,color:'#b3402f'}])}
    ${barChart('Recruitment pipeline','Applicants by current hiring stage',stages.map((stage,index)=>({label:stage,value:recruitmentCounts[stage],color:index===6?'#b3402f':'#0d9488'})))}
  </div>
  <div class="cols">
    ${barChart('Monthly salary commitment','Estimated monthly salary commitment for active employees by department',deptRows.map(d=>({label:d.department,value:d.salary})),value=>inr(value))}
    ${donutChart('Employee employment status','Current workforce status distribution',Object.entries(statusCounts).map(([label,value],index)=>({label,value,color:['#0f766e','#0d9488','#eab308','#b3402f','#64748b'][index%5]})))}
  </div>
  <div class="cols">
    ${barChart('Payroll payment status','Finalized salary amounts by payment status',[{label:'Paid',value:paidAmount,color:'#0f766e'},{label:'Awaiting payment',value:pendingAmount,color:'#eab308'}],value=>inr(value))}
    ${donutChart('Performance appraisal ratings','Recorded appraisal ratings for selected department',[{label:'5 out of 5',value:appraisalRatings['5/5'],color:'#0f766e'},{label:'4 out of 5',value:appraisalRatings['4/5'],color:'#0d9488'},{label:'3 out of 5',value:appraisalRatings['3/5'],color:'#eab308'},{label:'2 out of 5',value:appraisalRatings['2/5'],color:'#c08457'},{label:'1 out of 5',value:appraisalRatings['1/5'],color:'#b3402f'}])}
  </div>
  <div class="card"><h3>Department performance summary</h3><p class="muted">Aggregated headcount, active workforce, attendance and monthly salary commitment. No individual employee records are shown.</p><div class="table-wrap"><table><tr><th>Department</th><th>Headcount</th><th>Active</th><th>Attendance rate</th><th>Monthly salary commitment</th></tr>${deptRows.map(d=>`<tr><td>${esc(d.department)}</td><td>${d.count}</td><td>${d.active}</td><td>${d.attendance}%</td><td>${inr(d.salary)}</td></tr>`).join('')||'<tr><td colspan="5">No department data available.</td></tr>'}</table></div></div>
  <p class="muted" style="font-size:12px">Note: Attendance and leave charts use the selected reporting period. Workforce and recruitment pipeline charts show current records. Payroll commitment is calculated from active employee salary structures; payment totals use finalized payroll records.</p>`;
}
function hrSelfServiceView(){
  return `<div class="card"><div class="bar"><div><h2>Employee self-service requests</h2><p class="muted">Demo employee requests for profile updates, payslips and HR support.</p></div><button class="btn" id="hrAddEssRequest">Add request</button></div><div class="table-wrap"><table><tr><th>Request</th><th>Employee</th><th>Details</th><th>Date</th><th>Status</th><th>Action</th></tr>${hrSelfServiceRequests.map(r=>`<tr><td>${esc(r.type)}<br><small>${esc(r.id)}</small></td><td>${esc(employees.find(e=>e.id===r.employeeId)?.name||r.employeeId)}</td><td>${esc(r.details)}</td><td>${esc(r.date)}</td><td><span class="tag">${esc(r.status)}</span></td><td>${r.status!=='Completed'?`<button class="btn sm alt" data-hr-ess-complete="${esc(r.id)}">Mark completed</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="6">No employee requests.</td></tr>'}</table></div><h3>Employee payslip and salary access</h3><div class="table-wrap"><table><tr><th>Employee</th><th>Latest payroll</th><th>Gross amount</th><th>Payment status</th></tr>${employees.filter(e=>e.employmentStatus==='Active').map(e=>{const p=salaryPayments.filter(x=>x.employeeId===e.id).sort((a,b)=>b.date.localeCompare(a.date))[0];return `<tr><td>${esc(e.name)}</td><td>${esc(payrollRuns.find(x=>x.id===p?.payrollId)?.period||'—')}</td><td>${p?inr(p.amount):'—'}</td><td>${esc(p?.status||'Not processed')}</td></tr>`}).join('')}</table></div></div>`;
}
function hrPerformanceView(){
  return `<div class="card"><div class="bar"><div><h2>Performance & Appraisal</h2><p class="muted">Review employee appraisal cycles, ratings and feedback.</p></div><button class="btn" id="hrAddAppraisal">Add appraisal</button></div><div class="table-wrap"><table><tr><th>Employee</th><th>Cycle</th><th>Rating</th><th>Feedback</th><th>Status</th><th>Action</th></tr>${hrAppraisals.map(a=>`<tr><td>${esc(employees.find(e=>e.id===a.employeeId)?.name||a.employeeId)}</td><td>${esc(a.cycle)}</td><td>${esc(a.rating)}</td><td>${esc(a.feedback)}</td><td><span class="tag">${esc(a.status)}</span></td><td>${a.status!=='Completed'?`<button class="btn sm alt" data-hr-appraisal-complete="${esc(a.id)}">Complete review</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="6">No appraisal records.</td></tr>'}</table></div></div>`;
}
function hrEngagementView(){
  return `<div class="card"><div class="bar"><div><h2>Employee Welfare & Engagement</h2><p class="muted">Track employee feedback, grievances, recognition and engagement activities.</p></div><button class="btn" id="hrAddEngagement">Add item</button></div><div class="table-wrap"><table><tr><th>Type</th><th>Employee</th><th>Subject</th><th>Details</th><th>Date</th><th>Status</th><th>Action</th></tr>${hrEngagement.map(item=>`<tr><td>${esc(item.type)}</td><td>${esc(employees.find(e=>e.id===item.employeeId)?.name||item.employeeId)}</td><td>${esc(item.subject)}</td><td>${esc(item.details)}</td><td>${esc(item.date)}</td><td><span class="tag">${esc(item.status)}</span></td><td>${!['Completed','Resolved'].includes(item.status)?`<button class="btn sm alt" data-hr-engagement-resolve="${esc(item.id)}">Resolve</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="7">No welfare or engagement records.</td></tr>'}</table></div></div>`;
}

function moduleView(p, m){
  if (state.panel==='superadmin') return saModuleView(m);
  if(state.panel==='accountant')return accountantModuleView(m);
  if (state.panel==='principal') return ({
    'Student & Guardian Management':principalStudentGuardianView,
    'Admissions Management':admissionsView,
    'Academic Management':academicView,
    'Student Attendance':()=>attendanceView()+studentLeaveReviewCard().replace('<div class="card">','<div class="card" data-ptab="Leave requests">'),
    'Timetable':timetableView,
    'Examination & Assessment':examinationsView,
    'Report Cards':reportCardsView,
    'Fee Oversight':feeOversightView,
    'Library':libraryView,
    'Discipline & Welfare':disciplineView
  })[m]?.() || genericView(m);
  if (state.panel==='student') return ({
    'Student Profile':studentProfileView,
    'Attendance':studentAttendanceView,
    'Homework & Assignments':studentHomeworkView,
    'Exams & Results':studentExamsView,
    'Fees & Payments':studentFeesView,
    'Leave':studentLeaveView,
    'Library':studentLibraryView,
    'Events & Calendar':studentCalendarView
  })[m]?.() || genericView(m);
  if (state.panel==='parent') return parentModuleView(m);
  if (state.panel==='teacher') return ({
    'My Classes':teacherClassesView,
    'Student Information':teacherStudentInformationView,
    'Attendance':teacherAttendanceView,
    'Timetable':teacherTimetableView,
    'Lesson Planning':teacherLessonPlanningView,
    'Homework & Learning Materials':teacherHomeworkView,
    'Examination & Assessment':teacherExaminationView,
    'Gradebook & Performance':teacherGradebookView,
    'Results':reportCardsView,
    'Parent-Teacher Meetings':()=>teacherMeetingsView()+teacherParentMessagesCard(),
    'Leave':teacherLeaveView,
    'Profile & Development':teacherProfileView
  })[m]?.() || genericView(m);
  if (state.panel==='hr' && m==='Employee Management') return hrEmployeesView();
  if (state.panel==='hr' && m==='Employee Attendance') return hrEmployeeAttendanceView();
  if (state.panel==='hr' && m==='Onboarding') return hrOnboardingView();
  if (state.panel==='hr' && m==='Payroll Management & Compliance') return hrPayrollView();
  if (state.panel==='hr' && m==='Separation & Exit') return hrSeparationView();
  if (state.panel==='hr' && m==='Leave Management') return hrTeacherLeaveView();
  if (state.panel==='hr' && m==='Recruitment & Hiring') return hrRecruitmentView();
  if (state.panel==='hr' && m==='HR Reports & Analytics') return hrReportsView();
  if (state.panel==='hr' && m==='Employee Self-Service') return hrSelfServiceView();
  if (state.panel==='hr' && m==='Performance & Appraisal') return hrPerformanceView();
  if (state.panel==='hr' && m==='Employee Welfare & Engagement') return hrEngagementView();
  if (p.mods[m]==='live') return ({'Students':studentsView,'Attendance':attendanceView,'Payments':paymentsView,'Fees & Payments':paymentsView})[m]?.() || genericView(m);
  return genericView(m);
}

// ---------- generic records module ----------
function genericView(m){
  const P = state.panel; ctx = {sort:'date', dir:1};
  const webKind = P==='website'?(m==='News & Announcements'?'news':m==='Events & Calendar'?'events':''):'';
  const statusList = webKind?STAT.concat(webKind==='events'?['Cancelled']:['Unpublished']):STAT;
  const published = x => WEBSITE_PUBLISHED.includes(x.status);
  const salarySection=P==='accountant'&&m==='Expenses'?`<div class="card"><h2>Finalized HR salary payments</h2><p class="muted">HR-finalized salaries appear here as pending payments. The Accountant records the actual payment.</p><div class="table-wrap"><table><tr><th>Payroll period</th><th>Employee ID</th><th>Employee</th><th>Payment ID</th><th>Amount</th><th>Status</th><th>Action</th></tr>${salaryPayments.map(payment=>`<tr><td>${esc(payrollRuns.find(run=>run.id===payment.payrollId)?.period||'—')}</td><td>${esc(payment.employeeId)}</td><td>${esc(employees.find(employee=>employee.id===payment.employeeId)?.name||'Employee')}</td><td>${esc(payment.paymentId)}</td><td>${inr(payment.amount)}</td><td>${esc(payment.status||'Pending')}</td><td>${payment.status!=='Paid'?`<button class="btn sm" data-salary-paid="${esc(payment.paymentId)}">Mark paid</button>`:'Paid'}</td></tr>`).join('')||'<tr><td colspan="7">No finalized HR salary payments yet.</td></tr>'}</table></div></div>`:'';
  drawer = () => {
    const t = $q(), fs = $('#fs').value, fp = $('#fp').value;
    let r = recs(P,m).filter(x=>(!fs||x.status===fs)&&(!fp||x.pri===fp)&&(x.title+x.owner+x.date).toLowerCase().includes(t));
    r.sort((a,b)=>(a[ctx.sort]>b[ctx.sort]?1:-1)*ctx.dir);
    const cols = [['title','Title'],['pri','Priority'],['owner','Owner'],['date','Due date'],['status','Status']];
    $('#tbl').innerHTML = r.length ? `<table><tr>${cols.map(([k,l])=>`<th data-sort="${k}">${l}${ctx.sort===k?(ctx.dir>0?' ▲':' ▼'):''}</th>`).join('')}${webKind?'<th>Public website</th>':''}<th></th></tr>
      ${r.map(x=>`<tr><td>${esc(x.title)}</td><td>${x.pri}</td><td>${esc(x.owner)}</td><td class="${x.date<today&&x.status!=='Completed'&&!webKind?'over':''}">${esc(x.date)}</td>
      <td><button class="tag st st${STAT.indexOf(x.status)}" data-cyc="${x.id}" title="Click to change status">${esc(x.status)}</button></td>${webKind?`<td>${published(x)?'<span class="tag p">Published</span>':'<span class="tag a">Hidden</span>'}</td>`:''}
      <td><button class="btn sm alt" data-edit="${x.id}">Edit</button><button class="btn sm bad" data-rdel="${x.id}">Delete</button></td></tr>`).join('')}</table><p style="color:var(--mut)">${r.length} record(s)</p>`
      : '<div class="empty">No records match. Clear the filters or add a new record above.</div>';
  };
  return `<div class="bar"><input id="q" type="search" placeholder="Search ${esc(m)} by title, owner or date…"><select id="fs"><option value="">All statuses</option>${opts(statusList)}</select>
    <select id="fp"><option value="">All priorities</option>${opts(PRI)}</select><button class="btn alt" id="csv">Export CSV</button><button class="btn" id="addRecord">Add record</button></div>
  <dialog id="recordDialog" aria-labelledby="recordDialogTitle">
    <form id="rec" data-edit="">
      <div class="dialog-head"><div><p class="eyebrow">Record details</p><h2 id="recordDialogTitle">Add record</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
      <label class="record-field">Title<input name="title" required maxlength="120"></label>
      <label class="record-field">Priority<select name="pri">${opts(PRI,'Medium')}</select></label>
      <label class="record-field">Owner<input name="owner" required list="own"><datalist id="own">${NAMES.map(n=>`<option>${n}</option>`).join('')}</datalist></label>
      <label class="record-field">${webKind==='events'?'Event date':webKind==='news'?'Publication date':'Due date'}<input name="date" type="date" required value="${today}"></label>
      ${webKind?`<label class="record-field">Category<input name="category" maxlength="40" list="webCats" placeholder="${webKind==='events'?'e.g. School event':'e.g. Announcement'}"><datalist id="webCats">${(webKind==='events'?['School event','Parent meeting','Holiday','Academic date','Examination']:['Announcement','Achievement','Admissions','Campus']).map(c=>`<option>${c}</option>`).join('')}</datalist></label>
      <label class="record-field">Description<textarea name="description" rows="3" maxlength="600"></textarea></label>
      ${webKind==='events'?`<label class="record-field">Venue<input name="venue" maxlength="80"></label><label class="record-field">Time<input name="time" maxlength="30" placeholder="e.g. 10:00 AM"></label>`:''}
      <label class="record-field">Image path or URL (optional)<input name="image" maxlength="300" placeholder="images/about.jpg"></label>`:''}
      <label class="record-field">Status<select name="status">${opts(statusList,'Pending')}</select></label>
      ${webKind?'<p class="muted">Only <b>Approved</b> and <b>Completed</b> records are published on the public website; other statuses stay hidden.</p>':''}
      <div class="dialog-actions"><button class="btn" id="saveBtn">Add record</button><button type="button" class="btn alt" id="cancel">Cancel</button></div>
    </form>
  </dialog><div id="tbl"></div>${salarySection}`;
}

// ---------- Principal: combined class-wise student, guardian and teacher directory ----------
function principalDirectoryClasses(){
  return [...new Set([...students.map(student=>student.cls),...timetable.map(slot=>slot.class)].filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'}));
}
function principalClassStudents(cls='__all'){
  return students.filter(student=>cls==='__all'||student.cls===cls);
}
function principalParentsForClass(cls='__all'){
  const classStudents=principalClassStudents(cls), ids=new Set(classStudents.map(student=>Number(student.id)));
  const linked=parents.filter(parent=>(parent.childIds||[]).some(id=>ids.has(Number(id))) || classStudents.some(student=>Number(student.parentId)===Number(parent.id)) || classStudents.some(student=>String(student.guardian||'').trim().toLowerCase()===String(parent.name||'').trim().toLowerCase()));
  const represented=new Set(linked.map(parent=>String(parent.name||'').trim().toLowerCase()));
  const grouped=new Map();
  classStudents.forEach(student=>{
    const name=String(student.guardian||'').trim();if(!name||represented.has(name.toLowerCase()))return;
    if(!grouped.has(name.toLowerCase()))grouped.set(name.toLowerCase(),{id:`virtual-${slug(name)}`,name,email:'',phone:student.phone||'',relationship:student.relationship||'Parent / guardian',childIds:[],portalEnabled:false,virtual:true});
    grouped.get(name.toLowerCase()).childIds.push(Number(student.id));
  });
  return [...linked,...grouped.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
function principalTeachersForClass(cls='__all'){
  const assigned=timetable.filter(slot=>cls==='__all'||slot.class===cls).map(slot=>slot.teacher).filter(Boolean);
  return [...new Set(assigned)].sort((a,b)=>a.localeCompare(b));
}
function principalDirectoryClassCards(selected='__none'){
  const classes=principalDirectoryClasses();
  const card=(key,label,studentsInClass,parentsInClass,teachersInClass,all=false)=>`<button type="button" class="principal-class-card ${selected===key?'selected':''}" data-principal-class="${esc(key)}" aria-pressed="${selected===key?'true':'false'}">
    <span class="principal-class-card-top"><span class="principal-class-icon">${all?'▦':'⌂'}</span><span class="principal-class-open">${selected===key?'Selected':'Open class'} <span aria-hidden="true">→</span></span></span>
    <strong>${esc(label)}</strong><span class="principal-class-card-sub">${all?'School-wide directory':'Class & section directory'}</span>
    <span class="principal-class-counts"><span><b>${studentsInClass}</b> Students</span><span><b>${parentsInClass}</b> Parents</span><span><b>${teachersInClass}</b> Teachers</span></span>
  </button>`;
  const allStudents=principalClassStudents('__all'),allParents=principalParentsForClass('__all'),allTeachers=principalTeachersForClass('__all');
  return `<div class="principal-class-grid">${card('__all','All Classes',allStudents.length,allParents.length,allTeachers.length,true)}${classes.map(cls=>{
    const classStudents=principalClassStudents(cls),classParents=principalParentsForClass(cls),classTeachers=principalTeachersForClass(cls);
    return card(cls,cls,classStudents.length,classParents.length,classTeachers.length);
  }).join('')}</div>`;
}
function principalStudentGuardianView(){
  drawer=()=>drawPrincipalDirectory();
  return `<div class="principal-directory" id="principalStudentGuardianWorkspace">
    <div id="principalDirectoryBrowse">
      <div class="principal-directory-toolbar"><div><p class="eyebrow">STUDENT & GUARDIAN MANAGEMENT</p><h2>Class directory</h2><p class="muted">Select a class or section, then open any card to see the full record.</p></div><div class="principal-directory-actions"><button class="btn" id="addStudent">Add student</button><button class="btn alt" id="addParent">Add parent / guardian</button></div></div>
      <div id="principalDirectoryClassCards"></div>
    </div>
    <section class="card principal-directory-panel">
      <div id="principalDirectoryTop"></div>
      <div class="principal-directory-filters"><label class="principal-search-field"><span>Search selected class</span><input id="principalDirectorySearch" type="search" value="${esc(pdir.query)}" placeholder="Search name, admission number, subject or phone…"></label><label class="principal-status-field"><span id="principalDirectoryFilterLabel">Filter</span><select id="principalDirectoryStatus"></select></label></div>
      <div id="principalStudentGuardianContent"></div>
    </section>
    <dialog id="recordDialog" aria-labelledby="recordDialogTitle">
      <form id="addStu" data-edit="">
        <div class="dialog-head"><div><p class="eyebrow">Student details</p><h2 id="recordDialogTitle">Add student</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
        <label class="record-field">Student name<input name="name" required maxlength="120"></label><label class="record-field">Class<input name="cls" placeholder="e.g. 4-A" required maxlength="30"></label><label class="record-field">Admission number<input name="admissionNo" required maxlength="30"></label><label class="record-field">Enrollment date<input name="enrolled" type="date" value="${today}" required></label><label class="record-field">Roll number<input name="roll" type="number" min="1" required></label><label class="record-field">Parent / guardian<input name="guardian" required maxlength="120"></label><label class="record-field">Relationship<input name="relationship" required maxlength="40"></label><label class="record-field">Guardian phone<input name="phone" required pattern="[0-9]{10}" title="Enter a 10-digit number"></label><label class="record-field">Annual fee<input name="fee" type="number" min="0" required></label><label class="record-field">Status<select name="status">${opts(['Active','Inactive','Graduated'],'Active')}</select></label>
        <div class="dialog-actions"><button class="btn" id="saveBtn">Add student</button><button type="button" class="btn alt" id="cancel">Cancel</button></div>
      </form>
      <form id="parentAddForm" hidden>
        <div class="dialog-head"><div><p class="eyebrow">Parent / guardian details</p><h2 id="recordDialogTitleParent">Add parent / guardian</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
        <label class="record-field">Name<input name="name" required></label><label class="record-field">Email<input name="email" type="email" required></label><label class="record-field">Phone<input name="phone" required pattern="[0-9]{10}"></label><label class="record-field">Relationship<input name="relationship" required placeholder="e.g. Mother"></label><label class="record-field">Link children<select name="childIds" multiple size="5" required>${students.map(student=>`<option value="${student.id}">${esc(student.name)} · ${esc(student.cls)}</option>`).join('')}</select></label>
        <div class="dialog-actions"><button class="btn" id="saveBtn">Create profile</button><button type="button" class="btn alt" id="cancel">Cancel</button></div>
      </form>
    </dialog>
  </div>`;
}

// ---------- students ----------
function studentsView(){
  drawer = () => {
    const t = $q(), c = $('#fc').value, status = $('#fstatus').value;
    const r = students.filter(s=>(!c||s.cls===c)&&(!status||s.status===status)&&(s.name+s.cls+s.phone+s.admissionNo+s.studentCode+s.guardian).toLowerCase().includes(t));
    $('#tbl').innerHTML = r.length ? `<div class="table-wrap"><table><tr><th>Student</th><th>Student ID / admission / roll</th><th>Class</th><th>Parent / guardian</th><th>Status</th><th>Documents</th><th>Actions</th></tr>
      ${r.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.studentCode)} · ${esc(s.admissionNo)} / ${esc(s.roll)}</td><td>${esc(s.cls)}</td><td>${esc(s.guardian)} · ${esc(s.relationship)}</td><td><span class="tag ${s.status==='Active'?'p':'a'}">${esc(s.status)}</span></td><td>${s.documents.filter(d=>d.status!=='Verified').length} to verify</td>
      <td><button class="btn sm alt" data-sview="${s.id}">Details</button><button class="btn sm alt" data-sedit="${s.id}">Edit</button><button class="btn sm" data-promote="${s.id}">Promote</button><button class="btn sm alt" data-del="${s.id}">Delete</button></td></tr>`).join('')}</table></div>`
      : '<div class="empty">No students match your search.</div>';
  };
  return `<div class="bar"><input id="q" type="search" placeholder="Search students, admission no. or guardian…"><select id="fc">${clsOpts()}</select><select id="fstatus"><option value="">All statuses</option>${opts(['Active','Inactive','Graduated'])}</select><button class="btn" id="addStudent">Add student</button></div>
  <div class="card"><p class="muted">Enrollment, guardians, academic history and submitted documents are available in each student profile.</p></div>
  <dialog id="recordDialog" aria-labelledby="recordDialogTitle"><form id="addStu" data-edit="">
    <div class="dialog-head"><div><p class="eyebrow">Student details</p><h2 id="recordDialogTitle">Add student</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
    <label class="record-field">Student name<input name="name" required maxlength="120"></label>
    <label class="record-field">Class<input name="cls" placeholder="e.g. 4-A" required maxlength="30"></label>
    <label class="record-field">Admission number<input name="admissionNo" required maxlength="30"></label>
    <label class="record-field">Enrollment date<input name="enrolled" type="date" value="${today}" required></label>
    <label class="record-field">Roll number<input name="roll" type="number" min="1" required></label>
    <label class="record-field">Parent / guardian<input name="guardian" required maxlength="120"></label>
    <label class="record-field">Relationship<input name="relationship" required maxlength="40"></label>
    <label class="record-field">Guardian phone<input name="phone" required pattern="[0-9]{10}" title="Enter a 10-digit number"></label>
    <label class="record-field">Annual fee<input name="fee" type="number" min="0" required></label>
    <label class="record-field">Status<select name="status">${opts(['Active','Inactive','Graduated'],'Active')}</select></label>
    <div class="dialog-actions"><button class="btn" id="saveBtn">Add student</button><button type="button" class="btn alt" id="cancel">Cancel</button></div>
  </form></dialog><dialog id="studentDetailDialog" class="simple-dialog"><div id="studentProfileDetail"></div><button class="btn alt" type="button" id="closeStudentDetails">Close</button></dialog><div id="tbl"></div>`;
}
const clsOpts = () => '<option value="">All classes</option>'+opts([...new Set(students.map(s=>s.cls))].sort());

// ---------- attendance ----------
function attendanceView(){
  const principal=state.panel==='principal';
  if(!principal)return `<div class="card"><h2>Attendance</h2><p class="muted">Student attendance is marked by teachers separately for each timetable period. Open the Principal attendance report to review period-wise records.</p></div>`;
  const records=periodAttendance.filter(row=>row.date===today).sort((a,b)=>a.class.localeCompare(b.class)||String(a.period).localeCompare(String(b.period)));
  const classes=[...new Set([...students.map(student=>student.cls),...records.map(row=>row.class)])].sort();
  const selectedClass=['__none','__all'].includes(pattClass)?'':pattClass;
  const visible=records.filter(row=>!selectedClass||row.class===selectedClass);
  const rows=visible.flatMap(record=>students.filter(student=>student.cls===record.class).map(student=>({record,student,status:record.statuses?.[student.id]})).filter(item=>['P','A','L','E'].includes(item.status)));
  const present=rows.filter(row=>row.status==='P'||row.status==='L').length,absent=rows.filter(row=>row.status==='A').length,excused=rows.filter(row=>row.status==='E').length;
  drawer=()=>{
    if(!$('#tbl'))return;
    const q=$q(),cls=selectedClass;
    const list=periodAttendance.filter(row=>!cls||row.class===cls).map(row=>({...row,legacy:false}));
    Object.entries(attendance||{}).forEach(([date,day])=>Object.entries(day||{}).forEach(([studentId,status])=>{const student=students.find(item=>Number(item.id)===Number(studentId));if(student&&['P','A','L','E'].includes(status)&&!periodAttendance.some(row=>row.date===date&&row.statuses&&row.statuses[studentId]))list.push({id:`legacy-${date}-${studentId}`,date,class:student.cls,period:'Daily historical',subject:'Historical record',teacher:'Seeded demo data',statuses:{[studentId]:status},legacy:true});}));
    const day=$('#attDate')?.value||'';
    if(day)list.splice(0,list.length,...list.filter(row=>row.date===day));
    list.sort((a,b)=>b.date.localeCompare(a.date)||a.class.localeCompare(b.class)||String(a.period).localeCompare(String(b.period)));
    const filtered=list.flatMap(record=>students.filter(student=>student.cls===record.class&&(student.name+student.cls).toLowerCase().includes(q)&&(!record.legacy||String(record.id).endsWith(`-${student.id}`))).map(student=>({record,student,status:record.statuses?.[student.id]})).filter(item=>['P','A','L','E'].includes(item.status)));
    $('#tbl').innerHTML=`<p class="muted">${filtered.length} student attendance entries · Principal can correct submitted period records. Historical demo entries are retained as read-only.</p><div class="table-wrap"><table><tr><th>Date</th><th>Class</th><th>Period</th><th>Subject</th><th>Teacher</th><th>Student</th><th>Status / correction</th></tr>${filtered.map(({record,student,status})=>`<tr><td>${esc(record.date)}</td><td>${esc(record.class)}</td><td>${esc(record.period)}</td><td>${esc(record.subject)}</td><td>${esc(record.teacher)}</td><td>${esc(student.name)}</td><td>${record.legacy?`<span class="tag ${status==='P'||status==='L'?'p':'a'}">${esc(({P:'Present',A:'Absent',L:'Late',E:'Excused'})[status])}</span>`:`<select data-att-correction="${esc(record.id)}:${student.id}">${['P','A','L','E'].map(value=>`<option value="${value}" ${status===value?'selected':''}>${({P:'Present',A:'Absent',L:'Late',E:'Excused'})[value]}</option>`).join('')}</select>`}</td></tr>`).join('')||'<tr><td colspan="7">No attendance records have been submitted yet.</td></tr>'}</table></div>`;
  };
  return `<div class="grid"><div class="card stat"><b>${present}</b><span>Present / late periods today</span></div><div class="card stat"><b>${absent}</b><span>Absent periods today</span></div><div class="card stat"><b>${excused}</b><span>Excused periods today</span></div><div class="card stat"><b>${visible.length}</b><span>Periods submitted today</span></div></div>
    <div data-ptab="Period records">${principalAttendanceClassCards()}</div>
    <div class="card" data-ptab="Period records"><div class="bar"><h2>Period-wise student attendance</h2><button class="btn alt" id="exportAttendance">Export attendance report</button></div><p class="muted">Teachers submit attendance for each class period. Use the status selector to make a Principal correction; every change is saved to the shared record.</p>${pattClass==='__none'?'<div class="principal-directory-empty"><span>⌖</span><h3>Select a class to see its attendance</h3><p>Choose one class card above.</p></div>':`<h3>${esc(selectedClass?`Class ${selectedClass}`:'All Classes')}</h3><div class="bar"><input id="q" type="search" placeholder="Search students in this class…"><label class="inline-control">Date<input id="attDate" type="date" value="${esc(pattDate)}"></label></div><div id="tbl"></div>`}</div>
    <div class="card" data-ptab="Period records"><label class="inline-control"><input id="lowAttendanceSwitch" type="checkbox" ${lowAttendanceAlertsEnabled?'checked':''}> Enable low-attendance notifications</label><p class="muted">Attendance percentage is calculated from submitted period records.</p></div>`;
}

// ---------- payments ----------
function paymentsView(){
  drawer = () => {
    const t = $q(), visible=state.panel==='parent'?[parentCurrentChild()].filter(Boolean):students, ids=visible.map(s=>Number(s.id));
    const r = visible.filter(s=>(s.name+s.cls).toLowerCase().includes(t));
    const rc = pays.filter(x=>ids.includes(Number(x.sid))).filter(x=>{const s=visible.find(z=>Number(z.id)===Number(x.sid)); return (x.rcpt+x.mode+(s?s.name:'')).toLowerCase().includes(t);});
    $('#tbl').innerHTML = `<table><tr><th>Student</th><th>Class</th><th>Total fee</th><th>Paid</th><th>Due</th></tr>${r.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${inr(s.fee)}</td><td>${inr(s.paid)}</td><td>${inr(s.fee-s.paid)}</td></tr>`).join('')||'<tr><td colspan="5">No linked child fee details.</td></tr>'}</table>
    <br><h2>Receipts</h2><br>${rc.length?`<table><tr><th>Receipt</th><th>Student</th><th>Amount</th><th>Mode</th><th>Date</th><th></th></tr>${rc.slice().reverse().map(x=>{const s=visible.find(z=>z.id===x.sid);return `<tr><td>${x.rcpt}</td><td>${s?esc(s.name):'Removed student'}</td><td>${inr(x.amt)}</td><td>${x.mode}</td><td>${x.date}</td><td>${state.panel==='parent'?'':`<button class="btn sm bad" data-cancel="${x.id}">Cancel</button>`}</td></tr>`}).join('')}</table>`:'<div class="empty">No receipts found.</div>'}`;
  };
  return `<div class="bar"><input id="q" type="search" placeholder="Search students, receipts, payment mode…">${state.panel==='parent'?'':'<button class="btn" id="addPayment">Record payment</button>'}</div>
  ${state.panel==='parent'?'':`<dialog id="recordDialog" aria-labelledby="recordDialogTitle"><form id="pay">
    <div class="dialog-head"><div><p class="eyebrow">Payment details</p><h2 id="recordDialogTitle">Record payment</h2></div><button type="button" class="btn alt" id="closeRecordDialog" aria-label="Close dialog">×</button></div>
    <label class="record-field">Student<select name="id" required>${students.map(s=>`<option value="${s.id}">${esc(s.name)} (${esc(s.cls)}) · due ${inr(s.fee-s.paid)}</option>`).join('')}</select></label>
    <label class="record-field">Amount<input name="amt" type="number" min="1" placeholder="Amount" required></label>
    <label class="record-field">Payment mode<select name="mode">${opts(['Cash','UPI','Cheque','Bank'])}</select></label>
    <div class="dialog-actions"><button class="btn" id="saveBtn">Record payment</button><button type="button" class="btn alt" id="cancel">Cancel</button></div>
  </form></dialog>`}<div id="tbl"></div>`;
}

// ---------- events ----------
const resetForm = f => {
  if (!f) return;
  f.dataset.edit='';
  f.reset();
  const formNames = {
    rec:['Add record','Add record'],addStu:['Add student','Add student'],pay:['Record payment','Record payment'],
    parentAddForm:['Add parent / guardian','Create profile'],timetableForm:['Add subject slot','Add subject slot'],
    examForm:['Schedule exam','Schedule exam'],marksForm:['Enter assessment marks','Save marks'],
    bookForm:['Add library book','Add book'],loanForm:['Issue library book','Issue book'],
    reserveForm:['Reserve library book','Reserve book']
  };
  const [title, button] = formNames[f.id] || ['Record details','Save'];
  $('#recordDialogTitle').textContent=title;
  f.closest('dialog')?.querySelectorAll('form').forEach(form=>form.hidden=form!==f);
  const saveButton = f.querySelector('#saveBtn');
  if (saveButton) saveButton.textContent=button;
};
function fillForm(f, vals){
  Object.entries(vals).forEach(([k,v])=>{
    const field = f.elements.namedItem(k);
    if (field) field.value=v;
  });
  $('#recordDialogTitle').textContent=f.id==='rec'?'Edit record':'Edit student';
  f.dataset.edit = vals.id;
  f.closest('dialog')?.querySelectorAll('form').forEach(form=>form.hidden=form!==f);
  f.querySelector('#saveBtn').textContent='Save changes';
  f.querySelector('#cancel').hidden=false;
  $('#recordDialog').showModal();
}

function updateTeacherAttendanceProgress(form){
  const inputs=[...form.querySelectorAll('input[name^="student-"]')];
  const marked=inputs.filter(input=>['P','A','L','E'].includes(input.value)).length;
  const count=form.querySelector('#attendanceMarkedCount'),pending=form.querySelector('#attendancePendingCount');
  if(count)count.textContent=marked;
  if(pending)pending.textContent=`${inputs.length-marked} pending`;
}

document.addEventListener('click', e => {
  const quickMark=e.target.closest('[data-mark-student]');
  if(quickMark){
    const form=quickMark.closest('#teacherAttendanceForm');
    if(!form)return;
    const studentId=quickMark.dataset.markStudent,status=quickMark.dataset.markStatus;
    const hidden=form.querySelector(`[name="student-${studentId}"]`);
    if(!hidden||!['P','A','L','E'].includes(status))return;
    hidden.value=status;
    form.querySelectorAll(`[data-mark-student="${studentId}"]`).forEach(button=>{
      const active=button.dataset.markStatus===status;
      button.classList.toggle('selected',active);
      button.classList.toggle('present',active&&status==='P');
      button.classList.toggle('absent',active&&status==='A');
      button.classList.toggle('late',active&&status==='L');
      button.classList.toggle('excused',active&&status==='E');
      button.setAttribute('aria-pressed',active?'true':'false');
    });
    updateTeacherAttendanceProgress(form);
    return;
  }
  if(e.target.closest('#markAllPresent')){
    const form=e.target.closest('#teacherAttendanceForm');
    if(!form)return;
    form.querySelectorAll('input[name^="student-"]').forEach(input=>{
      input.value='P';
      form.querySelectorAll(`[data-mark-student="${input.name.slice(8)}"]`).forEach(button=>{
        const active=button.dataset.markStatus==='P';
        button.classList.toggle('selected',active);button.classList.toggle('present',active);
        button.classList.remove('absent','late','excused');button.setAttribute('aria-pressed',active?'true':'false');
      });
    });
    updateTeacherAttendanceProgress(form);
    return;
  }
  const t = e.target.closest('button,a,input,select') || e.target, P = state.panel, m = state.mod;
  if(state.panel==='principal'&&principalUiClick(t))return;
  if(state.panel==='teacher'&&teacherUiClick(t))return;
  if(state.panel==='hr'&&hrUiClick(t))return;
  if(state.panel==='accountant'&&feeUiClick(t))return;
  if(t.dataset.parentaccount){
    const parent=parents.find(item=>Number(item.id)===Number(t.dataset.parentaccount));
    if(parent){parent.portalEnabled=!parent.portalEnabled;save();drawer&&drawer();toast(`Parent portal ${parent.portalEnabled?'enabled':'disabled'} for ${parent.name}`);}
    return;
  }
  if(t.dataset.parentcreate){
    const name=String(t.dataset.parentcreate).trim();
    const linked=students.filter(student=>String(student.guardian||'').trim().toLowerCase()===name.toLowerCase());
    if(!name||!linked.length){toast('No linked student records were found for this guardian.');return;}
    const parent={id:Date.now(),name,email:'',phone:linked[0].phone||'',relationship:linked[0].relationship||'Parent / guardian',childIds:linked.map(student=>Number(student.id)),portalEnabled:false};
    parents.push(parent);linked.forEach(student=>{student.parentId=parent.id;});if(pdir.view)pdir.view.id=String(parent.id);save();drawer&&drawer();toast(`Guardian profile created for ${name}`);return;
  }
  if (t.closest('[data-page]')) return;
  const nav = t.closest('[data-m]');
  if (nav){ pendingQ = nav.dataset.q || ''; $('#gs').value=''; $('#gsr').classList.remove('on'); pdir.view=null; principalAppOpen=null; goTo(P, nav.dataset.m); return; }
  if(t.dataset.acctTab){
    accountantUiState[t.dataset.acctTab]=t.dataset.acctValue;
    store.set('accountantUiState',accountantUiState);render();return;
  }
  if(t.dataset.acctClass!==undefined){
    store.set('accountantDashboardClass',t.dataset.acctClass);render();return;
  }
  if(t.dataset.acctReceipt){
    const payment=pays.find(item=>Number(item.id)===Number(t.dataset.acctReceipt));
    const student=payment&&accountantStudent(payment.sid);
    if(payment&&student)downloadCSV(`${payment.rcpt||'fee-receipt'}.csv`,[['EduNext School · Fee receipt'],['Receipt',payment.rcpt],['Student',student.name],['Student ID',student.admissionNo],['Class',student.cls],['Amount',inr(payment.amt)],['Method',payment.mode],['Reference',payment.reference||'—'],['Date',payment.date],['Bill',payment.billId||'Opening balance']]);
  }
  if(t.dataset.acctBillPrint){
    const bill=accountantState.bills.find(item=>item.id===t.dataset.acctBillPrint),student=bill&&accountantStudent(bill.studentId);
    if(bill&&student)downloadCSV(`${bill.id}.csv`,[['EduNext School · Fee bill'],['Bill',bill.id],['Student',student.name],['Student ID',student.admissionNo],['Class',student.cls],['Academic year',bill.academicYear],['Amount',inr(bill.amount)],['Paid',inr(bill.paidAmount)],['Balance',inr(accountantBillBalance(bill))],['Due date',bill.dueDate],['Status',bill.status]]);
  }
  if(t.dataset.acctReminder){
    const student=accountantStudent(t.dataset.acctReminder);
    if(!student){toast('Student record could not be found.');return;}
    accountantState.reminderHistory.push({id:Date.now(),studentId:Number(student.id),date:today,message:`Fee balance reminder recorded for ${student.name}.`});
    accountantSaveActivity(`Fee reminder recorded for ${student.name}`);render();toast('Demo reminder recorded');return;
  }
  if(t.dataset.acctConcession){
    const [requestId,status]=t.dataset.acctConcession.split(':');
    const request=feeRequests.find(item=>Number(item.id)===Number(requestId));
    const student=request&&accountantStudent(request.studentId);
    if(!request||request.status!=='Pending'){toast('This request is no longer pending.');return;}
    if(status==='Approved'&&(!student||Number(request.amount)>Math.max(0,Number(student.fee)-Number(student.paid)))){
      toast('The requested amount exceeds the student’s remaining fee balance.');return;
    }
    request.status=status;request.approvedBy='Rakesh Mehta';request.approvalDate=today;
    if(status==='Approved'&&student){
      student.fee=Math.max(student.paid,Number(student.fee)-Number(request.amount));
      const allocation=accountantState.allocations.find(item=>Number(item.studentId)===Number(student.id));
      if(allocation){allocation.amount=student.fee;allocation.concession=Number(allocation.concession||0)+Number(request.amount);allocation.date=today;}
      let discount=Number(request.amount);
      accountantState.bills.filter(item=>Number(item.studentId)===Number(student.id)).sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt))).forEach(bill=>{
        const reducible=accountantBillBalance(bill),reduction=Math.min(discount,reducible);
        bill.amount=Math.max(Number(bill.paidAmount||0),Number(bill.amount||0)-reduction);
        discount-=reduction;
        bill.status=accountantBillBalance(bill)===0?'Paid':Number(bill.paidAmount||0)?'Partially Paid':'Pending';
      });
    }
    accountantSaveActivity(`${request.type} request ${status.toLowerCase()} for ${student?.name||'student'}`);render();toast(`${request.type} request ${status.toLowerCase()}`);return;
  }
  if(t.dataset.acctRefund){
    const [requestId,status]=t.dataset.acctRefund.split(':');
    const request=feeRequests.find(item=>Number(item.id)===Number(requestId));
    const student=request&&accountantStudent(request.studentId);
    if(!request||request.type!=='Refund'||request.status!=='Pending'){toast('This refund request is no longer pending.');return;}
    if(status==='Approved'&&(!student||Number(request.amount)>Number(student.paid||0))){toast('The requested refund exceeds the student’s recorded payments.');return;}
    Object.assign(request,{status,approvedBy:'Rakesh Mehta',approvalDate:today});
    accountantSaveActivity(`Refund request ${status.toLowerCase()} for ${student?.name||'student'}`);render();toast(`Refund ${status.toLowerCase()}`);return;
  }
  if(t.dataset.acctRefundPaid){
    const request=feeRequests.find(item=>Number(item.id)===Number(t.dataset.acctRefundPaid)),student=request&&accountantStudent(request.studentId);
    if(!request||request.type!=='Refund'||request.status!=='Approved'||!student){toast('Approve the refund request before recording it.');return;}
    const amount=Number(request.amount);
    if(amount>Number(student.paid||0)){toast('The refund exceeds the student’s current recorded payments.');return;}
    student.paid-=amount;request.status='Paid';request.paidAt=today;
    const refundId=Date.now();
    pays.push({id:refundId,paymentId:refundId,sid:Number(student.id),studentId:Number(student.id),amt:-amount,mode:'Refund',date:today,reference:String(request.id),rcpt:`RF-${String(request.id)}`,status:'Refunded'});
    let remaining=amount;
    accountantState.bills.filter(bill=>Number(bill.studentId)===Number(student.id)).slice().reverse().forEach(bill=>{
      const reduction=Math.min(remaining,Number(bill.paidAmount||0));
      bill.paidAmount-=reduction;remaining-=reduction;
      bill.status=accountantBillBalance(bill)===0?'Paid':Number(bill.paidAmount)?'Partially Paid':'Pending';
    });
    accountantState.journals.push({id:`JRN-${refundId}`,date:today,reference:`RF-${request.id}`,description:`Fee refund · ${student.name}`,debitAccount:'Tuition income',creditAccount:'Bank',amount,status:'Posted'});
    accountantSaveActivity(`Refund recorded for ${student.name}`);render();toast('Refund recorded');return;
  }
  if(t.dataset.acctBankMatch){
    const transaction=accountantState.bankTransactions.find(item=>String(item.id)===String(t.dataset.acctBankMatch));
    if(!transaction){toast('Bank transaction could not be found.');return;}
    const selector=[...$('#view').querySelectorAll('[data-accountant-bank-link]')].find(item=>item.dataset.accountantBankLink===String(transaction.id));
    const payment=selector?.value?pays.find(item=>Number(item.id)===Number(selector.value)):null;
    if(!payment){
      transaction.status='Reviewed';accountantState.reconciliationHistory.unshift({date:today,bankId:transaction.id,paymentId:'',action:'Reviewed without payment link'});
    }else if(Number(payment.amt)!==Number(transaction.amount)){
      transaction.status='Amount mismatch';accountantState.reconciliationHistory.unshift({date:today,bankId:transaction.id,paymentId:payment.paymentId||payment.id,action:'Amount mismatch · requires review'});
    }else if(accountantState.bankTransactions.some(item=>item.id!==transaction.id&&Number(item.linkedPaymentId)===Number(payment.id)&&item.status==='Reconciled')){
      transaction.status='Duplicate';accountantState.reconciliationHistory.unshift({date:today,bankId:transaction.id,paymentId:payment.paymentId||payment.id,action:'Possible duplicate payment match'});
    }else{
      transaction.linkedPaymentId=payment.id;transaction.status='Reconciled';
      accountantState.reconciliationHistory.unshift({date:today,bankId:transaction.id,paymentId:payment.paymentId||payment.id,action:'Matched and reconciled'});
    }
    accountantSaveActivity(`Bank transaction ${transaction.id} reviewed`);render();toast(transaction.status==='Reconciled'?'Transaction reconciled':`Transaction marked ${transaction.status.toLowerCase()}`);return;
  }
  if(t.dataset.acctExpense){
    const [expenseId,status]=t.dataset.acctExpense.split(':');
    const expense=accountantState.expenses.find(item=>String(item.id)===expenseId);
    if(!expense||expense.status!=='Pending'){toast('This expense request is no longer pending.');return;}
    Object.assign(expense,{status,approvedBy:'Rakesh Mehta',approvalDate:today,approvalRemarks:status==='Approved'?'Approved in the demo workflow':'Declined in the demo workflow'});
    accountantSaveActivity(`Expense ${expense.id} ${status.toLowerCase()}`);render();toast(`Expense ${status.toLowerCase()}`);return;
  }
  if(t.dataset.acctExpensePaid){
    const expense=accountantState.expenses.find(item=>String(item.id)===String(t.dataset.acctExpensePaid));
    if(!expense||expense.status!=='Approved'){toast('Approve the expense request before recording payment.');return;}
    Object.assign(expense,{status:'Paid',paidAt:today,paidBy:'Rakesh Mehta'});
    const expenseAccount=`${expense.category} expense`;
    accountantEnsureAccount(expenseAccount,'Expense');
    accountantState.journals.push({id:`JRN-${Date.now()}`,date:today,reference:expense.id,description:expense.description,debitAccount:`${expense.category} expense`,creditAccount:expense.method==='Cash'?'Cash':'Bank',amount:Number(expense.amount),status:'Posted'});
    accountantSaveActivity(`Expense payment recorded for ${expense.recipient}`);render();toast('Expense payment recorded');return;
  }
  if(t.dataset.acctSalaryApprove){
    const payment=salaryPayments.find(item=>item.paymentId===t.dataset.acctSalaryApprove);
    if(!payment||payment.status!=='Pending'){toast('Salary payment is no longer awaiting approval.');return;}
    Object.assign(payment,{status:'Approved',approvedBy:'Rakesh Mehta',approvalDate:today});
    accountantSaveActivity(`Salary payment ${payment.paymentId} approved`);render();toast('Salary payment approved');return;
  }
  if(t.dataset.acctVendor){
    const [invoiceId,status]=t.dataset.acctVendor.split(':');
    const invoice=accountantState.vendorInvoices.find(item=>item.id===invoiceId);
    if(!invoice||invoice.status!=='Pending'){toast('Vendor invoice is no longer pending.');return;}
    Object.assign(invoice,{status,approvedBy:'Rakesh Mehta',approvalDate:today});
    accountantSaveActivity(`Vendor invoice ${invoice.id} ${status.toLowerCase()}`);render();toast(`Vendor invoice ${status.toLowerCase()}`);return;
  }
  if(t.dataset.acctVendorPaid){
    const invoice=accountantState.vendorInvoices.find(item=>item.id===t.dataset.acctVendorPaid);
    if(!invoice||invoice.status!=='Approved'){toast('Approve the vendor invoice before recording payment.');return;}
    invoice.status='Paid';invoice.paidAt=today;
    accountantEnsureAccount('Vendor expenses','Expense');
    accountantState.journals.push({id:`JRN-${Date.now()}`,date:today,reference:invoice.id,description:invoice.description,debitAccount:'Vendor expenses',creditAccount:'Bank',amount:Number(invoice.amount),status:'Posted'});
    accountantSaveActivity(`Vendor invoice ${invoice.id} paid`);render();toast('Vendor payment recorded');return;
  }
  if(t.dataset.acctTaxStatus){
    const record=accountantState.taxRecords.find(item=>item.id===t.dataset.acctTaxStatus);
    if(!record)return;
    record.status='Reviewed';record.reviewedBy='Rakesh Mehta';record.reviewedAt=today;
    accountantSaveActivity(`${record.type} record ${record.reference} reviewed`);render();toast('Tax record marked reviewed');return;
  }
  if(t.dataset.acctCompliance){
    const [id,status]=t.dataset.acctCompliance.split(':');
    const item=accountantState.compliance.find(record=>record.id===id);
    if(!item)return;
    Object.assign(item,{status,updatedBy:'Rakesh Mehta',updatedAt:today});
    accountantSaveActivity(`Compliance item ${item.name} marked ${status.toLowerCase()}`);render();toast(`Compliance item ${status.toLowerCase()}`);return;
  }
  if(t.dataset.acctVoucher){
    const expense=accountantState.expenses.find(item=>item.id===t.dataset.acctVoucher);
    if(expense)downloadCSV(`${expense.id}-voucher.csv`,[['EduNext School · Payment voucher'],['Voucher',expense.id],['Recipient',expense.recipient],['Purpose',expense.description],['Category',expense.category],['Amount',inr(expense.amount)],['Method',expense.method],['Date',expense.paidAt],['Approved by',expense.approvedBy]]);
  }
  if(t.dataset.acctSalaryVoucher){
    const payment=salaryPayments.find(item=>item.paymentId===t.dataset.acctSalaryVoucher);
    if(payment)downloadCSV(`${payment.paymentId}-voucher.csv`,[['EduNext School · Salary payment voucher'],['Payment ID',payment.paymentId],['Employee',employees.find(employee=>employee.id===payment.employeeId)?.name||payment.employeeId],['Payroll period',payrollRuns.find(run=>run.id===payment.payrollId)?.period||'—'],['Amount',inr(payment.amount)],['Payment date',payment.date||payment.paidAt||'—'],['Method',payment.mode||'Bank transfer'],['Approved by',payment.approvedBy||'—']]);
  }
  if(t.id==='accountantReportExport')accountantExportVisible('financial-report.csv');
  if(t.id==='accountantReportPrint')window.print();
  if(t.id==='accountantDuesExport')accountantExportVisible('fee-dues.csv');
  if(t.id==='accountantBankExport')accountantExportVisible('bank-reconciliation.csv');
  if(t.id==='accountantExpenseExport')accountantExportVisible('expense-payment-history.csv');
  if(t.id==='accountantAccountingExport')accountantExportVisible('financial-ledger.csv');
  if(t.id==='accountantPayrollExport')accountantExportVisible('payroll-coordination.csv');
  if(t.dataset.teacherClose){$('#'+t.dataset.teacherClose)?.close();return;}
  const openTeacherForm=(dialogId,formId)=>{
    const dialog=$('#'+dialogId),form=formId?$('#'+formId):null;
    if(form){form.reset();dialog.querySelectorAll('form').forEach(item=>item.hidden=item!==form);}
    dialog?.showModal();
  };
  if(t.id==='addTeacherNote')openTeacherForm('teacherNoteDialog');
  if(t.id==='addTeacherLesson')openTeacherForm('teacherLessonDialog');
  if(t.id==='addTeacherAssignment'){openTeacherForm('teacherWorkDialog','teacherAssignmentForm');$('#teacherWorkTitle').textContent='Add assignment';}
  if(t.id==='addTeacherMaterial'){openTeacherForm('teacherWorkDialog','teacherMaterialForm');$('#teacherWorkTitle').textContent='Share learning material';}
  if(t.id==='addTeacherAssessment')openTeacherForm('teacherAssessmentDialog');
  if(t.id==='addTeacherQuestion')openTeacherForm('teacherQuestionDialog');
  if(t.id==='addTeacherMeeting')openTeacherForm('teacherMeetingDialog');
  if(t.id==='applyTeacherLeave')openTeacherForm('teacherLeaveDialog');
  if(t.id==='editTeacherProfile')openTeacherForm('teacherProfileDialog');
  if(t.id==='enterTeacherMarks'){
    const form=$('#teacherMarksForm');form.reset();form.elements.recordId.value='';$('#teacherMarksTitle').textContent='Enter assessment marks';
    const exam=$('#teacherMarksExam')?.selectedOptions[0],className=exams.find(x=>Number(x.id)===Number(exam?.value))?.class;
    if(className)updateTeacherMarkOptions(className);
    $('#teacherMarksDialog').showModal();
  }
  if(t.dataset.teacherStudent){
    const student=teacherAssignedStudents().find(s=>Number(s.id)===Number(t.dataset.teacherStudent));
    if(!student){toast('Student is not assigned to your classes.');return;}
    const results=studentPublishedResults(student.id).filter(r=>teacherCanTeach(student.cls,r.subject));
    const subjects=teacherSubjectsFor(student.cls);
    $('#teacherStudentDetail').innerHTML=`<h2>${esc(student.name)}</h2><p class="muted">${esc(student.admissionNo)} · Class ${esc(student.cls)} · Roll ${esc(student.roll)} · ${esc(student.status)}</p><p><b>Enrolled:</b> ${esc(student.enrolled||'—')} · <b>Attendance:</b> ${attendanceRecordCount(student.id)?attendanceRate(student.id)+'%':'No history'}</p><h3>Assigned subjects</h3><p>${subjects.map(esc).join(', ')||'No subject allocation.'}</p><h3>Academic history</h3>${historyTable(student)}<h3>Published results in your subjects</h3><div class="table-wrap"><table><tr><th>Assessment</th><th>Subject</th><th>Marks</th><th>Grade</th></tr>${results.map(r=>`<tr><td>${esc(r.assessment)}</td><td>${esc(r.subject)}</td><td>${r.marks} / ${r.max}</td><td>${gradeFor(r.marks/r.max*100)}</td></tr>`).join('')||'<tr><td colspan="4">No published results for your subjects.</td></tr>'}</table></div>`;
    $('#teacherStudentDialog').showModal();
  }
  if(t.dataset.teacherFeedback){
    const submission=studentSubmissions.find(s=>String(s.id)===String(t.dataset.teacherFeedback));
    const assignment=submission&&teacherAssignments.find(a=>String(a.id)===String(submission.assignmentId));
    const student=submission&&teacherAssignedStudents().find(s=>Number(s.id)===Number(submission.studentId));
    if(!submission||!assignment||!student||!teacherCanTeach(assignment.class,assignment.subject)){toast('Submission is outside your assigned classes.');return;}
    const form=$('#teacherFeedbackForm');form.reset();form.elements.submissionId.value=submission.id;form.elements.feedback.value=submission.feedback||'';
    form.elements.status.value=submission.status==='Needs revision'?'Needs revision':'Reviewed';
    $('#teacherFeedbackStudent').textContent=`${student.name} · ${assignment.title} · ${assignment.subject}`;
    $('#teacherFeedbackDialog').showModal();
  }
  if(t.dataset.editTeacherMark){
    const record=assessmentResults.find(r=>Number(r.id)===Number(t.dataset.editTeacherMark)),student=record&&teacherAssignedStudents().find(s=>Number(s.id)===Number(record.studentId));
    if(!record||record.enteredBy!==teacherName()||record.approved||!student||!teacherCanTeach(student.cls,record.subject)){toast('Only your unapproved marks can be edited.');return;}
    const form=$('#teacherMarksForm');form.reset();form.elements.recordId.value=record.id;form.elements.examId.value=record.examId;
    updateTeacherMarkOptions(exams.find(x=>Number(x.id)===Number(record.examId))?.class);
    form.elements.studentId.value=record.studentId;form.elements.subject.value=record.subject;form.elements.assessment.value=record.assessment;
    form.elements.marks.value=record.marks;form.elements.max.value=record.max;form.elements.teacherRemarks.value=record.teacherRemarks||'';
    $('#teacherMarksTitle').textContent='Edit assessment marks';$('#teacherMarksDialog').showModal();
  }
  if(t.dataset.submitTeacherMark){
    const record=assessmentResults.find(r=>Number(r.id)===Number(t.dataset.submitTeacherMark));
    if(!record||record.enteredBy!==teacherName()||record.approved){toast('This mark cannot be submitted for approval.');return;}
    record.submittedForApproval=true;
    const exam=exams.find(x=>Number(x.id)===Number(record.examId));if(exam&&!exam.published)exam.status='Marks pending';
    save();logActivity(`${record.subject} marks submitted to the Principal`);
    render();toast('Marks submitted for Principal approval');
  }
  if(t.dataset.bookMeeting){
    const meeting=teacherMeetings.find(x=>String(x.id)===String(t.dataset.bookMeeting)),parent=linkedParent(),studentId=Number(document.getElementById(`meetingChild-${String(t.dataset.bookMeeting)}`)?.value);
    const student=parentChildren().find(s=>Number(s.id)===studentId);
    if(!meeting||meeting.status!=='Available'||!parent?.portalEnabled||!student||student.cls!==meeting.class){toast('This meeting slot is no longer available for that child.');return;}
    Object.assign(meeting,{status:'Booked',studentId:student.id,parentId:parent.id,bookedAt:new Date().toISOString()});
    save();render();toast('Meeting slot booked');
  }
  if(t.dataset.editTeacherMeeting){
    const meeting=teacherMeetings.find(x=>String(x.id)===String(t.dataset.editTeacherMeeting));
    if(!meeting||meeting.status==='Available'){toast('Only booked meetings can have notes.');return;}
    const form=$('#teacherMeetingNotesForm');form.reset();form.elements.meetingId.value=meeting.id;
    form.elements.teacherNotes.value=meeting.teacherNotes||'';form.elements.followUp.value=meeting.followUp||'';
    $('#teacherMeetingNotesDialog').showModal();
  }
  if(t.dataset.teacherMeetingStatus){
    const [id,status]=t.dataset.teacherMeetingStatus.split(':'),meeting=teacherMeetings.find(x=>String(x.id)===id);
    if(!meeting||meeting.teacher!==teacherName()||meeting.status!=='Booked'){toast('Meeting status has changed.');return;}
    meeting.status=status;save();render();toast(`Meeting ${status.toLowerCase()}`);
  }
  if(t.dataset.teacherLessonComplete){
    const lesson=teacherLessons.find(x=>String(x.id)===String(t.dataset.teacherLessonComplete));
    if(!lesson||!teacherCanTeach(lesson.class,lesson.subject)){toast('Lesson is outside your assigned subjects.');return;}
    lesson.status='Completed';save();render();toast('Lesson marked completed');
  }
  if(t.dataset.hrTeacherLeave){
    const [id,status]=t.dataset.hrTeacherLeave.split(':'),leave=teacherLeaves.find(x=>String(x.id)===id);
    if(!leave||leave.status!=='Pending'){toast('Leave request is no longer pending.');return;}
    leave.status=status;leave.hrNote=status==='Approved'?'Approved by HR.':'Please contact HR for follow-up.';
    save();render();toast(`Leave request ${status.toLowerCase()}`);
  }
  if(t.dataset.employeeAttendance){
    const [employeeId,status]=t.dataset.employeeAttendance.split(':'),employee=employees.find(item=>item.id===employeeId);
    if(!employee||!['P','A','L','E'].includes(status)){toast('Choose a valid employee attendance record.');return;}
    (employeeAttendance[today]||={})[employee.id]=status;
    save();render();toast(`Attendance updated for ${employee.name}`);return;
  }
  if(t.dataset.onboardingComplete){
    const employee=employees.find(item=>item.id===t.dataset.onboardingComplete);
    if(!employee||employee.employmentStatus!=='Onboarding'){toast('This employee is not in onboarding.');return;}
    Object.assign(employee,{employmentStatus:'Active',accessEnabled:true,onboardingStatus:'Complete',activatedAt:today});
    save();logActivity(`Onboarding completed for ${employee.name}`);render();toast('Employee activated');
  }
  if(t.dataset.employeeSeparate){
    const employee=employees.find(item=>item.id===t.dataset.employeeSeparate);
    if(!employee||employee.employmentStatus!=='Active'){toast('Only active employees can be separated.');return;}
    if(!confirm(`Record separation for ${employee.name}? Demo access will be disabled.`))return;
    Object.assign(employee,{employmentStatus:'Separated',accessEnabled:false,exitDate:today});
    save();logActivity(`${employee.name} separated; portal access disabled`);render();toast('Employee separation recorded');
  }
  if(t.dataset.payrollFinalize){
    const run=payrollRuns.find(item=>item.id===t.dataset.payrollFinalize);
    if(!run||run.status!=='Draft'){toast('This payroll run is no longer a draft.');return;}
    const eligible=employees.filter(employee=>employee.employmentStatus==='Active'&&(run.employeeIds||[]).includes(employee.id));
    if(!eligible.length){toast('No active employees are included in this payroll run.');return;}
    const createdAt=new Date().toISOString();
    eligible.forEach((employee,index)=>{
      const paymentId=`SAL-${run.period.replace('-','')}-${employee.id}`;
      if(!salaryPayments.some(payment=>payment.paymentId===paymentId)){
        salaryPayments.push({id:`${run.id}-${index+1}`,paymentId,payrollId:run.id,employeeId:employee.id,amount:Number(employee.monthlySalary||0),date:today,mode:'Bank transfer',status:'Pending',createdAt});
      }
    });
    run.status='Finalized';run.finalizedAt=createdAt;run.employeeIds=eligible.map(employee=>employee.id);
    save();logActivity(`Payroll ${run.period} finalized for ${eligible.length} employees`);render();toast('Payroll finalized and sent to Accountant for payment');
  }

  if(t.dataset.salaryPaid){
    if(P!=='accountant'){toast('Only the Accountant can record salary payments.');return;}
    const payment=salaryPayments.find(item=>item.paymentId===t.dataset.salaryPaid);
    if(!payment||payment.status==='Paid'){toast('This salary payment is already processed.');return;}
    if(payment.status!=='Approved'){toast('Approve the salary request before recording payment.');return;}
    if(!confirm(`Confirm salary payment of ${inr(payment.amount)} to ${employees.find(e=>e.id===payment.employeeId)?.name||payment.employeeId}?`))return;
    payment.status='Paid';payment.paidAt=new Date().toISOString();payment.paidDate=today;
    accountantState.journals.push({id:`JRN-${Date.now()}`,date:today,reference:payment.paymentId,description:`Salary payment · ${employees.find(employee=>employee.id===payment.employeeId)?.name||payment.employeeId}`,debitAccount:'Salary expense',creditAccount:'Bank',amount:Number(payment.amount),status:'Posted'});
    save();logActivity(`Salary payment ${payment.paymentId} marked paid by Accountant`);render();toast('Salary payment recorded');
  }
  if(t.id==='hrAddOpening'){
    const title=prompt('Position title:');if(!title||!title.trim())return;
    const department=prompt('Department:','Academics')||'Academics';
    const type=prompt('Employment type:','Full-time')||'Full-time';
    hrJobOpenings.unshift({id:`JOB-${Date.now()}`,title:title.trim(),department:department.trim(),type:type.trim(),location:'Campus',description:'',status:'Open',createdAt:today});
    save();logActivity(`Recruitment position opened: ${title.trim()}`);render();toast('Position published to Careers');return;
  }
  if(t.dataset.hrOpeningToggle){
    const job=hrJobOpenings.find(item=>item.id===t.dataset.hrOpeningToggle);if(!job)return;
    job.status=job.status==='Open'?'Closed':'Open';save();render();toast(`Position ${job.status.toLowerCase()}`);return;
  }
  if(t.dataset.hrCandidateDetails){
    const candidate=recruitmentCandidates.find(item=>item.id===t.dataset.hrCandidateDetails);if(!candidate)return;
    alert([`Candidate: ${candidate.name}`,`Position: ${candidate.role}`,`Email: ${candidate.email||'Not provided'}`,`Phone: ${candidate.phone||'Not provided'}`,`Qualification: ${candidate.qualification||'Not provided'}`,`Experience: ${candidate.experience||'Not provided'}`,`Source: ${candidate.source}`,`Stage: ${candidate.stage}`,`Submitted: ${candidate.submittedAt||'Manually added'}`,`Cover note: ${candidate.coverLetter||'—'}`,`Resume: ${candidate.resumeName||'Not attached'}`].join('\n'));return;
  }
  if(t.dataset.hrCandidateResume){
    const candidate=recruitmentCandidates.find(item=>item.id===t.dataset.hrCandidateResume);if(!candidate?.resumeData)return;
    const link=document.createElement('a');link.href=candidate.resumeData;link.download=candidate.resumeName||`${candidate.name}-resume`;document.body.appendChild(link);link.click();link.remove();return;
  }
  if(t.id==='hrAddCandidate'){
    const name=prompt('Candidate full name:');if(name===null)return;
    const role=prompt('Position applied for:');if(!role)return;
    const source=prompt('Source (Website, Referral, Advertisement, Manual):','Manual')||'Manual';
    const email=prompt('Candidate email (optional):','')||'';
    const phone=prompt('Candidate phone (optional):','')||'';
    recruitmentCandidates.unshift({id:`CAN-${Date.now()}`,name:name.trim(),role:role.trim(),email:email.trim(),phone:phone.trim(),source,stage:'Applied',interviewDate:''});
    save();logActivity(`Applicant added: ${name.trim()}`);render();toast('Applicant added');
  }
  if(t.dataset.hrCandidateNext){
    const candidate=recruitmentCandidates.find(c=>c.id===t.dataset.hrCandidateNext),stages=['Applied','Screening','Interview','Selected','Offered','Hired','Rejected'];
    if(!candidate)return;candidate.stage=stages[Math.min(stages.indexOf(candidate.stage)+1,stages.length-1)];
    if(candidate.stage==='Hired'&&!candidate.employeeId){
      const employeeId=`EMP-${String(Date.now()).slice(-6)}`;
      const employee={id:employeeId,name:candidate.name,role:candidate.role,department:hrJobOpenings.find(job=>job.id===candidate.jobId)?.department||'Academics',email:candidate.email||'',phone:candidate.phone||'',qualification:candidate.qualification||'',experience:candidate.experience||'',monthlySalary:0,employmentStatus:'Onboarding',accessEnabled:false,onboardingStatus:'In progress',joinedOn:today,documents:[],recruitmentCandidateId:candidate.id};
      employees.unshift(employee);candidate.employeeId=employeeId;candidate.hiredAt=today;
    }
    save();logActivity(candidate.stage==='Hired'?`${candidate.name} moved to employee onboarding`:`${candidate.name} moved to ${candidate.stage}`);render();toast(candidate.stage==='Hired'?'Hired candidate added to HR onboarding':`Candidate moved to ${candidate.stage}`);
  }
  if(t.dataset.hrCandidateReject){
    const candidate=recruitmentCandidates.find(c=>c.id===t.dataset.hrCandidateReject);if(!candidate)return;
    if(!confirm(`Reject ${candidate.name}?`))return;candidate.stage='Rejected';save();render();toast('Candidate marked rejected');
  }
  if(t.id==='hrExportReports'){
    const departmentFilter=store.get('hrReportDepartmentFilter','All departments');
    const scoped=employees.filter(e=>departmentFilter==='All departments'||(e.department||'Other')===departmentFilter);
    const ids=new Set(scoped.map(e=>e.id));
    const period=store.get('hrReportPeriodFilter','Last 90 days');
    const days=period==='Last 30 days'?30:period==='Last 90 days'?90:period==='Last 12 months'?365:Infinity;
    const cutoff=Number.isFinite(days)?new Date(`${addDays(-days)}T00:00:00`):null;
    const inPeriod=value=>{if(!cutoff||!value)return true;const date=new Date(`${String(value).slice(0,10)}T00:00:00`);return !Number.isNaN(date.getTime())&&date>=cutoff;};
    const attendanceRows=Object.entries(employeeAttendance||{}).filter(([date])=>inPeriod(date));
    const marks=attendanceRows.flatMap(([,record])=>scoped.map(e=>record?.[e.id]).filter(v=>['P','L','A','E'].includes(v)));
    const attended=marks.filter(v=>v==='P'||v==='L').length;
    const leaves=teacherLeaves.filter(l=>{const id=l.employeeId||employees.find(e=>e.teacherId&&e.teacherId===l.teacherId)?.id;return (!id||ids.has(id))&&inPeriod(l.start||l.date);});
    const payments=salaryPayments.filter(p=>ids.has(p.employeeId));
    const exportRows=[['HR Report','Value'],['Department filter',departmentFilter],['Reporting period',period],['Total employees',scoped.length],['Active employees',scoped.filter(e=>e.employmentStatus==='Active').length],['Attendance rate',`${marks.length?Math.round(attended/marks.length*100):0}%`],['Attendance records',marks.length],['Leave applications',leaves.length],['Pending leave applications',leaves.filter(l=>l.status==='Pending').length],['Recruitment applicants',recruitmentCandidates.length],['Paid salary amount',payments.filter(p=>p.status==='Paid').reduce((sum,p)=>sum+Number(p.amount||0),0)],['Salary awaiting payment',payments.filter(p=>p.status!=='Paid').reduce((sum,p)=>sum+Number(p.amount||0),0)],['Monthly salary commitment',scoped.filter(e=>e.employmentStatus==='Active').reduce((sum,e)=>sum+Number(e.monthlySalary||0),0)]];
    downloadCSV('hr-aggregated-reports.csv',exportRows);
  }
  if(t.id==='hrAddEssRequest'){
    const employeeId=prompt(`Employee ID (${employees.map(e=>e.id).join(', ')}):`,employees.find(e=>e.employmentStatus==='Active')?.id||'');if(!employeeId)return;
    if(!employees.some(e=>e.id===employeeId)){toast('Choose an existing employee ID.');return;}
    const type=prompt('Request type (Profile update, Payslip copy, HR support):','HR support');if(!type)return;
    const details=prompt('Request details:');if(!details)return;
    hrSelfServiceRequests.unshift({id:`ESS-${Date.now()}`,employeeId,type,details,status:'Pending',date:today});
    save();render();toast('Employee request added');
  }
  if(t.dataset.hrEssComplete){
    const request=hrSelfServiceRequests.find(r=>r.id===t.dataset.hrEssComplete);if(!request)return;
    request.status='Completed';save();render();toast('Request marked completed');
  }
  if(t.id==='hrAddAppraisal'){
    const employeeId=prompt(`Employee ID (${employees.map(e=>e.id).join(', ')}):`,employees.find(e=>e.employmentStatus==='Active')?.id||'');if(!employeeId)return;
    if(!employees.some(e=>e.id===employeeId)){toast('Choose an existing employee ID.');return;}
    const rating=prompt('Appraisal rating (e.g. 4/5):','4/5');if(!rating)return;
    const feedback=prompt('Appraisal feedback:','Performance review pending');if(feedback===null)return;
    hrAppraisals.unshift({id:`APR-${Date.now()}`,employeeId,cycle:'2026 Annual Review',rating,feedback,status:'Manager review'});
    save();render();toast('Appraisal added');
  }
  if(t.dataset.hrAppraisalComplete){
    const appraisal=hrAppraisals.find(a=>a.id===t.dataset.hrAppraisalComplete);if(!appraisal)return;
    appraisal.status='Completed';save();render();toast('Appraisal completed');
  }
  if(t.id==='hrAddEngagement'){
    const employeeId=prompt(`Employee ID (${employees.map(e=>e.id).join(', ')}):`,employees.find(e=>e.employmentStatus==='Active')?.id||'');if(!employeeId)return;
    if(!employees.some(e=>e.id===employeeId)){toast('Choose an existing employee ID.');return;}
    const type=prompt('Type (Feedback, Grievance, Event, Recognition, Survey):','Feedback');if(!type)return;
    const subject=prompt('Subject:');if(!subject)return;
    const details=prompt('Details:','');if(details===null)return;
    hrEngagement.unshift({id:`WEL-${Date.now()}`,employeeId,type,subject,details,status:'Open',date:today});
    save();render();toast('Welfare item added');
  }
  if(t.dataset.hrEngagementResolve){
    const item=hrEngagement.find(x=>x.id===t.dataset.hrEngagementResolve);if(!item)return;
    item.status='Resolved';save();render();toast('Item marked resolved');
  }

  if(t.dataset.teacherMeetingStatus||t.dataset.teacherLessonComplete||t.dataset.hrTeacherLeave)return;
  if(t.id==='createTeacherPaper'){
    const ids=[...document.querySelectorAll('[data-teacher-question]:checked')].map(input=>input.dataset.teacherQuestion);
    const selected=teacherQuestions.filter(q=>ids.includes(String(q.id))&&teacherCanTeach(q.class,q.subject));
    if(!selected.length){toast('Select questions from your assigned subject to build a paper.');return;}
    if(selected.some(q=>q.class!==selected[0].class||q.subject!==selected[0].subject)){toast('A paper must use questions from one class and subject.');return;}
    teacherAssessments.unshift({id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,title:`Question paper · ${selected[0].subject}`,class:selected[0].class,subject:selected[0].subject,date:today,maxMarks:selected.reduce((sum,q)=>sum+Number(q.marks),0),questions:selected.map(q=>q.id),status:'Draft',createdBy:teacherName()});
    save();render();toast('Question paper created');
  }
  const addForms = {
    addRecord:'rec',addStudent:'addStu',addPayment:'pay',addParent:'parentAddForm',
    addTimetableSlot:'timetableForm',addExam:'examForm',addMarks:'marksForm',
    addBook:'bookForm',addLoan:'loanForm',addReservation:'reserveForm'
  };
  if (addForms[t.id]){
    const f=$('#'+addForms[t.id]);
    resetForm(f);if(t.id==='addTimetableSlot'){delete f.dataset.edit;$('#recordDialogTitle').textContent='Add subject slot';}
    $('#recordDialog').showModal();
    f.querySelector('input,select').focus();
  }
  if (t.id==='closeRecordDialog'||t.id==='cancel'){
    const f=t.form;
    resetForm(f);
    $('#recordDialog').close();
  }
  if (t.id==='recordDialog'){ resetForm(t.querySelector('form')); t.close(); }
  if (t.id==='menuBtn') $('#side').classList.toggle('open');
  if (t.id==='reset'){ if (confirm('Reset all demo data?')){ store.clear(); location.reload(); } }
  if (t.id==='allP'){toast('Teachers must submit attendance for each assigned timetable period.');}
  if (t.id==='csv'){ const r=recs(P,m); downloadCSV(m.replace(/\W+/g,'_')+'.csv',[['Title','Priority','Owner','Due date','Status'],...r.map(x=>[x.title,x.pri,x.owner,x.date,x.status])]); }
  if (t.id==='exportAttendance'){ downloadCSV('student-period-attendance.csv',[['Date','Class','Period','Subject','Teacher','Student','Status','Corrected by'],...periodAttendance.flatMap(record=>students.filter(student=>student.cls===record.class).map(student=>[record.date,record.class,record.period,record.subject,record.teacher,student.name,({P:'Present',A:'Absent',L:'Late',E:'Excused'})[record.statuses?.[student.id]]||'Not marked',record.correctedBy||''])),...Object.entries(attendance||{}).flatMap(([date,day])=>Object.entries(day||{}).map(([studentId,status])=>{const student=students.find(item=>Number(item.id)===Number(studentId));return student&&!periodAttendance.some(row=>row.date===date&&row.statuses?.[studentId])?[date,student.cls,'Daily historical','Historical record','Seeded demo data',student.name,({P:'Present',A:'Absent',L:'Late',E:'Excused'})[status],'']:null;}).filter(Boolean))]); }
  if (t.id==='exportFees'){ downloadCSV('fee-oversight.csv',[['Student','Class','Annual fee','Collected','Pending'],...students.map(s=>[s.name,s.cls,s.fee,s.paid,s.fee-s.paid])]); }
  if (t.id==='exportDiscipline'){ downloadCSV('discipline-report.csv',[['Student','Class','Category','Summary','Investigation notes','Action taken','Parent contacted','Status','Date'],...disciplineCases.map(c=>{const s=students.find(x=>x.id===c.studentId);return [s?.name||'Student',s?.cls||'',c.category,c.summary,c.notes,c.action,c.parentContacted?'Yes':'No',c.status,c.date]})]); }
  if (t.id==='rolloverYear'){
    const current=store.get('currentAcademicYear','2026–27'), match=current.match(/^(\d{4})[–-](\d{2,4})$/);
    if(!match){toast('Academic year format is invalid.');return;}
    const nextStart=Number(match[1])+1,next=`${nextStart}–${String(nextStart+1).slice(-2)}`;
    const years=store.get('academicYears',['2025–26','2026–27']); if(!years.includes(next))years.push(next);
    store.set('academicYears',years);store.set('currentAcademicYear',next);logActivity(`Academic year rolled over to ${next}`);render();toast(`Academic year set to ${next}`);
  }
  if (t.id==='checkTimetable'){ render(); }
  if (t.id==='printReport'){ window.print(); }
  if(t.id==='downloadStudentReport'){
    const s=currentStudent();if(!s)return;
    const results=studentPublishedResults(s.id);
    downloadCSV(`${slug(s.name)}-report-card.csv`,[['Student',s.name],['Class',s.cls],['Admission number',s.admissionNo],[],['Assessment','Subject','Marks','Percentage','Grade','Teacher remarks','Principal remarks'],...results.map(r=>[r.assessment,r.subject,`${r.marks}/${r.max}`,`${Math.round(r.marks/r.max*100)}%`,gradeFor(r.marks/r.max*100),r.teacherRemarks,r.principalRemarks])]);
  }
  if(t.dataset.studentSubmit){
    const assignment=studentAssignmentsFor(currentStudent()||{}).find(a=>String(a.id)===String(t.dataset.studentSubmit));
    if(!assignment){toast('Assignment is no longer available.');return;}
    const form=$('#studentAssignmentForm');form.reset();form.elements.assignmentId.value=assignment.id;
    $('#studentAssignmentTitle').textContent=`Submit: ${assignment.title}`;$('#studentAssignmentDialog').showModal();
  }
  if(t.id==='closeStudentAssignment')$('#studentAssignmentDialog').close();
  if(t.dataset.studentDownload){
    const s=currentStudent(),assignment=s&&studentAssignmentsFor(s).find(a=>String(a.id)===String(t.dataset.studentDownload));
    if(assignment)downloadFile(`${slug(assignment.title)}-instructions.txt`,`${assignment.title}\nSubject: ${assignment.subject}\nDue: ${assignment.date}\n\n${assignment.instructions}`);
  }
  if(t.id==='openStudentPayment')$('#studentPaymentDialog').showModal();
  if(t.id==='closeStudentPayment')$('#studentPaymentDialog').close();
  if(t.id==='studentPaymentProceed')toast('Online payment is not connected in this frontend demo.');
  if(t.id==='downloadStudentReport')return;
  if(t.dataset.studentReceipt){
    const s=currentStudent(),payment=pays.find(p=>Number(p.id)===Number(t.dataset.studentReceipt)&&Number(p.sid)===Number(s?.id));
    if(payment)downloadCSV(`${payment.rcpt||'payment-receipt'}.csv`,[['School fee receipt'],['Student',s.name],['Student ID',s.admissionNo],['Receipt',payment.rcpt],['Date',payment.date],['Amount',inr(payment.amt)],['Payment mode',payment.mode],['Status','Paid']]);
  }
  if(t.dataset.studentReserve){
    const s=currentStudent(),book=libraryItems.find(b=>Number(b.id)===Number(t.dataset.studentReserve));
    if(!s||!book){toast('Student or book record could not be found.');return;}
    if(libraryLoans.some(l=>Number(l.studentId)===Number(s.id)&&Number(l.bookId)===Number(book.id)&&['Issued','Reserved'].includes(l.status))){toast('You already have this book borrowed or reserved.');return;}
    libraryLoans.push({id:Date.now(),studentId:s.id,bookId:book.id,issued:today,due:'',status:'Reserved'});
    save();render();toast('Book reservation submitted');
  }
  if(t.dataset.studentEventDetails){
    const s=currentStudent(),event=s&&studentCalendarItems(s).find(x=>x.id===t.dataset.studentEventDetails);
    if(!event){toast('Event details are no longer available.');return;}
    const date=new Date(event.date+'T00:00').toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
    $('#studentEventDetail').innerHTML=`<span class="chip">${esc(event.type)}</span><h2>${esc(event.title)}</h2><p class="student-event-date">${esc(date)}</p><p>${esc(event.description||'No additional details are available.')}</p>`;
    const reminder=$('#studentEventReminder');reminder.dataset.studentReminder=event.id;$('#studentEventReminderLabel').textContent=hasStudentReminder(s.id,event.id)?'Remove reminder':'Set reminder';
    $('#studentEventDialog').showModal();
  }
  if(t.id==='closeStudentEventDetails')$('#studentEventDialog').close();
  if(t.dataset.studentReminder){
    const student=currentStudent(),id=String(t.dataset.studentReminder);
    if(!student){toast('No student profile is linked to this account.');return;}
    const exists=hasStudentReminder(student.id,id);
    studentReminders=exists
      ?studentReminders.filter(reminder=>!(Number(reminder.studentId)===Number(student.id)&&String(reminder.eventId)===id))
      :[...studentReminders,{studentId:Number(student.id),eventId:id}];
    save();render();toast(exists?'Reminder removed':'Reminder set');
  }
  if(t.dataset.timetabledelete){const slot=timetable.find(x=>Number(x.id)===Number(t.dataset.timetabledelete));if(!slot||!confirm('Delete this timetable slot?'))return;timetable=timetable.filter(x=>Number(x.id)!==Number(t.dataset.timetabledelete));save();render();return;}
  if(t.dataset.timetableedit){const slot=timetable.find(x=>Number(x.id)===Number(t.dataset.timetableedit));if(!slot)return;const form=$('#timetableForm');resetForm(form);fillForm(form,slot);form.dataset.edit=slot.id;$('#recordDialogTitle').textContent='Edit subject slot';$('#recordDialog').showModal();return;}
  if(t.dataset.termdelete){const terms=store.get('academicTerms',[]).filter(x=>Number(x.id)!==Number(t.dataset.termdelete));store.set('academicTerms',terms);save();render();return;}
  if(t.dataset.curriculumdelete){const items=store.get('academicCurriculum',[]).filter(x=>Number(x.id)!==Number(t.dataset.curriculumdelete));store.set('academicCurriculum',items);save();render();return;}
  if (t.dataset.sview&&$('#studentDetailDialog')){
    const s=students.find(x=>Number(x.id)===Number(t.dataset.sview)); if(!s)return;
    $('#studentProfileDetail').innerHTML=`<h2>${esc(s.name)}</h2><p class="muted">${esc(s.admissionNo)} · ${esc(s.cls)} · Roll ${esc(s.roll)} · ${esc(s.status)}</p><p><b>Enrolled:</b> ${esc(s.enrolled)} · <b>Guardian:</b> ${esc(s.guardian)} (${esc(s.relationship)}) · ${esc(s.phone)} · <b>Annual fee:</b> ${inr(s.fee)}</p><h3>Enrollment & academic history</h3>${historyTable(s)}<h3>Submitted documents</h3>${documentTable(s,true)}`;
    $('#studentDetailDialog').showModal();
  }
  if(t.id==='closeStudentDetails')$('#studentDetailDialog').close();
  if(t.dataset.promote){
    const s=students.find(x=>Number(x.id)===Number(t.dataset.promote));if(!s)return;
    const match=s.cls.match(/^(\d+)(.*)$/);
    if(!match){toast('Class format is not supported for promotion.');return;}
    const year=store.get('currentAcademicYear','2026–27');if(s.academicHistory?.some(h=>h.year===year&&h.class===s.cls)){toast('This student already has an outcome recorded for the current academic year.');return;}
    if(students.some(other=>other.id!==s.id&&other.cls===`${Number(match[1])+1}${match[2]}`&&Number(other.roll)===Number(s.roll))){s.roll=students.filter(other=>other.id!==s.id&&other.cls===`${Number(match[1])+1}${match[2]}`).length+1;}
    s.academicHistory.unshift({year,class:s.cls,result:'Promoted'});
    if(Number(match[1])>=12)s.status='Graduated';else s.cls=`${Number(match[1])+1}${match[2]}`;
    s.roll=students.filter(x=>x.id!==s.id&&x.cls===s.cls).length+1;
    save();logActivity(`${s.name} promoted to ${s.cls}`);drawer();toast(`${s.name} promoted`);
  }
  if(t.dataset.docverify){
    const [sid,did]=t.dataset.docverify.split(':'),s=students.find(x=>Number(x.id)===Number(sid)),d=s?.documents.find(x=>String(x.id)===did);
    if(!d)return;d.status='Verified';d.verifiedAt=today;save();logActivity(`${d.name} verified for ${s.name}`);render();toast('Document verified');
  }
  if(t.dataset.enquiry){
    const item=websiteEnquiries.find(x=>String(x.id)===t.dataset.enquiry);if(!item)return;
    const statuses=['New','Contacted','Closed'];item.status=statuses[(statuses.indexOf(item.status||'New')+1)%statuses.length];
    save();drawer();toast(`Enquiry marked ${item.status}`);
  }
  if(t.dataset.createApplication){
    const enquiry=websiteEnquiries.find(item=>String(item.id)===String(t.dataset.createApplication));
    if(!enquiry||enquiry.source!=='Admissions'||!enquiry.studentName||!enquiry.desiredClass){toast('This enquiry needs a student name and class before it can become an application.');return;}
    if(applications.some(application=>String(application.enquiryId)===String(enquiry.id))){toast('An application already exists for this enquiry.');return;}
    const classApplied=String(enquiry.desiredClass).trim();
    const fee=students.find(student=>student.cls===classApplied)?.fee||15000;
    const serial=applications.length+1;
    applications.push({
      id:`APP-${new Date().getFullYear()}-${String(serial).padStart(3,'0')}`,
      enquiryId:enquiry.id,name:String(enquiry.studentName).trim(),classApplied,email:enquiry.email,phone:enquiry.phone,
      guardian:String(enquiry.name).trim(),relationship:'Parent',status:'Under review',fee,
      documents:[{id:`${enquiry.id}-birth-certificate`,name:'Birth certificate',status:'Submitted'},{id:`${enquiry.id}-previous-report`,name:'Previous report card',status:'Submitted'}],
      studentId:null,parentId:null,source:'Public Website'
    });
    enquiry.applicationCreated=true;
    save();logActivity(`Admission application created from website enquiry for ${enquiry.studentName}`);render();toast('Website enquiry converted to an admission application');
  }
  if(t.dataset.appstatus){
    const [id,status]=t.dataset.appstatus.split(':'),item=applications.find(x=>x.id===id);if(!item)return;
    item.status=status;save();logActivity(`Admission application ${id} ${status.toLowerCase()}`);drawer();toast(`Application ${status.toLowerCase()}`);
  }
  if(t.dataset.appdoc){
    const [id,name]=t.dataset.appdoc.split(':'),item=applications.find(x=>x.id===id),doc=item?.documents.find(x=>x.name===name);
    if(!doc)return;doc.status=doc.status==='Verified'?'Submitted':'Verified';save();drawer();toast(`Document ${doc.status.toLowerCase()}`);
  }
  if(t.dataset.convert){
    const item=applications.find(x=>x.id===t.dataset.convert);
    if(!item||item.status!=='Approved'||item.studentId||students.some(s=>s.admissionNo===item.admissionNo)||students.some(s=>s.name.trim().toLowerCase()===item.name.trim().toLowerCase()&&s.phone===item.phone)||!item.documents.length||item.documents.some(d=>d.status!=='Verified')){toast('Approve the application and verify its documents first.');return;}
    const id=Date.now(),s={id,studentCode:`STU-${String(id).slice(-6)}`,name:item.name,cls:item.classApplied,roll:students.filter(x=>x.cls===item.classApplied).length+1,fee:item.fee||0,paid:0,phone:item.phone,admissionNo:`ADM-${new Date().getFullYear()}-${String(students.length+1).padStart(3,'0')}`,enrolled:today,guardian:item.guardian||item.name,relationship:item.relationship||'Parent',status:'Active',documents:item.documents.map((d,index)=>({...d,id:d.id||`${item.id}-doc-${index+1}`,uploadedAt:today})),academicHistory:[]};
    students.push(s);item.studentId=id;
    let parent=parents.find(p=>p.name.toLowerCase()===s.guardian.toLowerCase());if(!parent){parent={id:Date.now()+1,name:s.guardian,email:item.email,phone:item.phone,relationship:s.relationship,childIds:[],portalEnabled:true};parents.push(parent);}
    s.parentId=parent.id;parent.email ||= item.email;parent.phone ||= item.phone;parent.portalEnabled=true;item.parentId=parent.id;
    parent.childIds=[...new Set([...(parent.childIds||[]).map(Number),id])];
    save();logActivity(`${s.name} converted from an approved application`);render();toast('Application converted to a student record');
  }
  if(t.dataset.parentaccount){
    const parent=parents.find(p=>Number(p.id)===Number(t.dataset.parentaccount));if(!parent)return;
    parent.portalEnabled=!parent.portalEnabled;save();render();toast(`Parent portal ${parent.portalEnabled?'enabled':'disabled'}`);
  }
  if(t.dataset.feerequest){
    const [id,status]=t.dataset.feerequest.split(':'),request=feeRequests.find(x=>Number(x.id)===Number(id));if(!request)return;
    request.status=status;save();logActivity(`${request.type} request ${status.toLowerCase()} for ${students.find(s=>s.id===request.studentId)?.name||'student'}`);render();toast(`${request.type} request ${status.toLowerCase()}`);
  }
  if(t.dataset.markapprove){
    const row=assessmentResults.find(r=>Number(r.id)===Number(t.dataset.markapprove));if(!row)return;
    if(row.enteredBy&&!row.submittedForApproval){toast('The teacher must submit these marks for approval first.');return;}
    row.approved=true;save();logActivity(`${row.subject} marks approved`);render();toast('Marks approved');
  }
  if(t.dataset.examaction){
    const [id,action]=t.dataset.examaction.split(':'),exam=exams.find(x=>Number(x.id)===Number(id));if(!exam)return;
    const examResults=assessmentResults.filter(r=>Number(r.examId)===Number(exam.id)||(!r.examId&&students.find(s=>s.id===r.studentId)?.cls===exam.class));
    if(action==='approve'){
      if(examResults.some(r=>r.enteredBy&&!r.submittedForApproval&&!r.approved)){toast('Teachers must submit all draft marks before Principal approval.');return;}
      examResults.forEach(r=>r.approved=true);exam.status='Marks approved';
    }
    if(action==='publish'){
      if(!examResults.length){toast('Enter marks for this exam before publishing results.');return;}
      if(examResults.some(r=>!r.approved)){toast('Approve all marks for this exam before publishing results.');return;}
      examResults.forEach(r=>r.published=true);
      exam.published=true;exam.status='Published';
    }
    save();logActivity(`${exam.name} ${action==='publish'?'results published':'marks approved'}`);render();toast('Examination updated');
  }
  if(t.dataset.loanreturn){
    const loan=libraryLoans.find(x=>Number(x.id)===Number(t.dataset.loanreturn));if(!loan||loan.status==='Returned')return;
    if(loan.status==='Issued'){
      const book=libraryItems.find(b=>b.id===loan.bookId);if(book)book.issued=Math.max(0,book.issued-1);
      const daysLate=Math.max(0,Math.ceil((new Date(today+'T00:00:00')-new Date(loan.due+'T00:00:00'))/864e5));
      if(daysLate&&!libraryFines.some(f=>Number(f.loanId)===Number(loan.id)))libraryFines.push({id:Date.now(),loanId:loan.id,studentId:loan.studentId,bookTitle:book?.title||'Library book',daysLate,amount:daysLate*10,status:'Pending'});
    }
    loan.status='Returned';save();render();toast('Book returned');
  }
  if(t.dataset.loanrenew){
    const loan=libraryLoans.find(x=>Number(x.id)===Number(t.dataset.loanrenew));if(!loan||loan.status!=='Issued'){toast('Only issued books can be renewed.');return;}
    loan.due=addDays(14);save();render();toast('Loan renewed');
  }
  if(t.dataset.finepaid){
    const fine=libraryFines.find(x=>Number(x.id)===Number(t.dataset.finepaid));if(!fine||fine.status!=='Pending')return;
    fine.status='Paid';save();logActivity(`Library fine paid for ${students.find(s=>s.id===fine.studentId)?.name||'student'}`);render();toast('Fine marked paid');
  }
  if(t.dataset.caseupdate){
    const item=disciplineCases.find(x=>Number(x.id)===Number(t.dataset.caseupdate));if(!item)return;
    const update=prompt('Add a complaint reply or investigation update:');if(update===null)return;
    if(!update.trim()){toast('Enter a reply or investigation update.');return;}
    item.updates||=[];item.updates.push({by:'Principal',text:update.trim(),time:new Date().toLocaleString()});
    item.notes=[item.notes,update.trim()].filter(Boolean).join('\n');const nextStatus=prompt('Set case status: Submitted, In review, Action planned, Resolved','In review');if(nextStatus&&['Submitted','In review','Action planned','Resolved'].includes(nextStatus))item.status=nextStatus;
    save();logActivity(`Discipline case updated for ${students.find(s=>s.id===item.studentId)?.name||'student'}`);render();toast('Case updated');
  }
  if(t.dataset.caseparent){
    const item=disciplineCases.find(x=>Number(x.id)===Number(t.dataset.caseparent)),student=students.find(s=>s.id===item?.studentId);if(!item||!student)return;
    const parent=parents.find(p=>p.childIds?.map(Number).includes(Number(student.id)));
    if(!parent){toast('No parent account is linked to this student.');return;}
    parentMessages.push({id:Date.now(),parentId:parent.id,from:'school',text:`Update regarding ${item.category}: ${item.summary}`,time:new Date().toLocaleString()});
    item.parentContacted=true;save();render();toast('Parent communication recorded');
  }
  const th = t.closest('th[data-sort]'); if (th){ ctx.dir = ctx.sort===th.dataset.sort ? -ctx.dir : 1; ctx.sort = th.dataset.sort; drawer(); }
  if (t.dataset.cyc){ const r=recs(P,m), x=r.find(z=>z.id==t.dataset.cyc); x.status=STAT[(STAT.indexOf(x.status)+1)%4]; saveRecs(P,m,r); drawer(); }
  if (t.dataset.rdel){ saveRecs(P,m,recs(P,m).filter(z=>z.id!=t.dataset.rdel)); drawer(); toast('Record deleted'); }
  if (t.dataset.edit){ fillForm($('#rec'), recs(P,m).find(z=>z.id==t.dataset.edit)); }
  if (t.dataset.sedit){ fillForm($('#addStu'), students.find(z=>z.id==t.dataset.sedit)); }
  if(t.dataset.del){
    const student=students.find(item=>Number(item.id)===Number(t.dataset.del));
    if(!student){toast('Student record could not be found.');return;}
    if(!confirm(`Remove ${student.name} and the demo records linked to this student?`))return;
    removeStudentRecords(student.id);
    logActivity(`${student.name} student profile removed`);
    toast('Student and linked demo records removed');
    render();
  }
  if (t.dataset.cancel){ const x=pays.find(z=>z.id==t.dataset.cancel), s=students.find(z=>z.id===x.sid); if(s) s.paid-=x.amt; pays=pays.filter(z=>z!==x); save(); toast('Receipt cancelled'); render(); }
});
document.addEventListener('input', e => {
  if (['q','fs','fp','fc','fstatus','aq','enquiryStatus','parentSearch','principalDirectorySearch','appStatus','timetableClass','attDate','teacherStudentSearch','teacherStudentClass'].includes(e.target.id)) drawer && drawer();
  if (e.target.id==='gs') globalSearch(e.target.value.trim().toLowerCase());
});
document.addEventListener('change',e=>{
  if(e.target.id==='principalDirectoryStatus'){pdir.filter=e.target.value;drawer&&drawer();return;}
  if(e.target.id==='demoStudentId'){store.set('studentUserId',Number(e.target.value));render();}
  if(e.target.id==='accountantAllocationClass'){store.set('accountantAllocationClass',e.target.value);render();return;}
  if(e.target.id==='accountantConfigClass'){store.set('accountantConfigClass',e.target.value);render();return;}
  if(e.target.id==='accountantDuesClass'){store.set('accountantDuesClass',e.target.value);render();return;}
  if(e.target.id==='accountantDuesStatus'){store.set('accountantDuesStatus',e.target.value);render();return;}
  if(e.target.id==='accountantReportType'){store.set('accountantReportType',e.target.value);render();return;}
  if(e.target.id==='accountantReportClass'){store.set('accountantReportClass',e.target.value);render();return;}
  if(e.target.id==='accountantReportFrom'){store.set('accountantReportFrom',e.target.value);render();return;}
  if(e.target.id==='accountantReportTo'){store.set('accountantReportTo',e.target.value);render();return;}
  if(e.target.id==='accountantReportSearch'){store.set('accountantReportSearch',e.target.value);render();return;}
  if(e.target.id==='demoParentId'){
    const parent=parents.find(item=>Number(item.id)===Number(e.target.value));
    if(parent){store.set('parentUserId',parent.id);store.set('parentChildId',parent.childIds?.[0]||'');render();}
  }
  if(e.target.id==='demoParentChildId'){store.set('parentChildId',Number(e.target.value));render();}
  if(e.target.id==='lowAttendanceSwitch'){lowAttendanceAlertsEnabled=e.target.checked;save();logActivity(`Low-attendance notifications ${e.target.checked?'enabled':'disabled'}`);render();}
  if(e.target.id==='hrReportDepartment'){store.set('hrReportDepartmentFilter',e.target.value);render();}
  if(e.target.id==='hrReportPeriod'){store.set('hrReportPeriodFilter',e.target.value);render();}
  if(e.target.id==='reportStudent'||e.target.id==='reportClass'){render();}
  if(e.target.id==='timetableView'){drawer&&drawer();}
  if(e.target.id==='teacherAttendanceClass'){teacherSelectedClass=e.target.value;store.set('teacherSelectedClass',teacherSelectedClass);teacherSelectedPeriod='';render();}
  if(e.target.id==='teacherAttendancePeriod'){teacherSelectedPeriod=e.target.value;store.set('teacherSelectedPeriod',teacherSelectedPeriod);render();}
  if(e.target.dataset.attCorrection){const [recordId,studentId]=e.target.dataset.attCorrection.split(':');const record=periodAttendance.find(row=>String(row.id)===recordId);if(!record||state.panel!=='principal'||!['P','A','L','E'].includes(e.target.value))return;record.statuses||={};record.statuses[studentId]=e.target.value;record.correctedAt=new Date().toISOString();record.correctedBy='Principal';save();logActivity(`Principal corrected ${students.find(student=>Number(student.id)===Number(studentId))?.name||'student'} attendance for ${record.class} ${record.period}`);render();toast('Attendance correction saved');return;}
  if(e.target.id==='teacherStudentClass')drawer&&drawer();
  if(e.target.id==='teacherLessonTemplate'){
    const form=$('#teacherLessonForm'),templates={
      'Reading comprehension':{topic:'Reading comprehension',objective:'Identify the main idea, characters and supporting details in a text.',resources:'Shared class reading and discussion questions.'},
      'Vocabulary practice':{topic:'Vocabulary practice',objective:'Use context clues to explain new vocabulary and apply words in sentences.',resources:'Reading passage and vocabulary notebook.'},
      'Revision lesson':{topic:'Revision lesson',objective:'Review key learning outcomes and practise previously taught skills.',resources:'Class notes and revision questions.'}
    };
    const template=templates[e.target.value];
    if(template){form.elements.topic.value=template.topic;form.elements.objective.value=template.objective;form.elements.resources.value=template.resources;}
  }
  const subjectPairs={
    teacherLessonClass:'teacherLessonSubject',
    teacherAssignmentClass:'teacherAssignmentSubject',
    teacherMaterialClass:'teacherMaterialSubject',
    teacherAssessmentClass:'teacherAssessmentSubject',
    teacherQuestionClass:'teacherQuestionSubject'
  };
  if(subjectPairs[e.target.id])updateTeacherSubjectOptions(e.target.id,subjectPairs[e.target.id]);
  if(e.target.id==='teacherAssignmentClass')updateTeacherStudentOptions('teacherAssignmentClass','teacherAssignmentStudents');
  if(e.target.id==='teacherMarksExam'){
    const exam=exams.find(x=>Number(x.id)===Number(e.target.value));
    if(exam)updateTeacherMarkOptions(exam.class);
  }
});
function globalSearch(t){
  const box = $('#gsr'), P = state.panel, mods = PANELS[P].mods; if (t.length<2){ box.classList.remove('on'); return; }
  const out = [];
  Object.keys(mods).forEach(m=>{ if (m.toLowerCase().includes(t)) out.push(`<button data-m="${esc(m)}">${esc(m)}<small>Module</small></button>`);
    if (mods[m]!=='live' && m!=='Dashboard' && P!=='principal' && P!=='teacher'&&P!=='accountant'&&P!=='superadmin') recs(P,m).filter(r=>r.title.toLowerCase().includes(t)||r.owner.toLowerCase().includes(t)).slice(0,3).forEach(r=>out.push(`<button data-m="${esc(m)}" data-q="${esc(r.title)}">${esc(r.title)}<small>${esc(m)} · ${esc(r.owner)} · ${r.status}</small></button>`)); });
  if(P==='teacher'){
    teacherAssignments.filter(r=>r.title.toLowerCase().includes(t)).slice(0,3).forEach(r=>out.push(`<button data-m="Homework & Learning Materials" data-q="${esc(r.title)}">${esc(r.title)}<small>${esc(r.class)} · ${esc(r.subject)} · Assignment</small></button>`));
    teacherMaterials.filter(r=>r.title.toLowerCase().includes(t)).slice(0,3).forEach(r=>out.push(`<button data-m="Homework & Learning Materials" data-q="${esc(r.title)}">${esc(r.title)}<small>${esc(r.class)} · ${esc(r.subject)} · Learning material</small></button>`));
  }
  if(P==='superadmin') out.push(...SA.globalSearch(t));
  const searchStudents=P==='parent'?parentChildren():P==='teacher'?teacherAssignedStudents():students;
  searchStudents.filter(s=>s.name.toLowerCase().includes(t)).slice(0,3).forEach(s=>{
    const target=P==='parent'?'Parent Dashboard':P==='principal'?'Student & Guardian Management':P==='teacher'?'Student Information':P==='accountant'?'Fee Allocation & Billing':'Students';
    if(mods[target])out.push(`<button data-m="${esc(target)}" data-q="${esc(s.name)}">${esc(s.name)}<small>Student · ${esc(s.cls)}</small></button>`);
  });
  box.innerHTML = out.slice(0,12).join('') || '<button disabled>No results</button>'; box.classList.add('on');
}
function readTeacherFile(file,done){
  if(!(file instanceof File)||!file.size){done({fileName:'',fileData:''});return true;}
  if(file.size>2*1024*1024){toast('The file is larger than the 2 MB limit.');return false;}
  const allowedTypes=['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/png','image/jpeg'];
  if(!allowedTypes.includes(file.type)&&!/\.(pdf|doc|docx|png|jpe?g)$/i.test(file.name)){toast('Upload a PDF, DOC, DOCX, PNG or JPEG file.');return false;}
  const reader=new FileReader();
  reader.onload=()=>typeof reader.result==='string'?done({fileName:file.name,fileData:reader.result}):toast('The selected file could not be read.');
  reader.onerror=()=>toast('The selected file could not be read.');
  reader.readAsDataURL(file);
  return true;
}
document.addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), id = e.target.id, P = state.panel, m = state.mod, ed = e.target.dataset.edit;
  if(P==='accountant'&&id==='accountantAllocationForm'){
    const className=String(f.get('className')),structure=accountantFeeStructure(className),studentIds=f.getAll('studentIds').map(Number);
    if(!structure||!studentIds.length||studentIds.some(studentId=>accountantStudent(studentId)?.cls!==className)){toast('Choose one or more students from the selected class.');return;}
    const adjustment=Number(f.get('adjustment')||0),academicYear=String(f.get('academicYear'));
    for(const studentId of studentIds){
      const student=accountantStudent(studentId),approved=feeRequests.filter(request=>Number(request.studentId)===studentId&&request.status==='Approved').reduce((sum,request)=>sum+Number(request.amount||0),0);
      const payable=Math.max(Number(student.paid||0),accountantFeeTotal(structure)+adjustment-approved);
      student.fee=payable;
      const allocation=accountantState.allocations.find(item=>Number(item.studentId)===studentId&&item.academicYear===academicYear);
      const record={id:allocation?.id||`ALLOC-${studentId}-${Date.now()}`,studentId,academicYear,amount:payable,adjustment,concession:approved,date:today,adjustmentReason:String(f.get('adjustmentReason')||'').trim()};
      if(allocation)Object.assign(allocation,record);else accountantState.allocations.push(record);
    }
    accountantSaveActivity(`Fee allocation saved for ${studentIds.length} student(s) in ${className}`);render();toast('Fee allocation saved');return;
  }
  if(P==='accountant'&&id==='accountantBillForm'){
    const studentIds=[...new Set(f.getAll('studentIds').map(Number))],installments=Number(f.get('installments')),academicYear=String(f.get('academicYear'));
    if(!studentIds.length||!installments||!f.get('dueDate')){toast('Select students, installment count and due date.');return;}
    if(studentIds.some(studentId=>accountantState.bills.some(bill=>Number(bill.studentId)===studentId&&bill.academicYear===academicYear))){
      toast('A bill already exists for one or more selected students in this academic year. Choose another year or remove those students.');return;
    }
    let serial=accountantState.bills.length+1;
    studentIds.forEach(studentId=>{
      const student=accountantStudent(studentId);if(!student)return;
      const amount=Number(student.fee||0),base=Math.floor(amount/installments),firstDue=new Date(`${String(f.get('dueDate'))}T00:00:00Z`),structure=accountantFeeStructure(student.cls);
      for(let index=0;index<installments;index++){
        const due=new Date(firstDue);due.setUTCMonth(due.getUTCMonth()+index);
        if(index>0&&structure?.installmentDueDays?.[index-1])due.setUTCDate(Number(structure.installmentDueDays[index-1]));
        const billAmount=index===installments-1?amount-base*(installments-1):base;
        accountantState.bills.push({id:`BILL-${academicYear.slice(0,4)}-${String(serial++).padStart(3,'0')}`,studentId,academicYear,amount:billAmount,paidAmount:0,createdAt:today,dueDate:localISO(due),status:'Pending',installment:`${index+1}/${installments}`});
      }
    });
    accountantSaveActivity(`Generated ${installments} installment bill(s) for ${studentIds.length} student(s)`);render();toast('Bill(s) generated');return;
  }
  if(P==='accountant'&&id==='accountantPaymentForm'){
    const bill=accountantState.bills.find(item=>item.id===String(f.get('billId'))),amount=Number(f.get('amount'));
    if(!bill||amount<1||amount>accountantBillBalance(bill)){toast('Enter a payment amount within the selected bill balance.');return;}
    const student=accountantStudent(bill.studentId);
    if(!student){toast('The bill is not linked to a current student record.');return;}
    const paymentId=Date.now(),receipt=`RC-${nextReceipt++}`,method=String(f.get('method'));
    if(f.get('result')==='Failed'){
      accountantState.paymentAttempts.push({id:paymentId,paymentId,sid:Number(student.id),studentId:Number(student.id),billId:bill.id,amt:0,mode:method,date:String(f.get('date')),reference:String(f.get('reference')||'').trim(),rcpt:'',status:'Failed'});
      accountantSaveActivity(`Fee payment attempt failed for ${student.name}`);render();toast('Failed payment attempt recorded; no receipt was issued');return;
    }
    const payment={id:paymentId,paymentId,sid:Number(student.id),studentId:Number(student.id),billId:bill.id,amt:amount,mode:method,date:String(f.get('date')),reference:String(f.get('reference')||'').trim(),rcpt:receipt,status:'Paid'};
    student.paid=Number(student.paid||0)+amount;pays.push(payment);bill.paidAmount=Number(bill.paidAmount||0)+amount;
    bill.status=accountantBillBalance(bill)===0?'Paid':'Partially Paid';
    accountantState.journals.push({id:`JRN-${paymentId}`,date:payment.date,reference:payment.paymentId,description:`Fee payment · ${student.name}`,debitAccount:method==='Cash'?'Cash':'Bank',creditAccount:'Tuition income',amount,status:'Posted'});
    accountantSaveActivity(`Fee payment ${receipt} recorded for ${student.name}`);render();toast('Payment recorded and receipt generated');return;
  }
  if(P==='accountant'&&id==='accountantFeeConfigForm'){
    const structure=accountantFeeStructure(String(f.get('className'))),amounts=f.getAll('feeHeadAmount').map(Number),names=f.getAll('feeHeadName').map(value=>String(value).trim()),extraName=String(f.get('extraFeeHeadName')||'').trim(),extraAmount=Number(f.get('extraFeeHeadAmount')||0);
    if(!structure||amounts.length!==names.length||amounts.some(amount=>!Number.isFinite(amount)||amount<0)||names.some(name=>!name)||!Number.isFinite(extraAmount)||extraAmount<0){toast('Enter valid fee head names and amounts.');return;}
    if(extraName){names.push(extraName);amounts.push(extraAmount);}
    else if(extraAmount>0){toast('Add a name for the optional fee head.');return;}
    if(new Set(names.map(name=>name.toLowerCase())).size!==names.length){toast('Fee head names must be unique within the class structure.');return;}
    structure.academicYear=String(f.get('academicYear')).trim();
    structure.feeHeads=names.map((name,index)=>({name,amount:amounts[index]}));
    structure.installmentCount=Number(f.get('installmentCount'));
    structure.installmentDueDays=String(f.get('installmentDueDays')||'').split(',').map(value=>Number(value.trim())).filter(value=>Number.isFinite(value)&&value>=1&&value<=31).slice(0,structure.installmentCount);
    structure.lateFee={mode:String(f.get('lateMode')),amount:Number(f.get('lateAmount')||0),graceDays:Number(f.get('graceDays')||0),frequency:String(f.get('frequency'))};
    accountantState.configurationHistory||=[];
    accountantState.configurationHistory.unshift({date:today,className:structure.className,academicYear:structure.academicYear,updatedBy:'Rakesh Mehta'});
    accountantSaveActivity(`Fee configuration updated for ${structure.className}`);render();toast('Fee configuration saved');return;
  }
  if(P==='accountant'&&id==='accountantConcessionForm'){
    const studentId=Number(f.get('studentId')),student=accountantStudent(studentId),amount=Number(f.get('amount'));
    if(!student||amount<1){toast('Choose a student and enter a valid requested amount.');return;}
    const nextId=feeRequests.reduce((max,item)=>Math.max(max,Number(item.id)||0),0)+1;
    feeRequests.unshift({id:nextId,studentId,type:String(f.get('type')),amount,reason:String(f.get('reason')).trim(),validity:String(f.get('validity')||''),status:'Pending',submittedBy:'Rakesh Mehta',submittedAt:today});
    accountantSaveActivity(`${f.get('type')} request submitted for ${student.name}`);render();toast('Request submitted for approval');return;
  }
  if(P==='accountant'&&id==='accountantBankImportForm'){
    const file=f.get('statement');
    if(!(file instanceof File)||!file.size){toast('Choose a CSV statement to import.');return;}
    const reader=new FileReader();
    reader.onload=()=>{
      if(typeof reader.result!=='string'){toast('The selected statement could not be read.');return;}
      const lines=reader.result.trim().split(/\r?\n/).filter(Boolean);
      const content=lines[0]?.toLowerCase().includes('date')?lines.slice(1):lines,imported=[];
      content.forEach((line,index)=>{
        const [date,description,rawAmount,reference]=line.split(',').map(value=>value.trim().replace(/^"|"$/g,''));
        const amount=Number(rawAmount?.replace(/[₹,]/g,''));
        if(date&&description&&Number.isFinite(amount))imported.push({id:`BANK-IMPORT-${Date.now()}-${index}`,date,description,amount,reference:reference||'',linkedPaymentId:null,status:'Unmatched'});
      });
      if(!imported.length){toast('No valid CSV rows found. Use date, description, amount, reference columns.');return;}
      accountantState.bankTransactions.push(...imported);accountantSaveActivity(`${imported.length} bank transaction(s) imported`);render();toast(`${imported.length} transaction(s) imported`);
    };
    reader.onerror=()=>toast('The selected statement could not be read.');
    reader.readAsText(file);return;
  }
  if(P==='accountant'&&id==='accountantExpenseForm'){
    const amount=Number(f.get('amount'));
    if(amount<1){toast('Enter an expense amount greater than zero.');return;}
    const document=f.get('document'),expense={id:`EXP-${today.replace(/-/g,'')}-${accountantState.expenses.length+1}`,category:String(f.get('category')),description:String(f.get('description')).trim(),recipient:String(f.get('recipient')).trim(),amount,date:String(f.get('date')),method:String(f.get('method')),supportingDocument:document instanceof File&&document.size?document.name:'',status:'Pending',submittedBy:'Rakesh Mehta'};
    accountantState.expenses.push(expense);accountantSaveActivity(`Expense request submitted: ${expense.description}`);render();toast('Expense submitted for approval');return;
  }
  if(P==='accountant'&&id==='accountantVendorForm'){
    const amount=Number(f.get('amount')),vendor=accountantState.vendors.find(item=>item.id===String(f.get('vendorId')));
    if(!vendor||amount<1||String(f.get('dueDate'))<String(f.get('date'))){toast('Choose a vendor and valid invoice dates and amount.');return;}
    const document=f.get('document'),invoice={id:`VIN-${Date.now()}`,vendorId:vendor.id,description:String(f.get('description')).trim(),amount,date:String(f.get('date')),dueDate:String(f.get('dueDate')),supportingDocument:document instanceof File&&document.size?document.name:'',status:'Pending'};
    accountantState.vendorInvoices.unshift(invoice);accountantSaveActivity(`Vendor invoice submitted: ${invoice.id}`);render();toast('Vendor invoice submitted for approval');return;
  }
  if(P==='accountant'&&id==='accountantCashForm'){
    const amount=Number(f.get('amount'));
    if(amount<1){toast('Enter an amount greater than zero.');return;}
    if(f.get('type')==='Outflow'&&amount>accountantState.openingCash+accountantState.cashTransactions.reduce((sum,item)=>sum+(item.type==='Outflow'?-Number(item.amount):Number(item.amount)),0)){toast('Petty cash outflow exceeds the current demo balance.');return;}
    accountantState.cashTransactions.push({id:`CASH-${Date.now()}`,type:String(f.get('type')),description:String(f.get('description')).trim(),amount,date:String(f.get('date'))});
    accountantSaveActivity('Petty cash transaction recorded');render();toast('Cash transaction recorded');return;
  }
  if(P==='accountant'&&id==='accountantRecurringForm'){
    accountantState.recurringExpenses.push({id:`REC-${Date.now()}`,category:String(f.get('category')).trim(),description:String(f.get('description')).trim(),amount:Number(f.get('amount')),frequency:String(f.get('frequency')),nextDue:String(f.get('nextDue'))});
    accountantSaveActivity('Recurring expense schedule added');render();toast('Recurring expense added');return;
  }
  if(P==='accountant'&&id==='accountantBudgetForm'){
    const category=String(f.get('category')).trim(),period=String(f.get('period')),amount=Number(f.get('amount'));
    if(!category||!period||amount<1){toast('Enter a category, period and budget greater than zero.');return;}
    const budget=accountantState.budgets.find(item=>item.category.toLowerCase()===category.toLowerCase()&&item.period===period);
    if(budget){accountantState.budgetHistory.unshift({date:today,category:budget.category,period,previousAmount:Number(budget.amount),amount});budget.amount=amount;}else accountantState.budgets.push({category,period,amount});
    accountantSaveActivity(`Budget set for ${category} · ${period}`);render();toast('Budget saved');return;
  }
  if(P==='accountant'&&id==='accountantJournalForm'){
    const debitAccount=String(f.get('debitAccount')),creditAccount=String(f.get('creditAccount')),amount=Number(f.get('amount'));
    if(debitAccount===creditAccount||amount<1){toast('Choose different debit and credit accounts and enter a valid amount.');return;}
    accountantState.journals.push({id:`JRN-${Date.now()}`,date:String(f.get('date')),reference:String(f.get('reference')).trim(),description:String(f.get('description')).trim(),debitAccount,creditAccount,amount,status:'Posted'});
    accountantSaveActivity(`Journal entry ${f.get('reference')} posted`);render();toast('Balanced journal entry saved');return;
  }
  if(P==='accountant'&&id==='accountantTaxConfigForm'){
    accountantState.taxConfigHistory.unshift({date:today,previous:{...accountantState.taxConfig},updatedBy:'Rakesh Mehta'});
    accountantState.taxConfig={institutionName:String(f.get('institutionName')).trim(),financialYear:String(f.get('financialYear')).trim(),gstin:String(f.get('gstin')||'').trim(),tan:String(f.get('tan')||'').trim(),pan:String(f.get('pan')||'').trim(),gstApplicable:f.get('gstApplicable')==='on',gstRate:String(f.get('gstRate')||''),tdsApplicable:f.get('tdsApplicable')==='on'};
    accountantSaveActivity(`Tax configuration reviewed for ${accountantState.taxConfig.financialYear}`);render();toast('Tax configuration saved');return;
  }
  if(P==='accountant'&&id==='accountantTaxRecordForm'){
    const document=f.get('document');
    accountantState.taxRecords.unshift({id:`TAX-${Date.now()}`,type:String(f.get('type')),reference:String(f.get('reference')).trim(),description:String(f.get('description')).trim(),amount:Number(f.get('amount')),date:String(f.get('date')),section:String(f.get('section')||'Not configured'),documentName:document instanceof File&&document.size?document.name:'',status:'Pending review'});
    accountantSaveActivity(`Tax record added: ${f.get('reference')}`);render();toast('Tax record saved for review');return;
  }
  if(id==='teacherAttendanceForm'){
    const cls=String(f.get('class')||''),slotId=String(f.get('slotId')||''),slot=teacherAttendanceSlots().find(item=>String(item.id)===slotId);
    const roster=students.filter(student=>student.status==='Active'&&student.cls===cls).sort((a,b)=>Number(a.roll)-Number(b.roll));
    if(!slot||slot.class!==cls||!teacherSchedule().some(item=>String(item.id)===slotId&&item.class===cls)){toast('This class period is not assigned to your teacher profile.');return;}
    if(!roster.length){toast('There are no active students in this class.');return;}
    const duplicate=periodAttendance.some(row=>row.date===today&&row.class===cls&&String(row.period)===String(slot.period));
    if(duplicate){toast('Attendance has already been submitted for this class period.');return;}
    const statusByStudent={};
    for(const student of roster){const status=String(f.get(`student-${student.id}`)||'');if(!['P','A','L','E'].includes(status)){toast(`Choose an attendance status for ${student.name}.`);return;}statusByStudent[student.id]=status;}
    const record={id:`${today}-${slug(cls)}-${slug(slot.period)}`,date:today,class:cls,period:slot.period,subject:slot.subject,teacher:teacherName(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,timetableDay:slot.day,submittedAt:new Date().toISOString(),submittedBy:teacherProfile.id,statuses:statusByStudent};
    periodAttendance.push(record);
    const submission={id:record.id,date:today,class:cls,period:slot.period,subject:slot.subject,teacher:teacherName(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,submittedAt:record.submittedAt};
    teacherAttendanceSubmissions.push(submission);
    try{localStorage.setItem('erp_periodAttendance',JSON.stringify(periodAttendance));localStorage.setItem('erp_teacherAttendanceSubmissions',JSON.stringify(teacherAttendanceSubmissions));}
    catch{periodAttendance.pop();teacherAttendanceSubmissions.pop();toast('Attendance could not be saved. Check browser storage and try again.');return;}
    save();logActivity(`${cls} ${slot.period} ${slot.subject} attendance submitted by ${teacherName()}`);render();toast('Period attendance submitted');return;
  }
  if(id==='teacherNoteForm'){
    const student=teacherAssignedStudents().find(s=>Number(s.id)===Number(f.get('studentId'))),text=String(f.get('text')||'').trim();
    if(!student||!text){toast('Choose an assigned student and enter a note.');return;}
    teacherStudentNotes.unshift({id:Date.now(),studentId:student.id,category:String(f.get('category')),text,date:today,teacher:teacherName()});
    save();logActivity(`Teacher note saved for ${student.name}`);render();toast('Student note saved');return;
  }
  if(id==='teacherLessonForm'){
    const cls=String(f.get('class')),subject=String(f.get('subject')),topic=String(f.get('topic')||'').trim();
    if(!teacherCanTeach(cls,subject)){toast('Choose a subject assigned to this class.');return;}
    teacherLessons.unshift({id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,class:cls,subject,date:String(f.get('date')),topic,objective:String(f.get('objective')||'').trim(),resources:String(f.get('resources')||'').trim(),template:String(f.get('template')||''),status:'Planned',teacher:teacherName()});
    save();render();toast('Lesson plan saved');return;
  }
  if(id==='teacherAssignmentForm'){
    const cls=String(f.get('class')),subject=String(f.get('subject')),studentIds=f.getAll('studentIds').map(Number);
    if(!teacherCanTeach(cls,subject)){toast('Choose a subject assigned to this class.');return;}
    if(studentIds.some(studentId=>!teacherAssignedStudents().some(s=>Number(s.id)===studentId&&s.cls===cls))){toast('Choose only students in the selected class.');return;}
    if(String(f.get('date'))<today){toast('The due date cannot be in the past.');return;}
    readTeacherFile(f.get('file'),attachment=>{
      const item={id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,title:String(f.get('title')||'').trim(),class:cls,subject,owner:teacherName(),date:String(f.get('date')),instructions:String(f.get('instructions')||'').trim(),studentIds,...attachment};
      teacherAssignments.unshift(item);
      try{localStorage.setItem('erp_teacherAssignments',JSON.stringify(teacherAssignments));}
      catch{teacherAssignments.shift();toast('Assignment could not be saved. Check browser storage and try a smaller attachment.');return;}
      save();logActivity(`Assignment shared with ${cls}: ${item.title}`);$('#teacherWorkDialog').close();render();toast('Assignment published to students');
    });return;
  }
  if(id==='teacherMaterialForm'){
    const cls=String(f.get('class')),subject=String(f.get('subject')),rawUrl=String(f.get('url')||'').trim(),url=rawUrl?safeWebUrl(rawUrl):'';
    if(!teacherCanTeach(cls,subject)){toast('Choose a subject assigned to this class.');return;}
    if(rawUrl&&!url){toast('Enter a valid http or https resource URL.');return;}
    readTeacherFile(f.get('file'),attachment=>{
      const item={id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,title:String(f.get('title')||'').trim(),class:cls,subject,type:String(f.get('type')),description:String(f.get('description')||'').trim(),url,...attachment,owner:teacherName()};
      teacherMaterials.unshift(item);
      try{localStorage.setItem('erp_teacherMaterials',JSON.stringify(teacherMaterials));}
      catch{teacherMaterials.shift();toast('Learning material could not be saved. Check browser storage and try a smaller file.');return;}
      save();$('#teacherWorkDialog').close();render();toast('Learning material shared with students');
    });return;
  }
  if(id==='teacherFeedbackForm'){
    const submission=studentSubmissions.find(s=>String(s.id)===String(f.get('submissionId'))),assignment=submission&&teacherAssignments.find(a=>String(a.id)===String(submission.assignmentId));
    const student=submission&&teacherAssignedStudents().find(s=>Number(s.id)===Number(submission.studentId));
    if(!submission||!assignment||!student||!teacherCanTeach(assignment.class,assignment.subject)){toast('This submission is no longer available to your account.');return;}
    const old={feedback:submission.feedback,status:submission.status,reviewedAt:submission.reviewedAt};
    submission.feedback=String(f.get('feedback')||'').trim();submission.status=String(f.get('status'));submission.reviewedAt=new Date().toISOString();
    try{localStorage.setItem('erp_studentSubmissions',JSON.stringify(studentSubmissions));}
    catch{Object.assign(submission,old);toast('Feedback could not be saved. Check browser storage and try again.');return;}
    save();$('#teacherFeedbackDialog').close();render();toast('Feedback saved for the student');return;
  }
  if(id==='teacherAssessmentForm'){
    const cls=String(f.get('class')),subject=String(f.get('subject')),maxMarks=Number(f.get('maxMarks')),weightage=Number(f.get('weightage'));
    if(!teacherCanTeach(cls,subject)){toast('Choose a subject assigned to this class.');return;}
    if(maxMarks<1||weightage<0||weightage>100){toast('Enter valid marks and weightage values.');return;}
    teacherAssessments.unshift({id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,title:String(f.get('title')||'').trim(),class:cls,subject,date:String(f.get('date')),maxMarks,weightage,instructions:String(f.get('instructions')||'').trim(),status:'Configured',createdBy:teacherName()});
    save();render();toast('Assessment configured');return;
  }
  if(id==='teacherQuestionForm'){
    const cls=String(f.get('class')),subject=String(f.get('subject'));
    if(!teacherCanTeach(cls,subject)){toast('Choose a subject assigned to this class.');return;}
    teacherQuestions.unshift({id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,class:cls,subject,category:String(f.get('category')||'').trim(),prompt:String(f.get('prompt')||'').trim(),marks:Number(f.get('marks'))});
    save();render();toast('Question added to your bank');return;
  }
  if(id==='teacherMarksForm'){
    const exam=exams.find(x=>Number(x.id)===Number(f.get('examId'))),student=teacherAssignedStudents().find(s=>Number(s.id)===Number(f.get('studentId')));
    const subject=String(f.get('subject')),marks=Number(f.get('marks')),max=Number(f.get('max')),recordId=String(f.get('recordId')||'');
    if(!exam||!student||exam.class!==student.cls||!teacherCanTeach(exam.class,subject)){toast('Choose an assigned student, subject and matching scheduled exam.');return;}
    if(exam.published||max<1||marks<0||marks>max){toast('Marks must be valid and cannot exceed the maximum. Published exams cannot be edited.');return;}
    if(recordId){
      const record=assessmentResults.find(r=>String(r.id)===recordId);
      if(!record||record.enteredBy!==teacherName()||record.approved){toast('Only your unapproved marks can be edited.');return;}
      Object.assign(record,{studentId:student.id,examId:exam.id,assessment:String(f.get('assessment')||'').trim(),subject,marks,max,teacherRemarks:String(f.get('teacherRemarks')||'').trim(),submittedForApproval:false});
    }else{
      assessmentResults.push({id:Date.now(),studentId:student.id,examId:exam.id,teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,assessment:String(f.get('assessment')||'').trim(),subject,marks,max,teacherRemarks:String(f.get('teacherRemarks')||'').trim(),principalRemarks:'',enteredBy:teacherName(),submittedForApproval:false,approved:false,published:false});
    }
    save();logActivity(`${subject} marks ${recordId?'updated':'entered'} for ${student.name}`);$('#teacherMarksDialog').close();render();toast('Marks saved as a draft for Principal review');return;
  }
  if(id==='teacherMeetingForm'){
    const cls=String(f.get('class')),date=String(f.get('date')),time=String(f.get('time'));
    if(!teacherClasses().includes(cls)||date<today){toast('Choose an assigned class and a current or future date.');return;}
    if(teacherMeetings.some(x=>x.teacher===teacherName()&&x.date===date&&x.time===time&&x.status!=='Cancelled')){toast('A meeting slot already exists at that date and time.');return;}
    teacherMeetings.push({id:Date.now(),teacher:teacherName(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,class:cls,date,time,duration:Number(f.get('duration')),status:'Available',studentId:null,parentId:null,teacherNotes:'',followUp:''});
    save();$('#teacherMeetingDialog').close();render();toast('Meeting availability published to parents');return;
  }
  if(id==='teacherMeetingNotesForm'){
    const meeting=teacherMeetings.find(x=>String(x.id)===String(f.get('meetingId')));
    if(!meeting||meeting.teacher!==teacherName()||meeting.status==='Available'){toast('This meeting is not a booked meeting assigned to you.');return;}
    meeting.teacherNotes=String(f.get('teacherNotes')||'').trim();meeting.followUp=String(f.get('followUp')||'').trim();
    save();$('#teacherMeetingNotesDialog').close();render();toast('Meeting notes saved');return;
  }
  if(id==='teacherLeaveForm'){
    const start=String(f.get('start')),end=String(f.get('end')),reason=String(f.get('reason')||'').trim();
    if(start<today||end<start){toast('Choose valid leave dates.');return;}
    teacherLeaves.unshift({id:Date.now(),teacherId:teacherProfile.id,employeeId:teacherProfile.employeeId,teacher:teacherName(),type:String(f.get('type')),start,end,reason,coverage:String(f.get('coverage')||'').trim(),status:'Pending',hrNote:'',createdAt:today});
    save();logActivity(`${teacherName()} submitted a leave request`);render();toast('Leave application sent to HR');return;
  }
  if(id==='teacherProfileForm'){
    readTeacherFile(f.get('document'),attachment=>{
      const old={...teacherProfile,documents:[...teacherProfile.documents]};
      Object.assign(teacherProfile,{email:String(f.get('email')||'').trim(),phone:String(f.get('phone')||'').trim(),qualification:String(f.get('qualification')||'').trim(),experience:String(f.get('experience')||'').trim(),development:String(f.get('development')||'').trim()});
      if(attachment.fileData)teacherProfile.documents.unshift({...attachment,category:String(f.get('documentCategory')),date:today});
      const employee=employees.find(item=>item.id===teacherProfile.employeeId);
      if(employee)Object.assign(employee,{email:teacherProfile.email,phone:teacherProfile.phone,qualification:teacherProfile.qualification,experience:teacherProfile.experience,documents:teacherProfile.documents});
      try{localStorage.setItem('erp_teacherProfile',JSON.stringify(teacherProfile));}
      catch{teacherProfile=old;toast('Profile could not be saved. Check browser storage and try again.');return;}
      save();$('#teacherProfileDialog').close();render();toast('Teacher profile updated for HR');
    });return;
  }
  if(id==='academicYearForm'){const year=String(f.get('year')).trim();const years=store.get('academicYears',['2025–26','2026–27']);if(!/^\d{4}[–-]\d{2,4}$/.test(year)||years.includes(year)){toast('Enter a valid, unique academic year.');return;}years.push(year);store.set('academicYears',years);save();render();return;}
  if(id==='termForm'){const terms=store.get('academicTerms',[{id:1,name:'Term 1',range:'Apr–Sep'},{id:2,name:'Term 2',range:'Oct–Mar'}]);const name=String(f.get('name')).trim();if(terms.some(t=>t.name.toLowerCase()===name.toLowerCase())){toast('Term already exists.');return;}terms.push({id:Date.now(),name,range:String(f.get('range')).trim()});store.set('academicTerms',terms);save();render();return;}
  if(id==='curriculumForm'){const items=store.get('academicCurriculum',[]),subject=String(f.get('subject')).trim();if(items.some(x=>x.subject.toLowerCase()===subject.toLowerCase())){toast('Subject already exists in curriculum.');return;}items.push({id:Date.now(),subject,outcome:String(f.get('outcome')).trim()});store.set('academicCurriculum',items);save();render();return;}
  if (id==='addStu'){
    const v = {name:f.get('name').trim(), cls:f.get('cls').trim(), phone:f.get('phone'), fee:+f.get('fee'),admissionNo:f.get('admissionNo').trim(),enrolled:f.get('enrolled'),roll:+f.get('roll'),guardian:f.get('guardian').trim(),relationship:f.get('relationship').trim(),status:f.get('status')};
    if(students.some(x=>String(x.admissionNo).toLowerCase()===v.admissionNo.toLowerCase()&&String(x.id)!==String(ed||''))){toast('Admission number already exists.');return;}
    if(students.some(x=>x.cls===v.cls&&Number(x.roll)===Number(v.roll)&&String(x.id)!==String(ed||''))){toast('That roll number is already assigned in this class.');return;}
    let student,previousGuardian;
    if (ed){student=students.find(s=>s.id==ed);previousGuardian=student.guardian;Object.assign(student,v);}
    else{const id=Date.now();student={id,studentCode:`STU-${String(id).slice(-6)}`,roll:v.roll||students.filter(s=>s.cls===v.cls).length+1,paid:0,documents:[],academicHistory:[],...v};students.push(student);}
    if(previousGuardian&&previousGuardian.toLowerCase()!==student.guardian.toLowerCase()){
      const oldParent=parents.find(p=>p.name.toLowerCase()===previousGuardian.toLowerCase());
      if(oldParent)oldParent.childIds=(oldParent.childIds||[]).filter(id=>Number(id)!==Number(student.id));
    }
    let parent=parents.find(p=>p.name.toLowerCase()===student.guardian.toLowerCase());
    if(!parent){parent={id:Date.now()+1,name:student.guardian,email:'',phone:student.phone,relationship:student.relationship,childIds:[],portalEnabled:false};parents.push(parent);}
    student.parentId=parent.id;
    parent.childIds=[...new Set([...(parent.childIds||[]).map(Number),Number(student.id)])];
    save();logActivity(`${student.name} student profile saved`);
    toast(ed?'Student updated':'Student added');
    render();return;
  }
  if(id==='documentUpload'){
    const file=f.get('file'),student=currentStudent();
    if(!student){toast('No student profile is linked to this account.');return;}
    if(!(file instanceof File)||!file.size){toast('Choose a document to upload.');return;}
    if(file.size>2*1024*1024){toast('The file is larger than the 2 MB limit.');return;}
    if(!['application/pdf','image/png','image/jpeg'].includes(file.type)){toast('Upload a PDF, PNG or JPEG file.');return;}
    const reader=new FileReader();
    reader.onload=()=>{
      if(typeof reader.result!=='string'){toast('The selected document could not be read.');return;}
      const doc={id:Date.now(),name:String(f.get('category')),fileName:file.name,type:file.type,size:file.size,dataUrl:reader.result,status:'Submitted',uploadedAt:today};
      student.documents.push(doc);
      try{localStorage.setItem('erp_students',JSON.stringify(students));}
      catch{student.documents.pop();toast('Upload could not be saved. Check browser storage and try a smaller file.');return;}
      save();logActivity(`${doc.name} submitted by ${student.name}`);render();toast('Document submitted for Principal verification');
    };
    reader.onerror=()=>toast('The selected document could not be read.');
    reader.readAsDataURL(file);return;
  }
  if(id==='studentAssignmentForm'){
    const student=currentStudent(),assignment=student&&studentAssignmentsFor(student).find(a=>String(a.id)===String(f.get('assignmentId'))),file=f.get('file');
    if(!assignment){toast('Assignment is no longer available.');return;}
    if(!(file instanceof File)||!file.size){toast('Choose a file to submit.');return;}
    if(file.size>2*1024*1024){toast('The file is larger than the 2 MB limit.');return;}
    const allowedTypes=['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/png','image/jpeg'];
    if(!allowedTypes.includes(file.type)&&!/\.(pdf|doc|docx|png|jpe?g)$/i.test(file.name)){toast('Upload a PDF, DOC, DOCX, PNG or JPEG file.');return;}
    const reader=new FileReader();
    reader.onload=()=>{
      if(typeof reader.result!=='string'){toast('The selected assignment file could not be read.');return;}
      const submission={id:Date.now(),assignmentId:assignment.id,studentId:student.id,fileName:file.name,fileData:reader.result,note:String(f.get('note')).trim(),status:'Submitted',feedback:'',submittedAt:new Date().toISOString()};
      studentSubmissions.push(submission);
      try{localStorage.setItem('erp_studentSubmissions',JSON.stringify(studentSubmissions));}
      catch{studentSubmissions.pop();toast('Submission could not be saved. Check browser storage and try a smaller file.');return;}
      save();$('#studentAssignmentDialog')?.close();render();toast('Assignment submitted');
    };
    reader.onerror=()=>toast('The selected assignment file could not be read.');
    reader.readAsDataURL(file);return;
  }
  if(id==='studentLeaveForm'){
    const student=currentStudent(),start=String(f.get('start')),end=String(f.get('end')),reason=String(f.get('reason')).trim();
    if(!student){toast('No student profile is linked to this account.');return;}
    if(start>end){toast('The end date must be on or after the start date.');return;}
    studentLeaves.unshift({id:Date.now(),studentId:student.id,start,end,reason,status:'Pending',message:'Awaiting school review.',createdAt:today});
    save();toast('Leave application submitted');render();return;
  }
  if(id==='parentAddForm'){
    const childIds=f.getAll('childIds').map(Number).filter(id=>students.some(s=>Number(s.id)===id));
    const parent={id:Date.now(),name:String(f.get('name')).trim(),email:String(f.get('email')).trim(),phone:String(f.get('phone')).trim(),relationship:String(f.get('relationship')).trim(),childIds,portalEnabled:false};
    parents.push(parent);
    students.filter(student=>childIds.includes(Number(student.id))).forEach(student=>{
      parents.filter(existing=>existing.id!==parent.id).forEach(existing=>{existing.childIds=(existing.childIds||[]).filter(id=>Number(id)!==Number(student.id));});
      Object.assign(student,{parentId:parent.id,guardian:parent.name,relationship:parent.relationship});
    });
    save();logActivity(`Parent profile created for ${parent.name}`);toast('Parent profile created');render();return;
  }
  if(id==='principalMessageForm'){
    const parent=parents.find(p=>Number(p.id)===Number(f.get('parentId')));
    if(!parent){toast('Select a parent profile.');return;}
    parentMessages.push({id:Date.now(),parentId:parent.id,from:'school',text:String(f.get('text')).trim(),time:new Date().toLocaleString()});
    save();logActivity(`Message sent to ${parent.name}`);toast('Message sent to parent');render();return;
  }
  if(id==='parentMessageForm'){
    const parent=linkedParent();if(!parent?.portalEnabled){toast('Parent portal access is not enabled.');return;}
    parentMessages.push({id:Date.now(),parentId:parent.id,from:'parent',text:String(f.get('text')).trim(),time:new Date().toLocaleString()});
    save();toast('Message sent to the school');render();return;
  }
  if(id==='timetableForm'){
    const teacher=employees.find(employee=>employee.name===String(f.get('teacher')).trim()&&employee.teacherId&&employee.employmentStatus==='Active');
    const cls=String(f.get('class')).trim(),subject=String(f.get('subject')).trim(),day=String(f.get('day')),period=String(f.get('period')).trim(),room=String(f.get('room')||'').trim(),editId=f.dataset.edit;
    if(!teacher||!students.some(student=>student.cls===cls)||!subject||!period){toast('Choose an active teacher, existing class and valid subject/period.');return;}
    const conflict=timetable.find(slot=>String(slot.id)!==String(editId||'')&&slot.day===day&&slot.period===period&&(slot.class===cls||slot.teacher===teacher.name||(room&&slot.room&&slot.room.toLowerCase()===room.toLowerCase())));
    if(conflict){toast(`Schedule conflict: ${conflict.class} / ${conflict.teacher} / ${conflict.room||'no room'} already has this slot.`);return;}
    const record={id:editId?Number(editId):Date.now(),class:cls,day,period,room,subject,teacher:teacher.name,teacherId:teacher.teacherId,employeeId:teacher.id};
    if(editId){const index=timetable.findIndex(slot=>Number(slot.id)===Number(editId));if(index<0)return;timetable[index]=record;}else timetable.push(record);
    save();logActivity(editId?'Timetable subject slot updated':'Timetable subject slot added');toast('Timetable updated');render();return;
  }
  if(id==='examForm'){
    exams.push({id:Date.now(),name:String(f.get('name')).trim(),class:String(f.get('class')).trim(),date:f.get('date'),status:'Scheduled',published:false});
    save();logActivity(`Exam scheduled: ${String(f.get('name')).trim()}`);toast('Exam scheduled');render();return;
  }
  if(id==='marksForm'){
    const max=100,marks=Number(f.get('marks'));
    if(!Number.isFinite(marks)||marks<0||marks>max){toast('Marks must be between 0 and 100.');return;}
    const student=students.find(s=>Number(s.id)===Number(f.get('studentId'))),exam=exams.find(e=>Number(e.id)===Number(f.get('examId')));
    const subject=String(f.get('subject')).trim();
    if(!student||!exam||exam.published||student.cls!==exam.class||!timetable.some(slot=>slot.class===student.cls&&slot.subject===subject)||assessmentResults.some(r=>Number(r.studentId)===Number(student.id)&&Number(r.examId)===Number(exam.id)&&r.subject===subject)){toast('Choose an exam and subject scheduled for the selected student’s class.');return;}
    assessmentResults.push({id:Date.now(),studentId:student.id,examId:exam.id,assessment:String(f.get('assessment')).trim(),subject,marks,max,teacherRemarks:String(f.get('teacherRemarks')).trim(),principalRemarks:'',approved:false,published:false});
    save();logActivity('Assessment marks submitted for approval');toast('Marks saved for approval');render();return;
  }
  if(id==='remarksForm'){
    const sid=Number($('#reportStudent').value),remark=String(f.get('principalRemarks')).trim();
    assessmentResults.filter(r=>r.studentId===sid).forEach(r=>r.principalRemarks=remark);
    save();logActivity(`Principal report remarks saved for ${students.find(s=>s.id===sid)?.name||'student'}`);toast('Principal remarks saved');render();return;
  }
  if(id==='bookForm'){
    const title=String(f.get('title')).trim(),copies=Number(f.get('copies'));if(!title||!Number.isInteger(copies)||copies<1||libraryItems.some(b=>b.title.trim().toLowerCase()===title.toLowerCase())){toast('Enter a unique book title and a valid positive whole-number copy count.');return;}
    libraryItems.push({id:Date.now(),title,category:String(f.get('category')).trim(),copies,issued:0});
    save();logActivity('Library catalogue updated');toast('Book added to catalogue');render();return;
  }
  if(id==='loanForm'){
    const book=libraryItems.find(b=>Number(b.id)===Number(f.get('bookId')));
    const student=students.find(s=>Number(s.id)===Number(f.get('studentId')));if(!book||!student||book.issued>=book.copies||libraryLoans.some(l=>Number(l.studentId)===Number(student.id)&&Number(l.bookId)===Number(book.id)&&['Issued','Reserved'].includes(l.status))){toast('Book is unavailable or this student already has an active loan/reservation.');return;}
    book.issued++;
    libraryLoans.push({id:Date.now(),studentId:Number(f.get('studentId')),bookId:book.id,issued:today,due:addDays(14),status:'Issued'});
    save();logActivity(`Library book issued: ${book.title}`);toast('Book issued');render();return;
  }
  if(id==='reserveForm'){
    const book=libraryItems.find(b=>Number(b.id)===Number(f.get('bookId')));
    const student=students.find(s=>Number(s.id)===Number(f.get('studentId')));
    if(!book||!student||libraryLoans.some(l=>Number(l.studentId)===Number(student.id)&&Number(l.bookId)===Number(book.id)&&['Issued','Reserved'].includes(l.status))){toast('Choose valid records; this student already has an active loan/reservation for the book.');return;}
    libraryLoans.push({id:Date.now(),studentId:student.id,bookId:book.id,issued:today,due:addDays(14),status:'Reserved'});
    save();logActivity(`${book.title} reserved for ${student.name}`);toast('Book reservation added');render();return;
  }
  if(id==='caseForm'){
    const record={id:Date.now(),studentId:Number(f.get('studentId')),category:f.get('category'),summary:String(f.get('summary')).trim(),notes:String(f.get('notes')).trim(),action:String(f.get('action')).trim(),status:'In review',parentContacted:false,date:today,updates:[]};
    disciplineCases.unshift(record);save();logActivity(`Complaint or incident recorded: ${record.category}`);toast('Complaint / incident recorded');render();return;
  }
  if(id==='complaintForm'){
    const student=currentStudent();
    if(!student){toast('No student profile is linked to this account.');return;}
    const record={id:Date.now(),studentId:Number(student.id),category:f.get('category'),summary:String(f.get('summary')).trim(),notes:String(f.get('notes')).trim(),action:'',status:'Submitted',parentContacted:false,date:today,submittedBy:'student',updates:[]};
    disciplineCases.unshift(record);save();toast('Complaint submitted to the school');render();return;
  }
  if (id==='pay'){
    const s = students.find(x=>x.id==f.get('id')), amt = +f.get('amt');
    if (amt > s.fee-s.paid){ toast('Amount is more than the due '+inr(s.fee-s.paid)); return; }
    const id=Date.now(),payment={id,paymentId:id,sid:Number(s.id),studentId:Number(s.id),amt,mode:f.get('mode'),date:today,rcpt:'RC-'+(1001+pays.length)};
    s.paid += amt;pays.push(payment);save();toast('Payment recorded');
  }
  if (id==='rec'){
    const r = recs(P,m), v = {title:f.get('title').trim(), pri:f.get('pri'), owner:f.get('owner').trim(), date:f.get('date'), status:f.get('status')};
    if(f.has('description')){['category','description','image','venue','time'].forEach(k=>{if(f.has(k))v[k]=String(f.get(k)).trim();});}
    if (ed) Object.assign(r.find(z=>z.id==ed), v); else r.push({id:Date.now(), ...v});
    saveRecs(P,m,r); toast(ed?'Record updated':'Record added');
  }
  render();
});
addEventListener('hashchange', () => {
  const next = readRoute();
  if (!next || (next.panel===state.panel && next.mod===state.mod)) return;
  state = next;
  store.set('panel', state.panel);
  render();
});
save();
document.addEventListener('DOMContentLoaded', render); // render once parent.js has loaded
document.addEventListener('click', e => { if (!e.target.closest('#side,#menuBtn')) $('#side').classList.remove('open'); });

// Keep separate ERP tabs in sync when another panel changes shared browser data.
window.addEventListener('storage',event=>{if(state.panel!=='superadmin'&&event.key&&(event.key.startsWith('erp_')||['websiteEnquiries','schoolPublicContent'].includes(event.key)))location.reload();});
