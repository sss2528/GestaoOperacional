// Supabase é opcional. Sem configuração, os dados ficam no navegador (localStorage).
// Para ativar: preencha SUPABASE_URL e SUPABASE_ANON_KEY. Nunca use a service_role no frontend.
export const SUPABASE_URL = "https://hnzzhcvnxyscfnspdcae.supabase.co/";
export const SUPABASE_ANON_KEY = "sb_publishable_6nwto_cuYkauuVK24juq5A_Ov18Bbmf";
export const supabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
export const supabaseClient = supabaseEnabled
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
