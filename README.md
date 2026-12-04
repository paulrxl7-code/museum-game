# Muséum — devinez où et quand

Jeu web inspiré d'[Anthropeum](https://anthropeum.com/) : on présente une œuvre, le joueur
place un pin sur une carte (lieu de création) et choisit une date sur une frise
chronologique. Les points dépendent de la proximité sur les deux dimensions.

## Lancer le jeu

Ouvrez `index.html` dans un navigateur (double-clic suffit). Une connexion internet
est nécessaire pour la carte (Leaflet + tuiles OpenStreetMap).

Ou avec un petit serveur local :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

## Règles

- 12 œuvres tirées dans un ordre aléatoire à chaque partie.
- Lieu : cliquez sur la carte (le pin reste déplaçable), puis validez.
- Époque : curseur de -3000 à 2000 (av. / apr. J.-C.).
- Score : 500 pts max pour le lieu (0 au-delà de 4000 km d'écart),
  500 pts max pour l'époque, soit 1000 pts par œuvre, 12 000 au total.
- Le meilleur score est conservé dans le navigateur (localStorage).

## Fichiers

- `index.html`, `css/style.css`, `js/game.js` — le jeu.
- `js/data.js` — données intégrées (généré depuis `oeuvres.json`), pour que le jeu
  fonctionne aussi en ouvrant le fichier directement (protocole `file://`).
- `oeuvres.json` — métadonnées sources : titre, description, datation, provenance,
  latitude/longitude, années début/fin.
- `images/` — les 12 œuvres extraites du PowerPoint d'origine.

## Ajouter des œuvres

Ajoutez une entrée dans `oeuvres.json` avec les champs :
`id`, `image`, `datation`, `provenance`, `titre`, `description`, `lat`, `lon`,
`annee` (valeur centrale, négative pour av. J.-C.), `annee_debut`, `annee_fin`,
puis régénérez `js/data.js`.

Les images proviennent de la présentation PowerPoint fournie ; vérifiez les droits
d'utilisation avant toute diffusion publique.
