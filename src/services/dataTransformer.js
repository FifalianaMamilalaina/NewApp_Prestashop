/**
 * Service de Transformation des Données CSV
 * 
 * Ce fichier contient des fonctions simples pour transformer les données
 * du format CSV de l'utilisateur vers le format attendu par PrestaShop.
 * 
 * Exemples de transformations :
 * - "12,5" → 12.5  (virgule française vers point)
 * - "01/12/2025" → "2025-12-01" (date française vers format ISO)
 * - prix TTC → prix HT  (calcul avec le taux de taxe)
 */

import { requeteGet } from './prestashopApi';

// ============================================================
// 1) FONCTIONS DE BASE (conversion de formats)
// ============================================================

/**
 * Transforme un nombre avec virgule française en nombre avec point
 * Exemple : "12,5" → 12.5
 * Exemple : "18,99" → 18.99
 * Exemple : 5 → 5  (si c'est déjà un nombre, on le retourne tel quel)
 */
export function convertirVirguleEnPoint(valeur) {
  // Si la valeur est vide ou inexistante, on retourne 0
  if (valeur === null || valeur === undefined || valeur === '') {
    return 0;
  }

  // Si c'est déjà un nombre, on le retourne directement
  if (typeof valeur === 'number') {
    return valeur;
  }

  // On remplace la virgule par un point, puis on convertit en nombre
  let texteNettoye = String(valeur).replace(',', '.');
  let nombreFinal = parseFloat(texteNettoye);

  // Si le résultat n'est pas un nombre valide, on retourne 0
  if (isNaN(nombreFinal)) {
    return 0;
  }

  return nombreFinal;
}

/**
 * Transforme une date française DD/MM/YYYY en format ISO YYYY-MM-DD
 * Exemple : "01/12/2025" → "2025-12-01"
 * Exemple : "08/05/2026" → "2026-05-08"
 */
export function convertirDateFrVersIso(dateFrancaise) {
  // Si la valeur est vide, on retourne la date d'aujourd'hui
  if (!dateFrancaise || dateFrancaise.trim() === '') {
    let aujourdHui = new Date();
    let annee = aujourdHui.getFullYear();
    let mois = String(aujourdHui.getMonth() + 1).padStart(2, '0');
    let jour = String(aujourdHui.getDate()).padStart(2, '0');
    return annee + '-' + mois + '-' + jour;
  }

  // On découpe la date par le séparateur "/"
  let morceaux = dateFrancaise.split('/');

  // On vérifie qu'on a bien 3 morceaux (jour, mois, année)
  if (morceaux.length !== 3) {
    return dateFrancaise; // Si le format est inconnu, on retourne tel quel
  }

  let jour = morceaux[0].padStart(2, '0');
  let mois = morceaux[1].padStart(2, '0');
  let annee = morceaux[2];

  // On retourne au format YYYY-MM-DD
  return annee + '-' + mois + '-' + jour;
}

/**
 * Calcule le prix HT à partir du prix TTC et du taux de taxe
 * Formule : prix_ht = prix_ttc / (1 + taux/100)
 * 
 * Exemple : prix_ttc = 12.5, taux = 11.65 → prix_ht = 11.19 environ
 */
export function calculerPrixHT(prixTTC, tauxTaxePourcent) {
  let prixNumerique = convertirVirguleEnPoint(prixTTC);
  let tauxNumerique = convertirVirguleEnPoint(tauxTaxePourcent);

  // Si le taux est 0 ou invalide, le prix HT = prix TTC
  if (tauxNumerique === 0) {
    return prixNumerique;
  }

  // Formule de calcul du HT
  let prixHT = prixNumerique / (1 + tauxNumerique / 100);

  // On arrondit à 6 décimales (PrestaShop stocke les prix avec 6 décimales)
  return Math.round(prixHT * 1000000) / 1000000;
}

/**
 * Extrait le taux de taxe depuis un texte comme "11,65%" ou "5,60%"
 * Retourne juste le nombre : 11.65 ou 5.60
 */
