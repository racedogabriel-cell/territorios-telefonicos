import { useState } from 'react'
import { Button } from '../components/Button'
import { PhoneCard } from '../components/PhoneCard'
import { ProgressBar } from '../components/ProgressBar'
import { UserBadge } from '../components/UserBadge'
import type { GestionSession, PhoneStatus } from '../types'
import { countManaged } from '../utils/progress'

interface GestionPageProps {
  session: GestionSession
  savingIds: ReadonlySet<string>
  saveMessage: string
  saveError: string
  finishing: boolean
  onStatusChange: (id: string, status: PhoneStatus) => void
  onFinish: () => void
}

export function GestionPage({
  session,
  savingIds,
  saveMessage,
  saveError,
  finishing,
  onStatusChange,
  onFinish,
}: GestionPageProps) {
  const [confirmando, setConfirmando] = useState(false)
  const managed = countManaged(session.phones)
  const hayGuardados = savingIds.size > 0
  const ocupadoCierre = hayGuardados || finishing

  return (
    <main className="page-gestion">
      <header className="page-gestion__header">
        <h1 className="page-gestion__title">Gestión de números</h1>
        <UserBadge name={session.userName} />
        <ProgressBar current={managed} total={session.phones.length} />
        <p
          className={saveError ? 'save-status save-status--error' : 'save-status'}
          aria-live="polite"
        >
          {saveError || saveMessage}
        </p>
      </header>

      <ul className="phone-list">
        {session.phones.map((phone, index) => (
          <li key={phone.id}>
            <PhoneCard
              phone={phone}
              index={index + 1}
              saving={savingIds.has(phone.id)}
              onStatusChange={onStatusChange}
            />
          </li>
        ))}
      </ul>

      <footer className="page-gestion__footer">
        {confirmando ? (
          <div className="confirm-box">
            <p>¿Finalizar y liberar los números que sigan pendientes?</p>
            <Button variant="primary" disabled={ocupadoCierre} onClick={onFinish}>
              {finishing ? 'Finalizando…' : hayGuardados ? 'Guardando…' : 'Sí, finalizar'}
            </Button>
            <Button
              variant="secondary"
              disabled={finishing}
              onClick={() => setConfirmando(false)}
            >
              Volver
            </Button>
          </div>
        ) : (
          <Button variant="secondary" disabled={ocupadoCierre} onClick={() => setConfirmando(true)}>
            Finalizar gestión
          </Button>
        )}
      </footer>
    </main>
  )
}
