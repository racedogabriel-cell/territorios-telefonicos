import { GestionPage } from './pages/GestionPage'
import { HomePage } from './pages/HomePage'
import { PinPage } from './pages/PinPage'
import { useGestionSession } from './hooks/useGestionSession'

export default function App() {
  const app = useGestionSession()

  return (
    <div className="app-shell">
      {app.offline ? (
        <p className="notice notice--warn" role="status">
          Sin conexión. Los cambios no se guardan.
        </p>
      ) : null}

      {app.screen === 'cargando' ? (
        <main className="page-home">
          <p className="loading-copy">Cargando…</p>
          {app.error ? <p className="home-form__error">{app.error}</p> : null}
        </main>
      ) : null}

      {app.screen === 'pin' ? (
        <PinPage
          onSubmit={(pin) => {
            void app.ingresarPin(pin)
          }}
          loading={app.loading}
          error={app.error}
          pinConfigurado={app.pinConfigurado}
        />
      ) : null}

      {app.screen === 'inicio' ? (
        <HomePage
          userName={app.userName}
          onUserNameChange={app.cambiarNombre}
          onRequestNumbers={() => {
            void app.pedirNumeros()
          }}
          loading={app.loading}
          error={app.error}
          aviso={app.aviso}
        />
      ) : null}

      {app.screen === 'gestion' && app.session ? (
        <GestionPage
          session={app.session}
          savingIds={app.savingIds}
          saveMessage={app.saveMessage}
          saveError={app.saveError}
          finishing={app.finishing}
          onStatusChange={(id, status) => {
            void app.cambiarEstado(id, status)
          }}
          onFinish={() => {
            void app.finalizar()
          }}
        />
      ) : null}
    </div>
  )
}
