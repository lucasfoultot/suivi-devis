/* =====================================================================
   SUIVI DEVIS — Menuiserie Foultot
   Appli mobile (PWA) branchée sur Supabase.
   ===================================================================== */
(function () {
  'use strict';

  const CFG = window.APP_CONFIG || {};
  const DELAI_RELANCE = CFG.DELAI_RELANCE_JOURS || 7;
  const DELAI_ALERTE = CFG.DELAI_ALERTE_DEVIS_JOURS || 8;
  const PRODUITS = ['Fenêtre', "Porte d'entrée", 'Porte de garage', 'Volet roulant', 'Volet battant',
    'Portail', 'Store banne', 'Pergola', 'Moustiquaire', 'Autre'];
  const LIEUX = [['Domicile', 'À domicile'], ['Magasin', 'Au magasin']];
  const RAISONS = ['Projet réel', "Dossier d'aide", "Projet d'achat", 'Dossier assurance', 'Estimation'];
  const STATUTS = ['En cours', 'Signé', 'Trop cher', 'Ne fera pas', 'Classé', 'Autre'];
  const MOTIFS_CLASSEMENT = ['Client injoignable', 'Projet abandonné', 'Projet reporté', 'Hors zone / hors gamme',
    'Budget insuffisant', 'Doublon', 'Autre'];
  const MOTIFS = ['Réflexion', 'Retourne le devis', 'Rendez-vous pris magasin', 'Prêt bancaire', 'Abandon du projet',
    'Consulte la concurrence', 'Aide et subvention', 'Pas de réponse', 'Autre'];
  const COULEURS = ['#002B41', '#FA9070', '#3F7D5C', '#E8A33D', '#7F9BAA', '#A8432F', '#8B8475', '#5B4B8A', '#C9B99A', '#2F8A9E'];
  const AVATARS = ['#002B41', '#3A5462', '#3F7D5C', '#D9922B', '#E9785A', '#5E7F91', '#A8432F', '#6B5B8C'];
  const JOUR = 86400000;

  const ICONES = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    list: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.3 0 4 1.5 4.6 4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    sms: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    download: '<path d="M12 4v12M6 11l6 6 6-6M4 20h16"/>',
    upload: '<path d="M12 20V8M6 13l6-6 6 6M4 4h16"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10h14V9M10 13h4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
  };
  const ico = (n, s) => '<svg class="ico" viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) +
    '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[n] || '') + '</svg>';

  let sb = null, moi = null, profils = [], devis = [];
  let filtreCom = '', filtreListe = 'tous';
  let editionId = null, detailId = null, relanceId = null;
  let dernierChargement = 0, promptInstall = null, importEnAttente = [], charge = false;

  const $ = (id) => document.getElementById(id);
  const estAdmin = () => !!moi && moi.role === 'admin';

  /* ---------------- Outils ---------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function isoLocal(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  const aujourdhui = () => isoLocal(new Date());
  const utc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const jours = (a, b) => (a && b ? Math.round((utc(b) - utc(a)) / JOUR) : null);
  const ajouterJours = (iso, n) => new Date(utc(iso) + n * JOUR).toISOString().slice(0, 10);
  const dateFr = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '–');
  function dateCourte(iso) {
    if (!iso) return '–';
    const j = jours(aujourdhui(), iso);
    if (j === 0) return "aujourd'hui"; if (j === 1) return 'demain'; if (j === -1) return 'hier';
    return new Date(utc(iso)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  }
  const euros = (n) => (Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' €';
  const eurosPrecis = (n) => (Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €';
  const pctN = (a, b) => (b > 0 ? a / b * 100 : 0);
  const pct = (a, b) => Math.round(pctN(a, b)) + ' %';
  const nomCommercial = (id) => { const p = profils.find((x) => x.id === id); return p ? p.nom : '?'; };
  function initiales(nom) {
    const m = String(nom || '?').replace(/[^\p{L}\s-]/gu, ' ').trim().split(/[\s-]+/).filter(Boolean);
    return ((m[0] || '?')[0] + (m.length > 1 ? m[m.length - 1][0] : '')).toUpperCase();
  }
  function couleurAvatar(nom) { let h = 0; for (const c of String(nom)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return AVATARS[h % AVATARS.length]; }
  const avatar = (nom) => '<div class="av" style="background:' + couleurAvatar(nom) + '">' + esc(initiales(nom)) + '</div>';
  function telPropre(t) { const s = String(t || '').replace(/[^\d+]/g, ''); return s.replace(/\D/g, '').length >= 9 ? s : ''; }
  function ville(adr) {
    const m = String(adr || '').match(/\d{5}\s+([^,]+)/);
    if (m) return m[1].trim();
    const p = String(adr || '').split(',').map((x) => x.trim()).filter((x) => x && !/^france$/i.test(x));
    if (!p.length) return '';
    const dernier = p[p.length - 1];
    return /^\d/.test(dernier) && p.length === 1 ? '' : dernier;
  }
  function classeProduit(p) {
    return p.indexOf('Fenêtre') >= 0 ? 'fenetre' : p.indexOf('Porte') >= 0 ? 'porte' : p.indexOf('Volet') >= 0 ? 'volet'
      : (p.indexOf('Pergola') >= 0 || p.indexOf('Store') >= 0) ? 'pergola' : '';
  }
  const tags = (d) => '<div class="tags">' + (d.produits || []).map((p) => '<span class="tag ' + classeProduit(p) + '">' + esc(p) + '</span>').join('') + '</div>';
  function lienGps(adresse) {
    const a = encodeURIComponent(adresse);
    return /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'https://maps.apple.com/?daddr=' + a : 'https://www.google.com/maps/dir/?api=1&destination=' + a;
  }
  function etatHtml(d) {
    const st = d.finalisation || 'En cours';
    const cl = st === 'Signé' ? 'signe' : (st === 'Trop cher' || st === 'Ne fera pas') ? 'perdu' : st === 'Classé' ? 'classe' : '';
    return '<span class="etat ' + cl + '">' + esc(st) + '</span>';
  }
  let toastTimer;
  function toast(msg, type) {
    const t = $('toast');
    t.textContent = msg; t.style.background = type === 'erreur' ? '#C2553F' : type === 'ok' ? '#3F7D5C' : '#16323F';
    t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }
  function vibrer() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* rien */ } }
  function messageErreur(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Pas de connexion internet. Rien n\'est perdu, réessaie.';
    if (/row-level security|permission denied/i.test(m)) return 'Action non autorisée pour ton compte.';
    if (/JWT|session/i.test(m)) return 'Session expirée, reconnecte-toi.';
    return m;
  }

  /* ---------------- Groupes de choix (puces) ---------------- */
  function remplirChoix(id, options) {
    $(id).innerHTML = options.map((o) => {
      const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<button type="button" class="chip" data-v="' + esc(v) + '">' + esc(l) + '</button>';
    }).join('');
  }
  function setChoix(id, val) {
    const vals = Array.isArray(val) ? val : [val];
    $(id).querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', vals.indexOf(c.getAttribute('data-v')) >= 0));
  }
  function getChoix(id) {
    const on = Array.from($(id).querySelectorAll('.chip.on')).map((c) => c.getAttribute('data-v'));
    return $(id).hasAttribute('data-multi') ? on : (on[0] || '');
  }

  /* ---------------- Règles métier ---------------- */
  const estFinalise = (d) => d.finalisation === 'Signé' || d.finalisation === 'Ne fera pas' || d.finalisation === 'Classé';
  const estClasse = (d) => d.finalisation === 'Classé';
  const actifs = (l) => l.filter((d) => !estClasse(d));
  const relanceAFaire = (d) => !!d.date_relance && !d.date_relance_effectuee && !estFinalise(d);
  const relanceDue = (d) => relanceAFaire(d) && d.date_relance <= aujourdhui();
  const relanceEnRetard = (d) => relanceAFaire(d) && d.date_relance < aujourdhui();
  function devisNonEtabli(d) {
    if (d.date_devis || !d.date_rdv || estFinalise(d)) return false;
    return jours(d.date_rdv, aujourdhui()) > DELAI_ALERTE;
  }
  const devisVisibles = () => (filtreCom ? devis.filter((d) => d.commercial_id === filtreCom) : devis);

  /* ---------------- Démarrage ---------------- */
  async function init() {
    document.querySelectorAll('[data-ico]').forEach((el) => { el.outerHTML = ico(el.getAttribute('data-ico'), el.closest('.dock-plus') ? 28 : 20); });
    if (!window.supabase || !CFG.SUPABASE_URL || CFG.SUPABASE_URL.indexOf('VOTRE') >= 0) {
      document.body.innerHTML = '<p style="padding:30px;font-family:sans-serif">Configuration manquante : renseigne config.js (adresse et clé Supabase).</p>';
      return;
    }
    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
    remplirChoix('cLieu', LIEUX); remplirChoix('cRaison', RAISONS); remplirChoix('cProduits', PRODUITS);
    remplirChoix('cStatutForm', STATUTS); remplirChoix('cMotifClassement', MOTIFS_CLASSEMENT); remplirChoix('kMotif', MOTIFS_CLASSEMENT); remplirChoix('cMotif', MOTIFS); remplirChoix('rMotif', MOTIFS);
    remplirChoix('rStatut', ['En cours', 'Signé', 'Trop cher', 'Ne fera pas']);
    remplirChoix('rNouvelle', [['0', 'Non'], ['3', 'Dans 3 j'], ['7', 'Dans 7 j'], ['15', 'Dans 15 j'], ['30', 'Dans 1 mois']]);
    $('fProduitStats').innerHTML = '<button class="chip on" data-v="">Tous</button>' + PRODUITS.map((p) => '<button class="chip" data-v="' + esc(p) + '">' + esc(p) + '</button>').join('');

    brancherEvenements();
    enregistrerServiceWorker();
    sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_OUT') afficherLogin(); });
    const { data } = await sb.auth.getSession();
    if (data && data.session) demarrer(data.session.user); else afficherLogin();
  }

  function afficherLogin() {
    moi = null; devis = []; profils = []; filtreCom = '';
    $('app').hidden = true; $('ecranLogin').hidden = false; fermerModales();
  }

  async function connexion(e) {
    e.preventDefault();
    const btn = $('btnLogin'), err = $('loginErreur');
    err.hidden = true; btn.disabled = true; btn.textContent = 'Connexion…';
    const { data, error } = await sb.auth.signInWithPassword({ email: $('loginEmail').value.trim(), password: $('loginMdp').value });
    btn.disabled = false; btn.textContent = 'Se connecter';
    if (error) { err.textContent = /Invalid login/i.test(error.message) ? 'E-mail ou mot de passe incorrect.' : messageErreur(error); err.hidden = false; return; }
    $('loginMdp').value = '';
    demarrer(data.user);
  }

  async function demarrer(user) {
    const { data: profil, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error || !profil) {
      $('ecranLogin').hidden = false; $('app').hidden = true;
      $('loginErreur').textContent = error ? messageErreur(error) : 'Compte pas encore activé. Préviens Lucas.';
      $('loginErreur').hidden = false;
      await sb.auth.signOut({ scope: 'local' });
      return;
    }
    moi = profil;
    $('ecranLogin').hidden = true; $('app').hidden = false;
    const h = new Date().getHours();
    $('bonjour').textContent = (h >= 18 ? 'Bonsoir ' : 'Bonjour ') + moi.nom;
    const dj = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('dateJour').textContent = dj.charAt(0).toUpperCase() + dj.slice(1);
    $('btnCompte').textContent = initiales(moi.nom);
    $('navEquipe').hidden = !estAdmin();
    $('navCompte').hidden = estAdmin();
    document.querySelectorAll('.admin-seul').forEach((el) => { el.hidden = !estAdmin(); });

    const rp = await sb.from('profiles').select('*').order('nom');
    profils = (rp.data && rp.data.length) ? rp.data : [moi];
    if (estAdmin()) {
      const coms = profils.filter((p) => p.role === 'commercial');
      $('chipsCommerciaux').innerHTML = '<button class="on" data-com="">Toute l\'équipe</button>' +
        coms.map((p) => '<button data-com="' + esc(p.id) + '">' + esc(p.nom) + '</button>').join('');
      $('chipsCommerciaux').hidden = false;
      const opts = profils.map((p) => [p.id, p.nom]);
      remplirChoix('cCommercial', opts); remplirChoix('cImport', opts);
    }
    squelettes();
    await chargerDevis();
    afficherBandeauInstall();
    majBandeauNotif();
    marquerVisite();
    const p = new URLSearchParams(location.search).get('devis');
    if (p) { history.replaceState(null, '', location.pathname); ouvrirDevisDemande(Number(p)); }
    else if (devisDemande) { const id = devisDemande; devisDemande = null; ouvrirDevisDemande(id); }
  }

  function squelettes() {
    ['listeRelances', 'listeNonFaits', 'listeDevis'].forEach((id) => { $(id).innerHTML = '<div class="squelette"></div><div class="squelette"></div>'; });
  }

  async function chargerDevis() {
    $('btnRafraichir').classList.add('tourne');
    // Chargement par paquets de 1000 (limite par requête de Supabase) : aucun plafond de devis
    const PAQUET = 1000;
    let tous = [], error = null;
    for (let debut = 0; ; debut += PAQUET) {
      const rep = await sb.from('devis').select('*')
        .order('date_rdv', { ascending: false }).order('id', { ascending: false })
        .range(debut, debut + PAQUET - 1);
      if (rep.error) { error = rep.error; break; }
      tous = tous.concat(rep.data || []);
      if (!rep.data || rep.data.length < PAQUET) break;
    }
    $('btnRafraichir').classList.remove('tourne');
    if (error) { toast('Chargement impossible : ' + messageErreur(error), 'erreur'); return false; }
    devis = tous; charge = true; dernierChargement = Date.now();
    rendre(); rappelsRelance();
    return true;
  }

  /* ---------------- Rendu ---------------- */
  function rendre() {
    if (!charge) return;
    rendreAccueil(); rendreListe(); rendreStats();
    if (estAdmin()) rendreEquipe();
  }

  function contactsCarte(d) {
    const tel = telPropre(d.telephone);
    return (tel ? '<a class="ic" href="tel:' + esc(tel) + '" aria-label="Appeler">' + ico('phone', 19) + '</a>' +
      '<a class="ic" href="sms:' + esc(tel) + '" aria-label="SMS">' + ico('sms', 19) + '</a>' : '') +
      (d.adresse && d.adresse.length > 3 ? '<a class="ic" href="' + esc(lienGps(d.adresse)) + '" target="_blank" rel="noopener" aria-label="Itinéraire">' + ico('pin', 19) + '</a>' : '');
  }

  function carteDevis(d, mode, i) {
    const montant = Number(d.montant) > 0 ? '<div class="carte-montant">' + euros(d.montant) + '</div>' : '';
    const v = ville(d.adresse);
    let sous = '', droite = montant, bas = '';
    if (mode === 'relance') {
      const r = jours(d.date_relance, aujourdhui());
      droite += r > 0 ? '<span class="etat retard">' + r + ' j de retard</span>' : '<span class="etat ambre">aujourd\'hui</span>';
      sous = (v ? esc(v) + ' · ' : '') + 'devis du ' + dateCourte(d.date_devis);
      bas = contactsCarte(d) + '<button class="action" data-relance="' + d.id + '">' + ico('check', 18) + 'Relancé</button>';
    } else if (mode === 'nonfait') {
      droite += '<span class="etat ambre">RDV il y a ' + jours(d.date_rdv, aujourdhui()) + ' j</span>';
      sous = (v ? esc(v) + ' · ' : '') + 'RDV ' + dateCourte(d.date_rdv);
      bas = contactsCarte(d) + '<button class="ic" data-classer="' + d.id + '" aria-label="Classer">' + ico('archive', 19) + '</button>' +
        '<button class="action ambre" data-modifier="' + d.id + '">' + ico('doc', 18) + 'Établir</button>';
    } else if (mode === 'avenir') {
      sous = 'Relance ' + dateCourte(d.date_relance) + (v ? ' · ' + esc(v) : '');
    } else {
      droite += etatHtml(d);
      sous = (v ? esc(v) + ' · ' : '') + 'RDV ' + dateCourte(d.date_rdv) + (relanceEnRetard(d) ? ' · <b style="color:#C2553F">à relancer</b>' : '');
    }
    return '<div class="carte' + (mode === 'avenir' ? ' compacte' : '') + '" data-detail="' + d.id + '" style="animation-delay:' + Math.min(i || 0, 8) * 30 + 'ms">' +
      '<div class="carte-ligne">' + avatar(d.client) +
      '<div class="carte-corps"><div class="carte-nom">' + esc(d.client) + '</div><div class="carte-sous">' + sous + '</div>' +
      (mode !== 'avenir' ? tags(d) : '') +
      (estAdmin() && !filtreCom ? '<div class="carte-com">' + esc(nomCommercial(d.commercial_id)) + '</div>' : '') + '</div>' +
      '<div class="carte-droite">' + droite + '</div></div>' +
      (bas ? '<div class="carte-bas">' + bas + '</div>' : '') + '</div>';
  }

  const vide = (titre, texte) => '<div class="vide"><b>' + titre + '</b>' + texte + '</div>';

  function rendreAccueil() {
    const liste = devisVisibles(), auj = aujourdhui(), mois = auj.slice(0, 7);
    const aRelancer = liste.filter(relanceDue).sort((a, b) => a.date_relance.localeCompare(b.date_relance) || (b.montant - a.montant));
    const nonFaits = liste.filter(devisNonEtabli).sort((a, b) => a.date_rdv.localeCompare(b.date_rdv));
    const aVenir = liste.filter((d) => relanceAFaire(d) && d.date_relance > auj && jours(auj, d.date_relance) <= 7)
      .sort((a, b) => a.date_relance.localeCompare(b.date_relance));
    const signesMois = liste.filter((d) => d.finalisation === 'Signé' && ((d.updated_at || '').slice(0, 7) === mois || (d.date_devis || '').slice(0, 7) === mois));

    $('rRelances').textContent = aRelancer.length;
    $('rNonFaits').textContent = nonFaits.length;
    $('rCA').textContent = euros(signesMois.reduce((s, d) => s + (Number(d.montant) || 0), 0));

    $('cRelances').textContent = aRelancer.length;
    $('listeRelances').innerHTML = aRelancer.length ? aRelancer.map((d, i) => carteDevis(d, 'relance', i)).join('') : vide('Aucune relance en attente', 'Tu es à jour, bravo 👌');
    $('cNonFaits').textContent = nonFaits.length;
    $('listeNonFaits').innerHTML = nonFaits.length ? nonFaits.map((d, i) => carteDevis(d, 'nonfait', i)).join('') : vide('Tous les devis sont établis', 'Aucun RDV de plus de ' + DELAI_ALERTE + ' jours en attente.');
    $('blocNonFaits').hidden = false;
    $('cAVenir').textContent = aVenir.length;
    $('blocAVenir').hidden = !aVenir.length;
    $('listeAVenir').innerHTML = aVenir.map((d, i) => carteDevis(d, 'avenir', i)).join('');

    // Chiffres
    const total = actifs(liste).length, signes = liste.filter((d) => d.finalisation === 'Signé').length;
    const duMois = liste.filter((d) => (d.date_rdv || '').slice(0, 7) === mois);
    const invites = duMois.filter((d) => d.invite_magasin).length, venus = duMois.filter((d) => d.date_venu_magasin).length;
    const avecDelai = liste.filter((d) => d.date_rdv && d.date_devis);
    const delai = avecDelai.length ? Math.round(avecDelai.reduce((s, d) => s + jours(d.date_rdv, d.date_devis), 0) / avecDelai.length) : 0;
    const enCours = liste.filter((d) => !d.finalisation || d.finalisation === 'En cours').reduce((s, d) => s + (Number(d.montant) || 0), 0);
    const caSigne = liste.filter((d) => d.finalisation === 'Signé').reduce((s, d) => s + (Number(d.montant) || 0), 0);
    $('kTaux').textContent = pct(signes, total);
    $('anneauVal').style.strokeDashoffset = 314.16 * (1 - Math.min(1, pctN(signes, total) / 100));
    $('kTauxDet').innerHTML = '<b>' + signes + '</b> signés sur ' + total + ' devis<br><b>' + euros(caSigne) + '</b> signés au total';
    $('kRelances').textContent = liste.filter(relanceAFaire).length;
    $('kDelai').textContent = delai + ' j';
    $('kInvites').textContent = invites + ' / ' + duMois.length;
    $('kVenue').textContent = pct(venus, invites);
    $('kTropCher').textContent = pct(liste.filter((d) => d.finalisation === 'Trop cher').length, total);
    $('kEnCours').textContent = euros(enCours);

    const p = $('pastille'); p.textContent = aRelancer.length; p.hidden = !aRelancer.length;
  }

  function rendreListe() {
    const q = $('recherche').value.trim().toLowerCase(), tri = $('fTri').value;
    let liste = devisVisibles().filter((d) => {
      if (q && (d.client + ' ' + (d.adresse || '') + ' ' + (d.telephone || '')).toLowerCase().indexOf(q) === -1) return false;
      const st = d.finalisation || 'En cours';
      switch (filtreListe) {
        case 'cours': return st === 'En cours';
        case 'arelancer': return relanceAFaire(d);
        case 'nonetabli': return !d.date_devis && !estFinalise(d);
        case 'classe': return st === 'Classé';
        case 'signe': return st === 'Signé';
        case 'perdu': return st === 'Trop cher' || st === 'Ne fera pas';
        default: return st !== 'Classé'; // les devis classés ne traînent plus dans la liste
      }
    });
    liste = liste.slice().sort((a, b) => {
      if (tri === 'montantDesc') return (b.montant || 0) - (a.montant || 0);
      if (tri === 'montantAsc') return (a.montant || 0) - (b.montant || 0);
      if (tri === 'relance') { if (!a.date_relance) return 1; if (!b.date_relance) return -1; return a.date_relance.localeCompare(b.date_relance); }
      return (b.date_rdv || '').localeCompare(a.date_rdv || '') || (b.id - a.id);
    });
    $('nbResultats').textContent = liste.length;
    $('listeDevis').innerHTML = liste.length ? liste.map((d, i) => carteDevis(d, 'liste', i)).join('')
      : vide(devis.length ? 'Aucun résultat' : 'Pas encore de devis', devis.length ? 'Essaie un autre filtre.' : 'Touche le bouton + pour ajouter ton premier RDV.');
  }

  function rendreStats() {
    const liste = actifs(devisVisibles());
    const signe = (arr) => arr.filter((d) => d.finalisation === 'Signé').length;
    const rapides = liste.filter((d) => d.date_rdv && d.date_devis && jours(d.date_rdv, d.date_devis) <= 5);
    const lents = liste.filter((d) => d.date_rdv && d.date_devis && jours(d.date_rdv, d.date_devis) > 5);
    $('aDelai').textContent = pct(signe(rapides), rapides.length);
    $('aDelaiDet').textContent = 'de signature, contre ' + pct(signe(lents), lents.length) + ' au-delà de 5 j';
    const venus = liste.filter((d) => d.date_venu_magasin), pasVenus = liste.filter((d) => !d.date_venu_magasin);
    $('aMagasin').textContent = pct(signe(venus), venus.length);
    $('aMagasinDet').textContent = 'de signature, contre ' + pct(signe(pasVenus), pasVenus.length) + ' sans visite';
    const compte = {};
    liste.forEach((d) => (d.produits || []).forEach((p) => { compte[p] = (compte[p] || 0) + 1; }));
    const top = Object.keys(compte).sort((a, b) => compte[b] - compte[a])[0];
    $('aProduit').textContent = top || '–';
    $('aProduitDet').textContent = top ? 'présent dans ' + compte[top] + ' devis' : 'Aucune donnée';
    const fin = liste.filter((d) => d.finalisation && d.finalisation !== 'En cours');
    $('aTransfo').textContent = pct(signe(fin), fin.length);
    $('aTransfoDet').textContent = signe(fin) + ' signés sur ' + fin.length + ' devis clôturés';
    dessinerCamembert(liste);
    rendreStatsProduit(liste);
  }

  function dessinerCamembert(liste) {
    const canvas = $('camembert'), ctx = canvas.getContext('2d');
    const mode = getChoixSegment('cMode'), st = getChoixActif('cStatut');
    const T = 260, R = 118, ratio = window.devicePixelRatio || 1;
    canvas.width = T * ratio; canvas.height = T * ratio; canvas.style.width = T + 'px'; canvas.style.height = T + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, T, T);
    const filtres = st ? liste.filter((d) => (d.finalisation || 'En cours') === st) : liste;
    const nb = {}, mt = {};
    filtres.forEach((d) => (d.produits || []).forEach((p) => { nb[p] = (nb[p] || 0) + 1; mt[p] = (mt[p] || 0) + (Number(d.montant) || 0); }));
    const val = mode === 'montant' ? mt : nb;
    const labels = Object.keys(nb).filter((l) => val[l] > 0).sort((a, b) => val[b] - val[a]);
    const total = labels.reduce((s, l) => s + val[l], 0);
    if (!total) { ctx.fillStyle = '#9A9385'; ctx.font = '15px "Source Sans 3", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Aucune donnée', T / 2, T / 2); $('legende').innerHTML = ''; return; }
    let ang = -Math.PI / 2; const c = T / 2;
    labels.forEach((l, i) => {
      const part = val[l] / total * 2 * Math.PI;
      ctx.beginPath(); ctx.arc(c, c, R, ang, ang + part); ctx.arc(c, c, R * 0.58, ang + part, ang, true); ctx.closePath();
      ctx.fillStyle = COULEURS[i % COULEURS.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      ang += part;
    });
    ctx.fillStyle = '#002B41'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '500 26px Fraunces, Georgia, serif';
    ctx.fillText(mode === 'montant' ? euros(total).replace(' €', '') : String(filtres.length), c, c - 6);
    ctx.font = '600 12px "Source Sans 3", sans-serif'; ctx.fillStyle = '#6F6A5E';
    ctx.fillText(mode === 'montant' ? 'euros' : 'devis', c, c + 16);
    $('legende').innerHTML = labels.map((l, i) => '<div class="legende-ligne"><i style="background:' + COULEURS[i % COULEURS.length] + '"></i><span>' + esc(l) +
      '</span><em>' + (mode === 'montant' ? euros(mt[l]) : nb[l] + ' devis') + ' · ' + Math.round(val[l] / total * 100) + ' %</em></div>').join('');
  }
  const getChoixSegment = (id) => { const b = $(id).querySelector('.on'); return b ? b.getAttribute('data-v') : ''; };
  const getChoixActif = getChoixSegment;

  function rendreStatsProduit(liste) {
    const f = getChoixActif('fProduitStats');
    const l = f ? liste.filter((d) => (d.produits || []).indexOf(f) >= 0) : liste;
    if (!l.length) { $('statsProduit').innerHTML = '<p class="aide" style="grid-column:1/-1">Aucun devis pour ce produit.</p>'; return; }
    const signes = l.filter((d) => d.finalisation === 'Signé');
    const ca = signes.reduce((s, d) => s + (Number(d.montant) || 0), 0);
    const avecDate = l.filter((d) => d.date_rdv && d.date_devis);
    const delai = avecDate.length ? Math.round(avecDate.reduce((s, d) => s + jours(d.date_rdv, d.date_devis), 0) / avecDate.length) : 0;
    const refus = l.filter((d) => d.finalisation === 'Trop cher' || d.finalisation === 'Ne fera pas').length;
    const bloc = (t, v, det) => '<div class="analyse"><span>' + t + '</span><b>' + v + '</b><p>' + det + '</p></div>';
    $('statsProduit').innerHTML = bloc('Devis', l.length, 'au total') + bloc('Signature', pct(signes.length, l.length), signes.length + ' signés') +
      bloc('Délai moyen', delai + ' j', 'du RDV au devis') + bloc('Panier signé', euros(signes.length ? ca / signes.length : 0), 'en moyenne') +
      bloc('CA signé', euros(ca), 'devis signés') + bloc('Perdus', refus, 'trop cher / ne fera pas');
  }

  function rendreEquipe() {
    const coms = profils.filter((p) => p.role === 'commercial' || devis.some((d) => d.commercial_id === p.id));
    if (!coms.length) { $('tableauEquipe').innerHTML = vide('Aucun commercial', 'Ajoute les comptes dans Supabase.'); return; }
    const mois = aujourdhui().slice(0, 7);
    $('tableauEquipe').innerHTML = coms.map((p) => {
      const tous = devis.filter((d) => d.commercial_id === p.id);
      const l = actifs(tous), classes = tous.length - l.length;
      const signes = l.filter((d) => d.finalisation === 'Signé');
      const ca = signes.reduce((s, d) => s + (Number(d.montant) || 0), 0);
      const enCours = l.filter((d) => !d.finalisation || d.finalisation === 'En cours').reduce((s, d) => s + (Number(d.montant) || 0), 0);
      const retards = l.filter(relanceEnRetard).length, nonFaits = l.filter(devisNonEtabli).length;
      const avecDate = l.filter((d) => d.date_rdv && d.date_devis);
      const delai = avecDate.length ? Math.round(avecDate.reduce((s, d) => s + jours(d.date_rdv, d.date_devis), 0) / avecDate.length) : 0;
      const rdvMois = l.filter((d) => (d.date_rdv || '').slice(0, 7) === mois).length;
      const dernier = l.reduce((m, d) => (d.created_at && d.created_at > m ? d.created_at : m), '');
      const taux = pctN(signes.length, l.length);
      const alertes = (retards ? '<span class="etat retard">' + retards + ' relance' + (retards > 1 ? 's' : '') + ' en retard</span>' : '') +
        (nonFaits ? '<span class="etat ambre">' + nonFaits + ' devis à établir</span>' : '') +
        (!retards && !nonFaits ? '<span class="etat signe">Suivi à jour ✓</span>' : '');
      return '<div class="equipe"><div class="equipe-haut">' + avatar(p.nom) +
        '<div class="equipe-nom"><h3>' + esc(p.nom) + '</h3><p>' + (p.derniere_visite ? 'Vu ' + dateCourte(isoLocal(new Date(p.derniere_visite))) : 'Jamais connecté') +
        ' · dernière saisie ' + (dernier ? dateCourte(dernier.slice(0, 10)) : 'jamais') + '</p></div>' +
        '<button class="equipe-voir" data-voir="' + esc(p.id) + '">Voir →</button></div>' +
        '<div class="barre"><i style="width:' + Math.min(100, taux) + '%"></i></div>' +
        '<div class="barre-leg"><span><b>' + Math.round(taux) + ' %</b> de signature</span><span>' + signes.length + ' / ' + l.length + ' devis</span></div>' +
        '<div class="alertes-equipe">' + alertes + '</div>' +
        '<div class="equipe-grille"><div><b>' + rdvMois + '</b><span>RDV ce mois</span></div><div><b>' + euros(ca) + '</b><span>CA signé</span></div>' +
        '<div><b>' + euros(enCours) + '</b><span>en cours</span></div><div><b>' + delai + ' j</b><span>délai devis</span></div>' +
        '<div><b>' + l.filter(relanceAFaire).length + '</b><span>relances prévues</span></div><div><b>' + classes + '</b><span>devis classés</span></div></div></div>';
    }).join('');
  }

  /* ---------------- Fiche client ---------------- */
  function ouvrirDetail(id) {
    const d = devis.find((x) => x.id === id); if (!d) return;
    detailId = id;
    const tel = telPropre(d.telephone), adr = d.adresse && d.adresse.length > 3;
    $('detailEntete').innerHTML = avatar(d.client) + '<div><h2>' + esc(d.client) + '</h2>' +
      '<div class="carte-montant">' + (Number(d.montant) > 0 ? eurosPrecis(d.montant) : 'Non chiffré') + '</div>' + etatHtml(d) + '</div>';
    $('detailContact').innerHTML =
      (tel ? '<a href="tel:' + esc(tel) + '">' + ico('phone', 22) + 'Appeler</a><a href="sms:' + esc(tel) + '">' + ico('sms', 22) + 'SMS</a>'
        : '<span>' + ico('phone', 22) + 'Appeler</span><span>' + ico('sms', 22) + 'SMS</span>') +
      (adr ? '<a href="' + esc(lienGps(d.adresse)) + '" target="_blank" rel="noopener">' + ico('pin', 22) + 'Itinéraire</a>' : '<span>' + ico('pin', 22) + 'Itinéraire</span>');
    $('detailRapides').innerHTML = estClasse(d)
      ? '<button class="r-classer" data-declasser="' + d.id + '">' + ico('refresh', 18) + 'Ressortir ce devis</button>'
      : estFinalise(d) ? '' :
      '<button class="r-relance" data-relance="' + d.id + '">' + ico('check', 18) + 'Relance faite</button>' +
      '<button class="r-signe" data-signer="' + d.id + '">' + ico('star', 18) + 'Signé !</button>' +
      '<button class="r-classer" data-classer="' + d.id + '">' + ico('archive', 18) + 'Classer</button>';
    $('btnSupprimer').hidden = !estAdmin();
    const info = (l, v) => (v === null || v === undefined || v === '' ? '' : '<div class="info"><span>' + l + '</span><b>' + v + '</b></div>');
    $('detailContenu').innerHTML = '<div class="infos">' +
      (estAdmin() ? info('Commercial', esc(nomCommercial(d.commercial_id))) : '') +
      info('Téléphone', esc(d.telephone)) + info('Adresse', esc(d.adresse)) +
      info('RDV', dateFr(d.date_rdv) + (d.lieu_rdv ? ' · ' + esc(d.lieu_rdv) : '')) + info('Raison', esc(d.raison_rdv)) +
      '<div class="info"><span>Produits</span><b>' + tags(d) + '</b></div>' +
      info('Devis fait le', d.date_devis && (dateFr(d.date_devis) + (d.date_rdv ? ' (' + jours(d.date_rdv, d.date_devis) + ' j après le RDV)' : ''))) +
      info('Relance prévue', d.date_relance && dateFr(d.date_relance)) +
      info('Relancé le', d.date_relance_effectuee && dateFr(d.date_relance_effectuee)) +
      info('Motif', d.motif_relance && esc(d.motif_relance + (d.precision_relance ? ' — ' + d.precision_relance : ''))) +
      info('Classé', estClasse(d) ? esc((d.motif_classement || 'Sans motif') + (d.date_classement ? ' · le ' + dateFr(d.date_classement) : '')) : '') +
      info('Magasin', d.invite_magasin ? (d.date_venu_magasin ? 'Venu le ' + dateFr(d.date_venu_magasin) : 'Invité, pas encore venu') : '') +
      (d.commentaire ? '<div class="info bloc-texte"><span>Notes</span><b>' + esc(d.commentaire) + '</b></div>' : '') +
      '</div>';
    ouvrir('modalDetail');
  }

  async function majDevis(id, payload, messageOk) {
    const { data, error } = await sb.from('devis').update(payload).eq('id', id).select().single();
    if (error) { toast(messageErreur(error), 'erreur'); return null; }
    devis = devis.map((x) => (x.id === id ? data : x));
    rendre(); rappelsRelance(); vibrer();
    if (messageOk) toast(messageOk, 'ok');
    return data;
  }

  async function signer(id) {
    const d = devis.find((x) => x.id === id); if (!d) return;
    if (!confirm('Marquer le devis de ' + d.client + ' comme signé ?')) return;
    if (await majDevis(id, { finalisation: 'Signé' }, '🎉 Devis signé !')) ouvrirDetail(id);
  }

  /* ---------------- Visite (pour les notifs « on ne t'a pas vu ») ---------------- */
  let derniereVisite = 0;
  function marquerVisite() {
    if (!moi || Date.now() - derniereVisite < 10 * 60000) return;
    derniereVisite = Date.now();
    sb.rpc('marquer_visite').then(() => {}, () => {});
  }

  /* ---------------- Classement ---------------- */
  let classerId = null;
  function ouvrirClasser(id) {
    const d = devis.find((x) => x.id === id); if (!d) return;
    classerId = id;
    $('classerClient').textContent = d.client + (d.date_rdv ? ' · RDV du ' + dateFr(d.date_rdv) : '');
    setChoix('kMotif', ''); $('kPrecision').value = ''; $('classerErreur').hidden = true;
    fermer('modalDetail'); ouvrir('modalClasser');
  }
  async function validerClasser() {
    const d = devis.find((x) => x.id === classerId); if (!d) return;
    const motif = getChoix('kMotif'), precision = $('kPrecision').value.trim(), err = $('classerErreur');
    if (!motif) { err.textContent = 'Choisis pourquoi ce devis est classé.'; err.hidden = false; return; }
    if (motif === 'Autre' && !precision) { err.textContent = 'Précise la raison.'; err.hidden = false; $('kPrecision').focus(); return; }
    const texte = motif + (precision ? ' — ' + precision : '');
    const btn = $('btnValiderClasser'); btn.disabled = true;
    const ok = await majDevis(d.id, {
      finalisation: 'Classé', motif_classement: texte, date_classement: aujourdhui(),
      commentaire: (d.commentaire ? d.commentaire + '\n' : '') + '• Classé le ' + dateFr(aujourdhui()) + ' : ' + texte
    }, '🗂️ Devis classé');
    btn.disabled = false;
    if (ok) fermer('modalClasser');
  }
  async function declasser(id) {
    const d = devis.find((x) => x.id === id); if (!d) return;
    if (!confirm('Ressortir le devis de ' + d.client + ' ? Il repassera « En cours ».')) return;
    if (await majDevis(id, {
      finalisation: 'En cours', motif_classement: null, date_classement: null,
      commentaire: (d.commentaire ? d.commentaire + '\n' : '') + '• Ressorti le ' + dateFr(aujourdhui())
    }, 'Devis ressorti ✓')) ouvrirDetail(id);
  }

  async function supprimer() {
    if (!estAdmin()) return; // les commerciaux ne suppriment pas : ils classent
    const d = devis.find((x) => x.id === detailId); if (!d) return;
    if (!confirm('Supprimer définitivement le devis de ' + d.client + ' ?\nCette action est irréversible.')) return;
    const { error } = await sb.from('devis').delete().eq('id', d.id);
    if (error) { toast('Suppression impossible : ' + messageErreur(error), 'erreur'); return; }
    devis = devis.filter((x) => x.id !== d.id);
    fermer('modalDetail'); rendre(); toast('Devis supprimé', 'ok');
  }

  /* ---------------- Relance rapide ---------------- */
  function ouvrirRelance(id) {
    const d = devis.find((x) => x.id === id); if (!d) return;
    relanceId = id;
    $('relanceClient').textContent = d.client + (Number(d.montant) > 0 ? ' · ' + euros(d.montant) : '');
    $('rDate').value = aujourdhui();
    setChoix('rMotif', ''); $('rPrecision').value = '';
    setChoix('rStatut', d.finalisation && d.finalisation !== 'Autre' ? d.finalisation : 'En cours');
    setChoix('rNouvelle', '0');
    $('relanceErreur').hidden = true;
    fermer('modalDetail'); ouvrir('modalRelance');
  }

  async function validerRelance() {
    const d = devis.find((x) => x.id === relanceId); if (!d) return;
    const motif = getChoix('rMotif'), statut = getChoix('rStatut') || 'En cours', nouvelle = parseInt(getChoix('rNouvelle') || '0', 10);
    if (!motif) { $('relanceErreur').textContent = 'Choisis le résultat de l\'appel.'; $('relanceErreur').hidden = false; return; }
    const date = $('rDate').value || aujourdhui(), precision = $('rPrecision').value.trim();
    const histo = '• Relancé le ' + dateFr(date) + ' : ' + motif + (precision ? ' (' + precision + ')' : '');
    const payload = {
      date_relance_effectuee: date, motif_relance: motif, precision_relance: precision || null, finalisation: statut,
      commentaire: (d.commentaire ? d.commentaire + '\n' : '') + histo
    };
    if (nouvelle > 0 && !(statut === 'Signé' || statut === 'Ne fera pas')) {
      payload.date_relance = ajouterJours(date, nouvelle);
      payload.date_relance_effectuee = null; // remet le devis dans les relances à faire
    }
    const btn = $('btnValiderRelance'); btn.disabled = true;
    const ok = await majDevis(d.id, payload, statut === 'Signé' ? '🎉 Devis signé !' : (payload.date_relance_effectuee === null ? 'Relance notée, prochaine le ' + dateFr(payload.date_relance) : 'Relance notée ✓'));
    btn.disabled = false;
    if (ok) fermer('modalRelance');
  }

  /* ---------------- Formulaire ---------------- */
  /* ---------------- Brouillon du formulaire (aucune saisie perdue) ---------------- */
  const FENETRES_SAISIE = ['modalForm', 'modalRelance', 'modalClasser', 'modalImport'];
  const CLE_BROUILLON = 'mf-brouillon-devis';
  const CHAMPS_TEXTE = ['client', 'telephone', 'adresse', 'dateRDV', 'montant', 'dateDevis', 'dateRelance', 'dateVenuMagasin', 'commentaire', 'precisionClassement'];
  const CHAMPS_CHOIX = ['cLieu', 'cRaison', 'cProduits', 'cStatutForm', 'cMotifClassement', 'cCommercial'];
  let formModifie = false;
  function lireFormulaire() {
    const o = {};
    CHAMPS_TEXTE.forEach((id) => { o[id] = $(id).value; });
    CHAMPS_CHOIX.forEach((id) => { o[id] = getChoix(id); });
    o.inviteMagasin = $('inviteMagasin').checked;
    return o;
  }
  function sauverBrouillon() {
    formModifie = true;
    if (editionId) return; // le brouillon ne concerne que les nouveaux RDV
    try { localStorage.setItem(CLE_BROUILLON, JSON.stringify(lireFormulaire())); } catch (e) { /* rien */ }
  }
  function effacerBrouillon() { try { localStorage.removeItem(CLE_BROUILLON); } catch (e) { /* rien */ } }
  function restaurerBrouillon() {
    let o = null; try { o = JSON.parse(localStorage.getItem(CLE_BROUILLON) || 'null'); } catch (e) { o = null; }
    if (!o || !(o.client || o.telephone || o.adresse)) return false;
    CHAMPS_TEXTE.forEach((id) => { if (o[id] != null) $(id).value = o[id]; });
    CHAMPS_CHOIX.forEach((id) => { if (o[id] != null && (o[id] !== '' || id === 'cProduits')) setChoix(id, o[id]); });
    $('inviteMagasin').checked = !!o.inviteMagasin; $('champVenu').hidden = !o.inviteMagasin;
    $('blocClassementForm').hidden = getChoix('cStatutForm') !== 'Classé';
    formModifie = true;
    return true;
  }

  function ouvrirForm(id) {
    const d = id ? devis.find((x) => x.id === id) : null;
    editionId = d ? d.id : null;
    $('formTitre').textContent = d ? d.client : 'Nouveau RDV';
    $('formErreur').hidden = true;
    const v = (k) => (d && d[k] != null ? d[k] : '');
    $('client').value = v('client'); $('telephone').value = v('telephone'); $('adresse').value = v('adresse');
    $('dateRDV').value = d ? v('date_rdv') : aujourdhui();
    setChoix('cLieu', d ? v('lieu_rdv') : 'Domicile');
    setChoix('cRaison', v('raison_rdv'));
    setChoix('cProduits', d ? d.produits || [] : []);
    $('montant').value = d && Number(d.montant) > 0 ? d.montant : '';
    $('dateDevis').value = v('date_devis'); $('dateRelance').value = v('date_relance');
    $('inviteMagasin').checked = !!(d && d.invite_magasin);
    $('dateVenuMagasin').value = v('date_venu_magasin'); $('champVenu').hidden = !$('inviteMagasin').checked;
    $('dateRelanceEffectuee').value = v('date_relance_effectuee');
    setChoix('cMotif', v('motif_relance')); $('precisionRelance').value = v('precision_relance');
    $('blocRelanceForm').hidden = !(d && (d.date_relance || d.date_relance_effectuee));
    setChoix('cStatutForm', (d && d.finalisation) || 'En cours');
    const mc = (d && d.motif_classement) || '';
    const motifConnu = MOTIFS_CLASSEMENT.find((m) => mc === m || mc.indexOf(m + ' — ') === 0) || (mc ? 'Autre' : '');
    setChoix('cMotifClassement', motifConnu);
    $('precisionClassement').value = motifConnu && mc.indexOf(motifConnu + ' — ') === 0 ? mc.slice(motifConnu.length + 3) : (motifConnu === 'Autre' && mc !== 'Autre' ? mc : '');
    $('blocClassementForm').hidden = getChoix('cStatutForm') !== 'Classé';
    $('commentaire').value = v('commentaire');
    $('blocCommercialForm').hidden = !estAdmin();
    if (estAdmin()) setChoix('cCommercial', d ? d.commercial_id : (filtreCom || (profils.find((p) => p.role === 'commercial') || moi).id));
    formModifie = false;
    if (!editionId && restaurerBrouillon()) toast('📝 Brouillon récupéré : ta saisie précédente est revenue');
    fermer('modalDetail'); ouvrir('modalForm');
    $('modalForm').querySelector('.feuille').scrollTop = 0;
  }

  async function enregistrer(e) {
    e.preventDefault();
    const err = $('formErreur'); err.hidden = true;
    const erreur = (msg, el) => { err.textContent = msg; err.hidden = false; if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('surbrillance'); void el.offsetWidth; el.classList.add('surbrillance'); } };
    const produits = getChoix('cProduits');
    for (const [id, lib] of [['client', 'le nom du client'], ['telephone', 'le téléphone'], ['adresse', 'l\'adresse'], ['dateRDV', 'la date du RDV']]) {
      if (!$(id).value.trim()) { erreur('Il manque ' + lib + '.', $(id)); $(id).focus(); return; }
    }
    if (!getChoix('cLieu')) return erreur('Choisis le lieu du RDV.', $('cLieu'));
    if (!getChoix('cRaison')) return erreur('Choisis la raison du RDV.', $('cRaison'));
    if (!produits.length) return erreur('Choisis au moins un produit.', $('cProduits'));
    const classe = getChoix('cStatutForm') === 'Classé';
    if (classe && !getChoix('cMotifClassement')) return erreur('Choisis pourquoi ce devis est classé.', $('cMotifClassement'));
    if (classe && getChoix('cMotifClassement') === 'Autre' && !$('precisionClassement').value.trim()) return erreur('Précise la raison du classement.', $('precisionClassement'));

    const nul = (x) => (x && String(x).trim() ? String(x).trim() : null);
    const payload = {
      client: $('client').value.trim(), telephone: $('telephone').value.trim(), adresse: $('adresse').value.trim(),
      montant: parseFloat(String($('montant').value).replace(',', '.')) || 0,
      date_rdv: $('dateRDV').value, lieu_rdv: getChoix('cLieu'), raison_rdv: getChoix('cRaison'), produits: produits,
      date_devis: nul($('dateDevis').value), date_relance: nul($('dateRelance').value),
      invite_magasin: $('inviteMagasin').checked, date_venu_magasin: $('inviteMagasin').checked ? nul($('dateVenuMagasin').value) : null,
      finalisation: getChoix('cStatutForm') || 'En cours', commentaire: nul($('commentaire').value)
    };
    if (!$('blocRelanceForm').hidden) {
      payload.date_relance_effectuee = nul($('dateRelanceEffectuee').value);
      payload.motif_relance = nul(getChoix('cMotif'));
      payload.precision_relance = nul($('precisionRelance').value);
    }
    if (classe) {
      const prec = $('precisionClassement').value.trim();
      payload.motif_classement = getChoix('cMotifClassement') + (prec ? ' — ' + prec : '');
      const ancien = editionId ? devis.find((x) => x.id === editionId) : null;
      payload.date_classement = (ancien && ancien.date_classement) || aujourdhui();
    } else { payload.motif_classement = null; payload.date_classement = null; }
    if (payload.date_devis && !payload.date_relance) payload.date_relance = ajouterJours(payload.date_devis, DELAI_RELANCE);
    if (estAdmin()) payload.commercial_id = getChoix('cCommercial') || moi.id;

    const btn = $('btnEnregistrer'); btn.disabled = true;
    const { data, error } = editionId
      ? await sb.from('devis').update(payload).eq('id', editionId).select().single()
      : await sb.from('devis').insert(payload).select().single();
    btn.disabled = false;
    if (error) { erreur('Pas enregistré : ' + messageErreur(error)); return; }
    if (editionId) devis = devis.map((x) => (x.id === editionId ? data : x)); else devis.unshift(data);
    if (!editionId) effacerBrouillon();
    formModifie = false;
    fermer('modalForm'); vibrer();
    toast(editionId ? 'Modifications enregistrées ✓' : 'RDV de ' + data.client + ' ajouté ✓', 'ok');
    editionId = null;
    rendre(); rappelsRelance();
  }

  /* ---------------- Exports / import ---------------- */
  function telecharger(contenu, nom, type) {
    const url = URL.createObjectURL(new Blob([contenu], { type: type }));
    const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }
  function exporterExcel() {
    if (!estAdmin()) return;
    const cols = ['Commercial', 'Client', 'Téléphone', 'Adresse', 'Montant', 'Date RDV', 'Lieu RDV', 'Raison RDV', 'Produits', 'Devis fait le',
      'Relance prévue', 'Relancé le', 'Motif relance', 'Précisions', 'Invité magasin', 'Venu magasin le', 'Statut', 'Notes'];
    const cell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
    const lignes = devisVisibles().map((d) => [nomCommercial(d.commercial_id), d.client, d.telephone, d.adresse,
      String(Number(d.montant) || 0).replace('.', ','), d.date_rdv, d.lieu_rdv, d.raison_rdv, (d.produits || []).join(', '), d.date_devis,
      d.date_relance, d.date_relance_effectuee, d.motif_relance, d.precision_relance, d.invite_magasin ? 'Oui' : 'Non',
      d.date_venu_magasin, d.finalisation || 'En cours', d.commentaire].map(cell).join(';'));
    telecharger('﻿' + cols.map(cell).join(';') + '\n' + lignes.join('\n'), 'suivi_devis_' + aujourdhui() + '.csv', 'text/csv;charset=utf-8');
  }
  function exporterJson() { if (!estAdmin()) return; telecharger(JSON.stringify(devisVisibles(), null, 2), 'suivi_devis_sauvegarde_' + aujourdhui() + '.json', 'application/json'); }

  function convertirAncien(o) {
    const dt = (x) => (x && /^\d{4}-\d{2}-\d{2}/.test(x) ? String(x).slice(0, 10) : null);
    const g = (a, b) => (o[a] !== undefined ? o[a] : o[b]);
    return {
      client: String(g('client', 'client') || '').trim(), telephone: g('telephone', 'telephone') || null, adresse: g('adresse', 'adresse') || null,
      montant: Number(g('montant', 'montant')) || 0, date_rdv: dt(g('dateRDV', 'date_rdv')), lieu_rdv: g('lieuRDV', 'lieu_rdv') || null,
      raison_rdv: g('raisonRDV', 'raison_rdv') || null, produits: Array.isArray(o.produits) ? o.produits : [],
      date_devis: dt(g('dateDevis', 'date_devis')), date_relance: dt(g('dateRelance', 'date_relance')),
      invite_magasin: !!g('inviteMagasin', 'invite_magasin'), date_venu_magasin: dt(g('dateVenuMagasin', 'date_venu_magasin')),
      date_relance_effectuee: dt(g('dateRelanceEffectuee', 'date_relance_effectuee')),
      motif_relance: g('motifRelance', 'motif_relance') || null, precision_relance: g('precisionRelance', 'precision_relance') || null,
      finalisation: g('finalisation', 'finalisation') || 'En cours', commentaire: g('commentaire', 'commentaire') || null
    };
  }
  function lireImport(ev) {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        let j = JSON.parse(r.result);
        if (j && j.record) j = j.record;
        if (j && !Array.isArray(j) && Array.isArray(j.devis)) j = j.devis;
        if (!Array.isArray(j)) throw new Error('format');
        importEnAttente = j.map(convertirAncien).filter((d) => d.client);
        if (!importEnAttente.length) throw new Error('vide');
        $('importInfo').textContent = importEnAttente.length + ' devis trouvés dans « ' + f.name + ' ».';
        $('champImportCommercial').hidden = !estAdmin();
        if (estAdmin()) setChoix('cImport', filtreCom || (profils.find((p) => p.role === 'commercial') || moi).id);
        fermer('modalCompte'); ouvrir('modalImport');
      } catch (e) { toast('Fichier non reconnu (il faut un export JSON du suivi).', 'erreur'); }
    };
    r.readAsText(f);
  }
  async function confirmerImport() {
    const cid = estAdmin() ? (getChoix('cImport') || moi.id) : moi.id;
    const lignes = importEnAttente.map((d) => Object.assign({}, d, { commercial_id: cid }));
    const btn = $('btnConfirmerImport'); btn.disabled = true; btn.textContent = 'Import…';
    let ok = 0;
    for (let i = 0; i < lignes.length; i += 100) {
      const { error } = await sb.from('devis').insert(lignes.slice(i, i + 100));
      if (error) { toast('Import interrompu après ' + ok + ' devis : ' + messageErreur(error), 'erreur'); break; }
      ok += Math.min(100, lignes.length - i);
    }
    btn.disabled = false; btn.textContent = 'Importer';
    fermer('modalImport'); importEnAttente = [];
    if (ok) toast(ok + ' devis importés ✓', 'ok');
    chargerDevis();
  }

  /* ---------------- Notifications push ---------------- */
  const URL_NOTIFS = (CFG.SUPABASE_URL || '') + '/functions/v1/notifs';
  const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
  const pushPossible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function enregistrerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Notification touchée alors que l'appli est déjà ouverte : on ouvre la fiche
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.devis) ouvrirDevisDemande(Number(e.data.devis));
    });
  }
  function cleVersOctets(b64) {
    const pad = '='.repeat((4 - b64.length % 4) % 4);
    const brut = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(brut, (c) => c.charCodeAt(0));
  }
  async function etatNotifications() {
    if (!pushPossible()) return 'impossible';
    if (Notification.permission === 'denied') return 'refuse';
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      return sub && Notification.permission === 'granted' ? 'actif' : 'inactif';
    } catch (e) { return 'inactif'; }
  }
  async function activerNotifications() {
    if (!pushPossible()) {
      toast(estIOS() ? 'Sur iPhone : ajoute d\'abord l\'appli à l\'écran d\'accueil, puis ouvre-la depuis l\'icône.' : 'Notifications non disponibles sur ce navigateur.', 'erreur');
      return false;
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Notifications refusées. Autorise-les dans les réglages du téléphone.', 'erreur'); return false; }
    try {
      const rep = await fetch(URL_NOTIFS + '?action=cle');
      const { cle } = await rep.json();
      if (!cle) throw new Error('clé indisponible');
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleVersOctets(cle) });
      const j = sub.toJSON();
      const { error } = await sb.from('push_abonnements').insert({
        endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, appareil: navigator.userAgent.slice(0, 150)
      });
      if (error && !/duplicate|unique/i.test(error.message)) throw error;
      toast('🔔 Notifications activées sur ce téléphone', 'ok');
      majBandeauNotif();
      return true;
    } catch (e) {
      toast('Activation impossible : ' + messageErreur(e), 'erreur');
      return false;
    }
  }
  async function desabonnerCeTelephone() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await sb.from('push_abonnements').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    } catch (e) { /* rien */ }
  }
  async function majBandeauNotif() {
    const b = $('bandeauNotif'); if (!b || !moi) return;
    const etat = await etatNotifications();
    // Sur iPhone, inutile de proposer tant que l'appli n'est pas installée
    if (etat === 'actif' || etat === 'refuse' || (etat === 'impossible' && !estIOS()) || (estIOS() && !estInstallee())) { b.hidden = true; return; }
    b.innerHTML = '🔔 <b>' + (estAdmin() ? 'Sois prévenu dès qu\'un commercial avance' : 'Ne rate plus une relance') +
      '</b> : active les notifications. <a href="#" id="activerNotifBandeau">Activer</a>';
    b.hidden = false;
  }
  // Pastille sur l'icône de l'appli (nombre de relances du jour)
  function rappelsRelance() {
    if (!moi) return;
    const miens = devis.filter((d) => relanceDue(d) && (estAdmin() || d.commercial_id === moi.id));
    try { if (navigator.setAppBadge) { miens.length ? navigator.setAppBadge(miens.length) : navigator.clearAppBadge(); } } catch (e) { /* non supporté */ }
  }
  // Ouverture d'une fiche depuis une notification (?devis=123)
  let devisDemande = null;
  function ouvrirDevisDemande(id) {
    if (!id) return;
    if (!charge) { devisDemande = id; return; }
    allerA('vueAccueil');
    if (devis.some((d) => d.id === id)) ouvrirDetail(id); else toast('Ce devis n\'existe plus.');
  }

  /* ---------------- Installation ---------------- */
  const estInstallee = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  function afficherBandeauInstall() {
    const b = $('bandeauInstall');
    if (estInstallee() || localStorage.getItem('bandeauInstallVu')) { b.hidden = true; return; }
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
      b.innerHTML = '📲 <b>Mets l\'appli sur ton écran d\'accueil :</b> bouton Partager ⬆︎ de Safari, puis « Sur l\'écran d\'accueil ». <a href="#" id="fermerBandeau">OK</a>';
    } else if (promptInstall) {
      b.innerHTML = '📲 <b>Installe l\'appli</b> sur ton téléphone pour l\'ouvrir en un geste. <a href="#" id="installerBandeau">Installer</a> · <a href="#" id="fermerBandeau">Plus tard</a>';
    } else {
      b.innerHTML = '📲 <b>Mets l\'appli sur ton écran d\'accueil :</b> menu ⋮ du navigateur, puis « Installer l\'application ». <a href="#" id="fermerBandeau">OK</a>';
    }
    b.hidden = false;
  }
  async function installer() {
    if (!promptInstall) { localStorage.removeItem('bandeauInstallVu'); afficherBandeauInstall(); fermer('modalCompte'); allerA('vueAccueil'); return; }
    promptInstall.prompt(); await promptInstall.userChoice; promptInstall = null; $('menuInstaller').hidden = true;
  }

  /* ---------------- Navigation ---------------- */
  function allerA(vue) {
    document.querySelectorAll('.vue').forEach((v) => { v.hidden = v.id !== vue; });
    document.querySelectorAll('.dock button[data-vue]').forEach((b) => b.classList.toggle('actif', b.getAttribute('data-vue') === vue));
    window.scrollTo({ top: 0 });
  }
  function ouvrir(id) { $(id).hidden = false; document.body.style.overflow = 'hidden'; }
  function fermer(id) { $(id).hidden = true; if (!document.querySelector('.modal:not([hidden])')) document.body.style.overflow = ''; }
  function fermerModales() { document.querySelectorAll('.modal').forEach((m) => { m.hidden = true; }); document.body.style.overflow = ''; }
  function ouvrirCompte() {
    $('compteEntete').innerHTML = '<div class="av">' + esc(initiales(moi.nom)) + '</div><div><h2>' + esc(moi.nom) + '</h2><p>' +
      (estAdmin() ? 'Administrateur · vue équipe' : 'Commercial') + '</p></div>';
    ouvrir('modalCompte');
  }

  function brancherEvenements() {
    $('formLogin').addEventListener('submit', connexion);
    $('formDevis').addEventListener('submit', enregistrer);
    $('formDevis').addEventListener('input', sauverBrouillon);
    $('formDevis').addEventListener('change', sauverBrouillon);
    $('formDevis').addEventListener('click', (e) => { if (e.target.closest('.chip')) setTimeout(sauverBrouillon, 0); });
    $('btnNouveau').addEventListener('click', () => ouvrirForm(null));
    $('btnRafraichir').addEventListener('click', async () => { if (await chargerDevis()) toast('Données à jour ✓', 'ok'); });
    $('btnCompte').addEventListener('click', ouvrirCompte);
    $('navCompte').addEventListener('click', ouvrirCompte);
    $('btnModifier').addEventListener('click', () => ouvrirForm(detailId));
    $('btnSupprimer').addEventListener('click', supprimer);
    $('btnValiderClasser').addEventListener('click', validerClasser);
    $('btnValiderRelance').addEventListener('click', validerRelance);
    $('btnConfirmerImport').addEventListener('click', confirmerImport);
    $('fichierImport').addEventListener('change', lireImport);
    $('recherche').addEventListener('input', rendreListe);
    $('fTri').addEventListener('change', rendreListe);
    $('inviteMagasin').addEventListener('change', function () { $('champVenu').hidden = !this.checked; if (!this.checked) $('dateVenuMagasin').value = ''; });
    $('dateDevis').addEventListener('change', function () { if (this.value) $('dateRelance').value = ajouterJours(this.value, DELAI_RELANCE); });

    document.addEventListener('click', (e) => {
      const t = e.target;
      const ferme = t.closest('[data-fermer]');
      if (ferme) {
        const cible = ferme.getAttribute('data-fermer');
        if (cible === 'modalForm' && formModifie && !confirm('Abandonner la saisie ? Ce qui a été rempli sera perdu.')) return;
        if (cible === 'modalForm') { if (!editionId) effacerBrouillon(); formModifie = false; }
        fermer(cible); return;
      }
      // Clic à côté d'une fenêtre : on ne ferme que les fenêtres de consultation, jamais une saisie en cours
      if (t.classList.contains('modal')) { if (FENETRES_SAISIE.indexOf(t.id) === -1) fermer(t.id); return; }

      // Puces de formulaire
      const chip = t.closest('.choix .chip');
      if (chip) {
        const g = chip.parentElement;
        if (g.hasAttribute('data-multi')) chip.classList.toggle('on');
        else { g.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === chip)); }
        if (g.id === 'cStatutForm') $('blocClassementForm').hidden = chip.getAttribute('data-v') !== 'Classé';
        return;
      }
      // Filtres à choix unique (liste, stats)
      const filtre = t.closest('.chips-defil .chip, .segment button');
      if (filtre) {
        const g = filtre.parentElement;
        g.querySelectorAll('button').forEach((c) => c.classList.toggle('on', c === filtre));
        if (g.id === 'filtresListe') { filtreListe = filtre.getAttribute('data-v'); rendreListe(); } else rendreStats();
        return;
      }
      const com = t.closest('#chipsCommerciaux button');
      if (com) {
        filtreCom = com.getAttribute('data-com');
        $('chipsCommerciaux').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === com));
        rendre(); return;
      }
      const nav = t.closest('.dock button[data-vue]'); if (nav) { allerA(nav.getAttribute('data-vue')); return; }
      const aller = t.closest('[data-aller]');
      if (aller) {
        const a = aller.getAttribute('data-aller');
        if (a === 'stats') allerA('vueStats');
        else $(a === 'relances' ? 'blocRelances' : 'blocNonFaits').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const action = t.closest('.menu-liste [data-action]');
      if (action) {
        const a = action.getAttribute('data-action');
        if (a === 'logout') { if (confirm('Se déconnecter de ce téléphone ?')) { fermerModales(); desabonnerCeTelephone().finally(() => sb.auth.signOut()); } }
        else if (a === 'exportExcel') exporterExcel();
        else if (a === 'exportJson') exporterJson();
        else if (a === 'importJson') $('fichierImport').click();
        else if (a === 'notif') activerNotifications();
        else if (a === 'installer') installer();
        return;
      }
      if (t.id === 'fermerBandeau') { e.preventDefault(); localStorage.setItem('bandeauInstallVu', '1'); $('bandeauInstall').hidden = true; return; }
      if (t.id === 'installerBandeau') { e.preventDefault(); installer(); return; }
      if (t.id === 'activerNotifBandeau') { e.preventDefault(); activerNotifications(); return; }
      const voir = t.closest('[data-voir]');
      if (voir) {
        filtreCom = voir.getAttribute('data-voir');
        $('chipsCommerciaux').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.getAttribute('data-com') === filtreCom));
        rendre(); allerA('vueAccueil'); return;
      }
      if (t.closest('a')) return; // appel, SMS, GPS : le téléphone s'en charge
      const rel = t.closest('[data-relance]'); if (rel) { ouvrirRelance(Number(rel.getAttribute('data-relance'))); return; }
      const sig = t.closest('[data-signer]'); if (sig) { signer(Number(sig.getAttribute('data-signer'))); return; }
      const cla = t.closest('[data-classer]'); if (cla) { ouvrirClasser(Number(cla.getAttribute('data-classer'))); return; }
      const dec = t.closest('[data-declasser]'); if (dec) { declasser(Number(dec.getAttribute('data-declasser'))); return; }
      const mod = t.closest('[data-modifier]'); if (mod) { ouvrirForm(Number(mod.getAttribute('data-modifier'))); return; }
      const det = t.closest('[data-detail]'); if (det) ouvrirDetail(Number(det.getAttribute('data-detail')));
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && moi && Date.now() - dernierChargement > 120000) { chargerDevis(); marquerVisite(); }
    });
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); promptInstall = e; $('menuInstaller').hidden = false;
      if (moi) afficherBandeauInstall();
    });
  }

  init();
})();
