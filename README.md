# School ERP static demo

This project is a browser-only School ERP demo built with HTML, CSS, and JavaScript. No server, package installation, or database is required.

## Run it

Open the root `index.html` in a browser. Choose a portal on `public-website/portals.html`, then open a module from the sidebar navigation. Use **Logout** in the sidebar to return to the portal page and switch portals.

The dashboard has global search; module pages use a contextual search and status/priority filters. **Add record**, **Add student**, and **Record payment** open forms in dialogs; selecting **Edit** opens the same dialog with the selected values.

The demo stores sample edits in the current browser's `localStorage`. Use **Reset demo data** in the sidebar to clear them. This is local demo storage, not secure authentication or a shared database.

Linked school records use shared student, parent, teacher, employee, payment, attendance, exam, assignment, and library IDs. The ERP persists a common `erp_schoolData` snapshot alongside its per-collection keys for compatibility; the public website shares admissions enquiries and school events through the same browser storage.

The Principal / Admin panel contains 12 modules, with school reports and approvals summarized on its dashboard. Student document uploads, Principal verification, parent-child visibility, school-parent messages, and public website admission enquiries are demonstrated with browser-local data.

The Student panel has exactly nine modules: Student Dashboard, Student Profile, Attendance, Homework & Assignments, Exams & Results, Fees & Payments, Leave, Library, and Events & Calendar. It reads shared student, academic, attendance, timetable, exam, fee, library, notice, and event data from the same browser storage; assignment submissions and leave applications are stored locally for the demo. Online payment is a UI preview only.

The Teacher panel has exactly 12 modules: Dashboard, My Classes, Student Information, Attendance, Timetable, Lesson Planning, Homework & Learning Materials, Examination & Assessment, Gradebook & Performance, Parent-Teacher Meetings, Leave, and Profile & Development. Teacher access to classes, subjects, students, attendance, and marks follows the Principal timetable allocations. Assignments, resources, submissions, feedback, approved/published marks, parent meeting bookings, teacher profile details, and HR leave decisions are shared through the same browser-local demo data.

## Structure

- `index.html` — root ERP launcher and application shell
- `app.js`, `data.js`, `styles.css` — interactive demo logic, panel/module catalog, and shell styling
- `modules/<panel>/<module>/index.html` — standalone module overview and launcher pages
- `modules/assets/` — shared module-page CSS and JavaScript
- `public-website/` — public-facing school website pages, shared navigation, and the eight-role portal directory

The eight panels are Super Admin, Principal / Admin, Teacher, Student, Parent, Accountant, HR, and Public Website. Module overviews document the catalog from the ERP blueprint; the root launcher provides the interactive sample workflows.

Module pages are plain HTML files. When adding a module to `data.js`, add its overview page under the matching `modules/<panel>/<module>/` folder.


## Parent panel

- 11 modules: Parent Dashboard, Attendance Monitoring, Academic Performance, Timetable, Fees & Payments, Leave Management, Parent-Teacher Communication, Notifications & Alerts, Calendar & Events, Documents, Parent Support. My Children, Homework and Exams & Results were removed (child switching is on the dashboard; exams and results are inside Academic Performance).
- Code is in `parent.js` (vanilla JS, loaded after `app.js`). It reads the shared student, attendance, results, exam, timetable, fee, leave, message and meeting data, so no parent-only copies of school records exist.
- Parents only see children linked to their own account. Attendance, marks and results are view-only. Teachers appear by name only.
- Small hooks in other panels: Principal -> Student Attendance has a Student leave requests card and Parent & Guardian Management has a Parent support requests card; Teacher -> Parent-Teacher Meetings shows messages from parents with a reply option.


## Module overview mapping

`modules/<panel>/<folder>/index.html` pages are overview launchers. The folder is `slug(module name)` unless `MODULE_FOLDERS` in `data.js` maps a module to an older folder name (for example Accountant → Finance Dashboard → `accountant/dashboard`). Older pages that no longer match a catalog module (for example `accountant/receipts`) are kept untouched.

