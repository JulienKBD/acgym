# Étape 3 : identité visuelle, Accueil et Formules

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** les pages Accueil et Formules, remplies par le back-office, qui donnent envie de réserver un essai.

**Architecture:** composants serveur dans `src/site/`, lus avec les droits d'un visiteur (`src/site/lecture.ts`). Aucun React dans le navigateur : un seul petit script maison, `src/navigateur/site.ts`, pour ce qui dépend de l'heure.

**Spec:** [cahier des charges](../../../.claude/CLAUDE.md), sections 3 (pages 1 et 2), 4, 5, 8 et 9. **Tech Stack:** Next 16, Tailwind 4, next/font, esbuild.

## Direction artistique

Le cahier des charges fixe les couleurs, les polices, les rayons et le ton. Ce qui reste libre sert **l'argument n° 1, les horaires** : au club, la lumière reste allumée de 4 h à minuit.

- **Signature : les 24 tubes.** Sous le titre, une rangée de 24 tubes lumineux, un par heure, blancs comme les néons du plafond de la salle. Éteints quand le club est fermé. Celui de l'heure qu'il est s'allume en volt. Ils s'allument l'un après l'autre au chargement : c'est la seule animation de la page.
- **Final : « Il est 22h14. C'est ouvert. »** sur le plan des rues de L'Étang-Salé, dessiné en vectoriel d'après OpenStreetMap. Sans script, le titre devient « Viens quand tu veux. »
- **Le volt** veut dire « agis ici » ou « maintenant » : boutons, mot-clé d'un titre, heure actuelle, focus. Rien d'autre.
- **Un rythme différent par section** : liste en très grands caractères (objectifs), triptyque (zones), frise (étapes), bande à faire défiler (avis), grand panneau et lignes (formules), deux colonnes (questions). Tout est aligné à gauche.
- **Motif hexagonal** des néons, seulement là où une photo manque.
- Pas de petite étiquette en capitales au-dessus des titres, pas de flèche dans les boutons, pas de rangée de cartes identiques.

```
Téléphone 375                      Ordinateur 1280
┌────────────────────┐   ┌──────────────────────────────────────────────┐
│ AC GYM        Menu │   │ AC GYM  Formules …          [Réserver…]      │
│   photo N&B        │   │ Salle de sport à L'Étang-Salé   ░░░░░░░░░░░░ │
│ Salle de sport à … │   │ ENTRAÎNE-TOI                    ░ photo N&B░ │
│ ENTRAÎNE-TOI       │   │ QUAND TU VEUX.                  ░░░░░░░░░░░░ │
│ QUAND TU VEUX.     │   │ 4H – MINUIT, 7J/7.  (volt)      ░░░░░░░░░░░░ │
│ 4H – MINUIT, 7J/7. │   │ [Réserver mon essai gratuit]  Voir les form. │
│ [Réserver…]        │   │ ▯▯▯▯▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮  Ouvert, jusqu'à 0h │
│ ▯▯▯▯▮▮▮▮▮▮▮▮▮▮▮▮▮▮ │   ├──────────────────────────────────────────────┤
├────────────────────┤   │ 600 m²      7j/7       20 h      ★ 4,8       │
│ Essai│Appeler│Itin.│   └──────────────────────────────────────────────┘
└────────────────────┘
```

## Global Constraints

- Fond `#0A0A0B`, surface `#141416`, bordure `#26262A`, texte `#F5F5F4`, texte secondaire `#A1A1AA`, accent `#D4FF3A` (texte noir dessus). Boutons 12 px, cartes 20 px.
- Titres en Anton, capitales, jusqu'à 88 px (44 px sur téléphone). Texte en Inter. Contraste AA partout.
- Un seul CTA principal : « Réserver mon essai gratuit », à la fin de chaque section. Un seul CTA secondaire par section.
- À 375 × 667 : ligne d'avis (ou de lieu), H1 et CTA visibles sans défiler.
- Pas de `'use client'`, de `style="…"`, de `next/link` ni de `next/image` sur le site public. Lighthouse ≥ 95, LCP < 2 s, CLS < 0,05.
- Aucun chiffre ni avis inventé : une section sans contenu disparaît.

## Review Focus

