# Le Figurant — prototype

Prototype jouable d'un jeu de romance-fantasy en 2D vue de dessus. Le joueur incarne un **figurant**, homme ou femme, dans le roman *La Rose et l'Épée* et peut, par ses choix, faire dévier l'histoire principale sans en voir directement les effets.

- **Jouer :** https://aldrasha.github.io/jeu-webtoon/ (PC et mobile, dans le navigateur)
- **Atelier de sprites :** https://aldrasha.github.io/jeu-webtoon/atelier.html

## Contenu du prototype

- Choix du personnage (homme ou femme) avec des répliques accordées, et une option de dialogue propre à chacun, de valeur égale.
- La maison du joueur en intérieur : lit (jour suivant), armoire (tenues), miroir (cheveux, coupe, teint), coffre (sac), étagère (roman).
- Un village : place et fontaine, boulangerie, librairie, manoir des Valcourt derrière une grille gardée.
- Quatre PNJ (Marthe, Bastien, le petit Léon, Anselme) et Dame Élise avec trois jauges visibles pour le test : visibilité, affection et estime.
- Un sac (inventaire) avec cadeaux, objets de quête et tenues. Chaque objet porte des étiquettes, et chaque PNJ a ses goûts.
- Un calendrier de cinq jours, le bal de printemps le soir du jour 5 et cinq fins possibles.
- Le roman, dont le texte se brouille à mesure que l'histoire diverge.

## Commandes

- **Clavier :** flèches ou ZQSD pour marcher, E ou Espace pour parler, I pour le sac, R pour le roman, J pour les jauges.
- **Mobile :** croix directionnelle et bouton A.

## Skins et sprites

Les personnages sont dessinés comme des **skins Minecraft** (gabarit 64×64, ou 128×128 en HD ×2, conseillé), **un fichier par calque** : corps, vêtements, cheveux, chapeaux. `js/sprites.js` empile les calques puis génère au pixel près les 4 directions et l'animation de marche (sprites de 34×73 px en HD ×2).

L'atelier (`atelier.html`) permet de déposer ses propres skins, de voir l'aperçu animé et les avertissements, de télécharger la planche de sprites et le gabarit, et d'envoyer une tenue dans l'armoire du jeu.

## Fichiers

- `index.html` : le jeu
- `atelier.html` : l'atelier de sprites
- `js/sprites.js` : le moteur skin → sprites, partagé par les deux pages

Pour lancer en local, ouvrez `index.html` dans un navigateur.
