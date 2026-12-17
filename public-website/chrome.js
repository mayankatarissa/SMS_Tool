// Shared by the inner public pages: header, banner, footer, icons, and the site content (display only).
const $ = s => document.querySelector(s);
const I = {cap:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',pin:'<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
 search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',check:'<path d="M20 6 9 17l-5-5"/>',
 menu:'<path d="M3 12h18M3 6h18M3 18h18"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>'};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmt = d => { const x = new Date(d+'T00:00'); if(isNaN(x)) return ''; return String(x.getDate()).padStart(2,'0')+' '+MON[x.getMonth()]+' '+x.getFullYear(); };
const SC = {
 name:'EduNext School', phone:'+91 98765 43210', email:'admissions@edunext.school', address:'Knowledge Park, Your City, India', affil:'CBSE Affiliated (demo)',
 faqs:[
  {c:'Admissions',q:'What is the age requirement for Nursery?',a:'Children must be 3 years old on or before 31 March of the year of admission.'},
  {c:'Admissions',q:'Which documents are needed to apply?',a:'Birth certificate, previous report card, transfer certificate (Grade 2 onwards), Aadhaar copy, address proof and four passport-size photos.'},
  {c:'Admissions',q:'Is there an entrance test?',a:'Nursery to Grade 1 have a friendly interaction. Grades 2 and above have a short written assessment in English and Maths, followed by an interview.'},
  {c:'Fees',q:'How can fees be paid?',a:'Fees can be paid at the school office by cash, cheque or UPI, or online through the parent portal. A receipt is issued for every payment.'},
  {c:'Fees',q:'Is the fee paid yearly or in installments?',a:'You can choose quarterly installments. Due dates are shown in the fee statement on the parent portal.'},
  {c:'Transport',q:'Do you provide school bus service?',a:'Yes. Our buses cover most city routes, each with a GPS tracker, a driver and an attendant. Route and stop details are shared after admission.'},
  {c:'Campus',q:'What are the school timings?',a:'Classes run from 8:00 AM to 2:30 PM, Monday to Friday. Saturdays are for co-curricular activities until 1:00 PM.'},
  {c:'Campus',q:'How do parents stay informed?',a:'Attendance, homework, results and messages from teachers are available on the parent portal, with SMS alerts for urgent notices.'},
  {c:'Portal',q:'I forgot my portal password. What do I do?',a:'Use “Forgot password” on the login screen. If that does not work, contact the school office with your child’s admission number.'}]
};
// News and events are not stored here: they come from the shared ERP website records (../data.js).
const siteContent = () => { try{ return publicWebsiteContent(); }catch(error){ console.warn('Shared website content is unavailable.',error); return {news:[],events:[]}; } };
const esc = t => String(t==null?'':t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NAV = [['About','about.html'],['Admissions','admissions.html'],['News','news.html'],['Events','events.html'],['Careers','careers.html'],['FAQs','faqs.html'],['Portals','portals.html'],['Contact','home.html#contact']];
function chrome(active, eyebrow, title, sub){
  document.body.insertAdjacentHTML('afterbegin', `<header id="top"><div class="wrap bar">
   <a class="logo" href="home.html"><span class="mark">${ic('cap')}</span><span class="lt"><b>EduNext</b><small>Learn • Grow • Excel</small></span></a>
   <div class="menu"><nav id="links" aria-label="Primary"><ul>${NAV.map(n=>`<li><a href="${n[1]}" ${n[0]===active?'aria-current="page"':''}>${n[0]}</a></li>`).join('')}</ul></nav>
   <button id="burger" aria-expanded="false" aria-label="Open menu">${ic('menu')}</button></div></div></header>`);
  $('#app').innerHTML = `<section class="pb"><div class="wrap"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${sub}</p></div></section>`;
  document.body.insertAdjacentHTML('beforeend', `<footer><div class="wrap ft"><div><div class="fb"><span>${ic('cap')}</span>${SC.name}</div><p>Learn • Grow • Excel. A caring community and a connected campus for every learner.</p></div>
   <div><h4>Explore</h4><ul>${NAV.map(n=>`<li><a href="${n[1]}">${n[0]}</a></li>`).join('')}</ul></div>
   <div><h4>Portals</h4><ul><li><a href="portals.html">Choose a portal</a></li></ul></div>
   <div><h4>Contact</h4><ul><li class="i">${ic('pin')} ${SC.address}</li><li class="i">${ic('phone')} ${SC.phone}</li><li class="i">${ic('mail')} ${SC.email}</li></ul></div></div>
   <div class="wrap cp"><span>© ${new Date().getFullYear()} ${SC.name}. Demo prototype, all data is fictional.</span><span>${SC.affil}</span></div></footer>`);
  const hd = $('#top'), nav = $('#links'), bg = $('#burger');
  const onScroll = () => hd.classList.toggle('s', scrollY > 24);
  const toggle = open => { nav.classList.toggle('on', open); bg.setAttribute('aria-expanded', open); bg.setAttribute('aria-label', open?'Close menu':'Open menu'); bg.innerHTML = ic(open?'x':'menu'); nav.inert = !open; };
  toggle(false); onScroll();
  addEventListener('scroll', onScroll, {passive:true});
  bg.addEventListener('click', () => toggle(!nav.classList.contains('on')));
  nav.addEventListener('click', e => e.target.closest('a') && toggle(false));
  addEventListener('keydown', e => e.key==='Escape' && toggle(false));
}
const add = h => $('#app').insertAdjacentHTML('beforeend', h);

// Public pages refresh when ERP-managed website content or vacancies change in another tab.
addEventListener('storage',event=>{if(event.key&&(event.key.startsWith('erp_rec_website_')||event.key==='erp_hrJobOpenings'||event.key==='erp_recruitmentCandidates'||event.key==='erp_schoolData'))location.reload();});