export function extraireTauxTaxe(texteTaxe) {
  if (!texteTaxe) return 0;

  // On retire le symbole % et les espaces
  let texteNettoye = String(texteTaxe).replace('%', '').trim();

  // On convertit la virgule en point
  return convertirVirguleEnPoint(texteNettoye);
}


// ============================================================
// 2) FONCTIONS DE RESOLUTION (chercher ou créer dans PrestaShop)
// ============================================================

/**
 * Cherche une catégorie par son nom dans PrestaShop.
 * Si elle n'existe pas, on la crée automatiquement.
 * Retourne l'ID de la catégorie.
 * 
 * On garde un "cache" (mémoire) pour ne pas redemander au serveur
 * si on a déjà cherché cette catégorie avant.
 */
let cacheCategories = {}; // Mémoire : { "Akanjo": 15, "Accessoire": 16 }

export async function trouverOuCreerCategorie(nomCategorie) {
  // Si le nom est vide, on retourne la catégorie par défaut (2 = Accueil)
  if (!nomCategorie || nomCategorie.trim() === '') {
    return 2;
  }

  let nomNettoye = nomCategorie.trim();

  // Si on a déjà trouvé cette catégorie avant, on retourne directement l'ID
  if (cacheCategories[nomNettoye]) {
    return cacheCategories[nomNettoye];
  }

  try {
    // On demande à PrestaShop toutes les catégories avec le filtre par nom
    let reponse = await requeteGet('categories', null, 'display=full&filter[name]=' + encodeURIComponent(nomNettoye));
    let categories = reponse.documentElement.querySelectorAll('category');

    // On parcourt chaque catégorie trouvée pour comparer le nom
    for (let categorie of categories) {
      let baliseNom = categorie.querySelector('name > language');
      if (baliseNom) {
        let nomTrouve = baliseNom.textContent.trim();
        if (nomTrouve.toLowerCase() === nomNettoye.toLowerCase()) {
          let idTrouve = categorie.querySelector('id').textContent;
          cacheCategories[nomNettoye] = parseInt(idTrouve);
          return parseInt(idTrouve);
        }
      }
    }

    // Si la catégorie n'existe pas, on la crée
    let { requetePost } = await import('./prestashopApi');

    // On fabrique le "link_rewrite" (URL simplifiée) à partir du nom
    let linkRewrite = nomNettoye
      .toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let xmlCreation = `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<category>
  <id_shop_default>1</id_shop_default>
  <is_root_category>0</is_root_category>
  <active>1</active>
  <id_parent>2</id_parent>
  <name><language id="1"><![CDATA[${nomNettoye}]]></language></name>
  <link_rewrite><language id="1"><![CDATA[${linkRewrite}]]></language></link_rewrite>
</category>
</prestashop>`;

    let resultat = await requetePost('categories', xmlCreation);
    let nouvelId = resultat.documentElement.querySelector('category > id').textContent;
    cacheCategories[nomNettoye] = parseInt(nouvelId);
    return parseInt(nouvelId);

  } catch (erreur) {
    console.error('Erreur lors de la recherche/création de catégorie:', erreur);
    return 2; // En cas d'erreur, on retourne la catégorie par défaut
  }
}

/**
 * Cherche le groupe de règle de taxe qui correspond au taux donné.
 * Retourne l'ID du groupe de taxe.
 * 
 * On garde un cache aussi pour éviter les appels répétés.
 */
let cacheTaxes = {}; // Mémoire : { "11.65": 3, "5.60": 5 }

