// ============================================================
//  CONFIGURATION — à remplir une seule fois
//  Supabase > Project Settings > API
// ============================================================
window.APP_CONFIG = {
  SUPABASE_URL: 'https://rgtmoochtlohylmdieis.supabase.co',
  // Clé publiable (PAS la clé secrète / service_role !)
  // Elle peut être publique : la sécurité est assurée par les règles de la base.
  SUPABASE_ANON_KEY: 'sb_publishable_xESO6XI_zOiYhVBPOcn45A_e48j3LnN',

  // Nombre de jours entre la date du devis et la relance prévue
  DELAI_RELANCE_JOURS: 7,
  // Alerte "devis non établi" au-delà de ce nombre de jours après le RDV
  DELAI_ALERTE_DEVIS_JOURS: 8
};
