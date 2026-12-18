import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://zpwsjacbosuxbslbcpsq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ajy2dOz-9x-xsqrVSAV85A_OgVZ6_l-";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
