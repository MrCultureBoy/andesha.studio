/* Articles : barre de lecture, quiz, carnet de lecture.
   Tout reste dans ce navigateur (localStorage) : rien n'est envoyé nulle part. */
(function () {
  var CLE = 'andesha-carnet';
  var NIVEAUX = [[0, 'Curieux'], [10, 'Lecteur'], [40, 'Habitué'], [100, 'Connaisseur'], [200, 'Expert'], [400, 'Encyclopédie']];
  function lire() {
    try { var c = JSON.parse(localStorage.getItem(CLE)); if (c && c.lus) return c; } catch (e) {}
    return { lus: {}, jours: [] };
  }
  function garder(c) { try { localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) {} }
  function jour(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function points(c) {
    var p = 0;
    for (var s in c.lus) p += 1 + (c.lus[s].q || 0);
    return p;
  }
  function niveau(p) {
    var i = 0;
    while (i + 1 < NIVEAUX.length && p >= NIVEAUX[i + 1][0]) i++;
    return { rang: i + 1, nom: NIVEAUX[i][1], suivant: NIVEAUX[i + 1] ? NIVEAUX[i + 1] : null, depuis: NIVEAUX[i][0] };
  }
  function serie(c) {
    var jours = {}; (c.jours || []).forEach(function (j) { jours[j] = 1; });
    var d = new Date(), n = 0;
    if (!jours[jour(d)]) d.setDate(d.getDate() - 1);
    while (jours[jour(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function noter(c, slug, monde, quiz) {
    var a = c.lus[slug] || { m: monde, d: jour() };
    if (quiz != null && (a.q == null || quiz > a.q)) a.q = quiz;
    c.lus[slug] = a;
    var j = jour();
    if ((c.jours || []).indexOf(j) < 0) { c.jours = (c.jours || []).concat(j).slice(-400); }
    garder(c);
  }
  function el(tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }

  var carnet = lire();

  /* Coche sur les articles déjà lus, partout où il y a une liste. */
  function cocher() {
    [].forEach.call(document.querySelectorAll('.articles a[data-slug]'), function (a) {
      var l = carnet.lus[a.dataset.slug];
      a.classList.toggle('a-lu', !!l);
      var meta = a.querySelector('.a-meta'), vieux = a.querySelector('.a-etat');
      if (vieux) vieux.remove();
      if (l && meta) meta.appendChild(el('span', 'a-etat', l.q != null ? 'Lu · quiz ' + l.q + '/3' : 'Lu'));
    });
  }
  cocher();

  /* Le carnet en tête de la page Articles. */
  var boite = document.querySelector('[data-carnet]');
  function dessinerCarnet() {
    if (!boite) return;
    var total = +boite.dataset.total, lus = Object.keys(carnet.lus).length, p = points(carnet), n = niveau(p), s = serie(carnet);
    var parfaits = 0; for (var k in carnet.lus) if (carnet.lus[k].q === 3) parfaits++;
    boite.hidden = false;
    boite.innerHTML = '';
    var tete = el('div', 'carnet-tete');
    tete.appendChild(el('p', 'sur', 'Votre carnet'));
    tete.appendChild(el('p', 'carnet-niveau', 'Niveau ' + n.rang + ' · ' + n.nom));
    boite.appendChild(tete);
    var jauge = el('div', 'carnet-jauge'), plein = el('i');
    var part = n.suivant ? (p - n.depuis) / (n.suivant[0] - n.depuis) : 1;
    plein.style.width = Math.max(2, Math.round(part * 100)) + '%';
    jauge.appendChild(plein); boite.appendChild(jauge);
    boite.appendChild(el('p', 'carnet-suite', n.suivant ? (n.suivant[0] - p) + ' point' + (n.suivant[0] - p > 1 ? 's' : '') + ' avant « ' + n.suivant[1] + ' »' : 'Le dernier niveau est atteint.'));
    var chiffres = el('dl', 'carnet-chiffres');
    [[lus + ' / ' + total, 'articles lus'], [p, 'points'], [parfaits, 'quiz sans faute'], [s, s > 1 ? 'jours de suite' : 'jour de suite']].forEach(function (x) {
      var d = el('div'); d.appendChild(el('dt', null, x[1])); d.appendChild(el('dd', null, String(x[0]))); chiffres.appendChild(d);
    });
    boite.appendChild(chiffres);
    boite.appendChild(el('p', 'carnet-regle', lus ? 'Un point par article lu, un par bonne réponse. Gardé dans ce navigateur seulement.' : 'Lisez un article jusqu\'au bout et répondez à son quiz : un point par article, un par bonne réponse. Gardé dans ce navigateur seulement.'));
    [].forEach.call(document.querySelectorAll('.a-sommaire a[data-monde]'), function (a) {
      var m = a.dataset.monde, faits = 0;
      for (var k in carnet.lus) if (carnet.lus[k].m === m) faits++;
      var nb = a.querySelector('span'); if (!nb) return;
      nb.textContent = faits ? faits + ' / ' + nb.dataset.total : nb.dataset.total;
      a.classList.toggle('complet', faits >= +nb.dataset.total);
    });
  }
  if (boite) [].forEach.call(document.querySelectorAll('.a-sommaire a[data-monde] span'), function (s) { s.dataset.total = s.textContent; });
  dessinerCarnet();

  /* Page d'un article. */
  var page = document.querySelector('main.article[data-slug]');
  if (!page) return;
  var slug = page.dataset.slug, monde = page.dataset.monde, corps = page.querySelector('.article-corps');

  var barre = el('div', 'lecture-barre'); barre.setAttribute('aria-hidden', 'true');
  var trait = el('i'); barre.appendChild(trait); document.body.appendChild(barre);
  var fini = !!carnet.lus[slug];
  function avancer() {
    var r = corps.getBoundingClientRect(), h = window.innerHeight;
    var part = Math.min(1, Math.max(0, (h * 0.85 - r.top) / r.height));
    trait.style.transform = 'scaleX(' + part + ')';
    if (!fini && part >= 0.98) { fini = true; carnet = lire(); noter(carnet, slug, monde); cocher(); }
  }
  var attente = false;
  window.addEventListener('scroll', function () { if (attente) return; attente = true; requestAnimationFrame(function () { attente = false; avancer(); }); }, { passive: true });
  window.addEventListener('resize', avancer);
  avancer();

  var source = page.querySelector('script.quiz-donnees'), zone = page.querySelector('[data-quiz]');
  if (!source || !zone) return;
  var questions; try { questions = JSON.parse(source.textContent); } catch (e) { return; }
  zone.hidden = false;

  function jouer() {
    var bonnes = 0, faites = 0;
    zone.innerHTML = '';
    var tete = el('header', 'quiz-tete');
    tete.appendChild(el('p', 'sur', 'Testez-vous'));
    tete.appendChild(el('h2', null, 'Trois questions sur cet article'));
    var deja = carnet.lus[slug] && carnet.lus[slug].q;
    tete.appendChild(el('p', 'quiz-aide', deja != null ? 'Votre meilleur score : ' + deja + '/3. Rejouez pour l\'améliorer.' : 'Un point par bonne réponse, ajouté à votre carnet.'));
    zone.appendChild(tete);
    var liste = el('ol', 'quiz-liste');
    questions.forEach(function (q, i) {
      var li = el('li', 'quiz-q');
      li.appendChild(el('p', 'quiz-intitule', q.q));
      var choix = el('div', 'quiz-choix'); choix.setAttribute('role', 'group'); choix.setAttribute('aria-label', 'Question ' + (i + 1));
      var expl = el('p', 'quiz-expl'); expl.hidden = true; expl.setAttribute('aria-live', 'polite');
      q.choix.forEach(function (txt, j) {
        var b = el('button', 'quiz-rep', txt); b.type = 'button';
        b.addEventListener('click', function () {
          if (li.dataset.fait) return;
          li.dataset.fait = '1'; faites++;
          var juste = j === q.bonne; if (juste) bonnes++;
          [].forEach.call(choix.children, function (x, k) { x.disabled = true; if (k === q.bonne) x.classList.add('juste'); });
          if (!juste) b.classList.add('faux');
          li.classList.add(juste ? 'reussie' : 'ratee');
          expl.textContent = (juste ? 'Exact. ' : 'Pas tout à fait. ') + q.explication;
          expl.hidden = false;
          if (faites === questions.length) conclure(bonnes);
        });
        choix.appendChild(b);
      });
      li.appendChild(choix); li.appendChild(expl); liste.appendChild(li);
    });
    zone.appendChild(liste);
  }
  function conclure(bonnes) {
    carnet = lire(); noter(carnet, slug, monde, bonnes); fini = true; cocher();
    var p = points(carnet), n = niveau(p), lus = Object.keys(carnet.lus).length;
    var faitsMonde = 0; for (var k in carnet.lus) if (carnet.lus[k].m === monde) faitsMonde++;
    var bilan = el('div', 'quiz-bilan');
    bilan.appendChild(el('p', 'quiz-score', bonnes + '/3'));
    var mots = ['À relire : les réponses sont dans l\'article.', 'Un bon début.', 'Presque parfait.', 'Sans faute.'];
    var txt = el('div');
    txt.appendChild(el('p', 'quiz-mot', mots[bonnes]));
    txt.appendChild(el('p', 'quiz-carnet', p + ' points · niveau ' + n.rang + ' (' + n.nom + ') · ' + lus + ' article' + (lus > 1 ? 's' : '') + ' lu' + (lus > 1 ? 's' : '') + ', dont ' + faitsMonde + ' / ' + page.dataset.totalMonde + ' dans ce monde'));
    var actions = el('p', 'quiz-actions');
    var encore = el('button', 'quiz-encore', 'Rejouer'); encore.type = 'button'; encore.addEventListener('click', jouer);
    actions.appendChild(encore);
    var lien = el('a', null, 'Voir mon carnet'); lien.href = '/articles/#carnet'; actions.appendChild(lien);
    var suivant = [].filter.call(page.querySelectorAll('.a-voisins a[data-slug]'), function (a) { return !carnet.lus[a.dataset.slug]; })[0];
    if (suivant) { var s = el('a', null, 'Article suivant'); s.href = suivant.getAttribute('href'); actions.appendChild(s); }
    txt.appendChild(actions);
    bilan.appendChild(txt);
    zone.appendChild(bilan);
  }
  jouer();
})();
