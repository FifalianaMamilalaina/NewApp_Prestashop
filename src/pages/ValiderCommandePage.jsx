/**
 * Page de Validation de Commande (FrontOffice)
 *
 * Formulaire simple : nom, email, adresse
 * Paiement : uniquement "paiement à la livraison"
 * Pas de frais de livraison
 *
 * Crée dans PrestaShop : client → adresse → panier → commande
 */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ArrowLeft } from "lucide-react";
import { requeteGet, requetePost } from "../services/prestashopApi";

export default function ValiderCommandePage() {
  let naviguer = useNavigate();

  // Lire l'utilisateur actif depuis localStorage (selectionne sur la page d'accueil)
  let utilisateurActif = null;
  try {
    utilisateurActif = JSON.parse(
      localStorage.getItem("utilisateurActif") || "null",
    );
  } catch (e) {
    utilisateurActif = null;
  }

  // Pre-remplir les champs si un utilisateur est selectionne
  let [nom, setNom] = useState(utilisateurActif?.nom || "");
  let [prenom, setPrenom] = useState(utilisateurActif?.prenom || "");
  let [email, setEmail] = useState(utilisateurActif?.email || "");
  let [adresse, setAdresse] = useState("");
  let [ville, setVille] = useState("");
  let [enCours, setEnCours] = useState(false);
  let [commandeOk, setCommandeOk] = useState(false);
  let [erreur, setErreur] = useState("");
  let [idCommande, setIdCommande] = useState("");

  // Récupérer le panier
  let clePanier = utilisateurActif?.id ? "panier_" + utilisateurActif.id : "panier_anonyme";
  let panier = [];
  try {
    panier = JSON.parse(localStorage.getItem(clePanier) || "[]");
  } catch (e) {
    panier = [];
  }
  let total = panier.reduce((s, a) => s + a.prix * a.quantite, 0);

  // Guest Account States
  let [etapeGuest, setEtapeGuest] = useState(0); // 0 = Choix, 1 = Formulaire
  let [titreGuest, setTitreGuest] = useState("1");
  let [nomGuest, setNomGuest] = useState("");
  let [prenomGuest, setPrenomGuest] = useState("");
  let [emailGuest, setEmailGuest] = useState("");
  let [mdpGuest, setMdpGuest] = useState("");
  let [dateNaissanceGuest, setDateNaissanceGuest] = useState("");
  let [erreurGuest, setErreurGuest] = useState("");
  let [enCoursGuest, setEnCoursGuest] = useState(false);

  async function creerCompteGuest(e) {
    e.preventDefault();
    if (!nomGuest || !prenomGuest || !emailGuest || !mdpGuest) {
      setErreurGuest("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    setEnCoursGuest(true);
    setErreurGuest("");

    try {
      let xmlClient = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<customer>
  <id_default_group>2</id_default_group>
  <is_guest>1</is_guest>
  <id_gender>${titreGuest}</id_gender>
  <lastname><![CDATA[${nomGuest}]]></lastname>
  <firstname><![CDATA[${prenomGuest}]]></firstname>
  <email><![CDATA[${emailGuest}]]></email>
  <passwd><![CDATA[${mdpGuest}]]></passwd>
  ${dateNaissanceGuest ? `<birthday><![CDATA[${dateNaissanceGuest}]]></birthday>` : ''}
  <active>1</active>
</customer>
</prestashop>`;

      let repClient = await requetePost("customers", xmlClient);
      let idClient = repClient.documentElement.querySelector("customer > id").textContent;

      let compteGuest = {
        id: idClient,
        nom: nomGuest,
        prenom: prenomGuest,
        email: emailGuest,
        isGuest: true
      };
      localStorage.setItem("utilisateurActif", JSON.stringify(compteGuest));
      window.location.reload(); 
    } catch (err) {
      setErreurGuest("Erreur création compte invité : " + err.message);
    }
    setEnCoursGuest(false);
  }

  if (!utilisateurActif) {
    if (etapeGuest === 0) {
      return (
        <div style={{ textAlign: "center", padding: 80 }}>
          <h2>Finalisez votre commande</h2>
          <p style={{ color: "var(--text-secondary)", marginTop: 16, marginBottom: 32 }}>
            Pour commander, veuillez choisir une option d'identification.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
            <Link to="/" className="btn" style={{ border: '1px solid #ccc', padding: '12px 24px' }}>
              J'ai déjà un compte
            </Link>
            <button className="btn btn-primary" style={{ padding: '12px 24px' }} onClick={() => setEtapeGuest(1)}>
              Commander en tant qu'invité
            </button>
          </div>
        </div>
      );
    }

    return (
      <div style={{ maxWidth: 500, margin: '40px auto', background: '#fff', padding: 32, borderRadius: 8, border: '1px solid #eee' }}>
        <button onClick={() => setEtapeGuest(0)} style={{ border: 'none', background: 'none', color: '#888', cursor: 'pointer', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={16} /> Retour
        </button>
        <h2 style={{ marginBottom: 24 }}>Compte Invité</h2>
        {erreurGuest && <p style={{ color: "red", marginBottom: 16 }}>{erreurGuest}</p>}
        <form onSubmit={creerCompteGuest}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Titre *</label>
            <select className="select-field" value={titreGuest} onChange={e => setTitreGuest(e.target.value)}>
              <option value="1">M.</option>
              <option value="2">Mme</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: "block", marginBottom: 4 }}>Prénom *</label>
              <input type="text" className="select-field" value={prenomGuest} onChange={e => setPrenomGuest(e.target.value)} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 4 }}>Nom *</label>
              <input type="text" className="select-field" value={nomGuest} onChange={e => setNomGuest(e.target.value)} />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>E-mail *</label>
            <input type="email" className="select-field" value={emailGuest} onChange={e => setEmailGuest(e.target.value)} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Mot de passe *</label>
            <input type="password" className="select-field" value={mdpGuest} onChange={e => setMdpGuest(e.target.value)} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", marginBottom: 4 }}>Date de naissance</label>
            <input type="date" className="select-field" value={dateNaissanceGuest} onChange={e => setDateNaissanceGuest(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={enCoursGuest}>
            {enCoursGuest ? "Création en cours..." : "Créer le compte et continuer"}
          </button>
        </form>
      </div>
    );
  }

  // Valider et créer la commande
  async function validerCommande(e) {
    e.preventDefault();

    // Vérifications simples
    if (!nom || !email || !adresse) {
      setErreur("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    if (panier.length === 0) {
      setErreur("Votre panier est vide.");
      return;
    }

    setEnCours(true);
    setErreur("");

    try {
      // --- Étape 1 : Créer ou retrouver le client ---
      let idClient = utilisateurActif.id;

      // --- Étape 2 : Créer l'adresse ---
      let xmlAdresse = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<address>
  <id_customer>${idClient}</id_customer>
  <id_country>8</id_country>
  <alias><![CDATA[Mon adresse]]></alias>
  <lastname><![CDATA[${nom}]]></lastname>
  <firstname><![CDATA[${prenom || "Client"}]]></firstname>
  <address1><![CDATA[${adresse}]]></address1>
  <city><![CDATA[${ville || adresse}]]></city>
  <postcode>00000</postcode>
</address>
</prestashop>`;
      let repAdresse = await requetePost("addresses", xmlAdresse);
      let idAdresse =
        repAdresse.documentElement.querySelector("address > id").textContent;

      // --- Étape 3 : Créer le panier ---
      let xmlProduits = "";
      for (let article of panier) {
        xmlProduits += `<cart_row>
  <id_product>${article.idProduit}</id_product>
  <id_product_attribute>${article.idCombinaison || 0}</id_product_attribute>
  <id_address_delivery>${idAdresse}</id_address_delivery>
  <quantity>${article.quantite}</quantity>
</cart_row>`;
      }

      let xmlPanier = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<cart>
  <id_customer>${idClient}</id_customer>
  <id_address_delivery>${idAdresse}</id_address_delivery>
  <id_address_invoice>${idAdresse}</id_address_invoice>
  <id_currency>1</id_currency>
  <id_lang>1</id_lang>
  <associations>
    <cart_rows>
      ${xmlProduits}
    </cart_rows>
  </associations>
</cart>
</prestashop>`;
      let repPanier = await requetePost("carts", xmlPanier);
      let idPanier =
        repPanier.documentElement.querySelector("cart > id").textContent;

      // --- Étape 4 : Créer la commande ---
      let xmlCommande = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<order>
  <id_address_delivery>${idAdresse}</id_address_delivery>
  <id_address_invoice>${idAdresse}</id_address_invoice>
  <id_cart>${idPanier}</id_cart>
  <id_currency>1</id_currency>
  <id_lang>1</id_lang>
  <id_customer>${idClient}</id_customer>
  <id_carrier>0</id_carrier>
  <current_state>10</current_state>
  <module><![CDATA[ps_cashondelivery]]></module>
  <payment><![CDATA[Paiement à la livraison]]></payment>
  <total_paid>${total.toFixed(2)}</total_paid>
  <total_paid_real>0</total_paid_real>
  <total_products>${total.toFixed(2)}</total_products>
  <total_products_wt>${total.toFixed(2)}</total_products_wt>
  <total_shipping>0</total_shipping>
  <total_shipping_tax_excl>0</total_shipping_tax_excl>
  <total_shipping_tax_incl>0</total_shipping_tax_incl>
  <conversion_rate>1</conversion_rate>
</order>
</prestashop>`;
      let repCommande = await requetePost("orders", xmlCommande);
      let idCmd =
        repCommande.documentElement.querySelector("order > id").textContent;

      // Succès ! Vider le panier
      localStorage.setItem(clePanier, "[]");
      setIdCommande(idCmd);
      setCommandeOk(true);
    } catch (erreurApi) {
      setErreur("Erreur lors de la commande : " + erreurApi.message);
    }

    setEnCours(false);
  }

  // Affichage de confirmation
  if (commandeOk) {
    return (
      <div style={{ textAlign: "center", padding: 80 }}>
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: "50%",
            background: "rgba(0, 184, 148, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
          }}
        >
          <Check size={40} style={{ color: "var(--accent-success)" }} />
        </div>
        <h2 style={{ marginBottom: 8 }}>Commande confirmée !</h2>
        <p
          style={{
            color: "var(--text-secondary)",
            fontSize: 16,
            marginBottom: 4,
          }}
        >
          Commande #{idCommande}
        </p>
        <p
          style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 32 }}
        >
          Paiement à la livraison • Livraison gratuite
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Link to="/boutique" className="btn btn-ghost">
            Continuer mes achats
          </Link>
          <Link to="/mes-commandes" className="btn btn-primary">
            Voir mes commandes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link
        to="/panier"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          color: "var(--text-secondary)",
          textDecoration: "none",
          fontSize: 14,
          marginBottom: 24,
        }}
      >
        <ArrowLeft size={16} />
        Retour au panier
      </Link>

      <h1
        style={{
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: -0.5,
          marginBottom: 32,
        }}
      >
        Valider ma commande
      </h1>

      <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
        {/* Formulaire */}
        <div style={{ flex: "1 1 400px" }}>
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: 32,
            }}
          >
            <h3 style={{ marginBottom: 24, fontSize: 18, fontWeight: 700 }}>
              Vos informations
            </h3>

            {erreur && (
              <div
                style={{
                  background: "rgba(225, 112, 85, 0.1)",
                  border: "1px solid rgba(225, 112, 85, 0.3)",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 16px",
                  marginBottom: 20,
                  fontSize: 13,
                  color: "var(--accent-danger)",
                }}
              >
                {erreur}
              </div>
            )}

            <form onSubmit={validerCommande}>
              <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      marginBottom: 6,
                    }}
                  >
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Rakoto"
                    className="select-field"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      marginBottom: 6,
                    }}
                  >
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    placeholder="Jean"
                    className="select-field"
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: 6,
                  }}
                >
                  Email *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@exemple.com"
                  className="select-field"
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: 6,
                  }}
                >
                  Adresse *
                </label>
                <input
                  type="text"
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                  placeholder="Andoharanofotsy"
                  className="select-field"
                />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: 6,
                  }}
                >
                  Ville
                </label>
                <input
                  type="text"
                  value={ville}
                  onChange={(e) => setVille(e.target.value)}
                  placeholder="Antananarivo"
                  className="select-field"
                />
              </div>

              {/* Mode de paiement (fixe) */}
              <div
                style={{
                  padding: "16px 20px",
                  background: "rgba(0, 184, 148, 0.06)",
                  border: "1px solid rgba(0, 184, 148, 0.2)",
                  borderRadius: "var(--radius-md)",
                  marginBottom: 24,
                }}
              >
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--accent-success)",
                    marginBottom: 4,
                  }}
                >
                  Paiement a la livraison
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  Vous payez en espèces à la réception de votre commande. Frais
                  de livraison : Gratuit
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: "100%", justifyContent: "center" }}
                disabled={enCours}
              >
                {enCours ? "Création en cours..." : "Confirmer la commande"}
              </button>
            </form>
          </div>
        </div>

        {/* Résumé du panier */}
        <div style={{ flex: "0 0 300px" }}>
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: 24,
              position: "sticky",
              top: 96,
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
              Résumé ({panier.length} article{panier.length > 1 ? "s" : ""})
            </h3>

            {panier.map((article, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  padding: "8px 0",
                  borderBottom: "1px solid var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <span>
                  {article.nom} × {article.quantite}
                </span>
                <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                  {(article.prix * article.quantite).toFixed(2)} €
                </span>
              </div>
            ))}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 13,
                padding: "8px 0",
                color: "var(--text-muted)",
              }}
            >
              <span>Livraison</span>
              <span style={{ color: "var(--accent-success)", fontWeight: 600 }}>
                Gratuit
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 16,
                marginTop: 8,
                borderTop: "2px solid var(--border-subtle)",
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              <span>Total</span>
              <span style={{ color: "var(--accent-secondary)" }}>
                {total.toFixed(2)} €
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
