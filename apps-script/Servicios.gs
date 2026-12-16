/**
 * Operaciones de reserva, estados, vencimiento y finalización.
 * Trabajan sobre un estado en memoria. La hoja solo persiste el resultado.
 * Las fechas del cliente se ignoran: `ahora` lo define el servidor.
 */
var TT = TT || {};

TT.buscarSolicitud = function (estado, idSolicitud) {
  if (!idSolicitud) return null;
  for (var i = 0; i < estado.solicitudes.length; i++) {
    if (estado.solicitudes[i].idSolicitud === idSolicitud) return estado.solicitudes[i];
  }
  return null;
};

TT.liberarTelefono = function (tel) {
  var yaLibre =
    tel.estadoReserva === TT.ESTADO_RESERVA.LIBRE &&
    !tel.idSolicitudActiva &&
    !tel.idDispositivoReserva &&
    !tel.fechaVencimientoReserva;
  if (yaLibre) return false;
  tel.idSolicitudActiva = '';
  tel.idDispositivoReserva = '';
  tel.fechaVencimientoReserva = null;
  tel.estadoReserva = TT.ESTADO_RESERVA.LIBRE;
  tel._dirty = true;
  return true;
};

TT.limpiarVencidasEnEstado = function (estado, ahora) {
  var solicitudes = 0;
  var i;
  for (i = 0; i < estado.solicitudes.length; i++) {
    var sol = estado.solicitudes[i];
    if (sol.estadoSolicitud !== TT.ESTADOS_SOLICITUD.ACTIVA) continue;
    if (!(sol.fechaVencimiento instanceof Date) || isNaN(sol.fechaVencimiento.getTime())) continue;
    if (sol.fechaVencimiento.getTime() > ahora.getTime()) continue;
    sol.estadoSolicitud = TT.ESTADOS_SOLICITUD.VENCIDA;
    sol._dirty = true;
    solicitudes += 1;
  }

  var telefonos = 0;
  for (i = 0; i < estado.telefonos.length; i++) {
    var tel = estado.telefonos[i];
    if (tel.estadoReserva !== TT.ESTADO_RESERVA.RESERVADO && !tel.idSolicitudActiva) continue;
    var duenio = tel.idSolicitudActiva ? TT.buscarSolicitud(estado, tel.idSolicitudActiva) : null;
    var vigente =
      duenio &&
      duenio.estadoSolicitud === TT.ESTADOS_SOLICITUD.ACTIVA &&
      duenio.fechaVencimiento instanceof Date &&
      duenio.fechaVencimiento.getTime() > ahora.getTime();
    if (!vigente && TT.liberarTelefono(tel)) telefonos += 1;
  }

  return { solicitudes: solicitudes, telefonos: telefonos };
};

TT.sincronizarIdentidades = function (estado, ahora, generarId) {
  var asignados = 0;
  for (var i = 0; i < estado.telefonos.length; i++) {
    var tel = estado.telefonos[i];
    if (!TT.aTexto(tel.telefono)) continue;
    if (!tel.idTelefono) {
      tel.idTelefono = generarId('TEL-');
      if (!(tel.fechaAlta instanceof Date) || isNaN(tel.fechaAlta.getTime())) tel.fechaAlta = ahora;
      if (!tel.estadoReserva) tel.estadoReserva = TT.ESTADO_RESERVA.LIBRE;
      tel._dirty = true;
      asignados += 1;
    } else if (!tel.estadoReserva) {
      tel.estadoReserva = TT.ESTADO_RESERVA.LIBRE;
      tel._dirty = true;
    }
  }
  return asignados;
};

TT.solicitudActivaDe = function (estado, idDispositivo, ahora) {
  var encontrada = null;
  for (var i = 0; i < estado.solicitudes.length; i++) {
    var sol = estado.solicitudes[i];
    if (sol.idDispositivo !== idDispositivo) continue;
    if (sol.estadoSolicitud !== TT.ESTADOS_SOLICITUD.ACTIVA) continue;
    if (!(sol.fechaVencimiento instanceof Date) || isNaN(sol.fechaVencimiento.getTime())) continue;
    if (sol.fechaVencimiento.getTime() <= ahora.getTime()) continue;
    if (
      !encontrada ||
      !(encontrada.fechaSolicitud instanceof Date) ||
      sol.fechaSolicitud > encontrada.fechaSolicitud
    ) {
      encontrada = sol;
    }
  }
  return encontrada;
};

