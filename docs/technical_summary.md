# Guide Technique Complet : NewApp et PrestaShop API

Ce document est un guide détaillé destiné aux développeurs humains souhaitant modifier le code de l'application **NewApp**. Il explique comment l'application communique avec PrestaShop, quelles API sont utilisées, et surtout **où trouver chaque élément dans le code pour le modifier**.

---

## 1. Où se trouvent les fichiers clés ? (Où faire quoi ?)

Si vous devez modifier une fonctionnalité spécifique, voici où regarder directement :

- **Modifier la configuration API (Clé d'accès, URL)** :  
  Ouvrez le fichier `.env` à la racine (pour la clé secrète `VITE_PS_API_KEY`) et `vite.config.js` (pour définir l'URL de base de PrestaShop ciblé par le proxy local Vite).

- **Ajouter ou modifier une ressource de l'API (ex: Ajouter un modèle supporté)** :  
  Allez dans `src/services/prestashopApi.js` et modifiez le tableau nommé `PS_RESOURCES`.

- **Modifier le processus d'import ou ajouter des valeurs par défaut** :  
  Allez dans `src/pages/ImportPage.jsx` et cherchez la déclaration de la fonction `startImport()`. C'est là que se trouve le grand bloc `switch(resource)` dictant les comportements métier avec valeurs par défaut (ex: forcer `state = 1`).

- **Modifier les champs CSV reconnus à la lecture** :  
  Allez dans `src/services/csvParser.js`. Vous trouverez la constante `SUGGESTED_MAPPINGS` pour pré-affecter les colonnes CSV aux champs du flux XML PrestaShop. (Ceci affecte l'interface utilisateur étape 2).

- **Modifier la façon dont le XML est construit (la structure d'envoi)** :  
  Allez dans `src/services/xmlBuilder.js`. C'est ce fichier responsable de l'enveloppement dynamique de vos données dans des balises `<prestashop>` et intégrations textuelles `<CDATA>`.

---

## 2. API Déclarées et Utilisées par NewApp

La plateforme repose entièrement sur l'API Webservice classique intégrée dans le cœur de PrestaShop (flux HTTP/XML).

### Les Ressources Listées (`src/services/prestashopApi.js`)

Dans le fichier de service `prestashopApi.js` (vers la ligne 58), la variable `PS_RESOURCES` définit l'ensemble des éléments que l'interface a le droit d'afficher et de modifier. 
Voici ce qui y est déclaré de base :

1. `products` (Les Produits de la boutique)
2. `categories` (Arborescence des catégories)
3. `customers` (Fiches de clients)
4. `orders` (Achats et paniers finalisés)
5. `manufacturers` (Fiches fabricants/marques)
6. `suppliers` (Fournisseurs)
7. `addresses` (Adresses postales, clients et facturation)
8. `carriers` (Liste des transporteurs)
9. `combinations` (Déclinaisons pour tailles, couleurs, etc.)
10. `currencies` (Devises gérées)
11. `languages` (Langages installés)
12. `stock_availables` (Entité liant une quantité physique à l'ID du produit/déclinaison)
13. `specific_prices` (Tarification spéciale, bons de réduction applicables)
14. Les Ressources annexes : `images`, `tags`, `zones`, `countries`, `states`, `taxes`, `tax_rules`, `tax_rule_groups`, `order_states`, `order_details`, `carts`.

**Pour ajouter un nouveau menu métier** : 
Il suffit d'insérer votre objet dans le tableau `PS_RESOURCES` situé ds le fichier de l'API. Exemple:
```javascript
{ key: 'product_features', label: 'Caractéristiques', icon: '✨' },
```

---

## 3. Mécanisme interne des requêtes API (Le Capot)

### A. Passer la barrière du navigateur (Le Proxy config)
Étant donné que la requête est expédiée d'un "navigateur frontend", les politiques de sécurité (CORS) interdiraient d'appeler directement PrestaShop situé sur Apache. Dans le fichier `vite.config.js`, un proxy intercepte les routes `/api` pour les camoufler à destination du lien original `http://localhost/prestashop_edition_classic_version_8.2.6/api/`.

### B. Les fonctions d'envoi (CRUD)

Les opérations que vous pouvez déclencher unitairement où vous voulez sont situées dans `prestashopApi.js`.

- `apiGet(resource, id = null, additionalParams = '')` : 
  - Fait une simple requête de lecture HTTP GET.
  - Exemple: `apiGet('customers', 5)` (Affiche en format Document XML les infos du client 5).

- `apiGetSchema(resource)` : 
  - Utile lors du debug, télécharge le masque XML vide qui vous montre absolument toutes les balises disponibles pour une ressource avant de la remplir.

- `apiPost(resource, xmlString)` : 
  - La fonction de **Création** HTTP POST pure (insert de donnée non présente).
  - Fournir une structure XML est strictement imposable par PrestaShop.

- `apiPut(resource, id, xmlString)` : 
  - Fonction de **Mise à jour**. Il est primordial de rappeler à PrestaShop la balise XML entière récupérée préalablement par `apiGet`, même si vous y modifiez un unique paramètre.

- `apiDelete(resource, id)` : 
  - Fonction de purge par identifiant.

---

## 4. Modèle complexe sous-jacent : L'Import (`ImportPage.jsx`)

Pour finir, la subtilité qu'utilise l'application pour intégrer des données lourdes est gérée dans `/src/pages/ImportPage.jsx` :

1. **Extraction de flux :** L'utilisateur dépose un CSV lu par `PapaParse` produisant des `rows` au format Objet JavaScript.
2. **Construction de l'entité XML** : La boucle `switch` prépare le terrain de validation, comblant les manques du fichier de l'utilisateur par des configurations adaptées à PrestaShop (Actif=Oui, Prix affiché=Oui).
3. **Double étape pour le stock produit** : 
   - Vous ne **POUVEZ PAS** définir une quantité `<quantity>` lors du tout premier appel `apiPost('products', XML)`. PrestaShop refusera la requête en erreur HTTP 400.
   - Dès la création du produit, un lien orphelin "stock" est créé. L'application capture immédiatement via GET l'id_stock_available qui vient de se regénérer (`apiGet('stock_availables', ... filtre ID du produit produit)`), injecte la quantité au format XML et effectue son propre envoi `apiPut` à l'abri des regards.
   - *Si le stock ne se met pas ou plus à jour, la logique fautive se trouve vers la ligne 128 du fichier ImportPage.jsx.*
