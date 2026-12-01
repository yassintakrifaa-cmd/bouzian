// MENU op de gsm: openen en sluiten met de knop "Menu" (op de computer is het menu altijd zichtbaar).
(function () {
  const knop = document.querySelector('[data-menu-knop]');
  if (!knop) return;
  const header = knop.closest('header');

  function zet(open) {
    header.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', open);
  }

  knop.addEventListener('click', () => zet(!header.classList.contains('open')));

  // Klik buiten het menu of druk op Escape: menu sluiten
  document.addEventListener('click', e => { if (!header.contains(e.target)) zet(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zet(false); });
})();
