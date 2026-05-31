'use strict';

/**
 * Integration tests – GET /tareas/resumen?responsable=:id
 * HU-04 contract coverage
 *
 * Prerequisites:
 *  - SQL Server running with schema applied (sql/schema.sql + seed data)
 *  - .env with DB_* vars pointing to that instance
 *
 * Run: npm test
 */

require('dotenv').config();

const request    = require('supertest');
const app        = require('../src/app');
const { closePool } = require('../src/config/db');

afterAll(async () => {
  await closePool();
});

describe('GET /tareas/resumen', () => {

  // ── 400 – parámetro faltante ────────────────────────────────────────────────
  it('1. devuelve 400 con MISSING_PARAMETER cuando falta el parámetro responsable', async () => {
    const res = await request(app).get('/tareas/resumen');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'MISSING_PARAMETER');
    expect(res.body).toHaveProperty('message');
  });

  // ── 400 – responsable no numérico ───────────────────────────────────────────
  it('2. devuelve 400 con VALIDATION_ERROR cuando responsable no es un número (abc)', async () => {
    const res = await request(app).get('/tareas/resumen?responsable=abc');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'VALIDATION_ERROR');
  });

  // ── 400 – responsable no positivo ───────────────────────────────────────────
  it('3. devuelve 400 cuando responsable=0 (no es un entero positivo)', async () => {
    const res = await request(app).get('/tareas/resumen?responsable=0');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  // ── 404 – responsable inexistente ───────────────────────────────────────────
  it('4. devuelve 404 con NOT_FOUND cuando el responsable no existe (id=9999)', async () => {
    const res = await request(app).get('/tareas/resumen?responsable=9999');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error', 'NOT_FOUND');
  });

  // ── 200 – Ana García (id=1, activa, con tareas y COMPLETADAS) ───────────────
  it('5. devuelve 200 con resumen completo para Ana García (id=1, con COMPLETADAS)', async () => {
    const res = await request(app).get('/tareas/resumen?responsable=1');

    expect(res.status).toBe(200);

    // Estructura responsable
    expect(res.body).toHaveProperty('responsable');
    expect(res.body.responsable).toMatchObject({ id: 1, nombre: 'Ana García' });

    // Periodo
    expect(res.body).toHaveProperty('periodo');
    expect(res.body.periodo).toMatchObject({ dias: 30 });

    // Resumen contiene los 4 estados como keys
    expect(res.body).toHaveProperty('resumen');
    const { resumen } = res.body;
    expect(resumen).toHaveProperty('PENDIENTE');
    expect(resumen).toHaveProperty('EN_PROGRESO');
    expect(resumen).toHaveProperty('COMPLETADA');
    expect(resumen).toHaveProperty('CANCELADA');

    // Todos los valores son números
    expect(typeof resumen.PENDIENTE).toBe('number');
    expect(typeof resumen.EN_PROGRESO).toBe('number');
    expect(typeof resumen.COMPLETADA).toBe('number');
    expect(typeof resumen.CANCELADA).toBe('number');

    // Ana tiene COMPLETADAS → promedioDiasCompletada debe ser un number (no null)
    expect(res.body.promedioDiasCompletada).not.toBeNull();
    expect(res.body.promedioDiasCompletada).toEqual(expect.any(Number));
  });

  // ── 200 – Carlos Méndez (id=2, activo, sin COMPLETADAS en el período) ───────
  it('6. devuelve 200 con promedioDiasCompletada=null y COMPLETADA=0 para Carlos Méndez (id=2)', async () => {
    const res = await request(app).get('/tareas/resumen?responsable=2');

    expect(res.status).toBe(200);

    expect(res.body.responsable).toMatchObject({ id: 2, nombre: 'Carlos Méndez' });

    const { resumen } = res.body;
    expect(resumen).toHaveProperty('PENDIENTE');
    expect(resumen).toHaveProperty('EN_PROGRESO');
    expect(resumen).toHaveProperty('COMPLETADA', 0);
    expect(resumen).toHaveProperty('CANCELADA');

    // Sin COMPLETADAS → promedio debe ser null
    expect(res.body.promedioDiasCompletada).toBeNull();
  });

  // ── 404 – Lucía Torres (id=3, inactiva) ─────────────────────────────────────
  it('7. devuelve 404 para Lucía Torres (id=3, usuario inactivo)', async () => {
    const res = await request(app).get('/tareas/resumen?responsable=3');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error', 'NOT_FOUND');
  });

});
