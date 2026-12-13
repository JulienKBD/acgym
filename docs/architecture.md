# Architecture du site AC GYM

Pour le développeur qui reprend ce dépôt. Le **quoi** est dans [le cahier des charges](../.claude/CLAUDE.md), ce document explique le **comment** et surtout le **pourquoi**. Toutes les mesures datent du 13 décembre 2026.

## En une image

```
Visiteur ──► Cache Cloudflare ─(absent ou périmé)─► Porte d'entrée ──► Next.js + Payload ──► D1 (données)
                  ▲                                  src/porte/          src/app, src/contenu    R2 (images)
                  │                                      │
                  └── rafraîchi à chaque publication ◄───┘◄── l'équipe publie depuis /admin
```

Un seul Worker Cloudflare porte tout : le site public, l'admin Payload et les tâches planifiées.

## Les décisions, et ce qu'elles impliquent

### 1. Les pages sont rendues à la demande, puis servies depuis le cache Cloudflare

Next.js fabrique une page au premier passage. Cloudflare la garde et la sert ensuite sans réveiller le Worker. Publier un contenu fait recalculer les pages à la visite suivante.

- **Pourquoi pas la génération au build (SSG/ISR) ?** Elle oblige le build à lire la base : en local, les processus de build se bloquent entre eux (`SQLITE_BUSY`), et en production il faudrait donner à la CI un accès à la base. Elle ajoute aussi deux caches à invalider dans le bon ordre. Ici, **le build ne touche jamais la base**, et il n'y a qu'un cache.
- **Filet de sécurité :** une page en cache est rafraîchie en arrière-plan au bout de 60 secondes (`stale-while-revalidate`). Même si le signal de publication se perd, le site se corrige tout seul.
- **En cas de panne,** Cloudflare continue de servir la dernière version connue. C'est pour cela qu'une publication marque les pages comme périmées (`ctx.cache.invalidate`) au lieu de les effacer (`purge`).
- **À retenir :** en local et en CI, ce cache n'existe pas. Il se teste sur un déploiement d'aperçu (en-tête `Cf-Cache-Status`).

### 2. Tout est interdit de cache, sauf ce qui est explicitement public

Le cache de Cloudflare ignore les cookies, et garde 2 heures toute réponse **sans** en-tête `Cache-Control`. Or l'API de Payload n'en envoie pas. Sans précaution, une liste de demandes d'essai lue par un employé pourrait être servie au visiteur suivant.

La porte d'entrée pose donc `private, no-store` sur toutes les réponses, et n'ouvre le cache que pour les pages publiques et les images. Cette règle est testée : **ne jamais la contourner.** Elle a deux compléments :

- **Une page publique ne dépend que de son adresse.** Le moteur ne reçoit ni cookie, ni langue. Rien de personnel ne peut donc entrer dans le cache.
- **Une adresse de page n'a pas de paramètres.** Facebook ajoute `?fbclid=…`, différent à chaque clic : sans précaution, aucun de ces visiteurs ne profiterait du cache. La porte les renvoie vers l'adresse nue. Une règle Cloudflare ne peut pas le faire : elles ne s'appliquent pas à ce cache. Seul `?apercu=1` est accepté, et n'est jamais mis en cache.
- **Seule l'adresse officielle (`URL_SITE`) remplit le cache.** Il ignore le nom de domaine : sans cela, une page « cachée à Google » demandée par l'adresse technique serait ensuite servie sur `acgym.re`.

### 3. Les pages publiques sont livrées sans React côté navigateur

Le moteur client de Next.js pèse à lui seul 134 Ko compressés, pour un budget de 120 Ko. La porte d'entrée le retire des pages publiques, qui arrivent en HTML et CSS purs.

- **Conséquence : un composant `'use client'` ne fonctionnera pas dans `src/app/(site)`.** Le lint l'interdit. L'interactivité se fait en HTML natif (`<details>`, formulaires) ou dans `src/navigateur/`, en TypeScript sans framework.
- L'admin Payload, lui, utilise React normalement.
- En `pnpm dev`, la porte d'entrée n'est pas active : le moteur Next est présent. Pour voir le vrai résultat, utiliser `pnpm apercu`.

### 4. Sécurité des scripts (CSP)

