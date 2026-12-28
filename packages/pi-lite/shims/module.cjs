/**
 * pi-mcp requires `node:http` when it loads, for a server that it never opens
 * in the browser.
 */
const MODULES = { 'node:http': require('./empty.cjs') };

function notFound(id) {
  const error = new Error(`Cannot find module '${id}'`);
  error.code = 'MODULE_NOT_FOUND';
  return error;
}

function createRequire() {
  const resolve = id => {
    throw notFound(id);
  };
  const load = id => MODULES[id] ?? resolve(id);
  load.resolve = resolve;
  return load;
}

module.exports = { createRequire };
