# Étape 4 : la réservation d'essai, de bout en bout

> **Exécution :** superpowers:executing-plans, tâche par tâche, chaque test vu rouge avant d'écrire le code.

**But :** un visiteur choisit un créneau libre, reçoit une confirmation immédiate, et le club est prévenu.

**Architecture :** `/essai` est une page en cache ; un petit script y charge les créneaux libres et envoie le formulaire à `/actions/`. Les règles sont des fonctions pures (`src/lib/creneaux.ts`) ; la réservation passe par l'API locale de Payload (`src/essai/`). Les tâches de nuit passent par `/interne/nuit`, inaccessible de l'extérieur.

**Cahier des charges :** `.claude/CLAUDE.md`, sections 3.6, 5, 6, 7 et 8.

## Contraintes

- Quatre champs obligatoires au plus : prénom, téléphone, créneau, accord. Email et objectif facultatifs.
- Confirmation immédiate. Un email en échec ne fait jamais échouer une réservation.
- Turnstile et Zod vérifiés côté serveur, limitation de débit, pot de miel, échappement dans les emails.
- Aucune saisie perdue en cas d'erreur ; bouton désactivé pendant l'envoi.
- Données personnelles : jamais dans une adresse, un journal ou une réponse publique ; effacées après 3 ans.
- Pages publiques : ni React côté navigateur, ni `style=`, ni paramètre d'adresse.

## Points à surveiller, chacun couvert par un test

1. Deux personnes prennent le même créneau au même instant : une seule l'obtient.
2. Un créneau devient pris ou trop proche pendant que la personne remplit le formulaire.
3. Une fermeture exceptionnelle bloque le jour ; une annulation libère le créneau.
4. Le numéro a déjà une séance à venir : refus sans révéler la date à un tiers.
5. Resend ou Turnstile en panne.

## Tâches

### 1. Calcul des créneaux

`src/lib/creneaux.ts`, test `tests/unitaires/creneaux.test.ts`.
Produit `creneauxLibres({ reglage, fermetures, reservations, maintenant }): { jour: string; heures: string[] }[]` et `estPlein(instant, reservations, duree, places)`.

### 2. Réserver

`src/essai/{saisie,reserver,turnstile}.ts`, test `tests/integration/reserver.test.ts`.
Produit `lireSaisie(brut)`, `reserver(payload, saisie, maintenant)` → `{ ok: true, id } | { ok: false, raison: 'pris' | 'deja' }`, `creneauxDuClub(payload, maintenant)`. La course se règle après coup : parmi les réservations qui se chevauchent, les plus anciennes gardent leur place.

### 3. Emails

`src/courriel.ts` (adaptateur Payload vers l'API de Resend), `src/essai/courriels.ts`. Club : notification. Visiteur, s'il a laissé son adresse : confirmation. Débloque aussi « Mot de passe oublié ».

### 4. Routes et protection

`src/app/actions/{creneaux,reserver,agenda/[fichier]}/route.ts`, limitation de débit dans la porte, clés Turnstile.

### 5. Pages `/essai` et `/essai/merci`

`src/navigateur/essai.ts`, e2e `tests/e2e/essai.spec.ts`, Lighthouse sur `/essai`.

### 6. Statistiques et tableau de bord

Collection `mesures` (jour, événement, emplacement, nombre), `/actions/mesurer`, encart du tableau de bord.

### 7. Tâches de nuit

`src/taches/`, déclencheur `0 20 * * *` (minuit à La Réunion) : pages périmées, purge à 3 ans, sauvegarde hebdomadaire dans un stockage à part, 12 semaines gardées. Restauration essayée pour de vrai, documentée.
