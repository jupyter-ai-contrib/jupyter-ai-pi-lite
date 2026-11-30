/**
 * path-browserify, which has no `win32`: pi builds Windows paths when its
 * modules load, and never uses them in the browser.
 */
const path = require('path-browserify');

module.exports = { ...path, win32: path };
