const path = require('path');
const { getFiles } = require('../utils/loader');

/**
 * Events Handler
 * Scans events/ recursively and registers each event listener
 * onto the client.
 *
 * Supported structures:
 *   events/{file.js}
 *   events/{category}/{file.js}
 *
 * Each event file must export:
 *   { name, once (optional), execute }
 */
module.exports = (client) => {
  const eventsDir = path.join(__dirname, '..', 'events');
  const files = getFiles(eventsDir);

  let loaded = 0;

  for (const file of files) {
    try {
      const event = require(file);

      if (!event.name || typeof event.execute !== 'function') {
        console.warn(`[Events] Invalid structure, skipping: ${file}`);
        continue;
      }

      const listener = (...args) => event.execute(client, ...args);

      if (event.once) {
        client.once(event.name, listener);
      } else {
        client.on(event.name, listener);
      }

      loaded++;
      console.log(`[Events] Registered: ${event.name} (once: ${!!event.once})`);
    } catch (err) {
      console.error(`[Events] Failed to load ${file}:`, err);
    }
  }

  console.log(`[Events] ${loaded} event(s) loaded.\n`);
};
