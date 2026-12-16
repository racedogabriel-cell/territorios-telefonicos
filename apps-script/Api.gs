/**
 * Funciones públicas de Apps Script y entrada de la Web App.
 * El frontend todavía no llama a esta API.
 */
var TT = TT || {};

TT.generarIdServidor_ = function (prefijo) {
  return prefijo + Utilities.getUuid();
};

TT.obtenerSpreadsheetWeb_ = function () {
  var id = PropertiesService.getScriptProperties().getProperty(TT.PROPIEDAD_SPREADSHEET_ID);
  if (!id) {
    throw new Error(
      'Falta SPREADSHEET_ID. Desde la hoja, ejecutá inicializarSistema o configurarSpreadsheetId.',
    );
  }
  return SpreadsheetApp.openById(id);
};

TT.obtenerSpreadsheetAdmin_ = function () {
  var id = PropertiesService.getScriptProperties().getProperty(TT.PROPIEDAD_SPREADSHEET_ID);
  if (id) return SpreadsheetApp.openById(id);
  var activo = SpreadsheetApp.getActive();
  if (!activo) {
    throw new Error('No hay una hoja activa ni SPREADSHEET_ID configurado.');
  }
  return activo;
};

TT.recordarSpreadsheet_ = function (ss) {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty(TT.PROPIEDAD_SPREADSHEET_ID)) {
    props.setProperty(TT.PROPIEDAD_SPREADSHEET_ID, ss.getId());
  }
};

TT.conBloqueo_ = function (fn) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (e) {
    return {
      ok: false,
      error: 'BLOQUEO',
      mensaje: 'El sistema está ocupado. Intentá de nuevo en unos segundos.',
    };
  }
  try {
    return fn();
  } catch (e) {
    return {
      ok: false,
      error: 'INTERNO',
      mensaje: e && e.message ? String(e.message) : 'Error interno.',
    };
  } finally {
    lock.releaseLock();
  }
};

TT.operacionWeb_ = function (idDispositivo, token, mutador) {
  return TT.conBloqueo_(function () {
    var ss = TT.obtenerSpreadsheetWeb_();
    var estado = TT.cargarEstado_(ss);
    var autorizaciones = TT.leerAutorizaciones_(ss);
    var acceso = TT.validarTokenEnEstado(estado, autorizaciones, {
      idDispositivo: idDispositivo,
      token: token,
      hash: TT.hashTexto_,
    });
    if (!acceso.ok) return TT.respuestaPublica_(acceso);
    var resultado = mutador(estado);
    if (resultado && resultado.persistir) TT.guardarEstado_(ss, estado);
    return TT.respuestaPublica_(resultado);
  });
};

function inicializarSistema() {
  return TT.conBloqueo_(function () {
    var ss = TT.obtenerSpreadsheetAdmin_();
    TT.recordarSpreadsheet_(ss);
    return TT.inicializarSpreadsheet_(ss);
  });
}

function configurarSpreadsheetId(id) {
  var limpio = TT.aTexto(id);
  if (!/^[a-zA-Z0-9_-]{20,}$/.test(limpio)) {
    throw new Error('El ID de la hoja no es válido.');
  }
  PropertiesService.getScriptProperties().setProperty(TT.PROPIEDAD_SPREADSHEET_ID, limpio);
  return { ok: true, mensaje: 'SPREADSHEET_ID guardado.' };
}

function sincronizarTelefonos() {
  return TT.conBloqueo_(function () {
    var ss = TT.obtenerSpreadsheetAdmin_();
    TT.recordarSpreadsheet_(ss);
    var estado = TT.cargarEstado_(ss);
    var asignados = TT.sincronizarIdentidades(estado, new Date(), TT.generarIdServidor_);
    if (asignados > 0) TT.guardarEstado_(ss, estado);
    return { ok: true, identificadoresAsignados: asignados };
  });
}

function consultarAcceso() {
  try {
    var ss = TT.obtenerSpreadsheetWeb_();
    var estado = TT.cargarEstado_(ss);
    var pin = TT.aTexto(estado.config && estado.config.PINAcceso);
    return { ok: true, data: { pinConfigurado: TT.pinConFormato_(pin) } };
  } catch (e) {
    return {
      ok: false,
      error: 'INTERNO',
      mensaje: e && e.message ? String(e.message) : 'No se pudo consultar el acceso.',
    };
  }
}

function autorizarAcceso(idDispositivo, pin) {
  return TT.conBloqueo_(function () {
    var ss = TT.obtenerSpreadsheetWeb_();
    var estado = TT.cargarEstado_(ss);
    var autorizaciones = TT.leerAutorizaciones_(ss);
    var resultado = TT.autorizarAccesoEnEstado(estado, autorizaciones, {
      idDispositivo: idDispositivo,
      pin: pin,
      ahora: new Date(),
      generarToken: TT.generarToken_,
      hash: TT.hashTexto_,
    });
    if (resultado && resultado.persistir) TT.guardarAutorizaciones_(ss, autorizaciones);
    return TT.respuestaPublica_(resultado);
  });
}

function solicitarNumeros(idDispositivo, nombreUsuario, token) {
  return TT.operacionWeb_(idDispositivo, token, function (estado) {
    return TT.solicitarNumerosEnEstado(estado, {
      idDispositivo: idDispositivo,
      nombreUsuario: nombreUsuario,
      ahora: new Date(),
      generarId: TT.generarIdServidor_,
    });
  });
}

