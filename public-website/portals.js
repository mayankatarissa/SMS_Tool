const portals = [
  ['SA','Super Admin','Platform setup and school-wide controls','superadmin'],
  ['AD','Principal / Admin','School operations, approvals and oversight','principal'],
  ['TE','Teacher','Classes, attendance and learning tools','teacher'],
  ['ST','Student','Timetable, assignments and results','student'],
  ['PA','Parent','Child updates, attendance and fees','parent'],
  ['FI','Accountant','Payments, billing and financial records','accountant'],
  ['HR','HR','Staff records, leave and payroll','hr'],
  ['WEB','Public Website','School information, news and admissions','website']
];

chrome('Portals','Portal directory','Choose your school portal','Select a role to continue to its workspace. All eight portals are listed here.');
add(`<section class="portal-directory wrap" aria-label="Available portals">
  <aside class="portal-art">
    <span class="portal-art-mark" aria-hidden="true">EN</span>
    <div class="portal-art-copy"><p class="eyebrow">EduNext connected campus</p><h2>One school.<br>One place for everyone.</h2><p>Choose the portal that matches your role and get to the tools you need.</p></div>
  </aside>
  <div class="portal-grid">${portals.map(([badge,name,description,id],i)=>`<a class="portal-card" href="${id==='website'?'home.html':`../index.html#${id}`}">
    <span class="portal-badge" aria-hidden="true">${badge}</span><span class="portal-card-copy"><h2>${name}</h2><p>${description}</p></span><span class="portal-arrow" aria-hidden="true">›</span>
  </a>`).join('')}</div>
</section>`);
