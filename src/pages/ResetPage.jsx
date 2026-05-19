/**
 * Page de Réinitialisation Maximale
 *
 * Cette page sert d'outil d'administration extrême pour vider entièrement les tables de la base
 * de données de PrestaShop via l'API. Elle demande toujours une double vérification.
 */
import { useState, useEffect, useCallback } from "react";
import { Trash2, AlertTriangle, Check, X } from "lucide-react";

// Import de nos modules récemment traduits en français
import {
  RESSOURCES_PS,
  apiRecupererTousLesIds,
  requeteDelete,
  apiCompterItems,
} from "../services/prestashopApi";

// Filtre défensif : On empêche formellement de supprimer par erreur les langues, les devises, et les taxes,
// sans quoi PrestaShop risque la corruption fatale et ne pourra plus booter correctement.
const RESSOURCES_REINITIALISABLES = RESSOURCES_PS.filter(
  (r) =>
    ![
      "languages",
      "currencies",
      "zones",
      "countries",
      "states",
      "taxes",
      "tax_rules",
      "tax_rule_groups",
      "order_states",
      "stock_availables",
      "order_details",
      "order_histories",
    ].includes(r.key),
);

export default function ResetPage() {
  /**
   * HOOKS D'ETATS (Modificateurs d'interaction visuelle)
   */
  const [elementsSelectionnes, setElementsSelectionnes] = useState([]);
  const [comptageRessources, setComptageRessources] = useState({});
  const [chargementEnCours, setChargementEnCours] = useState(true);
  const [affichageConfirmation, setAffichageConfirmation] = useState(false);
  const [caseCocheeSecurite, setCaseCocheeSecurite] = useState(false);
  const [purgeAcive, setPurgeAcive] = useState(false);
  const [suiviProgression, setSuiviProgression] = useState({
    current: 0,
    total: 0,
    resource: "",
  });
  const [journaux, setJournaux] = useState([]);

  /** Enregistreur asynchrone des actions en console HTML */
  const ajouterUnJournal = useCallback((message, type = "info") => {
    const temps = new Date().toLocaleTimeString("fr-FR");
    setJournaux((anciens) => [...anciens, { message, type, time: temps }]);
  }, []);

  // Déclenché automatiquement au chargement initial de la page (Component Mount)
  // Vise à récupérer le nombre d'éléments pour chaque table autorisée.
  useEffect(() => {
    let interceptionAnnulation = false; // Sécurité si l'utilisateur quitte la page pendant la requête
    setChargementEnCours(true);

    // On lance toutes les requêtes de comptage en parallèle pour un gain de temps massif
    Promise.all(
      RESSOURCES_REINITIALISABLES.map(async (ressource) => {
        const nombreTrouve = await apiCompterItems(ressource.key);
        return { key: ressource.key, count: nombreTrouve };
      }),
    ).then((resultatsVrac) => {
      if (interceptionAnnulation) return;

      const dictionnaireDeComptes = {};
      resultatsVrac.forEach(({ key, count }) => {
        dictionnaireDeComptes[key] = count;
      });
      setComptageRessources(dictionnaireDeComptes);
      setChargementEnCours(false);
    });

    return () => {
      interceptionAnnulation = true;
    };
  }, []);

  /** Coche ou décoche une ressource dans le tableau cliquable */
  const basculerRessource = (clef) => {
    setElementsSelectionnes((listeAvant) =>
      listeAvant.includes(clef)
        ? listeAvant.filter((k) => k !== clef)
        : [...listeAvant, clef],
    );
  };

  /** Bouton maître : Sélection de l'intégralité du site */
  const toutSelectionner = () => {
    if (elementsSelectionnes.length === RESSOURCES_REINITIALISABLES.length) {
      setElementsSelectionnes([]);
    } else {
      setElementsSelectionnes(RESSOURCES_REINITIALISABLES.map((r) => r.key));
    }
  };

  // Calcule dynamiquement le nombre total de lignes SQL qui vont potentiellement exploser
  const sommeTotaleAEffacer = elementsSelectionnes.reduce(
    (total, cle) => total + (comptageRessources[cle] || 0),
    0,
  );

  // ━━━ CŒUR DE LA SUPPRESSION (L'Annihilateur) ━━━
  const executerReinitialisationGlobale = async () => {
    setAffichageConfirmation(false);
    setPurgeAcive(true);
    setJournaux([]);
    ajouterUnJournal("Debut de la suppression...", "info");

    let quantiteAtomiseeActuelle = 0;
    const quantiteGlogableCible = sommeTotaleAEffacer;

    // Itération sur chaque bloc de données coché (ex: 'products', puis 'categories')
    for (const nomRessourceSQL of elementsSelectionnes) {
      const ressourceOfficielle = RESSOURCES_REINITIALISABLES.find(
        (r) => r.key === nomRessourceSQL,
      );
      ajouterUnJournal(`Traitement de ${ressourceOfficielle.label}...`, "info");

      let identifiantsVulnerables;
      try {
        // Appelle notre fonction traduit pour siphonner la liste entière des IDs
        identifiantsVulnerables = await apiRecupererTousLesIds(nomRessourceSQL);
      } catch (erreurFatale) {
        ajouterUnJournal(
          `Impossible de lire les IDs de ${ressourceOfficielle.label}: ${erreurFatale.message}`,
          "error",
        );
        continue;
      }

      if (identifiantsVulnerables.length === 0) {
        ajouterUnJournal(
          `${ressourceOfficielle.label} : rien a supprimer.`,
          "info",
        );
        continue;
      }

      ajouterUnJournal(
        `${identifiantsVulnerables.length} elements trouves dans ${ressourceOfficielle.label}`,
        "info",
      );

      // Pour l'API de base Prestashop (qui n'a pas de requête "Truncate Table" ou de vidage massif)
      // On boucle impitoyablement ID par ID pour faire des appels DELETE ciblés.
      for (let i = 0; i < identifiantsVulnerables.length; i++) {
        let idCible = identifiantsVulnerables[i];
        
        // SECURITE CRITIQUE : Ne JAMAIS supprimer les catégories Racine (1) et Accueil (2)
        if (nomRessourceSQL === 'categories' && (idCible === '1' || idCible === '2' || idCible === 1 || idCible === 2)) {
          quantiteAtomiseeActuelle++;
          continue;
        }

        try {
          await requeteDelete(nomRessourceSQL, idCible);
          ajouterUnJournal(
            `${ressourceOfficielle.label} #${idCible} supprime`,
            "success",
          );
        } catch (erreurUnitaire) {
          ajouterUnJournal(
            `${ressourceOfficielle.label} #${idCible} erreur : ${erreurUnitaire.message}`,
            "error",
          );
        }
        // Maj de la barre de destruction
        quantiteAtomiseeActuelle++;
        setSuiviProgression({
          current: quantiteAtomiseeActuelle,
          total: quantiteGlogableCible,
          resource: ressourceOfficielle.label,
        });
      }
    }

    ajouterUnJournal("Suppression terminee.", "success");
    setPurgeAcive(false);

    // Recharge automatique des statistiques du tableau bordées des ruines
    const statistiquesRafraichies = {};
    for (const ressourceFinale of RESSOURCES_REINITIALISABLES) {
      statistiquesRafraichies[ressourceFinale.key] = await apiCompterItems(
        ressourceFinale.key,
      );
    }
    setComptageRessources(statistiquesRafraichies);
    setElementsSelectionnes([]);
  };

  /** RENDU INTERFACE GRAPHIQUE */
  return (
    <div>
      <div className="page-header">
        <h2>Reinitialiser les donnees</h2>
        <p>
          Cochez les tables a vider puis cliquez sur Supprimer. Cette action est
          definitive.
        </p>
      </div>

      {!purgeAcive && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "var(--space-lg)",
            }}
          >
            <button className="btn btn-ghost btn-sm" onClick={toutSelectionner}>
              {elementsSelectionnes.length ===
              RESSOURCES_REINITIALISABLES.length
                ? "Tout deselectionner"
                : "Tout selectionner"}
            </button>
            {elementsSelectionnes.length > 0 && (
              <span
                style={{
                  fontSize: 13,
                  color: "var(--accent-danger)",
                  fontWeight: 600,
                }}
              >
                {elementsSelectionnes.length} table(s) selectionnee(s) -{" "}
                {sommeTotaleAEffacer} element(s) a supprimer
              </span>
            )}
          </div>

          <div
            className="resource-grid"
            style={{ marginBottom: "var(--space-xl)" }}
          >
            {RESSOURCES_REINITIALISABLES.map((uneRessource) => (
              <div
                key={uneRessource.key}
                className={`resource-item ${elementsSelectionnes.includes(uneRessource.key) ? "selected" : ""}`}
                onClick={() => basculerRessource(uneRessource.key)}
              >
                <div className="resource-check">
                  {elementsSelectionnes.includes(uneRessource.key) && (
                    <Check size={12} />
                  )}
                </div>
                <div className="resource-info">
                  <div className="resource-name">{uneRessource.label}</div>
                  <div className="resource-count">
                    {chargementEnCours ? (
                      <span
                        className="spinner"
                        style={{ width: 12, height: 12 }}
                      ></span>
                    ) : (
                      `${comptageRessources[uneRessource.key] || 0} element(s)`
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center" }}>
            <button
              className="btn btn-danger btn-lg"
              disabled={elementsSelectionnes.length === 0}
              onClick={() => {
                setAffichageConfirmation(true);
                setCaseCocheeSecurite(false);
              }}
            >
              <Trash2 size={18} />
              Supprimer ({sommeTotaleAEffacer} elements)
            </button>
          </div>
        </>
      )}

      {/* Barre de progression manipulée */}
      {purgeAcive && (
        <div className="card" style={{ marginBottom: "var(--space-lg)" }}>
          <h3 className="section-title">
            Suppression en cours : {suiviProgression.resource}
          </h3>
          <div className="progress-bar-wrapper">
            <div
              className="progress-bar"
              style={{
                width:
                  suiviProgression.total > 0
                    ? `${(suiviProgression.current / suiviProgression.total) * 100}%`
                    : "0%",
                background:
                  "linear-gradient(90deg, var(--accent-danger), #d63031)",
              }}
            ></div>
          </div>
          <div className="progress-text">
            {suiviProgression.current} supprimes sur {suiviProgression.total}
          </div>
        </div>
      )}

      {journaux.length > 0 && (
        <div className="card">
          <h3 className="section-title">Journal</h3>
          <div className="log-console">
            {journaux.map((piste, indexUnique) => (
              <div key={indexUnique} className={`log-entry ${piste.type}`}>
                <span className="log-time">[HR {piste.time}]</span>
                {piste.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {affichageConfirmation && (
        <div
          className="confirm-overlay"
          onClick={() => setAffichageConfirmation(false)}
        >
          <div
            className="confirm-dialog"
            onClick={(blocageSouri) => blocageSouri.stopPropagation()}
          >
            <div className="confirm-icon">
              <AlertTriangle />
            </div>
            <h3>Confirmer la suppression</h3>
            <p>
              Vous allez supprimer{" "}
              <strong>{sommeTotaleAEffacer} elements</strong> dans{" "}
              <strong>{elementsSelectionnes.length} table(s)</strong>.
              <br />
              Cette action est irreversible.
            </p>
            <label className="confirm-checkbox">
              <input
                type="checkbox"
                checked={caseCocheeSecurite}
                onChange={(evenementCheck) =>
                  setCaseCocheeSecurite(evenementCheck.target.checked)
                }
              />
              <span>Je comprends que cette suppression est definitive.</span>
            </label>
            <div className="confirm-actions">
              <button
                className="btn btn-ghost"
                onClick={() => setAffichageConfirmation(false)}
              >
                Annuler
              </button>
              <button
                className="btn btn-danger"
                disabled={!caseCocheeSecurite}
                onClick={executerReinitialisationGlobale}
              >
                Confirmer la suppression
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
