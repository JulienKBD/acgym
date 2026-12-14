# Site d'AC GYM

Site public et back-office d'AC GYM, salle de sport à L'Étang-Salé (La Réunion). Next.js et Payload CMS, dans un Worker Cloudflare.

| Document                                              | Pour répondre à                                                  |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| [Cahier des charges](.claude/CLAUDE.md)               | Que doit faire le site, et pour qui ?                            |
| [Architecture](docs/architecture.md)                  | Pourquoi est-il construit comme ça ? Que ne faut-il pas casser ? |
| [Mise en ligne et exploitation](docs/exploitation.md) | Comment le déployer, le protéger, réparer une erreur ?           |
| [Guide du club](docs/guide-du-club/guide.pdf)         | Comment l'équipe modifie-t-elle le site ? Une page à imprimer    |

## Démarrer

Il faut Node 22 ou 24 (voir `.nvmrc`) et pnpm 12. Aucun compte Cloudflare n'est nécessaire : la base et les photos sont simulées sur ton ordinateur.

```bash
pnpm install
echo "PAYLOAD_SECRET=$(openssl rand -hex 32)" > .env
pnpm migrer
pnpm amorcer
pnpm dev
```

`pnpm amorcer` remplit le site avec les vrais prix, horaires et textes du club. Le site est sur <http://localhost:3000>. Le premier compte se crée sur <http://localhost:3000/admin>.

## Travailler

| Commande               | Effet                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm dev`             | Développement, avec rechargement immédiat. La porte d'entrée (sécurité, cache) n'y tourne pas   |
| `pnpm apercu`          | Le vrai Worker, construit puis lancé ici. À utiliser avant de conclure qu'une page est terminée |
| `pnpm verifier`        | Types, lint, format et tests. À passer avant chaque commit                                      |
| `pnpm e2e`             | Parcours dans un vrai navigateur, au format téléphone et ordinateur                             |
| `pnpm lighthouse`      | Scores Lighthouse sur mobile. Échoue sous 95                                                    |
| `pnpm budgets`         | Poids et démarrage du Worker. À lancer après `pnpm construire`                                  |
| `pnpm base:neuve`      | Efface la base locale et la recrée, avec les données de départ du club                          |
| `pnpm format:corriger` | Remet les fichiers en forme                                                                     |

Les parcours dans un navigateur demandent une installation, une seule fois :

```bash
pnpm exec playwright install chromium
sudo pnpm exec playwright install-deps chromium
```

### Changer le modèle de contenu

Après avoir modifié une collection dans `src/contenu/`, crée la migration et les types, puis valide-les avec ton code :

```bash
pnpm payload migrate:create nom-du-changement
pnpm types:contenu
pnpm migrer
```

La CI refuse une pull request dont la migration manque.

## Les règles à ne pas casser

1. **Une page publique n'a pas de React dans le navigateur.** Pas de `'use client'`, pas d'attribut `style="…"` : [décisions 3 et 4](docs/architecture.md).
2. **Rien n'entre en cache sans y être autorisé** : [décision 2](docs/architecture.md).
3. **Aucun contenu du club dans le code.** Prix, horaires, textes et photos viennent du back-office.
4. **Aucun secret dans le dépôt.** `.env` est ignoré par Git ; en ligne, les secrets vivent chez Cloudflare et GitHub.
