import type { Question } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { Icone } from '../composants/Icones'
import { Bronze } from '../composants/Section'
import { DonneesStructurees, lesQuestions } from '../referencement'

/** Le titre reste à gauche, les questions défilent à droite. */
export const Questions = ({
  questions,
  sansBouton,
}: {
  questions: Question[]
  /** Sur la page d'essai, le bouton mènerait à la page où l'on est déjà. */
  sansBouton?: boolean
}) => (
  <section id="questions" aria-labelledby="titre-questions" className="py-14 md:py-20">
    <DonneesStructurees donnees={lesQuestions(questions)} />
    <div className="contenu grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.4fr]">
      <h2 id="titre-questions" className="text-grand">
        Tes <Bronze>questions</Bronze>
      </h2>
      <div>
        <div className="border-b border-trait">
          {questions.map(({ id, question, reponse }) => (
            <details key={id} className="group border-t border-trait">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold">
                {question}
                <Icone
                  nom="plus"
                  className="size-6 shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                />
              </summary>
              <p className="max-w-prose pb-6 whitespace-pre-line text-discret">{reponse}</p>
            </details>
          ))}
        </div>
        {!sansBouton && <BoutonEssai emplacement="questions" className="mt-10" />}
      </div>
    </div>
  </section>
)
