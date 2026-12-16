import { useState, type FormEvent } from 'react'
import { Button } from '../components/Button'

interface PinPageProps {
  onSubmit: (pin: string) => void
  loading: boolean
  error: string
  pinConfigurado: boolean | null
}

export function PinPage({ onSubmit, loading, error, pinConfigurado }: PinPageProps) {
  const [pin, setPin] = useState('')
  const bloqueado = pinConfigurado === false

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (bloqueado || loading) return
    onSubmit(pin)
  }

  return (
    <main className="page-home">
      <header className="brand-block">
        <h1 className="brand-block__title">Territorios telefónicos</h1>
        <p className="brand-block__subtitle">Ingresá el PIN para usar este dispositivo.</p>
      </header>

      <form className="home-form" onSubmit={handleSubmit} autoComplete="off" noValidate>
        <div className="field">
          <label className="field__label" htmlFor="pin-acceso">
            PIN de acceso
          </label>
          <p className="field__hint" id="pin-hint">
            Lo define quien administra la hoja. No queda guardado en el teléfono.
          </p>
          <input
            id="pin-acceso"
            className="field__input"
            name="access-code"
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-1p-ignore="true"
            data-lpignore="true"
            data-form-type="other"
            enterKeyHint="go"
            value={pin}
            disabled={bloqueado || loading}
            aria-describedby="pin-hint"
            onChange={(event) => setPin(event.target.value)}
          />
        </div>

        {error ? <p className="home-form__error">{error}</p> : null}

        <Button type="submit" variant="primary" disabled={bloqueado || loading || pin.trim().length < 4}>
          {loading ? 'Comprobando…' : 'Entrar'}
        </Button>
      </form>
    </main>
  )
}
