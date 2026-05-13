/**
 * Page de selection d'utilisateur (Page d'accueil)
 *
 * Affiche la liste des clients enregistres dans PrestaShop.
 * On choisit avec quel utilisateur on veut naviguer,
 * ou on continue en tant qu'utilisateur anonyme.
 *
 * Le choix est sauvegarde dans localStorage ('utilisateurActif').
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { requeteGet } from '../services/prestashopApi';

export default function SelectUtilisateurPage() {
  let [clients, setClients] = useState([]);
  let [chargement, setChargement] = useState(true);
  let naviguer = useNavigate();

  // Charger la liste des clients au demarrage
  useEffect(() => {
    chargerClients();
  }, []);

  async function chargerClients() {
    setChargement(true);
    try {
      let reponse = await requeteGet('customers', null, 'display=full&filter[active]=1');
      let noeuds = reponse.documentElement.querySelectorAll('customer');
      let liste = [];

      for (let noeud of noeuds) {
        let id = noeud.querySelector('id')?.textContent || '';
        let prenom = noeud.querySelector('firstname')?.textContent || '';
        let nom = noeud.querySelector('lastname')?.textContent || '';
        let email = noeud.querySelector('email')?.textContent || '';

        if (id) {
          liste.push({ id, prenom, nom, email });
        }
      }

      setClients(liste);
    } catch (erreur) {
      console.error('Erreur chargement clients:', erreur);
    }
    setChargement(false);
  }

  // Choisir un client : sauvegarder dans localStorage et aller a la boutique
  function choisirClient(client) {
    localStorage.setItem('utilisateurActif', JSON.stringify(client));
    naviguer('/boutique');
  }

  // Continuer sans compte
  function choisirAnonyme() {
    localStorage.removeItem('utilisateurActif');
    naviguer('/boutique');
  }

  return (
    <div style={{ maxWidth: 480, margin: '40px auto', padding: 24 }}>
      <h1 style={{ marginBottom: 8 }}>Bienvenue</h1>
      <p style={{ color: '#666', marginBottom: 24 }}>
        Choisissez votre profil pour continuer.
      </p>

      {chargement ? (
        <p style={{ color: '#888' }}>Chargement des utilisateurs...</p>
      ) : (
        <div>
          {/* Option anonyme */}
          <div
            onClick={choisirAnonyme}
            style={{
              padding: '12px 16px',
              border: '1px solid #cccccc',
              borderRadius: 4,
              marginBottom: 8,
              cursor: 'pointer',
              background: '#f5f5f5',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#e8e8e8'}
            onMouseLeave={e => e.currentTarget.style.background = '#f5f5f5'}
          >
            <strong>Utilisateur anonyme</strong>
            <p style={{ fontSize: 12, color: '#888', margin: '2px 0 0 0' }}>
              Continuer sans compte
            </p>
          </div>

          {/* Liste des clients */}
          {clients.map(client => (
            <div
              key={client.id}
              onClick={() => choisirClient(client)}
              style={{
                padding: '12px 16px',
                border: '1px solid #cccccc',
                borderRadius: 4,
                marginBottom: 8,
                cursor: 'pointer',
                background: '#ffffff',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#f0f5ff'}
              onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
            >
              <strong>{client.prenom} {client.nom}</strong>
              <p style={{ fontSize: 12, color: '#888', margin: '2px 0 0 0' }}>
                {client.email}
              </p>
            </div>
          ))}

          {clients.length === 0 && (
            <p style={{ color: '#888', marginTop: 8 }}>
              Aucun client enregistre. Continuez en tant qu'anonyme.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