1. Base vide, ou réglage jamais rempli : la page s'affiche quand même, sans section vide. → tâche 2
2. Un visiteur ajoute `?apercu=1` sans être connecté : il voit le site publié, jamais un brouillon. → tâche 2
3. Jour de fermeture exceptionnelle, ou 2 h du matin : le site ne dit jamais « ouvert ». → tâche 3
4. Photo en mode portrait, ou plus petite que l'écran : ni déformée, ni agrandie au-delà de sa taille. → tâche 1
5. Promo dont le dernier jour est aujourd'hui : affichée jusqu'à minuit, heure de La Réunion. → tâche 5

---

### Task 1: fondations visuelles

**Files:** `src/site/styles.css`, `src/site/polices.ts`, `src/site/composants/{Logo,Bouton,Section,Photo,Icones}.tsx`, `postcss.config.mjs`. Test : `tests/unitaires/photo.test.tsx`

**Produces:**

- `<Photo photo={Photo} tailles="100vw" prioritaire? className? />` : `<picture>` AVIF puis WebP, largeurs de `LARGEURS` sans dépasser l'original, dimensions fixées, cadrage du club. Rend `null` si la photo n'est pas chargée.
- `<Bouton href secondaire?>`, `<BoutonEssai emplacement>` (le CTA unique), `<Section id titre intro?>`, `<Volt>` (le mot-clé d'un titre).

- [ ] Tests de `Photo` : largeurs proposées, jamais plus large que l'original, `loading="lazy"` sauf si prioritaire. Échec, code, réussite. Commit.

### Task 2: lecture des contenus et aperçu avant publication

**Files:** `src/site/lecture.ts`, `src/porte/requete.ts` (en-tête `x-apercu`), boutons « Aperçu » des collections et réglages. Tests : `tests/integration/lecture.test.ts`, `tests/porte/porte.test.ts`

**Produces:** `lireClub()`, `lireAccueil()`, `lireSalle()`, `lireFormules()`, `lireAvis()`, `lireCoachs()`, `lireQuestions(page)`, `lireSeo()`, `enApercu()`. Une personne de l'équipe, connectée et en aperçu, reçoit les brouillons. Tous les autres reçoivent ce qui est publié.

- [ ] Tests : un brouillon n'apparaît qu'en aperçu et connecté ; base vide sans erreur ; la porte ne transmet jamais `x-apercu` venu d'un visiteur. Échec, code, réussite. Commit.

### Task 3: les heures d'ouverture, sur le serveur et dans le navigateur

**Files:** `src/lib/ouverture.ts`, `src/navigateur/site.ts`, `scripts/navigateur.ts`, `src/site/composants/Tubes.tsx`. Tests : `tests/unitaires/ouverture.test.ts`

**Produces:**

- `type Ouverture = { semaine: Record<Jour, [debut: number, fin: number][]>; fermetures: [string, string][] }`
- `preparerOuverture(horaires, fermetures): Ouverture` ; `etat(ouverture, instant): { ouvert: true; jusqua: string } | { ouvert: false; ouvre: { jour: string; heure: string } | null }` ; `resumer(horaires)` → « Tous les jours, de 4h à minuit ».
- `pnpm construire:navigateur` construit `public/js/site-<empreinte>.js` et `src/navigateur/manifeste.json`.

- [ ] Tests : 3 h 59, 4 h, 23 h 59, minuit, plage qui passe minuit, jour férié, jours différents. Échec, code, réussite. Commit.

### Task 4: gabarit et page d'accueil

**Files:** `src/app/(site)/{layout,page}.tsx`, `src/site/composants/{EnTete,PiedDePage,BarreMobile,Plan}.tsx`, `src/site/sections/*.tsx`. Test : `tests/e2e/accueil.spec.ts`

- [ ] Sections de la page 1 du cahier des charges, dans l'ordre, chacune masquable depuis le réglage `accueil`.
- [ ] E2E : H1 et CTA visibles à 375 × 667 ; barre mobile (`tel:` et itinéraire) ; section décochée absente ; axe sans violation. Relecture visuelle à 375, 768, 1280 et 1600. Commit.

### Task 5: formules et bandeau promo

**Files:** `src/app/(site)/formules/page.tsx`, `src/lib/promo.ts`. Tests : `tests/unitaires/promo.test.ts`, `tests/e2e/formules.spec.ts`

- [ ] E2E : le gérant modifie un prix, la nouvelle valeur apparaît sur `/` et `/formules` ; bandeau affiché ou masqué selon ses dates.
- [ ] `/formules` ajoutée à Lighthouse. `pnpm verifier`, `pnpm e2e`, `pnpm lighthouse`, `pnpm budgets`. Commit.
