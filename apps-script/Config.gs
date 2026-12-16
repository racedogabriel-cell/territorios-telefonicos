/**
 * Constantes del backend. La lógica crítica no vive en el frontend.
 */
var TT = TT || {};

TT.HOJAS = {
  TELEFONOS: 'Telefonos',
  SOLICITUDES: 'Solicitudes',
  HISTORIAL: 'Historial',
  CONFIGURACION: 'Configuracion',
  AUTORIZACIONES: 'Autorizaciones',
};

TT.COLUMNAS_TELEFONOS = [
  'IdTelefono',
  'Telefono',
  'FechaAlta',
  'UltimaAccion',
  'UltimoEstado',
  'IdSolicitudActiva',
  'IdDispositivoReserva',
  'FechaVencimientoReserva',
  'EstadoReserva',
];

TT.COLUMNAS_SOLICITUDES = [
  'IdSolicitud',
  'IdDispositivo',
  'NombreUsuario',
  'FechaSolicitud',
  'FechaVencimiento',
  'EstadoSolicitud',
  'CantidadSolicitada',
  'CantidadAsignada',
  'FechaFinalizacion',
];

TT.COLUMNAS_HISTORIAL = [
  'IdRegistro',
  'IdTelefono',
  'Telefono',
  'IdSolicitud',
  'IdDispositivo',
  'NombreUsuario',
  'EstadoAnterior',
  'EstadoNuevo',
  'FechaHora',
];

TT.COLUMNAS_CONFIGURACION = ['Clave', 'Valor'];

TT.COLUMNAS_AUTORIZACIONES = ['IdDispositivo', 'TokenHash', 'PinHuella', 'FechaCreacion'];

TT.MAPA_AUTORIZACION = [
  ['IdDispositivo', 'idDispositivo', 'texto'],
  ['TokenHash', 'tokenHash', 'texto'],
  ['PinHuella', 'pinHuella', 'texto'],
  ['FechaCreacion', 'fechaCreacion', 'fecha'],
];

TT.MAPA_TELEFONO = [
  ['IdTelefono', 'idTelefono', 'texto'],
  ['Telefono', 'telefono', 'texto'],
  ['FechaAlta', 'fechaAlta', 'fecha'],
  ['UltimaAccion', 'ultimaAccion', 'fecha'],
  ['UltimoEstado', 'ultimoEstado', 'texto'],
  ['IdSolicitudActiva', 'idSolicitudActiva', 'texto'],
  ['IdDispositivoReserva', 'idDispositivoReserva', 'texto'],
  ['FechaVencimientoReserva', 'fechaVencimientoReserva', 'fecha'],
  ['EstadoReserva', 'estadoReserva', 'texto'],
];

TT.MAPA_SOLICITUD = [
  ['IdSolicitud', 'idSolicitud', 'texto'],
  ['IdDispositivo', 'idDispositivo', 'texto'],
  ['NombreUsuario', 'nombreUsuario', 'texto'],
  ['FechaSolicitud', 'fechaSolicitud', 'fecha'],
  ['FechaVencimiento', 'fechaVencimiento', 'fecha'],
  ['EstadoSolicitud', 'estadoSolicitud', 'texto'],
  ['CantidadSolicitada', 'cantidadSolicitada', 'numero'],
  ['CantidadAsignada', 'cantidadAsignada', 'numero'],
  ['FechaFinalizacion', 'fechaFinalizacion', 'fecha'],
];

TT.MAPA_HISTORIAL = [
  ['IdRegistro', 'idRegistro', 'texto'],
  ['IdTelefono', 'idTelefono', 'texto'],
  ['Telefono', 'telefono', 'texto'],
  ['IdSolicitud', 'idSolicitud', 'texto'],
  ['IdDispositivo', 'idDispositivo', 'texto'],
  ['NombreUsuario', 'nombreUsuario', 'texto'],
  ['EstadoAnterior', 'estadoAnterior', 'texto'],
  ['EstadoNuevo', 'estadoNuevo', 'texto'],
  ['FechaHora', 'fechaHora', 'fecha'],
];

TT.ESTADOS_GESTION = [
  'Sin llamar',
  'Atendió',
  'No atendió',
  'No corresponde',
  'No llamar',
  'Revisita',
];

TT.ESTADO_PENDIENTE = 'Sin llamar';

/** Estado de gestión → clave de configuración con la ventana de exclusión. */
TT.MOTIVOS_EXCLUSION = {
  'No corresponde': 'ExclusionNoCorrespondeDias',
  'No llamar': 'ExclusionNoLlamarDias',
  Atendió: 'ExclusionAtendioDias',
  Revisita: 'ExclusionRevisitaDias',
};

TT.ESTADOS_SOLICITUD = {
  ACTIVA: 'Activa',
  FINALIZADA: 'Finalizada',
  VENCIDA: 'Vencida',
};

TT.ESTADO_RESERVA = {
  LIBRE: 'Libre',
  RESERVADO: 'Reservado',
};

TT.DEFAULTS = {
  CantidadPorSolicitud: 10,
  DuracionReservaMinutos: 180,
  ExclusionNoCorrespondeDias: 360,
  ExclusionNoLlamarDias: 360,
  ExclusionAtendioDias: 90,
  ExclusionRevisitaDias: 180,
  PINAcceso: '',
};

TT.PROPIEDAD_SPREADSHEET_ID = 'SPREADSHEET_ID';
TT.MS_DIA = 24 * 60 * 60 * 1000;
TT.MS_MINUTO = 60 * 1000;
