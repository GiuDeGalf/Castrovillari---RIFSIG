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
  // Colore di riempimento del pallino sulla mappa in base alla categoria. Deve avere una voce
  // per ogni valore in "categories".
  categoryColors: {
    'Rifiuti abbandonati': '#8b5e34',
    Ingombranti: '#f97316',
    'Rifiuti speciali/pericolosi': '#7c3aed',
    'Discarica abusiva': '#b91c1c',
    'Guasto rete idrica': '#2563eb',
    'Illuminazione pubblica': '#eab308',
    'Buca stradale': '#475569',
    'Erba alta / verde pubblico': '#16a34a',
    'Segnaletica danneggiata': '#db2777',
    Altro: '#6b7280',
  },
  // Spessore/colore del bordo del pallino in base al livello di urgenza. Deve avere una voce
  // per ogni valore in "urgencyLevels".
  urgencyBorder: {
    Bassa: { width: 1.5, color: '#94a3b8' },
    Media: { width: 2.5, color: '#f59e0b' },
    Alta: { width: 3.5, color: '#dc2626' },
  },
};
