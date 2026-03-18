const { connectAll } = require('../utils/database');

/**
 * Database Handler
 * Connects to all configured MongoDB clusters at startup.
 */
module.exports = async (client) => {
  console.log('[DB] Connecting to all clusters...');
  await connectAll();
  console.log('[DB] Cluster connection phase complete.\n');
};
