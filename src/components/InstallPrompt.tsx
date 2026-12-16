import { useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { Button } from './Button'

export function InstallPrompt() {
  const { instalada, puedeInstalar, esIos, instalando, instalar } = useInstallPrompt()
  const [oculto, setOculto] = useState(false)

  if (instalada || oculto) return null

  return (
    <aside className="install-prompt" role="dialog" aria-labelledby="install-prompt-title">
      <div className="install-prompt__body">
        <p id="install-prompt-title" className="install-prompt__title">
          Instalá la app
        </p>
        <p className="install-prompt__text">
          {esIos && !puedeInstalar
            ? 'En Safari tocá Compartir y después “Agregar a pantalla de inicio”.'
            : 'Queda en tu pantalla de inicio y se abre más rápido.'}
        </p>
      </div>

      <div className="install-prompt__actions">
        {puedeInstalar ? (
          <Button
            variant="primary"
            disabled={instalando}
            onClick={() => {
              void instalar()
            }}
          >
            {instalando ? 'Instalando…' : 'Instalar'}
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => setOculto(true)}>
          Ahora no
        </Button>
      </div>
    </aside>
  )
}
