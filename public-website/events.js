chrome('Events','Events & calendar','Dates to remember','Open houses, meetings, celebrations and holidays at EduNext.');
add(`<section class="wrap sp"><div class="ev2"><div class="cal"><div class="ch"><button id="pv" aria-label="Previous month">‹</button><h2 id="mt"></h2><button id="nx" aria-label="Next month">›</button></div><div class="gd" id="gd"></div></div>
<aside><h2 class="t2" id="lt"></h2><div class="card up" id="ls" style="padding:8px 24px"></div></aside></div></section>`);
const now = new Date(), iso = (y,m,d) => y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
let y = now.getFullYear(), m = now.getMonth(), sel = '';
// Published, non-cancelled, upcoming events from the shared ERP website records (Events & Calendar).
const ev = siteContent().events.filter(e => e.d >= iso(now.getFullYear(),now.getMonth(),now.getDate()));
const item = e => { const x = new Date(e.d+'T00:00'); return `<div class="it"><span class="dt"><b>${x.getDate()}</b><small>${MON[x.getMonth()]}</small></span><div>${e.img?`<img class="eimg" src="${esc(e.img)}" alt="" loading="lazy" onerror="this.remove()">`:''}<strong>${esc(e.t)}</strong>${e.c?` <small class="ecat">${esc(e.c)}</small>`:''}<p>${esc(e.x)}</p><div class="m" style="display:flex;gap:14px;margin-top:6px;font-size:12px;color:var(--mut)">${e.h?`<span style="display:flex;gap:4px;align-items:center">${ic('clock')} ${esc(e.h)}</span>`:''}${e.p?`<span style="display:flex;gap:4px;align-items:center">${ic('pin')} ${esc(e.p)}</span>`:''}</div></div></div>`; };
function draw(){
  const first = new Date(y,m,1).getDay(), days = new Date(y,m+1,0).getDate(), td = iso(now.getFullYear(),now.getMonth(),now.getDate());
  $('#mt').textContent = new Date(y,m,1).toLocaleString('en-IN',{month:'long',year:'numeric'});
  let h = ['S','M','T','W','T','F','S'].map(d=>`<div class="w">${d}</div>`).join('') + '<span></span>'.repeat(first);
  for (let d=1; d<=days; d++){ const k = iso(y,m,d), has = ev.some(e=>e.d===k);
    h += `<button class="c ${has?'has':''} ${k===td?'td':''} ${k===sel?'sel':''}" data-d="${k}" ${has?'':'disabled'} aria-label="${d} ${MON[m]}${has?' has events':''}">${d}</button>`; }
  $('#gd').innerHTML = h;
  const list = sel ? ev.filter(e=>e.d===sel) : ev.filter(e=>e.d>=iso(y,m,1)&&e.d<=iso(y,m,days));
  $('#lt').textContent = sel ? 'Events on ' + fmt(sel) : 'Events this month';
  const up = ev.filter(e=>e.d>=td).slice(0,4);
  $('#ls').innerHTML = list.length ? list.map(item).join('') : (up.length ? `<div class="empty" style="border:0">No events this month. Upcoming:</div>` + up.map(item).join('') : `<div class="empty" style="border:0">No upcoming events have been published yet.</div>`);
}
$('#pv').onclick = () => { m--; if (m<0){ m=11; y--; } sel=''; draw(); };
$('#nx').onclick = () => { m++; if (m>11){ m=0; y++; } sel=''; draw(); };
$('#gd').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b && !b.disabled){ sel = sel===b.dataset.d ? '' : b.dataset.d; draw(); } });
draw();
