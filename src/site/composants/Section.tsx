import type { ReactNode } from 'react'

/** Le mot qui compte dans un titre. Un seul par titre. */
export const Volt = ({ children }: { children: ReactNode }) => (
  <span className="text-volt">{children}</span>
)

type Props = {
  /** Sert aussi d'ancre : /#formules. */
  id: string
  titre: ReactNode
  /** Une phrase sous le titre, si elle apprend quelque chose. */
  intro?: ReactNode
  children: ReactNode
  className?: string
}

export const Section = ({ id, titre, intro, children, className = '' }: Props) => (
  <section id={id} aria-labelledby={`titre-${id}`} className={`py-16 md:py-28 ${className}`}>
    <div className="contenu">
      <h2 id={`titre-${id}`} className="text-grand">
        {titre}
      </h2>
      {intro && <p className="mt-4 max-w-2xl text-lg text-discret">{intro}</p>}
      <div className="mt-8 md:mt-12">{children}</div>
    </div>
  </section>
)
