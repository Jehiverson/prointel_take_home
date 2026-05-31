'use strict';

const { Router } = require('express');
const service = require('../services/tareaService');

const router = Router();

// ─── GET /tareas/resumen  (MUST be before /:id to avoid Express collision) ───
router.get('/resumen', async (req, res, next) => {
  try {
    const data = await service.getResumen(req.query);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ─── POST /tareas ─────────────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const tarea = await service.createTarea(req.body);
    res.status(201).json({ tarea });
  } catch (err) {
    next(err);
  }
});

// ─── GET /tareas ──────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const result = await service.listTareas(req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ─── GET /tareas/:id ──────────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'id debe ser un entero positivo' });
    }
    const tarea = await service.getTarea(id);
    res.json({ tarea });
  } catch (err) {
    next(err);
  }
});

// ─── PATCH /tareas/:id/estado ─────────────────────────────────────────────────
router.patch('/:id/estado', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'id debe ser un entero positivo' });
    }
    const result = await service.cambiarEstado(id, req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
