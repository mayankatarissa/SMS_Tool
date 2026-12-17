chrome('FAQs','Frequently asked questions','Quick answers for parents and students','Can’t find what you need? Call or email the school office.');
add(`<section class="wrap sp"><div class="tools"><label class="srch">${ic('search')}<input id="q" type="search" placeholder="Search questions" aria-label="Search questions"></label><div class="chips" id="ch"></div></div><div class="acc" id="ac"></div></section>`);
const cats = ['All', ...new Set(SC.faqs.map(f=>f.c))]; let cat = 'All';
function draw(){
  const q = $('#q').value.toLowerCase(), r = SC.faqs.filter(f=>(cat==='All'||f.c===cat)&&(f.q+f.a).toLowerCase().includes(q));
  $('#ac').innerHTML = r.length ? r.map(f=>`<details><summary><span><small>${f.c}</small>${f.q}</span></summary><p>${f.a}</p></details>`).join('') : `<div class="empty">No questions match. Call us on ${SC.phone} and we will help.</div>`;
  $('#ch').innerHTML = cats.map(c=>`<button class="chip ${c===cat?'on':''}" data-c="${c}">${c}</button>`).join('');
}
$('#q').addEventListener('input', draw);
$('#ch').addEventListener('click', e => { if (e.target.dataset.c){ cat = e.target.dataset.c; draw(); } });
draw();
