/* Principal, Teacher, Student, Parent, Accountant and HR panels: show one section at a time on pages that used to stack several.
 * Sections are only hidden, never moved, so forms, handlers and AI panels keep working.
 * Mark a top-level element in #view with data-ptab="Label" to place it in a tab. */
(function () {
  'use strict';
  const OWN_TAB = ['aiPrincipalHost', 'aiFeeHost', 'aiLibraryRecHost', 'aiDisciplineHost'];
  const HOST_TAB = { aiLibraryHost: 'Catalogue', aiResultHost: 'Results & report card',
    aiParentStudyHost: 'Performance', aiParentAttHost: 'Overview', aiParentSupportHost: 'FAQ & assistant',
    // Accountant and HR AI panels sit in their own page's tab (HR ones in a trailing AI assistant tab)
    aiFinanceInsightsHost: 'Overview', aiFeeConfigHost: 'Configure', aiDuesHost: 'Student dues', aiConcessionHost: 'Applications',
    aiBankHost: 'Statement matching', aiFinReportHost: 'Report',
    aiBillingChecksHost: 'AI assistant', aiHrDocHost: 'AI assistant', aiRecruitHost: 'AI assistant', aiOnboardHost: 'AI assistant', aiHrReportHost: 'AI assistant' }; // Student AI panels sit in their own page's tab
  const active = {}; // panel/module -> selected tab label

  function apply() {
    const view = document.getElementById('view');
    if (!view || !['principal', 'teacher', 'student', 'parent', 'accountant', 'hr'].includes(state.panel)) return;
    view.querySelector(':scope > .ptab-bar')?.remove();
    const items = [], labels = [], breaks = [];
    let previous = '';
    [...view.children].forEach(el => {
      if (el.tagName === 'BR') { if (state.panel === 'parent') breaks.push(el); else el.classList.add('ptab-off'); return; }
      if (el.tagName === 'DIALOG') return;
      const label = el.dataset.ptab || HOST_TAB[el.id] || (OWN_TAB.includes(el.id) ? 'AI assistant' : el.id.startsWith('ai') ? previous : '');
      previous = label;
      if (!label) return;
      items.push([el, label]);
      if (!labels.includes(label)) labels.push(label);
    });
    if (labels.length < 2) return;
    breaks.forEach(br => br.classList.add('ptab-off')); // parent pages keep their spacing unless tabs are shown
    labels.sort((a, b) => (a === 'AI assistant') - (b === 'AI assistant'));
    const tabKey = state.panel + '/' + state.mod;
    const current = labels.includes(active[tabKey]) ? active[tabKey] : labels[0];
    const bar = document.createElement('div');
    bar.className = 'ptab-bar principal-directory-tabs';
    bar.setAttribute('role', 'tablist');
    labels.forEach(label => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', label === current);
      b.dataset.ptabbtn = label; b.textContent = label; b.className = label === current ? 'active' : '';
      bar.appendChild(b);
    });
    items[0][0].before(bar);
    items.forEach(([el, label]) => el.classList.toggle('ptab-off', label !== current));
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ptabbtn]'); if (!b) return;
    active[state.panel + '/' + state.mod] = b.dataset.ptabbtn; apply();
  });
  AI.onRender(() => document.querySelectorAll('#view [data-pfilter]').forEach(applyPrincipalFilter));
  AI.onRender(() => document.querySelectorAll('#view [data-tfilter]').forEach(applyTeacherHistory));
  AI.onRender(() => document.querySelectorAll('#view [data-cfilter]').forEach(applyCardFilter));
  AI.onRender(apply); // registered last, so AI panels are already mounted
})();
