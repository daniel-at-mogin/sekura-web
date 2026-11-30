import Loadable from "@/layouts/partials/loadable";
import { lazy, useEffect, useState } from "react";
import { createBrowserRouter, type RouteObject, Navigate, Outlet, useLocation, } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/utils";

// Layouts
const AuthLayout = Loadable(lazy(() => import("../layouts/auth-layout")));
const DashboardLayout = Loadable(lazy(() => import("../layouts/admin-layout")));
const PublicLayout = Loadable(lazy(() => import("../layouts/public-layout.tsx")));

// Pages - Public
const Home = Loadable(lazy(() => import("../pages/home")));
const Commodities = Loadable(lazy(() => import("../pages/commodities")));
const Company = Loadable(lazy(() => import("../pages/company")));
const Contact = Loadable(lazy(() => import("../pages/contact")));
const NotFound = Loadable(lazy(() => import("../pages/not_found")));

// Pages - Admin
const AdminHome = Loadable(lazy(() => import("../pages/admin/home")));
const AdminNews = Loadable(lazy(() => import("../pages/admin/news")));
const AdminCreateNews = Loadable(
  lazy(() => import("../pages/admin/create-news")),
);

// Authentication
const Login = Loadable(lazy(() => import("../pages/admin/auth")));

function AdminGuard() {
  const { user, loading } = useAuth();
  const location = useLocation();

  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function  checkAdmin() {
      if (!user) {
        setIsAdmin(false);
        setChecking(false);
        return;
    }

    const { data, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (!active) return;

      if (error) {
        console.error("Gagal memeriksa admin:", error.message);
      }

      setIsAdmin(!error && !!data);
      setChecking(false);
    }

    setChecking(true);
    checkAdmin();

    return () => {
      active = false;
    };
  }, [user]);

  if (loading || checking) {
    return <div>Memeriksa akses admin...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <Navigate
        to="/admin/auth"
        replace
        state={{ from: location }}
      />
    );
}

return <Outlet />
}

const Router: RouteObject[] = [

  {
    path: "/",
    element: <PublicLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "commodities", element: <Commodities /> },
      { path: "company", element: <Company /> },
      { path: "contact", element: <Contact /> },
    ],
  },

  {
    path: "/admin",
    children: [
      {
        element: <AuthLayout />,
        children: [{ path: "auth", element: <Login /> }],
      },
      {
        element: <AdminGuard />,
        children:[
          {
            element: <DashboardLayout />,
            children: [
              { path: "home", element: <AdminHome /> },
              {
                path: "news",
                children: [
                  { index: true, element: <AdminNews /> },
                  { path: "create", element: <AdminCreateNews /> },
                  { path: "edit/:id", element: <AdminCreateNews /> },
                ],
              },
            ],
          },
        
        ],
      },
    ],
  },
        
      { path: "*", element: <NotFound /> },
];

const router = createBrowserRouter(Router);

export default router;
