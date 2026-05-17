/**
 * Layout FrontOffice
 *
 * Navigation simple :
 * Boutique | Panier (N) | Mes commandes  |  [Utilisateur - Changer] [Admin]
 */
import { Outlet, Link } from "react-router-dom";

export default function FrontLayout() {
  // Lire l'utilisateur actif
  let utilisateur = null;
  try {
    utilisateur = JSON.parse(
      localStorage.getItem("utilisateurActif") || "null",
    );
  } catch (e) {
    utilisateur = null;
  }

  // Compter les articles dans le panier
  let clePanier = utilisateur?.id ? "panier_" + utilisateur.id : "panier_anonyme";
  let panier = [];
  try {
    panier = JSON.parse(localStorage.getItem(clePanier) || "[]");
  } catch (e) {
    panier = [];
  }
  let nbArticles = panier.reduce((total, item) => total + item.quantite, 0);

  return (
    <div>
      {/* Navigation */}
      <div
        style={{
          borderBottom: "1px solid #cccccc",
          padding: "12px 24px",
          display: "flex",
          gap: 24,
          alignItems: "center",
        }}
      >
        <Link
          to="/boutique"
          style={{
            fontWeight: "bold",
            color: "#333333",
            textDecoration: "none",
          }}
        >
          Boutique
        </Link>
        <Link to="/panier" style={{ color: "#333333", textDecoration: "none" }}>
          Panier{nbArticles > 0 ? " (" + nbArticles + ")" : ""}
        </Link>
        <Link
          to="/mes-commandes"
          style={{ color: "#333333", textDecoration: "none" }}
        >
          Mes commandes
        </Link>

        {/* Cote droit : utilisateur + admin */}
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            gap: 12,
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 12, color: "#666" }}>
            {utilisateur
              ? utilisateur.prenom + " " + utilisateur.nom
              : "Anonyme"}
          </span>
          <Link
            to="/"
            style={{ fontSize: 11, color: "#999", textDecoration: "none" }}
          >
            Changer
          </Link>
          <Link
            to="/login"
            style={{ color: "#999999", fontSize: 12, textDecoration: "none" }}
          >
            Admin
          </Link>
        </div>
      </div>

      {/* Contenu de la page */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px" }}>
        <Outlet />
      </div>
    </div>
  );
}
