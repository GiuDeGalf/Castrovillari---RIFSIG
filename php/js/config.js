const APP_CONFIG = {
  // Nome della piattaforma, condiviso da tutte le città che la usano.
  brandName: 'RIFSIG',
  // Nome della città mostrato nel titolo e nell'intestazione — l'unica cosa da cambiare
  // per adattare questa piattaforma a un'altra città.
  cityName: 'Castrovillari',
  // Riquadro che delimita l'area visibile/navigabile della mappa (solo Castrovillari e dintorni)
  mapBounds: [
    [39.793, 16.168], // sud-ovest
    [39.850, 16.245], // nord-est
  ],
  minZoom: 14,
  maxZoom: 19,
  // Deve corrispondere esattamente (stessi valori) a VALID_TYPES in api/reports.php.
  categories: [
    'Rifiuti abbandonati',
    'Ingombranti',
    'Rifiuti speciali/pericolosi',
    'Discarica abusiva',
    'Guasto rete idrica',
    'Illuminazione pubblica',
    'Buca stradale',
    'Erba alta / verde pubblico',
    'Segnaletica danneggiata',
    'Altro',
  ],
  // Numero di conferme indipendenti necessarie perché una segnalazione risulti "risolta".
  // Deve corrispondere a "confirmation_threshold" in config.php (qui serve solo per mostrare
  // il progresso, es. "2/3", l'applicazione effettiva della regola avviene sul server).
  confirmationThreshold: 3,
  // Deve corrispondere esattamente (stessi valori) a VALID_URGENCY in api/reports.php.
  urgencyLevels: ['Bassa', 'Media', 'Alta'],
};
