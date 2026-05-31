'use strict';

const { getPool, sql } = require('../config/db');

/**
 * Insert a new Tarea and return it.
 */
async function create({ titulo, descripcion, prioridad, idResponsable, fechaLimite }) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('titulo',        sql.NVarChar(200),  titulo.trim())
    .input('descripcion',   sql.NVarChar(2000), descripcion ?? null)
    .input('prioridad',     sql.VarChar(10),    prioridad)
    .input('idResponsable', sql.Int,            Number(idResponsable))
    .input('fechaLimite',   sql.Date,           new Date(fechaLimite))
    .query(`
      INSERT INTO Tarea (titulo, descripcion, prioridad, idResponsable, fechaLimite, fechaCreacion, fechaActualizacion)
      OUTPUT INSERTED.*
      VALUES (@titulo, @descripcion, @prioridad, @idResponsable, @fechaLimite, GETUTCDATE(), GETUTCDATE())
    `);
  return result.recordset[0];
}

/**
 * Find a single active Usuario by id.
 */
async function findUsuarioActivo(idUsuario) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('id', sql.Int, Number(idUsuario))
    .query('SELECT id, nombre, email FROM Usuario WHERE id = @id AND activo = 1');
  return result.recordset[0] || null;
}

/**
 * Paginated list of Tareas with optional filters.
 */
async function findAll({ estado, responsable, desde, hasta, page, limit }) {
  const offset = (page - 1) * limit;
  const pool = await getPool();
  const request = pool
    .request()
    .input('lim',    sql.Int, limit)
    .input('offset', sql.Int, offset);

  const conditions = [];

  if (estado) {
    request.input('estado', sql.VarChar(20), estado);
    conditions.push('t.estado = @estado');
  }
  if (responsable) {
    request.input('responsable', sql.Int, Number(responsable));
    conditions.push('t.idResponsable = @responsable');
  }
  if (desde) {
    request.input('desde', sql.DateTime2, new Date(desde));
    conditions.push('t.fechaCreacion >= @desde');
  }
  if (hasta) {
    request.input('hasta', sql.DateTime2, new Date(hasta));
    conditions.push('t.fechaCreacion <= @hasta');
  }

  const whereClause = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  const result = await request.query(`
    SELECT
      t.id, t.titulo, t.descripcion, t.prioridad, t.estado,
      t.idResponsable, u.nombre AS responsableNombre,
      t.fechaLimite, t.fechaCreacion, t.fechaActualizacion, t.fechaCompletada
    FROM Tarea t
    LEFT JOIN Usuario u ON u.id = t.idResponsable
    ${whereClause}
    ORDER BY t.fechaCreacion DESC
    OFFSET @offset ROWS FETCH NEXT @lim ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM Tarea t
    ${whereClause};
  `);

  const data  = result.recordsets[0];
  const total = result.recordsets[1][0].total;

  return { data, total };
}

/**
 * Find a single Tarea by id.
 */
async function findById(id) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('id', sql.Int, Number(id))
    .query(`
      SELECT
        t.id, t.titulo, t.descripcion, t.prioridad, t.estado,
        t.idResponsable, u.nombre AS responsableNombre,
        t.fechaLimite, t.fechaCreacion, t.fechaActualizacion, t.fechaCompletada
      FROM Tarea t
      LEFT JOIN Usuario u ON u.id = t.idResponsable
      WHERE t.id = @id
    `);
  return result.recordset[0] || null;
}

/**
 * Atomically update Tarea.estado and insert into HistorialEstado.
 * Returns { tarea, historial }.
 */
