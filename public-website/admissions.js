chrome('Admissions','Admissions 2027–28','Begin your child’s journey with us','A simple four-step process. Our admissions team will guide you at every stage.');
const steps = [['Enquire','Call, email or visit the campus.'],['Apply','Submit the application with documents.'],['Interact','Student interaction and parent meeting.'],['Enrol','Receive the offer and pay the admission fee.']];
const elig = [['Nursery','3 years','Friendly interaction'],['LKG / UKG','4 / 5 years','Friendly interaction'],['Grade 1','6 years','Friendly interaction'],['Grades 2–8','Previous class passed','Written assessment + interview'],['Grades 9–11','Previous class passed','Assessment (English, Maths, Science) + interview']];
const dates = [['01 Dec 2026','Applications open'],['10 Dec 2026','Admissions open house'],['31 Jan 2027','Last date to apply (first round)'],['15 Feb 2027','Assessments and interactions'],['01 Mar 2027','First offer list published'],['31 Mar 2027','Admission fee due to confirm the seat']];
const fees = [['Nursery – UKG',15000,60000],['Grades 1–5',20000,85000],['Grades 6–8',25000,100000],['Grades 9–10',30000,120000],['Grade 11',35000,140000]];
const docs = ['Birth certificate','Previous report card','Transfer certificate (Grade 2 onwards)','Aadhaar copy of student and a parent','Address proof','Four passport-size photographs'];
const inr = n => '₹' + n.toLocaleString('en-IN');
add(`<section class="wrap sp"><ol class="trk">${steps.map((s,i)=>`<li><b>${i+1}</b><h3>${s[0]}</h3><p>${s[1]}</p></li>`).join('')}</ol></section>
<section class="wrap sp"><h2 class="t2">Eligibility</h2><div style="overflow-x:auto"><table class="t"><tr><th>Class</th><th>Age on 31 March 2027</th><th>Selection</th></tr>${elig.map(e=>`<tr><td><b>${e[0]}</b></td><td>${e[1]}</td><td>${e[2]}</td></tr>`).join('')}</table></div></section>
<section class="wrap sp"><div class="two"><div><h2 class="t2">Key dates</h2><ul class="kd">${dates.map(d=>`<li><b>${d[0]}</b><span>${d[1]}</span></li>`).join('')}</ul></div>
 <div><h2 class="t2">Documents to bring</h2><ul class="docs">${docs.map(d=>`<li>${ic('check')}${d}</li>`).join('')}</ul></div></div></section>
<section class="wrap sp"><h2 class="t2">Fee structure (per year)</h2><div style="overflow-x:auto"><table class="t"><tr><th>Class</th><th>Admission fee (one time)</th><th>Annual tuition</th></tr>${fees.map(f=>`<tr><td><b>${f[0]}</b></td><td>${inr(f[1])}</td><td>${inr(f[2])}</td></tr>`).join('')}</table></div>
 <p class="note">Transport, uniform and books are charged separately. Quarterly installments are available. Demo figures only.</p></section>
<section class="wrap sp"><div class="adm" style="padding:48px 32px;text-align:center"><h2 style="font-size:28px;font-weight:800">Ready to apply or visit?</h2><p style="color:var(--n2);margin:10px 0 0">Our admissions desk is open Monday to Saturday, 8:30 AM – 4:30 PM.</p>
 <div class="cta"><a class="btn gold" href="tel:${SC.phone.replace(/\s/g,'')}">${ic('phone')} ${SC.phone}</a><a class="btn ghost" href="mailto:${SC.email}">${ic('mail')} ${SC.email}</a></div></div></section>`);
add(`<section id="enquiry" class="wrap sp"><div class="card enquiry-card"><p class="eyebrow">Admissions enquiry</p><h2 class="t2">Ask our admissions team</h2><p>Share your contact details and question. The school team will follow up.</p>
 <form id="admissionEnquiryForm" class="enquiry-form">
  <label>Parent / guardian name<input name="name" required maxlength="120"></label>
  <label>Student name<input name="studentName" required maxlength="120"></label>
  <label>Email<input name="email" type="email" required></label>
  <label>Phone<input name="phone" type="tel" required pattern="[0-9+\\(\\)\\x2d ]{8,18}"></label>
  <label>Class / section applying for<select name="desiredClass" required><option value="">Select class</option><option>3-A</option><option>4-A</option><option>5-B</option><option>6-A</option><option>7-C</option></select></label>
  <label class="full-field">Message<textarea name="message" rows="4" required maxlength="1000"></textarea></label>
  <button class="btn gold">Submit enquiry</button><p id="admissionEnquiryStatus" role="status"></p>
 </form></div></section>`);
$('#admissionEnquiryForm').addEventListener('submit',e=>{
 e.preventDefault();
 const form=new FormData(e.currentTarget);
 let enquiries=[];
 try{enquiries=JSON.parse(localStorage.getItem('websiteEnquiries')||'[]');if(!Array.isArray(enquiries))throw new Error('Invalid enquiry storage');}
 catch{$('#admissionEnquiryStatus').textContent='We could not load the enquiry list. Please try again later.';return;}
 enquiries.unshift({id:Date.now(),name:String(form.get('name')).trim(),studentName:String(form.get('studentName')).trim(),email:String(form.get('email')).trim(),phone:String(form.get('phone')).trim(),desiredClass:String(form.get('desiredClass')).trim(),subject:'Admissions enquiry',message:String(form.get('message')).trim(),status:'New',source:'Admissions',submittedAt:new Date().toISOString()});
 try{localStorage.setItem('websiteEnquiries',JSON.stringify(enquiries));}
 catch{$('#admissionEnquiryStatus').textContent='Your enquiry could not be saved. Please try again later.';return;}
 e.currentTarget.reset();
 $('#admissionEnquiryStatus').textContent='Thank you. Your enquiry has been sent to the admissions team.';
});
