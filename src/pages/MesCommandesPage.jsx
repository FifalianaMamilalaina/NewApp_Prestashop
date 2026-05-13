/**
 * Page "Mes Commandes" (FrontOffice)
 * 
 * L'utilisateur entre son email pour voir l'état de ses commandes.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search } from 'lucide-react';
import { requeteGet } from '../services/prestashopApi';

export default function MesCommandesPage() {
  let [email, setEmail] = useState('');
  let [commandes, setCommandes] = useState([]);
  let [chargement, setChargement] = useState(false);
  let [aRecherche, setARecherche] = useState(false);
  let [etatsNoms, setEtatsNoms] = useState({}); // { "2": "Paiement accepté", ... }

  // Chercher les commandes du client par email
  async function chercher(e) {
    e.preventDefault();
    if (!email) return;

    setChargement(true);
    setARecherche(true);
    setCommandes([]);

    try {
      // D'abord, trouver le client par email
      let repClient = await requeteGet('customers', null, 'filter[email]=' + encodeURIComponent(email) + '&display=full');
      let client = repClient.documentElement.querySelector('customer');

      if (!client) {
        setCommandes([]);
        setChargement(false);
        return;
      }

      let idClient = client.querySelector('id').textContent;

      // Charger les noms des états (si pas encore fait)
      if (Object.keys(etatsNoms).length === 0) {
        try {
          let repEtats = await requeteGet('order_states', null, 'display=full');
          let noeudsEtats = repEtats.documentElement.querySelectorAll('order_state');
          let noms = {};
          for (let ne of noeudsEtats) {
            let idE = ne.querySelector('id')?.textContent || '';
            let nomE = ne.querySelector('name > language')?.textContent || 'État ' + idE;
            noms[idE] = nomE;
          }
          setEtatsNoms(noms);
        } catch (e) { /* pas grave */ }
      }

      // Récupérer les commandes de ce client
      let repCommandes = await requeteGet('orders', null, 'filter[id_customer]=' + idClient + '&display=full&sort=[id_DESC]');
      let noeuds = repCommandes.documentElement.querySelectorAll('order');
      let liste = [];

      for (let noeud of noeuds) {
        let idCmd = noeud.querySelector('id')?.textContent || '';
        let reference = noeud.querySelector('reference')?.textContent || '';
        let etat = noeud.querySelector('current_state')?.textContent || '';
        let totalPaye = noeud.querySelector('total_paid')?.textContent || '0';
        let paiement = noeud.querySelector('payment')?.textContent || '';
        let dateAjout = noeud.querySelector('date_add')?.textContent || '';

        liste.push({
          id: idCmd,
          reference: reference,
          etat: etat,
          total: parseFloat(totalPaye).toFixed(2),
          paiement: paiement,
          date: dateAjout,
        });
      }

      setCommandes(liste);
    } catch (erreur) {
      console.error('Erreur recherche commandes:', erreur);
    }

    setChargement(false);
  }

  // Couleur du badge d'état
  function couleurEtat(idEtat) {
    // États courants de PrestaShop
    if (idEtat === '2' || idEtat === '5') return { bg: 'rgba(0, 184, 148, 0.1)', color: 'var(--accent-success)', border: 'rgba(0, 184, 148, 0.3)' };
    if (idEtat === '6' || idEtat === '7' || idEtat === '8') return { bg: 'rgba(225, 112, 85, 0.1)', color: 'var(--accent-danger)', border: 'rgba(225, 112, 85, 0.3)' };
    return { bg: 'rgba(253, 203, 110, 0.1)', color: 'var(--accent-warning)', border: 'rgba(253, 203, 110, 0.3)' };
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.5, marginBottom: 8 }}>
        Mes Commandes
      </h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 32 }}>
        Entrez votre email pour voir l'état de vos commandes.
      </p>

      {/* Formulaire de recherche */}
      <form onSubmit={chercher} style={{
        display: 'flex', gap: 12, marginBottom: 32,
        maxWidth: 500,
      }}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Votre email..."
          className="select-field"
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary" disabled={chargement}>
          <Search size={16} />
          {chargement ? 'Recherche...' : 'Chercher'}
        </button>
      </form>

      {/* Résultats */}
      {chargement ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
          <span className="spinner" style={{ width: 32, height: 32, display: 'inline-block' }}></span>
          <p style={{ marginTop: 16 }}>Recherche de vos commandes...</p>
        </div>
      ) : aRecherche && commandes.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 60,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
        }}>
          <Package size={48} style={{ opacity: 0.15, marginBottom: 16 }} />
          <h3>Aucune commande trouvée</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            Vérifiez votre email ou passez votre première commande.
          </p>
          <Link to="/boutique" className="btn btn-primary" style={{ marginTop: 16 }}>
            Voir les produits
          </Link>
        </div>
      ) : commandes.length > 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          {commandes.map(cmd => {
            let coul = couleurEtat(cmd.etat);
            let nomEtat = etatsNoms[cmd.etat] || 'État #' + cmd.etat;

            return (
              <div key={cmd.id} style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: 24,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
              }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                    Commande #{cmd.id}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Réf: {cmd.reference} • {cmd.date}
                  </div>
                </div>

                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {cmd.paiement}
                </div>

                <div style={{
                  fontSize: 20, fontWeight: 800, color: 'var(--accent-secondary)',
                }}>
                  {cmd.total} €
                </div>

                <span style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  fontSize: 12,
                  fontWeight: 700,
                  background: coul.bg,
                  color: coul.color,
                  border: '1px solid ' + coul.border,
                }}>
                  {nomEtat}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
