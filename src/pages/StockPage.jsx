import React, { useState, useEffect } from 'react';
import { requeteGet } from '../services/prestashopApi';
import { Package, TrendingUp, Save, Clock, Search, AlertCircle } from 'lucide-react';

export default function StockPage() {
  const [produits, setProduits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  
  // ID du produit sélectionné pour voir l'historique ou modifier le stock
  const [produitSelectionne, setProduitSelectionne] = useState(null);
  
  const [deltaStock, setDeltaStock] = useState('');
  const [motifModification, setMotifModification] = useState('');
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  
  const [historiqueGlobal, setHistoriqueGlobal] = useState([]);
  const [message, setMessage] = useState(null);

  // Charger les produits et l'historique au montage
  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    setChargement(true);
    try {
      // 1. Récupérer les produits
      const resProduits = await requeteGet('products', null, 'display=full');
      const items = resProduits.documentElement.querySelectorAll('product');
      
      let listeProduits = [];
      for (let item of items) {
        let id_product = item.querySelector('id').textContent;
        let name = item.querySelector('name > language[id="1"]')?.textContent || 'Sans nom';
        let reference = item.querySelector('reference')?.textContent || '';
        
        // Trouver la quantité dans l'API standard (souvent le node associations > stock_availables)
        let id_stock_available = item.querySelector('associations > stock_availables > stock_available > id')?.textContent;
        
        let quantity = 0;
        if (id_stock_available) {
            try {
                let resStock = await requeteGet('stock_availables', id_stock_available);
                quantity = parseInt(resStock.documentElement.querySelector('quantity')?.textContent || '0');
            } catch(e) {
                console.warn('Impossible de lire le stock pour', id_product);
            }
        }

        listeProduits.push({
          id: parseInt(id_product),
          name: name,
          reference: reference,
          quantity: quantity,
          id_stock_available: id_stock_available
        });
      }
      
      setProduits(listeProduits);

      // 2. Charger l'historique depuis le point d'entrée PHP personnalisé
      chargerHistorique();
      
    } catch (erreur) {
      console.error('Erreur de chargement:', erreur);
      setMessage({ type: 'error', text: 'Impossible de charger les données: ' + erreur.message });
    }
    setChargement(false);
  };

  const chargerHistorique = async () => {
    try {
      const response = await fetch('/stock-api', { method: 'GET' });
      if (response.ok) {
        const hist = await response.json();
        setHistoriqueGlobal(Array.isArray(hist) ? hist : []);
      }
    } catch (erreur) {
      console.error('Erreur chargement historique:', erreur);
    }
  };

  const appliquerModification = async (e) => {
    e.preventDefault();
    if (!produitSelectionne || !deltaStock) return;

    let deltaVal = parseInt(deltaStock);
    if (isNaN(deltaVal)) return;

    setSauvegardeEnCours(true);
    setMessage(null);

    try {
      const payload = {
        id_product: produitSelectionne.id,
        delta: deltaVal,
        motif: motifModification || 'Ajustement manuel'
      };

      const response = await fetch('/stock-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      
      if (data.success) {
        setMessage({ type: 'success', text: `Stock mis à jour ! Nouvelle quantité : ${data.new_quantity}` });
        
        // Mettre à jour l'affichage local
        setProduits(produits.map(p => 
          p.id === produitSelectionne.id ? { ...p, quantity: data.new_quantity } : p
        ));
        
        // Réinitialiser le formulaire
        setDeltaStock('');
        setMotifModification('');
        
        // Recharger l'historique
        chargerHistorique();
      } else {
        setMessage({ type: 'error', text: 'Erreur: ' + data.error });
      }
    } catch (erreur) {
      setMessage({ type: 'error', text: 'Erreur réseau: ' + erreur.message });
    }
    
    setSauvegardeEnCours(false);
  };

  const produitsFiltres = produits.filter(p => 
    p.name.toLowerCase().includes(recherche.toLowerCase()) || 
    p.reference.toLowerCase().includes(recherche.toLowerCase())
  );

  const historiqueFiltre = historiqueGlobal.filter(h => 
    produitSelectionne ? h.id_product === produitSelectionne.id : true
  );

  return (
    <div>
      <div className="page-header">
        <h2>Gestion du Stock <Package size={24} style={{verticalAlign: 'middle', marginLeft: 8}}/></h2>
        <p>Ajustez rapidement les quantités et suivez l'historique des mouvements physiques.</p>
      </div>

      {message && (
        <div style={{
          padding: 16, 
          marginBottom: 24, 
          borderRadius: 8, 
          display: 'flex', 
          alignItems: 'center', 
          gap: 12,
          background: message.type === 'error' ? '#fef2f2' : '#f0fdf4',
          color: message.type === 'error' ? '#991b1b' : '#166534',
          border: `1px solid ${message.type === 'error' ? '#fca5a5' : '#bbf7d0'}`
        }}>
          <AlertCircle size={20} />
          <span>{message.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        
        {/* COLONNE GAUCHE : LISTE DES PRODUITS */}
        <div className="card">
          <h3 className="section-title">Catalogue</h3>
          
          <div style={{ position: 'relative', marginBottom: 16 }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Rechercher par nom ou ref..." 
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 16px 10px 40px',
                borderRadius: 8,
                border: '1px solid var(--border-subtle)'
              }}
            />
          </div>

          {chargement ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              Chargement des produits...
            </div>
          ) : (
            <div style={{ maxHeight: 600, overflowY: 'auto' }}>
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Nom</th>
                    <th style={{ textAlign: 'right' }}>Stock actuel</th>
                  </tr>
                </thead>
                <tbody>
                  {produitsFiltres.map(p => (
                    <tr 
                      key={p.id} 
                      onClick={() => setProduitSelectionne(p)}
                      style={{ 
                        cursor: 'pointer',
                        background: produitSelectionne?.id === p.id ? 'var(--bg-secondary)' : 'transparent',
                        borderLeft: produitSelectionne?.id === p.id ? '4px solid var(--accent-primary)' : '4px solid transparent'
                      }}
                    >
                      <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{p.reference}</td>
                      <td style={{ fontWeight: 500 }}>{p.name}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: p.quantity > 0 ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                        {p.quantity}
                      </td>
                    </tr>
                  ))}
                  {produitsFiltres.length === 0 && (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', padding: 24 }}>Aucun produit trouvé</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* COLONNE DROITE : ACTION + HISTORIQUE */}
        <div>
          {produitSelectionne ? (
            <>
              {/* Formulaire d'Ajustement */}
              <div className="card" style={{ marginBottom: 24 }}>
                <h3 className="section-title">Ajuster le stock</h3>
                <div style={{ marginBottom: 16 }}>
                  Sélectionné : <strong>{produitSelectionne.name}</strong> 
                  <span style={{ float: 'right', color: 'var(--text-secondary)' }}>Stock actuel : <strong>{produitSelectionne.quantity}</strong></span>
                </div>

                <form onSubmit={appliquerModification}>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600 }}>Quantité à ajouter/retirer (ex: +5, -2)</label>
                      <input 
                        type="number" 
                        required
                        value={deltaStock}
                        onChange={(e) => setDeltaStock(e.target.value)}
                        placeholder="Ex: 10 ou -5"
                        style={{ width: '100%', padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border-subtle)', fontSize: 16, fontWeight: 'bold' }}
                      />
                    </div>
                    <div style={{ flex: 2 }}>
                      <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600 }}>Motif (optionnel)</label>
                      <input 
                        type="text" 
                        value={motifModification}
                        onChange={(e) => setMotifModification(e.target.value)}
                        placeholder="Ex: Arrivage, Inventaire, Perte..."
                        style={{ width: '100%', padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}
                      />
                    </div>
                  </div>
                  
                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    disabled={!deltaStock || sauvegardeEnCours}
                    style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}
                  >
                    <Save size={18} />
                    {sauvegardeEnCours ? 'Enregistrement...' : 'Appliquer la modification'}
                  </button>
                </form>
              </div>

              {/* Historique du Produit */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 className="section-title" style={{ margin: 0 }}><Clock size={18} style={{marginRight: 6, verticalAlign: 'middle'}}/> Évolution du Stock</h3>
                  <button className="btn btn-ghost" style={{ fontSize: 12, padding: '4px 8px' }} onClick={() => setProduitSelectionne(null)}>
                    Voir historique global
                  </button>
                </div>
                
                {historiqueFiltre.length > 0 ? (
                  <div style={{ maxHeight: 350, overflowY: 'auto' }}>
                    <table className="table" style={{ width: '100%', fontSize: 13 }}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th style={{ textAlign: 'center' }}>Mouvement</th>
                          <th style={{ textAlign: 'right' }}>Solde</th>
                          <th>Motif</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historiqueFiltre.map((h, i) => (
                          <tr key={i}>
                            <td style={{ color: 'var(--text-secondary)' }}>{new Date(h.date).toLocaleString('fr-FR')}</td>
                            <td style={{ 
                                textAlign: 'center', 
                                fontWeight: 'bold', 
                                color: h.delta > 0 ? 'var(--accent-success)' : (h.delta < 0 ? 'var(--accent-danger)' : 'inherit')
                              }}>
                              {h.delta > 0 ? '+' : ''}{h.delta}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>{h.new_qty}</td>
                            <td style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>{h.motif}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                    Aucun mouvement enregistré pour ce produit.
                  </div>
                )}
              </div>
            </>
          ) : (
             /* Historique Global (quand aucun produit n'est sélectionné) */
             <div className="card">
             <h3 className="section-title"><TrendingUp size={18} style={{marginRight: 6, verticalAlign: 'middle'}}/> Historique Global Récent</h3>
             <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 16 }}>
               Sélectionnez un produit à gauche pour modifier son stock ou filtrer son historique.
             </p>
             
             {historiqueGlobal.length > 0 ? (
               <div style={{ maxHeight: 550, overflowY: 'auto' }}>
                 <table className="table" style={{ width: '100%', fontSize: 13 }}>
                   <thead>
                     <tr>
                       <th>Date</th>
                       <th>Produit ID</th>
                       <th style={{ textAlign: 'center' }}>Mouv.</th>
                       <th style={{ textAlign: 'right' }}>Solde</th>
                     </tr>
                   </thead>
                   <tbody>
                     {historiqueGlobal.slice(0, 50).map((h, i) => {
                       const pInfo = produits.find(p => p.id === h.id_product);
                       return (
                       <tr key={i} onClick={() => pInfo && setProduitSelectionne(pInfo)} style={{ cursor: 'pointer' }}>
                         <td style={{ color: 'var(--text-secondary)' }}>
                           <span title={new Date(h.date).toLocaleString('fr-FR')}>{new Date(h.date).toLocaleDateString('fr-FR')}</span>
                         </td>
                         <td style={{ fontWeight: 500 }}>
                           {pInfo ? pInfo.name : `ID: ${h.id_product}`}
                         </td>
                         <td style={{ 
                             textAlign: 'center', 
                             fontWeight: 'bold', 
                             color: h.delta > 0 ? 'var(--accent-success)' : (h.delta < 0 ? 'var(--accent-danger)' : 'inherit')
                           }}>
                           {h.delta > 0 ? '+' : ''}{h.delta}
                         </td>
                         <td style={{ textAlign: 'right', fontWeight: 600 }}>{h.new_qty}</td>
                       </tr>
                     )})}
                   </tbody>
                 </table>
                 {historiqueGlobal.length > 50 && (
                   <div style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
                     Affichage limité aux 50 derniers mouvements.
                   </div>
                 )}
               </div>
             ) : (
               <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                 L'historique est vide.
               </div>
             )}
           </div>
          )}
        </div>
      </div>
    </div>
  );
}
