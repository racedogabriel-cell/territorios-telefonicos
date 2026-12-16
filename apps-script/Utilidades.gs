/**
 * Validación, fechas, mapeo de filas y plan de inicialización.
 * No escribe en la hoja.
 */
var TT = TT || {};

TT.aTexto = function (valor) {
  if (valor == null || valor === '') return '';
  if (typeof valor === 'number' && isFinite(valor)) {
    return String(Math.trunc(valor));
  }
  if (valor instanceof Date) return '';
  return String(valor).trim();
};

TT.aFecha = function (valor) {
  if (valor instanceof Date && !isNaN(valor.getTime())) return valor;
  if (valor == null || valor === '') return null;
  if (typeof valor === 'number') return null;
  var fecha = new Date(valor);
  if (isNaN(fecha.getTime())) return null;
  return fecha;
};

TT.aIso = function (fecha) {
  if (!(fecha instanceof Date) || isNaN(fecha.getTime())) return null;
  return fecha.toISOString();
};

TT.normalizarTelefono = function (valor) {
  var texto = TT.aTexto(valor);
  var digitos = texto.replace(/\D/g, '');
  return digitos || texto.toLowerCase();
};

TT.esEstadoPendiente = function (estado) {
  return !estado || estado === TT.ESTADO_PENDIENTE;
};

TT.leerEnteroConfig = function (config, clave, min, max) {
  var tiene =
    config && Object.prototype.hasOwnProperty.call(config, clave)
      ? Number(config[clave])
      : NaN;
  if (!isFinite(tiene)) return TT.DEFAULTS[clave];
  var entero = Math.floor(tiene);
  if (entero < min || entero > max) return TT.DEFAULTS[clave];
  return entero;
};

TT.configEfectiva = function (config) {
  return {
    CantidadPorSolicitud: TT.leerEnteroConfig(config, 'CantidadPorSolicitud', 1, 50),
    DuracionReservaMinutos: TT.leerEnteroConfig(config, 'DuracionReservaMinutos', 1, 180),
    ExclusionNoCorrespondeDias: TT.leerEnteroConfig(config, 'ExclusionNoCorrespondeDias', 0, 3650),
    ExclusionNoLlamarDias: TT.leerEnteroConfig(config, 'ExclusionNoLlamarDias', 0, 3650),
    ExclusionAtendioDias: TT.leerEnteroConfig(config, 'ExclusionAtendioDias', 0, 3650),
    ExclusionRevisitaDias: TT.leerEnteroConfig(config, 'ExclusionRevisitaDias', 0, 3650),
  };
};

TT.validarIdDispositivo = function (valor) {
  var id = TT.aTexto(valor);
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) {
    return { ok: false, mensaje: 'El identificador de dispositivo no es válido.' };
  }
  return { ok: true, valor: id };
};

TT.validarNombreUsuario = function (valor) {
  var nombre = TT.aTexto(valor).replace(/\s+/g, ' ');
  if (!nombre || nombre.length > 80) {
    return {
      ok: false,
      mensaje: 'El nombre del usuario es obligatorio (máximo 80 caracteres).',
    };
  }
  if (/[\u0000-\u001F]/.test(nombre)) {
    return { ok: false, mensaje: 'El nombre del usuario contiene caracteres no permitidos.' };
  }
  return { ok: true, valor: nombre };
};

TT.validarEstadoGestion = function (valor) {
  var estado = TT.aTexto(valor);
  if (TT.ESTADOS_GESTION.indexOf(estado) === -1) {
    return { ok: false, mensaje: 'El estado no está permitido.' };
  }
  return { ok: true, valor: estado };
};

TT.validarIdTelefono = function (valor) {
  var id = TT.aTexto(valor);
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(id)) {
    return { ok: false, mensaje: 'El identificador del teléfono no es válido.' };
  }
  return { ok: true, valor: id };
};

TT.indiceColumnas_ = function (headers) {
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    var nombre = String(headers[i] || '').trim();
    if (nombre && !Object.prototype.hasOwnProperty.call(map, nombre)) {
      map[nombre] = i + 1;
    }
  }
  return map;
};

TT.filaAObjeto = function (mapa, headers, row, fila) {
  var index = TT.indiceColumnas_(headers);
  var obj = { fila: fila };
  for (var i = 0; i < mapa.length; i++) {
    var def = mapa[i];
    var col = index[def[0]];
    var valor = col ? row[col - 1] : '';
    if (def[2] === 'fecha') obj[def[1]] = TT.aFecha(valor);
    else if (def[2] === 'numero') obj[def[1]] = valor === '' || valor == null ? 0 : Number(valor);
    else obj[def[1]] = TT.aTexto(valor);
  }
  return obj;
};

TT.objetoAFila = function (mapa, headers, obj) {
  return headers.map(function (h) {
    var nombre = String(h || '').trim();
    for (var i = 0; i < mapa.length; i++) {
      if (mapa[i][0] !== nombre) continue;
      var valor = obj[mapa[i][1]];
      if (mapa[i][2] === 'fecha') return valor || '';
      if (mapa[i][2] === 'numero') return valor == null || valor === '' ? 0 : Number(valor);
      return valor == null ? '' : valor;
    }
    return '';
  });
};

TT.camposDesdeMapa_ = function (mapa, obj) {
  var campos = {};
  for (var i = 0; i < mapa.length; i++) {
    var def = mapa[i];
    var valor = obj[def[1]];
    if (def[2] === 'fecha') campos[def[0]] = valor || '';
    else if (def[2] === 'numero') campos[def[0]] = valor == null || valor === '' ? 0 : Number(valor);
    else campos[def[0]] = valor == null ? '' : valor;
  }
  return campos;
};