function registrarEstado(idDispositivo, idTelefono, estado, token) {
  return TT.operacionWeb_(idDispositivo, token, function (estadoHoja) {
    return TT.registrarEstadoEnEstado(estadoHoja, {
      idDispositivo: idDispositivo,
      idTelefono: idTelefono,
      estado: estado,
      ahora: new Date(),
      generarId: TT.generarIdServidor_,
    });
  });
}

function finalizarGestion(idDispositivo, token) {
  return TT.operacionWeb_(idDispositivo, token, function (estado) {
    return TT.finalizarGestionEnEstado(estado, {
      idDispositivo: idDispositivo,
      ahora: new Date(),
    });
  });
}

function obtenerGestionActiva(idDispositivo, token) {
  return TT.operacionWeb_(idDispositivo, token, function (estado) {
    return TT.obtenerGestionActivaEnEstado(estado, {
      idDispositivo: idDispositivo,
      ahora: new Date(),
    });
  });
}

function limpiarReservasVencidas() {
  return TT.conBloqueo_(function () {
    var ss = TT.obtenerSpreadsheetWeb_();
    var estado = TT.cargarEstado_(ss);
    var resumen = TT.limpiarVencidasEnEstado(estado, new Date());
    if (TT.estadoMutado_(estado)) TT.guardarEstado_(ss, estado);
    return TT.respuestaPublica_(TT.exito(resumen, false));
  });
}

function revisarEstructura() {
  var ss = TT.obtenerSpreadsheetAdmin_();
  var modelo = TT.leerModelo_(ss);
  var plan = TT.planificarInicializacion(modelo);
  var faltantes = [];
  plan.crearHojas.forEach(function (h) {
    faltantes.push('Falta la hoja ' + h.nombre);
  });
  plan.completarEncabezados.forEach(function (h) {
    faltantes.push('Encabezados incompletos en ' + h.nombre);
  });
  plan.insertarConfig.forEach(function (c) {
    faltantes.push('Falta la configuración ' + c.clave);
  });

  var telefonosConNumero = 0;
  var hoja = ss.getSheetByName(TT.HOJAS.TELEFONOS);
  if (hoja && hoja.getLastRow() > 1 && hoja.getLastColumn() > 0) {
    var headers = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
    var col = TT.indiceColumnas_(headers).Telefono;
    if (col) {
      var vals = hoja.getRange(2, col, hoja.getLastRow() - 1, 1).getValues();
      vals.forEach(function (fila) {
        if (TT.aTexto(fila[0])) telefonosConNumero += 1;
      });
    }
  }

  return {
    ok: faltantes.length === 0,
    faltantes: faltantes,
    configuracion: (function () {
      var copia = {};
      Object.keys(modelo.config).forEach(function (clave) {
        if (clave === 'PINAcceso') return;
        copia[clave] = modelo.config[clave];
      });
      return copia;
    })(),
    pinConfigurado: TT.pinConFormato_(TT.aTexto(modelo.config && modelo.config.PINAcceso)),
    telefonosConNumero: telefonosConNumero,
    mensaje: faltantes.length
      ? 'Hay que inicializar o completar la estructura.'
      : 'Estructura lista. Los teléfonos se pegan en la columna Telefono.',
  };
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Territorios telefónicos')
    .addItem('Inicializar sistema', 'inicializarSistema')
    .addItem('Sincronizar teléfonos', 'sincronizarTelefonos')
    .addItem('Limpiar reservas vencidas', 'limpiarReservasVencidas')
    .addItem('Revisar estructura', 'revisarEstructura')
    .addToUi();
}

TT.leerCuerpo_ = function (e) {
  if (e && e.postData && e.postData.contents) {
    if (e.postData.contents.length > 100000) {
      throw new Error('cuerpo');
    }
    return JSON.parse(e.postData.contents);
  }
  if (e && e.parameter) return e.parameter;
  return {};
};

TT.despachar_ = function (cuerpo) {
  if (!cuerpo || typeof cuerpo !== 'object') {
    return { ok: false, error: 'ENTRADA_INVALIDA', mensaje: 'No se pudo leer la solicitud.' };
  }
  var accion = TT.aTexto(cuerpo.accion || cuerpo.action);
  if (accion === 'consultarAcceso') return consultarAcceso();
  if (accion === 'autorizarAcceso') return autorizarAcceso(cuerpo.idDispositivo, cuerpo.pin);
  if (accion === 'solicitarNumeros') {
    return solicitarNumeros(cuerpo.idDispositivo, cuerpo.nombreUsuario, cuerpo.token);
  }
  if (accion === 'registrarEstado') {
    return registrarEstado(cuerpo.idDispositivo, cuerpo.idTelefono, cuerpo.estado, cuerpo.token);
  }
  if (accion === 'finalizarGestion') return finalizarGestion(cuerpo.idDispositivo, cuerpo.token);
  if (accion === 'obtenerGestionActiva') return obtenerGestionActiva(cuerpo.idDispositivo, cuerpo.token);
  return { ok: false, error: 'ENTRADA_INVALIDA', mensaje: 'Acción no reconocida.' };
};

TT.json_ = function (obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
};

function doGet() {
  return TT.json_({
    ok: true,
    data: { servicio: 'territorios-telefonicos', listo: true },
  });
}

function doPost(e) {
  try {
    return TT.json_(TT.despachar_(TT.leerCuerpo_(e)));
  } catch (err) {
    return TT.json_({
      ok: false,
      error: 'ENTRADA_INVALIDA',
      mensaje: 'No se pudo leer la solicitud.',
    });
  }
}
