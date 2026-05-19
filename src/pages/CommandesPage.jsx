/**
 * Page de Gestion des Commandes (Backoffice)
 *
 * États possibles :
 * - Dans le panier → bouton [Paiement effectué]
 * - Paiement effectué → boutons [Livrer] et [Annuler]
 * - Livré → aucun bouton (état final)
 * - Annulé → aucun bouton (état final)
 *
 * Stock géré manuellement via l'API stock_availables :
 * - Livrer : Qté physique -quantité, Qté réservée -quantité
 * - Annuler : Qté réservée -quantité
 */
import { useState, useEffect, useCallback } from "react";
import { ShoppingCart, RefreshCw } from "lucide-react";
import { requeteGet, requetePut, requetePost } from "../services/prestashopApi";

export default function CommandesPage() {
  let [commandes, setCommandes] = useState([]);
  let [chargement, setChargement] = useState(true);
  let [journaux, setJournaux] = useState([]);
  let [enCours, setEnCours] = useState(null); // ID de la commande en cours de traitement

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

        // Nom du client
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
        // Si l'état n'est pas 2 (Paiement effectué), 4 (Livré), 5 (Livré), ou 6 (Annulé)
        if (["2", "4", "5", "6"].indexOf(String(etatActuel)) === -1) {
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
          isPanier: isPanier,
          estPanierOrphelin: false // C'est une vraie commande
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

        // Calcul du total du panier
        let totalCart = 0;
        try {
          let cRows = cart.querySelectorAll("cart_row");
          for (let row of cRows) {
             let idProd = row.querySelector("id_product")?.textContent || "0";
             let idAtt = row.querySelector("id_product_attribute")?.textContent || "0";
             let qte = parseInt(row.querySelector("quantity")?.textContent || "0");
             
             let pPrix = 0;
             if (idAtt !== "0") {
               let rC = await requeteGet("combinations", idAtt);
               let imp = parseFloat(rC.documentElement.querySelector("price")?.textContent || "0");
               let rP = await requeteGet("products", idProd);
               let bas = parseFloat(rP.documentElement.querySelector("price")?.textContent || "0");
               pPrix = bas + imp;
             } else {
               let rP = await requeteGet("products", idProd);
               pPrix = parseFloat(rP.documentElement.querySelector("price")?.textContent || "0");
             }
             totalCart += (pPrix * qte);
          }
        } catch(e) {}

        liste.push({
          id: id,
          reference: "-",
          client: nomClient.trim(),
          idClient: idClient,
          etat: "panier",
          total: totalCart.toFixed(2),
          date: dateAjout,
          paiement: "",
          isPanier: true,
          estPanierOrphelin: true // C'est un vrai panier, pas une commande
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

  // ===== AJUSTER LE STOCK MANUELLEMENT VIA L'API stock_availables =====
  async function ajusterStock(idCommande, action) {
    try {
      // 1. Récupérer les détails de la commande (produits et quantités)
      let repDetails = await requeteGet("order_details", null, "filter[id_order]=" + idCommande + "&display=full");
      let noeudsDetails = repDetails.documentElement.querySelectorAll("order_detail");

      for (let detail of noeudsDetails) {
        let idProduit = detail.querySelector("product_id")?.textContent || "0";
        let idAttribut = detail.querySelector("product_attribute_id")?.textContent || "0";
        let quantiteCommande = parseInt(detail.querySelector("product_quantity")?.textContent || "0");

        if (quantiteCommande <= 0) continue;

        // 2. Trouver le stock_available correspondant
        let filtreStock = "filter[id_product]=" + idProduit + "&filter[id_product_attribute]=" + idAttribut + "&display=full";
        let repStock = await requeteGet("stock_availables", null, filtreStock);
        let noeudStock = repStock.documentElement.querySelector("stock_available");

        if (!noeudStock) {
          ajouterJournal("Stock non trouvé pour produit " + idProduit + " (attr " + idAttribut + ")", "warning");
          continue;
        }

        let idStock = noeudStock.querySelector("id")?.textContent || "0";
        let qtePhysique = parseInt(noeudStock.querySelector("physical_quantity")?.textContent || "0");
        let qteReservee = parseInt(noeudStock.querySelector("reserved_quantity")?.textContent || "0");
        let qteDisponible = parseInt(noeudStock.querySelector("quantity")?.textContent || "0");

        // 3. Appliquer les règles métier
        if (action === "livrer") {
          // Livrer : Qté physique -quantité, Qté réservée -quantité
          qtePhysique -= quantiteCommande;
          qteReservee -= quantiteCommande;
        } else if (action === "annuler") {
          // Annuler : Qté réservée -quantité (physique ne change pas)
          qteReservee -= quantiteCommande;
        }
        // Recalcul : Qté disponible = Qté physique - Qté réservée
        qteDisponible = qtePhysique - qteReservee;

        // 4. Mettre à jour via PUT (récupérer le XML complet d'abord)
        let repStockComplet = await requeteGet("stock_availables", idStock);
        let xmlTexte = new XMLSerializer().serializeToString(repStockComplet.documentElement);

        // Remplacer les valeurs de quantité
        xmlTexte = xmlTexte.replace(/<quantity>[^<]*<\/quantity>/, "<quantity>" + qteDisponible + "</quantity>");
        // physical_quantity et reserved_quantity si présents
        xmlTexte = xmlTexte.replace(/<physical_quantity>[^<]*<\/physical_quantity>/, "<physical_quantity>" + qtePhysique + "</physical_quantity>");
        xmlTexte = xmlTexte.replace(/<reserved_quantity>[^<]*<\/reserved_quantity>/, "<reserved_quantity>" + qteReservee + "</reserved_quantity>");

        await requetePut("stock_availables", idStock, xmlTexte);
        ajouterJournal("Stock produit " + idProduit + " mis à jour (Physique: " + qtePhysique + ", Réservé: " + qteReservee + ", Dispo: " + qteDisponible + ")", "success");
      }
    } catch (erreur) {
      ajouterJournal("Erreur ajustement stock : " + erreur.message, "error");
    }
  }

  // ===== CHANGER L'ÉTAT VIA L'API order_histories =====
  async function changerEtat(idCommande, nouvelEtat) {
    try {
      setEnCours(idCommande);
      let nomEtatTexte = nouvelEtat === 2 ? "Paiement effectué" : nouvelEtat === 4 ? "Livré" : "Annulé";
      ajouterJournal("Changement état commande #" + idCommande + " → " + nomEtatTexte + "...", "info");

      // Créer une entrée dans order_histories via l'API XML
      let xmlHistorique = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
        '<order_history>' +
        '<id_order>' + idCommande + '</id_order>' +
        '<id_order_state>' + nouvelEtat + '</id_order_state>' +
        '</order_history>' +
        '</prestashop>';

      await requetePost("order_histories", xmlHistorique);

      // Ajuster le stock MANUELLEMENT selon l'action
      if (nouvelEtat === 4) {
        await ajusterStock(idCommande, "livrer");
      } else if (nouvelEtat === 6) {
        await ajusterStock(idCommande, "annuler");
      }

      ajouterJournal("Commande #" + idCommande + " → " + nomEtatTexte + " ✓", "success");

      // Recharger la liste
      await chargerCommandes();
    } catch (erreur) {
      ajouterJournal("Erreur changement état : " + erreur.message, "error");
    } finally {
      setEnCours(null);
    }
  }

  // Convertir un panier orphelin en commande (Paiement effectué)
  async function convertirPanierEnCommande(commande) {
    try {
      setEnCours(commande.id);
      ajouterJournal("Conversion du panier #" + commande.id + " en commande...", "info");

      // Récupérer le panier pour avoir l'id_address_delivery etc.
      let repCart = await requeteGet("carts", commande.id);
      let noeudCart = repCart.documentElement.querySelector("cart");
      if (!noeudCart) throw new Error("Panier introuvable");

      let idAddress = noeudCart.querySelector("id_address_delivery")?.textContent || "0";
      let idCustomer = noeudCart.querySelector("id_customer")?.textContent || "0";

      // On extrait la valeur depuis l'objet pour en faire un float.
      let totalCart = parseFloat(commande.total) || 0;

      let xmlOrder = `<?xml version="1.0" encoding="UTF-8"?>
        <prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
          <order>
            <id_cart>${commande.id}</id_cart>
            <id_customer>${idCustomer}</id_customer>
            <id_address_delivery>${idAddress}</id_address_delivery>
            <id_address_invoice>${idAddress}</id_address_invoice>
            <id_currency>1</id_currency>
            <id_lang>1</id_lang>
            <id_carrier>2</id_carrier>
            <current_state>2</current_state>
            <module>ps_wirepayment</module>
            <payment>Paiement accepté</payment>
            <total_paid>${totalCart}</total_paid>
            <total_paid_real>${totalCart}</total_paid_real>
            <total_products>${totalCart}</total_products>
            <total_products_wt>${totalCart}</total_products_wt>
            <conversion_rate>1</conversion_rate>
          </order>
        </prestashop>`;

      let repOrder = await requetePost("orders", xmlOrder);
      let idNouvelleCommande = repOrder.documentElement.querySelector("order > id")?.textContent;

      ajouterJournal("Panier #" + commande.id + " converti en commande #" + idNouvelleCommande + " ✓", "success");

      // Forcer l'état via l'historique pour valider
      if (idNouvelleCommande) {
        let xmlHistorique = '<?xml version="1.0" encoding="UTF-8"?>' +
          '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
          '<order_history>' +
          '<id_order>' + idNouvelleCommande + '</id_order>' +
          '<id_order_state>2</id_order_state>' +
          '</order_history>' +
          '</prestashop>';
        await requetePost("order_histories", xmlHistorique);
      }

      await chargerCommandes();
    } catch (erreur) {
      ajouterJournal("Erreur conversion panier : " + erreur.message, "error");
    } finally {
      setEnCours(null);
    }
  }

  // Trouver le nom officiel de l'état
  function nomEtat(commande) {
    if (commande.isPanier) return "Dans le panier";
    switch (String(commande.etat)) {
      case "2": return "Paiement effectué";
      case "6": return "Annulé";
      case "4": return "Livré";
      case "5": return "Livré";
      default: return "Dans le panier";
    }
  }

  // Déterminer la couleur du badge d'état
  function styleBadge(commande) {
    let etat = commande.isPanier ? "panier" : String(commande.etat);
    switch (etat) {
      case "2": return { background: "rgba(39, 174, 96, 0.1)", color: "#27ae60", border: "1px solid rgba(39, 174, 96, 0.2)" };
      case "4":
      case "5": return { background: "rgba(41, 128, 185, 0.1)", color: "#2980b9", border: "1px solid rgba(41, 128, 185, 0.2)" };
      case "6": return { background: "rgba(231, 76, 60, 0.1)", color: "#e74c3c", border: "1px solid rgba(231, 76, 60, 0.2)" };
      default: return { background: "#f1f2f6", color: "#57606f", border: "1px solid #dfe4ea" };
    }
  }

  // ===== RENDU DES BOUTONS D'ACTION SELON LA MATRICE DE TRANSITIONS =====
  function renderBoutons(commande) {
    let etat = String(commande.etat);
    let estDesactive = enCours === commande.id;

    // État final : Livré ou Annulé → aucun bouton
    if (etat === "4" || etat === "5" || etat === "6") {
      return <span style={{color: '#a4b0be', fontSize: 13, fontStyle: 'italic'}}>État final</span>;
    }

    // Dans le panier (orphelin ou commande avec état inconnu) → [Paiement effectué]
    if (commande.isPanier) {
      return (
        <button
          onClick={() => commande.estPanierOrphelin ? convertirPanierEnCommande(commande) : changerEtat(commande.id, 2)}
          className="btn btn-primary"
          style={{ padding: '6px 12px', fontSize: 12 }}
          disabled={estDesactive}
        >
          {estDesactive ? "..." : "Paiement effectué"}
        </button>
      );
    }

    // Paiement effectué → [Livrer] et [Annuler]
    if (etat === "2") {
      return (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => changerEtat(commande.id, 4)}
            className="btn btn-primary"
            style={{ padding: '6px 12px', fontSize: 12 }}
            disabled={estDesactive}
          >
            {estDesactive ? "..." : "Livrer"}
          </button>
          <button
            onClick={() => changerEtat(commande.id, 6)}
            className="btn btn-danger"
            style={{ padding: '6px 12px', fontSize: 12 }}
            disabled={estDesactive}
          >
            {estDesactive ? "..." : "Annuler"}
          </button>
        </div>
      );
    }

    // Fallback (ne devrait pas arriver)
    return <span style={{color: '#a4b0be', fontSize: 13, fontStyle: 'italic'}}>-</span>;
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
          gap: 12,
          alignItems: "center",
        }}
      >
        <button
          onClick={() => chargerCommandes()}
          className="btn btn-ghost"
          disabled={chargement}
        >
          <RefreshCw size={16} />
          {chargement ? "Chargement..." : "Rafraîchir"}
        </button>
      </div>

      {/* Tableau des commandes */}
      {!chargement && (
        <div className="card">
          <h3 className="section-title">
            <ShoppingCart size={18} />
            Liste des commandes et paniers
          </h3>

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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {commandes.map((commande) => (
                  <tr key={commande.id + (commande.estPanierOrphelin ? '_cart' : '')}>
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
                          ...styleBadge(commande),
                        }}
                      >
                        {nomEtat(commande)}
                      </span>
                    </td>
                    <td>
                      {renderBoutons(commande)}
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
