import type { Activity } from "./model";

export type Language = "id" | "en";

export function tr(
  language: Language,
  indonesian: string,
  english: string
): string {
  return language === "en" ? english : indonesian;
}

const englishCategories: Record<Activity["category"], string> = {
  Pekerjaan: "Work",
  Belajar: "Learning",
  Komunitas: "Community",
  Pribadi: "Personal",
};

export function categoryLabel(
  category: Activity["category"],
  language: Language
): string {
  return tr(language, category, englishCategories[category]);
}

export function localizedDate(date: string, language: Language): string {
  const locale = language === "en" ? "en-GB" : "id-ID";

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}