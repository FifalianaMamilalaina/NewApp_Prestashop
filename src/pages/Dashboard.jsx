/**
 * Panneau d'Analyse Principal (Dashboard)
 * 
 * Cette page sert de point d'entrée pour l'application et offre 
 * une vision aérienne rapide du volume de données vitales présentes en base SQL.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Trash2, ArrowRight, Package, Users, ShoppingCart, FolderOpen } from 'lucide-react';

// Fonction comptable importée depuis notre module d'API traduit
import { apiCompterItems } from '../services/prestashopApi';

export default function Dashboard() {
  /**
   * État Local (Hook) archivant les scores de la base de données.
   * Nous initions un marqueur "En Attente" de façon élégante.
   */
  const [statistiquesGlobales, setStatistiquesGlobales] = useState({
    products: { volume_compte: '—', estEnChargement: true },
    customers: { volume_compte: '—', estEnChargement: true },
    orders: { volume_compte: '—', estEnChargement: true },
    categories: { volume_compte: '—', estEnChargement: true },
  });

  /**
   * Effet de Cycle de Vie.
   * S'active une seule et unique fois lors du montage premier de la page sur l'écran.
   * Il distribue de manière parallèle des requêtes pour compter simultanément toutes les cibles.
   */
  useEffect(() => {
    const listeViseeSQL = ['products', 'customers', 'orders', 'categories'];
    
    listeViseeSQL.forEach(async (ressourceCible) => {
      try {
        const compteChiffre = await apiCompterItems(ressourceCible); // Ordre de mission !
        setStatistiquesGlobales(vieillesStats => ({
          ...vieillesStats,
          [ressourceCible]: { volume_compte: compteChiffre, estEnChargement: false } // Update triomphante
        }));
      } catch {
        setStatistiquesGlobales(vieillesStats => ({
          ...vieillesStats,
          [ressourceCible]: { volume_compte: 'Indisponible', estEnChargement: false } // Echec des capteurs
        }));
      }
    });
  }, []); // <-- Le tableau vide précise : Ne lance ça qu'au démarrage !

  /** Nomenclature des interfaces cartographiées affichées en tuiles (Cards) */
  const tuilesVisuellesDeStatistiques = [
    { clefSource: 'products', nomVisuel: 'Inventaire de Produits', iconeSource: <Package />, styleColorimetrique: 'purple' },
    { clefSource: 'customers', nomVisuel: 'Base Clients', iconeSource: <Users />, styleColorimetrique: 'green' },
    { clefSource: 'orders', nomVisuel: 'C.A Commandes', iconeSource: <ShoppingCart />, styleColorimetrique: 'orange' },
    { clefSource: 'categories', nomVisuel: 'Arborescences', iconeSource: <FolderOpen />, styleColorimetrique: 'blue' },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Centre de Commandement (Dashboard)</h2>
        <p>Vision satellitaire des compartiments vivants de votre base de données PrestaShop</p>
      </div>

      {/* Grille analytique des métriques (Stat Grid) */}
      <div className="stat-grid">
        {tuilesVisuellesDeStatistiques.map(({ clefSource, nomVisuel, iconeSource, styleColorimetrique }) => (
          <div className="card" key={clefSource}>
            <div className="card-header">
              <div>
                <div className="card-value">
                  {statistiquesGlobales[clefSource].estEnChargement ? (
                    <span className="spinner" style={{ width: 24, height: 24 }}></span>
                  ) : (
                    statistiquesGlobales[clefSource].volume_compte
                  )}
                </div>
                <div className="card-label">{nomVisuel}</div>
              </div>
              <div className={`card-icon ${styleColorimetrique}`}>
                {iconeSource}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pontons d'Actions Directionnelles */}
      <h3 className="section-title">Lignes d'Opérations Majeures</h3>
      <div className="action-grid">
        <Link to="/import" className="action-card">
          <div className="action-card-icon" style={{ background: 'rgba(108, 92, 231, 0.15)' }}>
            <Upload style={{ color: 'var(--accent-primary)' }} />
          </div>
          <h3>Tunnel d'Assimilation CSV</h3>
          <p>
            Engager une injection de masse depuis un classeur CSV normé.
            Transcription structurelle automatisée et liaison asynchrone sécurisée au socle PrestaShop.
          </p>
          <span className="action-arrow">→</span>
        </Link>

        <Link to="/reset" className="action-card">
          <div className="action-card-icon" style={{ background: 'rgba(225, 112, 85, 0.15)' }}>
            <Trash2 style={{ color: 'var(--accent-danger)' }} />
          </div>
          <h3>Protocole de Purge (Reset)</h3>
          <p>
            Provoquer la destruction intentionnelle des entrailles de votre fondation.
            Oblige à passer un protocole manuel de sécurité à double assurance.
          </p>
          <span className="action-arrow">→</span>
        </Link>
      </div>
    </div>
  );
}
