import { Navigate, Outlet, useLocation, type Location } from "react-router";

import { FullScreenLoader } from "@/components/full-screen-loader";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Wraps every admin page. Logged-out users go to the login page, which sends
 * them back here after they sign in.
 * This is UX only: the database (RLS) is what actually blocks non-admins.
 */
export function RequireAdmin() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <FullScreenLoader label="Checking access…" />;
  }

  if (status === "signed-out") {
    return <Navigate to="/admin/auth" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

/**
 * Wraps the login page. A signed-in admin is sent on to where they were going.
 * After the first load it never shows a loader, so the login form isn't
 * unmounted (and its error message lost) while a sign-in is in progress.
 */
export function GuestOnly() {
  const { status, initialized } = useAuth();
  const location = useLocation();

  if (!initialized) {
    return <FullScreenLoader />;
  }

  if (status === "admin") {
    const from = (location.state as { from?: Location } | null)?.from;
    const to = from ? `${from.pathname}${from.search}` : "/admin/home";
    return <Navigate to={to} replace />;
  }

  return <Outlet />;
}
