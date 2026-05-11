/**
 * Composant Fixe Supérieur (Header)
 * 
 * Simple ruban graphique s'adaptant au chemin utilisé sur React Router
 * pour annoncer esthétiquement à l'utilisateur où il se trouve, et rappeler
 * la version en dur sur le côté.
 */
import { useLocation } from 'react-router-dom';

// Notre dictionnaire de transcription : Route Technique -> Langage Civil
const carteTitreDePage = {
  '/': 'Centre de Commandement Tactique',
  '/import': 'Pont d\'Assimilation de Données',
  '/reset': 'Panneau de Purge Définitive',
};

export default function Header() {
  /** Récupération du crochet React gérant l'adresse URL du navigateur */
  const localisationActuelle = useLocation();
  const nomAcquis = carteTitreDePage[localisationActuelle.pathname] || 'Passerelle Inconnue';

  return (
    <header className="app-header">
      <h1 className="header-title">{nomAcquis}</h1>
      
      {/* Insignes d'états affichés à pure vocation stylistique */}
      <div className="header-actions">
        <span className="header-badge">
          PrestaShop Système (v8.2.6)
        </span>
        <span className="header-badge" style={{ 
          background: 'rgba(0, 184, 148, 0.1)', 
          color: 'var(--accent-success)',
          borderColor: 'rgba(0, 184, 148, 0.3)' 
        }}>
          Flux Strict XML
        </span>
      </div>
    </header>
  );
}
