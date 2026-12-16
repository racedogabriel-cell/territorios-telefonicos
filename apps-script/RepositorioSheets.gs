/**
 * Lectura y escritura de Google Sheets.
 * No decide elegibilidad ni vencimientos.
 */
var TT = TT || {};

TT.leerModelo_ = function (ss) {
  var nombres = [
    TT.HOJAS.TELEFONOS,
    TT.HOJAS.SOLICITUDES,
    TT.HOJAS.HISTORIAL,
    TT.HOJAS.CONFIGURACION,
  ];
  var hojas = {};
  nombres.forEach(function (nombre) {
    var sh = ss.getSheetByName(nombre);
    if (!sh) {
      hojas[nombre] = null;
      return;
    }
    if (sh.getLastRow() === 0 || sh.getLastColumn() === 0) {
      hojas[nombre] = { encabezados: [] };
      return;
    }
    hojas[nombre] = {
      encabezados: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0],
    };
  });

  var config = {};
  var cfg = ss.getSheetByName(TT.HOJAS.CONFIGURACION);
  if (cfg && cfg.getLastRow() > 1 && cfg.getLastColumn() >= 1) {
    var ancho = Math.max(cfg.getLastColumn(), 2);
    var vals = cfg.getRange(2, 1, cfg.getLastRow() - 1, ancho).getValues();
    vals.forEach(function (fila) {
      var clave = TT.aTexto(fila[0]);
      if (!/^[A-Za-z0-9_]+$/.test(clave)) return;
      config[clave] = fila[1];
    });
  }
  return { hojas: hojas, config: config };
};

TT.quitarHojaVaciaPorDefecto_ = function (ss) {
  var hojas = ss.getSheets();
  if (hojas.length < 2) return;
  for (var i = 0; i < hojas.length; i++) {
    var sh = hojas[i];
    var nombre = sh.getName();
    if (nombre !== 'Hoja 1' && nombre !== 'Sheet1') continue;
    if (sh.getLastRow() > 0) continue;
    if (ss.getSheets().length < 2) return;
    ss.deleteSheet(sh);
  }
};

TT.inicializarSpreadsheet_ = function (ss) {
  var plan = TT.planificarInicializacion(TT.leerModelo_(ss));
  var hojasCreadas = [];
  var encabezadosCompletados = [];
  var configInsertada = [];

  plan.crearHojas.forEach(function (item) {
    var sh = ss.insertSheet(item.nombre);
    sh.getRange(1, 1, 1, item.encabezados.length).setValues([item.encabezados]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, item.encabezados.length).setFontWeight('bold');
    if (item.nombre === TT.HOJAS.TELEFONOS) {
      sh.getRange(1, 2, sh.getMaxRows(), 1).setNumberFormat('@');
    }
    hojasCreadas.push(item.nombre);
  });

  plan.completarEncabezados.forEach(function (item) {
    var sh = ss.getSheetByName(item.nombre);
    if (item.modo === 'reemplazarFila1') {
      sh.getRange(1, 1, 1, item.encabezados.length).setValues([item.encabezados]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, item.encabezados.length).setFontWeight('bold');
    } else {
      sh.getRange(1, item.desdeColumna, 1, item.encabezados.length).setValues([item.encabezados]);
      sh.getRange(1, item.desdeColumna, 1, item.encabezados.length).setFontWeight('bold');
    }
    if (item.nombre === TT.HOJAS.TELEFONOS) {
      var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var col = TT.indiceColumnas_(headers).Telefono;
      if (col) sh.getRange(1, col, sh.getMaxRows(), 1).setNumberFormat('@');
    }
    encabezadosCompletados.push(item.nombre);
  });

  if (plan.insertarConfig.length) {
    var cfg = ss.getSheetByName(TT.HOJAS.CONFIGURACION);
    var start = Math.max(cfg.getLastRow(), 1) + 1;
    var rows = plan.insertarConfig.map(function (c) {
      return [c.clave, c.valor];
    });
    cfg.getRange(start, 1, rows.length, 2).setValues(rows);
    plan.insertarConfig.forEach(function (c) {
      configInsertada.push(c.clave);
    });
  }

  var cfgFormato = ss.getSheetByName(TT.HOJAS.CONFIGURACION);
  if (cfgFormato && cfgFormato.getLastColumn() > 0) {
    var headersCfg = cfgFormato.getRange(1, 1, 1, cfgFormato.getLastColumn()).getValues()[0];
    var colValor = TT.indiceColumnas_(headersCfg).Valor;
    if (colValor) cfgFormato.getRange(1, colValor, cfgFormato.getMaxRows(), 1).setNumberFormat('@');
  }

  TT.quitarHojaVaciaPorDefecto_(ss);

  return {
    ok: true,
    hojasCreadas: hojasCreadas,
    encabezadosCompletados: encabezadosCompletados,
    configInsertada: configInsertada,
    mensaje:
      'Sistema listo. Pegá los teléfonos en la columna Telefono, desde la fila 2. No completes a mano las columnas de reserva.',
  };
};

