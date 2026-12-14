# Étape 6 : référencement, partage, mesure d'audience

> **Exécution :** superpowers:executing-plans, chaque test vu rouge avant d'écrire le code.

**But :** Google comprend le club, un lien partagé est beau, le club voit ses visites. Seuils Lighthouse tenus.

## Décisions

- **Données structurées** : `ExerciseGym` sur l'accueil et le contact, `FAQPage` là où les questions s'affichent, `Article` sur les articles.
- **Pas de note dans ces données** : Google refuse les étoiles qu'une entreprise se donne sur son propre site, et peut sanctionner.
- **Adresse officielle et partage** : posés une fois dans le gabarit, hérités par chaque page. Photo de partage : celle de l'article, sinon celle du réglage, sinon celle de l'accueil.
- **`sitemap.xml`** : les pages du menu, celles de l'essai, les articles et les catégories remplies. Rien de vide.
- **Cloudflare Web Analytics** : sans cookie, chargé seulement si `ANALYTICS_JETON` est rempli.
- **Style en ligne (`inlineCss`)** : écarté, le site est déjà à 100 partout.

## Tâches

1. Données structurées, métadonnées, plan du site, robots.
2. Mesure d'audience, CSP, page confidentialité.
3. Relecture, e2e, Lighthouse, documentation.
