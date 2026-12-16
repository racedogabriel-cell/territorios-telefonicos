export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Listener = (evento: BeforeInstallPromptEvent | null) => void

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<Listener>()

function avisar() {
  for (const listener of listeners) listener(deferred)
}

export function capturarInstallPrompt() {
  if (typeof window === 'undefined') return

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as BeforeInstallPromptEvent
    avisar()
  })

  window.addEventListener('appinstalled', () => {
    deferred = null
    avisar()
  })
}

export function leerInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferred
}

export function limpiarInstallPrompt() {
  deferred = null
  avisar()
}

export function suscribirInstallPrompt(listener: Listener): () => void {
  listeners.add(listener)
  listener(deferred)
  return () => {
    listeners.delete(listener)
  }
}
