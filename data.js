// Panels → modules → submodules. Text after "|" is the AI opportunity from the blueprint.
// "live" marks modules that have a working demo in app.js.
const PANELS = {
 superadmin:{name:"Super Admin",user:"Platform Admin",mods:{
  "Dashboard":"Platform overview; school statistics; system health; alerts|AI system insights",
  "School Management":"School directory; add school; campuses; activation; subscriptions; data rollover",
  "User & Role Management":"Global users; roles; permissions; role templates; login history|AI access anomaly detection",
  "Global Settings":"Regional settings; academic defaults; board configuration; feature switches; custom fields",
  "Subscription & License":"Plans; renewals; billing records; usage monitoring|AI usage and cost tracking",
  "Integration Management":"APIs; webhooks; SMS; email; payments; biometric; integration logs",
  "System Administration":"Backup; restore; error logs; updates; cache; background queues",
  "Audit & Security":"Audit logs; data change history; login audit; sessions|AI security monitoring",
  "Reports & Analytics":"School usage; user activity; custom reports|Natural-language report assistant",
  "Support & Helpdesk":"Tickets; escalation; knowledge base; announcements|AI ticket classification"}},
 principal:{name:"Principal / Admin",user:"Principal",mods:{
  "Dashboard":"Students and staff; attendance; academic performance; fees; admissions; activities; notifications; approvals; reports and analytics|AI school insights",
  "Student & Guardian Management":"Class-wise student, parent and teacher directory; student profiles; enrollment; guardian links; documents and verification; portal access; promotion; academic history; school-parent communication|AI student summaries; AI parent communication drafting",
  "Admissions Management":"Website enquiries; applications; document verification; approvals; admission fees; student conversion",
  "Academic Management":"Academic years; terms; classes; sections; subjects; teacher allocation; curriculum; calendar; outcomes; year rollover|AI curriculum assistant",
  "Student Attendance":"Period-wise attendance review; teacher submissions; principal corrections; class reports; low-attendance tracking and notifications",
  "ID Card Attendance":"Simulated ID card barcode scanning; automatic daily attendance; parent and teacher alerts; printable student ID cards",
  "Timetable":"Class and section subject scheduling; periods; teacher assignment; class and teacher views; conflict detection|AI conflict detection",
  "Examination & Assessment":"Exam setup and scheduling; assessment; marks; approval; grading; weightage; results; publishing; reports|AI performance insights",
  "Report Cards":"Student report cards; subject marks; grades; percentages; teacher and principal remarks; download and print",
  "Fee Oversight":"Fee structures; collections; dues; concession and refund approvals; fee reports|AI fee insights",
  "Library":"Catalogue; categories; inventory; issue and return; renewals; reservations; fines; reports|AI recommendations",
  "Discipline & Welfare":"Student complaints and replies; incidents; categories; investigation; actions; parent communication; reports|AI pattern flags for review"}},
 teacher:{name:"Teacher",user:"Ms. Sharma",mods:{
  "Dashboard":"Daily teaching schedule; attendance; assignments; assessments; notices",
  "My Classes":"Assigned classes; sections; subjects; student rosters",
  "Student Information":"Assigned student profiles; academic history; support notes",
  "Attendance":"Period-wise attendance for each assigned timetable class; submit each period separately",
  "Timetable":"Assigned daily and weekly subject schedule",
  "Lesson Planning":"Lesson objectives; topics; resources; syllabus coverage",
  "Homework & Learning Materials":"Assignments; due dates; submissions; feedback; notes; resources",
  "Examination & Assessment":"Scheduled exams; assessments; question bank; papers; marks approval",
  "Gradebook & Performance":"Assigned subject marks; grades; class progress; report feedback",
  "Results":"Published report cards for assigned classes; download and print",
  "Parent-Teacher Meetings":"Availability; parent bookings; meeting notes; follow-up",
  "Leave":"Leave applications; approval status; request history",
  "Profile & Development":"Teacher profile; qualifications; training; development history"}},
 student:{name:"Student",user:"Aarav Sharma",mods:{
  "Student Dashboard":"Academic overview; attendance; upcoming assignments and exams; results; fees; school notices and events",
  "Student Profile":"Personal and academic information; parent details; documents; subjects; timetable",
  "Attendance":"Daily summary; period-wise attendance history; attendance percentage; low-attendance alerts (view only)",
  "Homework & Assignments":"Assignment details; attachments; file submission; status; feedback; notes and study resources",
  "Exams & Results":"Exam schedule; published marks; grades; report cards; result history (view only)",
  "Fees & Payments":"Fee structure; dues; payment history; receipts; online payment option",
  "Leave":"Apply for leave; application status; previous applications",
  "Library":"Catalogue; own loans and reservations; due dates; fines",
  "Events & Calendar":"School events; examinations; assignment deadlines; holidays; academic dates"}},
 parent:{name:"Parent",user:"Priya Sharma",mods:{
  "Parent Dashboard":"live",
  "Attendance Monitoring":"live",
  "Academic Performance":"live",
  "Timetable":"live",
  "Fees & Payments":"live",
  "Leave Management":"live",
  "Parent-Teacher Communication":"live",
  "Notifications & Alerts":"live",
  "Calendar & Events":"live",
  "Documents":"live",
  "Parent Support":"live"}},
 accountant:{name:"Accountant",user:"Rakesh Mehta",mods:{
  "Fee Allocation & Billing":"Allocate fees; generate bills; record payments; issue receipts; review history",
  "Finance Dashboard":"Collections; outstanding dues; trends; pending approvals",
  "Financial Reports":"Fee, payment, expense, salary, accounting and compliance reports",
  "Fee Configuration":"Academic years; class fee heads; installments; late fee settings",
  "Fee Dues & Defaulters":"Class-wise dues; overdue balances; reminders and history",
  "Concessions & Scholarships":"Applications; approval workflow; approved fee adjustments",
  "Bank Reconciliation":"School accounts; statement transactions; payment matching",
  "Expense & Payment Management":"Expenses; payroll payments; vendors; budgets; petty cash; approvals",
  "Financial Accounting":"Chart of accounts; cash book; bank book; journals; trial balance",
  "Payroll Coordination":"HR-finalized payroll; salary approvals; disbursement history",
  "Tax & Compliance":"Configurable tax records; filing dates; review and completion history"} },
 hr:{name:"HR",user:"Neha Kapoor",mods:{
  "HR Dashboard":"Workforce overview; department strength; attendance; leave; recruitment; onboarding; payroll; pending approvals|AI workforce insights",
  "Employee Management":"Employee directory; profiles; departments; documents; employment history; employment status|AI document extraction",
  "Recruitment & Hiring":"Requisitions; applicants; screening; interviews; evaluations; offers; hiring approvals|AI candidate matching assistance",
  "Onboarding":"Checklists; joining documents; verification; appointment letters; account creation coordination; progress tracking|AI onboarding guidance",
  "HR Reports & Analytics":"Workforce; attendance; leave; payroll; recruitment; turnover; compliance reports; date and department filters|AI workforce insights",
  "Employee Attendance":"Daily attendance; check-in/out; shifts; overtime; correction requests; history; reports|AI anomaly flags",
  "Leave Management":"Leave policies; balances; applications; approvals; calendar; teacher leave integration; leave reports",
  "Payroll Management & Compliance":"Salary structures; payroll processing; payslips; salary revisions; PF; ESI; TDS; professional tax; filing reminders|AI payroll audit flags",
  "Employee Self-Service":"Profile; leave; attendance; payslips; documents; HR requests; notifications|AI HR policy assistant",
  "Performance & Appraisal":"Appraisal cycles; goals; self-evaluation; manager reviews; approvals; improvement plans|AI structured drafting",
  "Employee Welfare & Engagement":"Feedback; grievances; events; recognition; surveys; resolution tracking|AI survey summaries",
  "Separation & Exit":"Resignation; notice period; exit checklist; clearance; final settlement coordination; exit documents|AI exit summaries"}},
 website:{name:"Public Website",user:"Web Editor",mods:{
  "Dashboard":"Website activity; visitors; admissions; submissions|AI insights",
  "CMS":"Pages; menus; banners; drafts; scheduling; versions|AI drafting",
  "About the School":"Mission; leadership; history; faculty",
  "Academics & Curriculum":"Overview; boards; grades; subjects; policies",
  "Admissions & Enquiry":"Enquiry forms; uploads; status tracking; follow-up|AI chatbot and triage",
  "News & Announcements":"News; articles; featured content; scheduling|AI drafting",
  "Events & Calendar":"Events; open-house registration; gallery",
  "Gallery & Media":"Albums; uploads; categories|AI captions with consent safeguards",
  "Contact & Inquiry":"Forms; departments; map; assignment|AI response drafting",
  "Public FAQs":"FAQ categories; search|AI FAQ assistant",
  "Facilities & Services":"Campus; transport; library; hostel; labs",
  "Careers":"Listings; applications; resume upload|AI extraction for HR review",
  "Portal Access":"Student/parent/teacher/staff login links; recovery",
  "Language & Accessibility":"Language selector; text options|AI translation with review",
  "SEO & Analytics":"Meta tags; sitemap; page performance|AI content-gap suggestions",
  "Privacy & Security":"Privacy policy; consent; spam protection; audit"}}
};

