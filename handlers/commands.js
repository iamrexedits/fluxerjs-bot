const path = require('path');
const { getFiles } = require('../utils/loader');

/**
 * Commands Handler
 * Scans commands/ recursively and registers each command
 * onto client.commands (a Map).
 *
 * Supported structures:
 *   commands/{file.js}
 *   commands/{category}/{file.js}
 */
module.exports = (client) => {
  const commandsDir = path.join(__dirname, '..', 'commands');
  const files = getFiles(commandsDir);

  let loaded = 0;

  for (const file of files) {
    try {
      const command = require(file);

      // Each command file must export: { name, execute }
      if (!command.name || typeof command.execute !== 'function') {
        console.warn(`[Commands] Invalid structure, skipping: ${file}`);
        continue;
      }

      client.commands.set(command.name.toLowerCase(), command);
      loaded++;
      console.log(`[Commands] Registered: ${command.name}`);
    } catch (err) {
      console.error(`[Commands] Failed to load ${file}:`, err);
    }
  }

  console.log(`[Commands] ${loaded} command(s) loaded.\n`);
};
