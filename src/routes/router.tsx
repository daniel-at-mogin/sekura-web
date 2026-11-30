import Loadable from "@/layouts/partials/loadable";
import { lazy } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { GuestOnly, RequireAdmin } from "./guards";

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
      // Login: only for signed-out users. Signed-in admins are sent on.
      {
        element: <GuestOnly />,
        children: [
          {
            element: <AuthLayout />,
            children: [{ path: "auth", element: <Login /> }],
          },
        ],
      },

      // Everything else under /admin requires an admin.
      {
        element: <RequireAdmin />,
        children: [
          { index: true, element: <Navigate to="home" replace /> },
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
