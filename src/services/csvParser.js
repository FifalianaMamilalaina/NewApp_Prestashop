/**
 * Service Analyseur CSV — Analyse les fichiers CSV et prépare les données pour l'import XML
 * 
 * Ce fichier contient les fonctions permettant de lire un fichier téléchargé par l'utilisateur,
 * d'en extraire les colonnes (en-têtes) et les données (lignes brutes), puis de les valider.
 */
import Papa from 'papaparse';

/**
 * Analyse un fichier CSV et retourne les en-têtes (colonnes) + les lignes associées
 * 
 * Cette fonction utilise la bibliothèque "PapaParse" pour lire le contenu physique d'un fichier (.csv).
 * Elle gère l'encodage (UTF-8) et vérifie si le fichier est corrompu (erreurs de guillemets, etc.).
 * 
 * @param {File} fichier - Le fichier physique sélectionné par l'utilisateur
 * @returns {Promise<{enTetes: string[], lignes: object[], nombreLignes: number}>}
 */
export function analyserFichierCsv(fichier) {
  return new Promise((resoudre, rejeter) => {
    Papa.parse(fichier, {
      header: true, // Considère la première ligne comme le titre des colonnes
      skipEmptyLines: true, // Ignore les lignes vides à la fin du fichier pour éviter des bugs
      encoding: 'UTF-8', // Format de lecture standard pour le web
      complete(resultats) {
        // En cas d'erreurs critiques rendant le fichier illisible, on arrête tout
        if (resultats.errors.length > 0) {
          const erreursCritiques = resultats.errors.filter(e => e.type === 'Quotes' || e.type === 'FieldMismatch');
          if (erreursCritiques.length > 0) {
            rejeter(new Error('Erreur CSV : ' + erreursCritiques.map(e => e.message).join(', ')));
            return;
          }
        }
        // Succès de la lecture
        resoudre({
          enTetes: resultats.meta.fields || [],
          lignes: resultats.data,
          nombreLignes: resultats.data.length,
        });
      },
      error(err) {
        rejeter(new Error('Erreur interne de lecture CSV : ' + err.message));
      }
    });
  });
}

/**
 * Applique la correspondance (mapping) : associe les colonnes CSV aux champs attendus par PrestaShop
 * 
 * Cette fonction prend les données brutes du CSV et les réorganise selon ce que l'utilisateur a choisi.
 * Exemple: Si le CSV a une colonne "Prix de base" associée au champ interne "price", l'objet final n'aura que "price".
 * 
 * @param {object[]} lignes - Les lignes de données du CSV extraites
 * @param {object} correspondance - Un dictionnaire des équivalences { nom_colonne_csv: nom_champ_prestashop }
 * @returns {object[]} Les lignes nettoyées et prêtes à l'emploi
 */
export function appliquerCorrespondance(lignes, correspondance) {
  return lignes.map(ligne => {
    const ligneMappee = {}; // L'objet de destination propre
    for (const [colonneCsv, champPrestashop] of Object.entries(correspondance)) {
      // On s'assure que l'utilisateur a bien affecté le champ et que la donnée existait sur cette ligne
      if (champPrestashop && ligne[colonneCsv] !== undefined) {
        ligneMappee[champPrestashop] = ligne[colonneCsv];
      }
    }
    return ligneMappee;
  });
}

/**
 * Valide que les champs strictement obligatoires sont bien présents sur toutes les lignes
 * 
 * @param {object[]} lignes - Les données à vérifier
 * @param {string[]} champsObligatoires - Tableau des noms de champs qui ne peuvent surtout pas être vides
 * @returns {{ valides: object[], erreurs: {ligne: number, champ: string}[] }}
 */
export function validerLignes(lignes, champsObligatoires = []) {
  const valides = [];
  const erreurs = [];

  lignes.forEach((ligne, index) => {
    let aUneErreur = false;
    for (const champ of champsObligatoires) {
      if (!ligne[champ] || ligne[champ].trim() === '') {
        erreurs.push({ ligne: index + 1, champ });
        aUneErreur = true;
      }
    }
    if (!aUneErreur) {
      valides.push(ligne); // Seules les lignes parfaites sont conservées
    }
  });

  return { valides, erreurs };
}

/**
 * Correspondances suggérées pour faciliter la vie de l'utilisateur sur l'interface
 * 
 * Si le nom de la colonne du fichier de l'utilisateur correspond exactement à une de ces clés,
 * l'interface Web pré-chargera le bon champ dynamiquement pour faire gagner du temps.
 */
export const CORRESPONDANCES_SUGGEREES = {
  // ===== PRODUITS (fichier 1 style) =====
  products: {
    // Colonnes anglaises (format PrestaShop natif)
    name: 'name',
    reference: 'reference',
    price: 'price',
    quantity: 'quantity',
    description: 'description',
    description_short: 'description_short',
    id_category_default: 'id_category_default',
    active: 'active',
    weight: 'weight',
    ean13: 'ean13',
    categories: 'categories',
    available_for_order: 'available_for_order',
    show_price: 'show_price',
    // Colonnes françaises (format CSV de l'utilisateur)
    nom: 'nom',                                     // Sera transformé en "name" par dataTransformer
    prix_ttc: 'prix_ttc',                            // Sera converti en prix HT par dataTransformer
    Taxe: 'Taxe',                                    // Sera résolu en id_tax_rules_group
    categorie: 'categorie',                          // Sera résolu en id_category_default
    prix_achat: 'prix_achat',                        // Sera converti en wholesale_price
    date_availability_produit: 'date_availability_produit', // Sera converti en available_date
  },

  // ===== DECLINAISONS (fichier 2 style) =====
  declinaisons: {
    reference: 'reference',
    'specificité': 'specificité',
    specificite: 'specificite',
    karazany: 'karazany',
    stock_initial: 'stock_initial',
    prix_vente_ttc: 'prix_vente_ttc',
  },

  // ===== CLIENTS + COMMANDES (fichier 3 style) =====
  clients_commandes: {
    date: 'date',
    nom: 'nom',
    email: 'email',
    pwd: 'pwd',
    adresse: 'adresse',
    achat: 'achat',
    etat: 'etat',
  },

  // ===== RESSOURCES PRESTASHOP CLASSIQUES =====
  customers: {
    firstname: 'firstname',
    lastname: 'lastname',
    email: 'email',
    passwd: 'passwd',
    id_gender: 'id_gender',
    active: 'active',
  },
  categories: {
    name: 'name',
    description: 'description',
    id_parent: 'id_parent',
    active: 'active',
    link_rewrite: 'link_rewrite',
  },
  addresses: {
    firstname: 'firstname',
    lastname: 'lastname',
    address1: 'address1',
    city: 'city',
    postcode: 'postcode',
    id_country: 'id_country',
    id_customer: 'id_customer',
    alias: 'alias',
  },
  manufacturers: {
    name: 'name',
    active: 'active',
  },
  suppliers: {
    name: 'name',
    active: 'active',
  },
};
