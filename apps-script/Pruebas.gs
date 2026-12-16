/**
 * Pruebas de lógica, ejecutables sin Google, y diagnóstico de hojas en Apps Script.
 * El diagnóstico crea una hoja temporal con números TEST-. No toca la hoja real.
 */
var TT = TT || {};

function ejecutarPruebasLogica() {
  return TT.ejecutarPruebasLogica();
}

TT.ejecutarPruebasLogica = function () {
  var pruebas = TT.definirPruebasLogica_();
  var resultados = [];
  for (var i = 0; i < pruebas.length; i++) {
    try {
      pruebas[i].fn();
      resultados.push({ nombre: pruebas[i].nombre, ok: true });
    } catch (e) {
      resultados.push({
        nombre: pruebas[i].nombre,
        ok: false,
        detalle: e && e.message ? e.message : String(e),
      });
    }
  }
  var fallas = 0;
  for (var j = 0; j < resultados.length; j++) if (!resultados[j].ok) fallas += 1;
  return { ok: fallas === 0, total: resultados.length, fallas: fallas, resultados: resultados };
};

TT.definirPruebasLogica_ = function () {
  var AHORA = new Date('2026-06-15T15:00:00.000Z');
  var DEV_A = 'device-aaa';
  var DEV_B = 'device-bbb';

  function debe(cond, msg) {
    if (!cond) throw new Error(msg || 'Falló la comprobación');
  }
  function igual(actual, esperado, msg) {
    if (actual !== esperado) {
      throw new Error((msg || 'Valor distinto') + '. Esperado: ' + esperado + '. Actual: ' + actual);
    }
  }
  function dias(n, ajuste) {
    return new Date(AHORA.getTime() - n * TT.MS_DIA + (ajuste || 0));
  }
  function mezclar(base, extra) {
    var o = {};
    Object.keys(base).forEach(function (k) {
      o[k] = base[k];
    });
    Object.keys(extra || {}).forEach(function (k) {
      o[k] = extra[k];
    });
    return o;
  }
  function tel(extra) {
    return mezclar(
      {
        fila: 2,
        idTelefono: 'TEL-001',
        telefono: 'TEST-0001',
        fechaAlta: new Date('2020-01-01T00:00:00.000Z'),
        ultimaAccion: null,
        ultimoEstado: '',
        idSolicitudActiva: '',
        idDispositivoReserva: '',
        fechaVencimientoReserva: null,
        estadoReserva: 'Libre',
      },
      extra,
    );
  }
  function lote(cantidad) {
    var lista = [];
    for (var i = 0; i < cantidad; i++) {
      lista.push(
        tel({
          fila: i + 2,
          idTelefono: 'TEL-' + String(i + 1).padStart(3, '0'),
          telefono: 'TEST-' + String(i + 1).padStart(4, '0'),
          fechaAlta: new Date(Date.UTC(2020, 0, 1 + i)),
        }),
      );
    }
    return lista;
  }
  function estadoDe(telefonos, historial, configExtra) {
    var config = {
      CantidadPorSolicitud: 10,
      DuracionReservaMinutos: 180,
      ExclusionNoCorrespondeDias: 360,
      ExclusionNoLlamarDias: 360,
      ExclusionAtendioDias: 90,
      ExclusionRevisitaDias: 180,
    };
    Object.keys(configExtra || {}).forEach(function (k) {
      config[k] = configExtra[k];
    });
    return { config: config, telefonos: telefonos || [], solicitudes: [], historial: historial || [] };
  }
  function generador() {
    return TT.crearGeneradorSecuencial_();
  }
  function hashPrueba(texto) {
    var n = 2166136261;
    for (var i = 0; i < texto.length; i++) {
      n ^= texto.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    return 'hash' + (n >>> 0).toString(16);
  }
  var tokenN = 0;
  function tokenPrueba() {
    tokenN += 1;
    return 'tokenprueba' + String(tokenN).padStart(24, '0');
  }
  function pedir(estado, dispositivo, nombre, ahora, extra) {
    extra = extra || {};
    return TT.solicitarNumerosEnEstado(estado, {
      idDispositivo: dispositivo,
      nombreUsuario: nombre || 'Ana Pérez',
      ahora: ahora || AHORA,
      generarId: extra.generarId || generador(),
      fechaVencimiento: extra.fechaVencimiento,
    });
  }
  function ids(lista) {
    return lista
      .map(function (t) {
        return t.idTelefono;
      })
      .join(',');
  }
  function historialDe(idTel, estadoNuevo, fecha) {
    return {
      idRegistro: 'REG-' + idTel,
      idTelefono: idTel,
      telefono: 'TEST',
      idSolicitud: 'SOL-H',
      idDispositivo: DEV_A,
      nombreUsuario: 'Hist',
      estadoAnterior: '',
      estadoNuevo: estadoNuevo,
      fechaHora: fecha,
    };
  }
  function modeloVacio() {
    return {
      hojas: {
        Telefonos: null,
        Solicitudes: null,
        Historial: null,
        Configuracion: null,
        Autorizaciones: null,
      },
      config: {},
    };
  }

  return [
    {
      nombre: 'La inicialización crea las hojas y las claves, incluido el PIN vacío',
      fn: function () {
        var plan = TT.planificarInicializacion(modeloVacio());
        igual(plan.crearHojas.length, 5, 'hojas');
        igual(plan.crearHojas[0].nombre, 'Telefonos');
        igual(plan.crearHojas[0].encabezados.join('|'), TT.COLUMNAS_TELEFONOS.join('|'));
        igual(plan.crearHojas[1].encabezados.join('|'), TT.COLUMNAS_SOLICITUDES.join('|'));
        igual(plan.crearHojas[2].encabezados.join('|'), TT.COLUMNAS_HISTORIAL.join('|'));
        igual(plan.crearHojas[3].encabezados.join('|'), TT.COLUMNAS_CONFIGURACION.join('|'));
        igual(plan.crearHojas[4].nombre, 'Autorizaciones');
        igual(plan.insertarConfig.length, 7, 'config');
        igual(plan.insertarConfig[0].clave, 'CantidadPorSolicitud');
        igual(plan.insertarConfig[0].valor, 10);
        igual(plan.insertarConfig[1].valor, 180);
        var pin = plan.insertarConfig.filter(function (c) {
          return c.clave === 'PINAcceso';
        })[0];
        igual(pin.valor, '');
        debe(JSON.stringify(plan).indexOf('TEST-') === -1, 'El plan no debe inventar teléfonos');
      },
    },
    {
      nombre: 'La inicialización no duplica encabezados ni configuración',
      fn: function () {
        var modelo = {
          hojas: {
            Telefonos: { encabezados: TT.COLUMNAS_TELEFONOS.slice() },
            Solicitudes: { encabezados: TT.COLUMNAS_SOLICITUDES.slice() },
            Historial: { encabezados: TT.COLUMNAS_HISTORIAL.slice() },
            Configuracion: { encabezados: TT.COLUMNAS_CONFIGURACION.slice() },
            Autorizaciones: { encabezados: TT.COLUMNAS_AUTORIZACIONES.slice() },
          },
          config: {
            PINAcceso: 'se-conserva',
            CantidadPorSolicitud: 7,
            DuracionReservaMinutos: 180,
            ExclusionNoCorrespondeDias: 360,
            ExclusionNoLlamarDias: 360,
            ExclusionAtendioDias: 90,
            ExclusionRevisitaDias: 180,
          },
        };
        var plan = TT.planificarInicializacion(modelo);
        igual(plan.crearHojas.length, 0);
        igual(plan.completarEncabezados.length, 0);
        igual(plan.insertarConfig.length, 0);
        igual(modelo.config.CantidadPorSolicitud, 7, 'no pisa un valor existente');
      },
    },
    {
      nombre: 'La inicialización solo agrega columnas faltantes',
      fn: function () {
        var modelo = modeloVacio();
        modelo.hojas.Telefonos = { encabezados: ['IdTelefono', 'Telefono', 'Notas'] };
        modelo.hojas.Solicitudes = { encabezados: [] };
        modelo.hojas.Historial = { encabezados: TT.COLUMNAS_HISTORIAL.slice().reverse() };
        modelo.hojas.Configuracion = { encabezados: ['Clave', 'Valor'] };
        modelo.hojas.Autorizaciones = { encabezados: TT.COLUMNAS_AUTORIZACIONES.slice() };
        modelo.config = { CantidadPorSolicitud: 10 };
        var plan = TT.planificarInicializacion(modelo);
        igual(plan.crearHojas.length, 0);
        var telPlan = plan.completarEncabezados.filter(function (h) {
          return h.nombre === 'Telefonos';
        })[0];
        igual(telPlan.modo, 'agregar');
        igual(telPlan.desdeColumna, 4);
        debe(telPlan.encabezados.indexOf('EstadoReserva') !== -1);
        debe(telPlan.encabezados.indexOf('Telefono') === -1, 'no reescribe Telefono');
        var solPlan = plan.completarEncabezados.filter(function (h) {
          return h.nombre === 'Solicitudes';
        })[0];
        igual(solPlan.modo, 'reemplazarFila1');
        var hist = plan.completarEncabezados.filter(function (h) {
          return h.nombre === 'Historial';
        });
        igual(hist.length, 0, 'no reordena encabezados completos');
        debe(
          plan.insertarConfig.some(function (c) {
            return c.clave === 'DuracionReservaMinutos';
          }),
        );
        debe(
          !plan.insertarConfig.some(function (c) {
            return c.clave === 'CantidadPorSolicitud';
          }),
        );
      },
    },
    {
      nombre: 'El mapeo de un teléfono conserva número y fechas',
      fn: function () {
        var fecha = new Date('2026-01-02T03:04:05.000Z');
        var fila = TT.objetoAFila(TT.MAPA_TELEFONO, TT.COLUMNAS_TELEFONOS, {
          idTelefono: 'TEL-1',
          telefono: 'TEST-0001',
          fechaAlta: fecha,
          ultimaAccion: null,
          ultimoEstado: 'Sin llamar',
          idSolicitudActiva: '',
          idDispositivoReserva: '',
          fechaVencimientoReserva: null,
          estadoReserva: 'Libre',
        });
        var obj = TT.filaAObjeto(TT.MAPA_TELEFONO, TT.COLUMNAS_TELEFONOS, fila, 8);
        igual(obj.fila, 8);
        igual(obj.telefono, 'TEST-0001');
        igual(obj.fechaAlta.getTime(), fecha.getTime());
        igual(obj.ultimaAccion, null);
        igual(obj.ultimoEstado, 'Sin llamar');
        igual(obj.estadoReserva, 'Libre');
      },
    },
    {
      nombre: 'No se inventan teléfonos si no hay números',
      fn: function () {
        var estado = estadoDe([]);
        var res = pedir(estado, DEV_A);
        igual(res.ok, false);
        igual(res.error, 'INSUFICIENTES');
        igual(estado.telefonos.length, 0);
        igual(estado.solicitudes.length, 0);
        igual(estado.historial.length, 0);
      },
    },
    {
      nombre: 'Se asignan identificadores a los números pegados',
      fn: function () {
        var estado = estadoDe([tel({ idTelefono: '', telefono: 'TEST-0001', fechaAlta: null })]);
        var res = pedir(estado, DEV_A);
        igual(res.ok, false);
        igual(res.error, 'INSUFICIENTES');
        igual(estado.telefonos.length, 1);
        debe(estado.telefonos[0].idTelefono.indexOf('TEL-') === 0, estado.telefonos[0].idTelefono);
        igual(estado.telefonos[0].estadoReserva, 'Libre');
        igual(estado.telefonos[0].fechaAlta.getTime(), AHORA.getTime());
        igual(estado.solicitudes.length, 0);
        igual(res.persistir, true);
      },
    },
    {
      nombre: 'Atendió dentro de los 90 días excluye',
      fn: function () {
        var telefono = tel({ idTelefono: 'TEL-A', telefono: 'TEST-0001' });
        var estado = estadoDe([telefono], [historialDe('TEL-A', 'Atendió', dias(10))]);
        igual(TT.seleccionarElegibles(estado.telefonos, estado.historial, estado.config, AHORA).length, 0);
      },
    },
    {
      nombre: 'Atendió exactamente a los 90 días no excluye',
      fn: function () {
        var justo = tel({ idTelefono: 'TEL-A', telefono: 'TEST-0001' });
        var dentro = tel({ idTelefono: 'TEL-B', telefono: 'TEST-0002', fila: 3 });
        var historial = [
          historialDe('TEL-A', 'Atendió', dias(90)),
          historialDe('TEL-B', 'Atendió', dias(90, 1000)),
        ];
        var elegidos = TT.seleccionarElegibles([justo, dentro], historial, estadoDe([]).config, AHORA);
        igual(ids(elegidos), 'TEL-A');
      },
    },
    {
      nombre: 'Revisita dentro de los 180 días excluye y a los 180 exactos no',
      fn: function () {
        var justo = tel({ idTelefono: 'TEL-A', telefono: 'TEST-0001' });
        var dentro = tel({ idTelefono: 'TEL-B', telefono: 'TEST-0002', fila: 3 });
        var historial = [
          historialDe('TEL-A', 'Revisita', dias(180)),
          historialDe('TEL-B', 'Revisita', dias(10)),
        ];
        var elegidos = TT.seleccionarElegibles([justo, dentro], historial, estadoDe([]).config, AHORA);
        igual(ids(elegidos), 'TEL-A');
      },
    },
    {
      nombre: 'No corresponde dentro de los 360 días excluye y a los 360 exactos no',
      fn: function () {
        var justo = tel({ idTelefono: 'TEL-A', telefono: 'TEST-0001' });
        var dentro = tel({ idTelefono: 'TEL-B', telefono: 'TEST-0002', fila: 3 });
        var historial = [
          historialDe('TEL-A', 'No corresponde', dias(360)),
          historialDe('TEL-B', 'No corresponde', dias(30)),
        ];
        var elegidos = TT.seleccionarElegibles([justo, dentro], historial, estadoDe([]).config, AHORA);
        igual(ids(elegidos), 'TEL-A');
      },
    },
    {
      nombre: 'No llamar dentro de los 360 días excluye',
      fn: function () {
        var telefono = tel({ idTelefono: 'TEL-A' });
        var elegidos = TT.seleccionarElegibles(
          [telefono],
          [historialDe('TEL-A', 'No llamar', dias(10))],
          estadoDe([]).config,
          AHORA,
        );
        igual(elegidos.length, 0);
      },
    },
    {
      nombre: 'No atendió no excluye',
      fn: function () {
        var telefono = tel({
          idTelefono: 'TEL-A',
          ultimaAccion: dias(1),
          ultimoEstado: 'No atendió',
        });
        var elegidos = TT.seleccionarElegibles(
          [telefono],
          [historialDe('TEL-A', 'No atendió', dias(1))],
          estadoDe([]).config,
          AHORA,
        );
        igual(ids(elegidos), 'TEL-A');
      },
    },
    {
      nombre: 'Sin llamar no excluye',
      fn: function () {
        var telefono = tel({
          idTelefono: 'TEL-A',
          ultimaAccion: dias(1),
          ultimoEstado: 'Sin llamar',
        });
        var elegidos = TT.seleccionarElegibles(
          [telefono],
          [historialDe('TEL-A', 'Sin llamar', dias(1))],
          estadoDe([]).config,
          AHORA,
        );
        igual(ids(elegidos), 'TEL-A');
      },
    },
    {
      nombre: 'Las exclusiones se evalúan de forma independiente',
      fn: function () {
        var excluido = tel({ idTelefono: 'TEL-A', telefono: 'TEST-0001', ultimaAccion: dias(5) });
        var habilitado = tel({ idTelefono: 'TEL-B', telefono: 'TEST-0002', fila: 3, ultimaAccion: dias(1) });
        var historial = [
          historialDe('TEL-A', 'Atendió', dias(100)),
          historialDe('TEL-A', 'No corresponde', dias(5)),
          historialDe('TEL-B', 'Atendió', dias(100)),
          historialDe('TEL-B', 'No atendió', dias(1)),
          historialDe('TEL-B', 'Revisita', dias(200)),
        ];
        var elegidos = TT.seleccionarElegibles([excluido, habilitado], historial, estadoDe([]).config, AHORA);
        igual(ids(elegidos), 'TEL-B');
      },
    },
    {
      nombre: 'La ventana de exclusión sale de la configuración',
      fn: function () {
        var telefono = tel({ idTelefono: 'TEL-A' });
        var historial = [historialDe('TEL-A', 'Atendió', dias(2))];
        var estrecha = TT.seleccionarElegibles([telefono], historial, { ExclusionAtendioDias: 1 }, AHORA);
        igual(ids(estrecha), 'TEL-A');
        var normal = TT.seleccionarElegibles([telefono], historial, {}, AHORA);
        igual(normal.length, 0);
      },
    },
    {
      nombre: 'La prioridad pone primero a quien no tiene acciones y después al más antiguo',
      fn: function () {
        function conAccion(id, fila, telefono, iso) {
          return tel({
            idTelefono: id,
            fila: fila,
            telefono: telefono,
            fechaAlta: new Date('2019-01-01T00:00:00.000Z'),
            ultimaAccion: new Date(iso),
          });
        }
        var telefonos = [
          tel({
            idTelefono: 'T-sin-nuevo',
            fila: 2,
            telefono: 'TEST-1002',
            fechaAlta: new Date('2024-01-01T00:00:00.000Z'),
            ultimaAccion: null,
          }),
          tel({
            idTelefono: 'T-sin-viejo',
            fila: 3,
            telefono: 'TEST-1001',
            fechaAlta: new Date('2020-01-01T00:00:00.000Z'),
            ultimaAccion: null,
          }),
          conAccion('T-2021', 4, 'TEST-2001', '2021-01-01T00:00:00.000Z'),
          conAccion('T-2024', 5, 'TEST-2002', '2024-01-01T00:00:00.000Z'),
          conAccion('T-2024b', 6, 'TEST-2003', '2024-06-01T00:00:00.000Z'),
          conAccion('T-2025', 7, 'TEST-2004', '2025-01-01T00:00:00.000Z'),
          conAccion('T-2025b', 8, 'TEST-2005', '2025-06-01T00:00:00.000Z'),
          conAccion('T-2026', 9, 'TEST-2006', '2026-01-01T00:00:00.000Z'),
          conAccion('T-2026b', 10, 'TEST-2007', '2026-03-01T00:00:00.000Z'),
          conAccion('T-2026c', 11, 'TEST-2008', '2026-04-01T00:00:00.000Z'),
          conAccion('T-2026d', 12, 'TEST-2009', '2026-05-01T00:00:00.000Z'),
          tel({
            idTelefono: 'T-sinllamar',
            fila: 13,
            telefono: 'TEST-3001',
            ultimaAccion: new Date('2026-06-13T00:00:00.000Z'),
            ultimoEstado: 'Sin llamar',
          }),
          tel({
            idTelefono: 'T-noatendio',
            fila: 14,
            telefono: 'TEST-3002',
            ultimaAccion: new Date('2026-06-14T00:00:00.000Z'),
            ultimoEstado: 'No atendió',
          }),
          tel({
            idTelefono: 'T-reservado',
            fila: 15,
            telefono: 'TEST-9001',
            fechaAlta: new Date('2010-01-01T00:00:00.000Z'),
            estadoReserva: 'Reservado',
            idSolicitudActiva: 'SOL-X',
            idDispositivoReserva: DEV_B,
          }),
          conAccion('T-atendio', 16, 'TEST-9002', '2018-01-01T00:00:00.000Z'),
          conAccion('T-revisita', 17, 'TEST-9003', '2018-01-01T00:00:00.000Z'),
          conAccion('T-nocorresponde', 18, 'TEST-9004', '2018-01-01T00:00:00.000Z'),
          conAccion('T-nollamar', 19, 'TEST-9005', '2018-01-01T00:00:00.000Z'),
        ];
        var historial = [
          historialDe('T-sinllamar', 'Sin llamar', new Date('2026-06-13T00:00:00.000Z')),
          historialDe('T-noatendio', 'No atendió', new Date('2026-06-14T00:00:00.000Z')),
          historialDe('T-atendio', 'Atendió', dias(10)),
          historialDe('T-revisita', 'Revisita', dias(10)),
          historialDe('T-nocorresponde', 'No corresponde', dias(10)),
          historialDe('T-nollamar', 'No llamar', dias(10)),
        ];
        var estado = estadoDe(telefonos, historial);
        estado.solicitudes.push({
          idSolicitud: 'SOL-X',
          idDispositivo: DEV_B,
          nombreUsuario: 'Otra persona',
          fechaSolicitud: AHORA,
          fechaVencimiento: new Date(AHORA.getTime() + 180 * TT.MS_MINUTO),
          estadoSolicitud: 'Activa',
          cantidadSolicitada: 1,
          cantidadAsignada: 1,
          fechaFinalizacion: null,
        });
        var primera = ids(TT.seleccionarElegibles(estado.telefonos, estado.historial, estado.config, AHORA));
        var segunda = ids(TT.seleccionarElegibles(estado.telefonos, estado.historial, estado.config, AHORA));
        igual(primera, segunda, 'el orden no es aleatorio');
        var res = pedir(estado, DEV_A);
        debe(res.ok, res.mensaje);
        igual(
          ids(res.data.telefonos),
          'T-sin-viejo,T-sin-nuevo,T-2021,T-2024,T-2024b,T-2025,T-2025b,T-2026,T-2026b,T-2026c',
        );
        debe(ids(res.data.telefonos).indexOf('T-reservado') === -1);
        debe(ids(res.data.telefonos).indexOf('T-atendio') === -1);
        debe(ids(res.data.telefonos).indexOf('T-2026d') === -1);
      },
    },
    {
      nombre: 'Un reservado no se asigna aunque no tenga acciones',
      fn: function () {
        var libre = tel({ idTelefono: 'TEL-A', telefono: 'TEST-0001', fila: 3 });
        var reservado = tel({
          idTelefono: 'TEL-B',
          telefono: 'TEST-0002',
          fila: 2,
          fechaAlta: new Date('2010-01-01T00:00:00.000Z'),
          estadoReserva: 'Reservado',
          idSolicitudActiva: 'SOL-X',
        });
        var elegidos = TT.seleccionarElegibles([reservado, libre], [], estadoDe([]).config, AHORA);
        igual(ids(elegidos), 'TEL-A');
      },
    },
    {
      nombre: 'Si hay menos de 10 no reserva ninguno',
      fn: function () {
        var estado = estadoDe(lote(8));
        var res = pedir(estado, DEV_A);
        igual(res.ok, false);
        igual(res.error, 'INSUFICIENTES');
        igual(res.data.disponibles, 8);
        igual(estado.solicitudes.length, 0);
        estado.telefonos.forEach(function (t) {
          igual(t.estadoReserva, 'Libre', t.idTelefono);
          igual(t.idSolicitudActiva, '');
        });
      },
    },
    {
      nombre: 'Dos dispositivos no reciben los mismos teléfonos',
      fn: function () {
        var estado = estadoDe(lote(20));
        var a = pedir(estado, DEV_A, 'Ana Pérez');
        var b = pedir(estado, DEV_B, 'Luis Gómez');
        debe(a.ok && b.ok, (a.mensaje || '') + ' ' + (b.mensaje || ''));
        igual(a.data.telefonos.length, 10);
        igual(b.data.telefonos.length, 10);
        igual(ids(a.data.telefonos), 'TEL-001,TEL-002,TEL-003,TEL-004,TEL-005,TEL-006,TEL-007,TEL-008,TEL-009,TEL-010');
        igual(ids(b.data.telefonos), 'TEL-011,TEL-012,TEL-013,TEL-014,TEL-015,TEL-016,TEL-017,TEL-018,TEL-019,TEL-020');
        var cruzados = a.data.telefonos.filter(function (t) {
          return b.data.telefonos.some(function (o) {
            return o.idTelefono === t.idTelefono;
          });
        });
        igual(cruzados.length, 0);
      },
    },
    {
      nombre: 'El mismo dispositivo no puede pedir otro bloque con una gestión activa',
      fn: function () {
        var estado = estadoDe(lote(20));
        var gen = generador();
        var primero = pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen });
        var segundo = pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen });
        debe(primero.ok);
        igual(segundo.ok, false);
        igual(segundo.error, 'SOLICITUD_ACTIVA');
        igual(estado.solicitudes.length, 1);
        igual(segundo.data.idSolicitud, primero.data.solicitud.idSolicitud);
        igual(
          estado.telefonos.filter(function (t) {
            return t.estadoReserva === 'Reservado';
          }).length,
          10,
        );
      },
    },
    {
      nombre: 'Al vencer se libera la reserva y la solicitud queda Vencida',
      fn: function () {
        var estado = estadoDe(lote(10));
        debe(pedir(estado, DEV_A).ok);
        var antes = new Date(AHORA.getTime() + 180 * TT.MS_MINUTO - 1);
        TT.limpiarVencidasEnEstado(estado, antes);
        igual(estado.solicitudes[0].estadoSolicitud, 'Activa');
        igual(estado.telefonos[0].estadoReserva, 'Reservado');
        var justo = new Date(AHORA.getTime() + 180 * TT.MS_MINUTO);
        TT.limpiarVencidasEnEstado(estado, justo);
        igual(estado.solicitudes[0].estadoSolicitud, 'Vencida');
        igual(estado.solicitudes[0].fechaFinalizacion, null);
        estado.telefonos.forEach(function (t) {
          igual(t.estadoReserva, 'Libre', t.idTelefono);
          igual(t.idSolicitudActiva, '');
        });
        igual(estado.historial.length, 0);
      },
    },
    {
      nombre: 'Finalizar una reserva vencida no la marca como Finalizada',
      fn: function () {
        var estado = estadoDe(lote(10));
        debe(pedir(estado, DEV_A).ok);
        var justo = new Date(AHORA.getTime() + 180 * TT.MS_MINUTO);
        var res = TT.finalizarGestionEnEstado(estado, { idDispositivo: DEV_A, ahora: justo });
        igual(res.ok, false);
        igual(res.error, 'VENCIDA');
        igual(estado.solicitudes[0].estadoSolicitud, 'Vencida');
        igual(estado.solicitudes[0].fechaFinalizacion, null);
        igual(estado.telefonos[0].estadoReserva, 'Libre');
      },
    },
    {
      nombre: 'Después del vencimiento los teléfonos vuelven a poder asignarse',
      fn: function () {
        var estado = estadoDe(lote(10));
        var gen = generador();
        var primero = pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen });
        debe(primero.ok);
        TT.limpiarVencidasEnEstado(estado, new Date(AHORA.getTime() + 180 * TT.MS_MINUTO));
        var segundo = pedir(estado, DEV_A, 'Ana Pérez', new Date(AHORA.getTime() + 181 * TT.MS_MINUTO), {
          generarId: gen,
        });
        debe(segundo.ok, segundo.mensaje);
        debe(segundo.data.solicitud.idSolicitud !== primero.data.solicitud.idSolicitud);
        igual(estado.solicitudes[0].estadoSolicitud, 'Vencida');
        igual(estado.solicitudes[1].estadoSolicitud, 'Activa');
        igual(
          estado.telefonos.filter(function (t) {
            return t.estadoReserva === 'Reservado';
          }).length,
          10,
        );
      },
    },
    {
      nombre: 'Cada cambio agrega una fila de historial y no pisa la anterior',
      fn: function () {
        var estado = estadoDe(lote(10));
        var gen = generador();
        debe(pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen }).ok);
        var marca = new Date(AHORA.getTime() + 1000);
        var primero = TT.registrarEstadoEnEstado(estado, {
          idDispositivo: DEV_A,
          idTelefono: 'TEL-001',
          estado: 'Atendió',
          ahora: marca,
          generarId: gen,
          fechaHora: new Date('1999-01-01T00:00:00.000Z'),
        });
        debe(primero.ok, primero.mensaje);
        igual(estado.historial.length, 1);
        igual(estado.historial[0].estadoAnterior, '');
        igual(estado.historial[0].estadoNuevo, 'Atendió');
        igual(estado.historial[0].nombreUsuario, 'Ana Pérez');
        igual(estado.historial[0].idDispositivo, DEV_A);
        igual(estado.historial[0].fechaHora.getTime(), marca.getTime());
        igual(estado.telefonos[0].ultimaAccion.getTime(), marca.getTime());
        var segundoMomento = new Date(AHORA.getTime() + 2000);
        debe(
          TT.registrarEstadoEnEstado(estado, {
            idDispositivo: DEV_A,
            idTelefono: 'TEL-001',
            estado: 'No atendió',
            ahora: segundoMomento,
            generarId: gen,
          }).ok,
        );
        igual(estado.historial.length, 2);
        igual(estado.historial[0].estadoNuevo, 'Atendió');
        igual(estado.historial[1].estadoAnterior, 'Atendió');
        igual(estado.historial[1].estadoNuevo, 'No atendió');
        igual(estado.historial[1].fechaHora.getTime(), segundoMomento.getTime());
      },
    },
    {
      nombre: 'Se puede volver a Sin llamar y eso no suma progreso',
      fn: function () {
        var estado = estadoDe(lote(10));
        var gen = generador();
        debe(pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen }).ok);
        function marcar(id, estadoNuevo, ms) {
          var res = TT.registrarEstadoEnEstado(estado, {
            idDispositivo: DEV_A,
            idTelefono: id,
            estado: estadoNuevo,
            ahora: new Date(AHORA.getTime() + ms),
            generarId: gen,
          });
          debe(res.ok, res.mensaje);
        }
        marcar('TEL-001', 'Atendió', 1000);
        marcar('TEL-002', 'No atendió', 2000);
        marcar('TEL-003', 'Sin llamar', 3000);
        var activa = TT.obtenerGestionActivaEnEstado(estado, { idDispositivo: DEV_A, ahora: AHORA });
        igual(activa.data.progreso.gestionados, 2);
        igual(activa.data.progreso.total, 10);
        marcar('TEL-001', 'Sin llamar', 4000);
        activa = TT.obtenerGestionActivaEnEstado(estado, {
          idDispositivo: DEV_A,
          ahora: new Date(AHORA.getTime() + 5000),
        });
        igual(activa.data.progreso.gestionados, 1, 'Sin llamar no cuenta');
        igual(estado.historial.length, 4);
        igual(estado.telefonos[0].ultimoEstado, 'Sin llamar');
        var pendiente = activa.data.telefonos.filter(function (t) {
          return t.idTelefono === 'TEL-001';
        })[0];
        igual(pendiente.pendiente, true);
      },
    },
    {
      nombre: 'La finalización anticipada libera y conserva el historial',
      fn: function () {
        var estado = estadoDe(lote(10));
        var gen = generador();
        debe(pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen }).ok);
        debe(
          TT.registrarEstadoEnEstado(estado, {
            idDispositivo: DEV_A,
            idTelefono: 'TEL-001',
            estado: 'No atendió',
            ahora: new Date(AHORA.getTime() + 1000),
            generarId: gen,
          }).ok,
        );
        var fin = new Date(AHORA.getTime() + 5000);
        var res = TT.finalizarGestionEnEstado(estado, { idDispositivo: DEV_A, ahora: fin });
        debe(res.ok, res.mensaje);
        igual(res.data.estadoSolicitud, 'Finalizada');
        igual(res.data.fechaFinalizacion, fin.toISOString());
        igual(estado.historial.length, 1);
        igual(estado.telefonos[0].ultimoEstado, 'No atendió');
        estado.telefonos.forEach(function (t) {
          igual(t.estadoReserva, 'Libre', t.idTelefono);
          igual(t.idSolicitudActiva, '');
        });
        var otra = TT.obtenerGestionActivaEnEstado(estado, { idDispositivo: DEV_A, ahora: fin });
        igual(otra.data.activa, false);
      },
    },
    {
      nombre: 'Después de finalizar, Sin llamar queda detrás de los nunca gestionados',
      fn: function () {
        var estado = estadoDe(lote(11));
        var gen = generador();
        debe(pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen }).ok);
        debe(
          TT.registrarEstadoEnEstado(estado, {
            idDispositivo: DEV_A,
            idTelefono: 'TEL-001',
            estado: 'Sin llamar',
            ahora: new Date(AHORA.getTime() + 1000),
            generarId: gen,
          }).ok,
        );
        var fin = TT.finalizarGestionEnEstado(estado, {
          idDispositivo: DEV_A,
          ahora: new Date(AHORA.getTime() + 2000),
        });
        debe(fin.ok, fin.mensaje);
        var otra = pedir(estado, DEV_A, 'Ana Pérez', new Date(AHORA.getTime() + 3000), { generarId: gen });
        debe(otra.ok, otra.mensaje);
        igual(
          ids(otra.data.telefonos),
          'TEL-002,TEL-003,TEL-004,TEL-005,TEL-006,TEL-007,TEL-008,TEL-009,TEL-010,TEL-011',
        );
      },
    },
    {
      nombre: 'Rechaza un estado fuera de la lista',
      fn: function () {
        var estado = estadoDe(lote(10));
        var gen = generador();
        debe(pedir(estado, DEV_A, 'Ana Pérez', AHORA, { generarId: gen }).ok);
        var malo = TT.registrarEstadoEnEstado(estado, {
          idDispositivo: DEV_A,
          idTelefono: 'TEL-001',
          estado: 'Llamó',
          ahora: AHORA,
          generarId: gen,
        });
        igual(malo.ok, false);
        igual(malo.error, 'ESTADO_INVALIDO');
        var minuscula = TT.registrarEstadoEnEstado(estado, {
          idDispositivo: DEV_A,
          idTelefono: 'TEL-001',
          estado: 'atendió',
          ahora: AHORA,
          generarId: gen,
        });
        igual(minuscula.error, 'ESTADO_INVALIDO');
        igual(estado.historial.length, 0);
        igual(estado.telefonos[0].ultimoEstado, '');
      },
    },
    {
      nombre: 'Rechaza el cambio de una reserva ajena',
      fn: function () {
        var estado = estadoDe(lote(10));
        var gen = generador();
        debe(pedir(estado, DEV_A, 'NombreSecreto', AHORA, { generarId: gen }).ok);
        var res = TT.registrarEstadoEnEstado(estado, {
          idDispositivo: DEV_B,
          idTelefono: 'TEL-001',
          estado: 'No llamar',
          ahora: AHORA,
          generarId: gen,
        });
        igual(res.ok, false);
        igual(res.error, 'RESERVA_AJENA');
        debe(res.mensaje.indexOf('NombreSecreto') === -1, res.mensaje);
        igual(estado.historial.length, 0);
        igual(estado.telefonos[0].ultimoEstado, '');
        igual(estado.telefonos[0].estadoReserva, 'Reservado');
      },
    },
    {
      nombre: 'Rechaza modificar un teléfono sin reserva vigente',
      fn: function () {
        var estado = estadoDe(lote(1));
        var res = TT.registrarEstadoEnEstado(estado, {
          idDispositivo: DEV_A,
          idTelefono: 'TEL-001',
          estado: 'Atendió',
          ahora: AHORA,
          generarId: generador(),
        });
        igual(res.ok, false);
        igual(res.error, 'RESERVA_INVALIDA');
        igual(estado.historial.length, 0);
      },
    },
    {
      nombre: 'Ignora la fecha enviada por el cliente',
      fn: function () {
        var estado = estadoDe(lote(10));
        var falsa = new Date('2000-01-01T00:00:00.000Z');
        var res = pedir(estado, DEV_A, 'Ana Pérez', AHORA, { fechaVencimiento: falsa });
        debe(res.ok, res.mensaje);
        igual(estado.solicitudes[0].fechaSolicitud.getTime(), AHORA.getTime());
        igual(estado.solicitudes[0].fechaVencimiento.getTime(), AHORA.getTime() + 180 * TT.MS_MINUTO);
        debe(estado.solicitudes[0].fechaVencimiento.getTime() !== falsa.getTime());
      },
    },
    {
      nombre: 'Una duración inválida vuelve a 180 minutos',
      fn: function () {
        var estado = estadoDe(lote(10), [], { DuracionReservaMinutos: 9999 });
        debe(pedir(estado, DEV_A).ok);
        igual(estado.solicitudes[0].fechaVencimiento.getTime(), AHORA.getTime() + 180 * TT.MS_MINUTO);
      },
    },
    {
      nombre: 'Un número duplicado se considera una sola vez',
      fn: function () {
        var a = tel({ fila: 2, idTelefono: 'TEL-1', telefono: 'TEST-0001' });
        var b = tel({ fila: 5, idTelefono: 'TEL-2', telefono: 'TEST 0001' });
        var c = tel({ fila: 3, idTelefono: 'TEL-3', telefono: 'TEST-0002' });
        var elegidos = TT.seleccionarElegibles([a, b, c], [], estadoDe([]).config, AHORA);
        igual(ids(elegidos), 'TEL-1,TEL-3');
      },
    },
    {
      nombre: 'La respuesta no incluye el identificador del dispositivo',
      fn: function () {
        var estado = estadoDe(lote(10));
        var res = pedir(estado, DEV_A, 'Ana Pérez');
        debe(res.ok);
        igual(res.data.telefonos[0].idDispositivo, undefined);
        igual(res.data.telefonos[0].idDispositivoReserva, undefined);
        debe(JSON.stringify(res.data).indexOf(DEV_A) === -1);
        igual(res.data.solicitud.nombreUsuario, 'Ana Pérez');
      },
    },
    {
      nombre: 'Rechaza nombre vacío y dispositivo inválido',
      fn: function () {
        var estado = estadoDe(lote(10));
        var sinNombre = pedir(estado, DEV_A, '   ');
        igual(sinNombre.ok, false);
        igual(sinNombre.error, 'ENTRADA_INVALIDA');
        var corto = pedir(estado, 'abc', 'Ana Pérez');
        igual(corto.error, 'ENTRADA_INVALIDA');
        igual(estado.solicitudes.length, 0);
      },
    },
    {
      nombre: 'Sin PIN configurado no deja entrar',
      fn: function () {
        var estado = estadoDe([]);
        var aut = [];
        var res = TT.autorizarAccesoEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          pin: '2468',
          ahora: AHORA,
          hash: hashPrueba,
          generarToken: tokenPrueba,
        });
        igual(res.ok, false);
        igual(res.error, 'FALTA_PIN');
        igual(aut.length, 0);
        estado.config.PINAcceso = '12';
        var corto = TT.autorizarAccesoEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          pin: '1234',
          ahora: AHORA,
          hash: hashPrueba,
          generarToken: tokenPrueba,
        });
        igual(corto.error, 'FALTA_PIN');
      },
    },
    {
      nombre: 'Un PIN incorrecto no crea autorización',
      fn: function () {
        var estado = estadoDe([]);
        estado.config.PINAcceso = '2468';
        var aut = [];
        var res = TT.autorizarAccesoEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          pin: '0000',
          ahora: AHORA,
          hash: hashPrueba,
          generarToken: tokenPrueba,
        });
        igual(res.ok, false);
        igual(res.error, 'PIN_INVALIDO');
        debe(res.mensaje.indexOf('2468') === -1);
        igual(aut.length, 0);
      },
    },
    {
      nombre: 'El PIN correcto entrega un token asociado al dispositivo',
      fn: function () {
        var estado = estadoDe([]);
        estado.config.PINAcceso = '2468';
        var aut = [];
        var res = TT.autorizarAccesoEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          pin: '2468',
          ahora: AHORA,
          hash: hashPrueba,
          generarToken: tokenPrueba,
        });
        debe(res.ok, res.mensaje);
        debe(/^[A-Za-z0-9_-]{32,128}$/.test(res.data.token));
        igual(aut.length, 1);
        igual(aut[0].idDispositivo, DEV_A);
        igual(aut[0].tokenHash, hashPrueba(res.data.token));
        igual(aut[0].pinHuella, hashPrueba('2468'));
        debe(JSON.stringify(aut[0]).indexOf('2468') === -1, 'no guarda el PIN');
        debe(JSON.stringify(aut[0]).indexOf(res.data.token) === -1, 'no guarda el token');
        var ok = TT.validarTokenEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          token: res.data.token,
          hash: hashPrueba,
        });
        igual(ok.ok, true);
      },
    },
    {
      nombre: 'El token no sirve en otro dispositivo ni si cambia el PIN',
      fn: function () {
        var estado = estadoDe([]);
        estado.config.PINAcceso = '2468';
        var aut = [];
        var res = TT.autorizarAccesoEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          pin: '2468',
          ahora: AHORA,
          hash: hashPrueba,
          generarToken: tokenPrueba,
        });
        var ajeno = TT.validarTokenEnEstado(estado, aut, {
          idDispositivo: DEV_B,
          token: res.data.token,
          hash: hashPrueba,
        });
        igual(ajeno.ok, false);
        igual(ajeno.error, 'NO_AUTORIZADO');
        estado.config.PINAcceso = '9753';
        var cambio = TT.validarTokenEnEstado(estado, aut, {
          idDispositivo: DEV_A,
          token: res.data.token,
          hash: hashPrueba,
        });
        igual(cambio.ok, false);
        igual(cambio.error, 'NO_AUTORIZADO');
        debe(cambio.mensaje.indexOf('9753') === -1);
        debe(cambio.mensaje.indexOf('2468') === -1);
      },
    },
    {
      nombre: 'Al abrir, una reserva vencida informa el motivo',
      fn: function () {
        var estado = estadoDe(lote(10));
        debe(pedir(estado, DEV_A).ok);
        var justo = new Date(AHORA.getTime() + 180 * TT.MS_MINUTO);
        var activa = TT.obtenerGestionActivaEnEstado(estado, { idDispositivo: DEV_A, ahora: justo });
        igual(activa.ok, true);
        igual(activa.data.activa, false);
        igual(activa.data.motivo, 'vencida');
        igual(estado.solicitudes[0].estadoSolicitud, 'Vencida');
        igual(estado.historial.length, 0);
      },
    },
  ];
};

