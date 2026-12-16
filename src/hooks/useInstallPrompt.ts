import { useCallback, useEffect, useState } from 'react'
import {
  limpiarInstallPrompt,
  leerInstallPrompt,
  suscribirInstallPrompt,
  type BeforeInstallPromptEvent,
} from '../utils/installPromptStore'

function esAppInstalada(): boolean {
  if (typeof window === 'undefined') return true
  const standalone = window.matchMedia('(display-mode: standalone)').matches
  const iosStandalone =
    'standalone' in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  return standalone || iosStandalone
}

function esIos(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

export function useInstallPrompt() {
  const [instalada, setInstalada] = useState(esAppInstalada)
  const [evento, setEvento] = useState<BeforeInstallPromptEvent | null>(leerInstallPrompt)
  const [instalando, setInstalando] = useState(false)

  useEffect(() => {
    function actualizarModo() {
      setInstalada(esAppInstalada())
    }

    function alInstalar() {
      setInstalada(true)
    }

    const cancelar = suscribirInstallPrompt(setEvento)
    window.addEventListener('appinstalled', alInstalar)
    const media = window.matchMedia('(display-mode: standalone)')
    media.addEventListener('change', actualizarModo)

    return () => {
      cancelar()
      window.removeEventListener('appinstalled', alInstalar)
      media.removeEventListener('change', actualizarModo)
    }
  }, [])

  const instalar = useCallback(async () => {
    if (!evento) return false
    setInstalando(true)
    try {
      await evento.prompt()
      const eleccion = await evento.userChoice
      limpiarInstallPrompt()
      if (eleccion.outcome === 'accepted') {
        setInstalada(true)
        return true
      }
      return false
    } finally {
      setInstalando(false)
    }
  }, [evento])

  return {
    instalada,
    puedeInstalar: Boolean(evento),
    esIos: esIos(),
    instalando,
    instalar,
  }
}