export async function trouverGroupeTaxe(texteTaxe) {
  let taux = extraireTauxTaxe(texteTaxe);

  // Si le taux est 0, on retourne 0 (pas de taxe)
  if (taux === 0) return 0;

  // Vérifier le cache
  let cleTaux = String(taux);
  if (cacheTaxes[cleTaux]) {
    return cacheTaxes[cleTaux];
  }

  try {
    // On récupère toutes les taxes définies dans PrestaShop
    let reponseTaxes = await requeteGet('taxes', null, 'display=full');
    let listeTaxes = reponseTaxes.documentElement.querySelectorAll('tax');

    // On cherche une taxe dont le taux correspond (avec une petite marge d'erreur)
    let idTaxeTrouvee = null;
    for (let taxe of listeTaxes) {
      let tauxServeur = parseFloat(taxe.querySelector('rate').textContent);
      // On compare avec une marge de 0.1 (pour les arrondis)
      if (Math.abs(tauxServeur - taux) < 0.1) {
        idTaxeTrouvee = taxe.querySelector('id').textContent;
        break;
      }
    }

    if (!idTaxeTrouvee) {
      console.warn('Aucune taxe trouvée pour le taux ' + taux + '%. Utilisation de 0.');
      return 0;
    }

    // Maintenant on cherche le groupe de règle de taxe qui utilise cette taxe
    let reponseGroupes = await requeteGet('tax_rule_groups', null, 'display=full');
    let listeGroupes = reponseGroupes.documentElement.querySelectorAll('tax_rule_group');

    // On prend le premier groupe de taxe trouvé (actif)
    for (let groupe of listeGroupes) {
      let actif = groupe.querySelector('active');
      if (actif && actif.textContent === '1') {
        // On vérifie les règles de ce groupe pour voir si elles utilisent notre taxe
        let idGroupe = groupe.querySelector('id').textContent;

        let reponseRegles = await requeteGet('tax_rules', null, 'display=full&filter[id_tax_rules_group]=' + idGroupe + '&filter[id_tax]=' + idTaxeTrouvee);
        let regles = reponseRegles.documentElement.querySelectorAll('tax_rule');

        if (regles.length > 0) {
          cacheTaxes[cleTaux] = parseInt(idGroupe);
          return parseInt(idGroupe);
        }
      }
    }

    // Si aucun groupe trouvé, on retourne 0
    console.warn('Aucun groupe de taxe trouvé pour le taux ' + taux + '%.');
    return 0;

  } catch (erreur) {
    console.error('Erreur lors de la recherche du groupe de taxe:', erreur);
    return 0;
  }
}


// ============================================================
// 3) FONCTIONS DE TRANSFORMATION COMPLETES (un pipeline par fichier)
// ============================================================

/**
 * Transforme les données du fichier 1 (produits) pour PrestaShop
 * 
 * Entrée : les lignes brutes du CSV avec les colonnes françaises
 * Sortie : les lignes prêtes avec les bons noms de champs et les bonnes valeurs
 * 
 * Cette fonction est appelée AVANT l'envoi vers l'API.
 */
export async function transformerProduits(lignesBrutes, journaliser) {
  let lignesTransformees = [];

  for (let i = 0; i < lignesBrutes.length; i++) {
    let ligne = lignesBrutes[i];
    let nouvelleLigne = {};

    journaliser('Transformation du produit ' + (i + 1) + '/' + lignesBrutes.length + '...', 'info');

    // --- Nom du produit ---
    if (ligne.nom || ligne.name) {
      nouvelleLigne.name = ligne.nom || ligne.name;
    }

    // --- Référence ---
    if (ligne.reference) {
      nouvelleLigne.reference = ligne.reference;
    }

    // --- Calcul du prix HT à partir du TTC et de la taxe ---
    let tauxTaxe = 0;
    if (ligne.Taxe || ligne.taxe) {
      tauxTaxe = extraireTauxTaxe(ligne.Taxe || ligne.taxe);
    }

    if (ligne.prix_ttc) {
      nouvelleLigne.price = calculerPrixHT(ligne.prix_ttc, tauxTaxe);
    } else if (ligne.price) {
      nouvelleLigne.price = convertirVirguleEnPoint(ligne.price);
    }

    // --- Groupe de taxe ---
    if (ligne.Taxe || ligne.taxe) {
      let idGroupeTaxe = await trouverGroupeTaxe(ligne.Taxe || ligne.taxe);
      if (idGroupeTaxe > 0) {
        nouvelleLigne.id_tax_rules_group = idGroupeTaxe;
      }
    }

    // --- Catégorie (résolution du nom vers un ID) ---
    if (ligne.categorie) {
      let idCategorie = await trouverOuCreerCategorie(ligne.categorie);
      nouvelleLigne.id_category_default = idCategorie;
    } else if (ligne.id_category_default) {
      nouvelleLigne.id_category_default = ligne.id_category_default;
    }

    // --- Prix d'achat ---
    if (ligne.prix_achat) {
      nouvelleLigne.wholesale_price = convertirVirguleEnPoint(ligne.prix_achat);
    }

    // --- Date de disponibilité ---
    if (ligne.date_availability_produit) {
      nouvelleLigne.available_date = convertirDateFrVersIso(ligne.date_availability_produit);
    }

    // --- Copier les autres champs qui sont déjà au bon format ---
    let champsDejaTraites = ['nom', 'name', 'prix_ttc', 'price', 'Taxe', 'taxe', 
                              'categorie', 'id_category_default', 'prix_achat', 
                              'wholesale_price', 'date_availability_produit', 'reference'];
    for (let cle in ligne) {
      if (!champsDejaTraites.includes(cle) && ligne[cle] !== '' && ligne[cle] !== undefined) {
        nouvelleLigne[cle] = ligne[cle];
      }
    }

    lignesTransformees.push(nouvelleLigne);
    journaliser('Produit "' + (nouvelleLigne.name || 'sans nom') + '" transformé avec succès.', 'success');
  }

  return lignesTransformees;
}

