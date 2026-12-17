
// Public website: display-only. All content is data rendered below; edit the objects to change the site.
const $ = s => document.querySelector(s);
const I = {
  cap:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  award:'<circle cx="12" cy="8" r="7"/><path d="M8.2 13.9 7 23l5-3 5 3-1.2-9.1"/>',
  users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/>',
  case:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  pin:'<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  arrow:'<path d="M5 12h14M12 5l7 7-7 7"/>',
  menu:'<path d="M3 12h18M3 6h18M3 18h18"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  sprout:'<path d="M7 20h10M12 20v-9"/><path d="M12 11C12 7 9 5 5 5c0 4 2 6 7 6zM12 11c0-4 3-6 7-6 0 4-2 6-7 6z"/>',
  facebook:'<path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5v4h3v7h4v-7h3l1-4h-4V7.8c0-.6.4-.8 1-.8H15z"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/>',
  whatsapp:'<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.7A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.5 8.2c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4 0 .6l-.6.8c-.2.2-.2.4 0 .6.5.9 1.3 1.6 2.2 2.1.2.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.8.9c.2.1.3.3.3.5 0 .4-.2 1.2-.7 1.6-.5.5-1.2.7-2 .6-1.1-.2-2.5-.8-4-2.2-1.2-1.1-2-2.5-2.2-3.5-.2-.9 0-1.7.6-2.5Z"/>'
};

const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

const demoCounts=(()=>{
  try{
    const data=JSON.parse(localStorage.getItem('erp_schoolData')||'null');
    const results=Array.isArray(data?.assessmentResults)?data.assessmentResults.filter(result=>result.published):[];
    const average=results.length?Math.round(results.reduce((sum,result)=>sum+result.marks/result.max*100,0)/results.length):88;
    return {
      students:Array.isArray(data?.students)?data.students.length:8,
      staff:Array.isArray(data?.employees)?data.employees.filter(employee=>employee.employmentStatus==='Active').length:5,
      average
    };
  }catch{return {students:8,staff:5,average:88};}
})();

const SCHOOL = {
  name:'EduNext School', phone:'+91 98765 43210', email:'admissions@edunext.school',
  address:'Knowledge Park, Your City, India', year:'2027–28', affiliation:'CBSE Affiliated (demo)',
  stats:[[String(demoCounts.students),'Students'],[String(demoCounts.staff),'Faculty & staff'],['25+','Years of excellence'],[`${demoCounts.average}%`,'Published results average']],
  milestones:[['2008','Founded','Started with 60 students and one big idea.','sprout'],['2014','CBSE affiliation','Recognised for academic excellence.','award'],
    ['2019','Smart campus','Digital classrooms, labs and a library.','monitor'],['2024','Connected ERP','One portal for students, parents and staff.','shield'],
    ['Today',`${demoCounts.students} learners`,'A community that keeps growing.','users']],
  features:[['cap','Academic excellence','A balanced, inquiry-led curriculum with small classes and caring, qualified teachers.'],
    ['shield','Safe & caring campus','Secure premises, tracked transport and a dedicated student wellbeing team.'],
    ['monitor','Connected school','Parents, students and teachers stay in sync through one smart portal.'],
    ['award','Sports, arts & beyond','Clubs, competitions and co-curricular programmes that build confidence.']],
  programs:[['Grades 1–5','Primary Years','Joyful, activity-based learning that builds strong foundations in language, maths and curiosity.',['Foundational literacy','Art & music','Play-based']],
    ['Grades 6–8','Middle School','Concept-driven teaching with labs, projects and early digital skills.',['Science labs','Projects','Languages']],
    ['Grades 9–10','Secondary School','Focused board preparation with mentoring, regular assessment and career awareness.',['Board prep','Mentoring','Olympiads']],
    ['Grades 11–12','Senior Secondary','Stream-based learning with expert guidance for higher education and entrance exams.',['Science','Commerce','Humanities']]],
  steps:[['Enquire','Share your details online or visit the campus.'],['Apply','Fill the application and upload documents.'],['Interact','Short student interaction and parent meeting.'],['Enrol','Receive the offer and complete admission.']],
  portals:[['cap','Student portal','Student profile, timetable, homework, results and school notices.','student'],['users','Parent portal','Attendance, fees, progress reports and teacher messages.','parent'],
    ['book','Teacher portal','Classes, attendance, lesson plans and the gradebook.','teacher'],['case','Staff & admin','Administration, finance and HR tools for school staff.','principal']],
  hours:[['Monday – Friday','8:30 AM – 4:30 PM'],['Saturday','8:30 AM – 1:00 PM'],['Sunday','Closed']],
  explore:[['About us','#about'],['Academics','#academics'],['Admissions','#admissions'],['News & events','#events'],['Careers','careers.html'],['Contact','#contact']]
};

