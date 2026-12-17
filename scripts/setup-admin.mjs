import { createClient } from "@supabase/supabase-js";

try { process.loadEnvFile(".env.local"); }
catch (error) { if (error.code !== "ENOENT") throw error; }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL?.trim();
const password = process.env.ADMIN_PASSWORD;

if (!url || !key || !email || !password || password.length < 12) {
  console.error("Isi URL Supabase, SUPABASE_SECRET_KEY, ADMIN_EMAIL, dan ADMIN_PASSWORD minimal 12 karakter di .env.local.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: { role: "admin" },
});

if (error) {
  console.error("Akun admin gagal dibuat:", error.message);
  process.exit(1);
}

console.log(`Akun admin ${data.user.email} berhasil dibuat. Buka /login untuk masuk.`);
console.log("Hapus SUPABASE_SECRET_KEY dan ADMIN_PASSWORD dari .env.local setelah selesai.");
