/**
 * Page Fiche Produit (FrontOffice)
 * 
 * Affiche le détail d'un produit :
 * - Image grande taille
 * - Nom, prix, description
 * - Déclinaisons (taille, couleur) si disponibles
 * - Bouton "Ajouter au panier"
 */
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, ArrowLeft, Package } from 'lucide-react';
import { requeteGet } from '../services/prestashopApi';

function calculerBadge(dateDisponibilite) {
  if (!dateDisponibilite || dateDisponibilite === "0000-00-00" || dateDisponibilite === "") return "";
  let dateDisp = new Date(dateDisponibilite);
  if (isNaN(dateDisp.getTime())) return "";
  let maintenant = new Date();
  let diffJours = Math.abs(maintenant - dateDisp) / (1000 * 60 * 60 * 24);
  if (diffJours <= 1) return "HOT";
  if (diffJours <= 7) return "NEW";
  return "";
}

export default function ProduitPage() {
  let { id } = useParams(); // Récupérer l'ID depuis l'URL
  let [produit, setProduit] = useState(null);
  let [declinaisons, setDeclinaisons] = useState([]);
  let [declinaisonChoisie, setDeclinaisonChoisie] = useState('');
  let [quantite, setQuantite] = useState(1);
  let [chargement, setChargement] = useState(true);
  let [messageAjout, setMessageAjout] = useState('');

  useEffect(() => {
    chargerProduit();
  }, [id]);

  async function chargerProduit() {
    setChargement(true);
    try {
      // Récupérer le produit
      let reponse = await requeteGet('products', id);
      let noeud = reponse.documentElement.querySelector('product');

      if (!noeud) {
        setProduit(null);
        setChargement(false);
        return;
      }

      let nom = noeud.querySelector('name > language')?.textContent || 'Produit';
      let prix = noeud.querySelector('price')?.textContent || '0';
      let description = noeud.querySelector('description > language')?.textContent || '';
      let descriptionCourte = noeud.querySelector('description_short > language')?.textContent || '';
      let reference = noeud.querySelector('reference')?.textContent || '';
      let idImageDefault = noeud.querySelector('id_default_image')?.textContent || '';
      let dateDisponibilite = noeud.querySelector('available_date')?.textContent || '';

      let urlImage = '';
      if (idImageDefault && idImageDefault !== '' && idImageDefault !== '0') {
        urlImage = '/api/images/products/' + id + '/' + idImageDefault + '?ws_key=' + import.meta.env.VITE_PS_API_KEY;
      }

      // Fetch stock from API for all combinations and base product
      let dicStock = {};
      try {
        let repStock = await requeteGet('stock_availables', null, `filter[id_product]=${id}&display=full`);
        let noeudsStock = repStock.documentElement.querySelectorAll('stock_available');
        for (let s of noeudsStock) {
          let idAttr = s.querySelector('id_product_attribute')?.textContent || '0';
          let qty = s.querySelector('quantity')?.textContent || '0';
          dicStock[idAttr] = parseInt(qty, 10);
        }
      } catch (e) {
        console.error('Erreur stock:', e);
      }

      setProduit({
        id: id,
        nom: nom,
        prix: parseFloat(prix),
        description: description,
        descriptionCourte: descriptionCourte,
        reference: reference,
        urlImage: urlImage,
        stockGlobal: dicStock['0'] !== undefined ? dicStock['0'] : null,
        badge: calculerBadge(dateDisponibilite),
      });

      // Récupérer les déclinaisons (combinaisons)
      try {
        let repCombi = await requeteGet('combinations', null, 'filter[id_product]=' + id + '&display=full');
        let noeudsCombi = repCombi.documentElement.querySelectorAll('combination');
        let listeDeclinaisons = [];

        for (let combi of noeudsCombi) {
          let idCombi = combi.querySelector('id')?.textContent || '';
          let refCombi = combi.querySelector('reference')?.textContent || '';
          let prixImpact = parseFloat(combi.querySelector('price')?.textContent || '0');

          // Récupérer les noms des attributs
          let idAttributs = combi.querySelectorAll('product_option_value > id');
          let nomsAttributs = [];

          for (let baliseId of idAttributs) {
            try {
              let repAttr = await requeteGet('product_option_values', baliseId.textContent);
              let nomAttr = repAttr.documentElement.querySelector('name > language')?.textContent || '';
              if (nomAttr) nomsAttributs.push(nomAttr);
            } catch (e) {
              // Ignorer
            }
          }

          listeDeclinaisons.push({
            id: idCombi,
            reference: refCombi,
            prixImpact: prixImpact,
            stock: dicStock[idCombi] !== undefined ? dicStock[idCombi] : null,
            nomsAttributs: nomsAttributs,
            label: nomsAttributs.join(' - ') || 'Variante #' + idCombi,
          });
        }

        setDeclinaisons(listeDeclinaisons);
        if (listeDeclinaisons.length > 0) {
          setDeclinaisonChoisie(listeDeclinaisons[0].id);
        }
      } catch (e) {
        // Pas de déclinaisons, c'est normal pour les produits simples
      }

    } catch (erreur) {
      console.error('Erreur chargement produit:', erreur);
    }
    setChargement(false);
  }

  // Ajouter au panier (stocké dans localStorage)
  function ajouterAuPanier() {
    if (!produit) return;

    // Récupérer le panier actuel
    let clePanier = 'panier_anonyme';
    try {
      let u = JSON.parse(localStorage.getItem('utilisateurActif') || "null");
      if (u && u.id) clePanier = 'panier_' + u.id;
    } catch(e) {}

    let panier = [];
    try {
      panier = JSON.parse(localStorage.getItem(clePanier) || '[]');
    } catch (e) {
      panier = [];
    }

    // Calculer le prix final (prix de base + impact déclinaison)
    let prixFinal = produit.prix;
    let labelDeclinaison = '';
    if (declinaisonChoisie) {
      let decl = declinaisons.find(d => d.id === declinaisonChoisie);
      if (decl) {
        prixFinal += decl.prixImpact;
        labelDeclinaison = decl.label;
      }
    }

    // Vérifier si ce produit+déclinaison est déjà dans le panier
    let cleUnique = produit.id + '_' + declinaisonChoisie;
    let indexExistant = panier.findIndex(item => item.cleUnique === cleUnique);

    if (indexExistant >= 0) {
      // Si déjà dans le panier, augmenter la quantité
      panier[indexExistant].quantite += quantite;
    } else {
      // Sinon, ajouter un nouvel article
      panier.push({
        cleUnique: cleUnique,
        idProduit: produit.id,
        idCombinaison: declinaisonChoisie || '0',
        nom: produit.nom,
        declinaison: labelDeclinaison,
        prix: prixFinal,
        quantite: quantite,
        urlImage: produit.urlImage,
      });
    }

    // Sauvegarder
    localStorage.setItem(clePanier, JSON.stringify(panier));

    // Afficher le message de confirmation
    setMessageAjout('Ajouté au panier !');
    setTimeout(() => setMessageAjout(''), 2000);
  }

  if (chargement) {
    return (
      <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-secondary)' }}>
        <span className="spinner" style={{ width: 32, height: 32, display: 'inline-block' }}></span>
        <p style={{ marginTop: 16 }}>Chargement du produit...</p>
      </div>
    );
  }

  if (!produit) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <h2>Produit introuvable</h2>
        <Link to="/boutique" className="btn btn-primary" style={{ marginTop: 16 }}>
          Retour à la boutique
        </Link>
      </div>
    );
  }

  let stockAffiche = null;
  if (produit) {
    if (declinaisons.length > 0 && declinaisonChoisie) {
      let decl = declinaisons.find(d => d.id === declinaisonChoisie);
      if (decl) stockAffiche = decl.stock;
    } else {
      stockAffiche = produit.stockGlobal;
    }
  }

  return (
    <div>
      {/* Bouton retour */}
      <Link to="/boutique" style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        color: 'var(--text-secondary)', textDecoration: 'none',
        fontSize: 14, marginBottom: 24,
      }}>
        <ArrowLeft size={16} />
        Retour au catalogue
      </Link>

      <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap' }}>
        {/* Image */}
        <div style={{
          flex: '1 1 400px',
          maxWidth: 500,
          height: 400,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {produit.urlImage ? (
            <img
              src={produit.urlImage}
              alt={produit.nom}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          ) : (
            <Package size={80} style={{ opacity: 0.1 }} />
          )}
        </div>

        {/* Détails */}
        <div style={{ flex: '1 1 300px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8, letterSpacing: -0.5, display: 'flex', alignItems: 'center', gap: 12 }}>
            {produit.nom}
            {produit.badge && (
              <span style={{
                background: produit.badge === 'HOT' ? '#cc0000' : '#0055cc',
                color: 'white', fontSize: 12, fontWeight: 'bold',
                padding: '4px 8px', borderRadius: 4, letterSpacing: 0.5,
              }}>
                {produit.badge}
              </span>
            )}
          </h1>

          {produit.reference && (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Réf: {produit.reference}
            </p>
          )}

          <div style={{
            fontSize: 32, fontWeight: 800, color: 'var(--accent-secondary)',
            marginBottom: 8,
          }}>
            {produit.prix.toFixed(2)} €
          </div>

          {stockAffiche !== null && (
            <div style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 24,
              backgroundColor: stockAffiche > 0 ? '#dcfce7' : '#fee2e2',
              color: stockAffiche > 0 ? '#166534' : '#991b1b',
              border: `1px solid ${stockAffiche > 0 ? '#bbf7d0' : '#fecaca'}`
            }}>
              {stockAffiche > 0 ? `${stockAffiche} en stock` : 'Rupture de stock'}
            </div>
          )}

          {/* Description courte */}
          {produit.descriptionCourte && (
            <div style={{
              fontSize: 14, color: 'var(--text-secondary)',
              lineHeight: 1.7, marginBottom: 24,
            }}
              dangerouslySetInnerHTML={{ __html: produit.descriptionCourte }}
            />
          )}

          {/* Déclinaisons */}
          {declinaisons.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <label style={{
                display: 'block', fontSize: 13, fontWeight: 600,
                color: 'var(--text-secondary)', marginBottom: 8,
              }}>
                Choisir une déclinaison
              </label>
              <select
                className="select-field"
                value={declinaisonChoisie}
                onChange={(e) => setDeclinaisonChoisie(e.target.value)}
                style={{ maxWidth: 300 }}
              >
                {declinaisons.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.label} {d.prixImpact !== 0 ? '(' + (d.prixImpact > 0 ? '+' : '') + d.prixImpact.toFixed(2) + ' €)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantité */}
          <div style={{ marginBottom: 24 }}>
            <label style={{
              display: 'block', fontSize: 13, fontWeight: 600,
              color: 'var(--text-secondary)', marginBottom: 8,
            }}>
              Quantité
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="btn btn-ghost btn-sm"
                onClick={() => setQuantite(Math.max(1, quantite - 1))}>−</button>
              <span style={{
                padding: '8px 20px',
                background: 'var(--bg-input)',
                borderRadius: 'var(--radius-sm)',
                fontWeight: 700, fontSize: 16, minWidth: 50, textAlign: 'center',
              }}>
                {quantite}
              </span>
              <button className="btn btn-ghost btn-sm"
                onClick={() => setQuantite(quantite + 1)}>+</button>
            </div>
          </div>

          {/* Bouton ajouter au panier */}
          <button className="btn btn-primary btn-lg" onClick={ajouterAuPanier}>
            <ShoppingCart size={20} />
            Ajouter au panier
          </button>

          {/* Message de confirmation */}
          {messageAjout && (
            <div style={{
              marginTop: 12, padding: '10px 16px',
              background: 'rgba(0, 184, 148, 0.1)',
              border: '1px solid rgba(0, 184, 148, 0.3)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--accent-success)',
              fontSize: 14, fontWeight: 600,
            }}>
              ✓ {messageAjout}
            </div>
          )}
        </div>
      </div>

      {/* Description longue */}
      {produit.description && (
        <div style={{
          marginTop: 48,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: 32,
        }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Description</h3>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.8 }}
            dangerouslySetInnerHTML={{ __html: produit.description }}
          />
        </div>
      )}
    </div>
  );
}
