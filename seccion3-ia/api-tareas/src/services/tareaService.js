'use strict';

const repo = require('../repositories/tareaRepository');
const { AppError, VALIDATION_ERROR, NOT_FOUND, INVALID_TRANSITION, MISSING_PARAMETER } = require('../errors/AppError');

const VALID_PRIORITIES = ['BAJA', 'MEDIA', 'ALTA'];

const VALID_STATES = ['PENDIENTE', 'EN_PROGRESO', 'COMPLETADA', 'CANCELADA'];

/** Allowed transitions: key → set of valid next states */
const TRANSITIONS = {
  PENDIENTE:   new Set(['EN_PROGRESO', 'CANCELADA']),
  EN_PROGRESO: new Set(['COMPLETADA', 'CANCELADA', 'PENDIENTE']),
  COMPLETADA:  new Set(),
  CANCELADA:   new Set(),
};

// ─── createTarea ─────────────────────────────────────────────────────────────

async function createTarea(body) {
  const { titulo, descripcion, prioridad, idResponsable, fechaLimite } = body;
  const details = [];

  if (!titulo || typeof titulo !== 'string' || titulo.trim() === '') {
    details.push({ field: 'titulo', message: 'titulo es obligatorio y no puede estar vacío' });
  }

  if (!prioridad) {
    details.push({ field: 'prioridad', message: 'prioridad es obligatoria' });
  } else if (!VALID_PRIORITIES.includes(prioridad)) {
    details.push({ field: 'prioridad', message: `prioridad debe ser una de: ${VALID_PRIORITIES.join(', ')}` });
  }

  if (!idResponsable) {
    details.push({ field: 'idResponsable', message: 'idResponsable es obligatorio' });
  } else if (!Number.isInteger(Number(idResponsable)) || Number(idResponsable) <= 0) {
    details.push({ field: 'idResponsable', message: 'idResponsable debe ser un entero positivo' });
  }

  if (!fechaLimite) {
    details.push({ field: 'fechaLimite', message: 'fechaLimite es obligatoria' });
  } else {
    const fl = new Date(fechaLimite);
    if (isNaN(fl.getTime())) {
      details.push({ field: 'fechaLimite', message: 'fechaLimite no es una fecha válida' });
    } else {
      // Compare as date-only (strip time) to allow today
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      fl.setUTCHours(0, 0, 0, 0);
      if (fl < today) {
        details.push({ field: 'fechaLimite', message: 'fechaLimite no puede ser una fecha pasada' });
      }
    }
  }

  if (details.length) {
    const err = new AppError('Datos de entrada inválidos', 422, VALIDATION_ERROR);
    err.details = details;
    throw err;
  }

  // Validate responsable exists and is active
  const usuario = await repo.findUsuarioActivo(idResponsable);
  if (!usuario) {
    throw new AppError(`Usuario con id ${idResponsable} no encontrado o no activo`, 404, NOT_FOUND);
  }

  return repo.create({ titulo, descripcion, prioridad, idResponsable, fechaLimite });
}

// ─── listTareas ───────────────────────────────────────────────────────────────

async function listTareas(query) {
  const { estado, responsable, desde, hasta } = query;
  const page  = Math.max(1, parseInt(query.page  || '1',  10));
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '10', 10)));

  // Validate optional filters
  if (estado && !VALID_STATES.includes(estado)) {
    const err = new AppError(`estado debe ser uno de: ${VALID_STATES.join(', ')}`, 422, VALIDATION_ERROR);
    err.details = [{ field: 'estado', message: err.message }];
    throw err;
  }

  const { data, total } = await repo.findAll({ estado, responsable, desde, hasta, page, limit });

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// ─── getTarea ─────────────────────────────────────────────────────────────────

async function getTarea(id) {
  const tarea = await repo.findById(id);
  if (!tarea) {
    throw new AppError(`Tarea con id ${id} no encontrada`, 404, NOT_FOUND);
  }
  return tarea;
}

// ─── cambiarEstado ────────────────────────────────────────────────────────────

async function cambiarEstado(id, body) {
  const { estadoNuevo, motivoCambio } = body;

  if (!estadoNuevo) {
    throw new AppError('estadoNuevo es obligatorio', 400, MISSING_PARAMETER);
  }
  if (!VALID_STATES.includes(estadoNuevo)) {
    const err = new AppError(`estadoNuevo debe ser uno de: ${VALID_STATES.join(', ')}`, 422, VALIDATION_ERROR);
    err.details = [{ field: 'estadoNuevo', message: err.message }];
    throw err;
  }

  const tarea = await repo.findById(id);
  if (!tarea) {
    throw new AppError(`Tarea con id ${id} no encontrada`, 404, NOT_FOUND);
  }

  const estadoActual = tarea.estado;

  if (!TRANSITIONS[estadoActual].has(estadoNuevo)) {
    throw new AppError(
      `Transición inválida: ${estadoActual} → ${estadoNuevo}`,
      409,
      INVALID_TRANSITION,
    );
  }

  return repo.updateEstado(id, { estadoNuevo, estadoAnterior: estadoActual, motivoCambio });
}

// ─── getResumen ───────────────────────────────────────────────────────────────

async function getResumen(query) {
  const { responsable } = query;

  if (!responsable) {
    throw new AppError('El parámetro responsable es obligatorio', 400, MISSING_PARAMETER);
  }

  const idResponsable = Number(responsable);
  if (!Number.isInteger(idResponsable) || idResponsable <= 0) {
    const err = new AppError('responsable debe ser un entero positivo', 400, VALIDATION_ERROR);
    err.details = [{ field: 'responsable', message: err.message }];
    throw err;
  }

  const data = await repo.getResumen(idResponsable);
  if (!data) {
    throw new AppError(`Usuario con id ${idResponsable} no encontrado o no activo`, 404, NOT_FOUND);
  }

  return data;
}

module.exports = { createTarea, listTareas, getTarea, cambiarEstado, getResumen };
