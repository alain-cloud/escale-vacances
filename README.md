# Escale

![Logo Escale](assets/escale.svg)

Planificateur de vacances en famille pour la France. Escale rassemble les vacances scolaires, les jours fériés, les congés et les événements dans un calendrier. Il suggère des ponts compatibles avec les exclusions et les quotas des parents.

**[Ouvrir le planificateur](https://escale.alaeddinenajjar.com/)** · **[Lancer les tests](https://escale.alaeddinenajjar.com/tests.html)**

## Installer Escale

Les liens de téléchargement sont également disponibles dans la [section Téléchargements du site](https://escale.alaeddinenajjar.com/#downloads). Les [fichiers de la version 1.0.0](https://github.com/alain-cloud/escale-vacances/releases/tag/v1.0.0) sont hébergés dans GitHub Releases.

| Plateforme | Installation |
| --- | --- |
| Android 7 ou ultérieur | Téléchargez l’[APK de test](https://github.com/alain-cloud/escale-vacances/releases/download/v1.0.0/Escale-Android.apk), ouvrez-le sur votre appareil et suivez le dialogue Android. Selon le téléphone, il peut être nécessaire d’autoriser temporairement les installations depuis le navigateur ou le gestionnaire de fichiers utilisé. |
| iPhone et iPad | Dans Safari, ouvrez [Escale](https://escale.alaeddinenajjar.com/), puis choisissez **Partager → Sur l’écran d’accueil**. Activez **Ouvrir comme app web** si Safari le propose. Laissez le site terminer son premier chargement en ligne pour préparer l’accès hors connexion. |
| Simulateur iOS sur Mac Apple Silicon | Téléchargez l’[archive du simulateur](https://github.com/alain-cloud/escale-vacances/releases/download/v1.0.0/Escale-iOS-Simulator-arm64.zip), décompressez-la, puis glissez `App.app` dans un simulateur iPhone démarré depuis Xcode 26 ou supérieur. |

L’APK est signé pour les tests. La version native iOS pour un appareil physique nécessite une signature Apple et un canal de distribution comme TestFlight ou l’App Store. L’archive du simulateur ne s’installe pas sur un iPhone.

## Démarrer en local

Le site utilise HTML, CSS et les modules JavaScript natifs. Il se lance avec un serveur HTTP statique, sans installation de dépendances ni compilation.

```sh
git clone https://github.com/alain-cloud/escale-vacances.git
cd escale-vacances
python3 -m http.server 8765 --bind 127.0.0.1
```

Ouvrez [le planificateur local](http://127.0.0.1:8765/) ou [la suite de tests](http://127.0.0.1:8765/tests.html). Le serveur HTTP permet au navigateur de charger les modules et les fichiers JSON.

## Utiliser le planificateur

1. Dans **Paramètres**, choisissez l’année, la zone scolaire, le territoire si nécessaire, les membres de la famille et les quotas de congés payés et de RTT.
2. Cliquez sur un jour pour en afficher le détail. Glissez sur les dates ou utilisez **Planifier un congé** pour ajouter une période. Au clavier, utilisez les flèches, étendez la sélection avec **Maj + flèche**, puis validez avec **Maj + Entrée**.
3. Choisissez le type et les participants. Renseignez les dépenses de transport, d’hébergement et d’activités pour calculer le total et le coût par personne.
4. Consultez **Les meilleurs ponts** pour comparer les jours libres et les jours à poser. Ajoutez vos indisponibilités dans **Agenda familial**.
5. Utilisez **Exporter** pour créer une sauvegarde JSON, un agenda ICS, un CSV des jours imputés aux quotas, ou enregistrer un PDF depuis la boîte d’impression.

Les événements peuvent se répéter chaque semaine ou chaque année. Les rappels apparaissent dans le planificateur et accompagnent l’export ICS. Les 40 dernières modifications de la session peuvent être annulées et rétablies.

## Langue et fêtes religieuses

- **FR / EN** change la langue des commandes, des formulaires et de l’affichage des dates. Les titres saisis et importés gardent leur formulation d’origine.
- Les calques **Chrétiennes**, **Musulmanes** et **Juives** sont désactivés au départ et peuvent être combinés. Escale mémorise la langue et les calques sur cet appareil.
- Les principales fêtes chrétiennes suivent le calendrier occidental. Les dates fixes et celles liées à Pâques sont calculées pour chaque année affichée.
- Les fêtes musulmanes sont recalculées à partir du calendrier hégirien Umm al-Qura fourni par le navigateur. Les dates sont indicatives et peuvent varier selon l’observation locale de la lune.
- Les fêtes juives suivent le calendrier de la diaspora. Escale interroge [Hebcal](https://www.hebcal.com/home/195/jewish-calendar-rest-api) à l’activation ou au changement d’année, conserve les résultats en cache et peut calculer les fêtes principales hors ligne. **Actualiser les fêtes** relance le calcul et force la requête Hebcal si le calque juif est actif.

Ces calques sont informatifs. Leur activation ne change ni les vacances scolaires ni les jours déduits des quotas de congés.

## Choisir une source de données

| Mode | Fonctionnement |
| --- | --- |
| Internet | Récupère les calendriers officiels et conserve les réponses en cache dans le navigateur. **Actualiser** force une nouvelle requête. Pour la Corse et les DROM en 2027, le calendrier scolaire embarqué s’appuie sur les publications régionales vérifiées. |
| Saisie manuelle | **Gérer les dates** permet d’ajouter ou de corriger les jours fériés et vacances scolaires. Le formulaire valide l’ordre des dates et détecte les chevauchements. |
| Fichier JSON | Importez une sauvegarde Escale v1.0 depuis **Exporter**. L’import validé remplace le planning et peut être annulé pendant la session. |

Le mode Internet utilise l’[API publique des jours fériés](https://calendrier.api.gouv.fr/jours-feries/) et le [jeu de données du ministère de l’Éducation nationale](https://data.education.gouv.fr/explore/dataset/fr-en-calendrier-scolaire/). En cas d’indisponibilité, Escale utilise les réponses précédemment enregistrées, les fichiers JSON embarqués et le calcul local des jours fériés. Le site met les fichiers essentiels en cache après un premier chargement en ligne. L’application native les embarque dès l’installation. Une connexion permet de synchroniser les calendriers officiels et de télécharger les nouvelles versions.

### Couverture des vacances scolaires en 2027

Les fichiers embarqués couvrent les zones A, B et C ainsi que les périodes publiées pour les six territoires ci-dessous. Le **3 juillet** confirme le début des vacances d’été en Corse et en Guyane. La reprise, la Toussaint et Noël y sont signalés comme non publiés au **13 décembre 2026**.

| Territoire | Références officielles |
| --- | --- |
| Corse | [Académie de Corse](https://www.ac-corse.fr/calendrier-scolaire-122048) |
| Guadeloupe | [Calendriers académiques 2026–2027 et 2027–2028](https://www.ac-guadeloupe.fr/calendriers/calendrier_vacances_scolaires) |
| Guyane | [Calendrier académique 2026–2027](https://www.ac-guyane.fr/media/30267/download) |
| Martinique | [Service Public 2026–2027](https://www.service-public.gouv.fr/simulateur/calcul/Dates_Vacances_Scolaires) · [Arrêté 2027–2028](https://www.martinique.gouv.fr/system/files/2026-12/recueil-r02-2026-440-recueil-des-actes-administratifs.pdf#page=29) |
| Mayotte | [Calendriers de l’académie](https://www.ac-mayotte.fr/calendriers-scolaires-121778) |
| La Réunion | [Calendrier et arrêté pluriannuel](https://www.ac-reunion.fr/le-calendrier-scolaire) |
| Zones A, B et C | [Ministère](https://www.education.gouv.fr/calendrier-scolaire-toutes-les-dates-des-cours-et-des-vacances-100148) · [Arrêté 2027–2028](https://www.legifrance.gouv.fr/eli/arrete/2026/7/21/MENE2618978A/jo/texte) |

## Stockage et format d’échange

Les données de planning restent dans le stockage local du navigateur pour l’adresse utilisée. Le site GitHub Pages et le serveur local ont des sauvegardes distinctes. Exportez un JSON pour transférer le planning ou conserver une copie.

Un fichier d’échange contient les champs racine `version` (`"1.0"`), `year`, `zone`, `family`, `holidays`, `schoolHolidays`, `vacations`, `events` et `exclusions`. Les dates suivent le format `AAAA-MM-JJ` et les fins de période sont incluses. Le code de validation est dans [storage.js](js/modules/storage.js). Pour créer un exemple compatible, utilisez l’export JSON depuis un planning vide.

## Structure et maintenance

| Chemin | Contenu |
| --- | --- |
| `index.html`, `css/styles.css`, `assets/` | Interface, thèmes, mise en page imprimable, logo, favicon et illustration |
| `js/app.js`, `js/components/` | État, historique et interface du planificateur |
| `js/modules/` | Dates, sources officielles, optimisation, validation et exports |
| `js/i18n/` | Dictionnaires français et anglais. Le français est utilisé par défaut. |
| `data/` | Calendriers et données de secours |
| `manifest.webmanifest`, `service-worker.js` | Installation de l’app web et cache hors connexion |
| `android/`, `ios/`, `.github/workflows/ios-simulator.yml` | Projets natifs et compilation du simulateur iOS |
| `tests.html`, `js/tests.js` | Tests de régression exécutables dans le navigateur |

Pour mettre à jour un calendrier régional, vérifiez l’arrêté de l’académie, modifiez l’entrée du territoire dans `data/vacances-regionales.json` et ajoutez le lien officiel à `sources`. Indiquez la veille de la reprise comme dernier jour inclus. Retirez la période `pending` lorsque les dates manquantes sont publiées, puis lancez les tests et comparez quelques jours charnières dans le calendrier.

## Déploiement GitHub Pages

Après un changement des ressources utilisées hors ligne, mettez à jour les chemins versionnés dans le site et dans `service-worker.js`, puis incrémentez la version du cache. Vérifiez le calendrier, le changement de langue et la page de téléchargement sur le domaine public.

Le site est servi depuis la racine de la branche `main`. Pour déployer une copie, ouvrez **Settings → Pages**, choisissez **Deploy from a branch**, puis **main** et **/(root)**. Le fichier `.nojekyll` active la publication directe des fichiers statiques. Les liens internes utilisent des chemins relatifs pour fonctionner sous le chemin du dépôt.

## Applications iOS et Android

Les applications Capacitor embarquent le calendrier, les traductions et les fichiers de secours. Elles démarrent sans connexion. Une connexion permet d’actualiser les sources externes. Le partage natif est utilisé pour les exports JSON, ICS et CSV. L’impression PDF est accessible dans la version web.

### Préparer les deux projets

```sh
npm ci
npm test
npm run mobile:sync
```

Le dossier temporaire `mobile-web/` est régénéré à partir des fichiers du site. Les projets natifs se trouvent dans `ios/` et `android/`. Après une modification du site, relancez `npm run mobile:sync` avant la compilation. Le site GitHub Pages reste utilisable sans npm.

### iOS

Avec Node.js 22 ou supérieur et Xcode 26 ou supérieur sur macOS, lancez `npm run ios:open`. Xcode résout les dépendances via Swift Package Manager. Sélectionnez le schéma **App** et un simulateur. Le workflow manuel **Build iOS Simulator app** compile la version Apple Silicon et fournit un ZIP contenant `App.app`. Pour installer sur un iPhone ou archiver une version de distribution, choisissez une équipe Apple dans **Signing & Capabilities** et vérifiez la disponibilité de l’identifiant `fr.escale.vacances`.

### Android

Avec Node.js 22 ou supérieur et Android Studio 2025.2.1 ou supérieur, lancez `npm run android:open`. Utilisez le SDK Android 36 et un JDK 21 (fourni par les versions compatibles d’Android Studio). Pour générer l’APK de test en ligne de commande après synchronisation, lancez `./gradlew :app:assembleDebug` depuis `android/` (`gradlew.bat` sous Windows). Le fichier se trouve dans `android/app/build/outputs/apk/debug/app-debug.apk`. Une version Google Play nécessite un App Bundle signé et un compte Play Console.

### Publier une version mobile

Compilez l’APK de test et l’application pour simulateur à partir du même commit, vérifiez que les fichiers du calendrier et des traductions sont intégrés, puis joignez les fichiers `Escale-Android.apk` et `Escale-iOS-Simulator-arm64.zip` à la GitHub Release correspondante. Lors d’un changement de version, actualisez le tag des liens dans `js/app.js` et dans cette documentation. Vérifiez que les deux fichiers se téléchargent sans connexion à GitHub.

### Transférer un planning

Chaque application conserve son propre planning. Pour le déplacer entre le navigateur, l’iPhone et Android, exportez-le en JSON et importez-le dans l’application de destination.

### Domaine personnalisé

GitHub Pages est configuré pour `escale.alaeddinenajjar.com`. Dans la zone Cloudflare `alaeddinenajjar.com`, l’enregistrement `CNAME` de `escale` doit pointer vers `alain-cloud.github.io` en mode **DNS uniquement**. Après validation DNS et émission du certificat par GitHub Pages, activez **Enforce HTTPS**. Le stockage du navigateur dépend de l’adresse du site. Pour reprendre un planning créé sous l’ancienne adresse, utilisez l’export puis l’import JSON.
