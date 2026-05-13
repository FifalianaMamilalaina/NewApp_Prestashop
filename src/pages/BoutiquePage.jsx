/**
 * Page Boutique (FrontOffice)
 *
 * Affiche tous les produits avec :
 * - Recherche multicritere : nom, categorie, intervalle de prix
 * - Badge HOT : produit dont la date de dispo est a moins de 1 jour
 * - Badge NEW : produit dont la date de dispo est a moins de 7 jours
 */
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Package } from "lucide-react";
import { requeteGet } from "../services/prestashopApi";

/**
 * Calcule le badge HOT ou NEW selon la date de disponibilite du produit.
 * HOT : la date est a moins de 1 jour d'aujourd'hui (passe ou futur proche)
 * NEW : la date est a moins de 7 jours d'aujourd'hui
 */
function calculerBadge(dateDisponibilite) {
  if (
    !dateDisponibilite ||
    dateDisponibilite === "0000-00-00" ||
    dateDisponibilite === ""
  )
    return "";
  let dateDisp = new Date(dateDisponibilite);
  if (isNaN(dateDisp.getTime())) return "";
  let maintenant = new Date();
  let diffJours = Math.abs(maintenant - dateDisp) / (1000 * 60 * 60 * 24);
  if (diffJours <= 1) return "HOT";
  if (diffJours <= 7) return "NEW";
  return "";
}

export default function BoutiquePage() {
  let [produits, setProduits] = useState([]);
  let [categories, setCategories] = useState([]);
  let [chargement, setChargement] = useState(true);

  // Etats des filtres de recherche
  let [rechercheNom, setRechercheNom] = useState("");
  let [categorieFiltre, setCategorieFiltre] = useState("");
  let [prixMin, setPrixMin] = useState("");
  let [prixMax, setPrixMax] = useState("");

  useEffect(() => {
    chargerProduits();
    chargerCategories();
  }, []);

  async function chargerProduits() {
    setChargement(true);
    try {
      let reponse = await requeteGet(
        "products",
        null,
        "display=full&filter[active]=1",
      );
      let noeuds = reponse.documentElement.querySelectorAll("product");
      let liste = [];

      for (let noeud of noeuds) {
        let id = noeud.querySelector("id")?.textContent || "";
        let nom =
          noeud.querySelector("name > language")?.textContent ||
          "Produit sans nom";
        let prix = noeud.querySelector("price")?.textContent || "0";
        let reference = noeud.querySelector("reference")?.textContent || "";
        let idImageDefault =
          noeud.querySelector("id_default_image")?.textContent || "";
        let idCategorie =
          noeud.querySelector("id_category_default")?.textContent || "";
        let dateDisponibilite =
          noeud.querySelector("available_date")?.textContent || "";

        let urlImage = "";
        if (idImageDefault && idImageDefault !== "0") {
          urlImage =
            "/api/images/products/" +
            id +
            "/" +
            idImageDefault +
            "?ws_key=" +
            import.meta.env.VITE_PS_API_KEY;
        }

        liste.push({
          id,
          nom,
          prix: parseFloat(prix),
          reference,
          urlImage,
          idCategorie,
          badge: calculerBadge(dateDisponibilite),
        });
      }

      setProduits(liste);
    } catch (erreur) {
      console.error("Erreur chargement produits:", erreur);
    }
    setChargement(false);
  }

  // Charger les categories pour le filtre
  async function chargerCategories() {
    try {
      let reponse = await requeteGet("categories", null, "display=full");
      let noeuds = reponse.documentElement.querySelectorAll("category");
      let liste = [];
      for (let noeud of noeuds) {
        let id = noeud.querySelector("id")?.textContent || "";
        let nom = noeud.querySelector("name > language")?.textContent || "";
        // Exclure les categories racine (id 1 et 2)
        if (id !== "1" && id !== "2" && nom) {
          liste.push({ id, nom });
        }
      }
      setCategories(liste);
    } catch (erreur) {
      console.error("Erreur chargement categories:", erreur);
    }
  }

  // Appliquer les filtres sur la liste des produits
  let produitsFiltres = produits.filter((p) => {
    if (
      rechercheNom &&
      !p.nom.toLowerCase().includes(rechercheNom.toLowerCase())
    )
      return false;
    if (categorieFiltre && p.idCategorie !== categorieFiltre) return false;
    if (prixMin && p.prix < parseFloat(prixMin)) return false;
    if (prixMax && p.prix > parseFloat(prixMax)) return false;
    return true;
  });

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>
        Nos Produits
      </h1>

      {/* Barre de recherche multicritere */}
      <div
        style={{ marginBottom: 24, display: "flex", flexWrap: "wrap", gap: 8 }}
      >
        <input
          type="text"
          value={rechercheNom}
          onChange={(e) => setRechercheNom(e.target.value)}
          placeholder="Rechercher par nom..."
          className="select-field"
          style={{ flex: "2 1 180px" }}
        />
        <select
          value={categorieFiltre}
          onChange={(e) => setCategorieFiltre(e.target.value)}
          className="select-field"
          style={{ flex: "1 1 150px" }}
        >
          <option value="">Toutes les categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.nom}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={prixMin}
          onChange={(e) => setPrixMin(e.target.value)}
          placeholder="Prix min"
          className="select-field"
          style={{ flex: "0 0 90px" }}
        />
        <input
          type="number"
          value={prixMax}
          onChange={(e) => setPrixMax(e.target.value)}
          placeholder="Prix max"
          className="select-field"
          style={{ flex: "0 0 90px" }}
        />
      </div>

      {chargement ? (
        <p style={{ color: "#888" }}>Chargement des produits...</p>
      ) : produitsFiltres.length === 0 ? (
        <p style={{ color: "#888" }}>Aucun produit trouve.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 20,
          }}
        >
          {produitsFiltres.map((produit) => (
            <Link
              key={produit.id}
              to={"/produit/" + produit.id}
              style={{ textDecoration: "none" }}
            >
              <div
                style={{
                  border: "1px solid #cccccc",
                  borderRadius: 6,
                  overflow: "hidden",
                  background: "#ffffff",
                }}
              >
                {/* Image avec badge HOT/NEW */}
                <div
                  style={{
                    height: 180,
                    background: "#f5f5f5",
                    position: "relative",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {produit.urlImage ? (
                    <img
                      src={produit.urlImage}
                      alt={produit.nom}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <Package size={40} style={{ opacity: 0.15 }} />
                  )}

                  {/* Badge HOT ou NEW */}
                  {produit.badge && (
                    <span
                      style={{
                        position: "absolute",
                        top: 8,
                        left: 8,
                        background:
                          produit.badge === "HOT" ? "#cc0000" : "#0055cc",
                        color: "white",
                        padding: "2px 8px",
                        borderRadius: 3,
                        fontSize: 11,
                        fontWeight: "bold",
                      }}
                    >
                      {produit.badge}
                    </span>
                  )}
                </div>

                {/* Infos produit */}
                <div style={{ padding: 14 }}>
                  <p
                    style={{
                      fontWeight: 600,
                      color: "#333",
                      marginBottom: 4,
                      fontSize: 14,
                    }}
                  >
                    {produit.nom}
                  </p>
                  {produit.reference && (
                    <p style={{ fontSize: 11, color: "#888", marginBottom: 4 }}>
                      Ref : {produit.reference}
                    </p>
                  )}
                  <p
                    style={{ fontWeight: 700, color: "#0055cc", fontSize: 16 }}
                  >
                    {produit.prix.toFixed(2)} €
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
