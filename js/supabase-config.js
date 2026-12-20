
const SUPABASE_URL = "https://yyvlukfkoinbwmvfrxml.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_m4J7QhKhbMMXznFwz1k7CQ_Gq3gEQH6";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }
);

console.log("StudySync Supabase connection initialized.");