/**
 * Transforme les données du fichier 2 (déclinaisons / variantes)
 * 
 * Ce fichier contient des lignes qui ajoutent des variantes aux produits
 * (ex: Tshirt taille "ngoza", Tshirt taille "kely", Pantalon couleur "mainty")
 * 
 * Les lignes SANS spécificité/karazany = juste un stock à mettre à jour
 */
export async function transformerDeclinaisons(lignesBrutes, journaliser) {
  let resultats = [];

  for (let i = 0; i < lignesBrutes.length; i++) {
    let ligne = lignesBrutes[i];

    journaliser('Analyse de la déclinaison ' + (i + 1) + '/' + lignesBrutes.length + '...', 'info');

    let resultatLigne = {
      reference: ligne.reference || '',
      stock: convertirVirguleEnPoint(ligne.stock_initial),
      prixTTC: convertirVirguleEnPoint(ligne.prix_vente_ttc),
    };

    // Si la spécificité et le karazany sont remplis, c'est une vraie déclinaison
    let specificite = (ligne['specificité'] || ligne.specificite || '').trim();
    let karazany = (ligne.karazany || '').trim();

    if (specificite !== '' && karazany !== '') {
      resultatLigne.estDeclinaison = true;
      resultatLigne.nomGroupeAttribut = specificite;  // Ex: "taille" ou "couleur"
      resultatLigne.nomAttribut = karazany;            // Ex: "ngoza", "kely", "mainty"
    } else {
      resultatLigne.estDeclinaison = false;
      // C'est un produit simple, on met juste le stock à jour
    }

    resultats.push(resultatLigne);
    journaliser('Déclinaison pour ref "' + resultatLigne.reference + '" analysée.', 'success');
  }

  return resultats;
}

/**
 * Parse le champ "achat" du fichier 3
 * Format d'entrée : [("T_01";3;"ngoza")]  ou  [("T_01";2;"kely"),("C_03";1;"")]
 * 
 * Retourne un tableau d'objets : [{ reference: "T_01", quantite: 3, variante: "ngoza" }]
 */
