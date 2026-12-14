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
- **Un fichier de `src/navigateur/` devient un fichier de `public/js/`**, dont le nom contient l'empreinte. `pnpm dev` et `pnpm construire` s'en chargent. La page le charge avec `manifeste.<nom>`. Ces scripts ajoutent du confort : sans eux, tout reste lisible.
- L'admin Payload, lui, utilise React normalement.
- En `pnpm dev`, la porte d'entrée n'est pas active : le moteur Next est présent. Il se plaindrait des éléments que nos scripts modifient, d'où les `suppressHydrationWarning`. Pour voir le vrai résultat, utiliser `pnpm apercu`.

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
- **Une page publique lit toujours avec `overrideAccess: false`** : c'est ce qui écarte les brouillons. Tout passe par `src/site/lecture.ts`.
- **L'aperçu avant publication** est la même page, avec `?apercu=1`. La porte d'entrée le signale par un en-tête interne, et la lecture inclut alors les brouillons si la personne est connectée à l'admin. Une fiche incomplète attend d'être remplie pour s'afficher.
- **Formats rangés en base :** une heure en `18:30`, un téléphone en `0692 12 34 56`, un jour sans heure à midi UTC (ses dix premiers caractères suffisent). Les conversions sont dans `src/lib/`.
- **Mots de passe :** `passwordHashIterations` doit rester à 100 000. Cloudflare refuse davantage en production, mais pas en local : l'erreur ne se verrait qu'une fois en ligne.

### 10. Tout ce qui dépend de l'heure est recalculé par le navigateur

Une page gardée en cache ne sait pas quelle heure il est. Le serveur écrit donc ce qui reste vrai (« Tous les jours, de 4h à minuit »), et `src/navigateur/site.ts` le précise : « Ouvert en ce moment », tube de l'heure en cours, promo terminée retirée. Les calculs sont dans `src/lib/ouverture.ts`, à l'heure de La Réunion, quel que soit le fuseau du visiteur.

### 11. Le plan du quartier est une image du site

`public/plan.svg` est dessiné à partir d'OpenStreetMap. Une carte Google chargerait des scripts et des cookies. La licence impose la mention « © les contributeurs d'OpenStreetMap », affichée à côté : ne pas la retirer.

Le plan est centré sur l'adresse actuelle. Si le club change ses coordonnées de plus de 200 mètres, il disparaît du site au lieu de montrer le mauvais quartier. Il faut alors le redessiner, puis corriger `CENTRE_DU_PLAN` dans `src/site/sections/Final.tsx`.

### 12. Une réservation est vérifiée après avoir été écrite

D1 n'a pas de transaction interactive : deux personnes peuvent lire « libre » au même instant. `src/essai/reserver.ts` enregistre donc, puis relit. Parmi les réservations qui se gênent, les premières inscrites gardent leur place et les autres sont retirées. Un test lance cinq réservations simultanées.

- La page `/essai` est en cache. Les créneaux, eux, sont lus en direct par `/actions/creneaux`.
- Le créneau réservé passe à la page de remerciement par `sessionStorage` : ni dans l'adresse, ni sur le serveur.
- Les emails partent après l'enregistrement. Leur échec est journalisé, sans nom ni numéro, et n'annule rien.
- `RESEND_URL` et `TURNSTILE_URL` ne servent qu'aux tests, pour viser de faux services.

### 13. Les tâches de nuit passent par une adresse interdite aux visiteurs

Le déclencheur appelle `/interne/nuit` directement dans le moteur, sans repasser par la porte d'entrée, qui refuse `/interne` à tout le monde. Chaque tâche (`src/taches/`) est indépendante : l'échec de l'une n'arrête pas les autres, et marque l'exécution en rouge dans Cloudflare.

### 14. Une page introuvable est une vraie page, renvoyée avec le statut 404

Après `notFound()`, Next.js n'envoie qu'une page vide, que son JavaScript remplit. Comme nous le retirons, la porte demande `/introuvable` et renvoie ce contenu avec le statut 404. Une page du site peut donc appeler `notFound()` normalement ; un fichier `not-found.tsx`, lui, ne servirait à rien.

### 15. Les vidéos sont servies par la porte, par morceaux

`/videos/<version>/<fichier>.mp4` lit directement R2, sans passer par Next.js : Safari ne lit pas une vidéo dont il ne peut pas demander un morceau. Rien ne se charge avant le clic. La limite de 25 Mo vient de la mémoire du Worker, qui reçoit le fichier en entier à l'envoi.

### 16. Le référencement vient du contenu

Le gabarit pose une fois l'adresse officielle et la photo de partage ; chaque page ajoute son titre. `src/site/referencement.tsx` décrit le club, les questions et les articles pour Google. La note Google n'y est pas : une entreprise n'a pas le droit d'y déclarer la sienne. `sitemap.xml` ne liste que les pages qui ont du contenu.

## Où trouver quoi

| Dossier              | Contenu                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `src/porte/`         | Porte d'entrée : sécurité, cache, accès à l'admin, tâches planifiées. Commencer par `requete.ts` |
| `src/contenu/`       | Modèle de contenu Payload : collections, réglages, rôles, écrans de l'admin                      |
| `scripts/donnees/`   | Contenu de départ du site, posé une seule fois par `pnpm amorcer`                                |
| `src/app/(site)/`    | Pages publiques                                                                                  |
| `src/site/`          | Ce dont elles sont faites : lecture du contenu, sections, composants, styles                     |
| `src/essai/`         | Réservation : saisie, créneaux, emails, agenda                                                   |
| `src/formulaires/`   | Commun à tous les formulaires : règles, anti-robots, envoi, emails                               |
| `src/contact/`       | Le formulaire de contact                                                                         |
| `src/mesures/`       | Compteurs sans cookie, affichés sur le tableau de bord                                           |
| `src/taches/`        | Travaux de nuit : purge, sauvegarde                                                              |
| `src/lib/`           | Calculs sans base ni écran : prix, heures, téléphones, promo                                     |
| `src/app/(payload)/` | Admin et API de Payload (fichiers générés, ne pas modifier)                                      |
| `src/navigateur/`    | Petits scripts envoyés au navigateur                                                             |
| `tests/`             | `unitaires`, `integration` (rôles, hooks), `porte` (moteur réel), `e2e` (navigateur)             |

Pour essayer quelque chose sans toucher à sa base de travail, indiquer un autre dossier : `DOSSIER_DES_DONNEES=/chemin pnpm dev`.
