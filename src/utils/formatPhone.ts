import type { PhoneStatus } from '../types'

/**
 * Formatea un número para lectura en pantalla.
 * Entrada esperada: dígitos (con o sin código de área).
 */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')

  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6)}`
  }

  if (digits.length === 11) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 8)}-${digits.slice(8)}`
  }

  return raw
}

const LABELS: Record<PhoneStatus, string> = {
  'Sin llamar': 'Sin llamar',
  Atendió: 'Atendió',
  'No atendió': 'No atendió',
  'No corresponde': 'No corresponde ❌ (Fin de llamada)',
  'No llamar': 'No volver a llamar ⚠',
  Revisita: 'Saque una revisita! 💙',
}

const CLASSES: Record<PhoneStatus, string> = {
  'Sin llamar': 'sin-llamar',
  Atendió: 'atendio',
  'No atendió': 'no-atendio',
  'No corresponde': 'no-corresponde',
  'No llamar': 'no-llamar',
  Revisita: 'revisita',
}

export function phoneStatusLabel(status: string): string {
  return LABELS[status as PhoneStatus] ?? status
}

export function phoneStatusClass(status: string): string {
  return CLASSES[status as PhoneStatus] ?? 'sin-llamar'
}
