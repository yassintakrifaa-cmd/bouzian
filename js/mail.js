// E-MAIL: bevestiging van een bestelling naar de klant sturen.
//
// De mail wordt verstuurd door de Supabase-functie `bestelmail` (op de server).
// Die stuurt alleen naar het e-mailadres dat bij de bestelling bewaard is, en
// maximaal één keer per bestelling. Het mailwachtwoord staat dus NIET in de website.
window.Bouzian = window.Bouzian || {};

Bouzian.mail = {
  // Geeft een Promise terug met { ok: true/false }
  stuurBevestiging(bestelling) {
    const c = Bouzian.config;
    return fetch(c.supabaseUrl + '/functions/v1/bestelmail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: c.supabaseKey },
      body: JSON.stringify({ id: bestelling.id })
    })
      .then(antwoord => ({ ok: antwoord.ok }))
      .catch(() => ({ ok: false }));
  }
};
