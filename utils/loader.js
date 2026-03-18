const fs   = require('fs');
const path = require('path');

/**
 * Recursively collect all .js files under a directory.
 * Supports both:
 *   dir/{file.js}
 *   dir/{category}/{file.js}
 */
function getFiles(dir) {
  if (!fs.existsSync(dir)) return [];

  const results = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...getFiles(fullPath));          // recurse into category folders
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(fullPath);
    }
  }

  return results;
}

/**
 * Load all handler files from handlers/ directory.
 * Each handler file receives the client and is responsible for
 * loading its own slice (commands, events, etc.).
 */
function loadHandlers(client) {
  const handlersDir = path.join(__dirname, '..', 'handlers');
  const files = getFiles(handlersDir);

  for (const file of files) {
    const handler = require(file);
    if (typeof handler === 'function') {
      handler(client);
      console.log(`[Handler] Loaded: ${path.relative(process.cwd(), file)}`);
    } else {
      console.warn(`[Handler] Skipped (no default function export): ${file}`);
    }
  }
}

module.exports = { getFiles, loadHandlers };
