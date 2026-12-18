/* andesha.studio — le portfolio : la sélection d'abord, les familles au choix, et la ligne visée par un lien s'ouvre. */
(function () {
  'use strict';
  var rangs = [].slice.call(document.querySelectorAll('.j'));
  var boutons = [].slice.call(document.querySelectorAll('.filtre'));
  if (!rangs.length || !boutons.length) return;

  function filtrer(f) {
    boutons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.famille === f ? 'true' : 'false'); });
    rangs.forEach(function (r) {
      r.hidden = f === 'selection' ? !r.classList.contains('vedette') : !!f && r.dataset.famille !== f;
    });
    [].forEach.call(document.querySelectorAll('.j-annee'), function (a) { a.hidden = !a.querySelector('.j:not([hidden])'); });
  }
  boutons.forEach(function (b) {
    b.addEventListener('click', function () { filtrer(b.dataset.famille); });
  });

  // Un lien vers une expérience (depuis l'accueil) : on la montre et on l'ouvre.
  function viser() {
    var cible = location.hash.indexOf('#e-') === 0 ? document.getElementById(location.hash.slice(1)) : null;
    if (!cible) return;
    filtrer(cible.classList.contains('vedette') ? 'selection' : '');
    cible.open = true;
    cible.scrollIntoView({ block: 'center' });
  }
  filtrer('selection');
  viser();
  window.addEventListener('hashchange', viser);
})();
