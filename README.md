# wy@, le bus sans l'attente

**wy@ donne en temps réel l'heure d'arrivée des bus à Saint-Martin.** L'île n'a pas ce que les grandes villes ont déjà :
un moyen de savoir quand le bus passe. Ce dépôt contient l'app mobile, pour les passagers et les conducteurs.

<p align="center">
  <img src="docs/images/app-passager.png" width="260" alt="Écran passager : l'arrêt le plus proche, les bus qui arrivent et le conseil « Pars dans 12 min »">
  &nbsp;&nbsp;
  <img src="docs/images/app-bienvenue.png" width="260" alt="Première ouverture : choix de la région">
</p>

*Captures faites dans un navigateur, avec des lignes et des bus fictifs.*

## Ce que fait l'app

- **Passager** : sans compte. L'app trouve l'arrêt le plus proche et dit quand partir, temps de marche compris.
- **Conducteur** : se connecte, choisit sa ligne, appuie sur START et signale quand le bus est plein. Son téléphone
  partage la position du bus, sans boîtier à installer.
- **Français et anglais**, thème clair et sombre.

## Technologies

React Native, Expo (Expo Router), TypeScript, WebSocket avec reconnexion automatique.

## Essayer l'app

Il faut Node.js et un téléphone ou un émulateur.

```bash
npm install
EXPO_PUBLIC_MOCK_ARRIVALS=true npx expo start
```

Cette option utilise des arrêts et des horaires fictifs, pour voir l'écran des prochains bus sans connexion au service.

## Organisation du code

| Dossier | Contenu |
|:--|:--|
| `app/` | Routes (Expo Router) |
| `src/screens/` | Écrans |
| `src/components/` | Composants d'interface |
| `src/hooks/` | GPS, temps réel, prochains bus |
| `src/i18n/` | Français et anglais |

## Auteur

Eytahn LOUIS. Projet personnel, conçu et réalisé seul, avec l'aide de l'IA (Claude) pour le développement.
