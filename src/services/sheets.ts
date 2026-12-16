import {
  ESTADOS_GESTION,
  type GestionServidor,
  type PhoneStatus,
  type TelefonoServidor,
} from '../types'

/**
 * URL de la Web App publicada.
 * El PIN no está en el frontend: lo valida el servidor.
 */
export const URL_BACKEND =
  'https://script.google.com/macros/s/AKfycbyoufee7qJ93vKpjSckXfYWGMjp5QI7JN-mUdxhkjEhvGbCOjb-ZL8VCeN_sJQwfSlX/exec'

const CLAVE_DISPOSITIVO = 'tt.deviceId'
const CLAVE_TOKEN = 'tt.authToken'
const CLAVE_NOMBRE = 'tt.userName'

export class ErrorApi extends Error {
  codigo: string

  constructor(codigo: string, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.codigo = codigo
  }
}

export function obtenerIdDispositivo(): string {
  const guardado = localStorage.getItem(CLAVE_DISPOSITIVO)
  if (guardado && /^[A-Za-z0-9_-]{8,128}$/.test(guardado)) return guardado
  const nuevo =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `dev-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  localStorage.setItem(CLAVE_DISPOSITIVO, nuevo)
  return nuevo
}

export function leerNombreGuardado(): string {
  return localStorage.getItem(CLAVE_NOMBRE) ?? ''
}

export function guardarNombre(nombre: string) {
  localStorage.setItem(CLAVE_NOMBRE, nombre)
}

export function hayToken(): boolean {
  const token = localStorage.getItem(CLAVE_TOKEN)
  return !!token && /^[A-Za-z0-9_-]{32,128}$/.test(token)
}

export function olvidarToken() {
  localStorage.removeItem(CLAVE_TOKEN)
}

function leerToken(): string {
  const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
    throw new ErrorApi('NO_AUTORIZADO', 'Tenés que ingresar el PIN para continuar.')
  }
  return token
}

let cadena: Promise<void> = Promise.resolve()

function encolar<T>(tarea: () => Promise<T>): Promise<T> {
  const resultado = cadena.then(tarea, tarea)
  cadena = resultado.then(
    () => undefined,
    () => undefined,
  )
  return resultado
}

function mensajeAmigable(codigo: string, mensaje: string): string {
  if (mensaje === 'Acción no reconocida.') {
    return 'Hay que publicar una implementación nueva de la Web App para usar el PIN.'
  }
  if (codigo === 'SIN_CONEXION') return 'No hay conexión. No se guardó ningún cambio.'
  return mensaje || 'No se pudo completar la operación.'
}

async function postear(cuerpo: Record<string, unknown>): Promise<unknown> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ErrorApi('SIN_CONEXION', mensajeAmigable('SIN_CONEXION', ''))
  }

  let response: Response
  try {
    response = await fetch(URL_BACKEND, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorApi('SIN_CONEXION', mensajeAmigable('SIN_CONEXION', ''))
  }

  const texto = await response.text()
  if (!texto || texto.trim().startsWith('<')) {
    throw new ErrorApi(
      'RESPUESTA_INVALIDA',
      'El servidor no devolvió datos válidos. Revisá la conexión.',
    )
  }

  let json: unknown
  try {
    json = JSON.parse(texto)
  } catch {
    throw new ErrorApi('RESPUESTA_INVALIDA', 'El servidor no devolvió datos válidos.')
  }

  if (!json || typeof json !== 'object' || typeof (json as { ok?: unknown }).ok !== 'boolean') {
    throw new ErrorApi('RESPUESTA_INVALIDA', 'La respuesta del servidor no tiene el formato esperado.')
  }

  const respuesta = json as { ok: boolean; error?: string; mensaje?: string; data?: unknown }
  if (!respuesta.ok) {
    const codigo = respuesta.error || 'INTERNO'
    throw new ErrorApi(codigo, mensajeAmigable(codigo, respuesta.mensaje || ''))
  }
  return respuesta.data
}

function esTelefono(valor: unknown): valor is TelefonoServidor {
  if (!valor || typeof valor !== 'object') return false
  const tel = valor as TelefonoServidor
  return typeof tel.idTelefono === 'string' && typeof tel.telefono === 'string'
}

function esGestion(valor: unknown): valor is GestionServidor {
  if (!valor || typeof valor !== 'object') return false
  const gestion = valor as GestionServidor
  return typeof gestion.activa === 'boolean' && Array.isArray(gestion.telefonos) && gestion.telefonos.every(esTelefono)
}

export function consultarAcceso() {
  return encolar(async () => {
    const data = await postear({ accion: 'consultarAcceso' })
    if (!data || typeof data !== 'object' || typeof (data as { pinConfigurado?: unknown }).pinConfigurado !== 'boolean') {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'No se pudo saber si el PIN está configurado.')
    }
    return { pinConfigurado: (data as { pinConfigurado: boolean }).pinConfigurado }
  })
}

export function autorizarAcceso(pin: string) {
  return encolar(async () => {
    const data = await postear({
      accion: 'autorizarAcceso',
      idDispositivo: obtenerIdDispositivo(),
      pin,
    })
    const token = data && typeof data === 'object' ? (data as { token?: unknown }).token : undefined
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'El servidor no entregó una autorización válida.')
    }
    localStorage.setItem(CLAVE_TOKEN, token)
    return token
  })
}

export function obtenerGestionActiva() {
  return encolar(async () => {
    const data = await postear({
      accion: 'obtenerGestionActiva',
      idDispositivo: obtenerIdDispositivo(),
      token: leerToken(),
    })
    if (!esGestion(data)) {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'No se pudo leer la gestión activa.')
    }
    return data
  })
}

export function solicitarNumeros(nombreUsuario: string) {
  return encolar(async () => {
    const data = await postear({
      accion: 'solicitarNumeros',
      idDispositivo: obtenerIdDispositivo(),
      nombreUsuario,
      token: leerToken(),
    })
    if (!esGestion(data) || !data.activa || data.telefonos.length !== 10) {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'El servidor no entregó los 10 números.')
    }
    return data
  })
}

export function registrarEstado(idTelefono: string, estado: PhoneStatus) {
  return encolar(async () => {
    const data = await postear({
      accion: 'registrarEstado',
      idDispositivo: obtenerIdDispositivo(),
      idTelefono,
      estado,
      token: leerToken(),
    })
    if (!data || typeof data !== 'object') {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'No se pudo confirmar el cambio.')
    }
    const confirmado = (data as { estadoNuevo?: unknown }).estadoNuevo
    if (confirmado !== estado) {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'El servidor no confirmó el estado.')
    }
    return data as { estadoNuevo: PhoneStatus; pendiente: boolean }
  })
}

export function finalizarGestion() {
  return encolar(async () => {
    const data = await postear({
      accion: 'finalizarGestion',
      idDispositivo: obtenerIdDispositivo(),
      token: leerToken(),
    })
    if (!data || typeof data !== 'object' || (data as { estadoSolicitud?: unknown }).estadoSolicitud !== 'Finalizada') {
      throw new ErrorApi('RESPUESTA_INVALIDA', 'El servidor no confirmó el cierre.')
    }
    return data as { estadoSolicitud: 'Finalizada'; telefonosLiberados: number }
  })
}

export function esEstadoGestion(valor: string): valor is PhoneStatus {
  return (ESTADOS_GESTION as readonly string[]).includes(valor)
}
