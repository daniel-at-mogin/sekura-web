import { supabase } from "./utils";

export const NOT_ADMIN_MESSAGE = "This account does not have admin access.";

/**
 * Asks the database whether the signed-in user is an admin.
 * public.is_admin() is the single source of truth (see supabase/README.md).
 */
export async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_admin");

  if (error) {
    console.error("Failed to check admin access:", error.message);
    return false;
  }

  return data === true;
}
