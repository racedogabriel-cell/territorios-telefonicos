export const ESTADOS_GESTION = [
  'Sin llamar',
  'Atendió',
  'No atendió',
  'No corresponde',
  'No llamar',
  'Revisita',
] as const

export type PhoneStatus = (typeof ESTADOS_GESTION)[number]

export interface PhoneNumber {
  id: string
  number: string
  status: PhoneStatus
}

export interface GestionSession {
  userName: string
  idSolicitud: string
  phones: PhoneNumber[]
}

export type AppScreen = 'cargando' | 'pin' | 'inicio' | 'gestion'

export interface TelefonoServidor {
  idTelefono: string
  telefono: string
  ultimoEstado: string
  ultimaAccion: string | null
  pendiente: boolean
}

export interface SolicitudServidor {
  idSolicitud: string
  nombreUsuario: string
  fechaSolicitud: string | null
  fechaVencimiento: string | null
  estadoSolicitud: string
  cantidadSolicitada: number
  cantidadAsignada: number
  fechaFinalizacion: string | null
}

export interface GestionServidor {
  activa: boolean
  motivo?: 'vencida' | null
  solicitud: SolicitudServidor | null
  telefonos: TelefonoServidor[]
  progreso: { gestionados: number; total: number }
}
