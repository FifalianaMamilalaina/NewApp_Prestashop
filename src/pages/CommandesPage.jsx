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
  let [etatsDisponibles, setEtatsDisponibles] = useState([]);
  let [journaux, setJournaux] = useState([]);

  let ajouterJournal = useCallback((message, type = "info") => {
    let heure = new Date().toLocaleTimeString("fr-FR");
    setJournaux((anciens) => [...anciens, { message, type, time: heure }]);
  }, []);

  // Charger les commandes au démarrage
  useEffect(() => {
    chargerCommandes();
    chargerEtats();
  }, []);

  // Récupérer toutes les commandes
  async function chargerCommandes() {
    setChargement(true);
    try {
      let reponse = await requeteGet(
        "orders",
        null,
        "display=full&sort=[id_DESC]",
      );
      let noeuds = reponse.documentElement.querySelectorAll("order");
      let liste = [];

      for (let noeud of noeuds) {
        let id = noeud.querySelector("id")?.textContent || "";
        let idClient = noeud.querySelector("id_customer")?.textContent || "";
        let etatActuel =
          noeud.querySelector("current_state")?.textContent || "";
        let totalPaye = noeud.querySelector("total_paid")?.textContent || "0";
        let dateAjout = noeud.querySelector("date_add")?.textContent || "";
        let paiement = noeud.querySelector("payment")?.textContent || "";
        let reference = noeud.querySelector("reference")?.textContent || "";

        // Récupérer le nom du client
        let nomClient = "Client #" + idClient;
        try {
          let reponseClient = await requeteGet("customers", idClient);
          let prenom =
            reponseClient.documentElement.querySelector("firstname")
              ?.textContent || "";
          let nom =
            reponseClient.documentElement.querySelector("lastname")
              ?.textContent || "";
          nomClient = prenom + " " + nom;
        } catch (e) {
          // Pas grave, on garde le nom par défaut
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
        });
      }

      setCommandes(liste);
      ajouterJournal(liste.length + " commande(s) chargée(s)", "success");
    } catch (erreur) {
      ajouterJournal(
        "Erreur chargement commandes : " + erreur.message,
        "error",
      );
    }
    setChargement(false);
  }

  // Récupérer les états de commande disponibles
  async function chargerEtats() {
    try {
      let reponse = await requeteGet("order_states", null, "display=full");
      let noeuds = reponse.documentElement.querySelectorAll("order_state");
      let liste = [];

      for (let noeud of noeuds) {
        let id = noeud.querySelector("id")?.textContent || "";
        let nom =
          noeud.querySelector("name > language")?.textContent || "État #" + id;
        liste.push({ id: id, nom: nom });
      }

      setEtatsDisponibles(liste);
    } catch (erreur) {
      console.error("Erreur chargement états:", erreur);
    }
  }

  // Changer l'état d'une commande
  async function changerEtat(idCommande, nouvelEtat) {
    try {
      ajouterJournal("Changement état commande #" + idCommande + "...", "info");

      // Récupérer le XML BRUT de la commande (pas le DOM parsé)
      // Pourquoi brut ? Car XMLSerializer modifie la structure et casse la regex
      let cleApi = import.meta.env.VITE_PS_API_KEY;
      let reponseBrute = await fetch(
        "/api/orders/" + idCommande + "?ws_key=" + cleApi,
        {
          headers: { Accept: "application/xml" },
        },
      );
      let texteXml = await reponseBrute.text();

      // Remplacer le current_state dans le XML brut
      // La balise PrestaShop ressemble à : <current_state xlink:href="..."><![CDATA[8]]></current_state>
      // Le [^>]* gère les attributs comme xlink:href, le [\'s\'S]*? gère le contenu CDATA
      texteXml = texteXml.replace(
        /<current_state[^>]*>[\s\S]*?<\/current_state>/,
        "<current_state>" + nouvelEtat + "</current_state>",
      );

      await requetePut("orders", idCommande, texteXml);
      ajouterJournal("Commande #" + idCommande + " → état changé !", "success");

      // Recharger la liste
      await chargerCommandes();
    } catch (erreur) {
      ajouterJournal("Erreur changement état : " + erreur.message, "error");
    }
  }

  // Trouver le nom d'un état par son ID
  function nomEtat(idEtat) {
    let etat = etatsDisponibles.find((e) => e.id === idEtat);
    return etat ? etat.nom : "État #" + idEtat;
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
                          background: "rgba(108, 92, 231, 0.1)",
                          color: "var(--accent-secondary)",
                          border: "1px solid rgba(108, 92, 231, 0.2)",
                        }}
                      >
                        {nomEtat(commande.etat)}
                      </span>
                    </td>
                    <td>
                      <select
                        className="select-field"
                        style={{
                          maxWidth: 200,
                          fontSize: 12,
                          padding: "6px 10px",
                        }}
                        value={commande.etat}
                        onChange={(e) =>
                          changerEtat(commande.id, e.target.value)
                        }
                      >
                        {etatsDisponibles.map((etat) => (
                          <option key={etat.id} value={etat.id}>
                            {etat.nom}
                          </option>
                        ))}
                      </select>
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
