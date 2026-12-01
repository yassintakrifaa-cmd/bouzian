// INLOGGEN & ACCOUNT (account.html)
// Links: klanten (inloggen of account maken). Rechts: personeel (alleen inloggen).
// Ingelogd als klant: eigen gegevens en bestellingen. Ingelogd als slager: door naar het slagersscherm.
(function () {
  const { $, euro, esc } = Bouzian.helpers;
  const auth = Bouzian.auth;
  const opslag = Bouzian.opslag;

  // Kwam de klant van de bestelpagina? Dan na het inloggen terug daarheen.
  const terugNaarBestellen = new URLSearchParams(window.location.search).get('terug') === 'bestellen';

  function naInloggen() {
    if (terugNaarBestellen) window.location.href = 'bestellen.html';
    else toon();
  }

  // Knop uitzetten zolang we op de server wachten
  async function bezig(form, tekst, taak) {
    const knop = form.querySelector('button[type="submit"]');
    const oud = knop.textContent;
    knop.disabled = true;
    knop.textContent = tekst;
    try { return await taak(); } finally { knop.disabled = false; knop.textContent = oud; }
  }

  // ---------- Bestellingen van de klant ----------
  function datum(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('nl-BE') + ' ' + d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });
  }

  function kaart(b) {
    return `
      <article class="order">
        <div class="order-head">
          <h3><span class="order-id">${esc(b.code)}</span></h3>
          <span class="status s-${b.status}">${opslag.LABELS[b.status]}</span>
        </div>
        <div class="meta">Besteld op ${datum(b.tijdstip)} · Ophalen: <strong>${esc(b.pickup)}</strong></div>
        <ul>${b.items.map(it => `<li>${esc(it.q)} ${esc(it.name)}</li>`).join('')}</ul>
        ${b.note ? `<div class="meta">Opmerking: ${esc(b.note)}</div>` : ''}
        <div class="meta">Geschat totaal: ${euro(b.total)} · betalen in de winkel</div>
      </article>`;
  }

  // ---------- Juiste scherm tonen ----------
  // Er is altijd maar één scherm zichtbaar
  function scherm(id) {
    ['loginView', 'vergetenView', 'nieuwView', 'accountView'].forEach(s => { $(s).hidden = s !== id; });
  }

  async function toon() {
    const klant = await auth.huidigeKlant();
    if (klant && klant.rol === 'slager') {
      window.location.href = 'slager/index.html';
      return;
    }
    scherm(klant ? 'accountView' : 'loginView');
    if (!klant) return;

    $('klantNaam').textContent = klant.naam || klant.email;
    $('klantGegevens').textContent = klant.email + (klant.telefoon ? ' · ' + klant.telefoon : '');
    $('mijnBestellingen').innerHTML = '<p class="hint">Bestellingen laden…</p>';

    try {
      const lijst = await opslag.bestellingenVanKlant(klant.id);
      $('mijnBestellingen').innerHTML = lijst.length
        ? lijst.map(kaart).join('')
        : '<div class="panel empty">U hebt nog geen bestellingen geplaatst.</div>';
    } catch (err) {
      $('mijnBestellingen').innerHTML = `<div class="panel empty">${esc(err.message)}</div>`;
    }
  }

  // ---------- Inloggen ----------
  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('loginEmail').value;
    const wachtwoord = $('loginPass').value;
    if (!email.trim() || !wachtwoord) {
      $('loginErr').textContent = 'Vul uw e-mailadres en wachtwoord in.';
      return;
    }
    const fout = await bezig($('loginForm'), 'Bezig…', () => auth.inloggen(email, wachtwoord));
    if (!fout) {
      $('loginForm').reset();
      naInloggen();
    } else {
      $('loginErr').textContent = fout;
      $('loginPass').value = '';
      $('loginPass').focus();
    }
  });

  // ---------- Account maken ----------
  $('regForm').addEventListener('submit', async e => {
    e.preventDefault();
    const gegevens = {
      naam: $('regName').value.trim(),
      email: $('regEmail').value.trim(),
      telefoon: $('regPhone').value.trim(),
      wachtwoord: $('regPass').value
    };
    const fout = tekst => { $('regErr').textContent = tekst; };

    if (!gegevens.naam) return fout('Vul uw naam in.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gegevens.email)) return fout('Vul een geldig e-mailadres in.');
    if (gegevens.telefoon.replace(/\D/g, '').length < 9) return fout('Vul een geldig telefoonnummer in.');
    if (gegevens.wachtwoord.length < 6) return fout('Kies een wachtwoord van minstens 6 tekens.');

    const resultaat = await bezig($('regForm'), 'Bezig…', () => auth.registreerKlant(gegevens));
    if (!resultaat.ok) return fout(resultaat.fout);
    // Welkomstmail sturen (niet wachten: de klant kan meteen verder)
    auth.toegangsSleutel().then(token => { if (token) Bouzian.mail.stuurWelkom(token); });
    $('regForm').reset();
    naInloggen();
  });

  // ---------- Personeel ----------
  $('staffForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('staffEmail').value;
    const wachtwoord = $('staffPass').value;
    if (!email.trim() || !wachtwoord) {
      $('staffErr').textContent = 'Vul uw e-mailadres en wachtwoord in.';
      return;
    }
    const fout = await bezig($('staffForm'), 'Bezig…', () => auth.inloggenSlager(email, wachtwoord));
    if (!fout) {
      window.location.href = 'slager/index.html';
    } else {
      $('staffErr').textContent = fout;
      $('staffPass').value = '';
      $('staffPass').focus();
    }
  });

  // ---------- Wisselen tussen inloggen en account maken ----------
  function wissel(registreren) {
    $('loginForm').hidden = registreren;
    $('regForm').hidden = !registreren;
    $(registreren ? 'regName' : 'loginEmail').focus();
  }
  $('naarRegistreren').addEventListener('click', () => wissel(true));
  $('naarInloggen').addEventListener('click', () => wissel(false));

  ['staffEmail', 'staffPass'].forEach(id => $(id).addEventListener('input', () => { $('staffErr').textContent = ''; }));
  ['loginEmail', 'loginPass'].forEach(id => $(id).addEventListener('input', () => { $('loginErr').textContent = ''; }));
  ['regName', 'regEmail', 'regPhone', 'regPass'].forEach(id => $(id).addEventListener('input', () => { $('regErr').textContent = ''; }));

  $('logout').addEventListener('click', async () => {
    await auth.uitloggen();
    toon();
  });

  // ---------- Wachtwoord vergeten ----------
  document.querySelectorAll('[data-vergeten]').forEach(knop => knop.addEventListener('click', () => {
    $('vergetenErr').textContent = '';
    $('vergetenOk').textContent = '';
    scherm('vergetenView');
    $('vergetenEmail').focus();
  }));
  $('vergetenTerug').addEventListener('click', () => scherm('loginView'));

  $('vergetenForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('vergetenErr').textContent = '';
    $('vergetenOk').textContent = '';
    const email = $('vergetenEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $('vergetenErr').textContent = 'Vul een geldig e-mailadres in.';
      return;
    }
    const r = await bezig($('vergetenForm'), 'Bezig…', () => Bouzian.mail.stuurHerstelLink(email));
    if (!r.ok) {
      $('vergetenErr').textContent = 'De mail kon niet verstuurd worden. Probeer het later opnieuw of bel de winkel.';
    } else {
      // Zelfde melding of het adres bestaat of niet: zo kan niemand uitzoeken wie een account heeft
      $('vergetenOk').textContent = 'Als er een account bestaat met dit adres, hebt u nu een mail ontvangen. Kijk ook bij ongewenste mail.';
    }
  });

  // ---------- Nieuw wachtwoord (via de link uit de mail) ----------
  function toonNieuwWachtwoord() {
    scherm('nieuwView');
    $('nieuwPass').focus();
  }

  $('nieuwForm').addEventListener('submit', async e => {
    e.preventDefault();
    const ww = $('nieuwPass').value;
    if (ww.length < 6) { $('nieuwErr').textContent = 'Kies een wachtwoord van minstens 6 tekens.'; return; }
    if (ww !== $('nieuwPass2').value) { $('nieuwErr').textContent = 'De twee wachtwoorden zijn niet gelijk.'; return; }
    const fout = await bezig($('nieuwForm'), 'Bezig…', () => auth.nieuwWachtwoord(ww));
    if (fout) { $('nieuwErr').textContent = fout; return; }
    $('nieuwForm').reset();
    history.replaceState(null, '', window.location.pathname); // link uit de adresbalk halen
    alert('Uw wachtwoord is gewijzigd. U bent nu ingelogd.');
    toon();
  });
  ['nieuwPass', 'nieuwPass2'].forEach(id => $(id).addEventListener('input', () => { $('nieuwErr').textContent = ''; }));

  // ---------- Start ----------
  auth.opHerstel(toonNieuwWachtwoord);
  if (auth.isHerstelLink()) toonNieuwWachtwoord();
  else toon();

  // Komt de klant van de bestelpagina? Zeg dat de bestelling bewaard is,
  // en open meteen het juiste formulier.
  if (terugNaarBestellen) {
    $('loginIntro').textContent = 'Log in of maak een account aan. Daarna gaat u verder met uw bestelling: uw producten zijn bewaard.';
    if (new URLSearchParams(window.location.search).get('nieuw') === '1') wissel(true);
  }
})();
