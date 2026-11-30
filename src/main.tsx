import { createRoot } from "react-dom/client";
import "./index.css";
import { RouterProvider } from "react-router";
import router from "./routes/router";
import { ThemeProvider } from "./components/theme-provider";
import { AuthProvider } from "./contexts/AuthContext";
import { supabase } from "./lib/utils";

supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error("Koneksi Supabase gagal:", error.message);
  } else {
    console.log("Supabase berhasil terhubung!");
    console.log("Session:", data.session);
  }
});

createRoot(document.getElementById("root")!).render(
  <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </ThemeProvider>,
);
