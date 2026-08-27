# RIFSIG — Segnalazioni civiche di quartiere

Piattaforma semplice e open source per segnalare su una mappa interattiva disagi e problemi in
città — rifiuti abbandonati, guasti alla rete idrica, erba alta, illuminazione pubblica, buche
stradali e altro — gestita dalla community stessa: non c'è un ente che decide quando una
segnalazione è risolta, lo decidono le persone che la confermano.

Come funziona:

- 📍 Chiunque tocca un punto sulla mappa, sceglie la categoria del problema (l'elenco è
  configurabile) e (facoltativamente) lo descrive. Nessuna registrazione richiesta.
- 📋 Un elenco pubblico mostra tutte le segnalazioni, filtrabili per stato e categoria.
- ✅ Chiunque può confermare che una segnalazione è stata risolta. Dopo N conferme indipendenti da
  persone diverse (di default 3), la segnalazione passa automaticamente da "aperta" a "risolta".
- 🏆 Classifiche calcolate in automatico: segnalazioni aperte da più tempo, zone più segnalate,
  segnalazioni risolte più rapidamente.
- 🔒 Un'area "Gestore" protetta da password resta solo come rete di sicurezza per chi ospita il
  sito (eliminare spam/duplicati, correggere abusi) — non serve per l'uso quotidiano.

Il progetto nasce per Castrovillari ma è pensato per essere riusato in qualsiasi città: quasi
tutto ciò che è specifico di una città vive in un solo file di configurazione.

## Due versioni, non allineate tra loro

- **[`php/`](php/) — versione attiva/consigliata.** PHP + MySQL, pensata per hosting condivisi
  economici (es. quello WordPress di Aruba, che non supporta Node.js). Nessuna dipendenza da
  servizi esterni oltre al database. Istruzioni di deploy in
  [`php/README-DEPLOY-ARUBA.md`](php/README-DEPLOY-ARUBA.md).
- **Questa cartella** (`server/` + `public/`) — prototipo iniziale, non più mantenuto. Node.js/
  Express, dati su file JSON, con un singolo pannello admin a password che segna le segnalazioni
  come risolte (il vecchio modello "un ente unico gestisce tutto"). Tenuto solo per riferimento.

## Per adattarlo alla tua città

Nella versione PHP, modifica `php/js/config.js`:

```js
const APP_CONFIG = {
  brandName: 'RIFSIG',        // nome della piattaforma
  cityName: 'La Tua Città',   // usato nel titolo e nell'intestazione
  mapBounds: [[lat_sw, lng_sw], [lat_ne, lng_ne]], // area della mappa
  categories: [ /* ... */ ],
  confirmationThreshold: 3,   // conferme necessarie per risolvere una segnalazione
};
```

Poi crea `php/config.php` a partire da `php/config.example.php` con le credenziali del tuo
database e la password dell'area Gestore. Tutti i dettagli in
[`php/README-DEPLOY-ARUBA.md`](php/README-DEPLOY-ARUBA.md).

## Licenza

Non è ancora stata scelta una licenza open source per questo repository — da definire prima che
altri possano legalmente riusarlo.
