/** La vidéo ne se charge qu'au clic. Sans ce script, le lien ouvre le fichier. */
const lien = document.querySelector<HTMLAnchorElement>('a[data-video]')
lien?.addEventListener('click', (evenement) => {
  evenement.preventDefault()
  const video = document.createElement('video')
  video.src = lien.href
  video.controls = true
  video.playsInline = true
  video.className = lien.dataset.video!
  video.setAttribute('aria-label', lien.dataset.titre!)
  lien.replaceWith(video)
  video.focus()
  void video.play().catch(() => {})
})
