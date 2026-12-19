import type { User } from "@supabase/supabase-js";

export function namaPemilikDariSupabase(user: User): string {
  for (const key of ["full_name", "name", "display_name", "nama"] as const) {
    const value = user.user_metadata[key];
    if (typeof value === "string" && value.trim() !== "") {
      return value.trim();
    }
  }

  return "Pemilik";
}
