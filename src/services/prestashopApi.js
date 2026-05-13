/**
 * Client d'API Webservice PrestaShop — Exclusivement XML
 * 
 * Ce module gère la communication brute avec le serveur distant PrestaShop (via Vite Proxy).
 * Il a la lourde responsabilité d'empaqueter la clé de sécurité pour l'autorisation et 
 * de transformer la réponse serveur (qui est du simple texte) en un format directement 
 * exploitable par JavaScript (soit une arborescence de type Document DOM).
 */

// Import de la clé API ultra sensible depuis les variables d'environnement locales
const CLE_API = import.meta.env.VITE_PS_API_KEY;

// Le point de départ du tunnel de connexion. Ce '/api' trompe le navigateur pour des questions 
// de sécurité CORS et redirigera vers l'emplacement réel défini dans vite.config.js
const LIEN_BASE = '/api'; 

/**
 * Assistant interne pour générer l'URL exacte agglomérée avec la clé de sécurité vitale
 * 
 * PrestaShop admet l'authentification soit en entête HTTP (procédé Basic Auth natif), 
 * soit brutalement injectée dans l'URL finale '?ws_key=...'. Ici on opte pour l'URL afin 
 * de sceller instantanément l'identité et prémunir d'échecs sur d'anciens hébergements.
 * 
 * @param {string} ressource - Le nom officiel dans la doc (Ex: 'products')
 * @param {number|string} id - L'identifiant précis si on cible un composant (Optionnel)
 * @param {string} parametresAdditionnels - Des filtres (Ex: 'display=full' pour rafler toutes les balises)
 */
function obtenirUrlApi(ressource, id = null, parametresAdditionnels = '') {
  let url = id ? `${LIEN_BASE}/${ressource}/${id}?ws_key=${CLE_API}` : `${LIEN_BASE}/${ressource}?ws_key=${CLE_API}`;
  if (parametresAdditionnels) {
    url += `&${parametresAdditionnels}`;
  }
  return url;
}

/**
 * Traducteur Texte --> Document (DOM)
 * 
 * L'API Prestashop renvoie de très longues lianes de textes illisibles.
 * Le format Document DOM (Document Object Model) construit un arbre de ces données, ce qui
 * déclenche le support de commandes comme .querySelector() ou .querySelectorAll(), rendant
 * la recherche de données à l'intérieur du squelette XML enfantine.
 */
export function analyserTexteXml(texteXml) {
  const analyseur = new DOMParser();
  const documentGeneré = analyseur.parseFromString(texteXml, 'application/xml');
  
  // Vérification de sécurité drastique. Parfois le serveur plante et renvoie un message HTML d'erreur classique PHP
  // à la place d'un flux XML. Le DOMParser détectera cela et émettra un parsererror.
  const erreurAnalyse = documentGeneré.querySelector('parsererror');
  if (erreurAnalyse) {
    throw new Error('Erreur de conversion textuelle du XML renvoyé par le serveur cible : ' + erreurAnalyse.textContent);
  }
  return documentGeneré;
}

/**
 * Traducteur Récursif Document DOM --> Objet Numérique JavaScript Pur
 * 
 * Permet de facilement accéder aux données sans effectuer un lourd .querySelector à chaque fois.
 * Résultat: vous pourrez taper simplement objet.product.name au lieu de farfouiller dans le XML parent.
 * Note: c'est une fonction qui s'appelle elle-même (récursive) tant qu'il y a des enfants imbriqués !
 */
export function xmlVersObjet(element) {
  const objetFinal = {};
  if (element.children.length === 0) {
    return element.textContent.trim(); // Plus de balises sous ce niveau, on extrait le texte final du fond
  }
  for (const enfant of element.children) {
    const nomDeBalise = enfant.tagName;
    const contenuImbrique = xmlVersObjet(enfant);
    
    // Si la balise existe déjà pour ce parent (ex: il y a deux balises <image>...), 
    // on écrase pas, on convertit brutalement la variable existante en un tableau !
    if (objetFinal[nomDeBalise]) {
      if (!Array.isArray(objetFinal[nomDeBalise])) {
        objetFinal[nomDeBalise] = [objetFinal[nomDeBalise]];
      }
      objetFinal[nomDeBalise].push(contenuImbrique);
    } else {
      objetFinal[nomDeBalise] = contenuImbrique;
    }
  }
  return objetFinal;
}

/**
 * L'inventaire massif des points d'accès (Endpoints) PrestaShop supportés
 * 
 * Ce tableau est la fondation vitale de la configuration de votre application. L'interface 
 * utilisateur boucle dessus pour générer les options de l'étape 1 du panneau principal.
 * Si une ressource n'y est pas, NewApp considérera qu'elle est interdite.
 */
