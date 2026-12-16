/**
 * Elegibilidad y prioridad de asignación.
 * 1. Excluye rotación según todo el historial.
 * 2. Excluye reservados.
 * 3. Ordena por antigüedad de la última acción (sin acción primero).
 * 4. No usa azar.
 */
var TT = TT || {};

TT.estaExcluidoPorRotacion = function (telefono, historial, config, ahora) {
  var efectiva = TT.configEfectiva(config);
  for (var i = 0; i < historial.length; i++) {
    var reg = historial[i];
    if (reg.idTelefono !== telefono.idTelefono) continue;
    var clave = TT.MOTIVOS_EXCLUSION[reg.estadoNuevo];
    if (!clave) continue;
    if (!(reg.fechaHora instanceof Date) || isNaN(reg.fechaHora.getTime())) continue;
    var dias = efectiva[clave];
    var edad = ahora.getTime() - reg.fechaHora.getTime();
    if (edad < dias * TT.MS_DIA) return true;
  }
  return false;
};

TT.seleccionarElegibles = function (telefonos, historial, config, ahora) {
  var vistos = {};
  var candidatos = [];

  for (var i = 0; i < telefonos.length; i++) {
    var tel = telefonos[i];
    var clave = TT.normalizarTelefono(tel.telefono);
    if (!clave) continue;
    if (vistos[clave]) continue;
    vistos[clave] = true;
    if (tel.estadoReserva === TT.ESTADO_RESERVA.RESERVADO || tel.idSolicitudActiva) continue;
    if (TT.estaExcluidoPorRotacion(tel, historial, config, ahora)) continue;
    candidatos.push(tel);
  }

  candidatos.sort(function (a, b) {
    var aSin = !(a.ultimaAccion instanceof Date) || isNaN(a.ultimaAccion.getTime());
    var bSin = !(b.ultimaAccion instanceof Date) || isNaN(b.ultimaAccion.getTime());
    if (aSin !== bSin) return aSin ? -1 : 1;
    if (aSin && bSin) {
      var fa = a.fechaAlta instanceof Date && !isNaN(a.fechaAlta.getTime()) ? a.fechaAlta.getTime() : 0;
      var fb = b.fechaAlta instanceof Date && !isNaN(b.fechaAlta.getTime()) ? b.fechaAlta.getTime() : 0;
      if (fa !== fb) return fa - fb;
    } else {
      var da = a.ultimaAccion.getTime();
      var db = b.ultimaAccion.getTime();
      if (da !== db) return da - db;
    }
    return (a.fila || 0) - (b.fila || 0);
  });

  return candidatos;
};
