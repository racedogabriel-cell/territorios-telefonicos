import { useEffect, useId, useRef, useState } from 'react'
import { ESTADOS_GESTION, type PhoneNumber, type PhoneStatus } from '../types'
import { formatPhone, phoneStatusClass, phoneStatusLabel } from '../utils/formatPhone'

interface PhoneCardProps {
  phone: PhoneNumber
  index: number
  saving: boolean
  onStatusChange: (id: string, status: PhoneStatus) => void
}

function OptionLabel({ status }: { status: PhoneStatus }) {
  if (status === 'Atendió') {
    return (
      <>
        <strong>SI</strong> Atendió o &quot;msj en contestador&quot;
      </>
    )
  }
  if (status === 'No atendió') {
    return (
      <>
        <strong>NO</strong> Atendió (se reprogramará)
      </>
    )
  }
  return <>{phoneStatusLabel(status)}</>
}

export function PhoneCard({ phone, index, saving, onStatusChange }: PhoneCardProps) {
  const [abierto, setAbierto] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!abierto) return

    function cerrarSiAfuera(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setAbierto(false)
      }
    }

    function cerrarConEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setAbierto(false)
    }

    document.addEventListener('mousedown', cerrarSiAfuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('mousedown', cerrarSiAfuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abierto])

  return (
    <article className="phone-card" aria-busy={saving}>
      <div className="phone-card__top">
        <div className="phone-card__index">
          Número {index}
          {saving ? <span className="phone-card__saving">Guardando…</span> : null}
        </div>
        <p className="phone-card__number">{formatPhone(phone.number)}</p>
      </div>

      <div className="phone-card__select" ref={rootRef}>
        <button
          type="button"
          className={`phone-card__select-trigger phone-card__status--${phoneStatusClass(phone.status)}${abierto ? ' is-open' : ''}`}
          aria-haspopup="listbox"
          aria-expanded={abierto}
          aria-controls={listId}
          onClick={() => setAbierto((previo) => !previo)}
        >
          <span className="phone-card__select-value">
            <OptionLabel status={phone.status} />
          </span>
          <span className="phone-card__select-chevron" aria-hidden="true" />
        </button>

        {abierto ? (
          <ul
            id={listId}
            className="phone-card__select-list"
            role="listbox"
            aria-label={`Estado del número ${index}`}
          >
            {ESTADOS_GESTION.map((status) => {
              const activo = phone.status === status
              return (
                <li key={status} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={activo}
                    className={`phone-card__select-option phone-card__status--${phoneStatusClass(status)}${activo ? ' is-active' : ''}`}
                    onClick={() => {
                      setAbierto(false)
                      if (phone.status === status) return
                      onStatusChange(phone.id, status)
                    }}
                  >
                    <OptionLabel status={status} />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </article>
  )
}
