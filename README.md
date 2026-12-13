# Essentiel

Une application de tâches en français, pensée pour le téléphone : rapide, personnalisable, installable et utilisable hors ligne. Elle fonctionne en HTML, CSS et JavaScript natifs, sans dépendance ni service externe. Les tâches et catégories restent dans le stockage local du navigateur.

## Fichiers

- `index.html` : structure accessible de l’application.
- `style.css` : interface responsive et thèmes clair/sombre.
- `script.js` : tâches, rappels, filtres, tri, stockage, sauvegarde et installation.
- `manifest.json` et `service-worker.js` : installation PWA et fonctionnement hors ligne.
- `app-icon.svg` : icône utilisée par le navigateur et la PWA.

## Tester en local

Une PWA et son service worker doivent être servis depuis `localhost` ou un site HTTPS. Depuis le dossier du projet, démarre un serveur HTTP local :

```bash
python3 -m http.server 8000
```

Ouvre ensuite <http://localhost:8000>. Le serveur peut être arrêté avec `Ctrl+C`.

Les tâches sont enregistrées dans le stockage local du navigateur et ne sont pas envoyées sur Internet. Pour repartir de zéro, efface les données du site dans les paramètres du navigateur.

## Rappels

Chaque tâche peut avoir une date et une heure de rappel. Le bouton **Activer les rappels** demande l’autorisation des notifications système ; si elles ne sont pas autorisées ou prises en charge, le rappel s’affiche dans l’application.

L’application doit rester ouverte au moment prévu. Une page statique GitHub Pages ne peut pas garantir les notifications lorsque l’application est fermée ; cela nécessiterait un service push et un serveur. Les rappels passés pendant la fermeture ne sont pas rejoués à la prochaine ouverture.

## Publier gratuitement avec GitHub Pages

1. Crée un dépôt GitHub public et pousse les fichiers du projet à la racine de la branche `main`.
2. Dans GitHub, ouvre **Settings → Pages**.
3. Dans **Build and deployment**, sélectionne **Deploy from a branch**.
4. Choisis la branche `main` et le dossier `/ (root)`, puis clique sur **Save**.
5. Attends la publication et ouvre l’adresse affichée par GitHub Pages (généralement `https://<utilisateur>.github.io/<nom-du-depot>/`).
6. Vérifie que le site s’ouvre en HTTPS. Sur téléphone, utilise **Ajouter à l’écran d’accueil** dans le menu du navigateur. Le bouton d’installation apparaît lorsque le navigateur prend en charge l’invite PWA.

Les liens et le service worker sont relatifs au dossier du site ; la publication dans un dépôt de projet GitHub Pages fonctionne donc sans changer les fichiers.

## Vérifications du projet

Les tests unitaires des anciennes fonctions métier sont disponibles avec `npm test`. L’application livrée est autonome et n’a besoin d’aucune installation de paquet pour fonctionner.

## Pistes d’amélioration

1. Ajouter la répétition de tâches quotidiennes, hebdomadaires ou mensuelles.
2. Proposer des vues calendrier et kanban.
3. Permettre l’export CSV et la sauvegarde chiffrée.
4. Ajouter une synchronisation multi-appareils avec un compte facultatif.
5. Ajouter des étiquettes personnalisées et des statistiques par période.

## Auteur et licence

**Amadou** — [@Ahmad12-hu](https://github.com/Ahmad12-hu). Le projet est distribué sous licence MIT ; voir le fichier [LICENSE](LICENSE).
