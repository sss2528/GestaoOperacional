// Cliente Supabase compartilhado. A chave publishable/anon pode ficar no frontend;
// nunca coloque a service_role neste arquivo.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://hnzzhcvnxyscfnspdcae.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_6nwto_cuYkauuVK24juq5A_Ov18Bbmf";
export const supabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabaseClient = supabaseEnabled
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        // Exige novo login sempre que a página for aberta/recarregada.
        persistSession: false,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    })
  : null;