// News and events are read from the shared ERP website records (../data.js), not stored in this file.
const esc = t => String(t==null?'':t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fmtDate = k => { const x = new Date(k+'T00:00'); return isNaN(x) ? '' : String(x.getDate()).padStart(2,'0')+' '+MON[x.getMonth()]+' '+x.getFullYear(); };

const shared = (() => { try{ return publicWebsiteContent(); }catch(error){ console.warn('Shared website content is unavailable.',error); return {news:[],events:[]}; } })();
const homeNews = shared.news.slice(0,3);
const homeEvents = shared.events.filter(e => e.d >= dayKey(new Date())).slice(0,9);
const S = SCHOOL, tel = S.phone.replace(/\s/g,'');
const head = (e,t,d,cls='') => `<div class="sh ${cls}"><p class="eyebrow">${e}</p><h2>${t}</h2>${d?`<p>${d}</p>`:''}</div>`;
const dots = c => `background-image:radial-gradient(${c} 2px,transparent 2.5px)`;

$('#mk').innerHTML = ic('cap');
$('#burger').innerHTML = ic('menu');

$('#page').innerHTML = `
<section id="home" class="hero"><img src="images/hero.jpg" alt="" fetchpriority="high" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='../images/hero.jpg';}else{this.remove()}">
  <div class="wrap"><h1>Where curiosity grows<br>into <span>character.</span></h1>
    <div class="strip">
      <a class="call" href="tel:${tel}">${ic('phone')} Call now ${S.phone}</a>
      <div class="soc" aria-label="Social media">
        <a href="#contact" aria-label="Facebook">${ic('facebook')}</a>
        <a href="#contact" aria-label="Instagram">${ic('instagram')}</a>
        <a href="https://wa.me/${tel.replace(/\D/g,'')}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${ic('whatsapp')}</a>
      </div>
    </div>
  </div>
</section>

<section class="stats" aria-label="School at a glance"><dl>${S.stats.map(([v,l])=>`<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl></section>

<section id="about" class="about"><div class="wrap ab pad">
  <div class="pic"><div class="bl"></div><div class="dots" style="left:8px;top:0;${dots('#EAB308')}"></div><div class="dots" style="right:0;bottom:-8px;width:250px;height:100px;${dots('#0D9488')}"></div>
    <div class="ph"><img src="images/about.jpg" alt="Students at ${S.name}" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='../images/about.jpg';}else{this.remove()}"></div>
    <div class="fl a"><i></i><b>Our promise</b><p>Every child known by name, and challenged to grow.</p></div>
    <div class="fl b"><span>${ic('users')}</span><div><b>${demoCounts.students}</b><p>Happy students</p></div></div></div>
  <div><p class="eyebrow">About us</p><h2>Over 15 years of nurturing <em>curious minds</em> and <u>strong character.</u></h2>
    <p class="lead">${S.name} blends strong academics with sport, arts and values, supported by a connected campus where families, teachers and students stay in touch every day.</p>
    <ol class="tl">${S.milestones.map(m=>`<li><span class="nd">${ic(m[3])}</span><div class="cd"><span>${m[0]}</span><h3>${m[1]}</h3><p>${m[2]}</p></div></li>`).join('')}</ol></div></div></section>

<section class="wrap pad">${head('Why EduNext','A school designed around every child','From the first day to graduation, we pair strong teaching with technology that keeps families closely involved.','c')}
  <div class="grid g4">
    ${S.features.map((f,i)=>`
      <article class="card feature-card feature-${i+1}">
        <span class="ico">${ic(f[0])}</span>
        <h3>${f[1]}</h3>
        <p>${f[2]}</p>
        <span class="feature-number">0${i+1}</span>
      </article>
    `).join('')}
  </div>
</section>

