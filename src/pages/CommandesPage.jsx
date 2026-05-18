/**
 * Page de Gestion des Commandes (Backoffice)
 *
 * Affiche toutes les commandes et permet de changer leur état :
 * - Échec paiement
 * - Paiement effectué
 * - Annulé
 */
import { useState, useEffect, useCallback } from "react";
import { ShoppingCart, RefreshCw } from "lucide-react";
import { requeteGet, requetePut } from "../services/prestashopApi";

export default function CommandesPage() {
  let [commandes, setCommandes] = useState([]);
  let [chargement, setChargement] = useState(true);
  let [journaux, setJournaux] = useState([]);

  let ajouterJournal = useCallback((message, type = "info") => {
    let heure = new Date().toLocaleTimeString("fr-FR");
    setJournaux((anciens) => [...anciens, { message, type, time: heure }]);
  }, []);

  // Charger les commandes et paniers au démarrage
  useEffect(() => {
    chargerCommandes();
  }, []);

  // Récupérer toutes les commandes et paniers
  async function chargerCommandes() {
    setChargement(true);
    try {
      // 1. Charger les commandes
      let reponseOrd = await requeteGet("orders", null, "display=full&sort=[id_DESC]");
      let noeudsOrd = reponseOrd.documentElement.querySelectorAll("order");
      
      let liste = [];
      let idsCartsDansCommandes = new Set();

      for (let noeud of noeudsOrd) {
        let id = noeud.querySelector("id")?.textContent || "";
        let idClient = noeud.querySelector("id_customer")?.textContent || "";
        let idCart = noeud.querySelector("id_cart")?.textContent || "";
        let etatActuel = noeud.querySelector("current_state")?.textContent || "";
        let totalPaye = noeud.querySelector("total_paid")?.textContent || "0";
        let dateAjout = noeud.querySelector("date_add")?.textContent || "";
        let paiement = noeud.querySelector("payment")?.textContent || "";
        let reference = noeud.querySelector("reference")?.textContent || "";

        if (idCart) idsCartsDansCommandes.add(idCart);

        // Nom du client (bypasse les appels unitaires par souci de perfs s'ils sont nombreux, mais gardé pour contexte)
        let nomClient = "Client #" + idClient;
        if (idClient !== "0") {
          try {
            let reponseClient = await requeteGet("customers", idClient);
            let prenom = reponseClient.documentElement.querySelector("firstname")?.textContent || "";
            let nom = reponseClient.documentElement.querySelector("lastname")?.textContent || "";
            nomClient = prenom + " " + nom;
          } catch (e) {}
        }

        let isPanier = false;
        // Si l'état n'est pas 2 (Paiement effectué), 4 (Livré), ou 6 (Annulé)
        // La règle stipule : "si vide, on mettra dans le panier" (ce qui inclut Awaiting COD, Prep, etc.)
        if (["2", "4", "6"].indexOf(String(etatActuel)) === -1) {
            isPanier = true; 
        }

        liste.push({
          id: id,
          reference: reference,
          client: nomClient.trim(),
          idClient: idClient,
          etat: etatActuel,
          total: parseFloat(totalPaye).toFixed(2),
          date: dateAjout,
          paiement: paiement,
          isPanier: isPanier
        });
      }

      // 2. Charger les paniers (carts) abandonnés
      let reponseCarts = await requeteGet("carts", null, "display=full&sort=[id_DESC]");
      let noeudsCarts = reponseCarts.documentElement.querySelectorAll("cart");

      for (let cart of noeudsCarts) {
        let id = cart.querySelector("id")?.textContent || "";
        if (idsCartsDansCommandes.has(id)) continue; // Déjà converti en commande

        let idClient = cart.querySelector("id_customer")?.textContent || "0";
        let dateAjout = cart.querySelector("date_add")?.textContent || "";

        let nomClient = "Client (Panier) #" + idClient;
        if (idClient !== "0") {
          try {
            let reponseClient = await requeteGet("customers", idClient);
            let prenom = reponseClient.documentElement.querySelector("firstname")?.textContent || "";
            let nom = reponseClient.documentElement.querySelector("lastname")?.textContent || "";
            nomClient = prenom + " " + nom;
          } catch (e) {}
        }

        liste.push({
          id: id,
          reference: "-",
          client: nomClient.trim(),
          idClient: idClient,
          etat: "panier",
          total: "-",
          date: dateAjout,
          paiement: "-",
          isPanier: true
        });
      }

      // Tri global par date décroissante
      liste.sort((a, b) => b.date.localeCompare(a.date));

      setCommandes(liste);
      ajouterJournal(liste.length + " élément(s) (Commandes + Paniers) chargé(s)", "success");
    } catch (erreur) {
      ajouterJournal("Erreur chargement : " + erreur.message, "error");
    }
    setChargement(false);
  }

  // Changer l'état d'une commande
  async function changerEtat(idCommande, nouvelEtat) {
    try {
      ajouterJournal("Changement état commande #" + idCommande + "...", "info");

      let reponse = await fetch(import.meta.env.VITE_PS_API_URL + "/update_order_state.php", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id_order: idCommande,
          id_order_state: nouvelEtat
        })
      });

      let resultat = await reponse.json();

      if (!reponse.ok) {
        throw new Error(resultat.error || "Erreur serveur inconnue.");
      }

      ajouterJournal("Commande #" + idCommande + " → " + resultat.message, "success");

      // Recharger la liste
      await chargerCommandes();
    } catch (erreur) {
      ajouterJournal("Erreur changement état : " + erreur.message, "error");
    }
  }

  // Trouver le nom officiel de l'état
  function nomEtat(commande) {
    if (commande.isPanier) return "Dans le panier";
    switch (String(commande.etat)) {
      case "2": return "Paiement effectué";
      case "6": return "Annulé";
      case "4": return "Livré";
      default: return "Dans le panier";
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Gestion des Commandes</h2>
        <p>Voir et modifier l'état des commandes clients</p>
      </div>

      {/* Bouton rafraîchir */}
      <div
        style={{
          marginBottom: "var(--space-lg)",
          display: "flex",
          gap: "var(--space-md)",
        }}
      >
        <button
          className="btn btn-ghost"
          onClick={chargerCommandes}
          disabled={chargement}
        >
          <RefreshCw size={16} />
          Actualiser
        </button>
        <span
          style={{
            fontSize: 13,
            color: "var(--text-secondary)",
            alignSelf: "center",
          }}
        >
          {commandes.length} commande(s)
        </span>
      </div>

      {/* Tableau des commandes */}
      {chargement ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px",
            color: "var(--text-secondary)",
          }}
        >
          <span
            className="spinner"
            style={{ width: 32, height: 32, display: "inline-block" }}
          ></span>
          <p style={{ marginTop: 16 }}>Chargement des commandes...</p>
        </div>
      ) : commandes.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "60px" }}>
          <ShoppingCart size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
          <h3>Aucune commande</h3>
          <p style={{ color: "var(--text-secondary)" }}>
            Les commandes apparaîtront ici après import ou achat.
          </p>
        </div>
      ) : (
        <div className="card">
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Réf.</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Paiement</th>
                  <th>État actuel</th>
                  <th>Changer l'état</th>
                </tr>
              </thead>
              <tbody>
                {commandes.map((commande) => (
                  <tr key={commande.id}>
                    <td>
                      <strong>#{commande.id}</strong>
                    </td>
                    <td>{commande.reference}</td>
                    <td>{commande.client}</td>
                    <td>{commande.date}</td>
                    <td>
                      <strong>{commande.total} €</strong>
                    </td>
                    <td>{commande.paiement}</td>
                    <td>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "999px",
                          fontSize: 12,
                          fontWeight: 600,
                          background: commande.isPanier ? "#f1f2f6" : "rgba(108, 92, 231, 0.1)",
                          color: commande.isPanier ? "#57606f" : "var(--accent-secondary)",
                          border: commande.isPanier ? "1px solid #dfe4ea" : "1px solid rgba(108, 92, 231, 0.2)",
                        }}
                      >
                        {nomEtat(commande)}
                      </span>
                    </td>
                    <td>
                      {commande.isPanier ? (
                        <span style={{color: '#a4b0be', fontSize: 13, fontStyle: 'italic'}}>Option non disponible</span>
                      ) : (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {String(commande.etat) !== "6" && (
                            <button
                              onClick={() => changerEtat(commande.id, 6)}
                              className="btn btn-danger"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                            >
                              Annuler
                            </button>
                          )}
                          {String(commande.etat) !== "4" && (
                            <button
                              onClick={() => changerEtat(commande.id, 4)}
                              className="btn btn-primary"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                            >
                              Livrer
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Journal */}
      {journaux.length > 0 && (
        <div className="card" style={{ marginTop: "var(--space-lg)" }}>
          <h3 className="section-title">Journal</h3>
          <div className="log-console">
            {journaux.map((log, i) => (
              <div key={i} className={`log-entry ${log.type}`}>
                <span className="log-time">[{log.time}]</span>
                {log.message}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