export const RESSOURCES_PS = [
  { key: 'products', label: 'Produits' },
  { key: 'categories', label: 'Catégories' },
  { key: 'customers', label: 'Clients' },
  { key: 'orders', label: 'Commandes' },
  { key: 'manufacturers', label: 'Fabricants' },
  { key: 'suppliers', label: 'Fournisseurs' },
  { key: 'addresses', label: 'Adresses' },
  { key: 'carriers', label: 'Transporteurs' },
  { key: 'combinations', label: 'Déclinaisons' },
  { key: 'currencies', label: 'Devises' },
  { key: 'languages', label: 'Langues' },
  { key: 'stock_availables', label: 'Stocks' },
  { key: 'specific_prices', label: 'Prix spécifiques' },
  { key: 'images', label: 'Images' },
  { key: 'tags', label: 'Tags' },
  { key: 'zones', label: 'Zones' },
  { key: 'countries', label: 'Pays' },
  { key: 'states', label: 'États/Régions' },
  { key: 'taxes', label: 'Taxes' },
  { key: 'tax_rules', label: 'Règles de taxe' },
  { key: 'tax_rule_groups', label: 'Groupes de règles de taxe' },
  { key: 'order_states', label: 'Statuts de commande' },
  { key: 'order_details', label: 'Détails commande' },
  { key: 'carts', label: 'Paniers' },
];

/**
 * REQUETE GET — Lire une liste de la base de données ou pointer un élément très précis
 * 
 * @param {string} ressource - La cible officielle API (Ex: 'products', 'categories')
 * @returns {Promise<Document>} La garantie asynchrone (Promesse) livrant le document finalisé prêt à être exploré
 */
export async function requeteGet(ressource, id = null, parametresAdditionnels = '') {
  const urlCible = obtenirUrlApi(ressource, id, parametresAdditionnels);
  const reponseServeur = await fetch(urlCible, {
    method: 'GET',
    headers: { 'Accept': 'application/xml' } // Déclaration impérative pour refuser le JSON et forcer le XML
  });
  if (!reponseServeur.ok) {
    throw new Error(`Échec brutal de la lecture asynchrone (HTTP GET) sur l'entité ${ressource} : code ${reponseServeur.status}`);
  }
  const texteBrut = await reponseServeur.text();
  return analyserTexteXml(texteBrut);
}

/**
 * REQUETE GET SCHEMA — Obtenir le moule d'empreinte vide d'une fonctionnalité
 * 
 * Explication Technique : Extrêmement décisif pour la conception d'un script de création.
 * Si vous désirez construire un Produit, cette requête interroge le serveur avec un '?schema=blank'. 
 * PrestaShop répond la totalité des balises obligatoires existantes pour qu'il n'y ait plus qu'à "remplir les blancs".
 */
export async function requeteGetSchema(ressource) {
  const urlCible = obtenirUrlApi(ressource, null, 'schema=blank');
  const reponseServeur = await fetch(urlCible, {
    method: 'GET',
    headers: { 'Accept': 'application/xml' }
  });
  if (!reponseServeur.ok) {
    throw new Error(`Catastrophe lors de la récupération du masque de conception (schema) sur ${ressource}`);
  }
  const texteBrut = await reponseServeur.text();
  return analyserTexteXml(texteBrut);
}

/**
 * REQUETE POST — Insérer une NOUVELLE donnée ex-nihilo dans les fondations de données
 * 
 * Point Technique Obligatoire: Le système d'identification primaire (ID) de la base de 
 * données va se générer tout seul sur PrestaShop et appliquer la règle d'auto-incrémentation. 
 * Ne glissez donc aucune balise <id> dans le code source de création, sous peine d'échec total de type 400 Bad Request.
 */
export async function requetePost(ressource, chaineXmlPrete) {
  const urlCible = obtenirUrlApi(ressource);
  const reponseServeur = await fetch(urlCible, {
    method: 'POST',
    headers: { 'Content-Type': 'application/xml' },
    body: chaineXmlPrete,
  });
  if (!reponseServeur.ok) {
    const textePlanteErreur = await reponseServeur.text();
    // La persistance de 'textePlanteErreur' est vitale absolue pour analyser le refus ! (Exemple: Il vous manque le champ de la langue francaise)
    throw new Error(`Opération Créatrice Avortée (HTTP POST) de la destination ${ressource} : Code ${reponseServeur.status} — Raison WebService : ${textePlanteErreur}`);
  }
  const texteBrut = await reponseServeur.text();
  return analyserTexteXml(texteBrut);
}

