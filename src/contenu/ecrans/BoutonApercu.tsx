'use client'
import { Button, useLivePreviewContext } from '@payloadcms/ui'

/** Ouvre la page telle qu'elle sera une fois publiée. Payload ne montre qu'une icône, sans un mot. */
export function BoutonApercu() {
  const { previewURL } = useLivePreviewContext()
  if (!previewURL) return null
  return (
    <Button
      el="anchor"
      url={previewURL}
      newTab
      buttonStyle="secondary"
      size="medium"
      margin={false}
    >
      Aperçu
    </Button>
  )
}
