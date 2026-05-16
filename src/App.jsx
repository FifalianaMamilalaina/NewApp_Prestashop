/**
 * App.jsx — Routeur principal de NewApp
 *
 * BACKOFFICE : routes /admin/* protegees par login
 * FRONTOFFICE : routes / et /boutique/* accessibles a tous
 */
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AppLayout from "./components/Layout/AppLayout";
import FrontLayout from "./components/Layout/FrontLayout";

// Pages Backoffice
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import ImportPage from "./pages/ImportPage";
import ResetPage from "./pages/ResetPage";
import CommandesPage from "./pages/CommandesPage";
import StockPage from "./pages/StockPage";

// Pages FrontOffice
import SelectUtilisateurPage from "./pages/SelectUtilisateurPage";
import BoutiquePage from "./pages/BoutiquePage";
import ProduitPage from "./pages/ProduitPage";
import PanierPage from "./pages/PanierPage";
import ValiderCommandePage from "./pages/ValiderCommandePage";
import MesCommandesPage from "./pages/MesCommandesPage";

/**
 * Protection des routes backoffice.
 * Si non connecte → redirige vers /login.
 */
function RouteProtegee({ children }) {
  let estConnecte = localStorage.getItem("estConnecte") === "oui";
  if (!estConnecte) {
    return <Navigate to="/login" />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ===== PAGE LOGIN ===== */}
        <Route path="/login" element={<LoginPage />} />

        {/* ===== BACKOFFICE (/admin/*) — protege par login ===== */}
        <Route
          element={
            <RouteProtegee>
              <AppLayout />
            </RouteProtegee>
          }
        >
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/import" element={<ImportPage />} />
          <Route path="/admin/reset" element={<ResetPage />} />
          <Route path="/admin/commandes" element={<CommandesPage />} />
          <Route path="/admin/stock" element={<StockPage />} />
        </Route>

        {/* ===== FRONTOFFICE — acces libre ===== */}
        <Route element={<FrontLayout />}>
          <Route path="/" element={<SelectUtilisateurPage />} />
          <Route path="/boutique" element={<BoutiquePage />} />
          <Route path="/produit/:id" element={<ProduitPage />} />
          <Route path="/panier" element={<PanierPage />} />
          <Route path="/valider" element={<ValiderCommandePage />} />
          <Route path="/mes-commandes" element={<MesCommandesPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