function ejecutarDiagnosticoIntegracion() {
  if (typeof SpreadsheetApp === 'undefined') {
    return {
      ok: false,
      error: 'SOLO_APPS_SCRIPT',
      mensaje: 'Ejecutá esta función en el editor de Apps Script.',
    };
  }
  return TT.ejecutarDiagnosticoIntegracion_();
}

TT.ejecutarDiagnosticoIntegracion_ = function () {
  var props = PropertiesService.getScriptProperties();
  var configurado = props.getProperty(TT.PROPIEDAD_SPREADSHEET_ID);
  var ss = SpreadsheetApp.create('TT DIAGNOSTICO - BORRAR - no son telefonos reales');
  if (configurado && ss.getId() === configurado) {
    throw new Error('La prueba apuntó a la hoja configurada. No se escribió nada más.');
  }
  var url = ss.getUrl();
  var resultados = [];

  function check(nombre, cond, detalle) {
    resultados.push({ nombre: nombre, ok: !!cond, detalle: detalle || '' });
    return !!cond;
  }
  function cierre() {
    var despues = props.getProperty(TT.PROPIEDAD_SPREADSHEET_ID);
    check('no modifica el ID de la hoja real', despues === configurado);
    var fallas = 0;
    for (var i = 0; i < resultados.length; i++) if (!resultados[i].ok) fallas += 1;
    return {
      ok: fallas === 0,
      total: resultados.length,
      fallas: fallas,
      resultados: resultados,
      url: url,
      mensaje:
        'Borrá esta hoja de Drive cuando termines. Solo contiene números TEST- y no es la hoja real. ' + url,
    };
  }

  try {
    var init1 = TT.inicializarSpreadsheet_(ss);
    if (!check('crea las hojas', init1.ok && init1.hojasCreadas.length === 5, init1.mensaje)) return cierre();
    var init2 = TT.inicializarSpreadsheet_(ss);
    check('no duplica la configuración', init2.configInsertada.length === 0);
    var cfg = ss.getSheetByName('Configuracion');
    check('deja los parámetros, con PINAcceso vacío', cfg.getLastRow() === 8, 'filas ' + cfg.getLastRow());

    var hoja = ss.getSheetByName('Telefonos');
    var headers = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
    check('encabezados de teléfonos', headers.join('|') === TT.COLUMNAS_TELEFONOS.join('|'), headers.join('|'));
    var colTel = TT.indiceColumnas_(headers).Telefono;
    var numeros = [];
    for (var n = 1; n <= 12; n++) numeros.push(['TEST-' + String(n).padStart(4, '0')]);
    hoja.getRange(2, colTel, 12, 1).setValues(numeros);

    var gen = TT.crearGeneradorSecuencial_();
    var ahora = new Date();
    var estado = TT.cargarEstado_(ss);
    check('lee 12 teléfonos de prueba', estado.telefonos.length === 12, String(estado.telefonos.length));
    var reserva = TT.solicitarNumerosEnEstado(estado, {
      idDispositivo: 'device-test-a',
      nombreUsuario: 'Prueba Uno',
      ahora: ahora,
      generarId: gen,
    });
    if (!check('reserva 10 números', reserva.ok && reserva.data.telefonos.length === 10, reserva.mensaje)) {
      return cierre();
    }
    TT.guardarEstado_(ss, estado);

    estado = TT.cargarEstado_(ss);
    var reservados = estado.telefonos.filter(function (t) {
      return t.estadoReserva === 'Reservado';
    });
    check('la hoja marca 10 reservados', reservados.length === 10, String(reservados.length));

    var otro = TT.solicitarNumerosEnEstado(estado, {
      idDispositivo: 'device-test-b',
      nombreUsuario: 'Prueba Dos',
      ahora: ahora,
      generarId: gen,
    });
    check('el otro dispositivo no recibe el mismo bloque', !otro.ok && otro.error === 'INSUFICIENTES', otro.error);

    var idMarcado = reserva.data.telefonos[0].idTelefono;
    var reg = TT.registrarEstadoEnEstado(estado, {
      idDispositivo: 'device-test-a',
      idTelefono: idMarcado,
      estado: 'Atendió',
      ahora: new Date(ahora.getTime() + 1000),
      generarId: gen,
    });
    check('registra Atendió', reg.ok, reg.mensaje);
    TT.guardarEstado_(ss, estado);
    estado = TT.cargarEstado_(ss);
    check('el historial queda en la hoja', estado.historial.length === 1, String(estado.historial.length));

    var volver = TT.registrarEstadoEnEstado(estado, {
      idDispositivo: 'device-test-a',
      idTelefono: idMarcado,
      estado: 'Sin llamar',
      ahora: new Date(ahora.getTime() + 2000),
      generarId: gen,
    });
    check('vuelve a Sin llamar', volver.ok && volver.data.pendiente === true, volver.mensaje);
    var ajeno = TT.registrarEstadoEnEstado(estado, {
      idDispositivo: 'device-test-b',
      idTelefono: idMarcado,
      estado: 'No llamar',
      ahora: new Date(ahora.getTime() + 3000),
      generarId: gen,
    });
    check('rechaza una reserva ajena', !ajeno.ok && ajeno.error === 'RESERVA_AJENA', ajeno.error);
    check('el rechazo no agrega historial', estado.historial.length === 2);
    TT.guardarEstado_(ss, estado);

    estado = TT.cargarEstado_(ss);
    var fin = TT.finalizarGestionEnEstado(estado, {
      idDispositivo: 'device-test-a',
      ahora: new Date(ahora.getTime() + 4000),
    });
    check('finaliza antes de tiempo', fin.ok, fin.mensaje);
    TT.guardarEstado_(ss, estado);
    estado = TT.cargarEstado_(ss);
    check(
      'libera los teléfonos',
      estado.telefonos.every(function (t) {
        return t.estadoReserva === 'Libre';
      }),
    );
    check('conserva el historial', estado.historial.length === 2, String(estado.historial.length));
    check('marca la solicitud Finalizada', estado.solicitudes[0].estadoSolicitud === 'Finalizada');

    var otra = TT.solicitarNumerosEnEstado(estado, {
      idDispositivo: 'device-test-a',
      nombreUsuario: 'Prueba Uno',
      ahora: new Date(ahora.getTime() + 5000),
      generarId: gen,
    });
    check('puede pedir otro bloque', otra.ok, otra.mensaje);
    if (otra.ok) {
      var repite = otra.data.telefonos.some(function (t) {
        return t.idTelefono === idMarcado;
      });
      check('no reasigna el teléfono con Atendió reciente', !repite);
      TT.guardarEstado_(ss, estado);
      estado = TT.cargarEstado_(ss);
      var activa = null;
      for (var s = 0; s < estado.solicitudes.length; s++) {
        if (estado.solicitudes[s].estadoSolicitud === 'Activa') activa = estado.solicitudes[s];
      }
      if (check('hay una solicitud activa para vencer', !!activa)) {
        activa.fechaVencimiento = new Date(ahora.getTime() - 60000);
        activa._dirty = true;
        TT.guardarEstado_(ss, estado);
        estado = TT.cargarEstado_(ss);
        var limpieza = TT.limpiarVencidasEnEstado(estado, new Date(ahora.getTime() + 6000));
        TT.guardarEstado_(ss, estado);
        estado = TT.cargarEstado_(ss);
        check('vence la solicitud', limpieza.solicitudes === 1, JSON.stringify(limpieza));
        check(
          'al vencer no quedan reservados',
          estado.telefonos.every(function (t) {
            return t.estadoReserva === 'Libre';
          }),
        );
        check(
          'la vencida no borra el historial',
          estado.historial.length === 2 &&
            estado.solicitudes.some(function (sol) {
              return sol.estadoSolicitud === 'Vencida';
            }),
        );
      }
    }

    return cierre();
  } catch (e) {
    check('sin excepciones', false, e && e.message ? e.message : String(e));
    return cierre();
  }
};
