'use strict';

const express = require('express');
const tareasRouter  = require('./routes/tareas');
const errorHandler  = require('./middleware/errorHandler');

const app = express();

app.use(express.json());

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Routes
app.use('/tareas', tareasRouter);

// 404 catch-all (must come after all routes)
app.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND', message: 'Ruta no encontrada' }));

// Centralized error handler (4 params — must be last)
app.use(errorHandler);

module.exports = app;