## Public website content

News and events on the Public Website are read from the Website panel records (`erp_rec_website_News & Announcements` and `erp_rec_website_Events & Calendar`), seeded from `data.js` (`websiteContentSeed`) and loaded by the public pages through `publicWebsiteContent()`. Manage them in the ERP at `index.html#website/News%20%26%20Announcements` and `index.html#website/Events%20%26%20Calendar`. Only records with status Approved or Completed are published; Pending, In progress, Unpublished and Cancelled records are hidden. Student and Parent notices and calendars read the same records. Enquiries from the public forms are stored in `websiteEnquiries` and listed under Principal → Admissions Management.


## Super Admin panel

All 10 catalog modules have dedicated interfaces (no generic record table): Dashboard, School Management, User & Role Management, Global Settings, Subscription & License, Integration Management, System Administration, Audit & Security, Reports & Analytics, Support & Helpdesk.

- Files: `sa-core.js` (seed data, localStorage, audit helper, dialogs, events), `sa-platform.js` (Dashboard, Schools, Users & Roles), `sa-billing.js` (Subscriptions, Integrations), `sa-system.js` (Global Settings, System Administration, Audit & Security), `sa-support.js` (Reports, Support & Helpdesk), `superadmin.css` (scoped styles).
- Hooks in shared files: three one-line calls in `app.js` (`dashboard()`, `moduleView()`, `globalSearch()`), plus the new stylesheet/script tags in `index.html`.
- Data is stored under `erp_sa_*` localStorage keys and cleared by "Reset demo data". Super Admin actions write audit entries. All integrations, backups, updates and emails are simulations.

## AI features (frontend-only setup)
1. Open the ERP, click **AI key: add** in the sidebar (or trigger any AI feature) and paste your Google AI Studio API key. It is saved only in that browser's localStorage (`smt_geminiKey`) and survives **Reset demo data**. Never put the key in `ai-client.js`.
2. Confirm `GEMINI_MODEL` is a model available to your Google AI Studio project.
3. Open the project with a static file server such as the VS Code Live Server extension, or host the folder on a static website host. No Node.js, npm, package installation, backend, or API proxy is used.
4. The shared `ai-client.js` calls Gemini's `generateContent` API directly from browser JavaScript. The key is therefore visible in the frontend/network requests; this is accepted for this client-demo prototype only. Do not use this arrangement for a public production deployment.

Completed AI steps: 1 (Teacher > Examination & Assessment: AI question paper generator, `ai-teacher-exam.js`); 2 (Student > AI Learning Assistant on the Student Dashboard, `ai-student-assistant.js`); 3 (Student > Homework & Assignments > AI concept help inside each assignment card, `ai-student-homework.js`); 4 (Student > Notes & study resources > AI revision notes, flashcards, practice questions and revision plan, `ai-student-revision.js`); 5 (Student > Exams & Results > AI result insights, `ai-student-results.js`); 6 (Student > school notices on the Student Dashboard > Explain with AI, `ai-student-notices.js`); 7 (Student Dashboard > AI subject assistant card using curriculum and lesson data, `ai-student-subjects.js`); 8 (Student > Library > AI book recommendations validated against the real catalogue, `ai-student-library.js`); 9 (Principal > Dashboard > AI school insights from aggregate records, `ai-principal-dashboard.js`); 10 (Principal > Student Management > AI student summary inside the student Details dialog, `ai-principal-student-summary.js`)); 11 (Principal > Parent & Guardian Management > AI message drafting with tone choice, draft only, `ai-principal-parent-drafts.js`)); 12 (Principal > Academic Management > AI curriculum assistant: suggestions only, `ai-principal-curriculum.js`)); 13 (Principal > Timetable > AI conflict assistant: deterministic JavaScript detection, AI explains and picks among verified alternatives, `ai-principal-timetable.js`)); 14 (Principal > Examination & Assessment > AI performance insights from approved marks, `ai-principal-exam-insights.js`). 15 (Principal > Fee Oversight > AI fee insights from fee records and receipts, `ai-principal-fees.js`); 16 (Principal > Library > AI recommendations validated against the real catalogue, `ai-principal-library.js`); 17 (Principal > Discipline & Welfare > AI pattern flags from fixed rules, suggestions only, `ai-principal-discipline.js`); 18 (Parent > Dashboard > AI child insights for the selected child, `ai-parent-child.js`); 19 (Parent > Attendance Monitoring > AI attendance summaries, `ai-parent-attendance.js`); 20 (Parent > Academic Performance > AI study recommendations from published marks, `ai-parent-academic.js`). Steps 15 to 20 share the reusable `ai-panel.js`. 21 (Parent > Parent-Teacher Communication > AI draft, improve, translate, summarise and follow-up; never sends, `ai-parent-messages.js`); 22 (Parent > Notifications & Alerts > AI daily/weekly digest with references to the original items, `ai-parent-digest.js`).

