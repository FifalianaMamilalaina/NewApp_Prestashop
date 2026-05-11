/**
 * Page Principale : Importation CSV
 * 
 * Cette page permet d'importer des fichiers CSV vers PrestaShop.
 * Elle détecte automatiquement le type de fichier (produits, déclinaisons, clients)
 * et transforme les données françaises en format PrestaShop.
 * 
 * Les 4 étapes :
 * 1. Choisir et déposer un fichier CSV
 * 2. Vérifier les correspondances de colonnes + prévisualiser
 * 3. Lancer l'import (avec barre de progression)
 * 4. Voir le bilan final
 */
import { useState, useRef, useCallback } from 'react';
import { Upload, FileSpreadsheet, Check, X } from 'lucide-react';

// Nos services
import { analyserFichierCsv, CORRESPONDANCES_SUGGEREES } from '../services/csvParser';
import { construireXmlRessource, obtenirRessourceSinguliere, obtenirChampsLangue } from '../services/xmlBuilder';
import { requetePost, requeteGet } from '../services/prestashopApi';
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
} from '../services/dataTransformer';


export default function ImportPage() {

  // ===== ÉTATS (variables qui déclenchent un rafraîchissement visuel) =====
  const [etape, setEtape] = useState(1);
  const [fichierSelectionne, setFichierSelectionne] = useState(null);
  const [donneesEnMemoire, setDonneesEnMemoire] = useState(null);
  const [typeFichierDetecte, setTypeFichierDetecte] = useState('inconnu');
  const [correspondancesColonnes, setCorrespondancesColonnes] = useState({});
  const [survolDragAndDrop, setSurvolDragAndDrop] = useState(false);
  const [enCoursDImport, setEnCoursDImport] = useState(false);
  const [progressionImport, setProgressionImport] = useState({ current: 0, total: 0 });
  const [bilanOperation, setBilanOperation] = useState({ success: 0, errors: [] });
  const [historiqueJournaux, setHistoriqueJournaux] = useState([]);
  const referenceFichier = useRef(null);


  // ===== JOURNAL (pour afficher ce qui se passe en temps réel) =====
  const ajouterJournal = useCallback((message, type = 'info') => {
    let heure = new Date().toLocaleTimeString('fr-FR');
    setHistoriqueJournaux(anciennes => [...anciennes, { message, type, time: heure }]);
  }, []);


  // ===== ÉTAPE 1 : CHARGEMENT DU FICHIER =====

  /**
   * Quand l'utilisateur dépose ou sélectionne un fichier CSV
   */
  const traiterNouveauFichier = async (fichier) => {
    // Vérifier que c'est bien un fichier CSV
    if (!fichier || !fichier.name.endsWith('.csv')) {
      ajouterJournal('Erreur : veuillez sélectionner un fichier .csv', 'error');
      return;
    }

    setFichierSelectionne(fichier);

    try {
      // Lire le contenu du CSV
      let resultatAnalyse = await analyserFichierCsv(fichier);
      setDonneesEnMemoire(resultatAnalyse);
      ajouterJournal(resultatAnalyse.nombreLignes + ' lignes détectées dans le fichier.', 'success');

      // Détecter automatiquement le type de fichier
      let typeDetecte = detecterTypeFichier(resultatAnalyse.enTetes);
      setTypeFichierDetecte(typeDetecte);
      ajouterJournal('Type de fichier détecté : ' + typeDetecte, 'info');

      // Charger les correspondances automatiques selon le type
      let correspondancesAuto = {};

      if (typeDetecte === 'produits') {
        correspondancesAuto = CORRESPONDANCES_SUGGEREES['products'] || {};
      } else if (typeDetecte === 'declinaisons') {
        correspondancesAuto = CORRESPONDANCES_SUGGEREES['declinaisons'] || {};
      } else if (typeDetecte === 'clients') {
        correspondancesAuto = CORRESPONDANCES_SUGGEREES['clients_commandes'] || {};
      }

      // Pour chaque en-tête du CSV, essayer de trouver une correspondance
      let liensAutomatiques = {};
      for (let i = 0; i < resultatAnalyse.enTetes.length; i++) {
        let entete = resultatAnalyse.enTetes[i];
        let enteteMinuscule = entete.toLowerCase().replace(/[\s-]/g, '_');

        if (correspondancesAuto[entete]) {
          liensAutomatiques[entete] = correspondancesAuto[entete];
        } else if (correspondancesAuto[enteteMinuscule]) {
          liensAutomatiques[entete] = correspondancesAuto[enteteMinuscule];
        } else {
          liensAutomatiques[entete] = entete;
        }
      }

      setCorrespondancesColonnes(liensAutomatiques);
      setEtape(2); // Passer à l'étape de vérification

    } catch (erreur) {
      ajouterJournal('Erreur de lecture du fichier : ' + erreur.message, 'error');
    }
  };

  // Gestion du drag & drop
  const gererDepotFichier = (evenement) => {
    evenement.preventDefault();
    setSurvolDragAndDrop(false);
    traiterNouveauFichier(evenement.dataTransfer.files[0]);
  };
  const gererSurvolFichier = (evenement) => {
    evenement.preventDefault();
    setSurvolDragAndDrop(true);
  };


  // ===== ÉTAPE 3 : LANCEMENT DE L'IMPORT =====

  /**
   * Import des PRODUITS (fichier 1)
   * 
   * Étapes simples :
   * 1. Transformer les données (TTC→HT, dates, catégories...)
   * 2. Pour chaque produit transformé, créer le XML et l'envoyer à PrestaShop
   */
  const importerProduits = async () => {
    ajouterJournal('Début de la transformation des produits...', 'info');

    // Étape 1 : Transformer toutes les lignes
    let lignesTransformees = await transformerProduits(donneesEnMemoire.lignes, ajouterJournal);

    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });

    let nbSucces = 0;
    let listeErreurs = [];

    // Étape 2 : Envoyer chaque produit un par un
    for (let i = 0; i < lignesTransformees.length; i++) {
      let produit = lignesTransformees[i];

      try {
        // Ajouter les valeurs par défaut obligatoires pour PrestaShop
        produit.active = produit.active || 1;
        produit.available_for_order = produit.available_for_order || 1;
        produit.show_price = produit.show_price || 1;
        produit.visibility = produit.visibility || 'both';
        produit.state = 1;
        produit.indexed = 1;

        // Ajouter la date de création si absente
        if (!produit.date_add) {
          let maintenant = new Date();
          let pad = (n) => String(n).padStart(2, '0');
          produit.date_add = maintenant.getFullYear() + '-' + pad(maintenant.getMonth() + 1) + '-' + pad(maintenant.getDate()) + ' ' + pad(maintenant.getHours()) + ':' + pad(maintenant.getMinutes()) + ':' + pad(maintenant.getSeconds());
        }

        // Gérer la catégorie par défaut
        if (!produit.id_category_default) {
          produit.id_category_default = 2;
        }

        // Construire le XML des catégories associées
        let idCat = String(produit.id_category_default);
        produit.associations_xml = `  <associations>
    <categories>
      <category><id>${idCat}</id></category>
    </categories>
  </associations>`;

        // Générer le link_rewrite à partir du nom (pour l'URL du produit)
        if (produit.name && !produit.link_rewrite) {
          produit.link_rewrite = produit.name
            .toLowerCase()
            .replace(/[àáâãäå]/g, 'a')
            .replace(/[èéêë]/g, 'e')
            .replace(/[ìíîï]/g, 'i')
            .replace(/[òóôõö]/g, 'o')
            .replace(/[ùúûü]/g, 'u')
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
        }

        // Construire le XML et envoyer à PrestaShop
        let champsLangue = obtenirChampsLangue('products');
        let xmlProduit = construireXmlRessource('product', produit, { champsLangue: champsLangue });
        let reponse = await requetePost('products', xmlProduit);

        // Récupérer l'ID du produit créé pour mettre à jour le stock si besoin
        let idProduitCree = reponse.documentElement.querySelector('product > id');
        if (idProduitCree) {
          ajouterJournal('Produit créé avec ID ' + idProduitCree.textContent, 'success');
        }

        nbSucces++;
      } catch (erreur) {
        listeErreurs.push('Ligne ' + (i + 1) + ': ' + erreur.message);
        ajouterJournal('Erreur ligne ' + (i + 1) + ': ' + erreur.message, 'error');
      }

      // Mettre à jour la barre de progression
      setProgressionImport({ current: i + 1, total: total });
      setBilanOperation({ success: nbSucces, errors: listeErreurs });
    }

    return { success: nbSucces, errors: listeErreurs };
  };

  /**
   * Import des DÉCLINAISONS (fichier 2)
   * 
   * Étapes simples :
   * 1. Transformer les données
   * 2. Pour les produits sans déclinaison : juste mettre à jour le stock
   * 3. Pour les produits avec déclinaison :
   *    a. Trouver ou créer le groupe d'attribut (taille, couleur)
   *    b. Trouver ou créer l'attribut (ngoza, kely, mainty, fotsy)
   *    c. Créer la combinaison liée au produit
   *    d. Mettre à jour le stock de la combinaison
   */
  const importerDeclinaisons = async () => {
    ajouterJournal('Début du traitement des déclinaisons...', 'info');

    let lignesTransformees = await transformerDeclinaisons(donneesEnMemoire.lignes, ajouterJournal);

    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });

    let nbSucces = 0;
    let listeErreurs = [];

    // Cache pour stocker les groupes d'attributs et attributs déjà créés
    let cacheGroupesAttributs = {}; // Ex: { "taille": 5 }
    let cacheAttributs = {};         // Ex: { "taille_ngoza": 12 }

    for (let i = 0; i < lignesTransformees.length; i++) {
      let ligne = lignesTransformees[i];

      try {
        // D'abord, trouver l'ID du produit parent via sa référence
        let idProduit = await trouverProduitParReference(ligne.reference);
        if (!idProduit) {
          throw new Error('Produit avec référence "' + ligne.reference + '" non trouvé dans PrestaShop');
        }

        if (ligne.estDeclinaison) {
          // ----- CAS 1 : C'est une vraie déclinaison -----
          ajouterJournal('Création déclinaison "' + ligne.nomAttribut + '" pour produit ref "' + ligne.reference + '"...', 'info');

          // Étape A : Trouver ou créer le groupe d'attribut
          let idGroupe;
          if (cacheGroupesAttributs[ligne.nomGroupeAttribut]) {
            idGroupe = cacheGroupesAttributs[ligne.nomGroupeAttribut];
          } else {
            idGroupe = await trouverOuCreerGroupeAttribut(ligne.nomGroupeAttribut);
            cacheGroupesAttributs[ligne.nomGroupeAttribut] = idGroupe;
          }

          // Étape B : Trouver ou créer l'attribut
          let cleAttribut = ligne.nomGroupeAttribut + '_' + ligne.nomAttribut;
          let idAttribut;
          if (cacheAttributs[cleAttribut]) {
            idAttribut = cacheAttributs[cleAttribut];
          } else {
            idAttribut = await trouverOuCreerAttribut(ligne.nomAttribut, idGroupe);
            cacheAttributs[cleAttribut] = idAttribut;
          }

          // Étape C : Créer la combinaison
          // Calculer l'impact prix (différence entre le prix de la déclinaison et le prix du produit parent)
          let prixImpact = 0; // Par défaut pas d'impact prix
          if (ligne.prixTTC > 0) {
            // On récupère le prix du produit parent pour calculer la différence
            try {
              let reponseProduit = await requeteGet('products', idProduit, 'display=full');
              let prixParent = parseFloat(reponseProduit.documentElement.querySelector('product > price').textContent);
              // Convertir le prix TTC de la déclinaison en HT (on utilise le même taux)
              let prixHTDeclinaison = ligne.prixTTC / 1.1165; // approximation
              prixImpact = Math.round((prixHTDeclinaison - prixParent) * 1000000) / 1000000;
            } catch (e) {
              ajouterJournal('Impossible de calculer l\'impact prix, mis à 0', 'warning');
            }
          }

          let xmlCombinaison = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<combination>
  <id_product>${idProduit}</id_product>
  <reference>${ligne.reference}_${ligne.nomAttribut}</reference>
  <price>${prixImpact}</price>
  <minimal_quantity>1</minimal_quantity>
  <associations>
    <product_option_values>
      <product_option_value><id>${idAttribut}</id></product_option_value>
    </product_option_values>
  </associations>
</combination>
</prestashop>`;

          let reponseCombi = await requetePost('combinations', xmlCombinaison);
          let idCombinaison = reponseCombi.documentElement.querySelector('combination > id').textContent;
          ajouterJournal('Combinaison créée avec ID ' + idCombinaison, 'success');

          // Étape D : Mettre à jour le stock de cette combinaison
          if (ligne.stock > 0) {
            await mettreAJourStockCombinaison(idProduit, idCombinaison, ligne.stock);
          }

        } else {
          // ----- CAS 2 : Produit simple, juste mettre à jour le stock -----
          ajouterJournal('Mise à jour du stock pour le produit ref "' + ligne.reference + '"...', 'info');
          await mettreAJourStockProduit(idProduit, ligne.stock);
        }

        nbSucces++;
      } catch (erreur) {
        listeErreurs.push('Ligne ' + (i + 1) + ': ' + erreur.message);
        ajouterJournal('Erreur ligne ' + (i + 1) + ': ' + erreur.message, 'error');
      }

      setProgressionImport({ current: i + 1, total: total });
      setBilanOperation({ success: nbSucces, errors: listeErreurs });
    }

    return { success: nbSucces, errors: listeErreurs };
  };

  /**
   * Import des CLIENTS + COMMANDES (fichier 3)
   * 
   * Pour chaque ligne :
   * 1. Créer le client (ou le retrouver s'il existe déjà)
   * 2. Créer son adresse
   * 3. Créer un panier (cart) avec les produits achetés
   * 4. Créer la commande
   */
  const importerClientsCommandes = async () => {
    ajouterJournal('Début du traitement des clients et commandes...', 'info');

    let lignesTransformees = await transformerClientsCommandes(donneesEnMemoire.lignes, ajouterJournal);

    let total = lignesTransformees.length;
    setProgressionImport({ current: 0, total: total });

    let nbSucces = 0;
    let listeErreurs = [];

    // Cache pour ne pas recréer un client qui existe déjà
    let cacheClients = {}; // Ex: { "rakoto@yopmail.com": 42 }

    for (let i = 0; i < lignesTransformees.length; i++) {
      let ligne = lignesTransformees[i];

      try {
        // ---- Étape 1 : Créer ou retrouver le client ----
        let idClient;
        if (cacheClients[ligne.email]) {
          idClient = cacheClients[ligne.email];
          ajouterJournal('Client "' + ligne.nom + '" déjà existant (ID ' + idClient + ')', 'info');
        } else {
          idClient = await trouverOuCreerClient(ligne);
          cacheClients[ligne.email] = idClient;
        }

        // ---- Étape 2 : Créer l'adresse ----
        let idAdresse = await creerAdresse(idClient, ligne);

        // ---- Étape 3 : Créer le panier ----
        let idPanier = await creerPanier(idClient, idAdresse, ligne);

        // ---- Étape 4 : Créer la commande ----
        await creerCommande(idClient, idAdresse, idPanier, ligne);

        nbSucces++;
        ajouterJournal('Commande pour "' + ligne.nom + '" créée avec succès !', 'success');

      } catch (erreur) {
        listeErreurs.push('Ligne ' + (i + 1) + ': ' + erreur.message);
        ajouterJournal('Erreur ligne ' + (i + 1) + ': ' + erreur.message, 'error');
      }

      setProgressionImport({ current: i + 1, total: total });
      setBilanOperation({ success: nbSucces, errors: listeErreurs });
    }

    return { success: nbSucces, errors: listeErreurs };
  };


  // ===== FONCTIONS UTILITAIRES POUR L'API PRESTASHOP =====

  /**
   * Cherche un produit par sa référence et retourne son ID
   */
  async function trouverProduitParReference(reference) {
    try {
      let reponse = await requeteGet('products', null, 'filter[reference]=' + encodeURIComponent(reference) + '&display=full');
      let produit = reponse.documentElement.querySelector('product');
      if (produit) {
        return produit.querySelector('id').textContent;
      }
      return null;
    } catch (erreur) {
      console.error('Erreur recherche produit par référence:', erreur);
      return null;
    }
  }

  /**
   * Cherche ou crée un groupe d'attribut (ex: "taille", "couleur")
   */
  async function trouverOuCreerGroupeAttribut(nomGroupe) {
    try {
      // Chercher si le groupe existe déjà
      let reponse = await requeteGet('product_options', null, 'display=full');
      let groupes = reponse.documentElement.querySelectorAll('product_option');

      for (let groupe of groupes) {
        let baliseNom = groupe.querySelector('name > language');
        if (baliseNom && baliseNom.textContent.trim().toLowerCase() === nomGroupe.toLowerCase()) {
          return groupe.querySelector('id').textContent;
        }
      }

      // Si pas trouvé, on le crée
      let linkRewrite = nomGroupe.toLowerCase().replace(/[^a-z0-9]/g, '-');
      let xmlGroupe = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<product_option>
  <is_color_group>0</is_color_group>
  <group_type>select</group_type>
  <name><language id="1"><![CDATA[${nomGroupe}]]></language></name>
  <public_name><language id="1"><![CDATA[${nomGroupe}]]></language></public_name>
</product_option>
</prestashop>`;

      let resultat = await requetePost('product_options', xmlGroupe);
      let idCree = resultat.documentElement.querySelector('product_option > id').textContent;
      ajouterJournal('Groupe d\'attribut "' + nomGroupe + '" créé (ID ' + idCree + ')', 'success');
      return idCree;

    } catch (erreur) {
      throw new Error('Impossible de créer le groupe d\'attribut "' + nomGroupe + '": ' + erreur.message);
    }
  }

  /**
   * Cherche ou crée un attribut (ex: "ngoza" dans le groupe "taille")
   */
  async function trouverOuCreerAttribut(nomAttribut, idGroupe) {
    try {
      // Chercher si l'attribut existe déjà dans ce groupe
      let reponse = await requeteGet('product_option_values', null, 'display=full&filter[id_attribute_group]=' + idGroupe);
      let attributs = reponse.documentElement.querySelectorAll('product_option_value');

      for (let attribut of attributs) {
        let baliseNom = attribut.querySelector('name > language');
        if (baliseNom && baliseNom.textContent.trim().toLowerCase() === nomAttribut.toLowerCase()) {
          return attribut.querySelector('id').textContent;
        }
      }

      // Si pas trouvé, on le crée
      let xmlAttribut = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<product_option_value>
  <id_attribute_group>${idGroupe}</id_attribute_group>
  <name><language id="1"><![CDATA[${nomAttribut}]]></language></name>
</product_option_value>
</prestashop>`;

      let resultat = await requetePost('product_option_values', xmlAttribut);
      let idCree = resultat.documentElement.querySelector('product_option_value > id').textContent;
      ajouterJournal('Attribut "' + nomAttribut + '" créé (ID ' + idCree + ')', 'success');
      return idCree;

    } catch (erreur) {
      throw new Error('Impossible de créer l\'attribut "' + nomAttribut + '": ' + erreur.message);
    }
  }

  /**
   * Met à jour le stock d'un produit simple (sans déclinaison)
   */
  async function mettreAJourStockProduit(idProduit, quantite) {
    try {
      // Récupérer le stock_available existant pour ce produit
      let reponse = await requeteGet('stock_availables', null, 'filter[id_product]=' + idProduit + '&display=full');
      let stock = reponse.documentElement.querySelector('stock_available');

      if (stock) {
        let idStock = stock.querySelector('id').textContent;
        let idProd = stock.querySelector('id_product').textContent;
        let idAttr = stock.querySelector('id_product_attribute').textContent;
        let idShop = stock.querySelector('id_shop').textContent;
        let idShopGroup = stock.querySelector('id_shop_group').textContent;
        let outOfStock = stock.querySelector('out_of_stock').textContent;
        let dependsOnStock = stock.querySelector('depends_on_stock').textContent;

        let xmlStock = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<stock_available>
  <id>${idStock}</id>
  <id_product>${idProd}</id_product>
  <id_product_attribute>${idAttr}</id_product_attribute>
  <id_shop>${idShop}</id_shop>
  <id_shop_group>${idShopGroup}</id_shop_group>
  <quantity>${quantite}</quantity>
  <depends_on_stock>${dependsOnStock}</depends_on_stock>
  <out_of_stock>${outOfStock}</out_of_stock>
</stock_available>
</prestashop>`;

        let { requetePut } = await import('../services/prestashopApi');
        await requetePut('stock_availables', idStock, xmlStock);
        ajouterJournal('Stock mis à jour : ' + quantite + ' unités', 'success');
      }
    } catch (erreur) {
      ajouterJournal('Erreur mise à jour stock : ' + erreur.message, 'warning');
    }
  }

  /**
   * Met à jour le stock d'une combinaison
   */
  async function mettreAJourStockCombinaison(idProduit, idCombinaison, quantite) {
    try {
      // Chercher le stock_available pour cette combinaison spécifique
      let reponse = await requeteGet('stock_availables', null, 'filter[id_product]=' + idProduit + '&filter[id_product_attribute]=' + idCombinaison + '&display=full');
      let stock = reponse.documentElement.querySelector('stock_available');

      if (stock) {
        let idStock = stock.querySelector('id').textContent;
        let idShop = stock.querySelector('id_shop').textContent;
        let idShopGroup = stock.querySelector('id_shop_group').textContent;
        let outOfStock = stock.querySelector('out_of_stock').textContent;
        let dependsOnStock = stock.querySelector('depends_on_stock').textContent;

        let xmlStock = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<stock_available>
  <id>${idStock}</id>
  <id_product>${idProduit}</id_product>
  <id_product_attribute>${idCombinaison}</id_product_attribute>
  <id_shop>${idShop}</id_shop>
  <id_shop_group>${idShopGroup}</id_shop_group>
  <quantity>${quantite}</quantity>
  <depends_on_stock>${dependsOnStock}</depends_on_stock>
  <out_of_stock>${outOfStock}</out_of_stock>
</stock_available>
</prestashop>`;

        let { requetePut } = await import('../services/prestashopApi');
        await requetePut('stock_availables', idStock, xmlStock);
        ajouterJournal('Stock combinaison mis à jour : ' + quantite + ' unités', 'success');
      }
    } catch (erreur) {
      ajouterJournal('Erreur stock combinaison : ' + erreur.message, 'warning');
    }
  }

  /**
   * Cherche un client par email, ou le crée s'il n'existe pas
   */
  async function trouverOuCreerClient(ligne) {
    try {
      // Chercher si le client existe déjà par email
      let reponse = await requeteGet('customers', null, 'filter[email]=' + encodeURIComponent(ligne.email) + '&display=full');
      let clientExistant = reponse.documentElement.querySelector('customer');

      if (clientExistant) {
        let idClient = clientExistant.querySelector('id').textContent;
        ajouterJournal('Client "' + ligne.nom + '" trouvé (ID ' + idClient + ')', 'info');
        return idClient;
      }

      // Sinon, créer le client
      let xmlClient = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<customer>
  <lastname><![CDATA[${ligne.nom}]]></lastname>
  <firstname><![CDATA[Client]]></firstname>
  <email><![CDATA[${ligne.email}]]></email>
  <passwd><![CDATA[${ligne.motDePasse}]]></passwd>
  <active>1</active>
</customer>
</prestashop>`;

      let resultat = await requetePost('customers', xmlClient);
      let idCree = resultat.documentElement.querySelector('customer > id').textContent;
      ajouterJournal('Client "' + ligne.nom + '" créé (ID ' + idCree + ')', 'success');
      return idCree;

    } catch (erreur) {
      throw new Error('Impossible de créer le client "' + ligne.nom + '": ' + erreur.message);
    }
  }

  /**
   * Crée une adresse pour un client
   */
  async function creerAdresse(idClient, ligne) {
    try {
      let xmlAdresse = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<address>
  <id_customer>${idClient}</id_customer>
  <id_country>8</id_country>
  <alias><![CDATA[Adresse principale]]></alias>
  <lastname><![CDATA[${ligne.nom}]]></lastname>
  <firstname><![CDATA[Client]]></firstname>
  <address1><![CDATA[${ligne.adresse}]]></address1>
  <city><![CDATA[${ligne.adresse}]]></city>
  <postcode>00000</postcode>
</address>
</prestashop>`;

      let resultat = await requetePost('addresses', xmlAdresse);
      let idCree = resultat.documentElement.querySelector('address > id').textContent;
      ajouterJournal('Adresse créée (ID ' + idCree + ')', 'success');
      return idCree;

    } catch (erreur) {
      throw new Error('Impossible de créer l\'adresse : ' + erreur.message);
    }
  }

  /**
   * Crée un panier (cart) avec les produits achetés
   */
  async function creerPanier(idClient, idAdresse, ligne) {
    try {
      // Construire la liste des produits du panier
      let xmlProduitsPanier = '';
      for (let achat of ligne.achats) {
        // Trouver l'ID du produit par sa référence
        let idProduit = await trouverProduitParReference(achat.reference);
        if (idProduit) {
          // Si le produit a une variante, trouver l'ID de la combinaison
          let idCombinaison = 0;
          if (achat.variante && achat.variante !== '') {
            // On cherche la combinaison par sa référence construite
            try {
              let refCombi = achat.reference + '_' + achat.variante;
              let reponseCombi = await requeteGet('combinations', null, 'filter[reference]=' + encodeURIComponent(refCombi) + '&display=full');
              let combi = reponseCombi.documentElement.querySelector('combination');
              if (combi) {
                idCombinaison = combi.querySelector('id').textContent;
              }
            } catch (e) {
              // Pas grave, on met 0
            }
          }

          // Ajouter le produit avec sa quantité
          for (let q = 0; q < achat.quantite; q++) {
            xmlProduitsPanier += `<cart_row><id_product>${idProduit}</id_product><id_product_attribute>${idCombinaison}</id_product_attribute><id_address_delivery>${idAdresse}</id_address_delivery><quantity>${achat.quantite}</quantity></cart_row>`;
            break; // On n'a besoin que d'une seule ligne avec la bonne quantité
          }
        } else {
          ajouterJournal('Produit ref "' + achat.reference + '" non trouvé pour le panier', 'warning');
        }
      }

      let xmlPanier = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<cart>
  <id_customer>${idClient}</id_customer>
  <id_address_delivery>${idAdresse}</id_address_delivery>
  <id_address_invoice>${idAdresse}</id_address_invoice>
  <id_currency>1</id_currency>
  <id_lang>1</id_lang>
  <associations>
    <cart_rows>
      ${xmlProduitsPanier}
    </cart_rows>
  </associations>
</cart>
</prestashop>`;

      let resultat = await requetePost('carts', xmlPanier);
      let idCree = resultat.documentElement.querySelector('cart > id').textContent;
      ajouterJournal('Panier créé (ID ' + idCree + ')', 'success');
      return idCree;

    } catch (erreur) {
      throw new Error('Impossible de créer le panier : ' + erreur.message);
    }
  }

  /**
   * Crée la commande finale
   */
  async function creerCommande(idClient, idAdresse, idPanier, ligne) {
    try {
      // Résoudre l'état de la commande
      let idEtatCommande = await resoudreEtatCommande(ligne.etatTexte);

      // Calculer le total de la commande
      let totalCommande = 0;
      for (let achat of ligne.achats) {
        // On additionne prix × quantité approximatif
        totalCommande += achat.quantite * 10; // prix approximatif car on n'a pas le prix unitaire ici
      }

      let xmlCommande = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<order>
  <id_address_delivery>${idAdresse}</id_address_delivery>
  <id_address_invoice>${idAdresse}</id_address_invoice>
  <id_cart>${idPanier}</id_cart>
  <id_currency>1</id_currency>
  <id_lang>1</id_lang>
  <id_customer>${idClient}</id_customer>
  <id_carrier>1</id_carrier>
  <current_state>${idEtatCommande}</current_state>
  <module><![CDATA[ps_cashondelivery]]></module>
  <payment><![CDATA[Paiement à la livraison]]></payment>
  <total_paid>${totalCommande}</total_paid>
  <total_paid_real>${totalCommande}</total_paid_real>
  <total_products>${totalCommande}</total_products>
  <total_products_wt>${totalCommande}</total_products_wt>
  <conversion_rate>1</conversion_rate>
</order>
</prestashop>`;

      let resultat = await requetePost('orders', xmlCommande);
      let idCree = resultat.documentElement.querySelector('order > id').textContent;
      ajouterJournal('Commande créée (ID ' + idCree + ') - état: ' + ligne.etatTexte, 'success');
      return idCree;

    } catch (erreur) {
      throw new Error('Impossible de créer la commande : ' + erreur.message);
    }
  }

  /**
   * Résout le texte d'état de commande vers un ID PrestaShop
   * Ex: "paiement accepté" → 2, "en attente paiement à la livraison" → 10
   */
  async function resoudreEtatCommande(texteEtat) {
    if (!texteEtat || texteEtat.trim() === '') return 1; // Par défaut: "En attente"

    try {
      let reponse = await requeteGet('order_states', null, 'display=full');
      let etats = reponse.documentElement.querySelectorAll('order_state');

      let texteMinuscule = texteEtat.toLowerCase().trim();

      for (let etat of etats) {
        let baliseNom = etat.querySelector('name > language');
        if (baliseNom) {
          let nomEtat = baliseNom.textContent.toLowerCase().trim();
          // Comparaison approximative (contient le texte)
          if (nomEtat.includes(texteMinuscule) || texteMinuscule.includes(nomEtat)) {
            return etat.querySelector('id').textContent;
          }
        }
      }

      // Correspondances manuelles courantes
      if (texteMinuscule.includes('paiement accepté') || texteMinuscule.includes('payé')) return 2;
      if (texteMinuscule.includes('erreur') || texteMinuscule.includes('échec')) return 8;
      if (texteMinuscule.includes('attente') || texteMinuscule.includes('livraison')) return 10;
      if (texteMinuscule.includes('annulé')) return 6;

      return 1; // Par défaut
    } catch (erreur) {
      console.error('Erreur résolution état commande:', erreur);
      return 1;
    }
  }


  // ===== FONCTION PRINCIPALE DE LANCEMENT =====

  const demarrerImportation = async () => {
    if (!donneesEnMemoire) return;

    setEtape(3);
    setEnCoursDImport(true);
    setBilanOperation({ success: 0, errors: [] });
    viderCaches(); // Vider les caches au début de chaque import

    let bilan;

    // Lancer le bon import selon le type de fichier détecté
    if (typeFichierDetecte === 'produits') {
      bilan = await importerProduits();
    } else if (typeFichierDetecte === 'declinaisons') {
      bilan = await importerDeclinaisons();
    } else if (typeFichierDetecte === 'clients') {
      bilan = await importerClientsCommandes();
    } else {
      // Type inconnu : on essaie quand même comme des produits
      ajouterJournal('Type de fichier non reconnu, tentative en mode produits...', 'warning');
      bilan = await importerProduits();
    }

    setEnCoursDImport(false);
    setEtape(4);
    ajouterJournal(
      'Import terminé : ' + bilan.success + ' réussite(s), ' + bilan.errors.length + ' erreur(s)',
      bilan.success > 0 ? 'success' : 'error'
    );
  };


  // ===== REMISE À ZÉRO =====
  const reinitialiserTout = () => {
    setEtape(1);
    setFichierSelectionne(null);
    setDonneesEnMemoire(null);
    setTypeFichierDetecte('inconnu');
    setCorrespondancesColonnes({});
    setProgressionImport({ current: 0, total: 0 });
    setBilanOperation({ success: 0, errors: [] });
    setHistoriqueJournaux([]);
  };


  // ===== INTERFACE HTML (JSX) =====

  // Les 4 étapes affichées en haut de la page
  let etapesAffichage = [
    { num: 1, texte: 'Fichier CSV' },
    { num: 2, texte: 'Vérification' },
    { num: 3, texte: 'Import' },
    { num: 4, texte: 'Bilan' },
  ];

  // Libellé du type de fichier détecté
  let libelleTypeFichier = 'Inconnu';
  if (typeFichierDetecte === 'produits') libelleTypeFichier = '📦 Produits (avec prix TTC, catégories...)';
  if (typeFichierDetecte === 'declinaisons') libelleTypeFichier = '🎨 Déclinaisons (tailles, couleurs, stocks...)';
  if (typeFichierDetecte === 'clients') libelleTypeFichier = '👤 Clients & Commandes (avec achats...)';


  return (
    <div>
      {/* En-tête de la page */}
      <div className="page-header">
        <h2>Import CSV vers PrestaShop</h2>
        <p>Déposez votre fichier CSV — le système détecte automatiquement le type et transforme les données</p>
      </div>

      {/* Indicateur d'étapes */}
      <div className="steps-indicator">
        {etapesAffichage.map((uneEtape, index) => (
          <div key={uneEtape.num} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className={`step-item ${etape === uneEtape.num ? 'active' : ''} ${etape > uneEtape.num ? 'completed' : ''}`}>
              {etape > uneEtape.num ? <Check size={14} /> : uneEtape.num}
              <span>{uneEtape.texte}</span>
            </div>
            {index < etapesAffichage.length - 1 && (
              <div className={`step-connector ${etape > uneEtape.num ? 'completed' : ''}`}></div>
            )}
          </div>
        ))}
      </div>


      {/* ===== ÉTAPE 1 : Sélection du fichier ===== */}
      {etape === 1 && (
        <>
          <div
            className={`drop-zone ${survolDragAndDrop ? 'drag-over' : ''}`}
            onDrop={gererDepotFichier}
            onDragOver={gererSurvolFichier}
            onDragLeave={() => setSurvolDragAndDrop(false)}
            onClick={() => referenceFichier.current?.click()}
          >
            <div className="drop-zone-icon">
              <FileSpreadsheet size={48} style={{ opacity: 0.4 }} />
            </div>
            <h3>Déposez votre fichier CSV ici</h3>
            <p>ou cliquez pour sélectionner • Le type sera détecté automatiquement</p>
            <input
              ref={referenceFichier}
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={e => traiterNouveauFichier(e.target.files[0])}
            />
          </div>

          <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
            <h3 className="section-title">Types de fichiers supportés</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-md)' }}>
              <div style={{ padding: 'var(--space-md)', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                <strong>📦 Fichier Produits</strong>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  nom, reference, prix_ttc, Taxe, categorie, prix_achat
                </p>
              </div>
              <div style={{ padding: 'var(--space-md)', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                <strong>🎨 Fichier Déclinaisons</strong>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  reference, specificité, karazany, stock_initial, prix_vente_ttc
                </p>
              </div>
              <div style={{ padding: 'var(--space-md)', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                <strong>👤 Fichier Clients & Commandes</strong>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  nom, email, pwd, adresse, achat, etat
                </p>
              </div>
            </div>
          </div>
        </>
      )}


      {/* ===== ÉTAPE 2 : Vérification et prévisualisation ===== */}
      {etape === 2 && donneesEnMemoire && (
        <>
          {/* Info fichier chargé */}
          <div className="file-info">
            <span className="file-info-icon"></span>
            <div className="file-info-details">
              <h4>{fichierSelectionne.name}</h4>
              <span>
                {donneesEnMemoire.nombreLignes} lignes • {donneesEnMemoire.enTetes.length} colonnes •
                Type détecté : <strong>{libelleTypeFichier}</strong>
              </span>
            </div>
            <button className="file-info-remove" onClick={reinitialiserTout} title="Annuler">
              <X size={18} />
            </button>
          </div>

          {/* Tableau de prévisualisation */}
          <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
            <h3 className="section-title">Aperçu des données (5 premières lignes)</h3>
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    {donneesEnMemoire.enTetes.map(entete => <th key={entete}>{entete}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {donneesEnMemoire.lignes.slice(0, 5).map((ligne, index) => (
                    <tr key={index}>
                      {donneesEnMemoire.enTetes.map(entete => <td key={entete}>{ligne[entete]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Explication des transformations qui seront appliquées */}
          {typeFichierDetecte === 'produits' && (
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
              <h3 className="section-title">Transformations automatiques</h3>
              <ul style={{ fontSize: 14, lineHeight: 2, paddingLeft: 20 }}>
                <li><strong>nom</strong> → name (nom du produit)</li>
                <li><strong>prix_ttc</strong> → price (converti en HT, virgule → point)</li>
                <li><strong>Taxe</strong> → id_tax_rules_group (recherche du groupe de taxe)</li>
                <li><strong>categorie</strong> → id_category_default (recherche ou création de la catégorie)</li>
                <li><strong>prix_achat</strong> → wholesale_price (virgule → point)</li>
                <li><strong>date_availability_produit</strong> → available_date (DD/MM/YYYY → YYYY-MM-DD)</li>
              </ul>
            </div>
          )}

          {typeFichierDetecte === 'declinaisons' && (
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
              <h3 className="section-title">Transformations automatiques</h3>
              <ul style={{ fontSize: 14, lineHeight: 2, paddingLeft: 20 }}>
                <li><strong>reference</strong> → recherche du produit parent</li>
                <li><strong>specificité</strong> → création du groupe d'attribut (taille, couleur...)</li>
                <li><strong>karazany</strong> → création de l'attribut (ngoza, kely, mainty...)</li>
                <li><strong>stock_initial</strong> → mise à jour du stock</li>
                <li><strong>prix_vente_ttc</strong> → calcul de l'impact prix sur la combinaison</li>
                <li>Les lignes sans spécificité = simple mise à jour du stock</li>
              </ul>
            </div>
          )}

          {typeFichierDetecte === 'clients' && (
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
              <h3 className="section-title">Transformations automatiques</h3>
              <ul style={{ fontSize: 14, lineHeight: 2, paddingLeft: 20 }}>
                <li><strong>nom</strong> + <strong>email</strong> + <strong>pwd</strong> → création du client</li>
                <li><strong>adresse</strong> → création de l'adresse du client</li>
                <li><strong>achat</strong> → panier avec les produits (référence, quantité, variante)</li>
                <li><strong>etat</strong> → état de la commande (paiement accepté, en attente...)</li>
                <li>Si le client existe déjà (même email), il ne sera pas recréé</li>
              </ul>
            </div>
          )}

          {/* Boutons d'action */}
          <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={reinitialiserTout}>Annuler</button>
            <button className="btn btn-primary btn-lg" onClick={demarrerImportation}>
              <Upload size={18} />
              Lancer l'import ({donneesEnMemoire.nombreLignes} lignes)
            </button>
          </div>
        </>
      )}


      {/* ===== ÉTAPES 3 & 4 : Progression et Bilan ===== */}
      {(etape === 3 || etape === 4) && (
        <>
          <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
            <h3 className="section-title">
              {enCoursDImport ? 'Import en cours...' : 'Import terminé !'}
            </h3>

            {/* Barre de progression */}
            <div className="progress-bar-wrapper">
              <div
                className="progress-bar"
                style={{
                  width: progressionImport.total > 0
                    ? (progressionImport.current / progressionImport.total) * 100 + '%'
                    : '0%',
                  background: etape === 4 && bilanOperation.errors.length > 0 
                    ? 'linear-gradient(90deg, var(--accent-warning), var(--accent-danger))' 
                    : undefined
                }}
              ></div>
            </div>
            <div className="progress-text">
              {progressionImport.current} / {progressionImport.total} éléments traités
            </div>

            {/* Compteurs succès/erreurs */}
            {etape === 4 && (
              <div style={{
                display: 'flex', gap: 'var(--space-lg)', marginTop: 'var(--space-lg)',
                padding: 'var(--space-md)', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)'
              }}>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-success)' }}>{bilanOperation.success}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Réussite(s)</div>
                </div>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-danger)' }}>{bilanOperation.errors.length}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Erreur(s)</div>
                </div>
              </div>
            )}
          </div>

          {/* Journal / Console */}
          <div className="card">
            <h3 className="section-title">Journal d'import</h3>
            <div className="log-console">
              {historiqueJournaux.map((log, index) => (
                <div key={index} className={`log-entry ${log.type}`}>
                  <span className="log-time">[{log.time}]</span>
                  {log.message}
                </div>
              ))}
            </div>
          </div>

          {/* Bouton pour recommencer */}
          {etape === 4 && (
            <div style={{ marginTop: 'var(--space-lg)', textAlign: 'center' }}>
              <button className="btn btn-primary btn-lg" onClick={reinitialiserTout}>
                Nouvel import
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
