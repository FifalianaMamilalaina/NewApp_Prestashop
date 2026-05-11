# Documentation Technique Complète — NewApp

Ce document explique en détail **QUOI** a été fait, **COMMENT** ça marche, et **OÙ** se trouve chaque fonctionnalité dans le code.

---

## 📂 Structure du Projet (Index des fichiers)

Le projet est isolé dans le dossier `/NewApp`. Voici la carte routière des fichiers :

- **`/NewApp`** : Racine du projet React.
    - **`.env`** : Configuration secrète (URL PrestaShop, Clé API).
    - **`vite.config.js`** : Le centre de contrôle. Contient le **Proxy** pour parler à PrestaShop sans erreur.
    - **`index.html`** : Le point d'entrée du navigateur.
    - **`src/`** : Le cœur de l'application.
        - **`main.jsx`** : Lance l'application et charge le CSS.
        - **`App.jsx`** : Définit les routes (Dashboard, Import, Reset).
        - **`index.css`** : **Tout le design Premium** (Dark Mode, animations, mise en page).
        - **`services/`** : Les "cerveaux" logiques.
            - **`prestashopApi.js`** : Le client qui fait les appels vers PrestaShop.
            - **`xmlBuilder.js`** : Le constructeur de messages XML.
            - **`csvParser.js`** : Le moteur de lecture des fichiers CSV.
        - **`components/Layout/`** : L'armature visuelle.
            - **`AppLayout.jsx`** : Emballage global.
            - **`Sidebar.jsx`** : Barre latérale avec navigation et statut API.
            - **`Header.jsx`** : Barre de titre en haut.
        - **`pages/`** : Le contenu de chaque écran.
            - **`Dashboard.jsx`** : Statistiques et raccourcis.
            - **`ImportPage.jsx`** : La fonctionnalité d'import CSV.
            - **`ResetPage.jsx`** : La fonctionnalité de suppression.

---

## 🛠️ Détails des Fonctionnalités (Où et Comment)

### 1. La Communication API (XML uniquement)
**OÙ :** [`src/services/prestashopApi.js`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/src/services/prestashopApi.js)

**COMMENT :**
- On utilise la fonction `fetch()` de JavaScript.
- **Authentification :** Comme PrestaShop bloque parfois les headers d'autorisation, on passe la clé API directement dans l'URL : `?ws_key=M6T8...`.
- **Format :** On force l'envoi et la réception en XML via les headers `'Content-Type': 'application/xml'` et `'Accept': 'application/xml'`.
- **Fonctions clés :**
    - `apiGet()` : Pour lire.
    - `apiPost()` : Pour créer (utilisé par l'Import).
    - `apiDelete()` : Pour supprimer (utilisé par le Reset).
    - `apiCount()` : Pour compter les éléments affichés sur le Dashboard.

### 2. Le Constructeur XML
**OÙ :** [`src/services/xmlBuilder.js`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/src/services/xmlBuilder.js)

**COMMENT :**
- L'API PrestaShop attend une structure précise : `<prestashop><resource>...</resource></prestashop>`.
- La fonction `buildResourceXml` prend un objet JavaScript (ex: `{ name: 'Mon Produit' }`) et fabrique la chaîne de caractères XML correspondante.
- **Multi-langues :** Elle gère automatiquement les balises `<language id="1">` pour les champs comme le nom ou la description.

### 3. L'Import CSV
**OÙ :** [`src/pages/ImportPage.jsx`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/src/pages/ImportPage.jsx) et [`src/services/csvParser.js`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/src/services/csvParser.js)

**COMMENT :**
- **Lecture :** On utilise `papaparse` pour transformer le fichier CSV en une liste d'objets.
- **Mapping (Correspondance) :** Dans `ImportPage.jsx`, on boucle sur les colonnes du CSV pour les lier aux noms de champs PrestaShop (ex: "Nom du produit" → `name`).
- **Envoi :** Une fois mappé, on transforme chaque ligne en XML avec `xmlBuilder` et on l'envoie à `apiPost`.

### 4. La Réinitialisation des Données
**OÙ :** [`src/pages/ResetPage.jsx`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/src/pages/ResetPage.jsx)

**COMMENT :**
- **Étape 1 :** On demande à l'API tous les IDs des éléments de la catégorie choisie (fonction `apiGetAllIds`).
- **Étape 2 :** On affiche un compteur et une fenêtre de confirmation pour éviter les accidents.
- **Étape 3 :** On boucle sur chaque ID et on appelle `apiDelete`. Le journal (Log) en bas de page affiche le résultat de chaque suppression en temps réel.

### 5. Contourner le blocage du navigateur (CORS)
**OÙ :** [`vite.config.js`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/vite.config.js)

**COMMENT :**
- Le navigateur interdit par défaut à une application (sur le port 5173) de parler anonymement à un serveur (PHP sur Apache).
- On a configuré un **Proxy**. Quand l'application appelle `/api/...`, Vite intercepte l'appel, l'envoie lui-même à `localhost/prestashop_edition_classic_version_8.2.6/api/...` et renvoie la réponse à React. C'est totalement transparent pour le code !

---

## 🎨 Le Design System

**OÙ :** [`src/index.css`](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/NewApp/src/index.css)

**COMMENT :**
- On a créé des **Variables CSS** (tout en haut du fichier) pour les couleurs, les arrondis et les animations.
- **Glassmorphism :** On utilise `backdrop-filter: blur(20px)` et des bordures semi-transparentes pour donner un aspect "verre fumé" moderne aux cartes et menus.
- **Animations :** Le chargement fluide des pages (`fadeIn`) et des boîtes de dialogue (`slideUp`) est géré via des `@keyframes` simples.

---

## 🧪 Données de Test

J'ai généré un fichier pour vous aider à tester l'importation de produits immédiatement :
- **[test_products.csv](file:///c:/xampp/htdocs/prestashop_edition_classic_version_8.2.6/test_products.csv)**
- Il contient 5 produits d'exemple avec noms, références, prix, quantités et descriptions.
- Vous pouvez l'utiliser directement dans la page **Import CSV**.