// Overview pages whose folder name differs from the module's slug (modules/<panel>/<folder>/index.html).
// Modules not listed here use slug(module name) as the folder.
const MODULE_FOLDERS = {
 superadmin:{"Support & Helpdesk":"support-helpdesk"},
 student:{"Student Dashboard":"dashboard","Student Profile":"profile","Events & Calendar":"calendar-events"},
 accountant:{"Fee Allocation & Billing":"student-fee-allocation","Finance Dashboard":"dashboard","Financial Reports":"financial-reports","Fee Dues & Defaulters":"dues-defaulters","Expense & Payment Management":"expenses","Payroll Coordination":"payroll-coordination","Tax & Compliance":"tax-compliance"},
 hr:{"HR Dashboard":"dashboard","Employee Management":"employees","Payroll Management & Compliance":"payroll"},
 website:{"Privacy & Security":"privacy-security"},
};

// ---------------------------------------------------------------------------
// Website content (News & Announcements, Events & Calendar).
// Single source of truth shared by the ERP (Website panel records) and the Public Website.
// The records live in localStorage under the ERP's own keys (erp_rec_website_<module>), so edits
// made in the ERP appear on the public pages. Seed data is used only while nothing is stored.
// Record fields: id, title, pri, owner, date, status, description, category, image,
//   and for events: venue, time. "Approved", "Completed" and "Published" mean visible on the public
//   website; any other status (Pending, In progress, Unpublished, Cancelled) is hidden.
const WEBSITE_CONTENT_KEYS = {news:'erp_rec_website_News & Announcements', events:'erp_rec_website_Events & Calendar'};
const WEBSITE_PUBLISHED = ['Approved','Completed','Published'];
function websiteContentSeed(kind){
  const soon = n => { const d = new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const n = (id,date,category,title,description,owner,pri) => ({id,title,pri:pri||'Medium',owner:owner||'School Office',date,status:'Approved',description,category,image:''});
  const e = (id,date,category,title,venue,time,description,owner) => ({id,title,pri:'Medium',owner:owner||'School Office',date,status:'Approved',description,category,venue,time,image:''});
  if(kind==='news') return [
    n(1,'2026-11-30','Announcement','Winter break dates announced','School closes for winter break from 25 Dec 2026 and reopens on 04 Jan 2027. The Term 2 Assessment for Class 4-A begins on 12 Jan.','School Office','High'),
    {id:2,title:'Library reading week',pri:'Medium',owner:'Library',date:soon(8),status:'Approved',description:'Students are invited to take part in the school reading week.',category:'Campus',image:''},
    n(3,'2026-11-24','Achievement','Our robotics team wins the regional championship','Students from Grades 8–10 took first place with an autonomous waste-sorting robot. The team now qualifies for the state finals in January.','Activities Office'),
    n(4,'2026-11-18','Admissions','Admissions open for the 2027–28 academic year','Applications are now open for Nursery to Grade 11. Seats are limited in each class, and the first open house is on 10 Dec 2026.','Admissions Office'),
    n(5,'2026-11-09','Campus','New digital library and innovation lab inaugurated','A modern learning space with books, computers and maker tools for every grade.','Library'),
    n(6,'2026-10-28','Achievement','Students bring home medals from the district swimming meet','Aarav Sharma of Class 4-A and Isha Kapoor of Class 6-A won medals in their events.','Activities Office'),
    n(7,'2026-10-15','Announcement','Parent–teacher meeting schedule for December','Class-wise slots are published on the school notice board and the parent portal. The meeting is on 20 Dec 2026.','School Office')
  ];
  if(kind==='events') return [
    {id:1,title:'Sports Day',pri:'Medium',owner:'Activities Office',date:'2027-03-08',status:'Approved',description:'Track and field events, house competitions and prize distribution.',category:'School event',venue:'School Grounds',time:'08:30 AM',image:''},
    {id:2,title:'Winter break begins',pri:'High',owner:'School Office',date:'2026-12-25',status:'Approved',description:'School reopens on 04 Jan 2027.',category:'Holiday',venue:'Whole school',time:'All day',image:''},
    e(3,'2026-12-10','School event','Admissions Open House','Main Auditorium','10:00 AM','Meet teachers, tour the campus and ask the admissions team your questions.','Admissions Office'),
    e(4,'2026-12-15','School event','Winter Science Fair','Science Block','10:00 AM','Student projects from Grades 6–10, open to parents and visitors.','Activities Office'),
    e(5,'2026-12-20','Parent meeting','Parent–Teacher Meeting','Classrooms','09:00 AM','Review your child’s progress with class teachers.'),
    e(6,'2027-01-04','Academic date','Term 2 begins','Whole school','08:00 AM','First day of Term 2.'),
    e(7,'2027-01-12','Examination','Term 2 Assessment · Class 4-A','Exam Hall','09:00 AM','The Term 2 Assessment for Class 4-A begins.'),
    e(8,'2027-01-26','School event','Republic Day Celebration','School Grounds','08:00 AM','Flag hoisting, march past and cultural programme.','Activities Office'),
    e(9,'2027-02-15','School event','Annual Day','Main Auditorium','05:00 PM','An evening of music, dance and drama by our students.','Activities Office')
  ];
  return [];
}
// Earlier builds seeded only these two placeholder rows per module; treat them as "not customised yet".
function websiteContentIsLegacySeed(kind,list){
  const old = kind==='news' ? ['Winter break dates and school reopening','Library reading week'] : ['School sports day','Winter break'];
  return Array.isArray(list) && list.length===2 && list.every((r,i)=>r && r.id===i+1 && r.title===old[i] && r.description!==undefined && r.category===undefined);
}
// All stored records for a kind (seed data when nothing has been stored yet). Never writes storage.
function websiteContentRecords(kind){
  try{
    const saved = JSON.parse(localStorage.getItem(WEBSITE_CONTENT_KEYS[kind]));
    if(Array.isArray(saved) && !websiteContentIsLegacySeed(kind,saved)) return saved;
  }catch(error){}
  return websiteContentSeed(kind);
}
// Published records in the shape the public pages use: {id,c,d,t,x,img[,p,h]}.
function publicWebsiteContent(){
  const ok = r => r && WEBSITE_PUBLISHED.includes(r.status) && r.title && r.date;
  const news = websiteContentRecords('news').filter(ok).map(r=>({id:r.id,c:r.category||'Announcement',d:r.date,t:r.title,x:r.description||'',img:r.image||''}));
  const events = websiteContentRecords('events').filter(ok).map(r=>({id:r.id,c:r.category||'School event',d:r.date,t:r.title,x:r.description||'',p:r.venue||'',h:r.time||'',img:r.image||'',type:r.category||'School event'}));
  news.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
  events.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  return {news,events};
}