TT.leerTabla_ = function (ss, nombreHoja) {
  var sh = ss.getSheetByName(nombreHoja);
  if (!sh || sh.getLastColumn() < 1) return { headers: [], filas: [] };
  if (sh.getLastRow() < 2) {
    return { headers: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], filas: [] };
  }
  var values = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  return { headers: values[0], filas: values.slice(1) };
};

TT.leerTelefonos_ = function (ss) {
  var tabla = TT.leerTabla_(ss, TT.HOJAS.TELEFONOS);
  var lista = [];
  for (var i = 0; i < tabla.filas.length; i++) {
    var obj = TT.filaAObjeto(TT.MAPA_TELEFONO, tabla.headers, tabla.filas[i], i + 2);
    if (!obj.telefono && !obj.idTelefono) continue;
    TT.normalizarTelefonoCargado(obj);
    lista.push(obj);
  }
  return lista;
};

TT.leerSolicitudes_ = function (ss) {
  var tabla = TT.leerTabla_(ss, TT.HOJAS.SOLICITUDES);
  var lista = [];
  for (var i = 0; i < tabla.filas.length; i++) {
    var obj = TT.filaAObjeto(TT.MAPA_SOLICITUD, tabla.headers, tabla.filas[i], i + 2);
    if (!obj.idSolicitud) continue;
    TT.normalizarSolicitudCargada(obj);
    lista.push(obj);
  }
  return lista;
};

TT.leerHistorial_ = function (ss) {
  var tabla = TT.leerTabla_(ss, TT.HOJAS.HISTORIAL);
  var lista = [];
  for (var i = 0; i < tabla.filas.length; i++) {
    var obj = TT.filaAObjeto(TT.MAPA_HISTORIAL, tabla.headers, tabla.filas[i], i + 2);
    if (!obj.idRegistro && !obj.idTelefono) continue;
    lista.push(obj);
  }
  return lista;
};

TT.cargarEstado_ = function (ss) {
  var requeridas = [
    TT.HOJAS.TELEFONOS,
    TT.HOJAS.SOLICITUDES,
    TT.HOJAS.HISTORIAL,
    TT.HOJAS.CONFIGURACION,
  ];
  for (var i = 0; i < requeridas.length; i++) {
    if (!ss.getSheetByName(requeridas[i])) {
      throw new Error('Falta la hoja ' + requeridas[i] + '. Ejecutá inicializarSistema.');
    }
  }
  return {
    config: TT.leerModelo_(ss).config,
    telefonos: TT.leerTelefonos_(ss),
    solicitudes: TT.leerSolicitudes_(ss),
    historial: TT.leerHistorial_(ss),
  };
};

TT.escribirCeldas_ = function (sheet, colIndex, cambios) {
  if (!cambios.length) return;
  var celdas = 0;
  var maxFila = 2;
  for (var i = 0; i < cambios.length; i++) {
    if (cambios[i].fila > maxFila) maxFila = cambios[i].fila;
    celdas += Object.keys(cambios[i].campos).length;
  }

  if (celdas <= 40) {
    cambios.forEach(function (cambio) {
      Object.keys(cambio.campos).forEach(function (nombre) {
        var col = colIndex[nombre];
        if (!col) throw new Error('Falta la columna ' + nombre + '. Ejecutá inicializarSistema.');
        var valor = cambio.campos[nombre];
        sheet.getRange(cambio.fila, col).setValue(valor == null ? '' : valor);
      });
    });
    return;
  }

  var porColumna = {};
  cambios.forEach(function (cambio) {
    Object.keys(cambio.campos).forEach(function (nombre) {
      if (!porColumna[nombre]) porColumna[nombre] = {};
      porColumna[nombre][cambio.fila] = cambio.campos[nombre] == null ? '' : cambio.campos[nombre];
    });
  });

  Object.keys(porColumna).forEach(function (nombre) {
    var col = colIndex[nombre];
    if (!col) throw new Error('Falta la columna ' + nombre + '. Ejecutá inicializarSistema.');
    var range = sheet.getRange(2, col, maxFila - 1, 1);
    var values = range.getValues();
    var mapa = porColumna[nombre];
    Object.keys(mapa).forEach(function (filaStr) {
      values[Number(filaStr) - 2][0] = mapa[filaStr];
    });
    range.setValues(values);
  });
};

