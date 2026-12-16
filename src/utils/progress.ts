import type { PhoneNumber } from '../types'

/** Sin llamar sigue pendiente y no suma al progreso. */
export function countManaged(phones: PhoneNumber[]): number {
  return phones.filter((phone) => phone.status !== 'Sin llamar').length
}

export function progressPercent(phones: PhoneNumber[]): number {
  if (phones.length === 0) return 0
  return Math.round((countManaged(phones) / phones.length) * 100)
}