export function parserAchats(chaineAchat) {
  let achats = [];

  if (!chaineAchat || chaineAchat.trim() === '') {
    return achats;
  }

  // On nettoie la chaîne : enlever les crochets extérieurs [ et ]
  let texte = chaineAchat.trim();
  if (texte.startsWith('[')) texte = texte.substring(1);
  if (texte.endsWith(']')) texte = texte.substring(0, texte.length - 1);

  // On découpe par les parenthèses : chaque tuple est entre ( et )
  // On cherche chaque bloc entre parenthèses
  let regex = /\(([^)]+)\)/g;
  let match;

  while ((match = regex.exec(texte)) !== null) {
    let contenu = match[1]; // Le contenu entre parenthèses
    
    // On découpe par le point-virgule
    let morceaux = contenu.split(';');

    if (morceaux.length >= 2) {
      // On nettoie chaque morceau (enlever les guillemets)
      let reference = morceaux[0].replace(/"/g, '').trim();
      let quantite = parseInt(morceaux[1].replace(/"/g, '').trim()) || 1;
      let variante = morceaux.length >= 3 ? morceaux[2].replace(/"/g, '').trim() : '';

      achats.push({
        reference: reference,
        quantite: quantite,
        variante: variante,
      });
    }
  }

  return achats;
}

/**
 * Transforme les données du fichier 3 (clients + commandes)
 * 
 * Chaque ligne = un client qui a passé une commande avec des achats
 */
export async function transformerClientsCommandes(lignesBrutes, journaliser) {
  let resultats = [];

  for (let i = 0; i < lignesBrutes.length; i++) {
    let ligneOrig = lignesBrutes[i];
    
    // Créer une copie de la ligne avec toutes les clés en minuscules (pour être insensible à la casse)
    let ligne = {};
    for (let cle in ligneOrig) {
      if (cle && Object.prototype.hasOwnProperty.call(ligneOrig, cle)) {
        ligne[cle.toLowerCase().trim()] = ligneOrig[cle];
      }
    }

    journaliser('Analyse du client/commande ' + (i + 1) + '/' + lignesBrutes.length + '...', 'info');

    let resultat = {
      // Infos client
      nom: (ligne.nom || '').trim(),
      email: (ligne.email || '').trim(),
      motDePasse: (ligne.pwd || '').trim(),
      adresse: (ligne.adresse || '').trim(),

      // Date de la commande
      dateCommande: convertirDateFrVersIso(ligne.date || ''),

      // État de la commande (texte)
      etatTexte: (ligne.etat || '').trim(),

      // Détails des achats (tableau parsé)
      achats: parserAchats(ligne.achat || ''),
    };

    resultats.push(resultat);
    journaliser('Client "' + resultat.nom + '" avec ' + resultat.achats.length + ' achat(s) analysé.', 'success');
  }

  return resultats;
}


// ============================================================
// 4) DETECTION AUTOMATIQUE DU TYPE DE FICHIER
// ============================================================

/**
 * Regarde les en-têtes du CSV et devine quel type de fichier c'est :
 * - "produits"     si on trouve des colonnes comme "nom", "prix_ttc", "categorie"
 * - "declinaisons" si on trouve des colonnes comme "specificité", "karazany", "stock_initial"
 * - "clients"      si on trouve des colonnes comme "email", "pwd", "achat"
 * - "inconnu"      si on ne reconnaît rien
 */
export function detecterTypeFichier(enTetes) {
  // On met toutes les en-têtes en minuscules pour comparer facilement
  let entetesMinus = enTetes.map(e => e.toLowerCase().trim());

  // Vérifier si c'est un fichier de déclinaisons (fichier 2)
  if (entetesMinus.includes('karazany') || entetesMinus.includes('stock_initial') || entetesMinus.includes('specificité') || entetesMinus.includes('specificite')) {
    return 'declinaisons';
  }

  // Vérifier si c'est un fichier de clients/commandes (fichier 3)
  if (entetesMinus.includes('email') && entetesMinus.includes('pwd') && entetesMinus.includes('achat')) {
    return 'clients';
  }

  // Vérifier si c'est un fichier de produits (fichier 1)
  if (entetesMinus.includes('nom') || entetesMinus.includes('prix_ttc') || entetesMinus.includes('categorie')) {
    return 'produits';
  }

  // Si les en-têtes sont déjà en anglais (format PrestaShop natif)
  if (entetesMinus.includes('name') || entetesMinus.includes('price') || entetesMinus.includes('reference')) {
    return 'produits';
  }

  return 'inconnu';
}

/**
 * Vide les caches (utile quand on fait un nouvel import)
 */
export function viderCaches() {
  cacheCategories = {};
  cacheTaxes = {};
}
