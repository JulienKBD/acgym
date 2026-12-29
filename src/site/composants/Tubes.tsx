import { heuresAllumees, type Ouverture } from '../../lib/ouverture'

/**
 * Les néons du plafond du club, un par heure de la journée, allumés quand c'est ouvert.
 * `src/navigateur/site.ts` allume en bronze celui de l'heure qu'il est. Un texte dit la même chose à
 * côté : les lecteurs d'écran ignorent le dessin.
 *
 * `suppressHydrationWarning` marque ce que ce script modifie. Sans lui, React, présent seulement en
 * `pnpm dev`, remettrait l'ancienne version et afficherait une erreur.
 */
export function Tubes({ ouverture, className = '' }: { ouverture: Ouverture; className?: string }) {
  const allumees = heuresAllumees(ouverture, new Date())
  const reperes = poserLesReperes(allumees)

  return (
    <div aria-hidden="true" data-tubes className={`tubes ${className}`}>
      {allumees.map((allumee, heure) => (
        <span key={heure} data-allume={allumee ? '' : undefined} suppressHydrationWarning>
          {reperes[heure] && <small>{reperes[heure]}</small>}
        </span>
      ))}
    </div>
  )
}

/** « 0h », l'ouverture, « midi » et « minuit », tant qu'ils ne se touchent pas. */
function poserLesReperes(allumees: boolean[]): Record<number, string> {
  const ouverture = allumees.indexOf(true)
  const reperes: Record<number, string> = { 23: 'minuit' }
  if (ouverture === -1 || Math.abs(ouverture - 12) > 2) reperes[12] = 'midi'
  if (ouverture === -1 || ouverture > 2) reperes[0] = '0h'
  if (ouverture > -1 && ouverture < 20) reperes[ouverture] = `${ouverture}h`
  return reperes
}
