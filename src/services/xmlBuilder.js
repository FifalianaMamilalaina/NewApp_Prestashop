/**
 * Constructeur XML — Transforme des objets Javascript en code XML lisible par PrestaShop
 * 
 * L'API native de PrestaShop n'accepte globalement que du texte au format XML très strict.
 * Ce fichier contient donc toute la mécanique nécessaire pour emballer vos données JavaScript
 * dans la structure absolue : <prestashop><...></prestashop>.
 */

/**
 * Protège/échappe les caractères spéciaux dangereux.
 * 
 * Évite que des symboles informatiques comme '<', '>', ou '&' (qui pourraient se trouver
 * dans une description de produit par exemple) ne soient interprétés par erreur comme 
 * une fermeture de balise et cassent tout le flux XML.
 */
function echapperXml(chaine) {
  if (chaine === null || chaine === undefined) return '';
  return String(chaine)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Construit la chaîne de texte XML finale et structurée, prête à être expédiée
 * 
 * @param {string} nomRessource - Le nom de l'entité (Exemple: 'product', 'customer', etc.)
 * @param {object} donnees - Un objet de clés-valeurs, contenant toutes les lignes extraites
 * @param {object} options - Paramètres additionnels vitaux pour comprendre si un champ exige le multilingue
 * @returns {string} Le code XML généré, finalisé, propre pour un appel HTTP POST/PUT
 */
export function construireXmlRessource(nomRessource, donnees, options = {}) {
  // Champs définis comme nécessitant un code langue dans PrestaShop (par ex 'description')
  const { champsLangue = [], langueId = '1' } = options;

  let champsConstruits = '';
  // On initie une boucle parcourant tour à tour tous les attributs de la ligne de données en cours
  for (const [cle, valeur] of Object.entries(donnees)) {
    // Si la colonne ou sa valeur est complètement vide, on ignore le champ (économise l'espace de la base)
    if (valeur === undefined || valeur === null || valeur === '') continue;

    // Exception stricte: 'associations_xml', construit préalablement de façon spéciale dans l'ImportPage,
    // doit être inséré tel quel. C'est nécessaire car <associations> a une architecture imbriquée.
    if (cle === 'associations_xml') {
      champsConstruits += `${valeur}\n`;
      continue;
    }

    // Gestion spécifique des Traductions Multilingues:
    // Sur PrestaShop, les intitulés comme 'description' requièrent l'emboîtement de <language id="...">
    // Puisque le système accepte le langage HTML dans la description, nous enveloppons le contenu
    // visé avec un "CDATA" (Character Data) : un enclos disant "ne lis pas ce qui se trouve ici comme du XML"
    if (champsLangue.includes(cle)) {
      champsConstruits += `  <${cle}><language id="${langueId}"><![CDATA[${valeur}]]></language></${cle}>\n`;
    } else {
      // Cas générique et majoritaire (pour quantité, prix, id...). Construction de balise très standard.
      champsConstruits += `  <${cle}>${echapperXml(valeur)}</${cle}>\n`;
    }
  }

  // La structure maîtresse monumentale qu'implique le fonctionnement Webservice PrestaShop
  // On vient encapsuler le bloc des champs que l'on vient de générer.
  return `<?xml version="1.0" encoding="UTF-8"?>
<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">
<${nomRessource}>
${champsConstruits}</${nomRessource}>
</prestashop>`;
}

/**
 * Obtient dynamiquement la syntaxe verbale "singulière" d'une entité ressource
 * 
 * L'API PrestaShop repose sur des termes au pluriel pour ses routes webservice (on attaque l'URL /api/products)
 * mais sa syntaxe XML exige curieusement une racine singulière comme `<product>...</product>`. 
 * Une gestion des exceptions de langage s'impose donc.
 */
export function obtenirRessourceSinguliere(ressource) {
  const motsIrreguliers = {
    categories: 'category',
    currencies: 'currency',
    countries: 'country',
    addresses: 'address',
    taxes: 'tax',
    stock_availables: 'stock_available',
    specific_prices: 'specific_price',
    tax_rules: 'tax_rule',
    tax_rule_groups: 'tax_rule_group',
    order_states: 'order_state',
    order_details: 'order_detail',
    combinations: 'combination',
  };
  
  if (motsIrreguliers[ressource]) return motsIrreguliers[ressource]; // Si exception trouvée
  if (ressource.endsWith('s')) return ressource.slice(0, -1); // Règle d'or basique, supprimer le 's'
  return ressource; // Cas limite, on retourne l'argument à l'état brut
}

/**
 * Dictionnaire officiel des champs reconnus par PrestaShop comme "requérant obligatoirement une option de traduction"
 * Si le développeur oublie la balise spécifique Language, l'API PrestaShop lui répondra via l'erreur 'property requires language XML element'.
 */
export const CHAMPS_LANGUES = {
  products: ['name', 'description', 'description_short', 'link_rewrite', 'meta_title', 'meta_description', 'meta_keywords'],
  categories: ['name', 'description', 'link_rewrite', 'meta_title', 'meta_description', 'meta_keywords'],
  manufacturers: ['description', 'short_description', 'meta_title', 'meta_description', 'meta_keywords'],
  suppliers: ['description', 'meta_title', 'meta_description', 'meta_keywords'],
  carriers: ['name', 'delay'], // Particularité notable : les transporteurs ont un retard estimé en texte.
  order_states: ['name', 'template'],
  combinations: [], // Les déclinaisons n'ont pas de champ multilingue
  orders: [], // Les commandes n'ont pas de champ multilingue
  addresses: [], // Les adresses n'ont pas de champ multilingue
  default: [],
};

/**
 * Interface d'import pour simplifier l'accès au dictionnaire ci-dessus.
 */
export function obtenirChampsLangue(ressource) {
  return CHAMPS_LANGUES[ressource] || CHAMPS_LANGUES.default;
}
