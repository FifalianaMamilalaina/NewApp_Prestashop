/**
 * Page Principale : Importation CSV et ZIP (Multi-fichiers)
 *
 * Cette page permet d'importer plusieurs fichiers vers PrestaShop en une fois.
 * Elle détecte automatiquement le type de fichier (produits, déclinaisons, clients, images)
 * et exécute les imports séquentiellement.
 */
import { useState, useRef, useCallback } from "react";
import { Upload, FileSpreadsheet, Check, X } from "lucide-react";

// Nos services
import {
  analyserFichierCsv,
  CORRESPONDANCES_SUGGEREES,
} from "../services/csvParser";
import {
  construireXmlRessource,
  obtenirRessourceSinguliere,
  obtenirChampsLangue,
} from "../services/xmlBuilder";
import {
  requetePost,
  requeteGet,
  requetePut,
  requetePostImage,
} from "../services/prestashopApi";
import {
  detecterTypeFichier,
  transformerProduits,
  transformerDeclinaisons,
  transformerClientsCommandes,
  viderCaches,
  convertirVirguleEnPoint,
  calculerPrixHT,
  extraireTauxTaxe,
  trouverOuCreerCategorie,
  trouverGroupeTaxe,
} from "../services/dataTransformer";

export default function ImportPage() {
  // ===== NOUVEAUX ÉTATS (Multi-Fichiers) =====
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
  const [progressionImport, setProgressionImport] = useState({
    current: 0,
    total: 0,
  });
  const [bilanOperation, setBilanOperation] = useState({
    success: 0,
    errors: [],
  });
  const [historiqueJournaux, setHistoriqueJournaux] = useState([]);
  const referenceFichier = useRef(null);

  // ===== JOURNAL =====
  const ajouterJournal = useCallback((message, type = "info") => {
    let heure = new Date().toLocaleTimeString("fr-FR");
    setHistoriqueJournaux((anciennes) => [
      ...anciennes,
      { message, type, time: heure },
    ]);
  }, []);

  // ===== UPLOAD ZIP D'IMAGES =====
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
        let err =
          'Le package "jszip" n\'est pas installé. Lancez : npm install jszip';
        ajouterJournal(err, "error");
        return { success: 0, errors: [err] };
      }

      let zip = await JSZip.loadAsync(fichierZip);
      let fichiersImages = [];

      zip.forEach((cheminFichier, entree) => {
        if (entree.dir) return;

        if (
          cheminFichier.includes("__MACOSX") ||
          cheminFichier.includes(".DS_Store")
        )
          return;

        let nomMinuscule = cheminFichier.toLowerCase();
        if (
          nomMinuscule.endsWith(".jpg") ||
          nomMinuscule.endsWith(".jpeg") ||
          nomMinuscule.endsWith(".png") ||
          nomMinuscule.endsWith(".gif") ||
          nomMinuscule.endsWith(".webp")
        ) {
          fichiersImages.push(entree);
        }
      });

      ajouterJournal(
        fichiersImages.length + " image(s) trouvée(s) dans le ZIP",
        "info",
      );
      setProgressionImport({ current: 0, total: fichiersImages.length });

      for (let i = 0; i < fichiersImages.length; i++) {
        let entreeImage = fichiersImages[i];
        let nomFichier = entreeImage.name.split("/").pop();
        let nomSansExtension = nomFichier.replace(/\.[^.]+$/, "");

        try {
          let reponse = await requeteGet(
            "products",
            null,
            "filter[reference]=" +
              encodeURIComponent(nomSansExtension) +
              "&display=[id]",
          );
          let noeudProduit = reponse.documentElement.querySelector("product");

          if (!noeudProduit) {
            let warnMsg =
              'Pas de produit pour réf "' + nomSansExtension + '" - image ignorée';
            ajouterJournal("⚠️ " + warnMsg, "warning");
            listeErreurs.push(warnMsg);
            setProgressionImport({ current: i + 1, total: fichiersImages.length });
            continue;
          }

          let idProduit =
            noeudProduit.querySelector("id")?.textContent ||
            noeudProduit.getAttribute("id");

          let contenuImage = await entreeImage.async("blob");

          await requetePostImage(idProduit, contenuImage, nomFichier);
          ajouterJournal(
            '✅ Image "' + nomFichier + '" → produit #' + idProduit,
            "success",
          );
          nbSucces++;
        } catch (erreur) {
          let errMsg = 'Erreur image "' + nomFichier + '" : ' + erreur.message;
          ajouterJournal("❌ " + errMsg, "error");
          listeErreurs.push(errMsg);
        }

        setProgressionImport({ current: i + 1, total: fichiersImages.length });
      }

      ajouterJournal("Upload ZIP terminé !", "success");
    } catch (erreur) {
      let msg = "Erreur fichier ZIP : " + erreur.message;
      ajouterJournal(msg, "error");
      listeErreurs.push(msg);
    }

    return { success: nbSucces, errors: listeErreurs };
  };

  // ===== GESTION DE FICHIERS MULTIPLES =====
  const gererFichiersMultiples = async (fichiers) => {
    if (!fichiers || fichiers.length === 0) return;

    let nvDetectes = { ...fichiersDetectes };
    let hasNewFiles = false;

    for (let i = 0; i < fichiers.length; i++) {
      let f = fichiers[i];
      let nomFormatte = f.name.toLowerCase();

      if (nomFormatte.endsWith(".zip")) {
        nvDetectes.imagesZip = f;
        ajouterJournal("Fichier ZIP détecté : " + f.name, "success");
        hasNewFiles = true;
      } else if (nomFormatte.endsWith(".csv")) {
        try {
          let resultatAnalyse = await analyserFichierCsv(f);
          let typeDetecte = detecterTypeFichier(resultatAnalyse.enTetes);

          if (typeDetecte === "produits") {
            nvDetectes.produits = { fichier: f, donnees: resultatAnalyse };
            ajouterJournal("Fichier Produits reconnu : " + f.name, "success");
            hasNewFiles = true;
          } else if (typeDetecte === "declinaisons") {
            nvDetectes.declinaisons = { fichier: f, donnees: resultatAnalyse };
            ajouterJournal(
              "Fichier Déclinaisons reconnu : " + f.name,
              "success",
            );
            hasNewFiles = true;
          } else if (typeDetecte === "clients") {
            nvDetectes.clients = { fichier: f, donnees: resultatAnalyse };
            ajouterJournal(
              "Fichier Clients/Commandes reconnu : " + f.name,
              "success",
            );
            hasNewFiles = true;
          } else {
            ajouterJournal(
              "Format non supporté / En-têtes non reconnus pour : " + f.name,
              "warning",
            );
          }
        } catch (erreur) {
          ajouterJournal(
            "Erreur lecture " + f.name + " : " + erreur.message,
            "error",
          );
        }
      } else {
        ajouterJournal(
          "Fichier ignoré (ni csv, ni zip) : " + f.name,
          "warning",
        );
      }
    }

    setFichiersDetectes(nvDetectes);
    if (hasNewFiles) {
      setEtape(2);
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

  // ===== FONCTIONS D'IMPORT =====

  const importerProduits = async (donneesParsee) => {
    ajouterJournal("Début de la transformation des produits...", "info");

    let lignesTransformees = await transformerProduits(
      donneesParsee.lignes,
      ajouterJournal,
    );

    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });
    let nbSucces = 0;
    let listeErreurs = [];

    for (let i = 0; i < lignesTransformees.length; i++) {
      let produit = lignesTransformees[i];
      try {
        produit.active = produit.active || 1;
        produit.available_for_order = produit.available_for_order || 1;
        produit.show_price = produit.show_price || 1;
        produit.visibility = produit.visibility || "both";

        if (!produit.date_add) {
          let maintenant = new Date();
          let pad = (n) => String(n).padStart(2, "0");
          produit.date_add =
            maintenant.getFullYear() +
            "-" +
            pad(maintenant.getMonth() + 1) +
            "-" +
            pad(maintenant.getDate()) +
            " " +
            pad(maintenant.getHours()) +
            ":" +
            pad(maintenant.getMinutes()) +
            ":" +
            pad(maintenant.getSeconds());
        }

        if (!produit.id_category_default) {
          produit.id_category_default = 2;
        }

        let idCat = String(produit.id_category_default);

        produit.associations_xml = '  <associations>' +
          '<categories>' +
          '<category><id>' + idCat + '</id></category>' +
          '</categories>' +
          '</associations>';

        if (produit.name && !produit.link_rewrite) {
          produit.link_rewrite = produit.name
            .toLowerCase()
            .replace(/[àáâãäå]/g, "a")
            .replace(/[èéêë]/g, "e")
            .replace(/[ìíîï]/g, "i")
            .replace(/[òóôõö]/g, "o")
            .replace(/[ùúûü]/g, "u")
            .replace(/[^a-z0-9]/g, "-")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "");
        }

        let champsLangue = obtenirChampsLangue("products");
        let xmlProduit = construireXmlRessource("product", produit, {
          champsLangue: champsLangue,
        });
        let reponse = await requetePost("products", xmlProduit);

        let idProduitCree =
          reponse.documentElement.querySelector("product > id");
        if (idProduitCree) {
          ajouterJournal(
            "Produit créé avec ID " + idProduitCree.textContent,
            "success",
          );
        }
        nbSucces++;
      } catch (erreur) {
        listeErreurs.push("Ligne " + (i + 1) + ": " + erreur.message);
        ajouterJournal(
          "Erreur ligne " + (i + 1) + ": " + erreur.message,
          "error",
        );
      }
      setProgressionImport({ current: i + 1, total: total });
    }
    return { success: nbSucces, errors: listeErreurs };
  };

  const importerDeclinaisons = async (donneesParsee) => {
    ajouterJournal("Import des déclinaisons (création attributs et stock)...", "info");

    let { requetePost, requeteGet } = await import("../services/prestashopApi");
    let lignesTransformees = await transformerDeclinaisons(
      donneesParsee.lignes,
      ajouterJournal,
    );

    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });
    let nbSucces = 0;
    let listeErreurs = [];

    // Caches pour éviter de foudroyer l'API pour les mêmes tailles/couleurs
    let cacheGroupesOptions = {}; // { "taille": 1, "couleur": 2 }
    let cacheValeursOptions = {}; // { "1_ngoza": 4, "2_mainty": 5 } // format: idGroupe_valeur -> idValeur

    let cacheProduitsAvecDefaut = {};

    for (let i = 0; i < lignesTransformees.length; i++) {
      let ligne = lignesTransformees[i];
      try {
        let idProduit = await trouverProduitParReference(ligne.reference);
        if (!idProduit) {
          throw new Error('Produit ref "' + ligne.reference + '" non trouvé. Assurez-vous d\'avoir importé les produits avant.');
        }

        if (ligne.estDeclinaison) {
          // --- 1. GESTION DU GROUPE D'OPTION (Ex: "Taille", "Couleur") ---
          let nomGroupe = ligne.nomGroupeAttribut;
          let idGroupe = cacheGroupesOptions[nomGroupe.toLowerCase()];
          
          if (!idGroupe) {
            let reponseGroupe = await requeteGet("product_options", null, "filter[name]=" + encodeURIComponent(nomGroupe) + "&display=full");
            let groupeExistant = reponseGroupe.documentElement.querySelector("product_option");
            if (groupeExistant) {
              idGroupe = groupeExistant.querySelector("id").textContent;
            } else {
              let isColor = nomGroupe.toLowerCase().includes('couleur') ? 1 : 0;
              let xmlGroupe = `<?xml version="1.0" encoding="UTF-8"?>
              <prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
                <product_option>
                  <is_color_group>${isColor}</is_color_group>
                  <group_type>select</group_type>
                  <name><language id="1"><![CDATA[${nomGroupe}]]></language></name>
                  <public_name><language id="1"><![CDATA[${nomGroupe}]]></language></public_name>
                </product_option>
              </prestashop>`;
              let resGroupe = await requetePost("product_options", xmlGroupe);
              idGroupe = resGroupe.documentElement.querySelector("product_option > id").textContent;
            }
            cacheGroupesOptions[nomGroupe.toLowerCase()] = idGroupe;
          }

          // --- 2. GESTION DE LA VALEUR DE L'OPTION (Ex: "kely", "mainty") ---
          let nomValeur = ligne.nomAttribut;
          let cleValeur = idGroupe + "_" + nomValeur.toLowerCase();
          let idValeur = cacheValeursOptions[cleValeur];

          if (!idValeur) {
            let reponseValeur = await requeteGet("product_option_values", null, "filter[id_attribute_group]=" + idGroupe + "&filter[name]=" + encodeURIComponent(nomValeur) + "&display=full");
            let valeurExistante = reponseValeur.documentElement.querySelector("product_option_value");
            if (valeurExistante) {
              idValeur = valeurExistante.querySelector("id").textContent;
            } else {
              let colorHtml = "";
              if (nomValeur.toLowerCase() === 'mainty') colorHtml = "#000000";
              else if (nomValeur.toLowerCase() === 'fotsy') colorHtml = "#ffffff";
              let colorNode = colorHtml ? `<color><![CDATA[${colorHtml}]]></color>` : "<color></color>";
              
              let xmlValeur = `<?xml version="1.0" encoding="UTF-8"?>
              <prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
                <product_option_value>
                  <id_attribute_group>${idGroupe}</id_attribute_group>
                  ${colorNode}
                  <name><language id="1"><![CDATA[${nomValeur}]]></language></name>
                </product_option_value>
              </prestashop>`;
              let resValeur = await requetePost("product_option_values", xmlValeur);
              idValeur = resValeur.documentElement.querySelector("product_option_value > id").textContent;
            }
            cacheValeursOptions[cleValeur] = idValeur;
          }

          // --- 3. CREATION DE LA COMBINAISON ---
          let referenceCombi = ligne.reference + "_" + nomValeur;
          let reponseCombi = await requeteGet("combinations", null, "filter[id_product]="+idProduit+"&filter[reference]=" + encodeURIComponent(referenceCombi) + "&display=full");
          let combiExistante = reponseCombi.documentElement.querySelector("combination");
          
          let idCombinaison = null;
          if (combiExistante) {
             idCombinaison = combiExistante.querySelector("id").textContent;
             // S'il existe déjà et qu'on le recompte, c'est que le produit a déjà un défaut.
             cacheProduitsAvecDefaut[idProduit] = true;
          } else {
             let isDefault = 0;
             if (!cacheProduitsAvecDefaut[idProduit]) {
                isDefault = 1;
                cacheProduitsAvecDefaut[idProduit] = true;
             }

             // Calcul de l'impact : prix final voulu = prix de la variation (Fichier 2)
             // PrestaShop calcule : prix_base_HT + impact_HT = prix_final_HT
             let prixImpact = 0;
             try {
               let repProd = await requeteGet('products', idProduit);
               let prixBaseHT = parseFloat(repProd.documentElement.querySelector('price')?.textContent || '0');

               // Recherche du taux de taxe depuis le CSV "Fichier 1" (produits)
               let tauxTaxe = 0;
               if (fichiersDetectes?.produits?.donnees?.lignes) {
                 let prdCsv = fichiersDetectes.produits.donnees.lignes.find(p => p.reference === ligne.reference);
                 if (prdCsv && (prdCsv.Taxe || prdCsv.taxe)) {
                   let txt = prdCsv.Taxe || prdCsv.taxe;
                   tauxTaxe = parseFloat(txt.replace(',', '.').replace('%', '')) || 0;
                 }
               }
               
               let prixCibleHT = (ligne.prixTTC || 0) / (1 + (tauxTaxe / 100));
               prixImpact = parseFloat((prixCibleHT - prixBaseHT).toFixed(6));
             } catch(e) {}

             let xmlCombi = `<?xml version="1.0" encoding="UTF-8"?>
             <prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
               <combination>
                 <id_product>${idProduit}</id_product>
                 <reference><![CDATA[${referenceCombi}]]></reference>
                 <price>${prixImpact.toFixed(6)}</price>
                 <minimal_quantity>1</minimal_quantity>
                 <default_on>${isDefault}</default_on>
                 <associations>
                   <product_option_values>
                     <product_option_value><id>${idValeur}</id></product_option_value>
                   </product_option_values>
                 </associations>
               </combination>
             </prestashop>`;
             let resCombi = await requetePost("combinations", xmlCombi);
             idCombinaison = resCombi.documentElement.querySelector("combination > id").textContent;
          }

          // --- 4. MISE A JOUR DU STOCK DE CETTE DECLINAISON ---
          if (ligne.stock > 0 && idCombinaison) {
            await mettreAJourStockDeclinaison(idProduit, idCombinaison, ligne.stock);
            ajouterJournal(`Ref '${ligne.reference}' : Variante '${nomValeur}' créée avec ${ligne.stock} stock.`, "success");
          } else {
             ajouterJournal(`Ref '${ligne.reference}' : Variante '${nomValeur}' créée sans ajout de stock.`, "success");
          }

        } else {
          // --- SI CE N'EST PAS UNE DECLINAISON (Juste pour mettre à jour le stock/prix du produit principal) ---
          if (ligne.stock > 0) {
            await mettreAJourStockProduit(idProduit, ligne.stock);
          }
          ajouterJournal(`Ref '${ligne.reference}' : Produit simple mis à jour avec ${ligne.stock} unités.`, "success");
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

  const importerClientsCommandes = async (donneesParsee) => {
    ajouterJournal("Début du traitement des clients et commandes...", "info");

    let lignesTransformees = await transformerClientsCommandes(
      donneesParsee.lignes,
      ajouterJournal,
    );

    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });
    let nbSucces = 0;
    let listeErreurs = [];

    let cacheClients = {};

    for (let i = 0; i < lignesTransformees.length; i++) {
      let ligne = lignesTransformees[i];

      try {
        let idClient;
        if (cacheClients[ligne.email]) {
          idClient = cacheClients[ligne.email];
          ajouterJournal(
            'Client "' + ligne.nom + '" déjà existant (ID ' + idClient + ")",
            "info",
          );
        } else {
          idClient = await trouverOuCreerClient(ligne);
          cacheClients[ligne.email] = idClient;
        }

        let idAdresse = await creerAdresse(idClient, ligne);
        let idPanier = await creerPanier(idClient, idAdresse, ligne);

        // Si l'état est vide ou "dans le panier", on ne crée PAS de commande.
        // Le panier restera orphelin et apparaîtra comme "Dans le panier" dans la liste.
        let etatMinuscule = (ligne.etatTexte || "").trim().toLowerCase();
        let estPanier = (!etatMinuscule || etatMinuscule.includes("panier"));

        if (estPanier) {
          // Injecter les produits dans le panier frontend (localStorage)
          let clePanierLocal = 'panier_' + idClient;
          let panierActuel = [];
          try {
            panierActuel = JSON.parse(localStorage.getItem(clePanierLocal) || '[]');
          } catch(e) { panierActuel = []; }

          for (let achat of ligne.achats) {
            let idProduit = await trouverProduitParReference(achat.reference);
            if (!idProduit) continue;

            // Récupérer les infos du produit (nom, prix, image)
            let nomProduit = achat.reference;
            let prixProduit = 0;
            let urlImage = '';
            try {
              let repProd = await requeteGet('products', idProduit);
              nomProduit = repProd.documentElement.querySelector('name > language')?.textContent || achat.reference;
              prixProduit = parseFloat(repProd.documentElement.querySelector('price')?.textContent || '0');
              let idImg = repProd.documentElement.querySelector('id_default_image')?.textContent || '';
              if (idImg && idImg !== '0' && idImg !== '') {
                urlImage = '/api/images/products/' + idProduit + '/' + idImg + '?ws_key=' + import.meta.env.VITE_PS_API_KEY;
              }
            } catch(e) {}

            // Chercher la combinaison si variante spécifiée
            let idCombinaison = '0';
            let labelDeclinaison = '';
            let prixImpact = 0;
            if (achat.variante && achat.variante !== '') {
              try {
                let refCombi = achat.reference + '_' + achat.variante;
                let repCombi = await requeteGet('combinations', null, 'filter[reference]=' + encodeURIComponent(refCombi) + '&display=full');
                let combi = repCombi.documentElement.querySelector('combination');
                if (combi) {
                  idCombinaison = combi.querySelector('id').textContent;
                  prixImpact = parseFloat(combi.querySelector('price')?.textContent || '0');
                  labelDeclinaison = achat.variante;
                }
              } catch(e) {}
            }

            let cleUnique = idProduit + '_' + idCombinaison;
            let indexExistant = panierActuel.findIndex(item => item.cleUnique === cleUnique);

            if (indexExistant >= 0) {
              panierActuel[indexExistant].quantite += achat.quantite;
            } else {
              panierActuel.push({
                cleUnique: cleUnique,
                idProduit: idProduit,
                idCombinaison: idCombinaison,
                nom: nomProduit,
                declinaison: labelDeclinaison,
                prix: prixProduit + prixImpact,
                quantite: achat.quantite,
                urlImage: urlImage,
              });
            }
          }

          localStorage.setItem(clePanierLocal, JSON.stringify(panierActuel));

          // Augmenter la Qté réservée dans stock_availables pour chaque produit du panier
          for (let achat of ligne.achats) {
            let idProduit = await trouverProduitParReference(achat.reference);
            if (!idProduit) continue;

            let idAttrStock = '0';
            if (achat.variante && achat.variante !== '') {
              try {
                let refCombi = achat.reference + '_' + achat.variante;
                let repC = await requeteGet('combinations', null, 'filter[reference]=' + encodeURIComponent(refCombi) + '&display=full');
                let combiNode = repC.documentElement.querySelector('combination');
                if (combiNode) idAttrStock = combiNode.querySelector('id').textContent;
              } catch(e) {}
            }

            try {
              let filtreS = 'filter[id_product]=' + idProduit + '&filter[id_product_attribute]=' + idAttrStock + '&display=full';
              let repS = await requeteGet('stock_availables', null, filtreS);
              let noeudS = repS.documentElement.querySelector('stock_available');
              if (noeudS) {
                let idStock = noeudS.querySelector('id')?.textContent || '0';
                let qteReservee = parseInt(noeudS.querySelector('reserved_quantity')?.textContent || '0');
                qteReservee += achat.quantite;

                // GET complet puis PUT
                let repFull = await requeteGet('stock_availables', idStock);
                let xmlS = new XMLSerializer().serializeToString(repFull.documentElement);
                xmlS = xmlS.replace(/<reserved_quantity>[^<]*<\/reserved_quantity>/, '<reserved_quantity>' + qteReservee + '</reserved_quantity>');
                await requetePut('stock_availables', idStock, xmlS);
              }
            } catch(e) {}
          }
          ajouterJournal(
            'Panier frontend rempli pour "' + ligne.nom + '" (ID client ' + idClient + ', ' + ligne.achats.length + ' produit(s))',
            "success",
          );
        } else {
          await creerCommande(idClient, idAdresse, idPanier, ligne);
          ajouterJournal(
            'Commande pour "' + ligne.nom + '" créée avec succès !',
            "success",
          );
        }

        nbSucces++;
      } catch (erreur) {
        listeErreurs.push("Ligne " + (i + 1) + ": " + erreur.message);
        ajouterJournal(
          "Erreur ligne " + (i + 1) + ": " + erreur.message,
          "error",
        );
      }

      setProgressionImport({ current: i + 1, total: total });
    }

    return { success: nbSucces, errors: listeErreurs };
  };

  // ===== FONCTIONS UTILITAIRES POUR L'API PRESTASHOP =====

  async function trouverProduitParReference(reference) {
    try {
      let reponse = await requeteGet(
        "products",
        null,
        "filter[reference]=" + encodeURIComponent(reference) + "&display=full",
      );
      let produit = reponse.documentElement.querySelector("product");
      if (produit) {
        return produit.querySelector("id").textContent;
      }
      return null;
    } catch (erreur) {
      console.error("Erreur recherche produit par référence:", erreur);
      return null;
    }
  }

  async function mettreAJourStockProduit(idProduit, quantite) {
    try {
      let reponse = await requeteGet(
        "stock_availables",
        null,
        "filter[id_product]=" + idProduit + "&display=full",
      );
      let stock = reponse.documentElement.querySelector("stock_available");

      if (stock) {
        let idStock = stock.querySelector("id").textContent;
        let idProd = stock.querySelector("id_product").textContent;
        let idAttr = stock.querySelector("id_product_attribute").textContent;
        let idShop = stock.querySelector("id_shop").textContent;
        let idShopGroup = stock.querySelector("id_shop_group").textContent;
        let outOfStock = stock.querySelector("out_of_stock").textContent;
        let dependsOnStock =
          stock.querySelector("depends_on_stock").textContent;

        let xmlStock = '<?xml version="1.0" encoding="UTF-8"?>' +
          '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
          '<stock_available>' +
          '<id>' + idStock + '</id>' +
          '<id_product>' + idProd + '</id_product>' +
          '<id_product_attribute>' + idAttr + '</id_product_attribute>' +
          '<id_shop>' + idShop + '</id_shop>' +
          '<id_shop_group>' + idShopGroup + '</id_shop_group>' +
          '<quantity>' + quantite + '</quantity>' +
          '<depends_on_stock>' + dependsOnStock + '</depends_on_stock>' +
          '<out_of_stock>' + outOfStock + '</out_of_stock>' +
          '</stock_available>' +
          '</prestashop>';

        let { requetePut } = await import("../services/prestashopApi");
        await requetePut("stock_availables", idStock, xmlStock);
        ajouterJournal("Stock mis à jour : " + quantite + " unités", "success");
      }
    } catch (erreur) {
      ajouterJournal("Erreur mise à jour stock : " + erreur.message, "warning");
    }
  }

  async function mettreAJourStockDeclinaison(idProduit, idCombinaison, quantite) {
    try {
      let reponse = await requeteGet(
        "stock_availables",
        null,
        "filter[id_product]=" + idProduit + "&filter[id_product_attribute]=" + idCombinaison + "&display=full",
      );
      let stock = reponse.documentElement.querySelector("stock_available");

      if (stock) {
        let idStock = stock.querySelector("id").textContent;
        let idProd = stock.querySelector("id_product").textContent;
        let idAttr = stock.querySelector("id_product_attribute").textContent;
        let idShop = stock.querySelector("id_shop").textContent;
        let idShopGroup = stock.querySelector("id_shop_group").textContent;
        let outOfStock = stock.querySelector("out_of_stock").textContent;
        let dependsOnStock =
          stock.querySelector("depends_on_stock").textContent;

        let xmlStock = '<?xml version="1.0" encoding="UTF-8"?>' +
          '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
          '<stock_available>' +
          '<id>' + idStock + '</id>' +
          '<id_product>' + idProd + '</id_product>' +
          '<id_product_attribute>' + idAttr + '</id_product_attribute>' +
          '<id_shop>' + idShop + '</id_shop>' +
          '<id_shop_group>' + idShopGroup + '</id_shop_group>' +
          '<quantity>' + quantite + '</quantity>' +
          '<depends_on_stock>' + dependsOnStock + '</depends_on_stock>' +
          '<out_of_stock>' + outOfStock + '</out_of_stock>' +
          '</stock_available>' +
          '</prestashop>';

        let { requetePut } = await import("../services/prestashopApi");
        await requetePut("stock_availables", idStock, xmlStock);
      } else {
        // Au cas où le stock par défaut n'a pas été généré (ne devrait pas arriver souvent sur PS8, mais sécurité)
        let xmlStock = `<?xml version="1.0" encoding="UTF-8"?>
        <prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
          <stock_available>
            <id_product>${idProduit}</id_product>
            <id_product_attribute>${idCombinaison}</id_product_attribute>
            <id_shop>1</id_shop>
            <id_shop_group>0</id_shop_group>
            <quantity>${quantite}</quantity>
            <depends_on_stock>0</depends_on_stock>
            <out_of_stock>2</out_of_stock>
          </stock_available>
        </prestashop>`;
        let { requetePost } = await import("../services/prestashopApi");
        await requetePost("stock_availables", xmlStock);
      }
    } catch (erreur) {
      ajouterJournal("Erreur mise à jour stock déclinaison : " + erreur.message, "warning");
    }
  }

  async function trouverOuCreerClient(ligne) {
    try {
      let reponse = await requeteGet(
        "customers",
        null,
        "filter[email]=" + encodeURIComponent(ligne.email) + "&display=full",
      );
      let clientExistant = reponse.documentElement.querySelector("customer");

      if (clientExistant) {
        let idClient = clientExistant.querySelector("id").textContent;
        ajouterJournal(
          'Client "' + ligne.nom + '" trouvé (ID ' + idClient + ")",
          "info",
        );
        return idClient;
      }

      let xmlClient = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
        '<customer>' +
        '<lastname><![CDATA[' + ligne.nom + ']]></lastname>' +
        '<firstname><![CDATA[Client]]></firstname>' +
        '<email><![CDATA[' + ligne.email + ']]></email>' +
        '<passwd><![CDATA[' + ligne.motDePasse + ']]></passwd>' +
        '<active>1</active>' +
        '</customer>' +
        '</prestashop>';

      let resultat = await requetePost("customers", xmlClient);
      let idCree =
        resultat.documentElement.querySelector("customer > id").textContent;
      ajouterJournal(
        'Client "' + ligne.nom + '" créé (ID ' + idCree + ")",
        "success",
      );
      return idCree;
    } catch (erreur) {
      throw new Error(
        'Impossible de créer le client "' + ligne.nom + '": ' + erreur.message,
      );
    }
  }

  async function creerAdresse(idClient, ligne) {
    try {
      let xmlAdresse = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
        '<address>' +
        '<id_customer>' + idClient + '</id_customer>' +
        '<id_country>8</id_country>' +
        '<alias><![CDATA[Adresse principale]]></alias>' +
        '<lastname><![CDATA[' + ligne.nom + ']]></lastname>' +
        '<firstname><![CDATA[Client]]></firstname>' +
        '<address1><![CDATA[' + ligne.adresse + ']]></address1>' +
        '<city><![CDATA[' + ligne.adresse + ']]></city>' +
        '<postcode>00000</postcode>' +
        '</address>' +
        '</prestashop>';

      let resultat = await requetePost("addresses", xmlAdresse);
      let idCree =
        resultat.documentElement.querySelector("address > id").textContent;
      ajouterJournal("Adresse créée (ID " + idCree + ")", "success");
      return idCree;
    } catch (erreur) {
      throw new Error("Impossible de créer l'adresse : " + erreur.message);
    }
  }

  function formatPSDate(dateFr) {
    if (!dateFr) return "";
    let parts = dateFr.trim().split("/");
    if (parts.length === 3) {
      return `<date_add>${parts[2]}-${parts[1]}-${parts[0]} 12:00:00</date_add>`;
    }
    return "";
  }

  async function creerPanier(idClient, idAdresse, ligne) {
    try {
      let xmlProduitsPanier = "";
      for (let achat of ligne.achats) {
        let idProduit = await trouverProduitParReference(achat.reference);
        if (idProduit) {
          let idCombinaison = 0;
          if (achat.variante && achat.variante !== "") {
            try {
              let refCombi = achat.reference + "_" + achat.variante;
              let reponseCombi = await requeteGet(
                "combinations",
                null,
                "filter[reference]=" +
                  encodeURIComponent(refCombi) +
                  "&display=full",
              );
              let combi =
                reponseCombi.documentElement.querySelector("combination");
              if (combi) {
                idCombinaison = combi.querySelector("id").textContent;
              }
            } catch (e) {}
          }

          for (let q = 0; q < achat.quantite; q++) {
            xmlProduitsPanier += '<cart_row><id_product>' + idProduit + '</id_product><id_product_attribute>' + idCombinaison + '</id_product_attribute><id_address_delivery>' + idAdresse + '</id_address_delivery><quantity>' + achat.quantite + '</quantity></cart_row>';
            break;
          }
        } else {
          ajouterJournal(
            'Produit ref "' + achat.reference + '" non trouvé pour le panier',
            "warning",
          );
        }
      }

      let xmlDateAdd = formatPSDate(ligne.date);

      let xmlPanier = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
        '<cart>' + xmlDateAdd +
        '<id_customer>' + idClient + '</id_customer>' +
        '<id_address_delivery>' + idAdresse + '</id_address_delivery>' +
        '<id_address_invoice>' + idAdresse + '</id_address_invoice>' +
        '<id_currency>1</id_currency>' +
        '<id_lang>1</id_lang>' +
        '<associations><cart_rows>' + xmlProduitsPanier + '</cart_rows></associations>' +
        '</cart>' +
        '</prestashop>';

      let resultat = await requetePost("carts", xmlPanier);
      let idCree =
        resultat.documentElement.querySelector("cart > id").textContent;
      ajouterJournal("Panier créé (ID " + idCree + ")", "success");
      return idCree;
    } catch (erreur) {
      throw new Error("Impossible de créer le panier : " + erreur.message);
    }
  }

  async function creerCommande(idClient, idAdresse, idPanier, ligne) {
    try {
      let totalCommande = 0;
      for (let achat of ligne.achats) {
        totalCommande += achat.quantite * 10;
      }

      let xmlDateAdd = formatPSDate(ligne.date);

      let xmlCommande = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">' +
        '<order>' + xmlDateAdd +
        '<id_address_delivery>' + idAdresse + '</id_address_delivery>' +
        '<id_address_invoice>' + idAdresse + '</id_address_invoice>' +
        '<id_cart>' + idPanier + '</id_cart>' +
        '<id_currency>1</id_currency>' +
        '<id_lang>1</id_lang>' +
        '<id_customer>' + idClient + '</id_customer>' +
        '<id_carrier>0</id_carrier>' +
        '<current_state>13</current_state>' +
        '<module><![CDATA[ps_cashondelivery]]></module>' +
        '<payment><![CDATA[Paiement à la livraison]]></payment>' +
        '<total_paid>' + totalCommande + '</total_paid>' +
        '<total_paid_real>0</total_paid_real>' +
        '<total_products>' + totalCommande + '</total_products>' +
        '<total_products_wt>' + totalCommande + '</total_products_wt>' +
        '<total_shipping>0</total_shipping>' +
        '<total_shipping_tax_excl>0</total_shipping_tax_excl>' +
        '<total_shipping_tax_incl>0</total_shipping_tax_incl>' +
        '<conversion_rate>1</conversion_rate>' +
        '</order>' +
        '</prestashop>';

      let resultat = await requetePost("orders", xmlCommande);
      let idCree =
        resultat.documentElement.querySelector("order > id").textContent;
      let idEtatCommande = await resoudreEtatCommande(ligne.etatTexte);

      if (String(idEtatCommande) !== "13") {
        let xmlHistorique = `<?xml version="1.0" encoding="UTF-8"?>
          <prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
            <order_history>
              <id_order>${idCree}</id_order>
              <id_order_state>${idEtatCommande}</id_order_state>
            </order_history>
          </prestashop>`;
        await requetePost("order_histories", xmlHistorique);
      }

      ajouterJournal(
        "Commande creee (ID " + idCree + ") - etat: " + ligne.etatTexte,
        "success",
      );
      return idCree;
    } catch (erreur) {
      throw new Error("Impossible de creer la commande : " + erreur.message);
    }
  }

  async function resoudreEtatCommande(texteEtat) {
    if (!texteEtat || texteEtat.trim() === "") return 13;
    let texteMinuscule = texteEtat.toLowerCase().trim();

    try {
      let reponse = await requeteGet("order_states", null, "display=full");
      let etats = reponse.documentElement.querySelectorAll("order_state");

      // "en attente paiement à la livraison" => Awaiting Cash On Delivery validation
      if (
        texteMinuscule.includes("attente") &&
        texteMinuscule.includes("livraison")
      ) {
        for (let etat of etats) {
          let nom = (etat.querySelector("name > language")?.textContent || "").toLowerCase();
          if (nom.includes("cash") || nom.includes("delivery") || nom.includes("cod") || nom.includes("livraison")) {
            return etat.querySelector("id").textContent;
          }
        }
        return 13; // Fallback
      }

      // "paiement accepté" => Payment accepted
      if (
        texteMinuscule.includes("accepté") ||
        texteMinuscule.includes("accepte")
      ) {
        for (let etat of etats) {
          let nom = (etat.querySelector("name > language")?.textContent || "").toLowerCase();
          if (nom.includes("accept")) {
            return etat.querySelector("id").textContent;
          }
        }
        return 2;
      }

      // "erreur de paiement" => Payment error
      if (texteMinuscule.includes("erreur")) {
        for (let etat of etats) {
          let nom = (etat.querySelector("name > language")?.textContent || "").toLowerCase();
          if (nom.includes("error") || nom.includes("erreur")) {
            return etat.querySelector("id").textContent;
          }
        }
        return 8;
      }

      // "en attente paiement par virement" => Awaiting bank wire payment
      if (texteMinuscule.includes("virement")) {
        for (let etat of etats) {
          let nom = (etat.querySelector("name > language")?.textContent || "").toLowerCase();
          if (nom.includes("wire") || nom.includes("virement")) {
            return etat.querySelector("id").textContent;
          }
        }
        return 10;
      }

      // "livree" => Delivered
      if (texteMinuscule.includes("livr") || texteMinuscule.includes("delivered")) {
        for (let etat of etats) {
          let nom = (etat.querySelector("name > language")?.textContent || "").toLowerCase();
          if (nom.includes("deliver") || nom.includes("livr")) {
            return etat.querySelector("id").textContent;
          }
        }
        return 5;
      }

      // "annule" => Canceled
      if (texteMinuscule.includes("annul") || texteMinuscule.includes("cancel")) {
        for (let etat of etats) {
          let nom = (etat.querySelector("name > language")?.textContent || "").toLowerCase();
          if (nom.includes("cancel") || nom.includes("annul")) {
            return etat.querySelector("id").textContent;
          }
        }
        return 6;
      }

      return 13;
    } catch (erreur) {
      console.error("Erreur résolution état commande:", erreur);
      return 13;
    }
  }

  // ===== FONCTION PRINCIPALE DE LANCEMENT =====

  const validerCsv = () => {
    let erreursBloquantes = [];

    // Validation Produits
    if (fichiersDetectes.produits) {
      let enTetes = fichiersDetectes.produits.donnees.enTetes;
      let lignes = fichiersDetectes.produits.donnees.lignes;
      let enTetesMinus = enTetes.map(e => e.toLowerCase().trim());
      let colonnesRequises = ['nom', 'reference', 'prix_ttc', 'taxe', 'categorie'];
      let colonnesManquantes = colonnesRequises.filter(c => !enTetesMinus.includes(c));
      if (colonnesManquantes.length > 0 && !enTetesMinus.includes('name')) { // Supporte aussi les en-têtes anglais natifs
        erreursBloquantes.push(`Produits - Colonnes manquantes : ${colonnesManquantes.join(', ')}`);
      }
      lignes.forEach((ligne, index) => {
        let prix = parseFloat(String(ligne.prix_ttc || ligne.price || '0').replace(',', '.'));
        if (prix < 0) erreursBloquantes.push(`Produits - Ligne ${index + 2} : Prix TTC négatif (${prix})`);
        
        let prixAchat = parseFloat(String(ligne.prix_achat || ligne.wholesale_price || '0').replace(',', '.'));
        if (prixAchat < 0) erreursBloquantes.push(`Produits - Ligne ${index + 2} : Prix d'achat négatif (${prixAchat})`);
      });
    }

    // Validation Déclinaisons
    if (fichiersDetectes.declinaisons) {
      let enTetes = fichiersDetectes.declinaisons.donnees.enTetes;
      let lignes = fichiersDetectes.declinaisons.donnees.lignes;
      let enTetesMinus = enTetes.map(e => e.toLowerCase().trim());
      // Requiert spécifiquement l'orthographe "specificité", mais insensible à la casse
      let colonnesRequises = ['reference', 'specificité', 'karazany', 'stock_initial', 'prix_vente_ttc'];
      let colonnesManquantes = colonnesRequises.filter(c => !enTetesMinus.includes(c));
      if (colonnesManquantes.length > 0) {
        erreursBloquantes.push(`Déclinaisons - Colonnes manquantes : ${colonnesManquantes.join(', ')}`);
      }
      lignes.forEach((ligne, index) => {
        let stock = parseFloat(String(ligne.stock_initial || '0').replace(',', '.'));
        if (stock < 0) erreursBloquantes.push(`Déclinaisons - Ligne ${index + 2} : Stock négatif (${stock})`);
        let prix = parseFloat(String(ligne.prix_vente_ttc || '0').replace(',', '.'));
        if (prix < 0) erreursBloquantes.push(`Déclinaisons - Ligne ${index + 2} : Prix de vente TTC négatif (${prix})`);
      });
    }

    // Validation Clients
    if (fichiersDetectes.clients) {
      let enTetes = fichiersDetectes.clients.donnees.enTetes;
      let lignes = fichiersDetectes.clients.donnees.lignes;
      let enTetesMinus = enTetes.map(e => e.toLowerCase().trim());
      let colonnesRequises = ['nom', 'email', 'pwd', 'adresse', 'achat', 'etat'];
      let colonnesManquantes = colonnesRequises.filter(c => !enTetesMinus.includes(c));
      if (colonnesManquantes.length > 0) {
        erreursBloquantes.push(`Clients - Colonnes manquantes : ${colonnesManquantes.join(', ')}`);
      }
      lignes.forEach((ligne, index) => {
        if (ligne.date && ligne.date.trim() !== '') {
           let match = ligne.date.trim().match(/^\d{2}\/\d{2}\/\d{4}$/);
           if (!match) {
              erreursBloquantes.push(`Clients - Ligne ${index + 2} : Format date invalide '${ligne.date}' (attendu DD/MM/YYYY)`);
           }
        }
      });
    }

    return erreursBloquantes;
  };

  const demarrerImportation = async () => {
    if (
      !fichiersDetectes.produits &&
      !fichiersDetectes.declinaisons &&
      !fichiersDetectes.clients &&
      !fichiersDetectes.imagesZip
    )
      return;

    // Validation d'abord !
    let erreursDeValidation = validerCsv();
    if (erreursDeValidation.length > 0) {
      erreursDeValidation.forEach(err => ajouterJournal("❌ " + err, "error"));
      alert("L'import a été bloqué car des erreurs de format ont été trouvées dans vos fichiers. Veuillez consulter le journal en bas.");
      return;
    }

    setEtape(3);
    setEnCoursDImport(true);
    setBilanOperation({ success: 0, errors: [] });
    viderCaches();

    let bilanGlobal = { success: 0, errors: [] };

    if (fichiersDetectes.produits) {
      setEtapeImportEnCours("Import des Produits...");
      let res = await importerProduits(fichiersDetectes.produits.donnees);
      bilanGlobal.success += res.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...res.errors];
    }

    if (fichiersDetectes.declinaisons) {
      setEtapeImportEnCours("Import des Déclinaisons...");
      let res = await importerDeclinaisons(
        fichiersDetectes.declinaisons.donnees,
      );
      bilanGlobal.success += res.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...res.errors];
    }

    if (fichiersDetectes.imagesZip) {
      setEtapeImportEnCours("Upload des Images...");
      let resZip = await traiterImagesZip(fichiersDetectes.imagesZip);
      bilanGlobal.success += resZip.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...resZip.errors];
    }

    if (fichiersDetectes.clients) {
      setEtapeImportEnCours("Import des Clients & Commandes...");
      let resClients = await importerClientsCommandes(
        fichiersDetectes.clients.donnees,
      );
      bilanGlobal.success += resClients.success;
      bilanGlobal.errors = [...bilanGlobal.errors, ...resClients.errors];
    }

    setEnCoursDImport(false);
    setEtapeImportEnCours("");
    setEtape(4);
    setBilanOperation(bilanGlobal);
    ajouterJournal(
      "Import global terminé : " +
        bilanGlobal.success +
        " réussites, " +
        bilanGlobal.errors.length +
        " erreurs",
      bilanGlobal.success > 0 ? "success" : "error",
    );
  };

  const reinitialiserTout = () => {
    setEtape(1);
    setFichiersDetectes({
      produits: null,
      declinaisons: null,
      clients: null,
      imagesZip: null,
    });
    setProgressionImport({ current: 0, total: 0 });
    setBilanOperation({ success: 0, errors: [] });
    setHistoriqueJournaux([]);
  };

  // Refs pour les 4 champs fichier separés
  let refFichierProduits = useRef(null);
  let refFichierDeclinaisons = useRef(null);
  let refFichierClients = useRef(null);
  let refFichierZip = useRef(null);

  // Traiter un fichier CSV individuel par type
  const traiterUnCsv = async (fichier, typeForcé) => {
    if (!fichier || !fichier.name.endsWith(".csv")) return;
    try {
      let resultatAnalyse = await analyserFichierCsv(fichier);
      let nvDetectes = { ...fichiersDetectes };
      if (typeForcé === "produits") {
        nvDetectes.produits = { fichier: fichier, donnees: resultatAnalyse };
        ajouterJournal("Fichier Produits : " + fichier.name + " (" + resultatAnalyse.nombreLignes + " lignes)", "success");
      } else if (typeForcé === "declinaisons") {
        nvDetectes.declinaisons = { fichier: fichier, donnees: resultatAnalyse };
        ajouterJournal("Fichier Déclinaisons : " + fichier.name + " (" + resultatAnalyse.nombreLignes + " lignes)", "success");
      } else if (typeForcé === "clients") {
        nvDetectes.clients = { fichier: fichier, donnees: resultatAnalyse };
        ajouterJournal("Fichier Clients : " + fichier.name + " (" + resultatAnalyse.nombreLignes + " lignes)", "success");
      }
      setFichiersDetectes(nvDetectes);
    } catch (erreur) {
      ajouterJournal("Erreur lecture " + fichier.name + " : " + erreur.message, "error");
    }
  };

  const traiterUnZip = (fichier) => {
    if (!fichier || !fichier.name.toLowerCase().endsWith(".zip")) return;
    let nvDetectes = { ...fichiersDetectes };
    nvDetectes.imagesZip = fichier;
    setFichiersDetectes(nvDetectes);
    ajouterJournal("Fichier Images ZIP : " + fichier.name, "success");
  };

  // Compter combien de fichiers sont selectionnés
  let nbFichiersSelectionnes = 0;
  if (fichiersDetectes.produits) nbFichiersSelectionnes++;
  if (fichiersDetectes.declinaisons) nbFichiersSelectionnes++;
  if (fichiersDetectes.clients) nbFichiersSelectionnes++;
  if (fichiersDetectes.imagesZip) nbFichiersSelectionnes++;

  // Style commun pour les champs fichier
  let styleChampsGroupe = {
    display: "flex",
    flexDirection: "column",
    gap: 24,
  };

  let styleUnChamp = {
    padding: 20,
    background: "var(--bg-card, #fff)",
    border: "1px solid var(--border-subtle, #ddd)",
    borderRadius: 8,
  };

  let styleLabelChamp = {
    display: "block",
    fontSize: 14,
    fontWeight: 700,
    marginBottom: 6,
  };

  let styleDescriptionChamp = {
    display: "block",
    fontSize: 12,
    color: "var(--text-secondary, #888)",
    marginBottom: 12,
  };

  let styleFichierChoisi = {
    marginTop: 8,
    fontSize: 13,
    color: "var(--accent-success, green)",
    fontWeight: 600,
  };

  return (
    <div>
      <div className="page-header">
        <h2>Import vers PrestaShop</h2>
        <p>
          Sélectionnez vos fichiers dans les champs ci-dessous, puis cliquez sur
          le bouton pour tout importer d'un coup.
        </p>
      </div>

      {/* ===== SECTION SELECTION DES FICHIERS ===== */}
      {etape === 1 && (
        <>
          <div style={styleChampsGroupe}>
            {/* Champ 1 : Fichier Produits */}
            <div style={styleUnChamp}>
              <label style={styleLabelChamp}>1. Fichier Produits (.csv)</label>
              <span style={styleDescriptionChamp}>
                Colonnes attendues : nom, reference, prix_ttc, Taxe, categorie, prix_achat
              </span>
              <input
                ref={refFichierProduits}
                type="file"
                accept=".csv"
                onChange={(e) => traiterUnCsv(e.target.files[0], "produits")}
              />
              {fichiersDetectes.produits && (
                <div style={styleFichierChoisi}>
                  ✓ {fichiersDetectes.produits.fichier.name} ({fichiersDetectes.produits.donnees.nombreLignes} lignes)
                </div>
              )}
            </div>

            {/* Champ 2 : Fichier Déclinaisons */}
            <div style={styleUnChamp}>
              <label style={styleLabelChamp}>2. Fichier Déclinaisons (.csv)</label>
              <span style={styleDescriptionChamp}>
                Colonnes attendues : reference, specificité, karazany, stock_initial, prix_vente_ttc
              </span>
              <input
                ref={refFichierDeclinaisons}
                type="file"
                accept=".csv"
                onChange={(e) => traiterUnCsv(e.target.files[0], "declinaisons")}
              />
              {fichiersDetectes.declinaisons && (
                <div style={styleFichierChoisi}>
                  ✓ {fichiersDetectes.declinaisons.fichier.name} ({fichiersDetectes.declinaisons.donnees.nombreLignes} lignes)
                </div>
              )}
            </div>

            {/* Champ 3 : Fichier Clients & Commandes */}
            <div style={styleUnChamp}>
              <label style={styleLabelChamp}>3. Fichier Clients et Commandes (.csv)</label>
              <span style={styleDescriptionChamp}>
                Colonnes attendues : nom, email, pwd, adresse, achat, etat
              </span>
              <input
                ref={refFichierClients}
                type="file"
                accept=".csv"
                onChange={(e) => traiterUnCsv(e.target.files[0], "clients")}
              />
              {fichiersDetectes.clients && (
                <div style={styleFichierChoisi}>
                  ✓ {fichiersDetectes.clients.fichier.name} ({fichiersDetectes.clients.donnees.nombreLignes} lignes)
                </div>
              )}
            </div>

            {/* Champ 4 : Fichier ZIP images */}
            <div style={styleUnChamp}>
              <label style={styleLabelChamp}>4. Fichier Images (.zip)</label>
              <span style={styleDescriptionChamp}>
                Le nom de chaque image (sans extension) doit correspondre à la référence du produit. Ex: T_01.jpg
              </span>
              <input
                ref={refFichierZip}
                type="file"
                accept=".zip"
                onChange={(e) => traiterUnZip(e.target.files[0])}
              />
              {fichiersDetectes.imagesZip && (
                <div style={styleFichierChoisi}>
                  ✓ {fichiersDetectes.imagesZip.name}
                </div>
              )}
            </div>
          </div>

          {/* Bouton d'import global */}
          <div style={{ marginTop: 32, textAlign: "center" }}>
            <button
              className="btn btn-primary btn-lg"
              disabled={nbFichiersSelectionnes === 0}
              onClick={demarrerImportation}
              style={{ minWidth: 300 }}
            >
              <Upload size={18} />
              Tout importer ({nbFichiersSelectionnes} fichier{nbFichiersSelectionnes > 1 ? "s" : ""})
            </button>
          </div>

          {/* Logs de la détection */}
          {historiqueJournaux.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div className="log-console">
                {historiqueJournaux.map((log, index) => (
                  <div key={index} className={"log-entry " + log.type}>
                    <span className="log-time">[{log.time}]</span> {log.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== SECTION PROGRESSION & BILAN ===== */}
      {(etape === 3 || etape === 4) && (
        <>
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 className="section-title">
              {enCoursDImport
                ? "Import en cours... " + etapeImportEnCours
                : "Import terminé !"}
            </h3>

            <div className="progress-bar-wrapper">
              <div
                className="progress-bar"
                style={{
                  width:
                    progressionImport.total > 0
                      ? (progressionImport.current / progressionImport.total) * 100 + "%"
                      : "0%",
                  background:
                    etape === 4 && bilanOperation.errors.length > 0
                      ? "linear-gradient(90deg, var(--accent-warning), var(--accent-danger))"
                      : undefined,
                }}
              ></div>
            </div>
            <div className="progress-text">
              {progressionImport.current} / {progressionImport.total} éléments traités
            </div>

            {etape === 4 && (
              <div
                style={{
                  display: "flex",
                  gap: 32,
                  marginTop: 24,
                  padding: 16,
                  background: "var(--bg-secondary, #f5f5f5)",
                  borderRadius: 8,
                }}
              >
                <div style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "var(--accent-success, green)" }}>
                    {bilanOperation.success}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary, #888)" }}>
                    Réussite(s)
                  </div>
                </div>
                <div style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "var(--accent-danger, red)" }}>
                    {bilanOperation.errors.length}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary, #888)" }}>
                    Erreur(s)
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="section-title">Journal d'import</h3>
            <div className="log-console">
              {historiqueJournaux.map((log, index) => (
                <div key={index} className={"log-entry " + log.type}>
                  <span className="log-time">[{log.time}]</span> {log.message}
                </div>
              ))}
            </div>
          </div>

          {etape === 4 && (
            <div style={{ marginTop: 24, textAlign: "center" }}>
              <button
                className="btn btn-primary btn-lg"
                onClick={reinitialiserTout}
              >
                Nouvel import
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
