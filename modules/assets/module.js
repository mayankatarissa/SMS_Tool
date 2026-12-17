const search = document.querySelector('#featureSearch');
const cards = [...document.querySelectorAll('.feature')];
const empty = document.querySelector('#noFeatures');

search?.addEventListener('input', () => {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const show = card.textContent.toLowerCase().includes(query);
    card.hidden = !show;
    if (show) visible++;
  });
  if (empty) empty.style.display = visible ? 'none' : 'block';
});
