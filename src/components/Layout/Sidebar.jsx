/**
 * Composant Latéral de Navigation (Sidebar)
 * 
 * Squelette visuel de la barre gérant le routage principal de la SPA React.
 * Surveille également en permanence si l'API est morte ou active.
 */
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Upload, Trash2, ExternalLink } from 'lucide-react';
import { useState, useEffect } from 'react';

// Toujours notre module traduit 
import { requeteGet } from '../../services/prestashopApi';

export default function Sidebar() {
  /** Etat signalétique indiquant le succès perpétuel du serveur ou son crash. */
  const [moteurApiVerte, setMoteurApiVerte] = useState(false);

  /** 
   * Cycle pinger (Sonde)
   * Au lancement, la barre latérale lance une requête silencieuse sur les produits
   * Juste pour tester la respiration vitale de notre canal proxy HTTP.
   */
  useEffect(() => {
    requeteGet('products')
      .then(() => setMoteurApiVerte(true)) // Le serveur a répondu, le cœur bat
      .catch(() => setMoteurApiVerte(false)); // Artère rompue (Serveur HS, clé invalide...)
  }, []);

  // Déduction de l'URL vers le réel Back-Office Prestashop
  const routeSuperAdminBackoffice = `${import.meta.env.VITE_PS_API_URL}/${import.meta.env.VITE_PS_ADMIN_PATH}`;

  return (
    <aside className="sidebar">
      {/* Secteur Identité */}
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
        </div>
        <div>
          <h1>Administration</h1>
          <span>NewApp Manager</span>
        </div>
      </div>

      {/* Moteur de routage : Les Link déclenchent le pontage React sans rechargement lourd */}
      <nav className="sidebar-nav">
        <div className="sidebar-section">
          <div className="sidebar-section-title">Surveillance Navale</div>
          <NavLink to="/" end className={({isActive}) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard />
            <span>Salle des Manettes (Dash)</span>
          </NavLink>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Stratégie & Transfert</div>
          <NavLink to="/import" className={({isActive}) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Upload />
            <span>IntraVeineuse (CSV)</span>
          </NavLink>
          <NavLink to="/reset" className={({isActive}) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Trash2 />
            <span>L'Armageddon (Reset)</span>
          </NavLink>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">Extérieur</div>
          <a href={routeSuperAdminBackoffice} target="_blank" rel="noopener noreferrer" className="sidebar-link">
            <ExternalLink />
            <span>Boutique Origine (PS)</span>
          </a>
        </div>
      </nav>

      {/* Le Sonar d'intégrité vitale généré par la ligne 15 */}
      <div className="sidebar-footer">
        <div className="sidebar-status">
          <div className={`status-dot ${moteurApiVerte ? '' : 'offline'}`}></div>
          <span>API Mère : {moteurApiVerte ? 'Ondes Régulières' : 'Encéphalogramme Plat'}</span>
        </div>
      </div>
    </aside>
  );
}
