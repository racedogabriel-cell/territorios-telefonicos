/**
 * PIN de acceso y tokens por dispositivo.
 * El PIN no sale del servidor. El token se guarda solo como hash.
 */
var TT = TT || {};

TT.pinConFormato_ = function (pin) {
  return !!pin && pin.length >= 4 && pin.length <= 32 && !/[\u0000-\u001F\s]/.test(pin);
};

TT.pinConfigurado_ = function (estado) {
  var pin = TT.aTexto(estado.config && estado.config.PINAcceso);
  if (!pin || !TT.pinConFormato_(pin)) {
    return TT.fallo(
      'FALTA_PIN',
      'Falta configurar PINAcceso en la hoja Configuracion. El acceso está bloqueado.',
    );
  }
  return { ok: true, valor: pin };
};

TT.buscarAutorizacion_ = function (autorizaciones, idDispositivo) {
  for (var i = 0; i < autorizaciones.length; i++) {
    if (autorizaciones[i].idDispositivo === idDispositivo) return autorizaciones[i];
  }
  return null;
};

TT.autorizarAccesoEnEstado = function (estado, autorizaciones, entrada) {
  entrada = entrada || {};
  var dispositivo = TT.validarIdDispositivo(entrada.idDispositivo);
  if (!dispositivo.ok) return TT.fallo('ENTRADA_INVALIDA', dispositivo.mensaje);
  var pinConfig = TT.pinConfigurado_(estado);
  if (!pinConfig.ok) return pinConfig;
  if (typeof entrada.hash !== 'function' || typeof entrada.generarToken !== 'function') {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la autorización.');
  }
  if (!(entrada.ahora instanceof Date) || isNaN(entrada.ahora.getTime())) {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la autorización.');
  }

  var pin = TT.aTexto(entrada.pin);
  if (!TT.pinConFormato_(pin) || entrada.hash(pin) !== entrada.hash(pinConfig.valor)) {
    return TT.fallo('PIN_INVALIDO', 'El PIN no es correcto.');
  }

  var token = TT.aTexto(entrada.generarToken());
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
    return TT.fallo('INTERNO', 'No se pudo crear la autorización.');
  }

  var existente = TT.buscarAutorizacion_(autorizaciones, dispositivo.valor);
  if (existente) {
    existente.tokenHash = entrada.hash(token);
    existente.pinHuella = entrada.hash(pinConfig.valor);
    existente.fechaCreacion = entrada.ahora;
    existente._dirty = true;
  } else {
    autorizaciones.push({
      fila: null,
      idDispositivo: dispositivo.valor,
      tokenHash: entrada.hash(token),
      pinHuella: entrada.hash(pinConfig.valor),
      fechaCreacion: entrada.ahora,
      _nuevo: true,
    });
  }

  return TT.exito({ token: token }, true);
};

TT.validarTokenEnEstado = function (estado, autorizaciones, entrada) {
  entrada = entrada || {};
  var dispositivo = TT.validarIdDispositivo(entrada.idDispositivo);
  if (!dispositivo.ok) return TT.fallo('ENTRADA_INVALIDA', dispositivo.mensaje);
  var pinConfig = TT.pinConfigurado_(estado);
  if (!pinConfig.ok) return pinConfig;
  if (typeof entrada.hash !== 'function') {
    return TT.fallo('INTERNO', 'El servidor no pudo preparar la autorización.');
  }

  var token = TT.aTexto(entrada.token);
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
    return TT.fallo('NO_AUTORIZADO', 'Tenés que ingresar el PIN para continuar.');
  }

  var fila = TT.buscarAutorizacion_(autorizaciones, dispositivo.valor);
  if (!fila || fila.tokenHash !== entrada.hash(token)) {
    return TT.fallo('NO_AUTORIZADO', 'Tenés que ingresar el PIN para continuar.');
  }
  if (fila.pinHuella !== entrada.hash(pinConfig.valor)) {
    return TT.fallo('NO_AUTORIZADO', 'El PIN cambió. Ingresalo de nuevo.');
  }
  return TT.exito({ idDispositivo: dispositivo.valor }, false);
};

TT.hashTexto_ = function (texto) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(texto),
    Utilities.Charset.UTF_8,
  );
  return digest
    .map(function (b) {
      var v = b < 0 ? b + 256 : b;
      var hex = v.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    })
    .join('');
};

TT.generarToken_ = function () {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
};