async function updateEstado(id, { estadoNuevo, estadoAnterior, motivoCambio }) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  let begun = false;
  await transaction.begin();
  begun = true;

  try {
    const fechaCompletada = estadoNuevo === 'COMPLETADA'
      ? 'GETUTCDATE()'
      : 'NULL';

    // Build update query — fechaCompletada is a SQL expression, not user input
    const updateResult = await transaction
      .request()
      .input('id',          sql.Int,       Number(id))
      .input('estadoNuevo', sql.VarChar(20), estadoNuevo)
      .query(`
        UPDATE Tarea
        SET estado             = @estadoNuevo,
            fechaActualizacion = GETUTCDATE(),
            fechaCompletada    = ${fechaCompletada}
        WHERE id = @id;

        SELECT
          t.id, t.titulo, t.descripcion, t.prioridad, t.estado,
          t.idResponsable, u.nombre AS responsableNombre,
          t.fechaLimite, t.fechaCreacion, t.fechaActualizacion, t.fechaCompletada
        FROM Tarea t
        LEFT JOIN Usuario u ON u.id = t.idResponsable
        WHERE t.id = @id;
      `);

    const historialResult = await transaction
      .request()
      .input('idTarea',        sql.Int,          Number(id))
      .input('estadoAnterior', sql.VarChar(20),   estadoAnterior)
      .input('estadoNuevo',    sql.VarChar(20),   estadoNuevo)
      .input('motivoCambio',   sql.NVarChar(500), motivoCambio ?? null)
      .query(`
        INSERT INTO HistorialEstado (idTarea, estadoAnterior, estadoNuevo, fechaCambio, motivoCambio)
        OUTPUT INSERTED.*
        VALUES (@idTarea, @estadoAnterior, @estadoNuevo, GETUTCDATE(), @motivoCambio)
      `);

    await transaction.commit();

    const tarea     = updateResult.recordsets[0][0];
    const historial = historialResult.recordset[0];
    return { tarea, historial };
  } catch (err) {
    if (begun) {
      try { await transaction.rollback(); } catch (_) { /* already rolled back */ }
    }
    throw err;
  }
}

/**
 * Summary for a responsable over the last 30 days.
 */
async function getResumen(idResponsable) {
  const pool = await getPool();

  // Verify user exists and is active
  const userResult = await pool
    .request()
    .input('id', sql.Int, Number(idResponsable))
    .query('SELECT id, nombre FROM Usuario WHERE id = @id AND activo = 1');

  const usuario = userResult.recordset[0] || null;

  if (!usuario) return null;

  const statsResult = await pool
    .request()
    .input('id', sql.Int, Number(idResponsable))
    .query(`
      SELECT
        SUM(CASE WHEN estado = 'PENDIENTE'    THEN 1 ELSE 0 END) AS PENDIENTE,
        SUM(CASE WHEN estado = 'EN_PROGRESO'  THEN 1 ELSE 0 END) AS EN_PROGRESO,
        SUM(CASE WHEN estado = 'COMPLETADA'   THEN 1 ELSE 0 END) AS COMPLETADA,
        SUM(CASE WHEN estado = 'CANCELADA'    THEN 1 ELSE 0 END) AS CANCELADA,
        AVG(
          CASE
            WHEN estado = 'COMPLETADA' AND fechaCompletada IS NOT NULL
            THEN CAST(DATEDIFF(DAY, fechaCreacion, fechaCompletada) AS FLOAT)
            ELSE NULL
          END
        ) AS promedioDiasCompletada
      FROM Tarea
      WHERE idResponsable = @id
        AND fechaCreacion >= DATEADD(DAY, -30, GETUTCDATE())
    `);

  const row = statsResult.recordset[0];

  return {
    responsable: usuario,
    periodo: { dias: 30 },
    resumen: {
      PENDIENTE:   row.PENDIENTE   || 0,
      EN_PROGRESO: row.EN_PROGRESO || 0,
      COMPLETADA:  row.COMPLETADA  || 0,
      CANCELADA:   row.CANCELADA   || 0,
    },
    promedioDiasCompletada: row.promedioDiasCompletada ?? null,
  };
}

module.exports = { create, findUsuarioActivo, findAll, findById, updateEstado, getResumen };
