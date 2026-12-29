# Prompt — Refonte complète du site AC GYM (acgym.re)

> À donner tel quel à un agent de développement (ex. Claude Code). Toutes les décisions ci-dessous sont validées sauf la section « Points ouverts ».

---

## 0. Rôle et mission

Tu es un développeur full-stack senior (Next.js / TypeScript / Payload CMS), exigeant sur la sécurité, la performance, l'accessibilité et la conversion. Tu construis **de zéro** le nouveau site d'AC GYM, salle de sport à L'Étang-Salé (La Réunion).

**Le problème à résoudre :** aujourd'hui, chaque modification du site passe par un développeur en métropole et prend plusieurs jours. Le site actuel (WordPress + page builder) n'a qu'une page, les tarifs sont des **images**, il n'y a aucun avis client et l'argument n°1 (ouvert 7j/7 de 4h à minuit) est caché dans un bandeau défilant.

**Objectifs**
1. **Autonomie** : l'équipe du club modifie elle-même prix, horaires, promos, planning, avis, FAQ, photos et articles depuis `acgym.re/admin`, sans toucher au code. Publication visible en moins d'une minute.
2. **Conversion** : chaque page pousse vers une action : réserver une séance d'essai, appeler, venir.
3. **Qualité** : sécurisé, testé, Lighthouse **≥ 95 sur mobile** dans les 4 catégories.

**Non-objectifs (v1)** : paiement en ligne, espace membre, application mobile, multilingue.

**Anti-objectifs (échec même si « ça marche »)**
- Un back-office que le gérant n'ose pas utiliser ou qui permet de casser la mise en page.
- Un contenu en dur dans le code qui oblige à rappeler un développeur.
- Une bannière de cookies, des scripts tiers lourds ou une vidéo en autoplay qui font chuter le score.
- Des chiffres ou avis inventés.

---

## 1. Données réelles du club (contenu initial à seeder)

- **Nom** : AC GYM (Anabolic Concept Gym). Accroche actuelle : « Rejoignez le club, pas juste une salle. »
- **Adresse** : 8 rue Georgette Vassor, 97427 L'Étang-Salé, La Réunion
- **Téléphone** : 02 62 10 03 89 (+262 262 100 389). **Email** : contact@acgym.re
- **Horaires** : 7j/7, 04:00 – 00:00
- **Espace** : 600 m²+, zones Cardio, Musculation, Cross-Training. Matériel haut de gamme. Entraînement libre, cours collectifs, conseils personnalisés. Public : débutants, seniors, confirmés. Objectifs : perte de poids, tonification, prise de muscle, prépa compétition.
- **Formules** :
  - Abonnement annuel (engagement) : **34,90 €/mois avec parrainage**, 39,90 €/mois sans
  - Sans engagement : **49,90 €/mois**
  - Frais d'inscription : 50 € (une fois, valables à vie)
  - Week Pass : 25 € (7 jours)
  - **Essai : gratuit**, sur réservation, confirmé immédiatement
  - Day Pass : 10 € la séance (la carte « Day Pass » du site actuel, que son texte appelle « séance découverte » ; à confirmer par le club)
- **Réseaux** : Facebook `AnabolicConceptGym`, Instagram `acgym.re`
- Le club fournira : photos pro, vidéo, infos coachs, accès à la fiche Google.

---

## 2. Stack et hébergement (décidé)

| Brique | Choix |
|---|---|
| Framework | **Next.js (App Router) + TypeScript strict** |
| CMS | **Payload CMS 3** intégré dans l'app Next.js (`/admin`) |
| Hébergement | **Cloudflare Workers (plan payant ~5 $/mois)** via le template officiel Payload `with-cloudflare-d1` (OpenNext) |
| Base de données | **Cloudflare D1** (SQLite) |
| Médias | **Cloudflare R2** |
| Emails | Resend (offre gratuite) pour les notifications de demande d'essai |
| Anti-spam | Cloudflare Turnstile |
| Stats | Cloudflare Web Analytics (sans cookies) + événements de conversion enregistrés côté serveur |
| Styles | Tailwind CSS + tokens de design (section 4) |
| Validation | Zod, côté serveur et côté client |
| CI | GitHub Actions + déploiements de preview par PR |

