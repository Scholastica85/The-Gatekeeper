import { supabase } from "./supabase";

export { supabase };

export async function ensureUsersTable() {
  const { error } = await supabase.from("users").select("id").limit(1);
  if (error && error.code === "PGRST116") {
    throw new Error(
      "The 'users' table does not exist in Supabase. "
      + "Create it via the Supabase SQL editor.",
    );
  }
}
