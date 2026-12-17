// Super Admin panel - core layer (vanilla JS, localStorage only; no backend, no real authentication).
// Loaded after app.js and parent.js. It reuses the shared helpers from app.js (store, esc, toast, render, goTo,
// today, addDays, downloadCSV) and keeps all Super Admin data under its own localStorage keys (erp_sa_*),
// so the data of the other panels is never touched. "Reset demo data" in the sidebar clears these keys too.

const SA = {d:{}, ui:{tab:{}, f:{}, modalFn:null, confirm:null, lastMod:''}, views:{}, tabs:{}, lists:{}, act:{}, chg:{}, forms:{}, qGroup:{}, ACTOR:'USR-001'};

// ---------- small helpers ----------
const saE = v => esc(v ?? '');
const saHrs = h => new Date(Date.now() - h * 36e5).toISOString();
const saNow = () => new Date().toISOString();
const saFmtD = d => { if (!d) return '—'; const x = new Date(String(d).length <= 10 ? d + 'T00:00' : d); return isNaN(x) ? saE(d) : x.toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}); };
const saFmtDT = d => { const x = new Date(d); return isNaN(x) ? '—' : x.toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'}); };
const saAgo = iso => { if (!iso) return 'Never'; const m = Math.round((Date.now() - new Date(iso)) / 6e4); if (m < 1) return 'Just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return Math.round(h / 24) + ' d ago'; };
const saDaysLeft = date => Math.round((new Date(date + 'T00:00') - new Date(today + 'T00:00')) / 864e5);
const saPlusDays = (date, n) => { const x = new Date(date + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const saNum = n => Number(n || 0).toLocaleString('en-IN');
const saPct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
const saNext = (prefix, list, start = 1) => { const n = list.reduce((mx, x) => Math.max(mx, parseInt(String(x.id).split('-').pop(), 10) || 0), start - 1) + 1; return prefix + '-' + String(n).padStart(3, '0'); };

// ---------- reference data ----------
const SA_ROLES = [
  ['Super Admin', 'Platform', 'Full control of the platform: schools, billing, integrations and system settings.'],
  ['Platform Support', 'Platform', 'Works support tickets, announcements and read-only school diagnostics.'],
  ['School Admin', 'School', 'Manages configuration, users and records inside one school.'],
  ['Principal', 'School', 'Academic and administrative head of one school; approvals and oversight.'],
  ['HR Manager', 'School', 'Staff records, recruitment, leave and payroll for one school.'],
  ['Accountant', 'School', 'Fees, payments, expenses and financial reports for one school.'],
  ['Teacher', 'School', 'Classes, attendance, homework, marks and parent communication.']
];
const SA_PERMS = ['Manage schools', 'Manage users & roles', 'Manage subscriptions', 'Manage integrations', 'System administration', 'View audit & security', 'Manage support tickets', 'View platform reports', 'Manage school settings', 'Manage school users', 'View school data', 'Manage fees & payments'];
const SA_BOARDS = ['CBSE', 'ICSE', 'IGCSE', 'IB', 'State Board'];
const SA_TYPES = ['Private', 'Government-Aided', 'International', 'Trust-run'];
const SA_TICKET_CATS = ['Billing & Subscription', 'Technical Issue', 'Account & Access', 'Data & Reports', 'Integration', 'Feature Request', 'Training & Onboarding'];
const SA_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const SA_TICKET_STATUS = ['Open', 'In Progress', 'Awaiting School', 'Resolved', 'Closed'];
const SA_SLA_HOURS = {Critical: 4, High: 8, Medium: 24, Low: 72};
const SA_AUDIT_CATS = ['Authentication', 'School Management', 'User Management', 'Subscription', 'Integration', 'System', 'Security', 'Support', 'Settings', 'Reports'];

// ---------- seed data (created once, then persisted) ----------
function saSeed() {
  const D = n => addDays(n);
  const U = (id, name, email, role, school, status, desig, lh, tfa, phone, cd) => ({id, name, email, role, scope: (role === 'Super Admin' || role === 'Platform Support') ? 'Platform' : 'School', schoolId: school || '', status, designation: desig, lastLogin: lh == null ? null : saHrs(lh), twoFA: !!tfa, phone: phone || '', createdAt: D(-(cd || 200))});
  const S = (id, name, code, type, board, status, est, address, city, state, pin, phone, email, web, pid, aid, students, staff, campuses, created) => ({id, name, code, type, board, status, established: est, address, city, state, pincode: pin, phone, email, website: web, principalId: pid, adminId: aid, students, staff, campuses, academicYear: '2026-27', createdAt: created});
  const users = [
    U('USR-001', 'Platform Admin', 'admin@edunext-erp.in', 'Super Admin', '', 'Active', 'Platform Owner', 0.4, 1, '9880011001', 900),
    U('USR-002', 'Rhea Malhotra', 'rhea.malhotra@edunext-erp.in', 'Super Admin', '', 'Active', 'Platform Operations Lead', 6, 1, '9880011002', 700),
    U('USR-003', 'Karthik Subramanian', 'karthik.s@edunext-erp.in', 'Platform Support', '', 'Active', 'Support Team Lead', 3, 1, '9880011003', 620),
    U('USR-004', 'Pooja Desai', 'pooja.desai@edunext-erp.in', 'Platform Support', '', 'Active', 'Support Engineer', 9, 0, '9880011004', 410),
    U('USR-010', 'Dr. Suresh Menon', 'principal@edunext.school', 'Principal', 'SCH-001', 'Active', 'Principal', 4, 1, '9845012301', 1100),
    U('USR-011', 'Kavya Raghunathan', 'admin@edunext.school', 'School Admin', 'SCH-001', 'Active', 'School Administrator', 2, 1, '9845012302', 1100),
    U('USR-012', 'Neha Kapoor', 'hr@edunext.school', 'HR Manager', 'SCH-001', 'Active', 'HR Manager', 27, 0, '9845012303', 900),
    U('USR-013', 'Rakesh Mehta', 'accounts@edunext.school', 'Accountant', 'SCH-001', 'Active', 'Senior Accountant', 50, 0, '9845012304', 900),
    U('USR-014', 'Anjali Sharma', 'anjali.sharma@edunext.school', 'Teacher', 'SCH-001', 'Active', 'Class Teacher, Grade 4', 5, 0, '9845012305', 800),
    U('USR-020', "Dr. Fiona D'Souza", 'principal@greenfield.edu.in', 'Principal', 'SCH-002', 'Active', 'Principal', 20, 1, '9822034001', 1300),
    U('USR-021', 'Rohit Kulkarni', 'admin@greenfield.edu.in', 'School Admin', 'SCH-002', 'Active', 'School Administrator', 8, 1, '9822034002', 1300),
    U('USR-022', 'Sneha Patwardhan', 'hr@greenfield.edu.in', 'HR Manager', 'SCH-002', 'Active', 'HR Manager', 72, 0, '9822034003', 700),
    U('USR-030', 'Fr. Joseph Fernandes', 'principal@stxaviers-mumbai.edu.in', 'Principal', 'SCH-003', 'Active', 'Principal', 12, 1, '9820145001', 95),
    U('USR-031', 'Marian Dias', 'admin@stxaviers-mumbai.edu.in', 'School Admin', 'SCH-003', 'Active', 'School Administrator', 1.6, 1, '9820145002', 95),
    U('USR-032', 'Alan Pereira', 'accounts@stxaviers-mumbai.edu.in', 'Accountant', 'SCH-003', 'Active', 'Accounts Officer', 30, 0, '9820145003', 95),
    U('USR-040', 'Dr. Sunita Bhatia', 'principal@dhps.edu.in', 'Principal', 'SCH-004', 'Active', 'Principal', 16, 1, '9811200401', 1250),
    U('USR-041', 'Manish Arora', 'admin@dhps.edu.in', 'School Admin', 'SCH-004', 'Active', 'School Administrator', 3, 1, '9811200402', 1250),
    U('USR-042', 'Preeti Singhal', 'hr@dhps.edu.in', 'HR Manager', 'SCH-004', 'Locked', 'HR Manager', 26, 0, '9811200403', 900),
    U('USR-050', 'Venkat Reddy', 'principal@sunrisemodel.edu.in', 'Principal', 'SCH-005', 'Active', 'Principal', 10, 0, '9849050001', 12),
    U('USR-051', 'Lakshmi Prasanna', 'admin@sunrisemodel.edu.in', 'School Admin', 'SCH-005', 'Active', 'School Administrator', 4, 0, '9849050002', 12),
    U('USR-060', 'Ratna Banerjee', 'principal@lotusvalley.edu.in', 'Principal', 'SCH-006', 'Inactive', 'Principal', 900, 0, '9831060001', 760),
    U('USR-061', 'Soumya Ghosh', 'admin@lotusvalley.edu.in', 'School Admin', 'SCH-006', 'Inactive', 'School Administrator', 930, 0, '9831060002', 760),
    U('USR-070', 'Hari Singh Shekhawat', 'principal@aravalli-school.in', 'Principal', 'SCH-007', 'Inactive', 'Principal', 420, 0, '9829070001', 740),
    U('USR-071', 'Deepak Joshi', 'admin@aravalli-school.in', 'School Admin', 'SCH-007', 'Inactive', 'Office Superintendent', 440, 0, '9829070002', 740),
    U('USR-080', 'Vijaya Lakshmi', 'principal@oakridge-chennai.edu.in', 'Principal', 'SCH-008', 'Active', 'Principal', 18, 1, '9840080001', 450),
    U('USR-081', 'Arvind Krishnan', 'admin@oakridge-chennai.edu.in', 'School Admin', 'SCH-008', 'Active', 'School Administrator', 7, 1, '9840080002', 450),
    U('USR-082', 'Meenal Iyer', 'accounts@oakridge-chennai.edu.in', 'Accountant', 'SCH-008', 'Active', 'Accounts Officer', 40, 0, '9840080003', 450)
  ];
  ['USR-060', 'USR-061', 'USR-070', 'USR-071'].forEach(id => { users.find(u => u.id === id).cascade = true; });

  const schools = [
    S('SCH-001', 'EduNext School', 'EDN-BLR-01', 'Private', 'CBSE', 'Active', 2004, '12, Palace Road, Vasanth Nagar', 'Bengaluru', 'Karnataka', '560052', '9845012345', 'office@edunext.school', 'https://www.edunext.school', 'USR-010', 'USR-011', 1240, 96, [{name: 'Main Campus', address: 'Palace Road, Vasanth Nagar, Bengaluru'}, {name: 'Junior Wing', address: 'Cunningham Road, Bengaluru'}], '2023-06-12'),
    S('SCH-002', 'Greenfield International Academy', 'GIA-PUN-02', 'International', 'IGCSE', 'Active', 2011, '44, Baner Road', 'Pune', 'Maharashtra', '411045', '9822034000', 'info@greenfield.edu.in', 'https://www.greenfield.edu.in', 'USR-020', 'USR-021', 860, 74, [{name: 'Baner Campus', address: 'Baner Road, Pune'}], '2022-04-02'),
    S('SCH-003', "St. Xavier's Public School", 'SXP-MUM-03', 'Private', 'ICSE', 'Active', 1962, '18, Hill Road, Bandra West', 'Mumbai', 'Maharashtra', '400050', '9820145000', 'office@stxaviers-mumbai.edu.in', 'https://www.stxaviers-mumbai.edu.in', 'USR-030', 'USR-031', 1520, 118, [{name: 'Senior School', address: 'Hill Road, Bandra West, Mumbai'}, {name: 'Primary Wing', address: 'Carter Road, Bandra West, Mumbai'}], '2026-09-08'),
    S('SCH-004', 'Delhi Heritage Public School', 'DHP-DEL-04', 'Private', 'CBSE', 'Active', 1989, 'Sector 12, Dwarka', 'New Delhi', 'Delhi', '110075', '9811200400', 'office@dhps.edu.in', 'https://www.dhps.edu.in', 'USR-040', 'USR-041', 1980, 140, [{name: 'Dwarka Campus', address: 'Sector 12, Dwarka, New Delhi'}, {name: 'Vasant Kunj Campus', address: 'Sector C, Vasant Kunj, New Delhi'}], '2021-03-18'),
    S('SCH-005', 'Sunrise Model School', 'SMS-HYD-05', 'Private', 'State Board', 'Active', 2016, 'Plot 21, Madhapur Main Road', 'Hyderabad', 'Telangana', '500081', '9849050000', 'hello@sunrisemodel.edu.in', 'https://www.sunrisemodel.edu.in', 'USR-050', 'USR-051', 540, 42, [{name: 'Madhapur Campus', address: 'Madhapur Main Road, Hyderabad'}], D(-10)),
    S('SCH-006', 'Lotus Valley School', 'LVS-KOL-06', 'Private', 'ICSE', 'Suspended', 1998, 'EC Block, Salt Lake City', 'Kolkata', 'West Bengal', '700091', '9831060000', 'office@lotusvalley.edu.in', 'https://www.lotusvalley.edu.in', 'USR-060', 'USR-061', 720, 58, [{name: 'Salt Lake Campus', address: 'EC Block, Salt Lake City, Kolkata'}], '2020-08-24'),
    S('SCH-007', 'Aravalli Government Aided School', 'AGA-JPR-07', 'Government-Aided', 'State Board', 'Inactive', 1975, '22, Mansarovar Colony', 'Jaipur', 'Rajasthan', '302020', '9829070000', 'office@aravalli-school.in', '', 'USR-070', 'USR-071', 430, 31, [{name: 'Main Campus', address: 'Mansarovar Colony, Jaipur'}], '2020-05-09'),
    S('SCH-008', 'Oakridge Learning Centre', 'OLC-CHE-08', 'Private', 'CBSE', 'Active', 2009, '7, Velachery Main Road', 'Chennai', 'Tamil Nadu', '600042', '9840080000', 'info@oakridge-chennai.edu.in', 'https://www.oakridge-chennai.edu.in', 'USR-080', 'USR-081', 690, 52, [{name: 'Velachery Campus', address: 'Velachery Main Road, Chennai'}], '2026-08-07')
  ];

  const plans = [
    {id: 'PLN-STR', name: 'Starter', price: 60000, maxStudents: 500, maxStaff: 40, storage: 20, sms: 5000, features: ['Core modules: students, attendance, fees', 'Student and parent portals', 'Email support', 'Daily backups']},
    {id: 'PLN-STD', name: 'Standard', price: 140000, maxStudents: 1000, maxStaff: 80, storage: 100, sms: 20000, features: ['Everything in Starter', 'HR and payroll', 'Library and timetable', 'Biometric attendance', 'Priority email support']},
    {id: 'PLN-PRM', name: 'Premium', price: 260000, maxStudents: 2000, maxStaff: 160, storage: 300, sms: 60000, features: ['Everything in Standard', 'Advanced analytics', 'Online fee payments', 'AI insights', 'Phone support in business hours']},
    {id: 'PLN-ENT', name: 'Enterprise', price: 450000, maxStudents: 5000, maxStaff: 400, storage: 1000, sms: 200000, features: ['Everything in Premium', 'Multi-campus management', 'Dedicated account manager', 'Custom integrations and API', '24x7 priority support']}
  ];

  const sub = (n, school, plan, status, start, expiry, auto, amount) => ({id: 'SUB-' + n, schoolId: school, planId: plan, status, start: D(start), expiry: D(expiry), autoRenew: auto, amount, cycle: status === 'Trial' ? 'Trial (30 days)' : 'Annual'});
  const subs = [
    sub('001', 'SCH-001', 'PLN-PRM', 'Active', -200, 165, true, 260000),
    sub('002', 'SCH-002', 'PLN-PRM', 'Active', -320, 45, true, 260000),
    sub('003', 'SCH-003', 'PLN-ENT', 'Active', -90, 275, true, 450000),
    sub('004', 'SCH-004', 'PLN-ENT', 'Active', -350, 15, false, 450000),
    sub('005', 'SCH-005', 'PLN-STD', 'Trial', -10, 20, false, 0),
    sub('006', 'SCH-006', 'PLN-STD', 'Suspended', -400, -35, false, 140000),
    sub('007', 'SCH-007', 'PLN-STR', 'Expired', -380, -15, false, 60000),
    sub('008', 'SCH-008', 'PLN-STD', 'Active', -120, 245, true, 140000)
  ];
  subs.find(s => s.id === 'SUB-006').prevStatus = 'Active';

  const H = (n, school, day, action, from, to, amount, by, note, inv) => ({id: 'SH-' + String(n).padStart(3, '0'), schoolId: school, date: D(day), action, from, to, amount, by, note, invoice: inv || ''});
  const subHistory = [
    H(1, 'SCH-001', -565, 'Subscription created', null, 'PLN-STD', 140000, 'Rhea Malhotra', 'Onboarding contract signed.', 'INV-2025-0101'),
    H(2, 'SCH-001', -200, 'Upgraded', 'PLN-STD', 'PLN-PRM', 260000, 'Rhea Malhotra', 'Upgraded at renewal for online fee payments and AI insights.', 'INV-2026-0112'),
    H(3, 'SCH-002', -685, 'Subscription created', null, 'PLN-PRM', 260000, 'Rhea Malhotra', 'Annual Premium subscription started.', 'INV-2025-0188'),
    H(4, 'SCH-002', -320, 'Renewed', 'PLN-PRM', 'PLN-PRM', 260000, 'Platform Admin', 'Annual renewal processed.', 'INV-2026-0023'),
    H(5, 'SCH-003', -90, 'Subscription created', null, 'PLN-ENT', 450000, 'Platform Admin', 'Migrated from a legacy contract; two campuses onboarded.', 'INV-2026-0140'),
    H(6, 'SCH-004', -715, 'Subscription created', null, 'PLN-PRM', 260000, 'Rhea Malhotra', 'Annual Premium subscription started.', 'INV-2025-0166'),
    H(7, 'SCH-004', -350, 'Upgraded', 'PLN-PRM', 'PLN-ENT', 450000, 'Platform Admin', 'Upgraded for second campus and API access.', 'INV-2026-0017'),
    H(8, 'SCH-005', -10, 'Trial started', null, 'PLN-STD', 0, 'Rhea Malhotra', '30-day Standard trial opened after demo.', ''),
    H(9, 'SCH-006', -765, 'Subscription created', null, 'PLN-STD', 140000, 'Rhea Malhotra', 'Annual Standard subscription started.', 'INV-2025-0071'),
    H(10, 'SCH-006', -400, 'Renewed', 'PLN-STD', 'PLN-STD', 140000, 'Platform Admin', 'Annual renewal processed.', 'INV-2025-0204'),
    H(11, 'SCH-006', -35, 'Suspended', 'PLN-STD', 'PLN-STD', 0, 'Platform Admin', 'Suspended after the renewal invoice stayed unpaid.', ''),
    H(12, 'SCH-007', -745, 'Subscription created', null, 'PLN-STR', 60000, 'Rhea Malhotra', 'Annual Starter subscription started.', 'INV-2025-0058'),
    H(13, 'SCH-007', -380, 'Renewed', 'PLN-STR', 'PLN-STR', 60000, 'Platform Admin', 'Annual renewal processed.', 'INV-2025-0211'),
    H(14, 'SCH-007', -15, 'Expired', 'PLN-STR', 'PLN-STR', 0, 'System', 'Subscription lapsed; school deactivated at the school’s request.', ''),
    H(15, 'SCH-008', -120, 'Subscription created', null, 'PLN-STD', 140000, 'Rhea Malhotra', 'Annual Standard subscription started.', 'INV-2026-0098')
  ];

  const A = (hrs, actor, cat, action, school, desc, status, extra) => Object.assign({time: saHrs(hrs), actorId: actor, category: cat, action, school: school || '', desc, status: status || 'Success', ip: '10.20.4.18'}, extra || {});
  const auditRaw = [
    A(0.4, 'USR-001', 'Authentication', 'Signed in', '', 'Platform Admin signed in (password and two-factor).', 'Success', {ip: '49.37.211.18'}),
    A(1.2, 'USR-003', 'Support', 'Ticket reply sent', 'SCH-002', 'Replied on TKT-1051: gateway timeouts are being investigated with the payment provider.', 'Success', {target: 'TKT-1051'}),
    A(2.5, 'USR-001', 'Subscription', 'Renewal reminder sent', 'SCH-004', 'Renewal reminder sent to Manish Arora. Enterprise plan expires in 15 days.', 'Success', {target: 'SUB-004'}),
    A(4, 'USR-003', 'Support', 'Ticket assigned', 'SCH-001', 'TKT-1048 assigned to Pooja Desai.', 'Success', {target: 'TKT-1048', changes: [{field: 'Assignee', from: 'Unassigned', to: 'Pooja Desai'}]}),
    A(5.5, 'USR-002', 'Integration', 'Connection test', '', 'Connection test for Razorpay completed with elevated latency (Degraded).', 'Warning', {target: 'INT-07'}),
    A(7, 'USR-002', 'User Management', 'Two-factor enforced', 'SCH-002', 'Two-factor sign-in confirmed for Rohit Kulkarni and Dr. Fiona D\'Souza.', 'Success', {target: 'USR-021'}),
    A(9, 'USR-004', 'Support', 'Ticket status changed', 'SCH-005', 'TKT-1044 marked Resolved after the admin training session.', 'Success', {target: 'TKT-1044', changes: [{field: 'Status', from: 'In Progress', to: 'Resolved'}]}),
    A(11, 'USR-001', 'System', 'Backup completed', '', 'Scheduled backup BKP-0106 completed for all schools (2.4 GB).', 'Success', {target: 'BKP-0106', actorName: 'System scheduler'}),
    A(14, 'USR-003', 'User Management', 'Account support', 'SCH-004', 'Identity check started for locked account of Preeti Singhal (TKT-1047).', 'Success', {target: 'USR-042'}),
    A(26, '', 'Security', 'Account locked', 'SCH-004', 'Account of Preeti Singhal locked after 5 consecutive failed sign-in attempts.', 'Warning', {target: 'USR-042', actorName: 'Security policy', ip: '182.73.19.201'}),
    A(30, '', 'Security', 'Suspicious sign-in blocked', '', 'Sign-in attempts for admin@edunext-erp.in from an unrecognised network were blocked.', 'Failed', {target: 'USR-001', actorName: 'Unknown (185.220.101.34)', ip: '185.220.101.34'}),
    A(36, 'USR-002', 'Settings', 'Feature switch changed', '', 'Feature switch "AI insights" enabled platform-wide.', 'Success', {target: 'ai-insights', changes: [{field: 'AI insights', from: 'Off', to: 'On'}]}),
    A(48, 'USR-001', 'Subscription', 'Plan assigned', 'SCH-008', 'Standard plan confirmed for Oakridge Learning Centre after plan review.', 'Success', {target: 'SUB-008'}),
    A(52, 'USR-002', 'User Management', 'User created', 'SCH-008', 'Meenal Iyer added as Accountant for Oakridge Learning Centre.', 'Success', {target: 'USR-082', changes: [{field: 'Role', from: '—', to: 'Accountant'}]}),
    A(60, 'USR-001', 'Integration', 'Integration enabled', '', 'Amazon SES email delivery re-enabled after domain verification.', 'Success', {target: 'INT-05', changes: [{field: 'Enabled', from: 'No', to: 'Yes'}]}),
    A(75, 'USR-003', 'Support', 'Ticket created', 'SCH-002', 'TKT-1051 logged by Rohit Kulkarni: online fee payments failing with gateway timeout.', 'Success', {target: 'TKT-1051'}),
    A(90, 'USR-001', 'Security', 'Session terminated', '', 'Idle session of Platform Support user ended by an administrator.', 'Success', {target: 'SES-09'}),
    A(100, 'USR-002', 'Reports', 'Report exported', '', 'School usage report exported as CSV.', 'Success', {target: 'School usage'}),
    A(120, 'USR-002', 'System', 'Cache cleared', '', 'Report snapshot cache cleared (38 MB freed).', 'Success', {target: 'Report snapshots'}),
    A(150, 'USR-001', 'System', 'Update installed', '', 'Platform updated to v4.8.2 (fee receipt improvements and security fixes).', 'Success', {target: 'v4.8.2', changes: [{field: 'Platform version', from: 'v4.8.1', to: 'v4.8.2'}]}),
    A(170, 'USR-002', 'Settings', 'Regional setting changed', '', 'Default date format confirmed as DD/MM/YYYY for all schools.', 'Success', {target: 'dateFormat'}),
    A(200, 'USR-001', 'Authentication', 'Signed in', '', 'Platform Admin signed in (password and two-factor).', 'Success', {ip: '49.37.211.18'}),
    A(240, 'USR-002', 'School Management', 'School created', 'SCH-005', 'Sunrise Model School onboarded with a 30-day Standard trial.', 'Success', {target: 'SMS-HYD-05', changes: [{field: 'Status', from: '—', to: 'Active'}, {field: 'Plan', from: '—', to: 'Standard (Trial)'}]}),
    A(262, 'USR-002', 'User Management', 'User created', 'SCH-005', 'Venkat Reddy (Principal) and Lakshmi Prasanna (School Admin) added for Sunrise Model School.', 'Success', {target: 'USR-050'}),
    A(300, 'USR-003', 'Support', 'Ticket escalated', 'SCH-006', 'TKT-1042 escalated to L2 (billing review) by Karthik Subramanian.', 'Warning', {target: 'TKT-1042', changes: [{field: 'Escalation', from: 'None', to: 'L2'}]}),
    A(330, 'USR-001', 'Integration', 'Integration disconnected', '', 'PayU payments disconnected (not in use by any active school).', 'Success', {target: 'INT-08', changes: [{field: 'Status', from: 'Connected', to: 'Disconnected'}]}),
    A(360, 'USR-001', 'School Management', 'School deactivated', 'SCH-007', 'Aravalli Government Aided School deactivated at the school’s request.', 'Warning', {target: 'AGA-JPR-07', changes: [{field: 'Status', from: 'Active', to: 'Inactive'}]}),
    A(380, 'USR-001', 'Subscription', 'Subscription expired', 'SCH-007', 'Starter subscription lapsed without renewal.', 'Warning', {target: 'SUB-007', actorName: 'System'}),
    A(480, 'USR-002', 'Security', 'Role permissions reviewed', '', 'Permission matrix reviewed; no changes were required.', 'Success', {target: 'Roles'}),
    A(560, 'USR-003', 'User Management', 'User status changed', 'SCH-003', 'Alan Pereira reactivated after a leave of absence.', 'Success', {target: 'USR-032', changes: [{field: 'Status', from: 'Inactive', to: 'Active'}]}),
    A(700, 'USR-002', 'Subscription', 'Plan assigned', 'SCH-003', 'Enterprise plan assigned to St. Xavier\'s Public School after contract migration.', 'Success', {target: 'SUB-003'}),
    A(840, 'USR-001', 'School Management', 'School suspended', 'SCH-006', 'Lotus Valley School suspended after the renewal invoice stayed unpaid.', 'Warning', {target: 'LVS-KOL-06', changes: [{field: 'Status', from: 'Active', to: 'Suspended'}]}),
    A(860, 'USR-001', 'Subscription', 'Subscription suspended', 'SCH-006', 'Standard subscription suspended along with the school.', 'Warning', {target: 'SUB-006', changes: [{field: 'Subscription', from: 'Active', to: 'Suspended'}]})
  ];
  const audit = auditRaw.map((a, i) => Object.assign({id: 'AUD-' + (2000 + auditRaw.length - i)}, a));

  const L = (h, uid, result, ip, device, loc, who) => ({time: saHrs(h), userId: uid, who: who || '', result, ip, device, location: loc});
  const logins = [
    L(0.4, 'USR-001', 'Success', '49.37.211.18', 'Chrome · macOS', 'Bengaluru, IN'),
    L(1.6, 'USR-031', 'Success', '103.77.42.9', 'Chrome · Windows', 'Mumbai, IN'),
    L(2, 'USR-011', 'Success', '106.51.88.20', 'Edge · Windows', 'Bengaluru, IN'),
    L(3, 'USR-003', 'Success', '49.37.211.44', 'Firefox · Ubuntu', 'Bengaluru, IN'),
    L(4, 'USR-010', 'Success', '106.51.88.31', 'Safari · iPad', 'Bengaluru, IN'),
    L(6, 'USR-002', 'Success', '49.205.77.12', 'Chrome · macOS', 'Hyderabad, IN'),
    L(8, 'USR-021', 'Success', '117.200.14.66', 'Chrome · Windows', 'Pune, IN'),
    L(9, 'USR-004', 'Success', '49.37.211.52', 'Chrome · Windows', 'Bengaluru, IN'),
    L(12, 'USR-030', 'Success', '103.77.42.77', 'Safari · macOS', 'Mumbai, IN'),
    L(16, 'USR-040', 'Success', '122.162.9.140', 'Chrome · Windows', 'New Delhi, IN'),
    L(18, 'USR-080', 'Success', '106.208.50.3', 'Chrome · Android', 'Chennai, IN'),
    L(26, 'USR-042', 'Locked', '182.73.19.201', 'Chrome · Windows', 'New Delhi, IN'),
    L(26.1, 'USR-042', 'Failed', '182.73.19.201', 'Chrome · Windows', 'New Delhi, IN'),
    L(26.2, 'USR-042', 'Failed', '182.73.19.201', 'Chrome · Windows', 'New Delhi, IN'),
    L(26.3, 'USR-042', 'Failed', '182.73.19.201', 'Chrome · Windows', 'New Delhi, IN'),
    L(26.4, 'USR-042', 'Failed', '182.73.19.201', 'Chrome · Windows', 'New Delhi, IN'),
    L(26.5, 'USR-042', 'Failed', '182.73.19.201', 'Chrome · Windows', 'New Delhi, IN'),
    L(30, '', 'Failed', '185.220.101.34', 'Script · curl', 'Unknown', 'admin@edunext-erp.in'),
    L(30.1, '', 'Failed', '185.220.101.34', 'Script · curl', 'Unknown', 'admin@edunext-erp.in'),
    L(30.2, '', 'Failed', '185.220.101.34', 'Script · curl', 'Unknown', 'root@edunext-erp.in'),
    L(40, 'USR-012', 'Success', '106.51.88.90', 'Chrome · Windows', 'Bengaluru, IN'),
    L(50, 'USR-013', 'Success', '106.51.88.91', 'Chrome · Windows', 'Bengaluru, IN'),
    L(72, 'USR-022', 'Success', '117.200.14.70', 'Chrome · Windows', 'Pune, IN'),
    L(96, 'USR-050', 'Failed', '49.204.22.15', 'Chrome · Android', 'Hyderabad, IN'),
    L(96.1, 'USR-050', 'Success', '49.204.22.15', 'Chrome · Android', 'Hyderabad, IN')
  ];

  const sessions = [
    {id: 'SES-01', userId: 'USR-001', device: 'Chrome · macOS', ip: '49.37.211.18', location: 'Bengaluru, IN', started: saHrs(2), last: saHrs(0.02)},
    {id: 'SES-02', userId: 'USR-002', device: 'Chrome · macOS', ip: '49.205.77.12', location: 'Hyderabad, IN', started: saHrs(6), last: saHrs(0.3)},
    {id: 'SES-03', userId: 'USR-003', device: 'Firefox · Ubuntu', ip: '49.37.211.44', location: 'Bengaluru, IN', started: saHrs(3), last: saHrs(0.1)},
    {id: 'SES-04', userId: 'USR-004', device: 'Chrome · Windows', ip: '49.37.211.52', location: 'Bengaluru, IN', started: saHrs(9), last: saHrs(3.5)},
    {id: 'SES-05', userId: 'USR-031', device: 'Chrome · Windows', ip: '103.77.42.9', location: 'Mumbai, IN', started: saHrs(1.6), last: saHrs(0.05)},
    {id: 'SES-06', userId: 'USR-011', device: 'Edge · Windows', ip: '106.51.88.20', location: 'Bengaluru, IN', started: saHrs(2), last: saHrs(0.2)},
    {id: 'SES-07', userId: 'USR-021', device: 'Chrome · Windows', ip: '117.200.14.66', location: 'Pune, IN', started: saHrs(8), last: saHrs(1.1)},
    {id: 'SES-08', userId: 'USR-010', device: 'Safari · iPad', ip: '106.51.88.31', location: 'Bengaluru, IN', started: saHrs(4), last: saHrs(0.8)}
  ];

  const I = (id, name, category, provider, desc, status, enabled, health, lastHrs, latency, uptime, calls, schools, config) => ({id, name, category, provider, desc, status, enabled, health, lastSync: lastHrs == null ? null : saHrs(lastHrs), lastTest: lastHrs == null ? null : saHrs(lastHrs + 20), latency, uptime, calls, schools, config});
  const integrations = [
    I('INT-01', 'Platform REST API', 'API', 'EduNext', 'Public REST API that lets schools connect their own tools to ERP data.', 'Connected', true, 'Healthy', 0.1, 84, 99.98, 48210, ['SCH-001', 'SCH-002', 'SCH-003', 'SCH-004', 'SCH-008'], {'Base URL': 'https://api.edunext-erp.in/v2', 'Auth method': 'API key per school', 'Rate limit': '1000 requests/min', 'API key': '••••••••7c1d'}),
    I('INT-02', 'Webhook Dispatcher', 'Webhooks', 'EduNext', 'Pushes events such as fee.paid and admission.created to school systems.', 'Connected', true, 'Healthy', 0.3, 142, 99.9, 9320, ['SCH-002', 'SCH-004'], {'Delivery URL pattern': 'Per-school HTTPS endpoint', 'Subscribed events': 'fee.paid, admission.created, attendance.closed', 'Retry attempts': '5', 'Signing secret': '••••••••a91e'}),
    I('INT-03', 'MSG91 SMS Gateway', 'SMS', 'MSG91', 'Transactional SMS for attendance alerts, OTPs and fee reminders.', 'Connected', true, 'Healthy', 0.6, 310, 99.5, 15840, ['SCH-001', 'SCH-002', 'SCH-003', 'SCH-004', 'SCH-005', 'SCH-008'], {'Endpoint': 'https://control.msg91.com/api', 'Sender ID': 'EDUNXT', 'DLT template set': 'Approved (24 templates)', 'Retry attempts': '3', 'Auth key': '••••••••4be2'}),
    I('INT-04', 'Textlocal SMS', 'SMS', 'Textlocal', 'Backup SMS route used when the primary gateway is unavailable.', 'Disconnected', false, '—', null, 0, 0, 0, [], {'Endpoint': 'https://api.textlocal.in/send', 'Sender ID': 'Not set', 'Retry attempts': '3', 'API key': 'Not configured'}),
    I('INT-05', 'Amazon SES Email', 'Email', 'Amazon Web Services', 'Bulk and transactional email delivery with bounce handling.', 'Connected', true, 'Healthy', 0.2, 190, 99.7, 22150, ['SCH-001', 'SCH-002', 'SCH-003', 'SCH-004', 'SCH-005', 'SCH-008'], {'Region': 'ap-south-1', 'Sending domain': 'mail.edunext-erp.in', 'From address': 'no-reply@edunext-erp.in', 'Daily quota': '50,000 emails', 'Access key': '••••••••19ac'}),
    I('INT-06', 'SendGrid Email', 'Email', 'Twilio SendGrid', 'Alternate email route for schools that bring their own sender domain.', 'Disconnected', false, '—', null, 0, 0, 0, [], {'Endpoint': 'https://api.sendgrid.com/v3', 'From address': 'Not set', 'Retry attempts': '3', 'API key': 'Not configured'}),
    I('INT-07', 'Razorpay Payments', 'Payments', 'Razorpay', 'Online fee collection with UPI, cards and net banking.', 'Connected', true, 'Degraded', 0.5, 1180, 98.4, 3920, ['SCH-001', 'SCH-002', 'SCH-004'], {'Mode': 'Live', 'Settlement account': 'Per-school (verified)', 'Webhook': 'Registered', 'Retry attempts': '3', 'Key secret': '••••••••d03f'}),
    I('INT-08', 'PayU Payments', 'Payments', 'PayU', 'Alternate payment gateway for schools with existing PayU accounts.', 'Disconnected', false, '—', null, 0, 0, 0, [], {'Mode': 'Not set', 'Settlement account': 'Not configured', 'Retry attempts': '3', 'Merchant key': 'Not configured'}),
    I('INT-09', 'ZKTeco Biometric Devices', 'Biometric', 'ZKTeco', 'Pulls attendance punches from fingerprint and face-recognition devices.', 'Connected', true, 'Degraded', 5.5, 640, 97.1, 6480, ['SCH-004', 'SCH-008'], {'Sync mode': 'Pull every 15 minutes', 'Registered devices': '9', 'Time offset': 'UTC+05:30', 'Device token': '••••••••5ac7'}),
    I('INT-10', 'eSSL Biometric Cloud', 'Biometric', 'eSSL', 'Cloud-based biometric attendance for schools without on-premise devices.', 'Disconnected', false, '—', null, 0, 0, 0, [], {'Sync mode': 'Not set', 'Registered devices': '0', 'Time offset': 'UTC+05:30', 'API token': 'Not configured'})
  ];
  const intLogs = [
    [0.1, 'INT-01', 'Info', 'Request batch', '2,014 API requests served in the last hour; no errors.'],
    [0.3, 'INT-02', 'Info', 'Webhook delivered', 'fee.paid delivered to Greenfield International Academy (HTTP 200).'],
    [0.5, 'INT-07', 'Warning', 'Slow response', 'Payment gateway responded in 1.2 s; the provider reports regional congestion.'],
    [0.6, 'INT-03', 'Info', 'Delivery report', '1,260 SMS delivered, 4 failed (invalid numbers).'],
    [1.4, 'INT-07', 'Error', 'Timeout', 'Order status call timed out after 30 s for Greenfield International Academy.'],
    [2.2, 'INT-05', 'Info', 'Bounce processing', '12 bounced addresses suppressed.'],
    [5.5, 'INT-09', 'Warning', 'Sync delayed', 'Oakridge Learning Centre devices last pulled 5 h ago; one device offline.'],
    [8, 'INT-02', 'Warning', 'Retry scheduled', 'Delhi Heritage Public School endpoint returned HTTP 503; retry 2 of 5 scheduled.'],
    [26, 'INT-03', 'Info', 'Template check', 'All 24 DLT templates remain approved.'],
    [60, 'INT-05', 'Info', 'Domain verified', 'Sending domain verified; integration re-enabled.'],
    [330, 'INT-08', 'Info', 'Disconnected', 'PayU disconnected by Platform Admin.'],
    [400, 'INT-09', 'Error', 'Device unreachable', 'Delhi Heritage Public School gate device unreachable for 40 minutes.']
  ].map((r, i) => ({id: 'LOG-' + (500 - i), time: saHrs(r[0]), intId: r[1], level: r[2], event: r[3], message: r[4]}));

  const sys = {version: 'v4.8.2', maintenance: false, backupSchedule: 'Daily', backupTime: '02:00', retentionDays: 30, sessionTimeout: 30, maxLoginAttempts: 5, force2FA: true, logRetentionDays: 90, ipAllowlist: false, uptimeSince: D(-47), lastRestore: null, dbSizeGB: 38.6, storageUsedGB: 412, storageTotalGB: 1000};
  const B = (n, h, type, size, status, by) => ({id: 'BKP-' + n, time: saHrs(h), type, size, status, scope: 'All schools', by});
  const backups = [B('0106', 11, 'Incremental', '2.4 GB', 'Completed', 'Scheduled'), B('0105', 35, 'Incremental', '2.3 GB', 'Completed', 'Scheduled'), B('0104', 59, 'Incremental', '—', 'Failed', 'Scheduled'), B('0103', 83, 'Incremental', '2.2 GB', 'Completed', 'Scheduled'), B('0102', 107, 'Manual', '2.5 GB', 'Completed', 'Rhea Malhotra'), B('0101', 131, 'Full', '38.1 GB', 'Completed', 'Scheduled')];
  const errors = [
    [1.4, 'Error', 'Fee Service', 'SCH-002', 'Payment gateway timeout after 30 s while confirming an order.', 'Open'],
    [3, 'Warning', 'Notification Queue', 'SCH-001', 'SMS retry limit reached for 6 messages; recipients have invalid numbers.', 'Open'],
    [5.5, 'Warning', 'Biometric Sync', 'SCH-008', 'Device DEV-03 has not pushed punches for 5 hours.', 'Open'],
    [20, 'Critical', 'Storage', '', 'Report snapshot volume reached 82% of its allocation; a capacity review is recommended.', 'Open'],
    [27, 'Error', 'Auth', 'SCH-004', 'Account locked after repeated failed sign-ins (USR-042).', 'Resolved'],
    [52, 'Error', 'Report Engine', 'SCH-003', 'Term-wise attendance report exceeded the 60 s render limit.', 'Resolved'],
    [100, 'Warning', 'API Gateway', 'SCH-004', 'Rate limit exceeded by a school integration for 3 minutes.', 'Ignored'],
    [160, 'Error', 'Import Service', 'SCH-005', 'Student import skipped 14 rows with invalid dates of birth.', 'Resolved']
  ].map((r, i) => ({id: 'ERR-' + (800 - i), time: saHrs(r[0]), level: r[1], service: r[2], school: r[3], message: r[4], status: r[5]}));
  const updates = [
    {id: 'UPD-4', version: 'v4.9.0', date: D(-2), type: 'Feature release', notes: 'Timetable clash detection, new parent notification templates and faster report exports.', status: 'Available'},
    {id: 'UPD-3', version: 'v4.8.3', date: D(-5), type: 'Security patch', notes: 'Session hardening and dependency updates. Recommended for all environments.', status: 'Available'},
    {id: 'UPD-2', version: 'v4.8.2', date: D(-6), type: 'Hotfix', notes: 'Fee receipt numbering fix and improved SMS retry handling.', status: 'Installed'},
    {id: 'UPD-1', version: 'v4.8.1', date: D(-40), type: 'Feature release', notes: 'Biometric attendance sync improvements and audit log filters.', status: 'Installed'}
  ];
  const cache = [
    {id: 'CCH-1', name: 'Dashboard summaries', size: 48, items: 1240, ttl: '10 min', cleared: saHrs(30)},
    {id: 'CCH-2', name: 'Report snapshots', size: 212, items: 386, ttl: '6 h', cleared: saHrs(118)},
    {id: 'CCH-3', name: 'Permission cache', size: 6, items: 460, ttl: '30 min', cleared: saHrs(12)},
    {id: 'CCH-4', name: 'Static assets (CDN)', size: 140, items: 2100, ttl: '24 h', cleared: saHrs(200)},
    {id: 'CCH-5', name: 'Session lookups', size: 18, items: 940, ttl: '30 min', cleared: saHrs(2)},
    {id: 'CCH-6', name: 'Search index', size: 96, items: 54200, ttl: '1 h', cleared: saHrs(70)}
  ];
  const queues = [
    {id: 'Q-1', name: 'Email notifications', pending: 38, processing: 6, failed: 2, workers: 4, rate: 220, status: 'Running'},
    {id: 'Q-2', name: 'SMS notifications', pending: 112, processing: 12, failed: 6, workers: 3, rate: 140, status: 'Running'},
    {id: 'Q-3', name: 'Fee receipts (PDF)', pending: 9, processing: 2, failed: 0, workers: 2, rate: 40, status: 'Running'},
    {id: 'Q-4', name: 'Report generation', pending: 4, processing: 1, failed: 1, workers: 2, rate: 12, status: 'Running'},
    {id: 'Q-5', name: 'Biometric sync', pending: 21, processing: 0, failed: 3, workers: 1, rate: 30, status: 'Paused'},
    {id: 'Q-6', name: 'Data imports', pending: 0, processing: 0, failed: 0, workers: 1, rate: 0, status: 'Running'}
  ];

  const gs = {
    regional: {country: 'India', timezone: 'Asia/Kolkata (UTC+05:30)', language: 'English (India)', dateFormat: 'DD/MM/YYYY', currency: 'INR (₹)', numberFormat: 'Indian (12,34,567)', weekStart: 'Monday'},
    academic: {yearStart: 'April', terms: '2 terms (semesters)', gradingScale: 'Percentage with letter grades', attendanceThreshold: 75, passMark: 35, workingDays: 'Monday to Saturday', periodsPerDay: 8},
    boards: [
      {id: 'BRD-1', name: 'CBSE', fullName: 'Central Board of Secondary Education', grading: '9-point scale (A1 to E)', enabled: true},
      {id: 'BRD-2', name: 'ICSE', fullName: 'Indian Certificate of Secondary Education', grading: 'Percentage with grade bands', enabled: true},
      {id: 'BRD-3', name: 'IGCSE', fullName: 'Cambridge International General Certificate of Secondary Education', grading: 'A* to G', enabled: true},
      {id: 'BRD-4', name: 'IB', fullName: 'International Baccalaureate', grading: '1 to 7 scale', enabled: false},
      {id: 'BRD-5', name: 'State Board', fullName: 'State education board (configurable per state)', grading: 'Percentage with grade bands', enabled: true}
    ],
    features: [
      {key: 'online-admissions', label: 'Online admissions', desc: 'Public enquiry and application forms feeding the Principal admissions workflow.', on: true},
      {key: 'parent-portal', label: 'Parent portal', desc: 'Parent access to attendance, results, fees and school communication.', on: true},
      {key: 'online-fees', label: 'Online fee payments', desc: 'Allow parents to pay fees through connected payment gateways.', on: true},
      {key: 'biometric', label: 'Biometric attendance', desc: 'Accept punches from registered biometric devices.', on: true},
      {key: 'sms-alerts', label: 'SMS alerts', desc: 'Send attendance, fee and emergency alerts by SMS.', on: true},
      {key: 'ai-insights', label: 'AI insights', desc: 'Show AI-generated summaries and anomaly flags in panels that support them.', on: true},
      {key: 'library', label: 'Library module', desc: 'Catalogue, issue/return and fines for school libraries.', on: true},
      {key: 'transport', label: 'Transport management', desc: 'Routes, vehicles and transport fees (not yet rolled out).', on: false}
    ],
    customFields: [
      {id: 'CF-1', entity: 'Student', label: 'Blood group', type: 'Dropdown', required: false},
      {id: 'CF-2', entity: 'Student', label: 'Transport required', type: 'Yes / No', required: false},
      {id: 'CF-3', entity: 'Staff', label: 'Teaching certification number', type: 'Text', required: true},
      {id: 'CF-4', entity: 'School', label: 'UDISE code', type: 'Text', required: true},
      {id: 'CF-5', entity: 'Student', label: 'Previous school', type: 'Text', required: false}
    ]
  };

  const usage = [
    {schoolId: 'SCH-001', logins: 4120, activeUsers: 812, storage: 62, modules: 11, api: 14800, sms: 6120, lastActive: 0.2},
    {schoolId: 'SCH-002', logins: 2980, activeUsers: 603, storage: 48, modules: 10, api: 9120, sms: 4210, lastActive: 0.5},
    {schoolId: 'SCH-003', logins: 3410, activeUsers: 1022, storage: 79, modules: 12, api: 11400, sms: 7340, lastActive: 0.1},
    {schoolId: 'SCH-004', logins: 4890, activeUsers: 1340, storage: 118, modules: 12, api: 19760, sms: 12480, lastActive: 0.3},
    {schoolId: 'SCH-005', logins: 640, activeUsers: 168, storage: 9, modules: 6, api: 820, sms: 760, lastActive: 1.5},
    {schoolId: 'SCH-006', logins: 0, activeUsers: 0, storage: 31, modules: 0, api: 0, sms: 0, lastActive: 840},
    {schoolId: 'SCH-007', logins: 0, activeUsers: 0, storage: 14, modules: 0, api: 0, sms: 0, lastActive: 380},
    {schoolId: 'SCH-008', logins: 2210, activeUsers: 488, storage: 36, modules: 9, api: 5240, sms: 3380, lastActive: 0.4}
  ];
  const dau = [612, 640, 655, 598, 310, 288, 661, 672, 690, 684, 701, 330, 295, 715];

  const savedReports = [
    {id: 'REP-001', name: 'Subscriptions expiring soon', dataset: 'Subscriptions', cols: ['School', 'Plan', 'Status', 'Expiry', 'Days left'], school: '', status: '', createdAt: D(-20)},
    {id: 'REP-002', name: 'Open support tickets', dataset: 'Support tickets', cols: ['Ticket', 'School', 'Category', 'Priority', 'Status', 'Assignee'], school: '', status: 'Open', createdAt: D(-9)}
  ];

  const T = (id, subject, cat, pri, status, school, req, assignee, escal, hrs, desc, thread) => ({id, subject, category: cat, priority: pri, status, schoolId: school, requesterId: req, assigneeId: assignee, escalation: escal, createdAt: saHrs(hrs), updatedAt: thread.length ? thread[thread.length - 1].time : saHrs(hrs), description: desc, thread});
  const M = (h, type, by, text) => ({id: 'M' + Math.round(h * 100), time: saHrs(h), type, by, text});
  const tickets = [
    T('TKT-1051', 'Online fee payments failing with gateway timeout', 'Integration', 'Critical', 'In Progress', 'SCH-002', 'USR-021', 'USR-003', 'L2', 75, 'Parents report “payment pending” errors after paying through the fee portal since yesterday evening. Several parents were debited without a receipt.', [M(75, 'requester', 'USR-021', 'Parents report “payment pending” errors after paying through the fee portal. Several were debited without a receipt.'), M(74, 'agent', 'USR-003', 'Thanks Rohit. We can see timeouts on the payment gateway callback and are checking with the provider. Please share three affected order references.'), M(73, 'requester', 'USR-021', 'Order references sent by email. Around 40 parents affected so far.'), M(72, 'note', 'USR-003', 'Gateway latency confirmed on Razorpay. Escalating to L2 so Rhea can contact the provider account manager.'), M(1.2, 'agent', 'USR-003', 'Update: provider confirmed regional congestion. Pending payments will auto-reconcile; we will confirm once reconciliation completes.')]),
    T('TKT-1050', 'Cannot add more students: is our plan limit reached?', 'Billing & Subscription', 'Medium', 'Awaiting School', 'SCH-003', 'USR-031', 'USR-004', 'None', 120, 'The admin screen warns that the student count is close to the plan limit when adding the new Grade 1 batch.', [M(120, 'requester', 'USR-031', 'We are about to admit 60 more students. Will the system block us?'), M(118, 'agent', 'USR-004', 'Your Enterprise plan allows 5,000 students and you currently have 1,520, so there is no limit issue. Could you share a screenshot of the warning?'), M(30, 'system', '', 'Waiting for the school to share a screenshot.')]),
    T('TKT-1049', 'Renewal invoice required for financial-year records', 'Billing & Subscription', 'Low', 'Open', 'SCH-004', 'USR-041', null, 'None', 22, 'Please send a GST-compliant invoice for the Enterprise plan ahead of renewal for our audit file.', [M(22, 'requester', 'USR-041', 'Please send a GST-compliant invoice for the Enterprise plan ahead of renewal for our audit file.')]),
    T('TKT-1048', 'Parent portal login OTP not delivered', 'Technical Issue', 'High', 'In Progress', 'SCH-001', 'USR-011', 'USR-004', 'None', 30, 'Several parents are not receiving OTP messages on their registered mobile numbers.', [M(30, 'requester', 'USR-011', 'Several parents are not receiving OTP messages on their registered mobile numbers.'), M(4, 'agent', 'USR-004', 'We checked the SMS gateway: messages are accepted but some numbers are failing DLT validation. Please send five sample numbers so we can verify.')]),
    T('TKT-1047', 'HR Manager account locked', 'Account & Access', 'High', 'Open', 'SCH-004', 'USR-041', 'USR-003', 'None', 26, 'Preeti Singhal cannot sign in after several failed attempts and needs access to run payroll today.', [M(26, 'requester', 'USR-041', 'Preeti Singhal cannot sign in after several failed attempts and needs access to run payroll today.'), M(14, 'note', 'USR-003', 'Lock confirmed from the security policy (5 failed attempts). Verify identity with Manish before unlocking.')]),
    T('TKT-1046', 'Request: term-wise attendance summary report', 'Feature Request', 'Low', 'Open', 'SCH-001', 'USR-010', null, 'None', 96, 'The Principal would like a one-click term-wise attendance summary by class.', [M(96, 'requester', 'USR-010', 'The Principal would like a one-click term-wise attendance summary by class.')]),
    T('TKT-1045', 'Biometric device sync delayed', 'Integration', 'Medium', 'In Progress', 'SCH-008', 'USR-081', 'USR-003', 'None', 28, 'Attendance punches from the front-gate device appear several hours late.', [M(28, 'requester', 'USR-081', 'Attendance punches from the front-gate device appear several hours late.'), M(5, 'agent', 'USR-003', 'One device is offline on your network. Please check power and the network cable on device DEV-03; we are monitoring the sync queue.')]),
    T('TKT-1044', 'Admin training session for new staff', 'Training & Onboarding', 'Medium', 'Resolved', 'SCH-005', 'USR-051', 'USR-004', 'None', 170, 'We need a walkthrough of user management and fee setup for two new administrators.', [M(170, 'requester', 'USR-051', 'We need a walkthrough of user management and fee setup for two new administrators.'), M(150, 'agent', 'USR-004', 'Session booked for Thursday 11:00 AM. A recording and the checklist will be shared afterwards.'), M(9, 'agent', 'USR-004', 'Training completed and recording shared. Marking this as resolved.')]),
    T('TKT-1043', 'Data export for board audit', 'Data & Reports', 'Medium', 'Resolved', 'SCH-003', 'USR-030', 'USR-003', 'None', 260, 'We need student enrolment and attendance exports for the board inspection.', [M(260, 'requester', 'USR-030', 'We need student enrolment and attendance exports for the board inspection.'), M(240, 'agent', 'USR-003', 'Exports generated and shared through the secure download link. Please confirm you received them.'), M(235, 'requester', 'USR-030', 'Received. Thank you.')]),
    T('TKT-1042', 'Suspension notice: request reactivation after payment', 'Billing & Subscription', 'High', 'Awaiting School', 'SCH-006', 'USR-060', 'USR-002', 'L2', 310, 'We have been informed that our subscription is suspended. A payment is being arranged and we would like access restored.', [M(310, 'requester', 'USR-060', 'We have been informed that our subscription is suspended. A payment is being arranged and we would like access restored.'), M(300, 'note', 'USR-003', 'Escalated to L2 (billing review). Account is suspended for an unpaid renewal invoice.'), M(290, 'agent', 'USR-002', 'We can reactivate immediately after the renewal payment is confirmed. Please share the payment reference once it is made.')]),
    T('TKT-1041', 'Guidance on academic year rollover', 'Training & Onboarding', 'Low', 'Closed', 'SCH-002', 'USR-022', 'USR-004', 'None', 520, 'What should we complete before rolling over to the next academic year?', [M(520, 'requester', 'USR-022', 'What should we complete before rolling over to the next academic year?'), M(500, 'agent', 'USR-004', 'Please follow the Academic Year Rollover Checklist in the knowledge base and let us know if any step is unclear.'), M(480, 'system', '', 'Ticket closed after 7 days without reply.')]),
    T('TKT-1040', 'Email notifications landing in spam', 'Technical Issue', 'Low', 'Closed', 'SCH-008', 'USR-080', 'USR-003', 'None', 700, 'Parents say fee reminder emails are going to their spam folders.', [M(700, 'requester', 'USR-080', 'Parents say fee reminder emails are going to their spam folders.'), M(690, 'agent', 'USR-003', 'We updated the sending domain records (SPF and DKIM). Please ask parents to mark one email as “not spam”.'), M(660, 'requester', 'USR-080', 'Delivery looks fine now. Thank you.')])
  ];
  tickets.forEach(t => { t.schoolName = ''; t.requesterName = ''; });

  const kb = [
    {id: 'KB-001', title: 'How to reset a school user’s access', category: 'Account & Access', body: 'Open User & Role Management, find the user and choose “Send reset link”. The user receives a one-time link valid for 30 minutes. Locked accounts must be unlocked first after verifying the requester’s identity.', views: 412, updated: D(-30), status: 'Published'},
    {id: 'KB-002', title: 'Understanding subscription plans and limits', category: 'Billing & Subscription', body: 'Each plan sets limits for students, staff, storage and SMS credits. Upgrades take effect immediately. Downgrades are blocked while the school exceeds the new plan’s limits.', views: 298, updated: D(-18), status: 'Published'},
    {id: 'KB-003', title: 'Configuring SMS sender IDs and templates', category: 'Integration', body: 'Register the sender ID and DLT templates with the SMS provider, then update the sender ID in Integration Management. Template changes can take up to 48 hours to approve.', views: 187, updated: D(-45), status: 'Published'},
    {id: 'KB-004', title: 'Troubleshooting biometric attendance sync', category: 'Integration', body: 'Check that devices are powered, connected to the network and registered. Delays are usually caused by an offline device or a time-zone mismatch. Use “Sync now” on the integration after fixing the device.', views: 244, updated: D(-12), status: 'Published'},
    {id: 'KB-005', title: 'Academic year rollover checklist', category: 'Training & Onboarding', body: 'Before rollover: close pending attendance and fee entries, publish all results, back up school data and confirm class and section structures for the next year. Rollover is run per school.', views: 356, updated: D(-60), status: 'Published'},
    {id: 'KB-006', title: 'Setting up online fee payments', category: 'Integration', body: 'Connect a payment gateway, verify the settlement account and enable the “Online fee payments” feature switch. Test with a small payment before announcing the facility to parents.', views: 211, updated: D(-22), status: 'Published'},
    {id: 'KB-007', title: 'Backup and restore overview', category: 'Technical Issue', body: 'Backups run daily at 02:00 and are retained for 30 days. Restores replace current data for the selected school and are logged in the audit trail.', views: 96, updated: D(-8), status: 'Published'},
    {id: 'KB-008', title: 'Managing user roles and permissions', category: 'Account & Access', body: 'Draft: describe platform-level versus school-level roles and how the permission matrix is reviewed each quarter.', views: 0, updated: D(-3), status: 'Draft'}
  ];
  const announcements = [
    {id: 'ANN-004', title: 'Scheduled maintenance: Sunday 02:00 to 03:30 IST', type: 'Maintenance', audience: 'All schools', status: 'Scheduled', date: D(5), author: 'Platform Admin', body: 'The platform will be briefly unavailable while we apply v4.9.0. Please complete any pending attendance and fee entries before the maintenance window.'},
    {id: 'ANN-003', title: 'Release v4.8.2: fee receipt improvements', type: 'Release', audience: 'All schools', status: 'Published', date: D(-6), author: 'Rhea Malhotra', body: 'Receipt numbering is now sequential per school and SMS retries are handled more reliably.'},
    {id: 'ANN-002', title: 'Renew early to avoid interruption', type: 'Notice', audience: 'Schools with subscriptions expiring within 60 days', status: 'Published', date: D(-3), author: 'Platform Admin', body: 'Schools whose subscriptions expire soon can renew from the billing contact’s email link or by contacting support.'},
    {id: 'ANN-001', title: 'Support hours during the winter break', type: 'Notice', audience: 'All schools', status: 'Archived', date: D(-40), author: 'Karthik Subramanian', body: 'Support will operate from 9:00 AM to 5:00 PM on weekdays during the winter break.'}
  ];

  return {users, schools, plans, subs, subHistory, audit, logins, sessions, integrations, intLogs, sys, backups, errors, updates, cache, queues, gs, usage, dau, savedReports, tickets, kb, announcements, rolePerms: saDefaultPerms(), meta: {seeded: saNow()}};
}
function saDefaultPerms() {
  return {
    'Super Admin': SA_PERMS.slice(),
    'Platform Support': ['Manage support tickets', 'View platform reports', 'View school data'],
    'School Admin': ['Manage school settings', 'Manage school users', 'View school data'],
    'Principal': ['Manage school settings', 'View school data'],
    'HR Manager': ['Manage school users', 'View school data'],
    'Accountant': ['View school data', 'Manage fees & payments'],
    'Teacher': ['View school data']
  };
}

// ---------- persistence ----------
SA.save = k => store.set('sa_' + k, SA.d[k]);
(function saInit() {
  const seed = saSeed();
  Object.keys(seed).forEach(k => { SA.d[k] = store.get('sa_' + k, seed[k]); });
  // Backups that were "Running" when the page was closed are treated as finished.
  SA.d.backups.forEach(b => { if (b.status === 'Running' && Date.now() - new Date(b.time) > 6e4) { b.status = 'Completed'; b.size = b.size === '—' ? '2.4 GB' : b.size; } });
  SA.d.updates.forEach(u => { if (u.status === 'Installing') u.status = 'Available'; });
  Object.keys(SA.d).forEach(SA.save);
})();

// ---------- lookups ----------
SA.school = id => SA.d.schools.find(s => s.id === id);
SA.user = id => SA.d.users.find(u => u.id === id);
SA.plan = id => SA.d.plans.find(p => p.id === id);
SA.sub = schoolId => SA.d.subs.find(s => s.schoolId === schoolId);
SA.int = id => SA.d.integrations.find(i => i.id === id);
SA.ticket = id => SA.d.tickets.find(t => t.id === id);
SA.sn = (id, snap) => SA.school(id)?.name || snap || (id ? 'Removed school' : 'Platform');
SA.un = (id, snap) => SA.user(id)?.name || snap || (id ? 'Removed user' : '—');
SA.actor = () => SA.user(SA.ACTOR);
SA.subStatus = s => !s ? 'None' : s.status === 'Suspended' ? 'Suspended' : saDaysLeft(s.expiry) < 0 ? 'Expired' : s.status;
SA.agents = () => SA.d.users.filter(u => u.scope === 'Platform' && u.status === 'Active');
SA.schoolOpts = (blank) => (blank ? [['', blank]] : []).concat(SA.d.schools.map(s => [s.id, s.name]));

// ---------- audit trail ----------
SA.audit = (category, action, desc, o = {}) => {
  const a = SA.d.audit;
  const n = a.reduce((mx, x) => Math.max(mx, parseInt(String(x.id).split('-').pop(), 10) || 0), 2000) + 1;
  a.unshift({id: 'AUD-' + n, time: saNow(), actorId: o.actorId === undefined ? SA.ACTOR : o.actorId, actorName: o.actorName || '', category, action, school: o.school || '', schoolName: o.school ? (SA.school(o.school)?.name || '') : '', desc, status: o.status || 'Success', ip: o.ip || '49.37.211.18', target: o.target || '', changes: o.changes || null});
  if (a.length > 400) a.length = 400;
  SA.save('audit');
};
SA.actorName = a => a.actorName || SA.un(a.actorId, a.actorId ? 'Removed user' : 'System');

// ---------- shared domain operations ----------
SA.history = (schoolId, action, from, to, amount, note, invoice) => {
  const h = SA.d.subHistory;
  h.unshift({id: saNext('SH', h), schoolId, date: today, action, from: from || null, to: to || null, amount: amount || 0, by: SA.actor()?.name || 'Platform Admin', note: note || '', invoice: invoice || ''});
  SA.save('subHistory');
};
SA.invoiceNo = () => 'INV-' + new Date().getFullYear() + '-' + String(300 + SA.d.subHistory.length).padStart(4, '0');
SA.setSchoolStatus = (id, status, note) => {
  const s = SA.school(id); if (!s || s.status === status) return;
  const from = s.status; s.status = status;
  const sub = SA.sub(id);
  if (sub && status === 'Suspended' && sub.status !== 'Suspended') { sub.prevStatus = sub.status; sub.status = 'Suspended'; }
  if (sub && status === 'Active' && sub.status === 'Suspended') { sub.status = (sub.prevStatus && sub.prevStatus !== 'Suspended') ? sub.prevStatus : 'Active'; delete sub.prevStatus; }
  SA.d.users.filter(u => u.schoolId === id).forEach(u => {
    if (status !== 'Active') { if (u.status === 'Active') { u.status = 'Inactive'; u.cascade = true; } }
    else if (u.cascade) { u.status = 'Active'; delete u.cascade; }
  });
  ['schools', 'subs', 'users'].forEach(SA.save);
  const action = status === 'Active' ? 'School activated' : status === 'Suspended' ? 'School suspended' : 'School deactivated';
  SA.audit('School Management', action, s.name + ' changed from ' + from + ' to ' + status + '.' + (note ? ' ' + note : ''), {school: id, target: s.code, status: status === 'Active' ? 'Success' : 'Warning', changes: [{field: 'Status', from, to: status}]});
  if (sub && (status === 'Suspended' || from === 'Suspended')) {
    SA.history(id, status === 'Suspended' ? 'Suspended' : 'Reactivated', sub.planId, sub.planId, 0, status === 'Suspended' ? 'Suspended together with the school.' : 'Reactivated together with the school.');
  }
};

// ---------- UI building blocks ----------
SA.kind = s => ({Active: 'ok', Connected: 'ok', Success: 'ok', Resolved: 'ok', Healthy: 'ok', Completed: 'ok', Published: 'ok', Installed: 'ok', Running: 'ok', Enabled: 'ok', Info: 'info', Open: 'info', 'In Progress': 'info', Trial: 'info', Scheduled: 'info', Available: 'info', Installing: 'info', Platform: 'info', 'Awaiting School': 'warn', Warning: 'warn', Degraded: 'warn', Paused: 'warn', Pending: 'warn', High: 'warn', Medium: 'info', Medium_: 'info', Locked: 'bad', Suspended: 'bad', Expired: 'bad', Failed: 'bad', Down: 'bad', Critical: 'bad', Error: 'bad', L2: 'warn', L3: 'bad', L1: 'warn'})[s] || 'mute';
SA.tag = (txt, kind) => '<span class="sa-tag ' + (kind || SA.kind(txt)) + '">' + saE(txt) + '</span>';
SA.dot = (txt) => '<span class="sa-dot ' + SA.kind(txt) + '"></span>' + saE(txt);
SA.f = (grp, key, def = '') => SA.ui.f[grp]?.[key] ?? def;
SA.kpis = items => '<div class="grid">' + items.map(([v, l, s]) => '<div class="card stat"><b>' + v + '</b><span>' + saE(l) + '</span>' + (s ? '<small class="sa-sub">' + s + '</small>' : '') + '</div>').join('') + '</div>';
SA.head = (title, sub, actions) => '<div class="sa-head"><div><h2>' + saE(title) + '</h2>' + (sub ? '<p>' + saE(sub) + '</p>' : '') + '</div><div class="sa-actions">' + (actions || '') + '</div></div>';
SA.btn = (label, act, attrs = '', cls = '') => '<button type="button" class="btn ' + cls + '" data-sa="' + act + '" ' + attrs + '>' + label + '</button>';
SA.search = (grp, ph) => '<input type="search" class="sa-q" data-sa-f="' + grp + ':q" placeholder="' + saE(ph) + '" value="' + saE(SA.f(grp, 'q')) + '" aria-label="' + saE(ph) + '">';
SA.select = (grp, key, label, options) => '<select data-sa-f="' + grp + ':' + key + '" aria-label="' + saE(label) + '"><option value="">' + saE(label) + '</option>' + options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return '<option value="' + saE(v) + '"' + (SA.f(grp, key) === String(v) ? ' selected' : '') + '>' + saE(l) + '</option>'; }).join('') + '</select>';
SA.table = (heads, rows, empty) => rows.length ? '<div class="table-wrap"><table class="sa-table"><thead><tr>' + heads.map(h => '<th' + (/^#/.test(h) ? ' class="num"' : '') + '>' + saE(h.replace(/^#/, '')) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<div class="empty">' + saE(empty || 'No records match the current filters.') + '</div>';
SA.bars = (rows, tone) => { const mx = Math.max(1, ...rows.map(r => r[1])); return rows.map(r => '<div class="sa-bar"><span title="' + saE(r[0]) + '">' + saE(r[0]) + '</span><div class="sa-track"><i class="' + (r[2] || tone || '') + '" style="width:' + Math.round(r[1] / mx * 100) + '%"></i></div><b>' + (r[3] ?? saNum(r[1])) + '</b></div>').join('') || '<div class="sa-empty-sm">No data yet.</div>'; };
SA.donut = (segs, centre) => { const total = segs.reduce((a, s) => a + s[1], 0) || 1; let acc = 0; const stops = segs.map(s => { const from = acc / total * 100; acc += s[1]; return s[2] + ' ' + from.toFixed(1) + '% ' + (acc / total * 100).toFixed(1) + '%'; }).join(','); return '<div class="sa-donut"><div class="ring" data-c="' + saE(centre) + '" style="background:conic-gradient(' + (stops || '#e2e8f0 0 100%') + ')"></div><div class="sa-legend">' + segs.map(s => '<div><i style="background:' + s[2] + '"></i>' + saE(s[0]) + ' · <b>' + s[1] + '</b></div>').join('') + '</div></div>'; };
SA.meter = (pct, label) => { const tone = pct >= 100 ? 'bad' : pct >= 85 ? 'warn' : ''; return '<div class="sa-meter" title="' + saE(label || pct + '%') + '"><i class="' + tone + '" style="width:' + Math.min(100, pct) + '%"></i></div>'; };
SA.tabsHtml = (mod, items) => { const cur = SA.curTab(mod); return '<div class="sa-tabs" role="tablist">' + items.map(([k, l, n]) => '<button type="button" role="tab" data-sa="tab" data-tab="' + k + '" class="' + (cur === k ? 'on' : '') + '" aria-selected="' + (cur === k) + '">' + saE(l) + (n ? '<b>' + n + '</b>' : '') + '</button>').join('') + '</div>'; };
SA.curTab = mod => SA.ui.tab[mod] || SA.tabs[mod]?.[0];
SA.banner = (kind, html, action) => '<div class="sa-banner ' + kind + '"><span>' + html + '</span>' + (action || '') + '</div>';
SA.fld = (label, name, val, o = {}) => {
  const t = o.type || 'text', req = o.req ? ' required' : '', at = o.attrs || '';
  let ctl;
  if (t === 'select') ctl = '<select name="' + name + '"' + req + ' ' + at + '>' + (o.opts || []).map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return '<option value="' + saE(v) + '"' + (String(v) === String(val ?? '') ? ' selected' : '') + '>' + saE(l) + '</option>'; }).join('') + '</select>';
  else if (t === 'textarea') ctl = '<textarea name="' + name + '" rows="' + (o.rows || 3) + '"' + req + ' ' + at + ' placeholder="' + saE(o.ph || '') + '">' + saE(val) + '</textarea>';
  else if (t === 'checkbox') return '<label class="sa-f chk"><input type="checkbox" name="' + name + '"' + (val ? ' checked' : '') + ' ' + at + '> ' + saE(label) + '</label>';
  else ctl = '<input type="' + t + '" name="' + name + '" value="' + saE(val) + '"' + req + ' ' + at + ' placeholder="' + saE(o.ph || '') + '">';
  return '<label class="sa-f' + (o.full ? ' full' : '') + '"><span>' + saE(label) + (o.req ? ' <em>*</em>' : '') + '</span>' + ctl + (o.help ? '<small>' + saE(o.help) + '</small>' : '') + '</label>';
};
SA.form = (name, fields, submit, hidden = '') => '<form class="sa-form" data-sa-form="' + name + '" novalidate>' + hidden + '<p class="sa-err" role="alert" hidden></p>' + fields + '<div class="sa-df full"><button type="button" class="btn alt" data-sa="close">Cancel</button><button class="btn">' + saE(submit) + '</button></div></form>';
SA.err = (form, msg) => { const p = form.querySelector('.sa-err'); if (p) { p.textContent = msg; p.hidden = false; p.scrollIntoView({block: 'nearest'}); } return false; };
SA.ok = {email: s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s), phone: s => /^[6-9]\d{9}$/.test(s), url: s => /^https?:\/\/[^\s.]+\.[^\s]+$/.test(s), pin: s => /^\d{6}$/.test(s)};
SA.csv = (name, heads, rows) => { downloadCSV(name, [heads, ...rows]); };

// ---------- dialogs ----------
SA.showModal = () => {
  const d = $('#saDialog'); if (!d || !SA.ui.modalFn) return;
  const m = SA.ui.modalFn();
  d.className = 'sa-dialog' + (m.wide ? ' wide' : '');
  d.innerHTML = '<div class="sa-dh"><div><p class="eyebrow">' + saE(m.eyebrow || '') + '</p><h2>' + saE(m.title) + '</h2></div><button type="button" class="btn alt sm" data-sa="close" aria-label="Close dialog">×</button></div><div class="sa-db">' + m.html + '</div>';
  if (!d.open) d.showModal();
};
SA.openFn = fn => { SA.ui.modalFn = fn; SA.showModal(); };
SA.close = () => { SA.ui.modalFn = null; const d = $('#saDialog'); if (d && d.open) d.close(); };
SA.confirm = o => {
  SA.ui.confirm = o;
  const d = $('#saConfirm'); if (!d) return;
  d.innerHTML = '<div class="sa-db"><h2>' + saE(o.title) + '</h2><p>' + (o.msg || '') + '</p></div><div class="sa-df"><button type="button" class="btn alt" data-sa="confirm-no">Cancel</button><button type="button" class="btn ' + (o.tone === 'bad' ? 'bad' : '') + '" data-sa="confirm-yes">' + saE(o.label || 'Confirm') + '</button></div>';
  d.showModal();
};
SA.done = msg => { if (msg) toast(msg); render(); };
SA.refreshList = () => { const box = $('#saList'); if (box && SA.lists[box.dataset.list]) box.innerHTML = SA.lists[box.dataset.list](); };
SA.wrap = html => '<div class="sa">' + html + '<dialog id="saDialog" class="sa-dialog"></dialog><dialog id="saConfirm" class="sa-dialog sa-confirm"></dialog></div>';

// ---------- routing hooks used by app.js ----------
function saModuleView(m) {
  if (SA.ui.lastMod !== m) { SA.ui.modalFn = null; SA.ui.lastMod = m; }
  const g = SA.qGroup[m];
  if (typeof pendingQ === 'string' && pendingQ && g) { SA.ui.f[g] = {q: pendingQ}; delete SA.ui.tab[m]; }
  const fn = SA.views[m];
  const html = fn ? fn() : '<div class="empty">This module is not available.</div>';
  setTimeout(() => { if (SA.ui.modalFn && state.panel === 'superadmin') SA.showModal(); }, 0);
  return SA.wrap(html);
}
function saDashboard() {
  if (SA.ui.lastMod !== 'Dashboard') { SA.ui.modalFn = null; SA.ui.lastMod = 'Dashboard'; }
  setTimeout(() => { if (SA.ui.modalFn && state.panel === 'superadmin') SA.showModal(); }, 0);
  return SA.wrap(SA.views.Dashboard());
}

// global search results (dashboard search box)
SA.globalSearch = t => {
  const out = [], b = (mod, q, title, sub) => '<button data-m="' + saE(mod) + '" data-q="' + saE(q) + '">' + saE(title) + '<small>' + saE(sub) + '</small></button>';
  SA.d.schools.filter(s => (s.name + s.code + s.city).toLowerCase().includes(t)).slice(0, 3).forEach(s => out.push(b('School Management', s.name, s.name, 'School · ' + s.city + ' · ' + s.status)));
  SA.d.users.filter(u => (u.name + u.email).toLowerCase().includes(t)).slice(0, 3).forEach(u => out.push(b('User & Role Management', u.name, u.name, 'User · ' + u.role + ' · ' + SA.sn(u.schoolId))));
  SA.d.tickets.filter(x => (x.id + x.subject).toLowerCase().includes(t)).slice(0, 3).forEach(x => out.push(b('Support & Helpdesk', x.id, x.id + ' · ' + x.subject, 'Ticket · ' + x.status + ' · ' + SA.sn(x.schoolId, x.schoolName))));
  return out;
};

// ---------- event wiring (capture phase so the shared handlers in app.js never see Super Admin events) ----------
SA.act.close = () => SA.close();
SA.act['confirm-no'] = () => { const d = $('#saConfirm'); if (d && d.open) d.close(); SA.ui.confirm = null; };
SA.act['confirm-yes'] = () => { const o = SA.ui.confirm; const d = $('#saConfirm'); if (d && d.open) d.close(); SA.ui.confirm = null; if (o && o.cb) o.cb(); };
SA.act.tab = el => { SA.ui.tab[state.mod] = el.dataset.tab; SA.ui.modalFn = null; render(); };
SA.act.go = el => {
  const mod = el.dataset.mod;
  if (el.dataset.tab) SA.ui.tab[mod] = el.dataset.tab;
  if (el.dataset.f) { const [g, k, v] = el.dataset.f.split(':'); SA.ui.f[g] = {[k]: v}; }
  SA.ui.modalFn = null;
  goTo('superadmin', mod);
};
document.addEventListener('click', e => {
  if (state.panel !== 'superadmin') return;
  if (e.target.classList && e.target.classList.contains('sa-dialog')) { e.stopPropagation(); if (e.target.id === 'saDialog') SA.close(); return; }
  const t = e.target.closest ? e.target.closest('[data-sa]') : null; if (!t) return;
  const fn = SA.act[t.dataset.sa]; if (!fn) return;
  e.stopPropagation(); e.preventDefault();
  fn(t, e);
}, true);
document.addEventListener('input', e => {
  if (state.panel !== 'superadmin') return;
  const el = e.target.closest ? e.target.closest('[data-sa-f]') : null; if (!el) return;
  e.stopPropagation();
  const [g, k] = el.dataset.saF.split(':');
  (SA.ui.f[g] ||= {})[k] = el.type === 'checkbox' ? el.checked : el.value;
  SA.refreshList();
}, true);
document.addEventListener('change', e => {
  if (state.panel !== 'superadmin') return;
  const el = e.target.closest ? e.target.closest('[data-sa-change]') : null; if (!el) return;
  const fn = SA.chg[el.dataset.saChange]; if (!fn) return;
  e.stopPropagation(); fn(el, e);
}, true);
document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset || !f.dataset.saForm) return;
  e.preventDefault(); e.stopPropagation();
  const h = SA.forms[f.dataset.saForm]; if (h) h(new FormData(f), f);
}, true);
document.addEventListener('close', e => { if (e.target && e.target.id === 'saDialog') SA.ui.modalFn = null; }, true);
