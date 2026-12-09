import { t, translate } from './i18n.js'

translate()
const status = document.querySelector('#status')
const retry = document.querySelector('#retry')

async function openNorish() {
  retry.hidden = true
  status.textContent = t('starting')
  const deadline = performance.now() + 60_000

  // Keep the packaged page visible while the local server starts its bundled services.
  while (performance.now() < deadline) {
    try {
      const response = await fetch('/api/v1/health/ready', {
        cache: 'no-store',
        signal: AbortSignal.timeout(2_000),
      })
      if (response.ok) {
        location.replace('/')
        return
      }
    } catch {
      // The runtime cannot connect to the backend until its socket is listening.
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }

  status.textContent = t('startupTimeout')
  retry.hidden = false
}

retry.addEventListener('click', openNorish)
void openNorish()
