import type { Metadata } from 'next'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { adresseDuClub, lienAppel } from '../../../site/navigation'

export const metadata: Metadata = {
  title: 'Tes données et tes droits — AC GYM',
  description: 'Ce que le site d’AC GYM garde sur toi, pourquoi, combien de temps, et tes droits.',
}

/** Décrit ce que fait le code (durées : `src/taches/purge.ts`). À modifier avec lui. */
export default async function Confidentialite() {
  const site = await contenuDuSite()
  const [club, legal] = await Promise.all([site.club(), site.legal()])
  const appel = lienAppel(club)
  const adresse = legal.siege || adresseDuClub(club)

  return (
    <>
      <HautDePage
        titre={
          <>
            Tes données, tes <Bronze>droits</Bronze>
          </>
        }
        intro="On garde le minimum, on ne le vend à personne, et le site n’a pas de cookie publicitaire."
      />
      <div className="contenu pt-2 pb-20">
        <div className="texte">
          <h2>Quand tu réserves un essai</h2>
          <p>
            On garde ton prénom, ton téléphone, le créneau choisi et, si tu les donnes, ton email et
            ton objectif. Ça sert à préparer ta séance, à te la confirmer et à te recontacter à ce
            sujet. Tu nous en donnes l’autorisation en cochant la case du formulaire, et tu peux
            changer d’avis quand tu veux.
          </p>
          <p>Tout est effacé trois ans après notre dernier contact.</p>

          <h2>Quand tu nous écris</h2>
          <p>
            On garde ton prénom, ton email ou ton téléphone, et ton message, pour te répondre. C’est
            notre intérêt légitime, au sens de la loi. Tout est effacé au bout d’un an.
          </p>

          <h2>Qui y a accès</h2>
          <p>L’équipe du club, et les entreprises qui font marcher le site :</p>
          <ul>
            <li>
              Cloudflare héberge le site et ses données. Son outil Turnstile vérifie aussi que les
              formulaires sont remplis par des humains : il regarde pour cela des informations
              techniques de ton navigateur et ton adresse IP.
            </li>
            <li>Resend envoie les emails de confirmation.</li>
          </ul>
          <p>
            Ces deux entreprises sont américaines. Tes données peuvent donc passer par les
            États-Unis, dans le cadre des contrats qu’elles proposent pour respecter le droit
            européen.
          </p>

          <h2>Cookies et statistiques</h2>
          <p>
            Aucun cookie de suivi, aucune publicité. On compte les pages vues, avec l’outil de
            Cloudflare, et les clics sur quelques boutons, sans savoir qui tu es. Après une
            réservation, ton navigateur retient ton créneau pour te le montrer, et l’oublie quand tu
            fermes l’onglet.
          </p>

          <h2>Tes droits</h2>
          <p>
            Tu peux demander à voir ce qu’on a sur toi, le corriger, le récupérer ou le faire
            effacer, t’opposer à son usage ou le limiter. Contacte {legal.raisonSociale || 'AC GYM'}
            {club.email && (
              <>
                {' '}
                à <a href={`mailto:${club.email}`}>{club.email}</a>
              </>
            )}
            {appel && (
              <>
                {', '}au <a href={appel}>{club.telephone}</a>
              </>
            )}
            {adresse && `, ou au ${adresse}`}. On te répond en un mois au plus.
          </p>
          <p>
            Si la réponse ne te convient pas, tu peux écrire à la{' '}
            <a href="https://www.cnil.fr/fr/plaintes">CNIL</a>.
          </p>
        </div>
      </div>
    </>
  )
}
