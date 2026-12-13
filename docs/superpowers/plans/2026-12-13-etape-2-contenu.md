# Étape 2 : contenu, rôles et données initiales

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** l'équipe du club remplit tout le contenu du site depuis `/admin`, chacun dans la limite de son rôle, et une base neuve contient déjà les vraies données du club.

**Architecture:** une collection ou un réglage Payload par sujet, dans `src/contenu/`. Les règles d'accès tiennent dans `acces.ts`, le rafraîchissement du site dans `rafraichir.ts`. La logique sans base de données (prix, téléphone, horaires) vit dans `src/lib/` et se teste seule.

**Spec:** [cahier des charges](../../../.claude/CLAUDE.md), sections 1, 5, 6, 7 et 8. **Tech Stack:** Payload 3.96, D1, Zod, Vitest.

## Global Constraints

- L'équipe remplit des **champs**, elle ne construit pas de mise en page. Libellés, aides et erreurs en français, tutoiement.
- Rôles : `admin` tout ; `gerant` tout sauf les utilisateurs ; `accueil` planning, fermetures, avis, FAQ, articles, demandes d'essai.
- Les demandes d'essai ne sont **jamais publiques**. L'API publique ne lit que le contenu publié.
- Aucun chiffre ni avis inventé : ce qu'on ne sait pas reste vide, ou en brouillon « à compléter par le club ».
- Brouillon, historique et aperçu sur ce que voit le visiteur. 100 colonnes au plus par table (limite de D1).

## Review Focus

1. Le dernier administrateur est supprimé ou rétrogradé : refusé, sinon plus personne ne gère les comptes. → tâche 1
2. Une heure saisie « 18h30 », « 9h » ou « 1830 » : acceptée et rangée « 18:30 ». → tâche 2
3. Un cours qui finit à minuit (« 00:00 ») : accepté, minuit est la fin de la journée. → tâche 3
4. Un brouillon de prix enregistré sur une formule déjà publiée : l'ancien prix reste en ligne. → tâche 4
5. Les données initiales lancées deux fois : rien n'est doublé ni écrasé. → tâche 6

---

### Task 1: rôles et comptes

**Files:** `src/contenu/acces.ts`, `src/contenu/collections/Utilisateurs.ts`. Test : `tests/integration/utilisateurs.test.ts`

**Produces:** `type Role = 'admin' | 'gerant' | 'accueil'` ; `equipe`, `direction`, `administrateur`, `publie` (règles d'accès Payload) ; `masqueSauf(...roles: Role[])` pour `admin.hidden`.

- [ ] Tests : le premier compte créé devient `admin`, quel que soit le rôle envoyé ; `gerant` et `accueil` ne lisent et ne modifient que leur propre compte, sans pouvoir changer leur rôle ; supprimer ou rétrograder le dernier `admin` échoue avec « Il doit rester au moins un administrateur. ».
- [ ] Les voir échouer, implémenter, les voir passer. Commit.

### Task 2: outils sans base de données

**Files:** `src/lib/prix.ts`, `src/lib/telephone.ts`, `src/lib/temps.ts`, `src/lib/texte.ts`. Test : `tests/unitaires/lib.test.ts`

**Produces:**

- `formaterPrix(34.9)` → `34,90 €` ; `formaterPrix(25)` → `25 €` (espace insécable) ; `UNITES` : `mois` → « / mois », `semaine`, `seance`, `unique`.
- `lireTelephone('0692 12 34 56')` → `+262692123456`, ou `null` ; `afficherTelephone('+262692123456')` → `0692 12 34 56`. Accepte 0262, 0263, 0269, 0639, 0692, 0693, +262, 00262, et les mobiles de métropole (06, 07, +33).
- `lireHeure('18h30')` → `18:30`, ou `null` ; `minutes('18:30')` → `1110` ; `JOURS` (`lundi` … `dimanche`) ; `jourReunion(Date)` → `2026-12-13` ; `jourDeSemaine('2026-12-13')` → `dimanche` ; `instantReunion('2026-12-13', '18:30')` → `Date` (UTC+4 toute l'année).
- `enAdresse("S'entraîner à 4h")` → `s-entrainer-a-4h`.

- [ ] Tests avec ces valeurs exactes, plus les entrées invalides. Échec, code, réussite. Commit.

### Task 3: collections et réglages

**Files:** un fichier par sujet dans `src/contenu/collections/` et `src/contenu/reglages/`, champs partagés dans `src/contenu/champs.ts`, migration régénérée. Test : `tests/integration/contenu.test.ts`

Collections : `formules`, `avis`, `faq`, `coachs`, `types-cours`, `cours`, `fermetures`, `categories`, `articles`, `medias` (+ `cadrage`), `demandes-essai`, `utilisateurs`. Réglages : `infos-club`, `bandeau-promo`, `accueil`, `la-salle`, `seo`, `creneaux-essai`.

- [ ] Tests des règles de saisie : prix négatif ou à 3 décimales refusé ; tarif parrainage supérieur au prix refusé ; avis sans accord du membre refusé ; cours qui finit avant de commencer refusé, qui finit à `00:00` accepté ; fin de fermeture ou de promo avant le début refusée ; téléphone d'une demande rangé au format international ; adresse d'un article déduite du titre, puis stable quand le titre change.
- [ ] Échec, code, réussite, migration, types. Commit.

### Task 4: rafraîchissement du site à la publication

**Files:** `src/contenu/rafraichir.ts`, `src/cache.ts` (`perimerPages()`). Test : `tests/integration/rafraichir.test.ts`

- [ ] Tests : publier, modifier, dépublier ou supprimer un contenu visible appelle `cacheDuSite.perimerPages()` ; un brouillon jamais publié, une demande d'essai et un compte ne l'appellent pas ; un brouillon posé sur une formule publiée laisse l'ancien prix en lecture publique.
- [ ] Échec, code, réussite. Commit.

### Task 5: droits de chaque rôle sur chaque contenu

**Files:** Test : `tests/integration/roles.test.ts`

- [ ] Une table « contenu × rôle × opération » vérifiée par de vraies opérations (`overrideAccess: false`), visiteur compris. Vérifier qu'elle échoue quand on ouvre une règle par erreur. Commit.

### Task 6: données initiales

**Files:** `src/contenu/donnees.ts`, `scripts/amorcer.ts`, `pnpm amorcer`. Test : `tests/integration/donnees.test.ts`

- [ ] Contenu de la section 1 du cahier des charges. FAQ : réponses connues publiées, les autres en brouillon. Aucun avis, coach, cours ni note Google.
- [ ] Tests : après amorçage, les prix publiés sont 34,90 / 39,90 / 49,90 / 25 / 10 / 50 ; aucun avis ; relancer ne double rien et n'écrase pas un prix modifié.
- [ ] `pnpm base:neuve` amorce la base. Commit.

### Task 7: le back-office dans un navigateur

**Files:** `tests/e2e/back-office.spec.ts`

- [ ] `accueil` ne voit ni les formules, ni la promo, ni les utilisateurs, et l'adresse directe est refusée. `gerant` modifie un prix et le publie.
- [ ] Relire chaque écran à l'œil (captures), corriger les libellés. `pnpm verifier`, `pnpm e2e`. Commit.