**Approches écartées et pourquoi**
- *React (Vite) + Express + back-office fait main* : il faudrait coder et maintenir l'authentification, les uploads et la sécurité, avec un moins bon SEO sans rendu serveur. Le club resterait dépendant d'un développeur.
- *Next.js + Strapi* : deux applications à héberger et à maintenir, sans gain pour un site de cette taille.
- *Vercel Hobby* : interdit pour un usage commercial. *Vercel Pro* : 20 $/mois, 4× plus cher. *VPS gratuit (Oracle)* : 0 €, mais il faut maintenir le serveur, l'OS et les sauvegardes. Pas assez fiable pour ce client.

**Contraintes connues de Payload sur Workers (à traiter en premier)**
- Le bundle doit tenir dans la limite du plan payant. **Désactiver GraphQL** (instable sur Workers, et c'est de la surface d'attaque en moins).
- `sharp` n'est pas disponible sur Workers. **Vérifier comment générer les tailles d'image** ; sinon, utiliser Cloudflare Image Transformations via un loader `next/image` personnalisé. Bloquant pour l'objectif Lighthouse.
- Le logger par défaut (pino-pretty) n'est pas compatible : utiliser un logger console.

---

## 3. Arborescence et contenu des pages

Toutes les pages sont rendues statiquement et **régénérées à la demande** quand un contenu est publié (hook `afterChange` de Payload → `revalidatePath` / `revalidateTag`).

1. **`/` Accueil**
   - Bandeau promo (piloté par le CMS, avec dates de début et de fin, masquable)
   - Hero : ligne de confiance « ★ 4,x sur Google · N avis » (valeurs du CMS), H1 **« ENTRAÎNE-TOI QUAND TU VEUX. 4H – MINUIT, 7J/7. »**, sous-titre, CTA principal « Réserver mon essai gratuit », CTA secondaire « Voir les formules »
   - Barre de chiffres : 600 m² · 7j/7 · 20 h/jour · note Google
   - « Ton objectif » : 4 cartes (perte de poids, tonification, prise de muscle, compétition) → CTA
   - Les zones (Cardio / Muscu / Cross-Training) avec photos
   - « Comment ça marche » en 3 étapes : je réserve → je viens m'entraîner → je choisis ma formule
   - Avis (cartes : prénom, note, texte, résultat éventuel) → CTA
   - Aperçu des formules (la formule annuelle mise en avant) → `/formules`
   - L'équipe (coachs)
   - FAQ (objections)
   - CTA final plein écran + accès (carte en façade, bouton « Itinéraire »)
2. **`/formules`** : tableau comparatif clair, mise en avant de l'annuelle, encart parrainage, frais d'inscription, Week Pass, Day Pass, essai gratuit, avis à côté des prix, FAQ tarifs, CTA.
3. **`/la-salle`** : zones, matériel, galerie, vidéo (façade avec poster, lecture au clic), équipe.
4. **`/planning`** : planning hebdo des cours (vue jour sur mobile, semaine sur desktop), filtre par type de cours, fermetures exceptionnelles.
5. **`/conseils`** et **`/conseils/[slug]`** : blog pour le SEO local, avec catégories, article mis en avant et CTA d'essai en fin d'article.
6. **`/essai`** : formulaire court (prénom, téléphone, email optionnel, créneau choisi parmi ceux que le club a ouverts, objectif, consentement). **La réservation est confirmée immédiatement**, le club n'a personne à rappeler. Réassurance (gratuit, sans engagement, ce qu'il faut apporter : serviette et chaussures de sport), puis page **`/essai/merci`** : prochaines étapes, ajout au calendrier, itinéraire, réseaux.
7. **`/contact`** : coordonnées, horaires, carte, formulaire simple.
8. `/mentions-legales`, `/confidentialite`, page 404 utile (avec CTA).

**Partout** : en-tête avec CTA ; **barre collante en bas sur mobile** (Essai · Appeler · Itinéraire) ; pied de page complet (horaires, adresse, réseaux, liens).

