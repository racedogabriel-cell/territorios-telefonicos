import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createContext, runInContext } from 'node:vm'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..')
const files = [
  'Config.gs',
  'Utilidades.gs',
  'Elegibilidad.gs',
  'Servicios.gs',
  'Autorizacion.gs',
  'RepositorioSheets.gs',
  'Api.gs',
  'Pruebas.gs',
]

const context = createContext({ console })
for (const file of files) {
  const code = readFileSync(join(dir, file), 'utf8')
  runInContext(code, context, { filename: file })
}

test('funciones públicas del backend', () => {
  for (const nombre of [
    'inicializarSistema',
    'solicitarNumeros',
    'registrarEstado',
    'finalizarGestion',
    'obtenerGestionActiva',
    'limpiarReservasVencidas',
    'autorizarAcceso',
    'consultarAcceso',
  ]) {
    assert.equal(typeof context[nombre], 'function', nombre)
  }
})

test('lógica de rotación, reservas e historial', () => {
  const informe = context.TT.ejecutarPruebasLogica()
  const fallos = informe.resultados.filter((r) => !r.ok)
  assert.equal(
    informe.ok,
    true,
    fallos.map((r) => `${r.nombre} — ${r.detalle}`).join('\n'),
  )
  assert.ok(informe.total >= 30, `se esperaban al menos 30 pruebas y hubo ${informe.total}`)
})
