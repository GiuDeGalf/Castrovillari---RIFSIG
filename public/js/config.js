const APP_CONFIG = {
  // Riquadro che delimita l'area visibile/navigabile della mappa (solo Castrovillari e dintorni)
  mapBounds: [
    [39.793, 16.168], // sud-ovest
    [39.850, 16.245], // nord-est
  ],
  minZoom: 14,
  maxZoom: 19,
  whatsappNumber: '+39 000 000 0000', // TODO: sostituire con il numero WhatsApp reale del comune
  categories: [
    'Rifiuti abbandonati',
    'Ingombranti',
    'Rifiuti speciali/pericolosi',
    'Discarica abusiva',
    'Altro',
  ],
};
