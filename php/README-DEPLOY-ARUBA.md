# Deploy su Aruba (hosting WordPress) — cartella `php/`

Questa cartella è una versione **PHP + MySQL** dell'app (identica come funzionalità a quella
Node.js in `../public` e `../server`), pensata per girare su un hosting condiviso come quello
WordPress di Aruba, che supporta PHP e MySQL ma non Node.js.

Il sito WordPress esistente e il suo database **non vengono toccati**: questa app vive in una
cartella/sottodominio separato e usa un database MySQL a parte.

## 1. Crea un database MySQL su Aruba

Nel pannello di gestione Aruba (Gestione Hosting → Database MySQL):
1. Crea un nuovo database (es. `segnalazioni`).
2. Crea un utente MySQL con password, associato a quel database, con tutti i permessi.
3. Annota: nome host del database (spesso `localhost`), nome database, utente, password.

Non serve creare tabelle a mano: `db.php` crea automaticamente le tabelle `reports` e
`confirmations` al primo utilizzo. Se preferisci farlo manualmente, importa `install.sql` da
phpMyAdmin.

## 2. Crea un sottodominio (o una sottocartella) per l'app

Per non interferire con WordPress, nel pannello Aruba (Gestione Hosting → Sottodomini) crea un
sottodominio, ad esempio `demo.tuodominio.it`, e puntalo a una cartella dedicata, ad esempio
`/segnalazioni` (diversa da quella di WordPress, tipicamente `/public_html`).

In alternativa, se non vuoi/puoi creare un sottodominio, puoi caricare l'app in una sottocartella
del sito esistente (es. `tuodominio.it/segnalazioni/`) — funziona allo stesso modo, cambia solo
l'indirizzo con cui la raggiungi.

## 3. Carica i file

Tramite File Manager di Aruba o un client FTP, carica **tutto il contenuto** di questa cartella
`php/` (non la cartella `php` stessa, il suo contenuto: `index.html`, `admin.html`, `css/`, `js/`,
`api/` — incluso `api/stats.php` —, `db.php`, `helpers.php`, `auth.php`, `config.example.php`,
`uploads/` con il suo file `.htaccess` — vedi punto 5bis) dentro la cartella del
sottodominio/sottocartella creata al punto 2.

## 4. Configura le credenziali

Sul server (via File Manager, non serve FTP per questo passaggio):
1. Duplica `config.example.php` e rinomina la copia in `config.php`.
2. Apri `config.php` e inserisci i dati del database creati al punto 1, e una password admin a
   tua scelta:

```php
return [
    'db_host' => 'localhost',
    'db_name' => 'segnalazioni',
    'db_user' => 'tuo_utente',
    'db_pass' => 'tua_password',
    // Password dell'area "Gestore": serve solo per moderazione (eliminare spam/duplicati,
    // forzare una correzione), non per la risoluzione normale delle segnalazioni.
    'admin_password' => 'scegli-una-password-sicura',
    // Quante conferme indipendenti (persone diverse) servono perché una segnalazione aperta
    // passi automaticamente a "risolta".
    'confirmation_threshold' => 3,
];
```

`config.php` contiene credenziali: assicurati che non sia raggiungibile/elencabile pubblicamente
(su hosting Apache standard i file `.php` vengono eseguiti, non mostrati come testo, quindi va
bene di default; evita comunque di linkarlo o indicizzarlo).

## 5. Come funziona la risoluzione delle segnalazioni

Non c'è un admin unico che chiude le segnalazioni: chiunque visiti il sito può, dall'elenco
pubblico, cliccare "Confermo che è risolta" su una segnalazione aperta. Ogni persona è
identificata da un ID anonimo salvato nel suo browser (nessuna registrazione): dopo che
`confirmation_threshold` persone diverse confermano, la segnalazione passa automaticamente a
"risolta".

L'area "Gestore" (`admin.html`, protetta da password) resta come rete di sicurezza per chi
gestisce il sito: permette di eliminare segnalazioni spam/duplicate, o di forzare una
risoluzione/riapertura in caso di conferme errate o abusi — non serve per l'uso quotidiano.

Nell'elenco pubblico c'è anche una scheda "🏆 Classifiche" (`api/stats.php`) con tre graduatorie
calcolate al volo dal database: segnalazioni aperte da più tempo, zone con più segnalazioni
(raggruppate per vicinanza), e segnalazioni risolte più rapidamente.

## 5bis. Foto sulle segnalazioni

Chiunque può allegare una foto a una segnalazione — all'apertura, alla risoluzione, o in un
secondo momento (utile per le segnalazioni già aperte prima di questa funzionalità, che ne sono
ancora prive). Non serve login, coerente con il resto del modello "community" del progetto.

Cosa serve perché funzioni sul tuo hosting:
- La cartella `uploads/reports/` (dentro la cartella dell'app) deve essere scrivibile dal server
  web. Su Aruba di solito i permessi di default (755) vanno già bene; se un caricamento fallisce
  con un errore generico, controlla i permessi da File Manager (tasto destro → Permessi) e prova
  con 775.
- Il file `uploads/.htaccess` (già incluso) impedisce che qualunque file caricato in quella
  cartella venga eseguito come script: **assicurati che venga caricato insieme agli altri file**
  e non escluso per errore dal client FTP (alcuni nascondono i file che iniziano con `.`).
- Le foto sono limitate a 5 MB e ai formati JPG/PNG/WEBP/GIF (controllo lato server sul contenuto
  reale del file, non sull'estensione). Se il tuo hosting ha `upload_max_filesize` o
  `post_max_size` impostati più bassi in `php.ini`, il caricamento fallirà prima ancora di
  arrivare a questo controllo: verificalo nei log errori PHP (vedi punto 7) se hai problemi.

## 6. Personalizzazione (utile se il progetto viene riusato per un'altra città)

Nel file `js/config.js`, aggiorna:
- `cityName`: il nome della città, usato nel titolo e nell'intestazione.
- `mapBounds`/`minZoom`/`maxZoom`: il riquadro che delimita l'area della mappa.
- `categories`: le categorie di segnalazione proposte nel modulo.
- `confirmationThreshold`: deve coincidere con `confirmation_threshold` in `config.php` (qui
  serve solo per mostrare il progresso "x/N" nell'interfaccia).

## 7. Verifica

Apri `https://demo.tuodominio.it/` (o l'URL scelto): dovresti vedere la mappa. Fai una
segnalazione di prova, apri l'elenco pubblico e conferma che sia risolta più volte da browser/ID
diversi (es. in una finestra in incognito) per vedere la risoluzione automatica. Poi apri
`.../admin.html`, accedi con la password del gestore e verifica "Forza risolta" / "Riapri" /
"Elimina".

Se qualcosa non va, il primo posto dove guardare sono i log di errore PHP del pannello Aruba
(Gestione Hosting → Log errori), che mostrano eventuali problemi di connessione al database o
errori di sintassi.
