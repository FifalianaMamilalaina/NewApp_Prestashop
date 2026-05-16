const fs = require('fs');

const FILE_PATH = "c:\\xampp\\htdocs\\prestashop_edition_classic_version_8.2.6\\NewApp\\src\\pages\\ImportPage.jsx";

let content = fs.readFileSync(FILE_PATH, 'utf-8');

// 1. Extraire les imports
const importMatch = content.match(/^(?:[\s\S]*?)export default function ImportPage\(\) \{/);
const imports = importMatch ? importMatch[0].replace('export default function ImportPage() {', '') : '';

// 2. Extraire les fonctions utilitaires
const utilsStart = "  // ===== FONCTIONS UTILITAIRES POUR L'API PRESTASHOP =====";
const runStart = "  // ===== FONCTION PRINCIPALE DE LANCEMENT =====";

const pUtilsStart = content.indexOf(utilsStart);
const pRunStart = content.indexOf(runStart);

const utilitaires = content.substring(pUtilsStart, pRunStart);

// Construction du nouveau fichier JSX
const newContent = `${imports}export default function ImportPage() {
  // ===== NOUVEAUX ÉTATS =====
  const [etape, setEtape] = useState(1);
  const [fichiersDetectes, setFichiersDetectes] = useState({
    produits: null,
    declinaisons: null,
    clients: null,
    imagesZip: null,
  });

  const [survolDragAndDrop, setSurvolDragAndDrop] = useState(false);
  const [enCoursDImport, setEnCoursDImport] = useState(false);
  const [etapeImportEnCours, setEtapeImportEnCours] = useState("");
  const [progressionImport, setProgressionImport] = useState({ current: 0, total: 0 });
  const [bilanOperation, setBilanOperation] = useState({ success: 0, errors: [] });
  const [historiqueJournaux, setHistoriqueJournaux] = useState([]);
  const referenceFichier = useRef(null);

  // ===== JOURNAL (pour afficher ce qui se passe en temps réel) =====
  const ajouterJournal = useCallback((message, type = "info") => {
    let heure = new Date().toLocaleTimeString("fr-FR");
    setHistoriqueJournaux((anciennes) => [ ...anciennes, { message, type, time: heure } ]);
  }, []);

  const traiterImagesZip = async (fichierZip) => {
    if (!fichierZip) return { success: 0, errors: [] };
    let nbSucces = 0;
    let listeErreurs = [];
    ajouterJournal("Ouverture du fichier ZIP : " + fichierZip.name, "info");

    try {
      let JSZip;
      try {
        let module = await import("jszip");
        JSZip = module.default;
      } catch (e) {
        let err = "Le package 'jszip' n'est pas installé.";
        ajouterJournal(err, "error");
        return { success: 0, errors: [err] };
      }

      let zip = await JSZip.loadAsync(fichierZip);
      let fichiersImages = [];

      zip.forEach((cheminFichier, entree) => {
        if (entree.dir) return;
        if (cheminFichier.includes("__MACOSX") || cheminFichier.includes(".DS_Store")) return;
        let nomMinuscule = cheminFichier.toLowerCase();
        if (nomMinuscule.match(/\\.(jpg|jpeg|png|gif|webp)$/)) {
          fichiersImages.push(entree);
        }
      });

      ajouterJournal(fichiersImages.length + " image(s) trouvée(s) dans le ZIP", "info");
      setProgressionImport({ current: 0, total: fichiersImages.length });

      for (let i = 0; i < fichiersImages.length; i++) {
        let entreeImage = fichiersImages[i];
        let nomFichier = entreeImage.name.split("/").pop();
        let nomSansExtension = nomFichier.replace(/\\.[^.]+$/, "");

        try {
          let reponse = await requeteGet("products", null, "filter[reference]=" + encodeURIComponent(nomSansExtension) + "&display=[id]");
          let noeudProduit = reponse.documentElement.querySelector("product");

          if (!noeudProduit) {
            ajouterJournal('⚠️ Pas de produit pour réf "' + nomSansExtension + '"', "warning");
            listeErreurs.push('Pas de produit pour réf "' + nomSansExtension + '"');
            setProgressionImport({ current: i + 1, total: fichiersImages.length });
            continue;
          }

          let idProduit = noeudProduit.querySelector("id")?.textContent || noeudProduit.getAttribute("id");
          let contenuImage = await entreeImage.async("blob");
          await requetePostImage(idProduit, contenuImage, nomFichier);
          ajouterJournal("✅ Image " + nomFichier + " uploadée", "success");
          nbSucces++;
        } catch (erreur) {
          ajouterJournal("❌ Erreur image " + nomFichier + " : " + erreur.message, "error");
          listeErreurs.push("Erreur image " + nomFichier + " : " + erreur.message);
        }
        setProgressionImport({ current: i + 1, total: fichiersImages.length });
      }

      ajouterJournal("Upload ZIP terminé !", "success");
    } catch (erreur) {
      ajouterJournal("Erreur décompression ZIP: " + erreur.message, "error");
      listeErreurs.push("Erreur décompression ZIP: " + erreur.message);
    }
    return { success: nbSucces, errors: listeErreurs };
  };

  const gererFichiersMultiples = async (fichiers) => {
    if (!fichiers || fichiers.length === 0) return;

    let nvDetectes = { ...fichiersDetectes };
    let hasNewValidFiles = false;

    for (let i = 0; i < fichiers.length; i++) {
      let f = fichiers[i];
      let nomFormatte = f.name.toLowerCase();

      if (nomFormatte.endsWith(".zip")) {
        nvDetectes.imagesZip = f;
        ajouterJournal("Fichier ZIP détecté : " + f.name, "success");
        hasNewValidFiles = true;
      } else if (nomFormatte.endsWith(".csv")) {
        try {
          let resultatAnalyse = await analyserFichierCsv(f);
          let typeDetecte = detecterTypeFichier(resultatAnalyse.enTetes);

          if (typeDetecte === "produits") {
            nvDetectes.produits = { fichier: f, donnees: resultatAnalyse };
            ajouterJournal("Fichier Produits reconnu : " + f.name, "success");
            hasNewValidFiles = true;
          } else if (typeDetecte === "declinaisons") {
            nvDetectes.declinaisons = { fichier: f, donnees: resultatAnalyse };
            ajouterJournal("Fichier Déclinaisons reconnu : " + f.name, "success");
            hasNewValidFiles = true;
          } else if (typeDetecte === "clients") {
            nvDetectes.clients = { fichier: f, donnees: resultatAnalyse };
            ajouterJournal("Fichier Clients/Commandes reconnu : " + f.name, "success");
            hasNewValidFiles = true;
          } else {
             ajouterJournal("Format CSV non supporté pour : " + f.name, "warning");
          }
        } catch (erreur) {
          ajouterJournal("Erreur lecture " + f.name + " : " + erreur.message, "error");
        }
      }
    }

    setFichiersDetectes(nvDetectes);
    if (hasNewValidFiles) {
       setEtape(2); // On passe a la verification systematiquement
    }
  };

  const gererDepotFichier = (evenement) => {
    evenement.preventDefault();
    setSurvolDragAndDrop(false);
    gererFichiersMultiples(evenement.dataTransfer.files);
  };
  const gererSurvolFichier = (evenement) => {
    evenement.preventDefault();
    setSurvolDragAndDrop(true);
  };

  const importerProduits = async (donneesParsee) => {
    ajouterJournal("Début de la transformation des produits...", "info");
    let lignesTransformees = await transformerProduits(donneesParsee.lignes, ajouterJournal);
    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });
    let nbSucces = 0; let listeErreurs = [];

    for (let i = 0; i < lignesTransformees.length; i++) {
        let produit = lignesTransformees[i];
        try {
            produit.active = produit.active || 1;
            produit.available_for_order = produit.available_for_order || 1;
            produit.show_price = produit.show_price || 1;
            produit.visibility = produit.visibility || "both";
            produit.state = 1;
            produit.indexed = 1;
            if (!produit.date_add) {
                let maintenant = new Date();
                let pad = (n) => String(n).padStart(2, "0");
                produit.date_add = maintenant.getFullYear() + "-" + pad(maintenant.getMonth() + 1) + "-" + pad(maintenant.getDate()) + " " + pad(maintenant.getHours()) + ":" + pad(maintenant.getMinutes()) + ":" + pad(maintenant.getSeconds());
            }
            if (!produit.id_category_default) produit.id_category_default = 2;
            let idCat = String(produit.id_category_default);
            produit.associations_xml = \`  <associations>
                <categories>
                <category><id>\${idCat}</id></category>
                </categories>
            </associations>\`;
            if (produit.name && !produit.link_rewrite) {
                produit.link_rewrite = produit.name.toLowerCase().replace(/[àáâãäå]/g, "a").replace(/[èéêë]/g, "e").replace(/[ìíîï]/g, "i").replace(/[òóôõö]/g, "o").replace(/[ùúûü]/g, "u").replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
            }
            let champsLangue = obtenirChampsLangue("products");
            let xmlProduit = construireXmlRessource("product", produit, { champsLangue: champsLangue });
            let reponse = await requetePost("products", xmlProduit);
            let idProduitCree = reponse.documentElement.querySelector("product > id");
            if (idProduitCree) {
                ajouterJournal("Produit créé avec ID " + idProduitCree.textContent, "success");
            }
            nbSucces++;
        } catch (erreur) {
            listeErreurs.push("Ligne " + (i + 1) + ": " + erreur.message);
            ajouterJournal("Erreur ligne " + (i + 1) + ": " + erreur.message, "error");
        }
        setProgressionImport({ current: i + 1, total: total });
    }
    return { success: nbSucces, errors: listeErreurs };
  };

  const importerDeclinaisons = async (donneesParsee) => {
    ajouterJournal("Import des déclinaisons (mise a jour du stock)...", "info");
    let lignesTransformees = await transformerDeclinaisons(donneesParsee.lignes, ajouterJournal);
    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });
    let nbSucces = 0; let listeErreurs = [];

    for (let i = 0; i < lignesTransformees.length; i++) {
      let ligne = lignesTransformees[i];
      try {
        let idProduit = await trouverProduitParReference(ligne.reference);
        if (!idProduit) throw new Error('Produit ref "' + ligne.reference + '" non trouve');
        if (ligne.stock > 0) await mettreAJourStockProduit(idProduit, ligne.stock);
        ajouterJournal('Ref "' + ligne.reference + '" : stock mis a jour (' + ligne.stock + " unites)", "success");
        nbSucces++;
      } catch (erreur) {
        listeErreurs.push("Ligne " + (i + 1) + ": " + erreur.message);
        ajouterJournal("Erreur ligne " + (i + 1) + ": " + erreur.message, "error");
      }
      setProgressionImport({ current: i + 1, total: total });
    }
    return { success: nbSucces, errors: listeErreurs };
  };

  const importerClientsCommandes = async (donneesParsee) => {
    ajouterJournal("Début du traitement des clients et commandes...", "info");
    let lignesTransformees = await transformerClientsCommandes(donneesParsee.lignes, ajouterJournal);
    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });
    let nbSucces = 0; let listeErreurs = [];
    let cacheClients = {};

    for (let i = 0; i < lignesTransformees.length; i++) {
      let ligne = lignesTransformees[i];
      try {
        let idClient;
        if (cacheClients[ligne.email]) {
          idClient = cacheClients[ligne.email];
          ajouterJournal('Client "' + ligne.nom + '" déjà existant (ID ' + idClient + ")", "info");
        } else {
          idClient = await trouverOuCreerClient(ligne);
          cacheClients[ligne.email] = idClient;
        }
        let idAdresse = await creerAdresse(idClient, ligne);
        let idPanier = await creerPanier(idClient, idAdresse, ligne);
        await creerCommande(idClient, idAdresse, idPanier, ligne);
        nbSucces++;
        ajouterJournal('Commande pour "' + ligne.nom + '" créée avec succès !', "success");
      } catch (erreur) {
        listeErreurs.push("Ligne " + (i + 1) + ": " + erreur.message);
        ajouterJournal("Erreur ligne " + (i + 1) + ": " + erreur.message, "error");
      }
      setProgressionImport({ current: i + 1, total: total });
    }
    return { success: nbSucces, errors: listeErreurs };
  };

${utilitaires}

  const demarrerImportation = async () => {
    if (!fichiersDetectes.produits && !fichiersDetectes.declinaisons && !fichiersDetectes.clients && !fichiersDetectes.imagesZip) return;

    setEtape(3);
    setEnCoursDImport(true);
    setBilanOperation({ success: 0, errors: [] });
    viderCaches();

    let bilanGlobal = { success: 0, errors: [] };

    if (fichiersDetectes.produits) {
      setEtapeImportEnCours("Import des Produits...");
      let resProduits = await importerProduits(fichiersDetectes.produits.donnees);
      bilanGlobal.success += resProduits.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...resProduits.errors];
    }
    if (fichiersDetectes.declinaisons) {
      setEtapeImportEnCours("Import des Déclinaisons...");
      let resDecl = await importerDeclinaisons(fichiersDetectes.declinaisons.donnees);
      bilanGlobal.success += resDecl.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...resDecl.errors];
    }
    if (fichiersDetectes.imagesZip) {
      setEtapeImportEnCours("Upload des Images...");
      let resZip = await traiterImagesZip(fichiersDetectes.imagesZip);
      bilanGlobal.success += resZip.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...resZip.errors];
    }
    if (fichiersDetectes.clients) {
      setEtapeImportEnCours("Import des Clients & Commandes...");
      let resClients = await importerClientsCommandes(fichiersDetectes.clients.donnees);
      bilanGlobal.success += resClients.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...resClients.errors];
    }

    setEnCoursDImport(false);
    setEtapeImportEnCours("Terminé !");
    setEtape(4);
    setBilanOperation(bilanGlobal);
    ajouterJournal(
      "Import global terminé : " + bilanGlobal.success + " réussites, " + bilanGlobal.errors.length + " erreurs",
      bilanGlobal.success > 0 ? "success" : "error"
    );
  };

  const reinitialiserTout = () => {
    setEtape(1);
    setFichiersDetectes({ produits: null, declinaisons: null, clients: null, imagesZip: null });
    setProgressionImport({ current: 0, total: 0 });
    setBilanOperation({ success: 0, errors: [] });
    setHistoriqueJournaux([]);
  };

  let etapesAffichage = [
    { num: 1, texte: "Fichiers" },
    { num: 2, texte: "Vérification" },
    { num: 3, texte: "Import" },
    { num: 4, texte: "Bilan" },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Import Multiple vers PrestaShop</h2>
        <p>Sélectionnez et importez vos 4 fichiers en un clic. L'ordre logique d'import (Produits → Déclinaisons → Images → Clients) sera respecté.</p>
      </div>

      <div className="steps-indicator">
        {etapesAffichage.map((uneEtape, index) => (
          <div key={uneEtape.num} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className={\`step-item \${etape === uneEtape.num ? "active" : ""} \${etape > uneEtape.num ? "completed" : ""}\`}>
              {etape > uneEtape.num ? <Check size={14} /> : uneEtape.num}
              <span>{uneEtape.texte}</span>
            </div>
            {index < etapesAffichage.length - 1 && (
              <div className={\`step-connector \${etape > uneEtape.num ? "completed" : ""}\`}></div>
            )}
          </div>
        ))}
      </div>

      {etape === 1 && (
        <>
          <div
            className={\`drop-zone \${survolDragAndDrop ? "drag-over" : ""}\`}
            onDrop={gererDepotFichier}
            onDragOver={gererSurvolFichier}
            onDragLeave={() => setSurvolDragAndDrop(false)}
            onClick={() => referenceFichier.current?.click()}
          >
            <div className="drop-zone-icon">
              <FileSpreadsheet size={48} style={{ opacity: 0.4 }} />
            </div>
            <h3>Déposez vos fichiers ici (jusqu'à 4 : 3 CSV et 1 ZIP)</h3>
            <p>ou cliquez pour les sélectionner en bloc. Ils seront triés automatiquement.</p>
            <input
              ref={referenceFichier}
              type="file"
              accept=".csv,.zip"
              multiple
              style={{ display: "none" }}
              onChange={(e) => gererFichiersMultiples(e.target.files)}
            />
          </div>

          {historiqueJournaux.length > 0 && (
            <div style={{ marginTop: "var(--space-md)" }}>
              <div className="log-console">
                {historiqueJournaux.map((log, index) => (
                  <div key={index} className={\`log-entry \${log.type}\`}>
                    <span className="log-time">[{log.time}]</span>
                    {log.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {etape === 2 && (
        <>
          <div className="card" style={{ marginBottom: "var(--space-lg)" }}>
            <h3 className="section-title">Fichiers reconnus</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {fichiersDetectes.produits && <div className="file-info"><FileSpreadsheet size={20} /> Produits : {fichiersDetectes.produits.fichier.name} ({fichiersDetectes.produits.donnees.nombreLignes} lignes)</div>}
              {fichiersDetectes.declinaisons && <div className="file-info"><FileSpreadsheet size={20} /> Déclinaisons : {fichiersDetectes.declinaisons.fichier.name} ({fichiersDetectes.declinaisons.donnees.nombreLignes} lignes)</div>}
              {fichiersDetectes.imagesZip && <div className="file-info"><Upload size={20} /> Images (ZIP) : {fichiersDetectes.imagesZip.name}</div>}
              {fichiersDetectes.clients && <div className="file-info"><FileSpreadsheet size={20} /> Clients & Commandes : {fichiersDetectes.clients.fichier.name} ({fichiersDetectes.clients.donnees.nombreLignes} lignes)</div>}
              
              {(!fichiersDetectes.produits && !fichiersDetectes.declinaisons && !fichiersDetectes.imagesZip && !fichiersDetectes.clients) && (
                  <div style={{color: "var(--accent-warning)"}}>Aucun fichier n'a été reconnu.</div>
              )}
            </div>
            
            <div style={{ display: "flex", gap: "var(--space-md)", justifyContent: "flex-end", marginTop: 20 }}>
              <button className="btn btn-ghost" onClick={reinitialiserTout}>Annuler</button>
              <button className="btn btn-primary btn-lg" onClick={demarrerImportation}>Lancer l'import groupé</button>
            </div>
          </div>
        </>
      )}

      {(etape === 3 || etape === 4) && (
        <>
          <div className="card" style={{ marginBottom: "var(--space-lg)" }}>
            <h3 className="section-title">
              {enCoursDImport ? "Import en cours... " + etapeImportEnCours : "Import terminé !"}
            </h3>

            <div className="progress-bar-wrapper">
              <div
                className="progress-bar"
                style={{
                  width: progressionImport.total > 0 ? (progressionImport.current / progressionImport.total) * 100 + "%" : "0%",
                  background: etape === 4 && bilanOperation.errors.length > 0 ? "linear-gradient(90deg, var(--accent-warning), var(--accent-danger))" : undefined,
                }}
              ></div>
            </div>
            <div className="progress-text">
              {progressionImport.current} / {progressionImport.total} éléments traités
            </div>

            {etape === 4 && (
              <div style={{ display: "flex", gap: "var(--space-lg)", marginTop: "var(--space-lg)", padding: "var(--space-md)", background: "var(--bg-secondary)", borderRadius: "var(--radius-md)" }}>
                <div style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "var(--accent-success)" }}>{bilanOperation.success}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Réussite(s) globale(s)</div>
                </div>
                <div style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "var(--accent-danger)" }}>{bilanOperation.errors.length}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Erreur(s) globale(s)</div>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="section-title">Journal d'import complet</h3>
            <div className="log-console">
              {historiqueJournaux.map((log, index) => (
                <div key={index} className={\`log-entry \${log.type}\`}>
                  <span className="log-time">[{log.time}]</span> {log.message}
                </div>
              ))}
            </div>
          </div>

          {etape === 4 && (
            <div style={{ marginTop: "var(--space-lg)", textAlign: "center" }}>
              <button className="btn btn-primary btn-lg" onClick={reinitialiserTout}>Nouvel import</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
\`;

fs.writeFileSync(FILE_PATH, newContent);
console.log("ImportPage.jsx réécrit avec succès.");
