# Étape 1 — Socle : plan de réalisation

> **Pour les agents :** exécuter avec superpowers:executing-plans, tâche par tâche. Les cases (`- [ ]`) servent de suivi.

**But :** une application Payload + Next.js vide mais saine, qui tourne dans le moteur de Cloudflare, sécurisée par défaut, avec images redimensionnées et CI complète.

**Architecture :** un Worker unique. `src/porte/index.ts` est son point d'entrée et enveloppe le moteur généré par OpenNext. Voir [docs/architecture.md](../../architecture.md).

**Pile :** Next.js 16.4, React 19.2, Payload 3.96, OpenNext Cloudflare 1.21, Wrangler 4.173, TypeScript strict, Vitest, Playwright.

**Cahier des charges :** [.claude/CLAUDE.md](../../../.claude/CLAUDE.md), sections 2, 7, 8 et 11.1.

## Contraintes globales

- Node 22.23.5, pnpm 12. Versions exactes dans `package.json`, verrou commité.
- TypeScript `strict` complet, `noUncheckedIndexedAccess`.
- Le build ne lit jamais la base ni le réseau Cloudflare.
- GraphQL désactivé, aucune dépendance à `sharp` à l'exécution.
- Interface d'admin, messages d'erreur, commentaires et documentation en français.
- Budgets : Worker < 64 Mio non compressé (alerte à 40), démarrage < 1 s, JS public < 120 Ko gzip.
- Aucun secret dans le dépôt.

## Points de vigilance (tests ajoutés dans les tâches indiquées)

1. Un visiteur envoie l'en-tête interne `RSC: 1` sur une page publique : il doit recevoir la page HTML normale, jamais un format interne qui finirait en cache pour tous (Task 3).
2. Une réponse d'API sans en-tête de cache ne doit jamais devenir publique (Task 3).
3. Cloudflare Access oublié en production : l'admin reste fermé, avec un message qui explique quoi faire (Task 3).
4. Adresse d'image trafiquée (largeur libre, mauvaise empreinte, chemin remontant) : 404, sans transformation facturée (Task 4).
5. Photo plus petite que la taille demandée : pas d'agrandissement, pas d'erreur (Task 4).

---

### Task 1: dépôt et outillage

**Fichiers :** `package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.nvmrc`, `vitest.config.mts`, `.env.example`

**Produit :** les commandes `pnpm types`, `pnpm lint`, `pnpm format`, `pnpm test`, `pnpm construire`, `pnpm apercu`, `pnpm e2e`, `pnpm verifier` (tout à la suite).

- [ ] Écrire les fichiers de configuration, `allowBuilds` limité à `esbuild`, `workerd`, `unrs-resolver`.
- [ ] `pnpm install` puis `pnpm types && pnpm lint && pnpm format` : sans erreur.
- [ ] Commit.

### Task 2: Payload et Next.js dans workerd

**Fichiers :** `next.config.ts`, `open-next.config.ts`, `wrangler.jsonc`, `src/liaisons.ts`, `src/payload.config.ts`, `src/contenu/collections/Utilisateurs.ts`, `src/contenu/collections/Medias.ts`, `src/app/(payload)/**`, `src/app/(site)/{layout,page}.tsx`, `src/migrations/**`, `tests/integration/aides.ts`, `tests/integration/socle.test.ts`

**Produit :**

- `obtenirLiaisons(): Promise<Liaisons>` où `Liaisons = { D1: D1Database; R2: R2Bucket }`. Bouchon pendant `next build`, mémoire en test (`LIAISONS=memoire`), Wrangler en ligne de commande et en dev, contexte OpenNext dans le Worker.
- `demarrerPayload(): Promise<Payload>` pour les tests d'intégration : base neuve en mémoire, migrations appliquées.

- [ ] Test : `demarrerPayload()` puis création d'un utilisateur et lecture ; GraphQL désactivé dans la config ; libellés en français.
- [ ] Vérifier qu'il échoue, écrire la config, vérifier qu'il passe.
- [ ] `pnpm construire` réussit sans base. `pnpm apercu` : `/` et `/admin/login` répondent 200, `/api/graphql` répond 404.
- [ ] Commit.

### Task 3: porte d'entrée

**Fichiers :** `src/porte/{index,requete,classement,entetes,acces,nettoyage}.ts`, `public/_headers`, `tests/porte/{harnais.ts,moteur-factice.ts,porte.test.ts}`, `tests/unitaires/{classement,entetes,acces}.test.ts`

**Produit :**

- `classer(url: URL): 'interne' | 'admin' | 'api-publique' | 'image' | 'page'`
- `traiterRequete(requete: Request, env: CloudflareEnv, ctx: ExecutionContext, moteur: Moteur): Promise<Response>` où `Moteur = (r: Request, env, ctx) => Promise<Response>`
- `entetesSecurite({ genre, nonce, origine }): Headers`
- `verifierAcces(requete: Request, env, cles?): Promise<'ok' | 'refuse' | 'non-configure'>`
- `sansMoteurNext(reponse: Response): Response`