### AI steps 23-31 (continued)
23 (Parent > Parent Support chatbot, `ai-parent-support.js`); 24 (Accountant > Finance Dashboard, `ai-accountant-dashboard.js`); 25 (Accountant > Fee Allocation & Billing checks, `ai-accountant-billing.js`); 26 (Accountant > Fee Configuration consistency, `ai-accountant-feeconfig.js`).
Shared components added for step 27 onward: `ai-tools.js` (`AITool` form/upload tool with edit, copy, regenerate and confirm-before-save; `AIChat` module-specific assistant). `ai-client.js` now also accepts `files` (PDF/image attachments as base64) for extraction features.
27 (Accountant > Fee Dues & Defaulters > follow-up prioritisation from amount and days overdue only, `ai-accountant-dues.js`); 28 (Accountant > Concessions & Scholarships > completeness/consistency checks and reviewer summary, never a decision, `ai-accountant-concessions.js`); 29 (Accountant > Bank Reconciliation > scored match suggestions with confidence; "Use suggestion" only pre-selects, the Accountant confirms with Match / review, `ai-accountant-bank.js`); 30 (Accountant > Expense & Payment Management > invoice extraction from PDF/image/text, category suggestion, missing-field and duplicate checks, pre-fills the expense form after confirmation, `ai-accountant-expenses.js`); 31 (Accountant > Financial Reports > written insights, period comparison and audit items, `ai-accountant-reports.js`).
32 (HR > HR Dashboard > workforce insights from aggregates, `ai-hr-dashboard.js`, also exposes shared `AIHR` helpers); 33 (HR > Employee Management > document extraction from PDF/image/text, compared with the profile, attached as "Pending verification", profile never overwritten, `ai-hr-employees.js`); 34 (HR > Recruitment & Hiring > candidate summary vs job requirements, interview questions, feedback summary; protected characteristics excluded; no ranking/selection, `ai-hr-recruitment.js`); 35 (HR > Onboarding > checklist progress, next steps, joining instructions and welcome drafts, `ai-hr-onboarding.js`); 36 (HR > HR Reports & Analytics > insights using the page's own department and period filters, `ai-hr-reports.js`).
All AI files are plain browser JavaScript loaded from index.html; no Node.js or npm is needed. Open the folder with a static server such as VS Code Live Server.

### AI steps 37-58 (continued)
37 (HR > Employee Attendance > AI attendance anomaly review); 38 (HR > Payroll Management & Compliance > AI payroll audit flags); 39 (HR > Employee Self-Service > HR policy assistant, answers only from available policy data and refers unsupported questions to HR); 40 (HR > Performance & Appraisal > structured appraisal drafting, no final ratings); 41 (HR > Employee Welfare & Engagement > privacy-conscious survey and engagement summaries); 42 (HR > Separation & Exit > exit report and incomplete-clearance summary).
43 (Website > Dashboard > website and enquiry insights, visitor metrics only where available); 44 (Website > CMS > editable page-content drafts); 45 (Website > Admissions & Enquiry > approved-information admissions assistant and enquiry triage); 46 (Website > News & Announcements > news and announcement drafting); 47 (Website > Gallery & Media > captions and alt text with no identity inference); 48 (Website > Contact & Inquiry > enquiry summary, routing and response draft); 49 (Website > Public FAQs > approved-FAQ assistant); 50 (Website > Careers > resume extraction and vacancy comparison for HR review only); 51 (Website > Language & Accessibility > side-by-side translation draft); 52 (Website > SEO & Analytics > content-gap suggestions).
53 (Super Admin > Dashboard > platform insights); 54 (Super Admin > User & Role Management > access anomaly flags with evidence); 55 (Super Admin > Subscription & License > entitlement/usage and configured-cost review); 56 (Super Admin > Audit & Security > advisory security monitoring); 57 (Super Admin > Reports & Analytics > natural-language report assistant using supplied platform records); 58 (Super Admin > Support & Helpdesk > ticket classification and response draft). These tools are implemented in `ai-steps-37-58.js`, loaded after the shared AI components. AI drafts can be saved to the separate `erp_aiDrafts` localStorage collection after confirmation; no operational records are automatically changed.

The project is frontend-only. `server.js`, `.env` and `.env.example` are not required and are excluded. Add the Gemini key from the sidebar **AI key** button; open the folder with VS Code Live Server or another static hosting option.


## Polish pass (17 Dec 2026)

- **AI key removed from source.** The Gemini key is no longer hardcoded in `ai-client.js`; each demo browser adds its own via the sidebar **AI key** button. The previous key was exposed and must be revoked in Google AI Studio.
- **Date fix for India.** `today` and `addDays()` used UTC, so before 05:30 IST the app showed yesterday's date. They now use the local calendar date (also in the student AI notices/results/revision helpers and bill due dates).
- **Demo data.** A fresh demo seeds period attendance for today and the previous five school days, so the Principal/Parent/Student dashboards no longer show 0% attendance. The demo teacher's (Ms. Sharma) periods today are left open so Teacher > Attendance can still be demonstrated.
- **Module pages.** Added the missing `modules/teacher/results/` page (its dashboard link was a 404). Moved 23 module pages for removed or duplicate modules into `_archive/modules/` (they silently redirected to a dashboard), plus the stray Windows shortcut file.
- **Checked.** All 93 modules across the 8 panels were opened in a headless browser and every visible button clicked: no JavaScript errors. All relative links in HTML pages resolve.

## ID card scan attendance (simulation, 17 Dec 2026)

Principal / Admin > Academics > **ID Card Attendance** (`card-scan.js`, styles at the end of `styles.css`).

- **Scanner station:** scan a student ID card barcode or type its code (`STU-001`) and press Enter. A USB barcode scanner works because it types the code and presses Enter. You can also use **Tap card** for one student or **Simulate morning arrivals** for a whole school. A **Demo clock** lets you show morning arrivals during an afternoon demo.
- **Attendance:** the first scan of the day marks the student Present, or Late after the cut-off (08:15 by default), in the daily register. Repeat scans are logged but change nothing. Approved leave (E) is never overwritten. Students who don't scan are **not** marked absent automatically.
- **Teacher:** the dashboard shows an "ID card check-ins today" card with the latest arrivals and anyone not scanned yet. Teacher > Attendance shows "scanned 8:02 AM" next to each student, and a **Pre-fill from scans** button marks scanned students Present or Late. The teacher still reviews and submits.
- **Parent:** Notifications & Alerts shows "Arrived at school" and "Arrived late" alerts for the last 7 days. If the parent portal is open in another tab, it reloads and shows a 🔔 toast within a second of a scan.
- **ID cards:** the **Student ID cards** tab prints cards with Code 128 barcodes. Barcodes were verified to decode correctly.
- Data is kept in `erp_cardScans`. **Reset demo data** clears it. No hardware, SMS or WhatsApp is connected: alerts are in-app only.
#   S M S _ T o o l  
 