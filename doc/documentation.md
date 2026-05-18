# Documentation du Projet React / PrestaShop

## 1. Vue d'ensemble du projet

*(Cette section a été détaillée précédemment.)*

Ce projet est une application web développée avec **React** et **Vite**, conçue pour interagir avec une instance **PrestaShop**. Elle se divise en deux parties principales :

*   **Backoffice** : Accessible via les routes `/admin/*`, nécessitant une authentification.
*   **Frontoffice** : Accessible via les routes `/` et `/boutique/*`, en accès libre.

L'objectif métier de cette application est de fournir une interface pour la gestion de produits, de commandes et de stocks, ainsi qu'une interface client pour la navigation en boutique, la gestion du panier et la validation de commandes, le tout en s'appuyant sur l'API de PrestaShop.

### Technologies utilisées :

*   **Frontend** : React (avec Hooks), Vite (pour le build et le serveur de développement), React Router DOM (pour la navigation).
*   **Gestion des dépendances** : npm (via `package.json` et `package-lock.json`).
*   **API** : PrestaShop Web Service (principalement XML).
*   **Autres librairies clés** :
    *   `jszip`: Pour la manipulation de fichiers ZIP (probablement pour l'import d'images).
    *   `lucide-react`: Pour les icônes.
    *   `papaparse`: Pour le parsing de fichiers CSV.

### Résumé global du fonctionnement :

L'application React sert d'interface utilisateur. Elle communique avec PrestaShop via son API pour récupérer et manipuler les données (produits, commandes, clients, stocks). Le serveur de développement Vite est configuré pour proxifier les appels API vers l'instance PrestaShop locale, simplifiant ainsi le développement. L'authentification pour le backoffice est gérée localement via `localStorage`.

## 2. Architecture globale

*(Cette section a été détaillée précédemment.)*

### Organisation Frontend :

Le projet est structuré autour de composants React et utilise `react-router-dom` pour la gestion des routes. Il distingue clairement les routes du backoffice (protégées) et celles du frontoffice (publiques).

*   **Point d'entrée** : `src/main.jsx` initialise l'application en rendant le composant `App`.
*   **Routeur principal** : `src/App.jsx` définit toutes les routes de l'application et gère la protection des routes du backoffice via le composant `RouteProtegee`.
*   **Layouts** : Deux layouts principaux sont utilisés :
    *   `AppLayout.jsx` : Pour les pages du backoffice.
    *   `FrontLayout.jsx` : Pour les pages du frontoffice.

### Flux de données :

