/**
 * Contenu de départ du site : ce que le club publie déjà sur acgym.re et sur son agenda d'essais,
 * relevé le 13 décembre 2026. Rien d'inventé : ce qu'on ne sait pas reste vide.
 * Ensuite, tout se modifie depuis l'admin. Changer ce fichier ne change pas un site déjà en ligne.
 */
import type { Config } from '../../src/payload-types'

type Nouveau<Type> = Omit<Type, 'id' | 'createdAt' | 'updatedAt' | '_status'>
type Collections = Config['collections']
type Reglages = Config['globals']

const SEMAINE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'] as const

const abonnement = [
  { texte: 'Accès 7 jours sur 7' },
  { texte: 'Cardio, musculation et cross-training' },
  { texte: 'Cours collectifs' },
  { texte: 'Conseils personnalisés' },
]

export const FORMULES: Nouveau<Collections['formules']>[] = [
  {
    nom: 'Abonnement annuel',
    prix: 39.9,
    prixParrainage: 34.9,
    unite: 'mois',
    engagement: 'annuel',
    miseEnAvant: true,
    badge: 'Meilleur prix au mois',
    avantages: abonnement,
  },
  {
    nom: 'Sans engagement',
    prix: 49.9,
    unite: 'mois',
    engagement: 'sans',
    avantages: abonnement,
  },
  {
    nom: 'Week Pass',
    prix: 25,
    unite: 'semaine',
    engagement: 'sans-objet',
    avantages: [
      { texte: '7 jours complets' },
      { texte: 'Toutes les machines et l’entraînement libre' },
      { texte: 'Cours collectifs' },
      { texte: 'Conseils personnalisés' },
    ],
  },
  {
    nom: 'Day Pass',
    prix: 10,
    unite: 'seance',
    engagement: 'sans-objet',
    avantages: [
      { texte: 'Toutes les machines' },
      { texte: 'Espaces cardio et musculation' },
      { texte: 'Cours collectifs du jour' },
    ],
  },
  {
    nom: 'Frais d’inscription',
    prix: 50,
    unite: 'unique',
    engagement: 'sans-objet',
    conditions: 'À payer une seule fois avec un abonnement. Valables à vie.',
  },
]

/** Sans réponse : la question reste en brouillon, et ne peut pas être publiée avant d'être complétée. */
type Question = Nouveau<Omit<Collections['faq'], 'reponse'>> & { reponse?: string }

export const QUESTIONS: Question[] = [
  {
    question: 'Je débute, je vais être perdu ?',
    reponse:
      'Non. L’équipe t’accompagne dans ton programme et te conseille sur place. Le club accueille les débutants, les seniors et les sportifs confirmés : chacun avance à son rythme.',
    pages: ['accueil', 'essai'],
  },
  {
    question: 'Je suis senior, c’est pour moi ?',
    reponse:
      'Oui. Viens d’abord faire une séance d’essai gratuite : tu découvres la salle, tu parles de tes objectifs avec l’équipe et tu décides ensuite.',
    pages: ['accueil'],
  },
  {
    question: 'La séance d’essai est vraiment gratuite ?',
    reponse:
      'Oui, et elle ne t’engage à rien. Tu choisis ton créneau en ligne et il est confirmé tout de suite, sans attendre qu’on te rappelle.',
    pages: ['accueil', 'formules', 'essai'],
  },
  {
    question: 'Qu’est-ce que j’apporte pour ma séance ?',
    reponse: 'Une serviette et des chaussures de sport. C’est tout.',
    pages: ['essai'],
  },
  {
    question: 'Est-ce que je dois m’engager ?',
    reponse:
      'C’est toi qui choisis. Avec l’abonnement annuel, tu t’engages un an et tu paies moins cher chaque mois. Avec la formule sans engagement, tu gardes ta liberté.',
    pages: ['accueil', 'formules'],
  },
  {
    question: 'C’est quoi, les frais d’inscription ?',
    reponse:
      'Un paiement unique au moment où tu prends ton abonnement. Ils sont valables à vie : si tu reviens plus tard, tu ne les repaies pas.',
    pages: ['formules'],
  },
  {
    question: 'Je suis de passage à La Réunion, je peux venir ?',
    reponse:
      'Oui. Le Week Pass te donne 7 jours complets dans la salle, et le Day Pass une seule séance. Aucun abonnement à prendre.',
    pages: ['formules'],
  },
  { question: 'Comment fonctionne le parrainage ?', pages: ['accueil', 'formules'] },
  { question: 'Comment résilier mon abonnement ?', pages: ['formules'] },
  { question: 'Comment entrer dans la salle à 4 h du matin ?', pages: ['accueil'] },
  { question: 'Il y a un parking, des vestiaires, des douches ?', pages: ['accueil', 'essai'] },
]

