chrome('News','News & announcements','What’s happening at EduNext','Achievements, announcements and stories from our campus.');
add(`<section class="wrap sp"><div id="ft"></div><div class="tools"><label class="srch">${ic('search')}<input id="q" type="search" placeholder="Search news" aria-label="Search news"></label><div class="chips" id="ch"></div></div><p class="cnt" id="cnt"></p><div class="grid g4" id="gr" style="margin-top:0;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))"></div></section>`);
// Published news comes from the shared ERP website records (News & Announcements).
const all = siteContent().news, cats = ['All', ...new Set(all.map(n=>n.c))]; let cat = 'All';
const thumb = n => n.img ? `<img class="nimg" src="${esc(n.img)}" alt="" loading="lazy" onerror="this.remove()">` : '';
const card = n => `<article class="card nc">${thumb(n)}<div class="meta"><b>${esc(n.c)}</b><span>${fmt(n.d)}</span></div><h3>${esc(n.t)}</h3><p>${esc(n.x)}</p></article>`;
$('#ft').innerHTML = all.length ? `<article class="feat"><div class="vis">${n0Img(all[0])}</div><div class="tx"><div class="meta"><b>Featured · ${esc(all[0].c)}</b><span>${fmt(all[0].d)}</span></div><h2>${esc(all[0].t)}</h2><p>${esc(all[0].x)}</p></div></article>` : '';
function n0Img(n){ return n.img ? `<img src="${esc(n.img)}" alt="" onerror="this.remove()">` : ic('cap'); }
function draw(){
  const q = $('#q').value.toLowerCase(), r = all.filter(n => (cat==='All'||n.c===cat) && (n.t+n.x).toLowerCase().includes(q));
  $('#cnt').textContent = r.length + ' stor' + (r.length===1?'y':'ies');
  $('#gr').innerHTML = r.length ? r.map(card).join('') : `<div class="empty" style="grid-column:1/-1">${all.length?'No stories match. Try a different word or category.':'No news has been published yet. Please check back soon.'}</div>`;
  $('#ch').innerHTML = all.length ? cats.map(c=>`<button class="chip ${c===cat?'on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('') : '';
}
$('#q').addEventListener('input', draw);
$('#ch').addEventListener('click', e => { if (e.target.dataset.c){ cat = e.target.dataset.c; draw(); } });
draw();