<section id="academics" class="prog"><div class="wrap pad">${head('Academics','Learning that grows with your child','Four stages, one continuous journey, each with the right balance of structure, support and freedom to explore.','c')}
  <div class="grid g2">${S.programs.map((p,i)=>`<article class="card"><span class="no">0${i+1}</span><span class="lv">${p[0]}</span><h3>${p[1]}</h3><p>${p[2]}</p><div class="tags">${p[3].map(t=>`<span>${t}</span>`).join('')}</div></article>`).join('')}</div></div></section>

<section id="admissions" class="wrap pad">
  <div class="adm admissions-panel" style="background:linear-gradient(125deg, #0a2b97, #fdf2f8 55%, #fff7ed);border:1px solid #e4e7ff;">
    ${head(
      'Admissions ' + S.year,
      'Your child’s journey starts here.',
      'A simple, supportive admission process. We will guide you at every step.',
      'l c'
    )}

    <ol class="steps admission-steps">
      ${S.steps.map((s,i)=>`
        <li class="admission-step admission-step-${i+1}">
          <b>${String(i+1).padStart(2,'0')}</b>
          <h3>${s[0]}</h3>
          <p>${s[1]}</p>
        </li>
      `).join('')}
    </ol>

    <div class="cta">
      <a class="btn gold" href="tel:${tel}">
        ${ic('phone')} Call admissions
      </a>
      <a class="btn ghost" href="mailto:${S.email}">
        ${ic('mail')} Email us
      </a>
      <a class="btn ghost" href="admissions.html#enquiry">
        Send an enquiry ${ic('arrow')}
      </a>
    </div>
  </div>
</section>

<section class="portal-entry"><div class="wrap portal-entry-inner">
  <div><p class="eyebrow">Portal access</p><h2>One school, eight portals</h2><p>Choose the workspace that matches your role at EduNext.</p></div>
  <a class="btn gold" href="portals.html">View all portals ${ic('arrow')}</a>
</div></section>

<section id="events" class="wrap pad">${head('Happening at EduNext','Latest news & upcoming events','Stay close to school life: achievements, announcements and the dates to remember.','c')}
  <div class="ne"><div class="news">${homeNews.length?homeNews.map(n=>`<article class="card">${n.img?`<img class="nimg" src="${esc(n.img)}" alt="" loading="lazy" onerror="this.remove()" style="width:100%;height:150px;object-fit:cover;border-radius:12px;margin-bottom:12px">`:''}<div class="meta"><b>${esc(n.c)}</b><span>${fmtDate(n.d)}</span></div><h3>${esc(n.t)}</h3><p>${esc(n.x)}</p></article>`).join(''):'<div class="card"><p>No news has been published yet. Please check back soon.</p></div>'}</div>
  <aside class="card ev"><h3>${ic('cal')} Upcoming events</h3><ul>${homeEvents.length?homeEvents.map(e=>{const x=new Date(e.d+'T00:00');return `<li><span class="dt"><b>${String(x.getDate()).padStart(2,'0')}</b><small>${MON[x.getMonth()]}</small></span><div><strong>${esc(e.t)}</strong><div class="m">${e.h?`<span>${ic('clock')} ${esc(e.h)}</span>`:''}${e.p?`<span>${ic('pin')} ${esc(e.p)}</span>`:''}</div></div></li>`}).join(''):'<li><div><strong>No upcoming events</strong><div class="m"><span>Please check back soon.</span></div></div></li>'}</ul></aside></div></section>

