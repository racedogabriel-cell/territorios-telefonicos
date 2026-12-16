import type { FormEvent } from 'react'
import { Button } from '../components/Button'
import { InstallPrompt } from '../components/InstallPrompt'

interface HomePageProps {
  userName: string
  onUserNameChange: (value: string) => void
  onRequestNumbers: () => void
  loading: boolean
  error: string
  aviso: string
}

export function HomePage({
  userName,
  onUserNameChange,
  onRequestNumbers,
  loading,
  error,
  aviso,
}: HomePageProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    onRequestNumbers()
  }

  return (
    <main className="page-home">
      <InstallPrompt />

      <header className="brand-block">
        <h1 className="brand-block__title">Territorios telefónicos</h1>
        <p className="brand-block__subtitle">
          Pedí un bloque de 10 números y registrá el resultado de cada llamada.
        </p>
      </header>

      <form className="home-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="user-name">
            Nombre del usuario
          </label>
          <p className="field__hint" id="user-name-hint">
            Se muestra en la gestión y queda en este dispositivo.
          </p>
          <input
            id="user-name"
            className="field__input"
            name="userName"
            type="text"
            autoComplete="name"
            enterKeyHint="go"
            placeholder="Ej.: María López"
            value={userName}
            disabled={loading}
            aria-describedby="user-name-hint"
            onChange={(event) => onUserNameChange(event.target.value)}
          />
        </div>

        {aviso ? <p className="notice">{aviso}</p> : null}
        {error ? <p className="home-form__error">{error}</p> : null}

        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? 'Solicitando…' : 'Solicitar 10 números'}
        </Button>
      </form>
    </main>
  )
}
