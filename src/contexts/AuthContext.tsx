import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { fetchIsAdmin, NOT_ADMIN_MESSAGE } from "@/lib/auth";
import { supabase } from "@/lib/utils";

/**
 * - "loading": we don't know yet (first page load, or a new user's admin check is running)
 * - "signed-out": no session (non-admins are signed out automatically)
 * - "admin": signed in and public.is_admin() returned true
 */
export type AuthStatus = "loading" | "signed-out" | "admin";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  status: AuthStatus;
  /** Becomes true the first time status is known, and never goes back to false. */
  initialized: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

/** The admin check result, remembered per user id. */
type AdminCheck = { userId: string; isAdmin: boolean };

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [adminCheck, setAdminCheck] = useState<AdminCheck | null>(null);
  const [initialized, setInitialized] = useState(false);

  // 1. Keep the session in sync with Supabase.
  //    Don't await other Supabase calls inside onAuthStateChange (it can deadlock);
  //    the admin check happens in the effect below instead.
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Failed to read session:", error.message);
      setSession(data.session);
      setSessionLoaded(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setSessionLoaded(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;
  const userId = user?.id ?? null;
  const checkedUserId = adminCheck?.userId ?? null;

  // 2. Check admin status once per user id. Token refreshes keep the same id,
  //    so they don't trigger a new check (and admin pages don't unmount).
  useEffect(() => {
    if (!userId || checkedUserId === userId) return;

    let active = true;

    fetchIsAdmin().then((isAdmin) => {
      if (!active) return;
      setAdminCheck({ userId, isAdmin });
      // Only admins may keep a session in this app.
      if (!isAdmin) void supabase.auth.signOut();
    });

    return () => {
      active = false;
    };
  }, [userId, checkedUserId]);

  let status: AuthStatus;
  if (!sessionLoaded) status = "loading";
  else if (!userId) status = "signed-out";
  else if (checkedUserId !== userId) status = "loading";
  else status = adminCheck?.isAdmin ? "admin" : "signed-out";

  if (status !== "loading" && !initialized) {
    setInitialized(true);
  }

  const signIn: AuthContextType["signIn"] = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) return { error: error.message };

    const isAdmin = await fetchIsAdmin();
    setAdminCheck({ userId: data.user.id, isAdmin });

    if (!isAdmin) {
      await supabase.auth.signOut();
      return { error: NOT_ADMIN_MESSAGE };
    }

    return { error: null };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Failed to sign out:", error.message);
    setAdminCheck(null);
  };

  return (
    <AuthContext.Provider
      value={{ session, user, status, initialized, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }

  return context;
}