TT.normalizarTelefonoCargado = function (tel) {
  tel.telefono = TT.aTexto(tel.telefono);
  tel.idTelefono = TT.aTexto(tel.idTelefono);
  tel.ultimoEstado = TT.aTexto(tel.ultimoEstado);
  tel.idSolicitudActiva = TT.aTexto(tel.idSolicitudActiva);
  tel.idDispositivoReserva = TT.aTexto(tel.idDispositivoReserva);
  var reserva = TT.aTexto(tel.estadoReserva).toLowerCase();
  if (reserva === 'reservado') tel.estadoReserva = TT.ESTADO_RESERVA.RESERVADO;
  else if (reserva === 'libre') tel.estadoReserva = TT.ESTADO_RESERVA.LIBRE;
  else tel.estadoReserva = tel.idSolicitudActiva ? TT.ESTADO_RESERVA.RESERVADO : TT.ESTADO_RESERVA.LIBRE;
  return tel;
};

TT.normalizarSolicitudCargada = function (sol) {
  sol.idSolicitud = TT.aTexto(sol.idSolicitud);
  sol.idDispositivo = TT.aTexto(sol.idDispositivo);
  sol.nombreUsuario = TT.aTexto(sol.nombreUsuario);
  sol.estadoSolicitud = TT.aTexto(sol.estadoSolicitud);
  return sol;
};

TT.planificarInicializacion = function (modelo) {
  var definiciones = [
    [TT.HOJAS.TELEFONOS, TT.COLUMNAS_TELEFONOS],
    [TT.HOJAS.SOLICITUDES, TT.COLUMNAS_SOLICITUDES],
    [TT.HOJAS.HISTORIAL, TT.COLUMNAS_HISTORIAL],
    [TT.HOJAS.CONFIGURACION, TT.COLUMNAS_CONFIGURACION],
    [TT.HOJAS.AUTORIZACIONES, TT.COLUMNAS_AUTORIZACIONES],
  ];
  var crearHojas = [];
  var completarEncabezados = [];
  var hojas = (modelo && modelo.hojas) || {};

  definiciones.forEach(function (def) {
    var nombre = def[0];
    var columnas = def[1];
    var actual = Object.prototype.hasOwnProperty.call(hojas, nombre) ? hojas[nombre] : null;
    if (!actual) {
      crearHojas.push({ nombre: nombre, encabezados: columnas.slice() });
      return;
    }
    var encabezados = (actual.encabezados || []).map(function (h) {
      return String(h || '').trim();
    });
    var presentes = encabezados.filter(function (h) {
      return !!h;
    });
    if (!presentes.length) {
      completarEncabezados.push({
        nombre: nombre,
        encabezados: columnas.slice(),
        modo: 'reemplazarFila1',
      });
      return;
    }
    var set = {};
    presentes.forEach(function (h) {
      set[h] = true;
    });
    var faltantes = columnas.filter(function (c) {
      return !set[c];
    });
    if (faltantes.length) {
      completarEncabezados.push({
        nombre: nombre,
        encabezados: faltantes.slice(),
        modo: 'agregar',
        desdeColumna: encabezados.length + 1,
      });
    }
  });

  var configActual = (modelo && modelo.config) || {};
  var insertarConfig = [];
  Object.keys(TT.DEFAULTS).forEach(function (clave) {
    if (!Object.prototype.hasOwnProperty.call(configActual, clave)) {
      insertarConfig.push({ clave: clave, valor: TT.DEFAULTS[clave] });
    }
  });

  return {
    crearHojas: crearHojas,
    completarEncabezados: completarEncabezados,
    insertarConfig: insertarConfig,
  };
};

TT.fallo = function (codigo, mensaje, extra) {
  var res = { ok: false, error: codigo, mensaje: mensaje, persistir: false };
  if (extra) {
    Object.keys(extra).forEach(function (k) {
      res[k] = extra[k];
    });
  }
  return res;
};

TT.exito = function (data, persistir) {
  return { ok: true, data: data, persistir: persistir !== false };
};

TT.respuestaPublica_ = function (resultado) {
  if (!resultado || typeof resultado !== 'object') {
    return { ok: false, error: 'INTERNO', mensaje: 'Sin respuesta del servidor.' };
  }
  var copia = { ok: !!resultado.ok };
  if (!resultado.ok) {
    copia.error = resultado.error || 'INTERNO';
    copia.mensaje = resultado.mensaje || 'No se pudo completar la operación.';
    if (resultado.data) copia.data = resultado.data;
    return copia;
  }
  copia.data = resultado.data || {};
  return copia;
};

TT.estadoMutado_ = function (estado) {
  var i;
  for (i = 0; i < estado.telefonos.length; i++) {
    if (estado.telefonos[i]._dirty) return true;
  }
  for (i = 0; i < estado.solicitudes.length; i++) {
    if (estado.solicitudes[i]._dirty || estado.solicitudes[i]._nuevo) return true;
  }
  for (i = 0; i < estado.historial.length; i++) {
    if (estado.historial[i]._nuevo) return true;
  }
  return false;
};

TT.crearGeneradorSecuencial_ = function () {
  var n = 0;
  return function (prefijo) {
    n += 1;
    return prefijo + String(n).padStart(4, '0');
  };
};