TT.vistaSolicitud_ = function (sol, telefonos) {
  var gestionados = 0;
  var lista = telefonos.map(function (tel) {
    var pendiente = TT.esEstadoPendiente(tel.ultimoEstado);
    if (!pendiente) gestionados += 1;
    return {
      idTelefono: tel.idTelefono,
      telefono: tel.telefono,
      ultimoEstado: tel.ultimoEstado || '',
      ultimaAccion: TT.aIso(tel.ultimaAccion),
      pendiente: pendiente,
    };
  });
  return {
    activa: sol.estadoSolicitud === TT.ESTADOS_SOLICITUD.ACTIVA,
    solicitud: {
      idSolicitud: sol.idSolicitud,
      nombreUsuario: sol.nombreUsuario,
      fechaSolicitud: TT.aIso(sol.fechaSolicitud),
      fechaVencimiento: TT.aIso(sol.fechaVencimiento),
      estadoSolicitud: sol.estadoSolicitud,
      cantidadSolicitada: sol.cantidadSolicitada,
      cantidadAsignada: sol.cantidadAsignada,
      fechaFinalizacion: TT.aIso(sol.fechaFinalizacion),
    },
    telefonos: lista,
    progreso: { gestionados: gestionados, total: lista.length },
  };
};

TT.solicitarNumerosEnEstado = function (estado, entrada) {
  entrada = entrada || {};
  var dispositivo = TT.validarIdDispositivo(entrada.idDispositivo);
  if (!dispositivo.ok) return TT.fallo('ENTRADA_INVALIDA', dispositivo.mensaje);
  var nombre = TT.validarNombreUsuario(entrada.nombreUsuario);
  if (!nombre.ok) return TT.fallo('ENTRADA_INVALIDA', nombre.mensaje);
  var ahora = entrada.ahora;
  var generarId = entrada.generarId;
  if (!(ahora instanceof Date) || isNaN(ahora.getTime()) || typeof generarId !== 'function') {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la operación.');
  }

  TT.sincronizarIdentidades(estado, ahora, generarId);
  TT.limpiarVencidasEnEstado(estado, ahora);

  var activa = TT.solicitudActivaDe(estado, dispositivo.valor, ahora);
  if (activa) {
    return TT.fallo('SOLICITUD_ACTIVA', 'Este dispositivo ya tiene una gestión activa.', {
      persistir: TT.estadoMutado_(estado),
      data: { idSolicitud: activa.idSolicitud },
    });
  }

  var config = TT.configEfectiva(estado.config);
  var elegibles = TT.seleccionarElegibles(estado.telefonos, estado.historial, estado.config, ahora);
  if (elegibles.length < config.CantidadPorSolicitud) {
    return TT.fallo(
      'INSUFICIENTES',
      'No hay suficientes teléfonos elegibles. Disponibles: ' + elegibles.length + '.',
      {
        persistir: TT.estadoMutado_(estado),
        data: { disponibles: elegibles.length, solicitados: config.CantidadPorSolicitud },
      },
    );
  }

  var elegidos = elegibles.slice(0, config.CantidadPorSolicitud);
  var fechaVencimiento = new Date(ahora.getTime() + config.DuracionReservaMinutos * TT.MS_MINUTO);
  var solicitud = {
    fila: null,
    idSolicitud: generarId('SOL-'),
    idDispositivo: dispositivo.valor,
    nombreUsuario: nombre.valor,
    fechaSolicitud: ahora,
    fechaVencimiento: fechaVencimiento,
    estadoSolicitud: TT.ESTADOS_SOLICITUD.ACTIVA,
    cantidadSolicitada: config.CantidadPorSolicitud,
    cantidadAsignada: elegidos.length,
    fechaFinalizacion: null,
    _nuevo: true,
    _dirty: true,
  };
  estado.solicitudes.push(solicitud);

  for (var i = 0; i < elegidos.length; i++) {
    var tel = elegidos[i];
    tel.idSolicitudActiva = solicitud.idSolicitud;
    tel.idDispositivoReserva = dispositivo.valor;
    tel.fechaVencimientoReserva = fechaVencimiento;
    tel.estadoReserva = TT.ESTADO_RESERVA.RESERVADO;
    tel._dirty = true;
  }

  return TT.exito(TT.vistaSolicitud_(solicitud, elegidos), true);
};