<section id="contact" class="wrap pad">
  <div class="contact-layout">

    <div class="contact-info">
      <p class="eyebrow">Get in touch</p>
      <h2>We’d love to hear from you.</h2>

      <p class="contact-description">
        Have questions about admissions, academics or campus life?
        Send us a message and our team will get back to you.
      </p>

      <ul>
        ${[['phone','Call us',S.phone],['mail','Email',S.email],['pin','Visit',S.address]].map(c=>`
          <li>
            <span class="ico">${ic(c[0])}</span>
            <div>
              <small>${c[1]}</small>
              <b>${c[2]}</b>
            </div>
          </li>
        `).join('')}
      </ul>

      <div class="hrs">
        <h3 style="color: #172554;">Office hours</h3>
        <p>Our front office and admissions desk are open on these days.</p>
        <table>
          ${S.hours.map(h=>`<tr><td>${h[0]}</td><td>${h[1]}</td></tr>`).join('')}
        </table>
      </div>
    </div>

    <div class="contact-form-card">
      <span class="form-tag">CONTACT FORM</span>
      <h3>Send us a message</h3>
      <p>Fill in your details and we’ll get in touch.</p>

      <form id="websiteContactForm">
        <div class="form-grid">
          <label>
            Full name
            <input type="text" name="name" placeholder="Your full name" required>
          </label>

          <label>
            Email address
            <input type="email" name="email" placeholder="you@example.com" required>
          </label>

          <label>
            Phone number
            <input type="tel" name="phone" placeholder="Your phone number" required>
          </label>

          <label>
            Subject
            <select name="subject" required>
              <option value="">Select a subject</option>
              <option>Admissions enquiry</option>
              <option>Academic enquiry</option>
              <option>Fees enquiry</option>
              <option>General enquiry</option>
              <option>Other</option>
            </select>
          </label>

          <label class="full-field">
            Message
            <textarea name="message" rows="5" placeholder="Write your message here..." required></textarea>
          </label>
        </div>

        <button type="submit" class="contact-submit">
          Send Message ${ic('arrow')}
        </button>

        <p id="contactFormStatus" role="status"></p>
      </form>
    </div>

  </div>
</section>

<footer><div class="wrap ft"><div><div class="fb"><span>${ic('cap')}</span>${S.name}</div><p>Learn • Grow • Excel. A caring community and a connected campus for every learner.</p></div>
  <div><h4>Explore</h4><ul>${S.explore.map(l=>`<li><a href="${l[1]}">${l[0]}</a></li>`).join('')}</ul></div>
  <div><h4>Portals</h4><ul><li><a href="portals.html">Choose a portal</a></li></ul></div>
  <div><h4>Contact</h4><ul><li class="i">${ic('pin')} ${S.address}</li><li class="i">${ic('phone')} ${S.phone}</li><li class="i">${ic('mail')} ${S.email}</li></ul></div></div>
  <div class="wrap cp"><span>© ${new Date().getFullYear()} ${S.name}. Demo prototype, all data is fictional.</span><span>${S.affiliation}</span></div></footer>`;

const hd = $('#top'), nav = $('#links'), bg = $('#burger');
const onScroll = () => hd.classList.toggle('s', scrollY > 24);
const toggle = open => { nav.classList.toggle('on', open); bg.setAttribute('aria-expanded', open); bg.innerHTML = ic(open?'x':'menu'); nav.inert = !open; };
toggle(false); onScroll();
addEventListener('scroll', onScroll, {passive:true});
bg.addEventListener('click', () => toggle(!nav.classList.contains('on')));
nav.addEventListener('click', e => e.target.closest('a') && toggle(false));
addEventListener('keydown', e => e.key==='Escape' && toggle(false));

const contactForm = $('#websiteContactForm');

contactForm.addEventListener('submit', function(e) {
  e.preventDefault();

  const formData = new FormData(contactForm);

  const enquiry = {
    id: Date.now(),
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    subject: formData.get('subject'),
    message: formData.get('message'),
    status: 'New',
    source: 'Contact',
    submittedAt: new Date().toISOString()
  };

  let enquiries;
  try {
    enquiries = JSON.parse(localStorage.getItem('websiteEnquiries') || '[]');
    if (!Array.isArray(enquiries)) throw new Error('Stored enquiries are not a list.');
  } catch {
    $('#contactFormStatus').textContent = 'We could not load the enquiry list. Please try again later.';
    return;
  }

  enquiries.unshift(enquiry);

  try {
    localStorage.setItem('websiteEnquiries', JSON.stringify(enquiries));
  } catch {
    $('#contactFormStatus').textContent = 'Your enquiry could not be saved. Please try again later.';
    return;
  }

  contactForm.reset();

  $('#contactFormStatus').textContent =
    'Thank you! Your enquiry has been submitted successfully.';
});

// Refresh homepage statistics and published content when the ERP updates shared browser data.
addEventListener('storage',event=>{if(event.key&&(event.key.startsWith('erp_')||['schoolPublicContent','websiteEnquiries'].includes(event.key)))location.reload();});