TT.guardarHistorialNuevo_ = function (ss, historial) {
  var nuevos = historial.filter(function (r) {
    return r._nuevo;
  });
  if (!nuevos.length) return;
  var sh = ss.getSheetByName(TT.HOJAS.HISTORIAL);
  var lastCol = Math.max(sh.getLastColumn(), TT.COLUMNAS_HISTORIAL.length);
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var matriz = nuevos.map(function (r) {
    return TT.objetoAFila(TT.MAPA_HISTORIAL, headers, r);
  });
  var start = sh.getLastRow() + 1;
  sh.getRange(start, 1, matriz.length, headers.length).setValues(matriz);
};

TT.guardarTelefonosDirty_ = function (ss, telefonos) {
  var dirty = telefonos.filter(function (t) {
    return t._dirty && t.fila;
  });
  if (!dirty.length) return;
  var sh = ss.getSheetByName(TT.HOJAS.TELEFONOS);
  var headers = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  var cambios = dirty.map(function (tel) {
    var campos = TT.camposDesdeMapa_(TT.MAPA_TELEFONO, tel);
    delete campos.Telefono;
    return { fila: tel.fila, campos: campos };
  });
  TT.escribirCeldas_(sh, TT.indiceColumnas_(headers), cambios);
};

TT.guardarSolicitudes_ = function (ss, solicitudes) {
  var nuevas = [];
  var existentes = [];
  solicitudes.forEach(function (sol) {
    if (sol._nuevo) nuevas.push(sol);
    else if (sol._dirty && sol.fila) existentes.push(sol);
  });
  if (!nuevas.length && !existentes.length) return;
  var sh = ss.getSheetByName(TT.HOJAS.SOLICITUDES);
  var lastCol = Math.max(sh.getLastColumn(), TT.COLUMNAS_SOLICITUDES.length);
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  if (nuevas.length) {
    var matriz = nuevas.map(function (sol) {
      return TT.objetoAFila(TT.MAPA_SOLICITUD, headers, sol);
    });
    var start = Math.max(sh.getLastRow(), 1) + 1;
    sh.getRange(start, 1, matriz.length, headers.length).setValues(matriz);
  }
  if (existentes.length) {
    var cambios = existentes.map(function (sol) {
      return { fila: sol.fila, campos: TT.camposDesdeMapa_(TT.MAPA_SOLICITUD, sol) };
    });
    TT.escribirCeldas_(sh, TT.indiceColumnas_(headers), cambios);
  }
};

TT.leerAutorizaciones_ = function (ss) {
  if (!ss.getSheetByName(TT.HOJAS.AUTORIZACIONES)) return [];
  var tabla = TT.leerTabla_(ss, TT.HOJAS.AUTORIZACIONES);
  var lista = [];
  for (var i = 0; i < tabla.filas.length; i++) {
    var obj = TT.filaAObjeto(TT.MAPA_AUTORIZACION, tabla.headers, tabla.filas[i], i + 2);
    if (!obj.idDispositivo) continue;
    lista.push(obj);
  }
  return lista;
};

TT.guardarAutorizaciones_ = function (ss, autorizaciones) {
  var nuevas = [];
  var existentes = [];
  autorizaciones.forEach(function (fila) {
    if (fila._nuevo) nuevas.push(fila);
    else if (fila._dirty && fila.fila) existentes.push(fila);
  });
  if (!nuevas.length && !existentes.length) return;
  var sh = ss.getSheetByName(TT.HOJAS.AUTORIZACIONES);
  if (!sh) {
    sh = ss.insertSheet(TT.HOJAS.AUTORIZACIONES);
    sh.getRange(1, 1, 1, TT.COLUMNAS_AUTORIZACIONES.length).setValues([TT.COLUMNAS_AUTORIZACIONES]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, TT.COLUMNAS_AUTORIZACIONES.length).setFontWeight('bold');
  }
  var lastCol = Math.max(sh.getLastColumn(), TT.COLUMNAS_AUTORIZACIONES.length);
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  if (nuevas.length) {
    var matriz = nuevas.map(function (fila) {
      return TT.objetoAFila(TT.MAPA_AUTORIZACION, headers, fila);
    });
    var start = Math.max(sh.getLastRow(), 1) + 1;
    sh.getRange(start, 1, matriz.length, headers.length).setValues(matriz);
  }
  if (existentes.length) {
    var cambios = existentes.map(function (fila) {
      return { fila: fila.fila, campos: TT.camposDesdeMapa_(TT.MAPA_AUTORIZACION, fila) };
    });
    TT.escribirCeldas_(sh, TT.indiceColumnas_(headers), cambios);
  }
};

TT.guardarEstado_ = function (ss, estado) {
  TT.guardarHistorialNuevo_(ss, estado.historial);
  TT.guardarTelefonosDirty_(ss, estado.telefonos);
  TT.guardarSolicitudes_(ss, estado.solicitudes);
  if (typeof SpreadsheetApp !== 'undefined') SpreadsheetApp.flush();
};
