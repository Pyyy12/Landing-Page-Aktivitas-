import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseConfig } from "./config";

export function isAdmin(user: User | null | undefined) {
  return user?.app_metadata.role === "admin";
}

export function publicClient() {
  const config = supabaseConfig();

  return config && createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}

export async function sessionClient() {
  const config = supabaseConfig();
  if (!config) return null;

  const store = await cookies();

  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values) {
            store.set(name, value, options);
          }
        } catch {
          // Server Components menerima cookie yang diperbarui dari proxy.
        }
      },
    },
  });
}

export async function adminSession() {
  const client = await sessionClient();
  if (!client) return null;

  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user || !isAdmin(user)) return null;

  const name = [user.user_metadata?.full_name, user.user_metadata?.name]
    .find((value) => typeof value === "string" && value.trim());

  return {
    client,
    email: user.email,
    displayName: typeof name === "string" ? name.trim() : "Admin Jurnal",
  };
}

export async function requireAdmin() {
  const admin = await adminSession();
  if (!admin) redirect("/login");
  return admin;
}