# Étape 5 : La salle, Planning, Conseils, Contact, pages légales, 404

> **Exécution :** superpowers:executing-plans, chaque test vu rouge avant d'écrire le code.

**But :** toutes les pages du cahier des charges (section 3) existent, remplies par le back-office.

**Architecture :** mêmes briques que l'étape 3 (`HautDePage`, `Section`, `Essayer`, `lecture.ts`). Filtres et onglets en JavaScript léger : sans lui, tout reste affiché.

**Cahier des charges :** `.claude/CLAUDE.md`, sections 3, 6, 7, 8.

## Décisions

- **Vidéo :** un MP4 de 25 Mo au plus, hébergé ici, lecteur natif avec `preload="none"` et affiche obligatoire. Rien ne se charge avant le clic, aucun service tiers.
- **Contact :** prénom, email ou téléphone, message. Rangé dans une collection `messages`, email au club, effacé au bout d'un an. Mêmes protections que l'essai.
- **Mentions légales :** des champs (raison sociale, SIRET, directeur de publication…). Ce qui manque n'est pas inventé : la ligne est absente et l'admin dit qu'elle est obligatoire.
- **Menu :** Planning et Conseils n'y apparaissent que s'ils ont du contenu.
- **404 :** la porte renvoie la page `/introuvable` avec le statut 404 (Next.js compte sur son JavaScript, que nous retirons).

## Tâches

1. Modèle : `messages`, `videos`, `pages-legales`, `la-salle.video` ; droits ; `/actions/contact` ; `/videos/` dans la porte ; purge d'un an.
2. Pages La salle et Planning (filtre par type, vue jour sur téléphone, fermetures).
3. Conseils : liste, article, catégories, article à la une, aperçu.
4. Contact, mentions légales, confidentialité, 404. Menu complet et page active.
5. E2e, accessibilité, Lighthouse (`/planning` et un article), relecture, documentation.
