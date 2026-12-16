import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ErrorApi,
  autorizarAcceso,
  consultarAcceso,
  finalizarGestion as finalizarEnServidor,
  guardarNombre,
  hayToken,
  leerNombreGuardado,
  obtenerGestionActiva,
  olvidarToken,
  registrarEstado,
  solicitarNumeros,
} from '../services/sheets'
import { esEstadoGestion } from '../services/sheets'
import type { AppScreen, GestionServidor, GestionSession, PhoneStatus } from '../types'

function mensajeDe(error: unknown): string {
  if (error instanceof ErrorApi) return error.message
  if (error instanceof Error && error.message) return error.message
  return 'No se pudo completar la operación.'
}

function aSesion(gestion: GestionServidor): GestionSession {
  return {
    userName: gestion.solicitud?.nombreUsuario ?? '',
    idSolicitud: gestion.solicitud?.idSolicitud ?? '',
    phones: gestion.telefonos.map((telefono) => ({
      id: telefono.idTelefono,
      number: telefono.telefono,
      status: esEstadoGestion(telefono.ultimoEstado) ? telefono.ultimoEstado : 'Sin llamar',
    })),
  }
}

export function useGestionSession() {
  const [screen, setScreen] = useState<AppScreen>('cargando')
  const [session, setSession] = useState<GestionSession | null>(null)
  const [userName, setUserName] = useState(leerNombreGuardado)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [loading, setLoading] = useState(false)
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(() => new Set())
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const [finishing, setFinishing] = useState(false)
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  )
  const [pinConfigurado, setPinConfigurado] = useState<boolean | null>(null)
  const ocupado = useRef(false)
  const pendientesRef = useRef(new Map<string, PhoneStatus>())
  const sessionRef = useRef(session)
  sessionRef.current = session

  const aplicarGestion = useCallback((gestion: GestionServidor) => {
    if (gestion.activa && gestion.solicitud) {
      setSession(aSesion(gestion))
      setScreen('gestion')
      setAviso('')
      return
    }
    setSession(null)
    setScreen('inicio')
    if (gestion.motivo === 'vencida') {
      setAviso('La gestión anterior venció. Los números quedaron liberados.')
    }
  }, [])

  const irAPin = useCallback((mensaje: string, configurado: boolean | null) => {
    olvidarToken()
    setSession(null)
    setError(mensaje)
    if (configurado !== null) setPinConfigurado(configurado)
    setScreen('pin')
  }, [])

  const revisarPin = useCallback(async () => {
    try {
      const acceso = await consultarAcceso()
      setPinConfigurado(acceso.pinConfigurado)
      if (!acceso.pinConfigurado) {
        setError('Falta configurar PINAcceso en la hoja Configuracion. El acceso está bloqueado.')
      }
    } catch (errorConsulta) {
      setError(mensajeDe(errorConsulta))
    }
  }, [])

  const recuperar = useCallback(async () => {
    setScreen('cargando')
    setError('')
    if (!hayToken()) {
      await revisarPin()
      setScreen('pin')
      return
    }
    try {
      aplicarGestion(await obtenerGestionActiva())
    } catch (errorCarga) {
      if (errorCarga instanceof ErrorApi && errorCarga.codigo === 'FALTA_PIN') {
        irAPin(errorCarga.message, false)
        return
      }
      if (errorCarga instanceof ErrorApi && errorCarga.codigo === 'NO_AUTORIZADO') {
        irAPin(errorCarga.message, null)
        return
      }
      setError(mensajeDe(errorCarga))
      setScreen('inicio')
    }
  }, [aplicarGestion, irAPin, revisarPin])

  useEffect(() => {
    let vivo = true
    recuperar().catch(() => {
      if (!vivo) return
    })
    return () => {
      vivo = false
    }
  }, [recuperar])

  useEffect(() => {
    function alCambiarConexion() {
      setOffline(navigator.onLine === false)
    }
    window.addEventListener('online', alCambiarConexion)
    window.addEventListener('offline', alCambiarConexion)
    return () => {
      window.removeEventListener('online', alCambiarConexion)
      window.removeEventListener('offline', alCambiarConexion)
    }
  }, [])

  const cambiarNombre = useCallback((valor: string) => {
    setUserName(valor)
    guardarNombre(valor)
    if (error) setError('')
  }, [error])

  const ingresarPin = useCallback(async (pin: string) => {
    if (ocupado.current) return
    ocupado.current = true
    setLoading(true)
    setError('')
    try {
      await autorizarAcceso(pin)
      aplicarGestion(await obtenerGestionActiva())
    } catch (errorPin) {
      if (errorPin instanceof ErrorApi && errorPin.codigo === 'FALTA_PIN') {
        setPinConfigurado(false)
      }
      setError(mensajeDe(errorPin))
      setScreen('pin')
    } finally {
      ocupado.current = false
      setLoading(false)
    }
  }, [aplicarGestion])

  const pedirNumeros = useCallback(async () => {
    const nombre = userName.trim()
    if (!nombre) {
      setError('Escribí tu nombre para continuar.')
      return
    }
    if (ocupado.current || screen === 'gestion') return
    ocupado.current = true
    setLoading(true)
    setError('')
    setAviso('')
    guardarNombre(nombre)
    try {
      const gestion = await solicitarNumeros(nombre)
      aplicarGestion(gestion)
    } catch (errorPedido) {
      if (errorPedido instanceof ErrorApi && errorPedido.codigo === 'SOLICITUD_ACTIVA') {
        try {
          aplicarGestion(await obtenerGestionActiva())
          return
        } catch (errorActiva) {
          setError(mensajeDe(errorActiva))
          return
        }
      }
      if (errorPedido instanceof ErrorApi && (errorPedido.codigo === 'NO_AUTORIZADO' || errorPedido.codigo === 'FALTA_PIN')) {
        irAPin(errorPedido.message, errorPedido.codigo === 'FALTA_PIN' ? false : null)
        return
      }
      setError(mensajeDe(errorPedido))
    } finally {
      ocupado.current = false
      setLoading(false)
    }
  }, [aplicarGestion, irAPin, screen, userName])

  const marcarGuardando = useCallback((id: string, activo: boolean) => {
    setSavingIds((previos) => {
      const siguiente = new Set(previos)
      if (activo) siguiente.add(id)
      else siguiente.delete(id)
      return siguiente
    })
  }, [])

  const cambiarEstado = useCallback(
    async (id: string, status: PhoneStatus) => {
      if (finishing) return
      const actual = sessionRef.current?.phones.find((phone) => phone.id === id)
      if (!actual || actual.status === status) return

      const estadoAnterior = actual.status
      pendientesRef.current.set(id, status)

      const aplicarEstado = (estado: PhoneStatus) => {
        setSession((previa) => {
          if (!previa) return previa
          const siguiente = {
            ...previa,
            phones: previa.phones.map((phone) =>
              phone.id === id ? { ...phone, status: estado } : phone,
            ),
          }
          sessionRef.current = siguiente
          return siguiente
        })
      }

      aplicarEstado(status)
      marcarGuardando(id, true)
      setSaveError('')
      setSaveMessage('Guardando…')

      try {
        const confirmado = await registrarEstado(id, status)
        if (pendientesRef.current.get(id) !== status) return
        if (confirmado.estadoNuevo !== status) {
          throw new ErrorApi('RESPUESTA_INVALIDA', 'El servidor no confirmó el estado.')
        }
        setSaveMessage('Guardado')
      } catch (errorEstado) {
        if (pendientesRef.current.get(id) !== status) return
        aplicarEstado(estadoAnterior)
        setSaveMessage('')
        setSaveError(mensajeDe(errorEstado) + ' Podés reintentar.')
        if (
          errorEstado instanceof ErrorApi &&
          (errorEstado.codigo === 'NO_AUTORIZADO' || errorEstado.codigo === 'FALTA_PIN')
        ) {
          irAPin(errorEstado.message, errorEstado.codigo === 'FALTA_PIN' ? false : null)
        }
      } finally {
        if (pendientesRef.current.get(id) === status) {
          pendientesRef.current.delete(id)
          marcarGuardando(id, false)
        }
      }
    },
    [finishing, irAPin, marcarGuardando],
  )

  const finalizar = useCallback(async () => {
    if (ocupado.current || finishing || pendientesRef.current.size > 0) return
    ocupado.current = true
    setFinishing(true)
    setSaveError('')
    try {
      await finalizarEnServidor()
      setSession(null)
      setSaveMessage('')
      setAviso('Gestión finalizada. Los números quedaron liberados.')
      setScreen('inicio')
    } catch (errorCierre) {
      setSaveError(mensajeDe(errorCierre) + ' Podés reintentar.')
      if (
        errorCierre instanceof ErrorApi &&
        (errorCierre.codigo === 'NO_AUTORIZADO' || errorCierre.codigo === 'FALTA_PIN')
      ) {
        irAPin(errorCierre.message, errorCierre.codigo === 'FALTA_PIN' ? false : null)
      }
    } finally {
      ocupado.current = false
      setFinishing(false)
    }
  }, [finishing, irAPin])

  return {
    screen,
    session,
    userName,
    error,
    aviso,
    loading,
    savingIds,
    saveMessage,
    saveError,
    finishing,
    offline,
    pinConfigurado,
    cambiarNombre,
    ingresarPin,
    pedirNumeros,
    cambiarEstado,
    finalizar,
    reintentar: recuperar,
  }
}