Règles d'adresses : `/api/taches/*` et `/api/graphql*` → `interne` (404 de l'extérieur) ; `/api/public/*` → `api-publique` ; `/admin*` et le reste de `/api/*` → `admin` ; `/images/*` → `image` ; sinon `page`.

- [ ] Tests dans le moteur réel (Miniflare), avec un moteur Next factice :
  - page : `Cloudflare-CDN-Cache-Control: public, max-age=60, stale-while-revalidate=2592000`, `Cache-Tag: site`, CSP sans `unsafe-inline` dans `script-src`, aucun `<script>` de Next, `application/ld+json` et `/js/*` conservés ;
  - page avec `RSC: 1` et `Next-Router-*` : le moteur ne reçoit pas ces en-têtes ;
  - réponse d'API sans en-tête de cache : `Cache-Control: private, no-store` ;
  - page avec `?apercu=1`, page en erreur 500 : jamais en cache ; 404 : 60 secondes ;
  - `POST /formules` : 405 ; `/api/taches/x` : 404 ;
  - admin sans Access configuré : 503 avec explication ; jeton invalide : 403 ; jeton valide : transmis ;
  - admin : CSP avec nonce, différent à chaque requête, transmis au moteur ;
  - `x-powered-by`, `critical-ch`, `accept-ch` absents partout ; HSTS, `nosniff`, `frame-ancestors 'none'` présents partout.
- [ ] Vérifier qu'ils échouent, écrire le code, vérifier qu'ils passent.
- [ ] Commit.

### Task 4: images

**Fichiers :** `src/images/{adresses,servir}.ts`, `src/app/images/[largeur]/[version]/[fichier]/route.ts`, `src/contenu/collections/Medias.ts`, `tests/unitaires/images.test.ts`, `tests/integration/medias.test.ts`, `tests/e2e/images.spec.ts`

**Produit :**

- `LARGEURS = [320, 480, 640, 828, 1080, 1440, 1920]`, `LARGEUR_MAX_AVIF = 1080`
- `adresseImage(media: { filename: string; version: string }, largeur: Largeur, format: 'avif' | 'webp'): string` → `/images/828/3f2a9c1b7d4e/photo.jpg.avif`
- `lireAdresse(segments): { largeur, version, fichier, format } | null`
- `servirImage(demande, { R2, IMAGES }): Promise<Response>`
- champ `version` de `Medias` : 12 premiers caractères du MD5, qui est aussi l'`etag` de R2.

- [ ] Tests unitaires : aller-retour adresse ↔ lecture ; largeur hors liste, format inconnu, `..`, version mal formée → `null`.
- [ ] Tests d'intégration : texte alternatif obligatoire, SVG refusé, fichier de plus de 20 Mo refusé, `version` calculée à l'envoi et recalculée au remplacement.
- [ ] Test dans workerd : premier appel transformé, second relu depuis R2, mauvaise version → 404 sans transformation, image plus petite non agrandie.
- [ ] Commit.

### Task 5: navigateur réel

**Fichiers :** `playwright.config.ts`, `tests/e2e/{serveur.mjs,preparer-base.ts,socle.spec.ts}`

**Produit :** `pnpm e2e` construit si besoin, prépare une base locale jetable, lance le Worker et teste en 375 px et en bureau.

- [ ] Tests : aucune erreur de console ni violation de CSP sur `/` ; un script injecté dans la page est bloqué ; connexion à l'admin, puis ouverture d'un formulaire avec éditeur de texte, sans violation de CSP ; axe-core sans violation sérieuse sur `/`.
- [ ] Commit.

### Task 6: budgets et CI

**Fichiers :** `scripts/verifier-budgets.mjs`, `.github/workflows/{ci,apercu,production,codeql}.yml`, `.github/dependabot.yml`, `lighthouserc.cjs`

- [ ] `pnpm budgets` échoue si le Worker dépasse 40 Mio, si le démarrage local dépasse 700 ms ou si une page publique charge plus de 120 Ko de JS gzip.
- [ ] CI : types, lint, format, tests, build, e2e, Lighthouse, audit des dépendances. Aperçu par PR avec scan ZAP, ignoré proprement tant que les secrets Cloudflare manquent. Production sur `main`, manuelle au départ.
- [ ] Valider la syntaxe avec `actionlint`.
- [ ] Commit.

### Task 7: documentation

**Fichiers :** `README.md`, `docs/exploitation.md`

- [ ] Démarrage en 5 commandes, liste des secrets et où les créer, mise en service pas à pas.
- [ ] Vérification finale : `pnpm verifier` depuis un clone neuf.
- [ ] Commit.
