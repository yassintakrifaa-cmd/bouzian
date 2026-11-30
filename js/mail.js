// E-MAILS naar klanten. Ze worden verstuurd door twee Supabase-functies (op de
// server), vanaf het Gmail-adres van de zaak. Het mailwachtwoord staat dus NIET
// in de website.
//   bestelmail  -> bevestiging met bestelnummer (ook voor gasten)
//   accountmail -> welkomstmail bij een nieuw account + "wachtwoord vergeten"
window.Bouzian = window.Bouzian || {};

(function () {
  const c = Bouzian.config;

  // Roept een functie op en geeft een Promise met { ok: true/false }
  function roepOp(functie, body, token) {
    const headers = { 'Content-Type': 'application/json', apikey: c.supabaseKey };
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(c.supabaseUrl + '/functions/v1/' + functie, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body)
    })
      .then(antwoord => ({ ok: antwoord.ok }))
      .catch(() => ({ ok: false }));
  }

  Bouzian.mail = {
    // Bevestiging van een bestelling, naar het e-mailadres bij de bestelling
    stuurBevestiging(bestelling) {
      return roepOp('bestelmail', { id: bestelling.id });
    },

    // Welkomstmail na het aanmaken van een account (token = van de ingelogde klant)
    stuurWelkom(token) {
      return roepOp('accountmail', { soort: 'welkom' }, token);
    },

    // "Wachtwoord vergeten": mail met link om een nieuw wachtwoord te kiezen
    stuurHerstelLink(email) {
      return roepOp('accountmail', {
        soort: 'herstel',
        email: email,
        terug: new URL('account.html', window.location.href).href
      });
    }
  };
})();
