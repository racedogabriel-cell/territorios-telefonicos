import { ESTADOS_GESTION, type PhoneNumber, type PhoneStatus } from '../types'
import { formatPhone, phoneStatusClass, phoneStatusLabel } from '../utils/formatPhone'
import { Button } from './Button'

interface PhoneCardProps {
  phone: PhoneNumber
  index: number
  saving: boolean
  disabled: boolean
  onStatusChange: (id: string, status: PhoneStatus) => void
}

export function PhoneCard({ phone, index, saving, disabled, onStatusChange }: PhoneCardProps) {
  return (
    <article className="phone-card" aria-busy={saving}>
      <div className="phone-card__top">
        <div>
          <div className="phone-card__index">Número {index}</div>
          <p className="phone-card__number">{formatPhone(phone.number)}</p>
        </div>
        <span className={`phone-card__status phone-card__status--${phoneStatusClass(phone.status)}`}>
          {saving ? 'Guardando…' : phoneStatusLabel(phone.status)}
        </span>
      </div>

      <div className="phone-card__actions" role="group" aria-label="Cambiar estado">
        {ESTADOS_GESTION.map((status) => (
          <Button
            key={status}
            variant="ghost"
            className={phone.status === status ? 'is-active' : ''}
            aria-pressed={phone.status === status}
            disabled={disabled}
            onClick={() => {
              if (phone.status === status) return
              onStatusChange(phone.id, status)
            }}
          >
            {phoneStatusLabel(status)}
          </Button>
        ))}
      </div>
    </article>
  )
}
