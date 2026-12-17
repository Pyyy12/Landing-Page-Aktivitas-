"use server";

import { cookies } from "next/headers";
import type { Language } from "../lib/language";

export async function getLanguage(): Promise<Language> {
  const cookieStore = await cookies();

  return cookieStore.get("journal_language")?.value === "en" ? "en" : "id";
}

export async function setLanguage(formData: FormData): Promise<void> {
  const language = formData.get("language");

  if (language !== "id" && language !== "en") {
    return;
  }

  const cookieStore = await cookies();

  cookieStore.set("journal_language", language, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
  });
}