# Le Figurant — prototype

Prototype jouable d'un jeu de romance-fantasy en 2D vue de dessus. Le joueur incarne un **figurant** dans le roman *La Rose et l'Épée* et peut, par ses choix, faire dévier l'histoire principale sans en voir directement les effets.

**Jouer :** https://aldrasha.github.io/jeu-webtoon/ (PC et mobile, dans le navigateur)

## Contenu du prototype

- Un petit village : maisons à colombages, place et fontaine, manoir des Valcourt derrière une grille gardée.
- Quatre PNJ aux répliques limitées (Marthe la boulangère, Bastien le garde, le petit Léon, Anselme le libraire).
- Dame Élise, l'héroïne, avec trois jauges visibles pour le test : visibilité, affection et estime. Une interaction avec elle par jour.
- Une garde-robe (tenues étiquetées roturier, bourgeois ou noble) et un miroir (cheveux, coupe, teint).
- Un calendrier de cinq jours, avec le bal de printemps le soir du jour 5 et cinq fins possibles.
- Le roman, dont le texte se brouille à mesure que l'histoire diverge.

## Commandes

- **Clavier :** flèches ou ZQSD pour marcher, E ou Espace pour parler, R pour le roman, J pour les jauges.
- **Mobile :** croix directionnelle et bouton A.

## Notes techniques

- Une seule page HTML autonome (`index.html`), sans dépendance : les graphismes sont générés par le code et restent provisoires.
- Les personnages sont construits par calques (corps, cheveux, tenue), comme le seront les sprites définitifs.
- Les dialogues sont décrits comme des données (texte, choix, conditions, effets), une structure à reprendre pour la version Godot.

Pour le lancer en local, il suffit d'ouvrir `index.html` dans un navigateur.
