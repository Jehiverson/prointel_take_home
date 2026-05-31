'use strict';

/**
 * Global Jest teardown helper.
 *
 * Closes the mssql connection pool so Jest can exit cleanly after all tests.
 * Called explicitly via `afterAll(() => closePool())` in each test file, or can
 * be referenced as `globalTeardown` in jest config if preferred.
 *
 * Usage inside a test file:
 *
 *   const { closePool } = require('../tests/setup');
 *   afterAll(closePool);
 *
 * The pool is lazily initialised (only created when the first DB query runs),
 * so calling closePool() when no connection was opened is a safe no-op.
 */

const { closePool } = require('../src/config/db');

module.exports = { closePool };