export const INFOS_CLUB: Nouveau<Reglages['infos-club']> = {
  rue: '8 rue Georgette Vassor',
  codePostal: '97427',
  ville: 'L’Étang-Salé',
  telephone: '0262 10 03 89',
  email: 'contact@acgym.re',
  horaires: [{ jours: [...SEMAINE, 'samedi', 'dimanche'], ouverture: '4h', fermeture: '24h' }],
  facebook: 'https://www.facebook.com/AnabolicConceptGym',
  instagram: 'https://www.instagram.com/acgym.re/',
  itineraire: 'https://maps.app.goo.gl/Q49xGb9cHMDeXGRL6',
  latitude: -21.273869,
  longitude: 55.372275,
}

export const ACCUEIL: Nouveau<Reglages['accueil']> = {
  titre: 'Entraîne-toi quand tu veux.',
  titreAccent: '4h – minuit, 7j/7.',
  sousTitre:
    'Plus de 600 m² de cardio, de musculation et de cross-training à L’Étang-Salé. Viens essayer : ta première séance est gratuite.',
  chiffres: [
    { valeur: '600 m²', libelle: 'et plus pour t’entraîner' },
    { valeur: '7j/7', libelle: 'même le dimanche' },
    { valeur: '20 h', libelle: 'd’ouverture par jour' },
  ],
  objectifs: [
    {
      titre: 'Perdre du poids',
      texte: 'Cardio, renforcement et régularité. On t’aide à trouver un rythme que tu tiendras.',
    },
    {
      titre: 'Te tonifier',
      texte: 'Un programme simple, adapté à ton niveau, pour te sentir mieux dans ton corps.',
    },
    {
      titre: 'Prendre du muscle',
      texte: 'Des machines haut de gamme, des charges libres et des conseils pour progresser.',
    },
    {
      titre: 'Préparer une compétition',
      texte: 'Une salle ouverte tôt et tard, et une équipe qui t’accompagne dans ton programme.',
    },
  ],
  etapes: [
    {
      titre: 'Je réserve',
      texte: 'Je choisis mon créneau en ligne. Il est confirmé tout de suite.',
    },
    {
      titre: 'Je viens m’entraîner',
      texte: 'J’apporte une serviette et des chaussures de sport. La séance est gratuite.',
    },
    {
      titre: 'Je choisis ma formule',
      texte: 'Avec ou sans engagement. Et si ce n’est pas pour moi, je ne dois rien.',
    },
  ],
}

/** Photo du site actuel, prise au club. À remplacer par les photos professionnelles. */
export const PHOTO_ACCUEIL: Nouveau<Collections['medias']> = {
  alt: 'Un homme en casquette soulève un haltère sous les néons de la salle',
  cadrage: 'centre',
}

export const LA_SALLE: Nouveau<Reglages['la-salle']> = {
  presentation:
    'AC GYM, c’est une salle à taille humaine, du matériel haut de gamme et une équipe qui t’accompagne. Débutant, senior ou sportif confirmé, tu as ta place dans chacune des trois zones.',
  zones: [
    {
      nom: 'Cardio',
      description: 'Pour t’échauffer, gagner en souffle ou perdre du poids, à ton rythme.',
    },
    {
      nom: 'Musculation',
      description: 'Des machines haut de gamme et des charges libres, pour débuter ou performer.',
    },
    {
      nom: 'Cross-training',
      description: 'Un espace à part pour les entraînements intenses et variés.',
    },
  ],
}

export const SEO: Nouveau<Reglages['seo']> = {
  titre: 'Salle de sport à L’Étang-Salé — AC GYM',
  description:
    'Plus de 600 m² de musculation, cardio et cross-training à L’Étang-Salé, La Réunion. Ouvert 7j/7 de 4h à minuit. Réserve ta séance d’essai gratuite.',
}

/** Les mêmes horaires que l'agenda Calendly utilisé jusqu'ici, pause du midi comprise. */
export const CRENEAUX_ESSAI: Nouveau<Reglages['creneaux-essai']> = {
  plages: [
    { jours: [...SEMAINE], premier: '9h', dernier: '12h' },
    { jours: [...SEMAINE], premier: '15h', dernier: '19h' },
    { jours: ['samedi'], premier: '9h', dernier: '16h' },
  ],
  intervalle: 30,
  duree: 90,
  places: 1,
  delaiMinimum: 4,
  joursMax: 30,
  aApporter: ['Une serviette', 'Des chaussures de sport'],
}