Les données sont principalement échangées avec PrestaShop via des appels API. Les services (`src/services/prestashopApi.js`) sont responsables de l'interaction avec l'API PrestaShop, y compris la construction des requêtes (XML) et le traitement des réponses. Certaines données sont stockées localement dans `localStorage` (par exemple, l'état de connexion, le panier utilisateur).

### Communication avec PrestaShop :

Les appels à l'API PrestaShop sont effectués via des requêtes HTTP. Le fichier `vite.config.js` configure un proxy pour rediriger les requêtes vers `/api` et `/stock-api` vers l'instance PrestaShop. Les informations d'authentification (clé API) sont lues depuis le fichier `.env`.

## 3. Arborescence expliquée

*(Cette section a été détaillée précédemment.)*

Voici une analyse de l'arborescence du projet, dossier par dossier :

*   `/` (racine du projet)
    *   `.env` : Contient les variables d'environnement, notamment la clé API et l'URL de PrestaShop. **Fichier clé** pour la configuration de l'environnement.
    *   `.gitignore` : Spécifie les fichiers et dossiers à ignorer par Git.
    *   `package.json` : Définit les métadonnées du projet, les scripts de démarrage et de build, ainsi que toutes les dépendances (React, Vite, etc.). **Fichier clé** pour la gestion des dépendances et les scripts du projet.
    *   `package-lock.json` : Enregistre les versions exactes des dépendances installées.
    *   `vite.config.js` : Configuration de Vite, incluant les plugins React et les règles de proxy pour l'API PrestaShop. **Fichier clé** pour la configuration du serveur de développement et du build.
    *   `index.html` : Le point d'entrée HTML de l'application React.
    *   `README.md` : Fichier d'informations générales sur le projet.
    *   `todo.txt` : Liste de tâches ou de notes pour le développement.
    *   `dist/` : Contient la version compilée et optimisée de l'application pour la production.
    *   `csv/` : Contient des fichiers CSV et un ZIP d'images, probablement utilisés pour l'import de données.
    *   `doc/` : Contient des fichiers de documentation (`explications.md`).
    *   `docs/` : Contient des fichiers de documentation (`technical_summary.md`).
    *   `Documentation_Projet_React_PrestaShop.pdf` : Un document PDF existant, potentiellement une ancienne documentation.
    *   `eslint.config.js` : Configuration d'ESLint pour le linting du code.
    *   `proxy_test.js` : Fichier de test pour le proxy, potentiellement.
    *   `rewrite.js` : Fichier lié à la réécriture d'URL, potentiellement.

*   `src/` : Contient le code source de l'application React.
    *   `App.jsx` : Le composant racine qui gère le routage de l'application. **Fichier clé** pour comprendre la structure de navigation.
    *   `main.jsx` : Le point d'entrée JavaScript de l'application, qui monte le composant `App` dans le DOM. **Fichier clé** pour le démarrage de l'application.
    *   `index.css` : Styles CSS globaux de l'application.
    *   `components/` : Contient les composants React réutilisables.
        *   `Layout/` : Composants de mise en page.
            *   `AppLayout.jsx` : Layout pour le backoffice.
            *   `FrontLayout.jsx` : Layout pour le frontoffice.
            *   `Header.jsx` : Composant d'en-tête (potentiellement utilisé dans les layouts).
            *   `Sidebar.jsx` : Composant de barre latérale (potentiellement utilisé dans les layouts, mais semble non connecté à `AppLayout.jsx` actuellement).
    *   `pages/` : Contient les composants React représentant les différentes pages de l'application.
        *   `BoutiquePage.jsx` : Page d'affichage des produits en frontoffice.
        *   `CommandesPage.jsx` : Page de gestion des commandes en backoffice.
        *   `Dashboard.jsx` : Tableau de bord du backoffice.
        *   `ImportPage.jsx` : Page d'import de données en backoffice.
        *   `LoginPage.jsx` : Page de connexion au backoffice.
        *   `MesCommandesPage.jsx` : Page d'affichage des commandes d'un utilisateur en frontoffice.
        *   `PanierPage.jsx` : Page du panier en frontoffice.
        *   `ProduitPage.jsx` : Page de détail d'un produit en frontoffice.
        *   `ResetPage.jsx` : Page de réinitialisation (potentiellement de données ou de configuration) en backoffice.
        *   `SelectUtilisateurPage.jsx` : Page de sélection d'utilisateur ou d'accès anonyme en frontoffice.
        *   `StockPage.jsx` : Page de gestion des stocks en backoffice.
        *   `ValiderCommandePage.jsx` : Page de validation de commande en frontoffice.
    *   `services/` : Contient les modules JavaScript pour l'interaction avec des services externes ou la transformation de données.
        *   `csvParser.js` : Service pour l'analyse de fichiers CSV.
        *   `dataTransformer.js` : Service pour la transformation de données (notamment pour l'import).
        *   `prestashopApi.js` : Service central pour l'interaction avec l'API PrestaShop. **Fichier clé** pour la communication avec PrestaShop.
        *   `xmlBuilder.js` : Service pour la construction de requêtes XML pour PrestaShop.


## 4. Installation et lancement

*(Cette section a été détaillée précédemment.)*

*(Cette section sera complétée après une analyse plus approfondie des prérequis et des scripts, mais voici les bases pour le moment.)*

### Prérequis :

*   Node.js (version compatible avec les dépendances du `package.json`)
*   npm (généralement installé avec Node.js)
*   Une instance PrestaShop (version 8.2.6 ou similaire, comme indiqué dans `vite.config.js`) accessible localement, avec l'API Web activée et une clé API configurée (`VITE_PS_API_KEY` dans `.env`).

### Installation et Lancement :

1.  **Cloner le dépôt** (si applicable) ou décompresser le fichier ZIP.
2.  **Installer les dépendances** : Naviguez dans le dossier racine du projet (`/home/ubuntu/project/NewApp - Copie`) et exécutez :
    ```bash
    npm install
    ```
3.  **Configurer les variables d'environnement** : Créez un fichier `.env` à la racine du projet (s'il n'existe pas) et renseignez les variables nécessaires, comme `VITE_PS_API_URL` et `VITE_PS_API_KEY`. Par exemple :
    ```
    VITE_PS_API_URL=http://localhost/prestashop_edition_classic_version_8.2.6
    VITE_PS_API_KEY=VOTRE_CLE_API_PRESTASHOP
    VITE_PS_ADMIN_PATH=admin123
    ```
4.  **Lancer l'application en mode développement** : Exécutez la commande suivante :
    ```bash
    npm run dev
    ```
    Ceci lancera le serveur de développement Vite, généralement accessible sur `http://localhost:5173` (tel que configuré dans `vite.config.js`).
5.  **Build pour la production** : Pour créer une version optimisée de l'application, exécutez :
    ```bash
    npm run build
    ```
    Les fichiers générés se trouveront dans le dossier `dist/`.

## 5. Comprendre React dans CE projet

*(Cette section a été détaillée précédemment.)*

### Point d'entrée de l'application et Routage :

L'application démarre avec `src/main.jsx`. Ce fichier est le point d'entrée principal de l'application React. Il importe le composant `App` et le rend dans l'élément HTML avec l'ID `root` (défini dans `index.html`).

```jsx
// src/main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

Le composant `App` (`src/App.jsx`) est le routeur principal de l'application. Il utilise `react-router-dom` pour définir les différentes routes et la structure de navigation. L'application est divisée en deux grandes sections :

*   **Backoffice** : Les routes sous `/admin/*` sont protégées par le composant `RouteProtegee`. Si l'utilisateur n'est pas connecté (`localStorage.getItem("estConnecte") !== "oui"`), il est redirigé vers la page de connexion (`/login`). Ces routes utilisent le `AppLayout`.

    ```jsx
    // src/App.jsx - Extrait des routes Backoffice
    <Route
      element={
        <RouteProtegee>
          <AppLayout />
        </RouteProtegee>
      }
    >
      <Route path="/admin" element={<Dashboard />} />
      <Route path="/admin/import" element={<ImportPage />} />
      <Route path="/admin/reset" element={<ResetPage />} />
      <Route path="/admin/commandes" element={<CommandesPage />} />
      <Route path="/admin/stock" element={<StockPage />} />
    </Route>
    ```

*   **Frontoffice** : Les routes sont accessibles librement et utilisent le `FrontLayout`.

    ```jsx
    // src/App.jsx - Extrait des routes Frontoffice
    <Route element={<FrontLayout />}>
      <Route path="/" element={<SelectUtilisateurPage />} />
      <Route path="/boutique" element={<BoutiquePage />} />
      <Route path="/produit/:id" element={<ProduitPage />} />
      <Route path="/panier" element={<PanierPage />} />
      <Route path="/valider" element={<ValiderCommandePage />} />
      <Route path="/mes-commandes" element={<MesCommandesPage />} />
    </Route>
    ```

### Flux de données et communication des composants :

La communication entre les composants et le flux de données s'organisent principalement autour de :

*   **Props** : Pour passer des données d'un composant parent à un composant enfant.
*   **State (Hooks)** : Les composants utilisent `useState` pour gérer leur état interne et `useEffect` pour gérer les effets de bord (comme les appels API ou la manipulation du DOM).
*   **`localStorage`** : Utilisé pour persister certaines données côté client, comme l'état de connexion (`estConnecte`), l'utilisateur actif (`utilisateurActif`) et le contenu du panier (`panier_<id>`).
*   **Appels API** : Le module `src/services/prestashopApi.js` est le point central pour toutes les interactions avec l'API PrestaShop. Il gère la construction des requêtes, l'envoi et la réception des données (principalement au format XML), et l'authentification via la clé API.

    Les données circulent généralement de la manière suivante :
    1.  Un composant de page (par exemple, `BoutiquePage` ou `CommandesPage`) a besoin de données.
    2.  Il utilise un `useEffect` pour appeler une fonction du service `prestashopApi.js`.
    3.  `prestashopApi.js` construit la requête HTTP (GET, POST, PUT, DELETE) avec les paramètres appropriés et la clé API.
    4.  La requête est envoyée au backend PrestaShop (via le proxy Vite).
    5.  La réponse (XML) est reçue par `prestashopApi.js`, qui la parse et la transforme en objet JavaScript.
    6.  Les données sont renvoyées au composant de page, qui met à jour son état (`useState`).
    7.  Le composant se re-rend avec les nouvelles données, qui peuvent être passées à des composants enfants via des props.

### Organisation de React dans ce projet précis :

Ce projet suit une structure assez classique pour une application React :

*   **Composants fonctionnels** : L'utilisation de `useState` et `useEffect` indique une approche moderne avec des composants fonctionnels plutôt que des classes.
*   **Structure par fonctionnalité/domaine** : Les pages sont regroupées dans `src/pages` et les services dans `src/services`. Les composants de layout sont séparés dans `src/components/Layout`.
*   **Gestion de l'état local** : L'état est principalement géré au niveau des composants individuels via `useState`. Il n'y a pas d'indication d'une bibliothèque de gestion d'état globale comme Redux ou Zustand dans le `package.json`, ce qui suggère une gestion de l'état plus décentralisée, potentiellement avec le `Context API` de React pour des états partagés plus larges (à vérifier).
*   **Interaction API centralisée** : Le module `prestashopApi.js` est une abstraction clé qui encapsule la logique d'appel à l'API PrestaShop, rendant les composants de page plus propres et plus faciles à comprendre.

## 6. Point d'entrée de l'application

*(Cette section a été partiellement couverte dans la section 5. Nous allons la compléter ici.)*

Le point d'entrée de l'application est `src/main.jsx`, qui initialise l'application React en rendant le composant `App`.

```jsx
// src/main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

Le composant `App` (`src/App.jsx`) est le routeur principal qui définit toutes les routes de l'application et gère la protection des routes du backoffice. Il est le point central où l'application décide quelle page afficher en fonction de l'URL.

## 7. Pages et écrans (Fonctionnalités métier)

Cette section détaille les principales pages de l'application, leurs rôles, les fichiers concernés, les données affichées, la logique importante et les APIs PrestaShop utilisées.

### Pages Frontoffice (accès libre)

#### `SelectUtilisateurPage.jsx` (Sélection d'utilisateur)

*   **Rôle** : Page d'accueil permettant à l'utilisateur de choisir un client existant ou de continuer de manière anonyme pour la navigation en boutique.
*   **Fichiers concernés** : `src/pages/SelectUtilisateurPage.jsx`.
*   **Données affichées** : Liste des clients PrestaShop (prénom, nom, email).
*   **Logique importante** : Charge les clients actifs depuis PrestaShop. Stocke l'utilisateur sélectionné dans `localStorage` (`utilisateurActif`). Redirige vers `/boutique`.
*   **APIs utilisées** : `requeteGet('customers', null, 'display=full&filter[active]=1')` pour récupérer la liste des clients.

#### `BoutiquePage.jsx` (Page Boutique)

*   **Rôle** : Affiche la liste des produits disponibles, avec des options de recherche et de filtrage par catégorie et prix.
*   **Fichiers concernés** : `src/pages/BoutiquePage.jsx`.
*   **Données affichées** : Produits (nom, prix, images, statut 
HOT/NEW), catégories.
*   **Logique importante** : Charge les produits actifs et les catégories. Filtre les produits côté client. Construit les URLs d'images manuellement. Gère l'ajout au panier via `localStorage`.
*   **APIs utilisées** : `requeteGet('products', null, 'display=full&filter[active]=1')` et `requeteGet('categories', null, 'display=full')`.

#### `ProduitPage.jsx` (Page Détail Produit)

*   **Rôle** : Affiche les détails d'un produit spécifique, y compris les déclinaisons, le stock et permet l'ajout au panier.
*   **Fichiers concernés** : `src/pages/ProduitPage.jsx`.
*   **Données affichées** : Détails du produit (nom, description, prix, images), stock, déclinaisons (combinaisons d'attributs).
*   **Logique importante** : Lit le paramètre `id` de l'URL pour charger le produit. Charge les informations de stock et les combinaisons. Résout les attributs des combinaisons. Gère l'ajout au panier en mettant à jour le `localStorage`.
*   **APIs utilisées** : `requeteGet('products', id)`, `requeteGet('stock_availables', null, 'filter[id_product]=...')`, `requeteGet('combinations', null, 'filter[id_product]=...')`, `requeteGet('product_option_values', id)`.

#### `PanierPage.jsx` (Page Panier)

*   **Rôle** : Affiche le contenu du panier de l'utilisateur, permet de modifier les quantités ou de supprimer des articles, et de passer à la validation de commande.
*   **Fichiers concernés** : `src/pages/PanierPage.jsx`.
*   **Données affichées** : Liste des produits dans le panier, quantités, prix unitaires, sous-total, total.
*   **Logique importante** : Lit le panier depuis `localStorage`. Permet la modification des quantités et la suppression d'articles. Met à jour le `localStorage` en conséquence. Redirige vers `/valider` pour la validation de commande.
*   **APIs utilisées** : Aucune API PrestaShop directe sur cette page, elle interagit principalement avec le `localStorage`.

#### `ValiderCommandePage.jsx` (Page Validation Commande)

*   **Rôle** : Permet à l'utilisateur de finaliser sa commande en fournissant les informations nécessaires (adresse, etc.) et de créer la commande dans PrestaShop.
*   **Fichiers concernés** : `src/pages/ValiderCommandePage.jsx`.
*   **Données affichées** : Résumé de la commande, formulaire de saisie des informations client/adresse, messages de succès/erreur.
*   **Logique importante** : Gère la création d'un compte invité si nécessaire. Crée séquentiellement une adresse, un panier et une commande dans PrestaShop. Vide le panier local après validation. Utilise `localStorage` pour l'utilisateur actif et le panier.
*   **APIs utilisées** : `requetePost('customers', xmlClient)` (pour les invités), `requetePost('addresses', xmlAdresse)`, `requetePost('carts', xmlPanier)`, `requetePost('orders', xmlCommande)`.

#### `MesCommandesPage.jsx` (Page Mes Commandes)

*   **Rôle** : Affiche l'historique des commandes de l'utilisateur connecté.
*   **Fichiers concernés** : `src/pages/MesCommandesPage.jsx`.
*   **Données affichées** : Liste des commandes passées par l'utilisateur, avec leurs statuts et détails.
*   **Logique importante** : Récupère les commandes associées à l'utilisateur actif depuis PrestaShop. Affiche les informations pertinentes.
*   **APIs utilisées** : `requeteGet('orders', null, 'filter[id_customer]=...')`.

### Pages Backoffice (accès protégé)

#### `LoginPage.jsx` (Page de Connexion)

*   **Rôle** : Permet aux administrateurs de se connecter à la partie backoffice de l'application.
*   **Fichiers concernés** : `src/pages/LoginPage.jsx`.
*   **Données affichées** : Formulaire de connexion (login, mot de passe), messages d'erreur.
*   **Logique importante** : Vérifie les identifiants (`admin`/`admin` en dur). En cas de succès, définit `localStorage.setItem('estConnecte', 'oui')` et redirige vers `/admin`.
*   **APIs utilisées** : Aucune API PrestaShop directe.

#### `Dashboard.jsx` (Tableau de Bord)

*   **Rôle** : Page d'accueil du backoffice, affichant un résumé des activités récentes (ex: dernières commandes) et des liens rapides vers d'autres sections administratives.
*   **Fichiers concernés** : `src/pages/Dashboard.jsx`.
*   **Données affichées** : Statistiques agrégées (ex: nombre de commandes), liens de navigation.
*   **Logique importante** : Charge les dernières commandes pour afficher un aperçu. Gère la déconnexion en effaçant `estConnecte` du `localStorage`.
*   **APIs utilisées** : `requeteGet('orders', null, 'display=full&sort=[id_DESC]&limit=100')`.

#### `ImportPage.jsx` (Page d'Import)

*   **Rôle** : Permet l'importation massive de données (produits, déclinaisons, clients, images) via des fichiers CSV et ZIP.
*   **Fichiers concernés** : `src/pages/ImportPage.jsx`.
*   **Données affichées** : Interface de glisser-déposer, progression de l'importation, journal des opérations, résumé.
*   **Logique importante** : Gère le traitement des fichiers ZIP (pour les images) et CSV (pour les données). Orchestre l'utilisation des services `csvParser`, `xmlBuilder`, `prestashopApi`, et `dataTransformer` pour créer/mettre à jour des entités PrestaShop. Utilise `jszip` pour la décompression.
*   **APIs utilisées** : `requeteGet('products', filter[reference]=...)`, `requetePostImage`, `requetePost` pour diverses ressources (produits, catégories, clients, etc.).

#### `CommandesPage.jsx` (Page de Gestion des Commandes)

*   **Rôle** : Permet aux administrateurs de visualiser et de gérer les commandes, notamment de changer leur statut.
*   **Fichiers concernés** : `src/pages/CommandesPage.jsx`.
*   **Données affichées** : Liste des commandes, détails des clients associés, statuts de commande, journal des actions.
*   **Logique importante** : Charge toutes les commandes et leurs statuts. Effectue des requêtes supplémentaires pour obtenir les noms des clients. Permet de modifier le statut d'une commande en mettant à jour l'objet commande complet via `requetePut`.
*   **APIs utilisées** : `requeteGet('orders', null, 'display=full&sort=[id_DESC]')`, `requeteGet('order_states', null, 'display=full')`, `requeteGet('customers', idClient)`, `requetePut('orders', id, texteXml)`.

#### `StockPage.jsx` (Page de Gestion des Stocks)

*   **Rôle** : Permet de visualiser et d'ajuster les niveaux de stock des produits.
*   **Fichiers concernés** : `src/pages/StockPage.jsx`.
*   **Données affichées** : Liste des produits avec leurs quantités en stock, historique des mouvements de stock, formulaire d'ajustement.
*   **Logique importante** : Charge les produits et leurs stocks disponibles. Interagit avec un endpoint personnalisé `/stock-api` pour l'historique et les ajustements de stock. Utilise à la fois l'API PrestaShop standard et un endpoint custom.
*   **APIs utilisées** : `requeteGet('products', null, 'display=full')`, `requeteGet('stock_availables', null, 'filter[id_product]=...')`, et un appel `fetch` vers `/stock-api`.

#### `ResetPage.jsx` (Page de Réinitialisation)

*   **Rôle** : Page administrative pour réinitialiser certaines données (potentiellement dangereuse).
*   **Fichiers concernés** : `src/pages/ResetPage.jsx`.
*   **Données affichées** : Options de réinitialisation, messages de confirmation/erreur.
*   **Logique importante** : Utilise `apiRecupererTousLesIds` et `requeteDelete` pour purger des ressources PrestaShop. **Zone sensible**.
*   **APIs utilisées** : `apiRecupererTousLesIds` (qui utilise `requeteGet`), `requeteDelete` pour diverses ressources.


## 10. Intégration API PrestaShop

*(Cette section a été détaillée précédemment sous le numéro 7. Elle est déplacée ici pour respecter la structure demandée.)*

Le module `src/services/prestashopApi.js` est le cœur de l'intégration avec l'API Web de PrestaShop. Il gère l'authentification, la construction des URLs, l'envoi des requêtes HTTP (GET, POST, PUT, DELETE) et le traitement des réponses XML.

### Fonctionnement de l'authentification

L'authentification auprès de l'API PrestaShop se fait en injectant la clé API (`CLE_API`) directement dans l'URL de chaque requête via le paramètre `?ws_key=`. Cette clé est lue depuis la variable d'environnement `VITE_PS_API_KEY` définie dans le fichier `.env`.

*   **Clé API** : `VITE_PS_API_KEY` (ex: `M6T82N2LN31TDAL28D9NYJUURATUGI65`)
*   **Emplacement** : Fichier `.env` à la racine du projet.
*   **Risques de sécurité éventuels** : L'injection de la clé API directement dans l'URL est une méthode d'authentification simple mais moins sécurisée que l'utilisation de `Basic Auth` via les en-têtes HTTP. Elle expose la clé API dans les logs du serveur web et potentiellement dans l'historique du navigateur ou les logs de proxy si la connexion n'est pas entièrement chiffrée (bien que le proxy Vite atténue ce risque en développement). Il est crucial de s'assurer que la clé API utilisée a des permissions minimales nécessaires et que l'environnement de production utilise des pratiques de sécurité plus robustes (par exemple, un serveur backend sécurisé qui gère les appels API et masque la clé).

### Construction des URLs d'API

La fonction `obtenirUrlApi(ressource, id, parametresAdditionnels)` est responsable de la construction de l'URL complète pour chaque appel API. Elle prend en compte la ressource (ex: `products`), un ID optionnel pour cibler une entité spécifique, et des paramètres additionnels (ex: `display=full`).

*   **Base URL** : `LIEN_BASE` est défini comme `/api`, qui est ensuite proxifié par `vite.config.js` vers l'URL réelle de l'instance PrestaShop (ex: `http://localhost/prestashop_edition_classic_version_8.2.6`).

### Ressources PrestaShop utilisées (`RESSOURCES_PS`)

Le tableau `RESSOURCES_PS` dans `prestashopApi.js` liste les ressources PrestaShop avec lesquelles l'application est configurée pour interagir. Chaque ressource a une `key` (le nom de la ressource dans l'API) et un `label` (pour l'affichage).

**Exemples de ressources :**

*   `products` (Produits)
*   `categories` (Catégories)
*   `customers` (Clients)
*   `orders` (Commandes)
*   `addresses` (Adresses)
*   `stock_availables` (Stocks)
*   `combinations` (Déclinaisons)
*   `images` (Images)
*   `order_states` (Statuts de commande)
*   `carts` (Paniers)

### Types de requêtes API et gestion des données

Le module `prestashopApi.js` fournit des fonctions asynchrones pour les opérations CRUD (Create, Read, Update, Delete) :

#### `requeteGet(ressource, id, parametresAdditionnels)`

*   **Rôle** : Récupérer des données depuis PrestaShop.
*   **Données envoyées** : Aucun corps de requête, les paramètres sont dans l'URL.
*   **Données reçues** : XML, qui est ensuite analysé et transformé en un objet JavaScript par `analyserTexteXml` et `xmlVersObjet`.
*   **Exemples d'utilisation** : Récupérer la liste des produits, les détails d'un client, les commandes, les stocks.

#### `requeteGetSchema(ressource)`

*   **Rôle** : Obtenir un 
schéma vide d'une ressource PrestaShop, utile pour construire de nouvelles entités.
*   **Données envoyées** : Aucun corps de requête, paramètre `schema=blank` dans l'URL.
*   **Données reçues** : XML représentant la structure vide de la ressource.
*   **Exemples d'utilisation** : Obtenir le modèle XML pour créer un nouveau produit ou une nouvelle adresse.

#### `requetePost(ressource, chaineXmlPrete)`

*   **Rôle** : Créer une nouvelle entité dans PrestaShop.
*   **Données envoyées** : Une chaîne XML (`chaineXmlPrete`) représentant la nouvelle entité. **Important** : Ne pas inclure la balise `<id>` car PrestaShop l'auto-incrémente.
*   **Données reçues** : XML de l'entité créée, incluant son nouvel ID.
*   **Exemples d'utilisation** : Créer un nouveau client, une nouvelle adresse, un nouveau panier, une nouvelle commande.

#### `requetePut(ressource, id, chaineXmlPrete)`

*   **Rôle** : Mettre à jour une entité existante dans PrestaShop.
*   **Données envoyées** : Une chaîne XML (`chaineXmlPrete`) représentant l'entité complète avec les modifications. **Important** : L'API PrestaShop ne supporte pas les mises à jour partielles. Il faut récupérer l'entité complète, modifier les champs souhaités, puis renvoyer l'intégralité de l'XML.
*   **Données reçues** : XML de l'entité mise à jour.
*   **Exemples d'utilisation** : Modifier le statut d'une commande, mettre à jour les informations d'un produit.

#### `requeteDelete(ressource, id)`

*   **Rôle** : Supprimer une entité de PrestaShop.
*   **Données envoyées** : Aucun corps de requête, l'ID de la ressource est dans l'URL.
*   **Données reçues** : `true` en cas de succès.
*   **Exemples d'utilisation** : Supprimer un produit, un client, une commande.

#### Fonctions auxiliaires d'analyse

*   `apiCompterItems(ressource)` : Compte le nombre d'éléments pour une ressource donnée sans récupérer toutes les données. Utile pour des vérifications rapides.
*   `apiRecupererTousLesIds(ressource)` : Récupère tous les IDs d'une ressource. Particulièrement utile pour des opérations de purge massive, comme dans `ResetPage.jsx`.

#### `requetePostImage(idProduit, fichierImage, nomFichier)`

*   **Rôle** : Télécharger une image pour un produit spécifique.
*   **Données envoyées** : Un objet `FormData` contenant le fichier image. **Important** : Contrairement aux autres requêtes, celle-ci utilise `multipart/form-data` et non XML.
*   **Données reçues** : `true` en cas de succès.
*   **Exemples d'utilisation** : Utilisé dans `ImportPage.jsx` pour associer des images aux produits.

### Transformation des données (XML vers Objet JavaScript)

L'API PrestaShop renvoie des données au format XML. Le module `prestashopApi.js` inclut deux fonctions clés pour transformer ce XML en objets JavaScript manipulables :

*   `analyserTexteXml(texteXml)` : Prend une chaîne XML et la convertit en un objet `Document` DOM. Cette fonction inclut une vérification des erreurs de parsing pour s'assurer que la réponse est bien du XML valide.
*   `xmlVersObjet(element)` : Une fonction récursive qui parcourt l'arbre DOM généré par `analyserTexteXml` et le transforme en un objet JavaScript pur. Cela permet d'accéder aux données de manière intuitive (ex: `objet.product.name` au lieu de manipulations DOM complexes).

### Où se trouvent les clés/API URL

*   **URL de l'API PrestaShop** : Définie dans le fichier `.env` sous `VITE_PS_API_URL`. Elle est ensuite utilisée dans `vite.config.js` pour configurer le proxy.
*   **Clé API PrestaShop** : Définie dans le fichier `.env` sous `VITE_PS_API_KEY`.

### Risques de sécurité éventuels

Outre l'exposition de la clé API dans l'URL mentionnée précédemment, d'autres risques peuvent inclure :

*   **Permissions de la clé API** : Si la clé API a des permissions trop larges (par exemple, accès à toutes les ressources en lecture/écriture), une compromission de cette clé pourrait avoir des conséquences graves sur l'intégrité des données PrestaShop.
*   **Validation des entrées** : Bien que l'API PrestaShop effectue sa propre validation, il est crucial que l'application React valide également les données côté client avant de les envoyer, afin de prévenir les injections de code ou les données malformées.
*   **Exposition d'informations sensibles** : S'assurer que les données sensibles (comme les informations client complètes) ne sont pas exposées inutilement dans le front-office ou dans les logs de l'application.


### Concepts React essentiels utilisés dans ce projet

Ce projet utilise les concepts fondamentaux de React, en particulier les **Hooks**, pour construire son interface utilisateur. Voici une explication pédagogique des éléments que vous rencontrerez le plus souvent dans le code.

#### JSX (JavaScript XML)

*   **Définition** : Le JSX est une extension de syntaxe pour JavaScript qui permet d'écrire du code qui ressemble à du HTML directement dans les fichiers JavaScript. React utilise le JSX pour décrire à quoi doit ressembler l'interface utilisateur.
*   **Dans ce projet** : Vous verrez du JSX dans tous les fichiers `.jsx` (par exemple, `App.jsx`, `BoutiquePage.jsx`). C'est ce qui permet de définir la structure visuelle de vos composants.
    ```jsx
    // Exemple simple de JSX dans un composant
    function MonComposant() {
      return (
        <div>
          <h1>Bonjour, monde !</h1>
          <p>Ceci est un paragraphe en JSX.</p>
        </div>
      );
    }
    ```
*   **Pourquoi c'est utile** : Le JSX rend le code plus lisible et plus facile à comprendre, car la logique de l'interface utilisateur et la logique de rendu sont regroupées au même endroit.

#### Composants

*   **Définition** : Un composant est une pièce de code réutilisable et autonome qui représente une partie de l'interface utilisateur. Pensez-y comme à un bloc de construction Lego. Chaque composant a sa propre logique et son propre rendu.
*   **Dans ce projet** : Vous trouverez des composants dans `src/components` (comme `Header.jsx`, `AppLayout.jsx`) et `src/pages` (comme `BoutiquePage.jsx`, `LoginPage.jsx`). Chaque fichier `.jsx` exporte généralement un composant.
    ```jsx
    // Exemple de composant fonctionnel
    function BoutonPersonnalise({ texte, onClick }) {
      return (
        <button onClick={onClick}>
          {texte}
        </button>
      );
    }
    ```
*   **Pourquoi c'est utile** : Les composants permettent de diviser une interface complexe en petites parties gérables, facilitant la maintenance, la réutilisation et la collaboration.

#### Props (Propriétés)

*   **Définition** : Les 
Props sont des arguments que vous passez à un composant React. Elles permettent aux composants parents de communiquer des données à leurs enfants. Les props sont en lecture seule pour le composant enfant.
*   **Dans ce projet** : Vous verrez des props utilisées partout où un composant parent passe des informations à un composant enfant. Par exemple, un composant `ProduitCard` pourrait recevoir les `props` `produit` et `onClick`.
    ```jsx
    // Exemple de passage de props
    function Parent() {
      const nom = "Alice";
      return <Enfant prenom={nom} />;
    }

    function Enfant(props) {
      return <p>Bonjour, {props.prenom}!</p>;
    }
    ```
*   **Pourquoi c'est utile** : Les props facilitent la réutilisation des composants et la gestion du flux de données unidirectionnel de React (du parent à l'enfant).

#### State (État)

*   **Définition** : L'état est un ensemble de données qui appartient à un composant et qui peut changer au fil du temps. Lorsque l'état d'un composant change, React re-rend le composant pour refléter ces changements dans l'interface utilisateur.
*   **Dans ce projet** : L'état est géré à l'aide de Hooks, principalement `useState`.
*   **Pourquoi c'est utile** : L'état permet aux composants d'être interactifs et dynamiques, en répondant aux actions de l'utilisateur ou aux données reçues.

#### Hooks

*   **Définition** : Les Hooks sont des fonctions spéciales qui vous permettent d'utiliser l'état et d'autres fonctionnalités de React sans écrire de classes. Ils commencent tous par `use` (par exemple, `useState`, `useEffect`).
*   **Dans ce projet** : Les Hooks sont omniprésents. Vous les verrez dans presque tous les composants fonctionnels pour gérer l'état local, les effets de bord, etc.
*   **Pourquoi c'est utile** : Les Hooks simplifient la logique des composants, les rendant plus lisibles et plus faciles à tester.

#### `useState`

*   **Définition** : Le Hook `useState` permet d'ajouter une variable d'état à un composant fonctionnel. Il renvoie une paire : la valeur actuelle de l'état et une fonction qui vous permet de la mettre à jour.
*   **Dans ce projet** : Utilisé dans de nombreuses pages pour gérer l'état des formulaires, les données chargées, les messages d'erreur, etc. Par exemple, dans `BoutiquePage.jsx` pour `produits`, `categories`, `chargement`, `rechercheNom`, etc.
    ```jsx
    // Exemple d'utilisation de useState
    import React, { useState } from 'react';

    function Compteur() {
      const [count, setCount] = useState(0); // count = 0, setCount est la fonction pour changer count

      return (
        <div>
          <p>Vous avez cliqué {count} fois</p>
          <button onClick={() => setCount(count + 1)}>Cliquez-moi</button>
        </div>
      );
    }
    ```
*   **Pourquoi c'est utile** : C'est le moyen le plus courant de gérer l'état local dans les composants fonctionnels React.

#### `useEffect`

*   **Définition** : Le Hook `useEffect` vous permet d'effectuer des 
effets de bord dans les composants fonctionnels. Un effet de bord est toute opération qui interagit avec le monde extérieur à votre composant (par exemple, les requêtes de données, les abonnements, la manipulation directe du DOM).
*   **Dans ce projet** : `useEffect` est largement utilisé pour charger des données depuis l'API PrestaShop lorsque le composant est monté ou lorsque certaines dépendances changent. Par exemple, dans `BoutiquePage.jsx` pour charger les produits et les catégories au démarrage de la page.
    ```jsx
    // Exemple d'utilisation de useEffect pour charger des données
    import React, { useState, useEffect } from 'react';
    import { requeteGet } from '../services/prestashopApi';

    function ListeProduits() {
      const [produits, setProduits] = useState([]);

      useEffect(() => {
        async function chargerProduits() {
          try {
            const xmlProduits = await requeteGet('products');
            // ... transformer XML en objet et mettre à jour l'état
            setProduits(vosProduitsTransformes);
          } catch (erreur) {
            console.error("Erreur lors du chargement des produits", erreur);
          }
        }
        chargerProduits();
      }, []); // Le tableau vide signifie que cet effet ne s'exécute qu'une seule fois au montage

      return (
        // ... affichage des produits
      );
    }
    ```
*   **Pourquoi c'est utile** : `useEffect` permet de gérer le cycle de vie des composants (montage, mise à jour, démontage) et d'effectuer des opérations asynchrones de manière propre et contrôlée.

#### Routing (Routage)

*   **Définition** : Le routage est le mécanisme qui permet à une application web de naviguer entre différentes 
vues ou pages sans recharger la page entière. Dans ce projet, `react-router-dom` est utilisé.
*   **Dans ce projet** : Le routage est configuré dans `src/App.jsx`. Il définit des chemins (`path`) et les composants (`element`) à afficher pour chaque chemin. Il gère également la protection des routes (`RouteProtegee`).
    ```jsx
    // src/App.jsx - Exemple de route
    <Route path="/boutique" element={<BoutiquePage />} />
    ```
*   **Pourquoi c'est utile** : Le routage permet de créer des applications monopages (Single Page Applications - SPA) qui offrent une expérience utilisateur fluide et rapide, similaire à une application de bureau.

#### Appels API

*   **Définition** : Les appels API (Application Programming Interface) sont des requêtes faites à un serveur externe (ici, PrestaShop) pour récupérer, envoyer, modifier ou supprimer des données.
*   **Dans ce projet** : Tous les appels API sont centralisés dans `src/services/prestashopApi.js`. Les fonctions comme `requeteGet`, `requetePost`, `requetePut`, `requeteDelete` sont utilisées pour interagir avec PrestaShop.
    ```jsx
    // Exemple d'appel API dans un composant
    useEffect(() => {
      async function chargerProduits() {
        const produitsXml = await requeteGet('products', null, 'display=full');
        // ... traitement des produits
      }
      chargerProduits();
    }, []);
    ```
*   **Pourquoi c'est utile** : Les API sont le pont entre votre application frontend et le backend (la base de données PrestaShop), permettant à votre application d'être dynamique et de travailler avec des données réelles.

#### Cycle de rendu

*   **Définition** : Le cycle de rendu de React décrit comment et quand les composants sont affichés et mis à jour à l'écran. Un composant est rendu (ou re-rendu) lorsque son état ou ses props changent.
*   **Dans ce projet** : Chaque fois qu'un `useState` est mis à jour (par exemple, `setProduits` dans `BoutiquePage.jsx`), le composant et ses enfants concernés sont re-rendus pour afficher les nouvelles données.
*   **Pourquoi c'est utile** : Comprendre le cycle de rendu est crucial pour optimiser les performances de votre application et éviter les re-rendus inutiles.

#### Gestion des événements

*   **Définition** : La gestion des événements en React consiste à répondre aux interactions de l'utilisateur (clics, saisies au clavier, soumissions de formulaires, etc.).
*   **Dans ce projet** : Vous trouverez des gestionnaires d'événements attachés aux éléments JSX, comme `onClick` sur un bouton ou `onChange` sur un champ de saisie. Ces gestionnaires appellent des fonctions JavaScript qui mettent à jour l'état ou déclenchent d'autres actions.
    ```jsx
    // Exemple de gestion d'événement
    function MonBouton() {
      const handleClick = () => {
        alert("Bouton cliqué !");
      };
      return <button onClick={handleClick}>Cliquez-moi</button>;
    }
    ```
*   **Pourquoi c'est utile** : C'est le mécanisme qui rend votre application interactive et réactive aux actions de l'utilisateur.

#### Structure des dossiers

*   **Définition** : La manière dont les fichiers et dossiers sont organisés dans le projet.
*   **Dans ce projet** : Le projet suit une structure logique :
    *   `src/` : Code source principal.
    *   `src/components/` : Composants réutilisables (souvent des éléments d'UI génériques).
    *   `src/components/Layout/` : Composants de mise en page (structure globale des pages).
    *   `src/pages/` : Composants représentant des pages complètes de l'application.
    *   `src/services/` : Modules contenant la logique métier et les interactions avec des services externes (API).
*   **Pourquoi c'est utile** : Une bonne structure de dossiers rend le projet plus facile à naviguer, à comprendre et à maintenir, surtout à mesure qu'il grandit.

#### `import`/`export`

*   **Définition** : Les déclarations `import` et `export` sont des fonctionnalités de JavaScript moderne qui permettent de diviser le code en modules réutilisables. `export` rend une fonction, une classe ou une variable disponible pour d'autres fichiers, et `import` permet d'utiliser ces éléments exportés.
*   **Dans ce projet** : Vous verrez `import` et `export` dans presque tous les fichiers JavaScript/JSX pour partager des composants, des fonctions utilitaires et des constantes.
    ```jsx
    // src/components/MonComposant.jsx
    export function MonComposant() { /* ... */ }

    // src/pages/MaPage.jsx
    import { MonComposant } from '../components/MonComposant';
    ```
*   **Pourquoi c'est utile** : Le système de modules JavaScript favorise la modularité, la réutilisabilité du code et aide à éviter les conflits de noms.

#### `async`/`await`

*   **Définition** : `async` et `await` sont des mots-clés JavaScript qui simplifient l'écriture de code asynchrone (code qui ne s'exécute pas immédiatement, comme les appels API). Une fonction `async` renvoie toujours une promesse, et `await` peut être utilisé à l'intérieur d'une fonction `async` pour 
attendre la résolution d'une promesse de manière non bloquante.
*   **Dans ce projet** : Vous verrez `async` et `await` utilisés dans toutes les fonctions qui effectuent des appels API (par exemple, `requeteGet`, `requetePost` dans `prestashopApi.js`, et les fonctions de chargement de données dans les pages comme `BoutiquePage.jsx`).
    ```jsx
    // Exemple d'utilisation de async/await
    async function recupererDonnees() {
      try {
        const reponse = await fetch("https://api.example.com/data");
        const donnees = await reponse.json();
        console.log(donnees);
      } catch (erreur) {
        console.error("Erreur de récupération :", erreur);
      }
    }
    ```
*   **Pourquoi c'est utile** : Ils rendent le code asynchrone beaucoup plus facile à lire et à écrire, en le faisant ressembler à du code synchrone, évitant ainsi la "pyramide de la mort" des callbacks.

#### `fetch` ou `axios`

*   **Définition** : Ce sont des bibliothèques ou des APIs JavaScript utilisées pour faire des requêtes HTTP (appels API) depuis le navigateur.
    *   `fetch` est une API native du navigateur, moderne et basée sur les promesses.
    *   `axios` est une bibliothèque tierce populaire qui offre des fonctionnalités supplémentaires (comme l'interception des requêtes/réponses, la gestion automatique des erreurs, etc.) et une API légèrement plus simple que `fetch` pour certains cas.
*   **Dans ce projet** : Le projet utilise l'API native `fetch` pour toutes ses requêtes HTTP vers PrestaShop. Vous ne trouverez pas `axios` dans ce projet.
    ```jsx
    // Exemple d'utilisation de fetch dans prestashopApi.js
    const reponseServeur = await fetch(urlCible, {
      method: 'GET',
      headers: { 'Accept': 'application/xml' }
    });
    ```
*   **Pourquoi c'est utile** : `fetch` est l'outil standard pour interagir avec les APIs web, permettant à l'application de récupérer et d'envoyer des données.

#### Gestion des erreurs

*   **Définition** : La gestion des erreurs est la manière dont l'application réagit aux problèmes inattendus (par exemple, une API qui ne répond pas, des données malformées, une erreur réseau).
*   **Dans ce projet** : Les erreurs sont principalement gérées à l'aide de blocs `try...catch` autour des appels `await` (notamment dans `prestashopApi.js` et dans les `useEffect` des pages). Les erreurs sont souvent loguées dans la console (`console.error`) et parfois affichées à l'utilisateur via des messages d'état.
    ```jsx
    // Exemple de gestion d'erreur dans prestashopApi.js
    if (!reponseServeur.ok) {
      throw new Error(`Échec brutal de la lecture asynchrone (HTTP GET) sur l'entité ${ressource} : code ${reponseServeur.status}`);
    }
    ```
    Dans les composants, cela peut se traduire par la mise à jour d'un état d'erreur :
    ```jsx
    // Exemple de gestion d'erreur dans un composant
    const [erreur, setErreur] = useState(null);

    useEffect(() => {
      async function chargerDonnees() {
        try {
          // ... appel API
        } catch (err) {
          setErreur("Impossible de charger les données : " + err.message);
        }
      }
      chargerDonnees();
    }, []);

    if (erreur) return <p style={{ color: 'red' }}>{erreur}</p>;
    ```
*   **Pourquoi c'est utile** : Une bonne gestion des erreurs rend l'application plus robuste et offre une meilleure expérience utilisateur en informant l'utilisateur des problèmes et en évitant les plantages inattendus.

## 8. Composants importants

Cette section décrit les composants React les plus significatifs du projet, en détaillant leur rôle, leurs propriétés (props), leur état (state), leur logique métier et les risques potentiels liés à leur modification.

### `App.jsx` (Composant Racine et Routeur)

Bien que déjà mentionné comme le routeur principal, `App.jsx` est aussi un composant fondamental. Son rôle est d'orchestrer l'ensemble de l'application en définissant les routes et en appliquant les layouts et la protection nécessaires.

*   **Rôle** : Point d'entrée logique de l'application, gestion du routage et de la structure globale.
*   **Props** : Aucune prop directe, il gère ses enfants via les `Route` de `react-router-dom`.
*   **State** : Aucun état local (`useState`) direct. L'état de connexion est géré via `localStorage` dans `RouteProtegee`.
*   **Logique métier** : Définition des routes backoffice et frontoffice, implémentation de la `RouteProtegee` pour l'authentification du backoffice.
*   **Risques de modification** : Toute modification ici peut impacter l'ensemble de la navigation et l'accès aux différentes parties de l'application. Une erreur pourrait rendre des pages inaccessibles ou compromettre la sécurité du backoffice.

### `RouteProtegee` (Composant de Protection des Routes)

Ce n'est pas un fichier séparé, mais une fonction composant définie directement dans `App.jsx`.

*   **Rôle** : Vérifier si l'utilisateur est connecté avant d'autoriser l'accès aux routes enfants (backoffice).
*   **Props** : `children` (les composants à rendre si l'utilisateur est connecté).
*   **State** : Aucun état local. Utilise `localStorage.getItem("estConnecte")` pour vérifier l'état de connexion.
*   **Logique métier** : Redirige vers `/login` si l'utilisateur n'est pas connecté.
*   **Risques de modification** : Une modification incorrecte pourrait bloquer l'accès au backoffice même pour les utilisateurs connectés, ou au contraire, permettre un accès non autorisé.

### `AppLayout.jsx` (Layout du Backoffice)

*   **Rôle** : Fournir la structure de base pour les pages du backoffice. Actuellement, il s'agit d'un layout très minimaliste.
*   **Fichiers concernés** : `src/components/Layout/AppLayout.jsx`.
*   **Props** : `Outlet` de `react-router-dom` pour rendre les composants enfants de la route active.
*   **State** : Aucun.
*   **Logique métier** : Encapsule le contenu des pages admin dans un conteneur simple. Il ne contient pas de barre latérale ou d'en-tête spécifiques, ce qui est une simplification notable.
*   **Risques de modification** : L'ajout de fonctionnalités (comme une barre latérale ou un en-tête commun) devrait se faire ici. Des modifications incorrectes pourraient affecter l'affichage de toutes les pages du backoffice.

### `FrontLayout.jsx` (Layout du Frontoffice)

*   **Rôle** : Fournir la structure de base (notamment la barre de navigation supérieure) pour les pages du frontoffice.
*   **Fichiers concernés** : `src/components/Layout/FrontLayout.jsx`.
*   **Props** : `Outlet` de `react-router-dom` pour rendre les composants enfants de la route active.
*   **State** : Gère l'utilisateur actif et le contenu du panier via `localStorage` pour afficher des informations comme le nombre d'articles dans le panier.
*   **Logique métier** : Affiche une barre de navigation avec des liens vers les différentes pages du frontoffice et des informations sur l'utilisateur et le panier.
*   **Risques de modification** : Des changements dans ce layout affecteront l'apparence et la navigation de toutes les pages publiques. Une erreur dans la lecture du `localStorage` pourrait afficher des informations incorrectes sur le panier ou l'utilisateur.

### `Header.jsx` (Composant d'En-tête)

*   **Rôle** : Composant générique d'en-tête. Son utilisation exacte dans les layouts n'est pas directement visible dans `App.jsx` ou `FrontLayout.jsx` mais il est importé dans `FrontLayout.jsx`.
*   **Fichiers concernés** : `src/components/Layout/Header.jsx`.
*   **Props** : Non spécifié sans lire le fichier, mais typiquement, il recevrait des props pour le titre, les liens de navigation, etc.
*   **State** : Aucun état local.
*   **Logique métier** : Fournit une structure d'en-tête réutilisable.
*   **Risques de modification** : Si ce composant est utilisé, des modifications pourraient affecter l'en-tête de l'application.

### `Sidebar.jsx` (Composant de Barre Latérale)

*   **Rôle** : Composant de barre latérale, probablement destiné au backoffice. **Attention :** Ce composant est présent dans le code mais n'est pas actuellement utilisé par `AppLayout.jsx`, ce qui suggère qu'il pourrait être une fonctionnalité en attente ou abandonnée.
*   **Fichiers concernés** : `src/components/Layout/Sidebar.jsx`.
*   **Props** : Non spécifié.
*   **State** : Utilise `useState` et `useEffect` pour vérifier la connexion à l'API PrestaShop (`requeteGet('products')`) et afficher un statut. Gère également l'état d'ouverture/fermeture de la barre latérale.
*   **Logique métier** : Affiche des liens de navigation pour le backoffice et un lien vers le backoffice PrestaShop. Gère la déconnexion.
*   **Risques de modification** : Si ce composant est réactivé, des modifications pourraient affecter la navigation et l'affichage du backoffice. Son état actuel de non-utilisation est un point à noter.

### Composants de Page (`src/pages/*`)

Chaque fichier dans `src/pages/` est un composant React qui représente une page complète de l'application. Ils sont importants car ils contiennent la logique spécifique à chaque fonctionnalité métier. Par exemple :

*   `BoutiquePage.jsx` : Gère l'affichage et le filtrage des produits.
*   `ValiderCommandePage.jsx` : Orchestre le processus de commande en plusieurs étapes.
*   `ImportPage.jsx` : Gère la logique complexe d'importation de données.

Leur rôle, props, state et logique métier ont été brièvement décrits dans la section 6. Les risques de modification sont liés à la fonctionnalité spécifique qu'ils implémentent. Toute modification doit être testée rigoureusement pour s'assurer qu'elle n'introduit pas de régressions dans le flux utilisateur ou l'interaction avec l'API PrestaShop.

## 9. Gestion des données

La gestion des données dans ce projet est principalement décentralisée et s'appuie sur les mécanismes natifs de React et du navigateur.

### State Management (Gestion de l'état)

*   **`useState`** : C'est la méthode prédominante pour gérer l'état local au sein des composants fonctionnels. Chaque composant gère son propre état interne (par exemple, les valeurs des champs de formulaire, les listes de produits, les messages d'erreur, les indicateurs de chargement). Lorsque l'état est mis à jour via la fonction `set` fournie par `useState`, le composant est re-rendu pour refléter ces changements.

    *Exemple* : Dans `BoutiquePage.jsx`, `useState` est utilisé pour `produits`, `categories`, `chargement`, `rechercheNom`, `categorieFiltre`, `prixMin`, `prixMax`.

*   **`useEffect`** : Souvent utilisé en conjonction avec `useState` pour charger des données asynchrones (via les appels API) et mettre à jour l'état du composant une fois les données reçues. Il permet également de synchroniser l'état du composant avec des systèmes externes ou de nettoyer des ressources.

    *Exemple* : Dans `BoutiquePage.jsx`, un `useEffect` est utilisé pour charger les produits et les catégories au montage du composant.

*   **Absence de bibliothèques de gestion d'état globales** : Le `package.json` ne liste pas de bibliothèques comme Redux, Zustand, ou Recoil. Cela signifie que le projet n'utilise pas de magasin d'état global centralisé. La communication entre composants non-parents/enfants se fait généralement par des props drilling (passage de props à travers plusieurs niveaux de composants) ou via `localStorage`.

### Flux des données

Le flux des données suit un modèle unidirectionnel typique de React :

1.  **Source des données** : Les données proviennent principalement de l'API PrestaShop via le service `prestashopApi.js` ou sont stockées localement dans `localStorage`.
2.  **Chargement des données** : Les composants de page (ou parfois des composants plus petits) déclenchent des appels API via `useEffect` pour récupérer les données nécessaires.
3.  **Stockage temporaire** : Les données récupérées sont stockées dans l'état local du composant (`useState`).
4.  **Affichage** : Les données de l'état sont utilisées pour rendre l'interface utilisateur du composant.
5.  **Interaction utilisateur** : Les actions de l'utilisateur (clics, saisies) déclenchent des gestionnaires d'événements qui peuvent :
    *   Mettre à jour l'état local du composant.
    *   Déclencher de nouveaux appels API (par exemple, pour envoyer des données à PrestaShop).
    *   Modifier des données dans `localStorage`.

### `localStorage`

Le `localStorage` du navigateur est largement utilisé dans ce projet pour persister des informations côté client entre les sessions ou les rechargements de page.

*   **`estConnecte`** : Indique si un utilisateur est connecté au backoffice. Utilisé par `RouteProtegee` dans `App.jsx`.
*   **`utilisateurActif`** : Stocke les informations de l'utilisateur actuellement sélectionné en frontoffice (depuis `SelectUtilisateurPage.jsx`).
*   **`panier_<id>` ou `panier_anonyme`** : Stocke le contenu du panier de l'utilisateur. La clé du panier dépend de l'utilisateur actif ou est générique pour les utilisateurs anonymes.

*Risques* : Bien que pratique, `localStorage` n'est pas sécurisé pour stocker des informations sensibles. Pour ce projet, `estConnecte` et `utilisateurActif` sont des informations de session simples, mais il est important de noter que `localStorage` est accessible via JavaScript et n'est pas chiffré. Pour des applications avec des exigences de sécurité plus élevées, des mécanismes comme les cookies HTTP-only ou des solutions de gestion de session backend seraient préférables.

### Contexte (Context API)

Il n'y a pas d'utilisation explicite du Context API de React visible dans les fichiers clés analysés. Si des données devaient être partagées entre de nombreux composants sans passer par le 
props drilling, le Context API serait une solution appropriée. Son absence suggère que le partage d'état global n'est pas une exigence majeure ou est géré par d'autres moyens (comme `localStorage` pour certaines informations de session).


## 11. Configuration du projet

Cette section détaille les fichiers de configuration clés du projet, expliquant leur rôle et leur importance.

### `package.json`

Le fichier `package.json` est le manifeste du projet. Il contient des métadonnées sur le projet et gère ses dépendances et scripts.

*   **`name`** : Nom du projet (`newapp`).
*   **`version`** : Version actuelle du projet (`0.0.0`).
*   **`private`** : Indique que le projet n'est pas destiné à être publié en tant que package npm (`true`).
*   **`type`** : Défini à `module`, ce qui signifie que les fichiers JavaScript du projet utilisent la syntaxe des modules ES (import/export).
*   **`scripts`** : Commandes raccourcies pour exécuter des tâches courantes :
    *   `dev` : Lance le serveur de développement Vite (`vite`).
    *   `build` : Crée une version optimisée pour la production (`vite build`).
    *   `lint` : Exécute ESLint pour vérifier la qualité du code (`eslint .`).
    *   `preview` : Lance un serveur local pour prévisualiser la version de production (`vite preview`).
*   **`dependencies`** : Liste des bibliothèques nécessaires au fonctionnement de l'application en production :
    *   `jszip`: Pour la manipulation de fichiers ZIP (utilisé dans `ImportPage.jsx`).
    *   `lucide-react`: Bibliothèque d'icônes React.
    *   `papaparse`: Pour l'analyse de fichiers CSV (utilisé dans `csvParser.js`).
    *   `react`: La bibliothèque JavaScript pour construire des interfaces utilisateur.
    *   `react-dom`: Le package qui permet à React d'interagir avec le DOM du navigateur.
    *   `react-router-dom`: Pour la gestion du routage dans l'application.
*   **`devDependencies`** : Liste des bibliothèques nécessaires uniquement pour le développement et le build :
    *   `@eslint/js`, `eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`: Outils et plugins pour ESLint.
    *   `@types/react`, `@types/react-dom`: Définitions de types pour TypeScript (même si le projet est en JavaScript, ces types peuvent être utilisés par l'IDE pour l'autocomplétion et la vérification).
    *   `@vitejs/plugin-react`: Plugin Vite pour le support de React.
    *   `vite`: Le bundler et serveur de développement utilisé.

### `vite.config.js`

Ce fichier configure Vite, l'outil de build et serveur de développement. Il est crucial pour le bon fonctionnement de l'environnement de développement et la compilation de l'application.

*   **`defineConfig`** : Fonction utilitaire de Vite pour définir la configuration.
*   **`plugins`** : Liste des plugins utilisés. Ici, `react()` est utilisé pour le support de React.
*   **`server`** : Configuration du serveur de développement local :
    *   `port`: Le port sur lequel le serveur de développement écoute (ici, `5173`).
    *   `proxy`: Configure des règles de proxy pour rediriger certaines requêtes. C'est essentiel pour contourner les problèmes de CORS (Cross-Origin Resource Sharing) lors des appels à l'API PrestaShop.
        *   `'/api'`: Toutes les requêtes commençant par `/api` sont redirigées vers `http://localhost/prestashop_edition_classic_version_8.2.6`. `changeOrigin: true` modifie l'en-tête `Host` de la requête pour qu'il corresponde à l'URL cible, et `secure: false` désactive la vérification des certificats SSL (utile en développement local).
        *   `'/stock-api'`: Les requêtes vers `/stock-api` sont redirigées vers un script PHP spécifique de PrestaShop (`stock_update.php`). Cela indique l'utilisation d'un endpoint personnalisé en plus de l'API Web standard de PrestaShop.

### Fichiers `.env`

Les fichiers `.env` sont utilisés pour stocker les variables d'environnement spécifiques à l'environnement (développement, production, etc.). Ils ne sont pas versionnés (grâce à `.gitignore`) pour des raisons de sécurité et de flexibilité.

*   **`VITE_PS_API_URL`** : L'URL de base de votre installation PrestaShop. Utilisée par le proxy Vite et potentiellement par le code client pour construire des URLs non-proxifiées si nécessaire.
*   **`VITE_PS_API_KEY`** : La clé d'API Web de PrestaShop. C'est une information sensible qui permet à l'application de s'authentifier auprès de PrestaShop.
*   **`VITE_PS_ADMIN_PATH`** : Le chemin d'accès au dossier d'administration de PrestaShop (par défaut `admin123`).

### `eslint.config.js`

Ce fichier configure ESLint, un outil d'analyse statique de code qui identifie les problèmes de programmation, les bugs, les erreurs de style et les constructions suspectes. Il aide à maintenir une qualité de code constante et à prévenir les erreurs.

*   **Rôle** : Définir les règles de linting pour le projet.
*   **Contenu** : Il inclut des configurations recommandées (`@eslint/js.configs.recommended`) et des plugins spécifiques à React (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) pour s'assurer que le code React suit les meilleures pratiques.

### Scripts (dans `package.json`)

Les scripts définis dans `package.json` sont des commandes shell qui peuvent être exécutées via `npm run <script-name>`. Ils automatisent les tâches courantes du projet.

*   `npm run dev`: Lance le serveur de développement.
*   `npm run build`: Compile l'application pour la production.
*   `npm run lint`: Exécute l'analyse de code.
*   `npm run preview`: Prévisualise la version de production.

### Autres fichiers de configuration

*   **`package-lock.json`** : Généré automatiquement par npm, il enregistre l'arbre exact des dépendances installées, garantissant que les installations futures produiront le même arbre de dépendances.
*   **`index.html`** : Le fichier HTML principal qui sert de point d'entrée à l'application React. Il contient l'élément `<div id="root"></div>` où l'application React est montée.
*   **`proxy_test.js` et `rewrite.js`** : Ces fichiers semblent être des scripts utilitaires ou de test liés à la configuration du serveur ou à la gestion des URLs. Leur rôle exact nécessiterait une analyse plus approfondie de leur contenu s'ils sont actifs dans le projet.

## 12. Comment modifier l’application

Cette section vous guidera à travers des cas concrets de modifications que vous pourriez être amené à réaliser sur l'application, en vous expliquant où chercher et quoi modifier.

### Changer un texte affiché à l'écran

*   **Cas concret** : Modifier le titre d'une page ou le libellé d'un bouton.
*   **Où chercher** : Identifiez la page ou le composant concerné dans `src/pages/` ou `src/components/`. Le texte sera directement dans le JSX du composant.
*   **Exemple** : Pour changer le titre de la page d'accueil (`SelectUtilisateurPage.jsx`), ouvrez `src/pages/SelectUtilisateurPage.jsx` et recherchez le texte à modifier. Par exemple, si vous voyez `<h1>Sélectionnez un utilisateur</h1>`, vous pouvez le changer en `<h1>Bienvenue sur la boutique !</h1>`.
*   **Pourquoi** : Le texte est une partie statique du rendu du composant.
*   **Risques possibles** : Aucun risque majeur si seule la chaîne de caractères est modifiée. Assurez-vous de ne pas casser la syntaxe JSX.

### Modifier un formulaire existant

*   **Cas concret** : Changer le libellé d'un champ, ajouter une validation simple, ou modifier le comportement à la soumission.
*   **Où chercher** : Le formulaire se trouvera dans le composant de la page correspondante (par exemple, `LoginPage.jsx` pour le formulaire de connexion, `ValiderCommandePage.jsx` pour le formulaire de commande).
*   **Exemple** : Dans `LoginPage.jsx`, si vous voulez changer le placeholder du champ login, recherchez l'élément `<input type="text" ... placeholder="Login" />` et modifiez l'attribut `placeholder`.
*   **Pourquoi** : Les formulaires sont des éléments JSX avec des attributs et des gestionnaires d'événements (`onChange`, `onSubmit`) qui gèrent l'état local du composant (`useState`).
*   **Risques possibles** : Des modifications incorrectes des gestionnaires d'événements ou de l'état peuvent empêcher le formulaire de fonctionner correctement ou d'envoyer les bonnes données.

### Ajouter un champ à un formulaire

*   **Cas concret** : Ajouter un nouveau champ (par exemple, un numéro de téléphone) au formulaire de création de compte invité sur la page de validation de commande.
*   **Où chercher** : `src/pages/ValiderCommandePage.jsx`.
*   **Étapes** :
    1.  **Ajouter l'élément JSX** : Insérez un nouvel élément `<input>` ou `<select>` dans le JSX du formulaire.
    2.  **Gérer l'état** : Ajoutez un nouveau `useState` pour ce champ (par exemple, `const [telephone, setTelephone] = useState('');`).
    3.  **Lier l'input à l'état** : Utilisez `value={telephone}` et `onChange={(e) => setTelephone(e.target.value)}` sur le nouvel élément input.
    4.  **Mettre à jour la logique d'envoi** : Si ce champ doit être envoyé à PrestaShop, vous devrez modifier la chaîne XML construite pour la ressource correspondante (par exemple, `customers` ou `addresses`) dans `ValiderCommandePage.jsx` ou `xmlBuilder.js`.
*   **Pourquoi** : Chaque champ de formulaire est lié à une variable d'état. L'envoi des données implique la construction d'un XML spécifique pour PrestaShop.
*   **Risques possibles** : Si le champ est obligatoire pour PrestaShop et n'est pas correctement envoyé, l'appel API échouera. Assurez-vous que le nom de la balise XML correspond à ce qu'attend PrestaShop.

### Modifier une API (endpoint ou paramètres)

*   **Cas concret** : Changer le filtre par défaut lors de la récupération des produits ou ajouter un nouveau paramètre à une requête existante.
*   **Où chercher** : `src/services/prestashopApi.js` pour les fonctions de requête (`requeteGet`, `requetePost`, etc.) et les pages qui appellent ces fonctions (par exemple, `BoutiquePage.jsx`, `Dashboard.jsx`).
*   **Exemple** : Pour modifier la requête `requeteGet` dans `BoutiquePage.jsx` afin de ne récupérer que les produits d'une catégorie spécifique par défaut, vous modifieriez le troisième argument de `requeteGet`.
    ```javascript
    // Avant
    const produitsXml = await requeteGet(
      'products',
      null,
      'display=full&filter[active]=1'
    );

    // Après (pour la catégorie ID 3)
    const produitsXml = await requeteGet(
      'products',
      null,
      'display=full&filter[active]=1&filter[id_category_default]=3'
    );
    ```
*   **Pourquoi** : Les appels API sont centralisés et leurs paramètres déterminent les données récupérées ou envoyées.
*   **Risques possibles** : Une modification incorrecte des paramètres peut entraîner des erreurs API (400 Bad Request, 404 Not Found) ou récupérer des données inattendues. Vérifiez toujours la documentation de l'API PrestaShop pour les paramètres valides.

### Ajouter une nouvelle page

*   **Cas concret** : Créer une page 
pour afficher des statistiques avancées.
*   **Où chercher** : `src/pages/`, `src/App.jsx`, et potentiellement `src/components/Layout/` si la nouvelle page nécessite un layout spécifique.
*   **Étapes** :
    1.  **Créer le fichier de la page** : Créez un nouveau fichier `MaNouvellePage.jsx` dans `src/pages/`.
    2.  **Définir le composant** : Dans `MaNouvellePage.jsx`, créez un composant React fonctionnel avec la logique et le JSX nécessaires.
    3.  **Importer la page dans `App.jsx`** : Ajoutez `import MaNouvellePage from "./pages/MaNouvellePage";` dans `src/App.jsx`.
    4.  **Ajouter la route** : Dans `src/App.jsx`, ajoutez une nouvelle `<Route>` dans la section appropriée (backoffice ou frontoffice) :
        ```jsx
        <Route path="/admin/statistiques" element={<MaNouvellePage />} />
        ```
    5.  **Ajouter un lien de navigation** (optionnel) : Si vous voulez que la page soit accessible via la navigation, modifiez `FrontLayout.jsx` ou `Sidebar.jsx` pour ajouter un `<Link>` vers votre nouvelle route.
*   **Pourquoi** : Chaque page est un composant React qui doit être importé et associé à une URL via le routeur.
*   **Risques possibles** : Oublier d'importer la page, erreur dans le chemin de la route, ou problème d'intégration avec le layout existant.

### Changer un composant

*   **Cas concret** : Modifier l'apparence ou le comportement d'un composant réutilisable, comme un bouton ou une carte de produit.
*   **Où chercher** : `src/components/` (par exemple, `src/components/Layout/Header.jsx` ou un composant de carte produit si un tel composant existait).
*   **Exemple** : Si vous voulez changer la couleur de fond de l'en-tête, ouvrez `src/components/Layout/Header.jsx` et modifiez les styles CSS ou Tailwind CSS appliqués à l'élément racine de l'en-tête.
*   **Pourquoi** : Les composants encapsulent leur propre logique et leur rendu. Les modifications sont localisées à ce composant.
*   **Risques possibles** : Des modifications peuvent avoir des effets de bord sur toutes les pages qui utilisent ce composant. Assurez-vous que les changements sont compatibles avec toutes les utilisations.

### Corriger un bug API

*   **Cas concret** : Une requête API échoue ou renvoie des données incorrectes.
*   **Où chercher** : `src/services/prestashopApi.js` pour la logique d'appel API elle-même, et le composant de page qui effectue l'appel (par exemple, `ValiderCommandePage.jsx` si le bug est lié à la création de commande).
*   **Étapes** :
    1.  **Identifier l'erreur** : Utilisez les outils de développement du navigateur (onglet Réseau et Console) pour voir la requête API qui échoue, son statut HTTP (4xx, 5xx) et le message d'erreur renvoyé par le serveur PrestaShop.
    2.  **Vérifier les paramètres** : Assurez-vous que l'URL, les paramètres (`parametresAdditionnels`), et le corps de la requête (XML pour POST/PUT) sont correctement formés et correspondent à ce qu'attend l'API PrestaShop.
    3.  **Vérifier la clé API** : Confirmez que `VITE_PS_API_KEY` dans `.env` est correct et que la clé a les permissions nécessaires dans PrestaShop.
    4.  **Déboguer la transformation XML** : Si le problème est lié à l'envoi de données (POST/PUT), vérifiez la structure XML générée par `xmlBuilder.js` ou directement dans le composant. Si le problème est à la réception, vérifiez la logique de `analyserTexteXml` et `xmlVersObjet`.
    5.  **Gérer les erreurs** : Assurez-vous que les blocs `try...catch` sont en place pour capturer les erreurs et les afficher de manière informative.
*   **Pourquoi** : Les bugs API sont souvent dus à des requêtes malformées, des problèmes d'authentification, ou des données inattendues.
*   **Risques possibles** : Des modifications incorrectes peuvent introduire de nouvelles erreurs ou masquer le problème réel.

### Changer une route

*   **Cas concret** : Modifier le chemin d'accès d'une page existante (par exemple, de `/admin/stock` à `/admin/gestion-stock`).
*   **Où chercher** : `src/App.jsx` (pour la définition de la route) et tous les composants qui contiennent des liens (`<Link>`) ou des redirections (`useNavigate`) vers cette route.
*   **Étapes** :
    1.  **Modifier la route dans `App.jsx`** : Changez l'attribut `path` de la `<Route>` concernée.
        ```jsx
        // Avant
        <Route path="/admin/stock" element={<StockPage />} />
        // Après
        <Route path="/admin/gestion-stock" element={<StockPage />} />
        ```
    2.  **Mettre à jour les liens** : Recherchez tous les `<Link to="/admin/stock">` ou `navigate("/admin/stock")` dans le projet et mettez-les à jour vers `/admin/gestion-stock`.
*   **Pourquoi** : Le routeur associe une URL à un composant. Changer l'URL nécessite de mettre à jour toutes les références à cette URL.
*   **Risques possibles** : Oublier de mettre à jour un lien ou une redirection entraînera des liens brisés ou des pages inaccessibles.

### Ajouter un champ dans un formulaire (suite et précision)

*(Cette partie a été abordée plus haut, mais voici une précision sur la modification de l'API PrestaShop si le champ est destiné à être persistant.)*

*   **Cas concret** : Ajouter un champ 
qui doit être enregistré dans PrestaShop (par exemple, un champ personnalisé pour un client).
*   **Où chercher** : En plus du composant de page (`ValiderCommandePage.jsx` pour un client), vous devrez potentiellement regarder `src/services/xmlBuilder.js` si la logique de construction XML est centralisée, ou directement dans la fonction `requetePost`/`requetePut` du composant si le XML est construit sur place.
*   **Étapes supplémentaires pour l'API PrestaShop** :
    1.  **Vérifier la documentation PrestaShop** : Assurez-vous que la ressource PrestaShop à laquelle vous ajoutez le champ supporte ce champ. Pour les champs personnalisés, cela peut nécessiter des modifications côté PrestaShop (par exemple, ajouter un champ à la base de données via un module).
    2.  **Modifier le XML** : Lors de l'envoi de données à PrestaShop via `requetePost` ou `requetePut`, vous devrez inclure la nouvelle balise XML correspondant à votre champ. Si vous utilisez `xmlBuilder.js`, vous devrez peut-être modifier cette fonction pour qu'elle prenne en compte votre nouveau champ.
        ```xml
        <!-- Exemple d'ajout d'un champ personnalisé dans le XML d'un client -->
        <customer>
          <!-- ... autres champs ... -->
          <mon_champ_personnalise>Valeur du champ</mon_champ_personnalise>
        </customer>
        ```
    3.  **Gérer la récupération** : Si vous avez besoin de récupérer ce champ plus tard, assurez-vous que votre `requeteGet` demande le `display=full` et que `xmlVersObjet` est capable de le parser correctement (ce qui est généralement le cas si c'est une balise simple).
*   **Pourquoi** : Pour qu'un champ soit persistant, il doit être correctement envoyé et reçu par l'API PrestaShop, ce qui implique une modification de la structure XML.
*   **Risques possibles** : Une balise XML incorrecte entraînera une erreur de l'API PrestaShop (généralement un 400 Bad Request). Si le champ n'est pas supporté par PrestaShop, il sera ignoré ou causera une erreur.

## 13. Guide de debugging

Le debugging est une compétence essentielle pour tout développeur. Voici comment aborder le débogage dans ce projet React/PrestaShop.

### Comment lire les erreurs

*   **Console du navigateur** : C'est votre premier outil. Les erreurs JavaScript s'affichent ici, souvent avec une trace de pile (`stack trace`) qui indique le fichier et la ligne où l'erreur s'est produite. Lisez toujours le message d'erreur en premier, puis remontez la trace de pile pour identifier l'origine.
*   **Messages d'erreur API** : Dans `src/services/prestashopApi.js`, les fonctions `requetePost` et `requetePut` capturent les messages d'erreur détaillés renvoyés par PrestaShop en cas d'échec (par exemple, 
un 400 Bad Request). Ces messages sont très informatifs et vous indiqueront souvent la raison exacte de l'échec (par exemple, un champ manquant ou mal formaté).

### Où regarder

*   **Console du navigateur** : Pour les erreurs JavaScript, les avertissements React, et les logs (`console.log`).
*   **Onglet Réseau (Network) des outils de développement** : Pour inspecter toutes les requêtes HTTP (y compris les appels API PrestaShop). Vous pouvez voir l'URL de la requête, la méthode (GET, POST, PUT, DELETE), le statut de la réponse (200 OK, 400 Bad Request, 500 Internal Server Error), les en-têtes et le corps de la requête/réponse. C'est crucial pour déboguer les problèmes d'API.
*   **Code source** : Suivez la trace de pile des erreurs JavaScript pour localiser le fichier et la ligne exacts. Pour les problèmes d'API, commencez par le composant qui déclenche l'appel, puis le service `prestashopApi.js`, et enfin le `vite.config.js` pour la configuration du proxy.
*   **Fichier `.env`** : Vérifiez que les clés API et URLs sont correctement configurées.

### Comment utiliser la console

*   **`console.log()`** : Insérez des `console.log()` stratégiques dans votre code pour afficher la valeur des variables, l'état des composants, ou le flux d'exécution. C'est un outil simple mais puissant pour comprendre ce qui se passe.
*   **`console.error()` / `console.warn()`** : Utilisez-les pour les messages d'erreur ou d'avertissement, ils apparaissent avec des couleurs différentes et sont plus faciles à repérer.
*   **Points d'arrêt (Breakpoints)** : Dans les outils de développement du navigateur (onglet Sources), vous pouvez définir des points d'arrêt. L'exécution du code s'arrêtera à ces points, vous permettant d'inspecter l'état des variables à ce moment précis, d'exécuter le code pas à pas, et de comprendre le flux.

### Comment tester les APIs

*   **Outils de développement (onglet Réseau)** : Comme mentionné, c'est le premier endroit pour voir si vos appels API sont envoyés correctement et ce que PrestaShop répond.
*   **Postman / Insomnia** : Pour des tests plus poussés, utilisez des outils comme Postman ou Insomnia. Ils vous permettent de construire et d'envoyer des requêtes HTTP manuelles à l'API PrestaShop, de voir les réponses brutes, et de valider la structure XML attendue. Cela peut aider à isoler si le problème vient de votre code React ou de l'API PrestaShop elle-même.
*   **Logs du serveur PrestaShop** : Si vous avez accès aux logs de votre serveur PrestaShop, ils peuvent fournir des informations détaillées sur les requêtes reçues et les erreurs internes de PrestaShop.

### Erreurs React fréquentes

*   **`Can't perform a React state update on an unmounted component`** : Cette erreur se produit lorsque vous essayez de mettre à jour l'état d'un composant qui n'est plus affiché. Cela arrive souvent avec des appels API asynchrones. Pour la résoudre, vous pouvez vérifier si le composant est toujours monté avant de mettre à jour l'état, ou utiliser des mécanismes d'annulation de requêtes.
*   **`Each child in a list should have a unique 
key prop`** : Lorsque vous affichez une liste d'éléments en React (par exemple, une liste de produits), chaque élément doit avoir une prop `key` unique. Cette `key` aide React à identifier quels éléments ont changé, ont été ajoutés ou supprimés. Sans cela, les performances peuvent être affectées et des bugs subtils peuvent apparaître.
*   **`Maximum update depth exceeded`** : Cette erreur indique généralement une boucle infinie de re-rendus. Cela se produit souvent lorsque vous mettez à jour l'état (`setState`) directement dans le corps du composant ou dans un `useEffect` sans tableau de dépendances approprié, ce qui provoque un nouveau rendu, qui à son tour déclenche une nouvelle mise à jour d'état, et ainsi de suite.
*   **Problèmes de `props` non définies** : Si un composant enfant attend une `prop` mais que le parent ne la lui passe pas, vous pourriez obtenir des erreurs `TypeError: Cannot read properties of undefined` (ou similaire) lorsque le composant enfant essaie d'accéder à cette `prop`.

En général, la clé est de rester calme, de lire attentivement les messages d'erreur, d'utiliser les outils de développement du navigateur et de procéder par petites étapes pour isoler le problème.

## 14. Risques et points sensibles

Cette section met en lumière les zones du projet qui présentent des risques potentiels ou qui nécessitent une attention particulière lors des modifications ou de la maintenance.

### Authentification du Backoffice (LoginPage.jsx)

*   **Description** : L'authentification pour le backoffice (`LoginPage.jsx`) utilise des identifiants codés en dur (`admin`/`admin`).
*   **Risque** : C'est une vulnérabilité de sécurité majeure. En production, cela permettrait à quiconque connaissant ces identifiants d'accéder à la partie administrative de l'application. De plus, l'état de connexion est simplement stocké dans `localStorage` (`estConnecte`), ce qui n'est pas une méthode sécurisée pour gérer les sessions.
*   **Recommandation** : Mettre en place un système d'authentification robuste, idéalement basé sur des tokens (JWT) ou des sessions gérées côté serveur, avec des identifiants stockés de manière sécurisée (par exemple, dans des variables d'environnement ou un service de secrets, et non codés en dur).

### Clé API PrestaShop dans l'URL (`prestashopApi.js`)

*   **Description** : La clé API de PrestaShop est incluse directement dans l'URL de chaque requête API (`?ws_key=...`).
*   **Risque** : Bien que pratique pour le développement, cette méthode expose la clé API dans les logs du serveur web, les historiques de proxy, et potentiellement les historiques de navigateur. Si la clé est compromise, un attaquant pourrait avoir un accès non autorisé à votre instance PrestaShop.
*   **Recommandation** : Utiliser l'authentification `Basic Auth` via les en-têtes HTTP, qui est plus sécurisée. S'assurer que la clé API a les permissions minimales nécessaires et que toutes les communications sont chiffrées (HTTPS).

### Page de Réinitialisation (`ResetPage.jsx`)

*   **Description** : La `ResetPage.jsx` permet de supprimer massivement des ressources PrestaShop via `requeteDelete` et `apiRecupererTousLesIds`.
*   **Risque** : C'est une fonctionnalité extrêmement dangereuse si elle est accessible par erreur ou par des utilisateurs non autorisés. Une mauvaise manipulation pourrait entraîner une perte irréversible de données en production.
*   **Recommandation** : Restreindre strictement l'accès à cette page (même pour les administrateurs), ajouter des confirmations multiples, et idéalement, ne pas inclure une telle fonctionnalité dans une application de production sans des mesures de sécurité et d'audit très strictes.

### Endpoint personnalisé `/stock-api` (`StockPage.jsx`, `vite.config.js`)

*   **Description** : Le projet utilise un endpoint personnalisé `/stock-api` (via `stock_update.php`) pour la gestion des stocks, en plus de l'API Web standard de PrestaShop.
*   **Risque** : Cela introduit une dépendance à un script PHP externe qui n'est pas géré par l'API PrestaShop standard. La maintenance de ce script, sa sécurité et sa compatibilité avec les futures versions de PrestaShop doivent être prises en compte. Toute modification de ce script ou de son emplacement pourrait casser la fonctionnalité de gestion des stocks.
*   **Recommandation** : Documenter précisément le rôle et le fonctionnement de ce script PHP. S'assurer qu'il est sécurisé et qu'il gère correctement les erreurs. Idéalement, si possible, intégrer cette logique via l'API PrestaShop standard ou un module PrestaShop dédié.

### Problèmes potentiels d'importation de données (`ImportPage.jsx`)

*   **Description** : Le fichier `todo.txt` mentionne des problèmes après l'importation, tels que l'absence de produits dans le backoffice PrestaShop, des catégories non insérées, et des combinaisons de produits non prises en compte.
*   **Risque** : Cela indique que la logique d'importation (`ImportPage.jsx`, `csvParser.js`, `dataTransformer.js`, `xmlBuilder.js`) pourrait ne pas être entièrement fonctionnelle ou ne pas correspondre aux attentes de PrestaShop. Des données manquantes ou mal importées peuvent entraîner des incohérences dans la base de données et des problèmes pour les utilisateurs finaux.
*   **Recommandation** : Examiner attentivement la logique d'importation, en particulier la construction du XML et les appels aux API PrestaShop (`requetePost`). Tester rigoureusement le processus d'importation avec différents jeux de données et vérifier les résultats directement dans le backoffice PrestaShop.

### Utilisation de `localStorage` pour le panier et l'utilisateur actif

*   **Description** : Le panier et l'utilisateur actif sont stockés dans `localStorage`.
*   **Risque** : `localStorage` est facilement accessible et modifiable par l'utilisateur via les outils de développement du navigateur. Un utilisateur malveillant pourrait manipuler le contenu de son panier ou son identité. Bien que pour un panier, le risque soit modéré (la validation finale se fait côté serveur PrestaShop), il est important de ne pas y stocker d'informations critiques.
*   **Recommandation** : Pour des applications avec des exigences de sécurité plus élevées, envisager des solutions de gestion de session côté serveur ou des mécanismes de chiffrement pour les données sensibles stockées localement.

### Dépendances fragiles ou obsolètes

*   **Description** : Le `package.json` liste les dépendances du projet.
*   **Risque** : L'utilisation de versions de bibliothèques potentiellement anciennes ou non maintenues peut introduire des vulnérabilités de sécurité ou des problèmes de compatibilité avec les nouvelles versions de React ou de Node.js. Le `todo.txt` mentionne également la possibilité de dépendances obsolètes.
*   **Recommandation** : Effectuer régulièrement des audits de sécurité et des mises à jour des dépendances. Utiliser des outils comme `npm audit` pour identifier les vulnérabilités connues.

### Fichiers inutiles ou morts (`Sidebar.jsx`)

*   **Description** : Le composant `Sidebar.jsx` est présent dans le code mais n'est pas utilisé par `AppLayout.jsx`.
*   **Risque** : La présence de code mort ou inutile peut rendre le projet plus difficile à comprendre et à maintenir. Il peut également introduire des bugs inattendus si ce code est accidentellement réactivé ou modifié.
*   **Recommandation** : Supprimer le code mort ou le marquer clairement comme tel s'il est conservé pour référence future. S'assurer que tous les composants et fichiers ont un rôle clair et sont activement utilisés.


## 15. Glossaire ultra simple

Voici une explication simplifiée des termes techniques utilisés dans cette documentation, pensée pour un développeur débutant.

*   **API (Application Programming Interface)** : C'est comme un menu de restaurant. Vous commandez un plat (une information ou une action) et la cuisine (le serveur PrestaShop) vous le prépare et vous le sert. Vous n'avez pas besoin de savoir comment la cuisine fonctionne, juste comment commander.

*   **Asynchrone** : Une action asynchrone est une tâche qui ne bloque pas le reste du programme pendant qu'elle s'exécute. Imaginez que vous demandez à un ami de faire une course. Vous ne l'attendez pas devant la porte, vous continuez vos activités et il vous prévient quand il a fini. Les appels API sont souvent asynchrones.

*   **Backoffice** : C'est la partie 
cachée d'un site web ou d'une application, accessible uniquement aux administrateurs. C'est là que l'on gère les produits, les commandes, les clients, etc.

*   **Bundler (Vite)** : Un outil qui prend tous les fichiers de votre projet (JavaScript, CSS, images) et les regroupe en un petit nombre de fichiers optimisés pour le navigateur. C'est comme emballer tous les ingrédients d'une recette dans un seul paquet prêt à être utilisé.

*   **Composant (React)** : Un petit morceau de code réutilisable qui représente une partie de l'interface utilisateur. Pensez à un composant comme à un bloc de construction Lego : vous pouvez les assembler pour créer des interfaces complexes.

*   **CORS (Cross-Origin Resource Sharing)** : Une mesure de sécurité des navigateurs web qui empêche un site web d'accéder à des ressources (comme des données API) d'un autre site web sans autorisation explicite. Le proxy de Vite aide à contourner cela en développement.

*   **CRUD (Create, Read, Update, Delete)** : Les quatre opérations de base que l'on peut effectuer sur des données : créer de nouvelles données, lire des données existantes, mettre à jour des données, et supprimer des données.

*   **Dépendances** : Les autres bibliothèques ou modules dont votre projet a besoin pour fonctionner. Par exemple, React est une dépendance de ce projet.

*   **DOM (Document Object Model)** : La représentation en 
arbre d'une page web. C'est comme un plan détaillé de tous les éléments (texte, images, boutons) qui composent la page.

*   **Frontoffice** : C'est la partie visible d'un site web ou d'une application, celle avec laquelle les utilisateurs interagissent directement (par exemple, la boutique en ligne).

*   **Hooks (React)** : Des fonctions spéciales qui permettent aux composants React d'utiliser des fonctionnalités comme l'état (`useState`) ou les effets de bord (`useEffect`) sans avoir à écrire des classes. Ils commencent toujours par `use`.

*   **JSX (JavaScript XML)** : Une syntaxe qui vous permet d'écrire du code qui ressemble à du HTML directement dans vos fichiers JavaScript. C'est la façon dont React décrit ce qui doit être affiché à l'écran.

*   **`localStorage`** : Un espace de stockage intégré au navigateur web qui permet aux sites web de sauvegarder de petites quantités de données (comme des préférences utilisateur ou un panier) qui persistent même après la fermeture du navigateur.

*   **npm (Node Package Manager)** : Un gestionnaire de paquets pour JavaScript. C'est l'outil que vous utilisez pour installer, mettre à jour et gérer toutes les dépendances de votre projet.

*   **Props (Propriétés)** : Des informations que vous passez d'un composant parent à un composant enfant. C'est comme donner des instructions ou des données à un sous-traitant pour qu'il puisse faire son travail.

*   **Proxy** : Un intermédiaire. Dans ce projet, le proxy de Vite redirige les requêtes de votre application React vers l'API PrestaShop, ce qui aide à résoudre les problèmes de sécurité (CORS) et simplifie les adresses d'API.

*   **React** : Une bibliothèque JavaScript pour construire des interfaces utilisateur interactives. Elle permet de créer des applications web complexes en assemblant de petits composants réutilisables.

*   **Routing (Routage)** : Le système qui détermine quelle page ou quel contenu afficher en fonction de l'adresse (URL) dans la barre d'adresse du navigateur. C'est comme une carte qui guide l'utilisateur à travers l'application.

*   **State (État)** : Les données internes d'un composant React qui peuvent changer au fil du temps. Quand l'état change, React met à jour l'affichage du composant pour refléter ces nouvelles données.

*   **Vite** : Un outil de build rapide et léger pour les applications web modernes. Il sert de serveur de développement et de 
bundleur pour préparer votre code pour la production.

## 16. Plan d’apprentissage recommandé

Pour devenir autonome sur ce projet, voici un plan d'apprentissage progressif, axé sur les concepts les plus pertinents pour le code que vous avez sous les yeux.

### Ce que je dois apprendre en priorité

1.  **Les bases de JavaScript moderne** : Comprenez `const`, `let`, les fonctions fléchées (`=>`), les modules (`import`/`export`), les promesses, `async`/`await`. Ces concepts sont la fondation de tout le code React.
2.  **Les fondamentaux de React** :
    *   **JSX** : Comment écrire du HTML dans JavaScript.
    *   **Composants** : Comment créer des blocs de construction réutilisables.
    *   **Props** : Comment passer des données d'un parent à un enfant.
    *   **`useState`** : Comment gérer l'état interne d'un composant pour le rendre interactif.
    *   **`useEffect`** : Comment gérer les effets de bord, notamment les appels API, au bon moment dans le cycle de vie d'un composant.
3.  **`react-router-dom`** : Comment l'application navigue entre les pages (`BrowserRouter`, `Routes`, `Route`, `Link`, `useNavigate`). C'est essentiel pour comprendre la structure de l'application.
4.  **Interaction avec les API** : Comprendre comment `fetch` fonctionne et comment le module `src/services/prestashopApi.js` est utilisé pour communiquer avec PrestaShop.

### Ordre recommandé

1.  **Commencez par JavaScript** : Avant de plonger dans React, assurez-vous d'être à l'aise avec les bases de JavaScript moderne. Il existe de nombreux tutoriels en ligne gratuits pour cela.
2.  **Puis, React pour les débutants** : Suivez un cours ou un tutoriel qui couvre les concepts de base de React (JSX, composants, props, state, hooks). Concentrez-vous sur la compréhension de `useState` et `useEffect`.
3.  **Explorez `src/App.jsx` et `src/main.jsx`** : Comprenez comment l'application démarre et comment les routes sont définies. C'est la carte routière de votre application.
4.  **Plongez dans `src/services/prestashopApi.js`** : C'est le cœur de la communication avec PrestaShop. Comprenez comment les requêtes sont construites, envoyées et comment les réponses XML sont transformées.
5.  **Analysez les pages du Frontoffice** : Commencez par des pages simples comme `BoutiquePage.jsx` ou `ProduitPage.jsx` pour voir comment les données de l'API sont affichées et comment les interactions utilisateur sont gérées.
6.  **Analysez les pages du Backoffice** : Une fois à l'aise avec le front, explorez des pages comme `Dashboard.jsx` ou `CommandesPage.jsx`.
7.  **Étudiez les fonctionnalités complexes** : `ImportPage.jsx` et `ValiderCommandePage.jsx` sont des exemples de pages qui orchestrent plusieurs appels API et logiques complexes. Abordez-les une fois que vous maîtrisez les bases.

### Concepts React essentiels pour CE projet

*   **`useState`** : Indispensable pour gérer toutes les données qui changent dans l'interface (par exemple, les produits affichés, le contenu d'un formulaire, un message d'erreur).
*   **`useEffect`** : Crucial pour déclencher des actions (comme charger des données depuis l'API) lorsque le composant apparaît, disparaît, ou que certaines données changent.
*   **`BrowserRouter`, `Routes`, `Route`** : Les briques de `react-router-dom` qui définissent comment les URLs sont liées aux composants de page.
*   **`fetch` et `async`/`await`** : La manière dont toutes les communications avec PrestaShop sont effectuées. Comprendre comment ces fonctions gèrent les opérations qui prennent du temps est fondamental.
*   **`localStorage`** : Comprendre comment et pourquoi certaines données sont stockées directement dans le navigateur pour persister l'état de l'utilisateur ou du panier.

En suivant ce chemin, vous construirez une compréhension solide du projet, en allant des fondations JavaScript aux spécificités de React et de l'intégration PrestaShop.

## 17. Résumé actionnable

Pour vous aider à démarrer rapidement et à devenir efficace sur ce projet, voici les points les plus importants à retenir et les actions clés à maîtriser.

### Les 10 choses les plus importantes à retenir

1.  **Le projet est une SPA React** : Une application monopage construite avec React, utilisant `react-router-dom` pour la navigation.
2.  **Deux environnements** : Un backoffice (`/admin/*`) protégé par login, et un frontoffice (`/`, `/boutique/*`) public.
3.  **API PrestaShop (XML)** : Toutes les interactions avec PrestaShop se font via son API Web, qui utilise le format XML pour les requêtes et les réponses.
4.  **`prestashopApi.js` est la clé** : Ce module centralise toute la logique d'appel à l'API PrestaShop, y compris l'authentification par `ws_key` dans l'URL.
5.  **`useState` et `useEffect` sont vos amis** : Ils gèrent l'état local des composants et les effets de bord (comme les appels API).
6.  **`localStorage` pour la persistance simple** : Utilisé pour l'état de connexion, l'utilisateur actif et le panier.
7.  **Proxy Vite** : `vite.config.js` configure un proxy pour rediriger les appels `/api` et `/stock-api` vers PrestaShop, contournant les problèmes CORS.
8.  **Authentification backoffice simple mais risquée** : Login/mdp codés en dur (`admin`/`admin`) et état de connexion dans `localStorage` sont des points faibles de sécurité.
9.  **Importation complexe** : La page d'import (`ImportPage.jsx`) est une fonctionnalité majeure qui orchestre plusieurs services pour manipuler des CSV et des ZIP d'images.
10. **`ResetPage.jsx` est dangereux** : Cette page permet la suppression massive de données et doit être manipulée avec la plus grande prudence.

### Les fichiers à connaître absolument

*   `src/App.jsx` : Le routeur principal et la structure de l'application.
*   `src/main.jsx` : Le point d'entrée de l'application.
*   `src/services/prestashopApi.js` : Le module d'interaction avec l'API PrestaShop.
*   `src/pages/LoginPage.jsx` : La logique de connexion au backoffice.
*   `src/pages/ValiderCommandePage.jsx` : Le processus de validation de commande, un bon exemple de flux de données complet.
*   `src/pages/ImportPage.jsx` : La logique d'importation de données.
*   `.env` : Les variables d'environnement (clés API, URLs).
*   `vite.config.js` : La configuration du serveur de développement et du proxy.

### Les commandes essentielles

*   `npm install` : Pour installer toutes les dépendances du projet.
*   `npm run dev` : Pour lancer l'application en mode développement.
*   `npm run build` : Pour créer la version optimisée pour la production.

### Les zones à maîtriser en premier

1.  **Comprendre le routage** : Comment naviguer entre les pages et comment les routes sont protégées.
2.  **Maîtriser les appels API** : Comment `prestashopApi.js` fonctionne, comment construire des requêtes et interpréter les réponses XML.
3.  **Gestion de l'état local** : Savoir utiliser `useState` et `useEffect` pour rendre les composants interactifs et dynamiques.
4.  **Lecture et modification du JSX** : Être capable de comprendre la structure visuelle des composants et d'y apporter des modifications simples.

## BONUS IMPORTANT : SI MON PATRON ME DEMANDE…

Cette section vous prépare à répondre aux demandes courantes de votre patron, en vous donnant des indications précises sur les fichiers à modifier et les implications.

### Changer un bouton (texte, couleur, action)

*   **Demande** : "Change le texte du bouton 'Ajouter au panier' en 'Mettre au panier' et mets-le en vert."
*   **Fichiers à modifier** : Le composant de page où se trouve le bouton (ex: `src/pages/ProduitPage.jsx` pour le bouton d'ajout au panier).
*   **Pourquoi** : Le texte et le style du bouton sont définis directement dans le JSX du composant. L'action (`onClick`) est une fonction JavaScript associée au bouton.
*   **Risques possibles** : Changer l'action `onClick` pourrait modifier le comportement attendu (par exemple, ne plus ajouter au panier). Changer le style sans précaution pourrait affecter d'autres boutons si le style est global.

### Modifier un tableau (colonnes, données affichées)

*   **Demande** : "Dans le tableau des commandes, ajoute une colonne pour afficher l'email du client."
*   **Fichiers à modifier** : Le composant de page contenant le tableau (ex: `src/pages/CommandesPage.jsx`). Potentiellement `src/services/prestashopApi.js` si l'email n'est pas déjà récupéré avec les commandes.
*   **Pourquoi** : Le tableau est rendu en JSX, itérant sur une liste de données (état local du composant). Pour afficher l'email, il faut s'assurer que l'email est disponible dans les données de chaque commande. Si ce n'est pas le cas, il faudra modifier l'appel API pour inclure les informations client ou faire un appel API supplémentaire.
*   **Risques possibles** : Si l'email n'est pas récupéré, la colonne sera vide ou causera une erreur. Une mauvaise manipulation de l'itération peut casser l'affichage du tableau.

### Ajouter une colonne (dans un tableau)

*   **Demande** : "Ajoute une colonne 'Référence Produit' dans le tableau de la page Stock."
*   **Fichiers à modifier** : `src/pages/StockPage.jsx`.
*   **Pourquoi** : Le tableau est construit à partir des données des produits. Il faut s'assurer que la référence produit est bien présente dans les données utilisées pour afficher le tableau. Si ce n'est pas le cas, il faudra modifier la requête API (`requeteGet('products')`) pour inclure ce champ.
*   **Risques possibles** : Similaire à la modification d'un tableau, s'assurer que la donnée est disponible et correctement affichée.

### Changer une API (paramètres, URL)

*   **Demande** : "L'API des produits a changé, il faut maintenant passer un paramètre `lang=fr` pour avoir les descriptions en français."
*   **Fichiers à modifier** : `src/services/prestashopApi.js` (pour la fonction `requeteGet` ou `obtenirUrlApi`) et tous les appels à `requeteGet` qui concernent les produits (ex: `src/pages/BoutiquePage.jsx`, `src/pages/ProduitPage.jsx`).
*   **Pourquoi** : Les paramètres API sont gérés dans `prestashopApi.js` et les appels sont faits dans les composants de page. Un changement global doit être répercuté à tous les endroits pertinents.
*   **Risques possibles** : Oublier un appel API peut entraîner des données incorrectes ou des erreurs. Un paramètre mal formé peut casser l'appel API.

### Modifier le design (couleurs, polices, espacements)

*   **Demande** : "Change la couleur principale de l'application en bleu et la police en Arial."
*   **Fichiers à modifier** : `src/index.css` pour les styles globaux. Potentiellement les fichiers CSS/Tailwind des composants individuels si des styles spécifiques y sont définis.
*   **Pourquoi** : Les styles CSS définissent l'apparence de l'application. `index.css` est le point central pour les styles globaux.
*   **Risques possibles** : Des modifications globales peuvent avoir des effets inattendus sur l'ensemble de l'application. Utilisez les outils de développement pour inspecter les styles et voir leur origine.

### Ajouter une page (nouvelle fonctionnalité)

*   **Demande** : "Crée une page 'Contact' avec un formulaire simple."
*   **Fichiers à modifier** : `src/pages/MaNouvellePage.jsx` (nouveau fichier), `src/App.jsx` (pour ajouter la route), et potentiellement `src/components/Layout/FrontLayout.jsx` (pour ajouter un lien dans la navigation).
*   **Pourquoi** : Une nouvelle page est un nouveau composant React qui doit être intégré au système de routage et potentiellement à la navigation.
*   **Risques possibles** : Erreurs de routage, problèmes d'intégration avec le layout, ou oubli d'ajouter le lien de navigation.

### Corriger un bug API (exemple concret)

*   **Demande** : "La création d'un client invité échoue sur la page de validation de commande."
*   **Fichiers à modifier** : `src/pages/ValiderCommandePage.jsx` (fonction `creerCompteGuest`), `src/services/prestashopApi.js` (fonction `requetePost`), `src/services/xmlBuilder.js` (si la construction XML est là).
*   **Pourquoi** : Le bug est probablement lié à la construction du XML envoyé à PrestaShop ou aux permissions de la clé API. Il faut vérifier le XML généré et le message d'erreur renvoyé par PrestaShop.
*   **Risques possibles** : Une correction incorrecte pourrait introduire d'autres bugs ou ne pas résoudre le problème. Une analyse minutieuse du message d'erreur de PrestaShop est cruciale.

### Changer une route (URL)

*   **Demande** : "Change l'URL de la page 'Mes Commandes' de `/mes-commandes` à `/historique-commandes`."
*   **Fichiers à modifier** : `src/App.jsx` (pour la définition de la route) et `src/components/Layout/FrontLayout.jsx` (pour le lien de navigation).
*   **Pourquoi** : Le routeur (`App.jsx`) et les liens de navigation (`FrontLayout.jsx`) doivent être synchronisés avec la nouvelle URL.
*   **Risques possibles** : Oublier de mettre à jour un lien ou une redirection rendra la page inaccessible ou créera des erreurs de navigation.

### Ajouter un champ dans un formulaire (persistant via API)

*   **Demande** : "Ajoute un champ 'Numéro de TVA' au formulaire client qui doit être enregistré dans PrestaShop."
*   **Fichiers à modifier** : Le composant de page du formulaire (ex: `src/pages/ValiderCommandePage.jsx`), potentiellement `src/services/xmlBuilder.js`.
*   **Pourquoi** : Il faut d'abord ajouter le champ dans le JSX et gérer son état local. Ensuite, il est crucial de modifier la structure XML envoyée à PrestaShop (`requetePost` pour les clients) pour inclure ce nouveau champ. Si PrestaShop ne supporte pas ce champ nativement, il faudra peut-être une modification côté PrestaShop (module, champ personnalisé).
*   **Risques possibles** : XML malformé, champ ignoré par PrestaShop, ou erreur API si le champ n'est pas valide pour la ressource.
