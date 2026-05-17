/**
 * Page Panier (FrontOffice)
 * 
 * Affiche les produits ajoutés au panier (depuis localStorage).
 * On peut modifier la quantité ou supprimer un article.
 * Bouton pour valider la commande → /valider
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, Package } from 'lucide-react';

export default function PanierPage() {
  let [panier, setPanier] = useState([]);

  // Charger le panier depuis localStorage
  useEffect(() => {
    chargerPanier();
  }, []);

  function obtenirClePanier() {
    let u = null;
    try {
      u = JSON.parse(localStorage.getItem('utilisateurActif') || "null");
    } catch(e) {}
    return u?.id ? 'panier_' + u.id : 'panier_anonyme';
  }

  function chargerPanier() {
    try {
      let donnees = JSON.parse(localStorage.getItem(obtenirClePanier()) || '[]');
      setPanier(donnees);
    } catch (e) {
      setPanier([]);
    }
  }

  // Sauvegarder le panier dans localStorage
  function sauvegarder(nouveauPanier) {
    localStorage.setItem(obtenirClePanier(), JSON.stringify(nouveauPanier));
    setPanier(nouveauPanier);
  }

  // Changer la quantité d'un article
  function changerQuantite(index, nouvelleQuantite) {
    if (nouvelleQuantite < 1) return;
    let copie = [...panier];
    copie[index].quantite = nouvelleQuantite;
    sauvegarder(copie);
  }

  // Supprimer un article
  function supprimerArticle(index) {
    let copie = [...panier];
    copie.splice(index, 1);
    sauvegarder(copie);
  }

  // Vider tout le panier
  function viderPanier() {
    sauvegarder([]);
  }

  // Calculer le total
  let total = panier.reduce((somme, article) => somme + article.prix * article.quantite, 0);

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.5, marginBottom: 32 }}>
        Mon Panier
      </h1>

      {panier.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 80,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
        }}>
          <ShoppingCart size={64} style={{ opacity: 0.15, marginBottom: 16 }} />
          <h3 style={{ marginBottom: 8 }}>Votre panier est vide</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
            Ajoutez des produits depuis la boutique.
          </p>
          <Link to="/boutique" className="btn btn-primary">
            Voir les produits
          </Link>
        </div>
      ) : (
        <>
          {/* Liste des articles */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            marginBottom: 24,
          }}>
            {panier.map((article, index) => (
              <div key={article.cleUnique} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                padding: 20,
                borderBottom: index < panier.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              }}>
                {/* Image */}
                <div style={{
                  width: 80, height: 80,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  overflow: 'hidden',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {article.urlImage ? (
                    <img src={article.urlImage} alt={article.nom}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <Package size={24} style={{ opacity: 0.2 }} />
                  )}
                </div>

                {/* Infos */}
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{article.nom}</h4>
                  {article.declinaison && (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{article.declinaison}</p>
                  )}
                  <p style={{ fontSize: 14, color: 'var(--accent-secondary)', fontWeight: 700, marginTop: 4 }}>
                    {article.prix.toFixed(2)} €
                  </p>
                </div>

                {/* Quantité */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button className="btn btn-ghost btn-sm"
                    onClick={() => changerQuantite(index, article.quantite - 1)}>−</button>
                  <span style={{
                    padding: '6px 16px',
                    background: 'var(--bg-input)',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 700, minWidth: 40, textAlign: 'center',
                  }}>
                    {article.quantite}
                  </span>
                  <button className="btn btn-ghost btn-sm"
                    onClick={() => changerQuantite(index, article.quantite + 1)}>+</button>
                </div>

                {/* Sous-total */}
                <div style={{ fontWeight: 700, fontSize: 16, minWidth: 80, textAlign: 'right' }}>
                  {(article.prix * article.quantite).toFixed(2)} €
                </div>

                {/* Supprimer */}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => supprimerArticle(index)}
                  style={{ color: 'var(--accent-danger)' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          {/* Total et actions */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '24px 32px',
          }}>
            <div>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Total</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-secondary)' }}>
                {total.toFixed(2)} €
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Livraison gratuite • Paiement à la livraison
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-ghost" onClick={viderPanier}>
                Vider le panier
              </button>
              <Link to="/valider" className="btn btn-primary btn-lg" style={{ textDecoration: 'none' }}>
                Valider la commande
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