- **Pages publiques :** aucun script en ligne n'est autorisé, seulement nos fichiers et Turnstile. C'est plus strict que les empreintes prévues au départ, rendues inutiles par la décision 3. Les styles en ligne sont autorisés un par un, par leur empreinte. **L'attribut `style="…"` est donc bloqué** : utiliser une classe.
- **Admin :** un nonce par requête, que Next.js applique à ses propres scripts. Le thème est fixé (`admin.theme`) pour que Payload n'ajoute pas de script en ligne.

### 5. Les images sont redimensionnées par Cloudflare Images, une seule fois

`sharp` ne fonctionne pas sur Workers. L'original est dans R2. À la première demande d'une taille, l'image est transformée par Cloudflare Images, rangée dans R2, puis servie depuis le cache.

- Les largeurs et formats sont une liste fermée, et l'adresse contient l'empreinte du fichier : personne ne peut faire exploser le quota (5 000 transformations gratuites par mois).
- L'AVIF est limité à 1 200 px par Cloudflare. Au-delà, c'est du WebP.

### 6. L'admin est protégé deux fois

Cloudflare Access (code par email) filtre `/admin` et `/api`, puis Payload demande un mot de passe. La porte d'entrée revérifie elle-même le jeton d'Access. Si Access n'est pas configuré en production, **l'admin refuse tout le monde** plutôt que de s'ouvrir.

- Cloudflare propose `ctx.access` pour éviter de vérifier le jeton. Il ne marche pas ici : il reste vide quand un Worker sert aussi des fichiers statiques.
- Les formulaires des visiteurs passent par `/actions/`, jamais par `/api/`. Access n'a ainsi que deux chemins à protéger.

### 7. Le Worker tourne à côté de la base, pas à côté du visiteur

La base D1 est en Europe (données personnelles), à environ 200 ms de La Réunion. Une page fait plusieurs lectures : les enchaîner depuis Saint-Denis coûterait une seconde. `placement` fait donc tourner le Worker à Paris. Les visiteurs, eux, sont servis par le cache le plus proche.

### 8. Versions

Payload est en version 3, sur la branche `3.x` du template officiel (la branche principale est passée à la version 4, encore en bêta). OpenNext doit être en 1.21 au minimum : les versions précédentes plantent avec Next.js 16.4.

### 9. Le contenu est une suite de champs, jamais une mise en page

Chaque sujet a son fichier dans `src/contenu/` : une collection (formules, avis, cours…) ou un réglage (horaires, bandeau promo…).

- **Les droits** tiennent dans `acces.ts`. Le test `roles.test.ts` vérifie chaque rôle sur chaque contenu par de vraies opérations, et échoue si un nouveau contenu n'y figure pas.
- **Les pages se rafraîchissent** à chaque enregistrement, grâce à `rafraichir.ts`. Un nouveau contenu est pris en compte sans rien faire.
- **Une page publique lit toujours avec `overrideAccess: false`** : c'est ce qui écarte les brouillons.
- **Formats rangés en base :** une heure en `18:30`, un téléphone en `0692 12 34 56`, un jour sans heure à midi UTC (ses dix premiers caractères suffisent). Les conversions sont dans `src/lib/`.
- **Mots de passe :** `passwordHashIterations` doit rester à 100 000. Cloudflare refuse davantage en production, mais pas en local : l'erreur ne se verrait qu'une fois en ligne.

## Où trouver quoi

| Dossier              | Contenu                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `src/porte/`         | Porte d'entrée : sécurité, cache, accès à l'admin, tâches planifiées. Commencer par `requete.ts` |
| `src/contenu/`       | Modèle de contenu Payload : collections, réglages, rôles, écrans de l'admin                      |
| `scripts/donnees/`   | Contenu de départ du site, posé une seule fois par `pnpm amorcer`                                |
| `src/app/(site)/`    | Pages publiques                                                                                  |
| `src/app/(payload)/` | Admin et API de Payload (fichiers générés, ne pas modifier)                                      |
| `src/navigateur/`    | Petits scripts envoyés au navigateur                                                             |
| `tests/`             | `unitaires`, `integration` (rôles, hooks), `porte` (moteur réel), `e2e` (navigateur)             |
