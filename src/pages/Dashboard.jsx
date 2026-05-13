/**
 * Dashboard admin
 *
 * Affiche :
 * - Statistiques des commandes (total general + detail par jour)
 * - 3 boutons : Import, Reinitialisation, Commandes
 */
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requeteGet } from "../services/prestashopApi";

export default function Dashboard() {
  let naviguer = useNavigate();
  let [stats, setStats] = useState(null);
  let [chargement, setChargement] = useState(true);

  useEffect(() => {
    chargerStats();
  }, []);

  // Charge toutes les commandes et calcule les stats
  async function chargerStats() {
    setChargement(true);
    try {
      let reponse = await requeteGet(
        "orders",
        null,
        "display=full&sort=[id_DESC]&limit=100",
      );
      let noeuds = reponse.documentElement.querySelectorAll("order");

      let parJour = {};
      let totalMontant = 0;
      let totalNb = 0;

      for (let noeud of noeuds) {
        // Extraire la date (format YYYY-MM-DD depuis "YYYY-MM-DD HH:MM:SS")
        let dateAjout = noeud.querySelector("date_add")?.textContent || "";
        let date = dateAjout.slice(0, 10) || "Inconnue";
        let montant = parseFloat(
          noeud.querySelector("total_paid")?.textContent || "0",
        );

        if (!parJour[date]) parJour[date] = { nb: 0, montant: 0 };
        parJour[date].nb++;
        parJour[date].montant += montant;
        totalMontant += montant;
        totalNb++;
      }

      // Trier par date decroissante, garder les 10 derniers jours
      let lignes = Object.entries(parJour)
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 10);

      setStats({ lignes, totalMontant, totalNb });
    } catch (erreur) {
      console.error("Erreur stats:", erreur);
      setStats({ lignes: [], totalMontant: 0, totalNb: 0 });
    }
    setChargement(false);
  }

  function seDeconnecter() {
    localStorage.removeItem("estConnecte");
    naviguer("/");
  }

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ marginBottom: 24 }}>Administration</h1>

      {/* ===== TABLEAU DE BORD COMMANDES ===== */}
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Tableau de bord</h2>

      {chargement ? (
        <p style={{ color: "#888", marginBottom: 24 }}>
          Chargement des statistiques...
        </p>
      ) : (
        stats && (
          <div style={{ marginBottom: 32 }}>
            {/* Total general */}
            <div
              style={{
                padding: "12px 16px",
                border: "1px solid #cccccc",
                borderRadius: 4,
                background: "#f5f5f5",
                marginBottom: 16,
              }}
            >
              <strong>Total general</strong> : {stats.totalNb} commande(s) —{" "}
              <strong>{stats.totalMontant.toFixed(2)} €</strong>
            </div>

            {/* Detail par jour */}
            {stats.lignes.length > 0 ? (
              <div>
                <p style={{ fontSize: 13, color: "#666", marginBottom: 8 }}>
                  Detail par jour (10 derniers) :
                </p>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Nb commandes</th>
                      <th>Montant total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.lignes.map(([date, data]) => (
                      <tr key={date}>
                        <td>{date}</td>
                        <td>{data.nb}</td>
                        <td>{data.montant.toFixed(2)} €</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: "#888", fontSize: 13 }}>
                Aucune commande pour le moment.
              </p>
            )}
          </div>
        )
      )}

      {/* ===== LES 3 BOUTONS D'ACTION ===== */}
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Actions</h2>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxWidth: 350,
        }}
      >
        <Link
          to="/admin/import"
          className="btn btn-primary btn-lg"
          style={{ justifyContent: "center", textDecoration: "none" }}
        >
          Importer des donnees (CSV)
        </Link>
        <Link
          to="/admin/reset"
          className="btn btn-danger btn-lg"
          style={{ justifyContent: "center", textDecoration: "none" }}
        >
          Reinitialiser les donnees
        </Link>
        <Link
          to="/admin/commandes"
          className="btn btn-lg"
          style={{ justifyContent: "center", textDecoration: "none" }}
        >
          Gestion des commandes
        </Link>
      </div>

      {/* Liens secondaires */}
      <div
        style={{
          marginTop: 32,
          display: "flex",
          gap: 16,
          alignItems: "center",
        }}
      >
        <button onClick={seDeconnecter} className="btn btn-ghost">
          Se deconnecter
        </button>
        <Link
          to="/boutique"
          style={{ color: "#888", fontSize: 13, textDecoration: "none" }}
        >
          Voir la boutique
        </Link>
      </div>
    </div>
  );
}
