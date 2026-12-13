import type { Lecture } from '../lecture'

/** Vue par l'équipe seulement, depuis le bouton « Aperçu » de l'admin. */
export function NoteApercu({ apercu }: Pick<Lecture, 'apercu'>) {
  if (!apercu) return null
  return (
    <p className="border-b border-trait bg-surface px-5 py-2 text-center" role="status">
      {apercu === 'brouillons' ? (
        <>Aperçu : cette page montre aussi ce qui n’est pas encore publié.</>
      ) : (
        <>
          Tu n’es plus connecté : voici le site tel qu’il est en ligne.{' '}
          <a href="/admin" className="font-semibold underline">
            Me reconnecter
          </a>
        </>
      )}
    </p>
  )
}