TT.registrarEstadoEnEstado = function (estado, entrada) {
  entrada = entrada || {};
  var dispositivo = TT.validarIdDispositivo(entrada.idDispositivo);
  if (!dispositivo.ok) return TT.fallo('ENTRADA_INVALIDA', dispositivo.mensaje);
  var estadoNuevo = TT.validarEstadoGestion(entrada.estado);
  if (!estadoNuevo.ok) return TT.fallo('ESTADO_INVALIDO', estadoNuevo.mensaje);
  var idTelefono = TT.validarIdTelefono(entrada.idTelefono);
  if (!idTelefono.ok) return TT.fallo('ENTRADA_INVALIDA', idTelefono.mensaje);
  var ahora = entrada.ahora;
  var generarId = entrada.generarId;
  if (!(ahora instanceof Date) || isNaN(ahora.getTime()) || typeof generarId !== 'function') {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la operación.');
  }

  var tel = null;
  for (var i = 0; i < estado.telefonos.length; i++) {
    if (estado.telefonos[i].idTelefono === idTelefono.valor) {
      tel = estado.telefonos[i];
      break;
    }
  }
  if (!tel) {
    TT.limpiarVencidasEnEstado(estado, ahora);
    return TT.fallo('TELEFONO_DESCONOCIDO', 'El teléfono no existe.', {
      persistir: TT.estadoMutado_(estado),
    });
  }

  var sol = tel.idSolicitudActiva ? TT.buscarSolicitud(estado, tel.idSolicitudActiva) : null;
  var esPropietario =
    !!sol && sol.idDispositivo === dispositivo.valor && tel.idDispositivoReserva === dispositivo.valor;
  var vencida =
    !!sol &&
    sol.fechaVencimiento instanceof Date &&
    !isNaN(sol.fechaVencimiento.getTime()) &&
    sol.fechaVencimiento.getTime() <= ahora.getTime();
  var estadoSolicitud = sol ? sol.estadoSolicitud : '';

  TT.limpiarVencidasEnEstado(estado, ahora);

  if (!esPropietario) {
    return TT.fallo(sol ? 'RESERVA_AJENA' : 'RESERVA_INVALIDA', sol
      ? 'La reserva pertenece a otro dispositivo.'
      : 'El teléfono no tiene una reserva activa.', {
      persistir: TT.estadoMutado_(estado),
    });
  }
  if (vencida) {
    return TT.fallo('VENCIDA', 'La reserva está vencida.', { persistir: TT.estadoMutado_(estado) });
  }
  if (estadoSolicitud !== TT.ESTADOS_SOLICITUD.ACTIVA) {
    return TT.fallo('RESERVA_INVALIDA', 'El teléfono no tiene una reserva activa.', {
      persistir: TT.estadoMutado_(estado),
    });
  }

  var anterior = tel.ultimoEstado || '';
  estado.historial.push({
    fila: null,
    idRegistro: generarId('REG-'),
    idTelefono: tel.idTelefono,
    telefono: tel.telefono,
    idSolicitud: sol.idSolicitud,
    idDispositivo: dispositivo.valor,
    nombreUsuario: sol.nombreUsuario,
    estadoAnterior: anterior,
    estadoNuevo: estadoNuevo.valor,
    fechaHora: ahora,
    _nuevo: true,
  });
  tel.ultimoEstado = estadoNuevo.valor;
  tel.ultimaAccion = ahora;
  tel._dirty = true;

  return TT.exito(
    {
      idTelefono: tel.idTelefono,
      telefono: tel.telefono,
      estadoAnterior: anterior,
      estadoNuevo: estadoNuevo.valor,
      fechaHora: TT.aIso(ahora),
      pendiente: TT.esEstadoPendiente(estadoNuevo.valor),
      nombreUsuario: sol.nombreUsuario,
    },
    true,
  );
};