/**
 * REQUETE PUT — Mettre à jour INTEGRALEMENT une ressource préexistante connue
 * 
 * Attention Stratégique : L'API standard de PrestaShop n'est malheureusement pas incrémentale / partielle. 
 * Si votre désir est de falsifier le prix d'un produit, vous devez impérativement d'abord le télécharger dans 
 * son immensité absolue via requeteGet(), écraser votre balise isolée de tarif, et replaquer frénétiquement 
 * la boule imposante à PrestaShop via requetePut(). Ne soumettez jamais un PUT juste avec le prix.
 */
export async function requetePut(ressource, id, chaineXmlPrete) {
  const urlCible = obtenirUrlApi(ressource, id);
  const reponseServeur = await fetch(urlCible, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/xml' },
    body: chaineXmlPrete,
  });
  if (!reponseServeur.ok) {
    const textePlanteErreur = await reponseServeur.text();
    throw new Error(`Mise à niveau impossible (HTTP PUT) sur le nœud parent ${ressource}/${id} : Code Serveur ${reponseServeur.status} — ${textePlanteErreur}`);
  }
  const texteBrut = await reponseServeur.text();
  return analyserTexteXml(texteBrut);
}

/**
 * REQUETE DELETE — Annihiler définitivement et instantanément une table ciblée de la base SQL mère
 */
export async function requeteDelete(ressource, id) {
  const urlCible = obtenirUrlApi(ressource, id);
  const reponseServeur = await fetch(urlCible, {
    method: 'DELETE',
  });
  if (!reponseServeur.ok) {
    throw new Error(`Désintégration compromise (HTTP DELETE) au coeur de ${ressource}/${id} : Rejet par code ${reponseServeur.status}`);
  }
  return true;
}

/**
 * Fonction Auxiliaire Analyste : Compter avec précision la présence sous-jacente des entités 
 * Permet rapidement de répondre : "Hey, combien ai-je de taxes actives en base ?" sans récupérer 10 méga-octets d'infos inutiles.
 */
export async function apiCompterItems(ressource) {
  try {
    const docDomBase = await requeteGet(ressource);
    const elementGraine = docDomBase.documentElement;
    const moduleCible = elementGraine.querySelector(ressource) || elementGraine;
    const arborescencesExistantes = moduleCible.children;
    return arborescencesExistantes.length;
  } catch (erreurFatale) {
    console.error(`Analyse du décompte en échec total sur un composant ${ressource} :`, erreurFatale);
    return 0;
  }
}

/**
 * Fonction Auxiliaire Analyste : Aspirer et lister les identités maîtresses (IDs)
 * Une aubaine, particulièrement pour notre composant optionnel (ResetPage) devant accomplir l'acte d'une 
 * purge gigantesque où on a le besoin technique d'isoler l'ID de chaque produit un à un pour activer une boucle delete en série.
 */
export async function apiRecupererTousLesIds(ressource) {
  try {
    const docDomBase = await requeteGet(ressource);
    const elementGraine = docDomBase.documentElement;
    // On repêche chaque chose juste en dessous de la balise titre
    const entitesVives = elementGraine.querySelectorAll(`${ressource} > *`);
    const valisesId = [];
    for (const baliseUnitaire of entitesVives) {
      const idSonde = baliseUnitaire.getAttribute('id') || baliseUnitaire.querySelector('id')?.textContent;
      if (idSonde) valisesId.push(idSonde);
    }
    return valisesId;
  } catch (erreurFatale) {
    console.error(`Siphon d'IDs irréalisable pour cause d'exception sur ${ressource} :`, erreurFatale);
    return [];
  }
}

/**
 * REQUETE POST IMAGE — Envoyer une image pour un produit
 * 
 * L'API images de PrestaShop attend du multipart/form-data, pas du XML.
 * On envoie le fichier image directement.
 * 
 * @param {string} idProduit - L'ID du produit auquel attacher l'image
 * @param {File|Blob} fichierImage - Le fichier image à envoyer
 * @param {string} nomFichier - Le nom du fichier (ex: "T_01.jpg")
 */
export async function requetePostImage(idProduit, fichierImage, nomFichier) {
  let url = LIEN_BASE + '/images/products/' + idProduit + '?ws_key=' + CLE_API;

  // Créer un FormData (c'est comme un formulaire HTML avec un champ fichier)
  let formulaire = new FormData();
  formulaire.append('image', fichierImage, nomFichier);

  let reponse = await fetch(url, {
    method: 'POST',
    body: formulaire,
    // PAS de Content-Type ici ! Le navigateur le génère automatiquement avec le boundary
  });

  if (!reponse.ok) {
    let texteErreur = await reponse.text();
    throw new Error('Erreur upload image (HTTP ' + reponse.status + ') : ' + texteErreur);
  }

  return true;
}
