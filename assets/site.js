// andesha.studio — thème, rubriques en onglets, apparitions, voyage entre les mondes, formulaire.
(function () {
  var racine = document.documentElement;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Thème : clair par défaut, sombre au choix, gardé dans le navigateur.
  var bouton = document.querySelector('.outil.theme');
  var meta = document.querySelector('meta[name="theme-color"]');
  function couleur() { if (meta) meta.content = racine.dataset.theme === 'nuit' ? '#0D0D0F' : '#F6F6F7'; }
  couleur();
  if (bouton) bouton.addEventListener('click', function () {
    var nuit = racine.dataset.theme !== 'nuit';
    if (nuit) racine.dataset.theme = 'nuit'; else delete racine.dataset.theme;
    try { localStorage.setItem('andesha-theme', nuit ? 'nuit' : 'jour'); } catch (e) {}
    bouton.setAttribute('aria-pressed', nuit ? 'true' : 'false');
    couleur();
  });

  // La hauteur réelle de la barre sert à coller la bande des rubriques juste dessous.
  var barre = document.querySelector('.barre');
  function mesurer() { if (barre) racine.style.setProperty('--barre', barre.offsetHeight + 'px'); }
  mesurer();
  window.addEventListener('resize', mesurer);
  window.addEventListener('load', mesurer);
  function versRail() {
    if (!rail) return;
    window.scrollTo({ top: rail.getBoundingClientRect().top + window.scrollY - (barre ? barre.offsetHeight : 0) + 1, behavior: 'instant' });
  }

  // L'onglet du canal ouvert reste visible dans la bande, sur téléphone.
  var courant = document.querySelector('.onglet[aria-current="page"]');
  var bande = document.querySelector('.onglets');
  if (courant && bande && bande.scrollWidth > bande.clientWidth) {
    bande.scrollLeft = courant.offsetLeft - (bande.clientWidth - courant.offsetWidth) / 2;
  }

  // Rubriques d'une page de canal : de vrais onglets, l'adresse suit (#evenementiel…).
  var tabs = [].slice.call(document.querySelectorAll('.sous-onglet'));
  var rail = document.querySelector('.sous-onglets-rail');
  var liste = document.querySelector('.sous-onglets'), trait = null;
  if (liste && tabs.length) {
    trait = document.createElement('span');
    trait.className = 'sous-trait';
    liste.appendChild(trait);
    liste.classList.add('glisse');
  }
  function placer() {
    if (!trait) return;
    var actif = liste.querySelector('[aria-selected="true"]');
    if (!actif) return;
    trait.style.translate = (actif.offsetLeft + 14) + 'px 0';
    trait.style.width = Math.max(0, actif.offsetWidth - 28) + 'px';
  }
  window.addEventListener('resize', placer);
  window.addEventListener('load', placer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placer);
  function choisir(id, defiler) {
    var trouve = false;
    tabs.forEach(function (tab) {
      var actif = tab.getAttribute('aria-controls') === id;
      if (actif) trouve = true;
    });
    if (!trouve) return false;
    tabs.forEach(function (tab) {
      var actif = tab.getAttribute('aria-controls') === id;
      tab.setAttribute('aria-selected', actif ? 'true' : 'false');
      tab.tabIndex = actif ? 0 : -1;
      var panneau = document.getElementById(tab.getAttribute('aria-controls'));
      if (panneau) {
        panneau.hidden = !actif;
        if (actif) [].forEach.call(panneau.querySelectorAll('.revele'), function (el) { observer(el); });
      }
    });
    placer();
    if (defiler && rail && rail.getBoundingClientRect().top <= (barre ? barre.offsetHeight : 0) + 1) versRail();
    return true;
  }
  var vus;
  function observer(el) {
    if (el.classList.contains('vu')) return;
    if (vus) vus.observe(el); else el.classList.add('vu');
  }
  if ('IntersectionObserver' in window) {
    vus = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (x) {
        if (x.isIntersecting) { x.target.classList.add('vu'); vus.unobserve(x.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
  }
  if (tabs.length) {
    var depart = location.hash.slice(1);
    if (!choisir(depart, false)) choisir(tabs[0].getAttribute('aria-controls'), false);
    else { versRail(); window.addEventListener('load', versRail); }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function (ev) {
        ev.preventDefault();
        var id = tab.getAttribute('aria-controls');
        choisir(id, true);
        history.replaceState(null, '', '#' + id);
      });
      tab.addEventListener('keydown', function (ev) {
        var pas = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!pas) return;
        ev.preventDefault();
        var suivant = tabs[(i + pas + tabs.length) % tabs.length];
        suivant.focus(); suivant.click();
      });
    });
    // Un lien de la page vers une rubrique (« Devenir partenaire ») ouvre son onglet.
    window.addEventListener('hashchange', function () {
      if (choisir(location.hash.slice(1), false)) versRail();
    });
  }
  [].forEach.call(document.querySelectorAll('.revele'), function (el) {
    var panneau = el.closest('.panneau');
    if (panneau && panneau.hidden) return;
    observer(el);
  });

  // Sur petit écran, la barre s'efface quand on descend et revient quand on remonte.
  var dernier = window.scrollY, attente = false;
  window.addEventListener('scroll', function () {
    if (attente) return;
    attente = true;
    requestAnimationFrame(function () {
      attente = false;
      var y = window.scrollY;
      if (window.innerWidth > 1140 || y < 160) racine.classList.remove('barre-cachee');
      else if (y > dernier + 6) racine.classList.add('barre-cachee');
      else if (y < dernier - 6) racine.classList.remove('barre-cachee');
      dernier = y;
      suivre();
    });
  }, { passive: true });

  // Les chiffres comptent jusqu'à leur valeur quand ils arrivent à l'écran.
  if (!calme && !document.hidden) [].forEach.call(document.querySelectorAll('.faits strong'), function (el) {
    var but = el.textContent.trim();
    if (!/^\d+$/.test(but)) return;
    var n = parseInt(but, 10), debut = null;
    el.textContent = '0';
    function pas(t) {
      if (debut === null) debut = t;
      var p = Math.min(1, (t - debut) / 1100);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(pas); else el.textContent = but;
    }
    setTimeout(function () { requestAnimationFrame(pas); }, 450);
    setTimeout(function () { el.textContent = but; }, 2600);
  });

  // L'itinéraire de l'accueil : un point par monde, celui de l'escale en vue grossit.
  var escales = document.querySelector('.escales'), itineraire = document.querySelector('.itineraire');
  var etapes = itineraire ? [].slice.call(itineraire.querySelectorAll('a')) : [];
  function pasEscale() { return escales.offsetHeight / Math.max(1, etapes.length); }
  function suivre() {
    if (!escales || !itineraire) return;
    var r = escales.getBoundingClientRect(), h = window.innerHeight;
    itineraire.classList.toggle('visible', r.top < h * .6 && r.bottom > h * .5);
    var i = Math.max(0, Math.min(etapes.length - 1, Math.floor((h * .55 - r.top) / pasEscale())));
    etapes.forEach(function (a, k) { a.classList.toggle('ici', k === i); });
  }
  etapes.forEach(function (a, k) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var haut = escales.getBoundingClientRect().top + window.scrollY + k * pasEscale() - (barre ? barre.offsetHeight : 0) - 14;
      window.scrollTo({ top: haut, behavior: calme ? 'auto' : 'smooth' });
    });
  });
  suivre();

  // Le voyage : la planète du monde où l'on va grandit jusqu'à sa place dans la page suivante.
  var ici = document.body.dataset.canal || '';
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest ? ev.target.closest('a[data-vers]') : null;
    if (!a || a.dataset.vers === ici) return;
    var toutes = [].slice.call(document.querySelectorAll('[data-sphere]'));
    toutes.forEach(function (x) { x.style.viewTransitionName = 'none'; });
    var choix = '[data-sphere="' + a.dataset.vers + '"]';
    var sphere = a.matches(choix) ? a : a.querySelector(choix);
    var monde = a.closest('.monde');
    if (!sphere && monde) sphere = monde.querySelector(choix);
    if (!sphere) sphere = toutes.filter(function (x) {
      var r = x.getBoundingClientRect();
      return x.matches(choix) && r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
    })[0];
    if (sphere) sphere.style.viewTransitionName = 'monde';
  });

  // Si le navigateur renonce à une transition (onglet en arrière-plan), ce n'est pas une erreur.
  ['pageswap', 'pagereveal'].forEach(function (nom) {
    window.addEventListener(nom, function (ev) {
      var vt = ev.viewTransition;
      if (!vt) return;
      ['ready', 'finished', 'updateCallbackDone'].forEach(function (p) { if (vt[p] && vt[p].catch) vt[p].catch(function () {}); });
    });
  });

  // Le sigle : le nom du monde survolé (cercle ou étoile) s'écrit dessous.
  var legende = document.querySelector('.legende');
  if (legende) [].forEach.call(document.querySelectorAll('.quatuor [data-nom]'), function (q) {
    q.addEventListener('mouseenter', function () { legende.textContent = q.dataset.nom; legende.style.color = 'var(--' + q.dataset.vers + '-texte)'; });
    q.addEventListener('mouseleave', function () { legende.textContent = legende.dataset.repos; legende.style.color = ''; });
  });

  // Formulaire : rien n'est envoyé au site, on ouvre la messagerie avec le message prêt.
  var formulaire = document.querySelector('.formulaire');
  if (formulaire) formulaire.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var nom = formulaire.elements.nom, message = formulaire.elements.message, structure = formulaire.elements.structure;
    var manque = null;
    [message, nom].forEach(function (champ) {
      var vide = !champ.value.trim();
      champ.classList.toggle('faux', vide);
      champ.setAttribute('aria-invalid', vide ? 'true' : 'false');
      if (vide) manque = champ;
    });
    if (manque) { manque.focus(); return; }
    var choix = formulaire.querySelector('input[name="canal"]:checked');
    var sujet = formulaire.dataset.sujet + ' · ' + choix.value;
    var signature = nom.value.trim() + (structure.value.trim() ? '\n' + structure.value.trim() : '');
    var lien = document.createElement('a');
    lien.href = 'mailto:' + choix.dataset.adresse + '?subject=' + encodeURIComponent(sujet) +
      '&body=' + encodeURIComponent(message.value.trim() + '\n\n' + signature);
    lien.hidden = true;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
  });
})();