TT.finalizarGestionEnEstado = function (estado, entrada) {
  entrada = entrada || {};
  var dispositivo = TT.validarIdDispositivo(entrada.idDispositivo);
  if (!dispositivo.ok) return TT.fallo('ENTRADA_INVALIDA', dispositivo.mensaje);
  var ahora = entrada.ahora;
  if (!(ahora instanceof Date) || isNaN(ahora.getTime())) {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la operación.');
  }

  var previa = null;
  for (var i = 0; i < estado.solicitudes.length; i++) {
    var candidata = estado.solicitudes[i];
    if (candidata.idDispositivo !== dispositivo.valor) continue;
    if (candidata.estadoSolicitud !== TT.ESTADOS_SOLICITUD.ACTIVA) continue;
    previa = candidata;
  }

  TT.limpiarVencidasEnEstado(estado, ahora);

  if (
    previa &&
    previa.fechaVencimiento instanceof Date &&
    previa.fechaVencimiento.getTime() <= ahora.getTime()
  ) {
    return TT.fallo('VENCIDA', 'La reserva está vencida.', { persistir: TT.estadoMutado_(estado) });
  }

  var sol = TT.solicitudActivaDe(estado, dispositivo.valor, ahora);
  if (!sol) {
    return TT.fallo('SIN_SOLICITUD', 'No hay una gestión activa para este dispositivo.', {
      persistir: TT.estadoMutado_(estado),
    });
  }

  sol.estadoSolicitud = TT.ESTADOS_SOLICITUD.FINALIZADA;
  sol.fechaFinalizacion = ahora;
  sol._dirty = true;
  var liberados = 0;
  for (var j = 0; j < estado.telefonos.length; j++) {
    if (estado.telefonos[j].idSolicitudActiva === sol.idSolicitud) {
      TT.liberarTelefono(estado.telefonos[j]);
      liberados += 1;
    }
  }

  return TT.exito(
    {
      idSolicitud: sol.idSolicitud,
      estadoSolicitud: sol.estadoSolicitud,
      fechaFinalizacion: TT.aIso(ahora),
      telefonosLiberados: liberados,
    },
    true,
  );
};

TT.obtenerGestionActivaEnEstado = function (estado, entrada) {
  entrada = entrada || {};
  var dispositivo = TT.validarIdDispositivo(entrada.idDispositivo);
  if (!dispositivo.ok) return TT.fallo('ENTRADA_INVALIDA', dispositivo.mensaje);
  var ahora = entrada.ahora;
  if (!(ahora instanceof Date) || isNaN(ahora.getTime())) {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la operación.');
  }

  var vencioAhora = false;
  for (var v = 0; v < estado.solicitudes.length; v++) {
    var candidata = estado.solicitudes[v];
    if (candidata.idDispositivo !== dispositivo.valor) continue;
    if (candidata.estadoSolicitud !== TT.ESTADOS_SOLICITUD.ACTIVA) continue;
    if (
      candidata.fechaVencimiento instanceof Date &&
      candidata.fechaVencimiento.getTime() <= ahora.getTime()
    ) {
      vencioAhora = true;
    }
  }

  TT.limpiarVencidasEnEstado(estado, ahora);
  var sol = TT.solicitudActivaDe(estado, dispositivo.valor, ahora);
  if (!sol) {
    return TT.exito(
      {
        activa: false,
        solicitud: null,
        telefonos: [],
        progreso: { gestionados: 0, total: 0 },
        motivo: vencioAhora ? 'vencida' : null,
      },
      TT.estadoMutado_(estado),
    );
  }

  var telefonos = [];
  for (var i = 0; i < estado.telefonos.length; i++) {
    if (estado.telefonos[i].idSolicitudActiva === sol.idSolicitud) telefonos.push(estado.telefonos[i]);
  }
  telefonos.sort(function (a, b) {
    return (a.fila || 0) - (b.fila || 0);
  });
  var vista = TT.vistaSolicitud_(sol, telefonos);
  vista.motivo = null;
  return TT.exito(vista, TT.estadoMutado_(estado));
};