---

## 4. Direction artistique

Inspirations : warriorbabe.com (titres massifs, condensés, en majuscules, mot-clé coloré, ligne d'avis au-dessus du H1, barre de chiffres), papainshape.com (sombre, épuré, CTA répétés), chronofitrun.re (ancrage réunionnais, bandeau d'annonce). Le logo AC est blanc sur noir.

**Tokens**
- Fond `#0A0A0B` · Surface `#141416` · Bordure `#26262A`
- Texte `#F5F5F4` · Texte secondaire `#A1A1AA` (contrôler le contraste AA)
- **Accent unique « bronze » `#C2804A`**, en relief métallique (dégradé et arête sombre ; texte noir sur fond accent). À utiliser pour les CTA et pour un mot-clé par titre, jamais en aplat de grande surface.
- Titres : **Anton**, en majuscules, interlignage serré, très gros (clamp jusqu'à ~88 px desktop / ~44 px mobile)
- Texte courant : **Inter**
- Polices auto-hébergées via `next/font`, en sous-ensemble latin, avec `font-display: swap`
- Rayons : boutons 12 px, cartes 20 px. Photos en noir et blanc contrasté avec léger grain ; l'accent reste la seule couleur vive.
- Animations sobres (apparition au scroll, hover des CTA), toutes désactivées avec `prefers-reduced-motion`.

**Ton** : tutoiement, direct, énergique, local (« Étang-Salé », « la Réunion », 🇷🇪 avec parcimonie). Phrases courtes.

---

## 5. Règles de conversion

- **Un seul CTA principal** sur tout le site : « Réserver mon essai gratuit ». Il apparaît dans le hero, à la fin de chaque section et dans la barre mobile. Le CTA secondaire est unique par section.
- Au-dessus de la ligne de flottaison sur mobile (375 px) : ligne d'avis, H1, CTA principal visibles sans scroll.
- Preuve sociale toujours à côté d'une décision : avis près des prix et près du formulaire.
- Formulaire d'essai : **4 champs obligatoires maximum**, numéro de téléphone au format réunionnais (0262 / 0692 / 0693 / +262), messages d'erreur clairs, bouton désactivé pendant l'envoi, aucune perte de saisie en cas d'erreur.
- FAQ qui traite les objections : « Je débute, je vais être perdu ? », « Je suis senior », « Engagement / résiliation ? », « Parking, vestiaires, douches ? », « Comment se passe l'accès à 4 h du matin ? », « Le parrainage, comment ça marche ? ». Les réponses sont à faire valider par le club.
- Liens `tel:` et itinéraire (Google Maps / Waze) en un clic.
- **Événements mesurés** (sans cookies, stockés côté serveur dans D1 de façon agrégée) : `cta_click` (avec emplacement), `trial_form_start`, `trial_form_submit`, `tel_click`, `directions_click`. Un widget du tableau de bord admin affiche les demandes d'essai et les clics par semaine.

---

## 6. Back-office (Payload)

**Principe** : l'équipe remplit des **champs**, elle ne construit pas de mise en page. Libellés, aides et messages d'erreur en français. Aperçu avant publication (draft mode). Versions et historique activés sur les contenus.

**Globals**
- `InfosClub` : adresse, téléphone, email, horaires (structurés), réseaux, note Google + nombre d'avis (saisis à la main), coordonnées GPS
- `BandeauPromo` : actif, texte, lien, date de début et date de fin
- `Accueil` : textes du hero, chiffres clés, sections activables/désactivables
- `SEO` : valeurs par défaut (titre, description, image de partage)
- `CreneauxEssai` : jours et heures où un essai est possible, durée, nombre de personnes en même temps, délai minimum avant la séance. Réglé par le club ; une fermeture exceptionnelle bloque les créneaux du jour.

**Collections**
- `Formules` : nom, prix, unité (mois / semaine / séance / unique), engagement, mise en avant, avantages (liste), conditions, ordre d'affichage
- `Avis` : prénom, note, texte, résultat (optionnel), source (Google / sur place), date, photo (optionnelle), mis en avant. Saisis avec l'accord du membre ; jamais inventés.
- `FAQ` : question, réponse, page(s) où l'afficher, ordre
- `Coachs` : nom, photo, spécialités, bio courte
- `Cours` : nom, description, type, coach, jour, heure de début, heure de fin, niveau
- `Fermetures` : date, motif
- `Articles` : titre, slug, extrait, couverture, contenu (Lexical), catégorie, auteur, date, SEO
- `Medias` : texte alternatif **obligatoire**, tailles générées
- `DemandesEssai` : champs du formulaire, créneau réservé, statut (réservé / venu / inscrit / pas venu / annulé ; annuler libère le créneau) et notes internes. Les données ne sont jamais publiques.
- `Utilisateurs` : rôles ci-dessous

**Rôles (contrôle d'accès testé, section 8)**
- `admin` : tout, y compris la gestion des utilisateurs
- `gerant` : tout le contenu, y compris les prix et les promos, sauf les utilisateurs
- `accueil` : planning, fermetures, avis, FAQ, articles, demandes d'essai. **Ne peut pas** modifier les formules, les prix, le bandeau promo ni les utilisateurs.

**Livrer aussi** : un guide d'utilisation d'une page pour le club (« changer un prix », « activer une promo », « ajouter un cours », « traiter une demande d'essai »).

---

## 7. Sécurité

- **Admin** : `/admin` protégé par **Cloudflare Access** (code par email, liste des emails autorisés) **en plus** de l'authentification Payload. Payload configuré avec `maxLoginAttempts`, `lockTime`, cookies `Secure` / `HttpOnly` / `SameSite=Lax`, CSRF activé, sessions courtes.
- **API** : GraphQL désactivé. REST en lecture publique uniquement pour les contenus publiés. Création publique limitée à `DemandesEssai` (via route serveur, pas d'accès direct à la collection). Champs sensibles masqués.
- **Formulaires** : Turnstile vérifié côté serveur, validation Zod côté serveur, limitation de débit (règle Cloudflare + contrôle applicatif), champ « pot de miel », échappement des contenus dans les emails.
- **En-têtes** : CSP stricte sans `unsafe-inline` pour les scripts : **empreintes (hash)** sur les pages publiques, qui restent ainsi statiques (un nonce obligerait Next.js à les recalculer à chaque visite), **nonce** sur `/admin`, qui est dynamique, HSTS (avec preload), `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictive, `frame-ancestors 'none'`.
- **Uploads** : types MIME et taille limités, SVG refusé, bucket R2 privé servi par une route contrôlée ou un domaine média dédié.
- **Secrets** : uniquement dans les secrets Wrangler et GitHub, jamais dans le dépôt. Tokens Cloudflare à droits minimaux.
- **Dépendances** : Renovate ou Dependabot, `npm audit` / osv-scanner en CI, CodeQL.
- **Données personnelles (RGPD)** : minimisation, mention d'information sous le formulaire, durée de conservation des demandes d'essai (3 ans max après le dernier contact) avec purge automatique (Cron Trigger), page confidentialité à jour, aucun cookie non essentiel.
- **Sauvegardes** : D1 Time Travel + export hebdomadaire vers R2 (Cron Trigger). Procédure de restauration documentée **et testée une fois**.

---

## 8. Tests et contrôle qualité (bloquants en CI)

- **Typecheck + lint** (ESLint, Prettier)
- **Unitaires / intégration (Vitest)** : règles d'accès de chaque rôle sur chaque collection (ex. `accueil` ne peut pas modifier une `Formule`), validateurs (téléphone, formulaire), hooks de revalidation, purge RGPD, formatage des prix. L'intégration passe par l'API locale de Payload sur une base de test.
- **E2E (Playwright, mobile 375 px + desktop)** :
  1. Accueil → CTA → formulaire d'essai → page merci → réservation visible dans l'admin, créneau retiré des créneaux libres et email envoyé (mocké)
  2. Erreurs de formulaire affichées, saisie conservée
  3. Le gérant modifie un prix → la nouvelle valeur apparaît sur `/` et `/formules`
  4. `accueil` ne voit pas l'édition des prix
  5. Bandeau promo affiché ou masqué selon ses dates
  6. Planning : filtre et vue mobile
  7. Barre mobile collante : liens `tel:` et itinéraire corrects
  8. 404
- **Accessibilité** : axe-core dans Playwright, zéro violation sérieuse. Navigation clavier complète, focus visible, landmarks, textes alternatifs.
- **Lighthouse CI** (mobile) sur `/`, `/formules`, `/essai`, `/planning`, un article : **Performance ≥ 95, Accessibilité ≥ 95, Bonnes pratiques ≥ 95, SEO ≥ 95**. Budgets : LCP < 2,0 s, CLS < 0,05, TBT < 150 ms, JS initial < 120 Ko gzip.
- **Sécurité** : scan OWASP ZAP (baseline) sur le déploiement de preview et vérification des en-têtes. Aucun avertissement de niveau moyen ou plus sans justification écrite.
- Toute PR qui fait baisser un de ces seuils est bloquée.

---

## 9. Performance et SEO

- Rendu statique + revalidation à la demande ; aucun fetch client pour le contenu.
- Image du hero en AVIF/WebP, `priority`, dimensions fixes. Autres images en lazy loading avec `sizes` correct.
- Vidéo : façade (poster + bouton), chargée au clic. Carte : image statique + lien, pas d'iframe Google au chargement.
- Aucune bibliothèque de carrousel lourde ; composants serveur par défaut, îlots client minimaux.
- SEO local : données structurées `ExerciseGym` / `LocalBusiness` (adresse, horaires, téléphone, géolocalisation), `Article` pour le blog, `FAQPage`, balises OG, `sitemap.xml`, `robots.txt`, URLs canoniques, titres du type « Salle de sport à L'Étang-Salé — AC GYM ».
- **Redirections 301** depuis toutes les anciennes URLs WordPress (à inventorier) vers les nouvelles pages.

---

## 10. Mise en ligne

1. Inventaire des URLs actuelles et récupération des accès au domaine `acgym.re` (propriétaire inconnu, voir les points ouverts).
2. Déploiement sur un sous-domaine de recette ; le club teste le back-office.
3. Bascule DNS vers Cloudflare, redirections actives, vérification dans Search Console, mise à jour du lien sur la fiche Google.
4. Surveillance la première semaine : erreurs, formulaires, Web Vitals.

---

## 11. Méthode de travail attendue

Avancer par étapes livrables, chacune avec ses tests verts en CI :
1. Socle : template Payload Cloudflare, CI complète (même vide), en-têtes de sécurité, preview par PR. **Lever d'abord les deux risques : images sur Workers et taille du bundle.**
2. Modèle de contenu + rôles + tests d'accès + données initiales (section 1).
3. Design system (tokens, typo, boutons, cartes) + pages Accueil et Formules.
4. Formulaire d'essai de bout en bout (Turnstile, email, admin, événements).
5. Pages La salle, Planning, Conseils, Contact, pages légales, 404.
6. Passe performance / accessibilité / SEO jusqu'aux seuils.
7. Guide club, redirections, mise en ligne.

**Définition de « fini »** : toutes les vérifications de la section 8 passent en CI, un membre du club a modifié un prix, une promo et un cours seul, sans aide, et la restauration de sauvegarde a été testée.

---

## 12. Points ouverts (à obtenir auprès du club)

- Qui contrôle le domaine `acgym.re` et l'hébergement actuel (agence Taochy ?)
- Note Google et nombre d'avis actuels ; avis que les membres acceptent de voir publiés
- Réponses aux FAQ (accès à 4 h, encadrement, vestiaires, parking, résiliation, règles du parrainage)
- Day Pass : 10 € la séance sur le site actuel. Prix à confirmer ; formule à garder ou non ?
- Liste des cours collectifs et des horaires
- Informations légales (raison sociale, SIRET, directeur de publication) pour les mentions légales
- Adresse email de réception des demandes d'essai
