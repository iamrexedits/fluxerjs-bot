const mongoose = require('mongoose');
const config   = require('../config');

// ── Schema: tracks which cluster each guild is assigned to ───────────────────
// This is stored in ALL clusters so we can always find it.
const guildClusterSchema = new mongoose.Schema({
  guildId:     { type: String, required: true, unique: true },
  clusterName: { type: String, required: true },
  assignedAt:  { type: Date,   default: Date.now },
});

// ── Internal state ────────────────────────────────────────────────────────────
const connections  = new Map();  // clusterName → mongoose.Connection
const clusterDown  = new Set();  // clusterName → true if unreachable
const GuildCluster = new Map();  // clusterName → GuildCluster model on that connection

/**
 * Build the final list of clusters, merging env overrides into config.
 * MONGO_URI_CLUSTER1 overrides mongoClusters[0].uri, etc.
 */
function resolveClusters() {
  return config.mongoClusters.map((c, i) => {
    const envKey = `MONGO_URI_${c.name.toUpperCase()}`;
    const uri    = process.env[envKey] || c.uri;
    return { ...c, uri };
  });
}

/**
 * Connect to all configured clusters.
 * Called once at startup by the database handler.
 */
async function connectAll() {
  const clusters = resolveClusters();

  for (const cluster of clusters) {
    try {
      const conn = await mongoose.createConnection(cluster.uri, {
        serverSelectionTimeoutMS: 5000,
      }).asPromise();

      connections.set(cluster.name, conn);
      clusterDown.delete(cluster.name);

      // Register the GuildCluster model on this connection
      GuildCluster.set(cluster.name, conn.model('GuildCluster', guildClusterSchema));

      // Watch for disconnect events
      conn.on('disconnected', () => {
        console.warn(`[DB] Cluster "${cluster.name}" disconnected.`);
        clusterDown.add(cluster.name);
      });
      conn.on('reconnected', () => {
        console.log(`[DB] Cluster "${cluster.name}" reconnected.`);
        clusterDown.delete(cluster.name);
      });

      console.log(`[DB] Connected to cluster: ${cluster.name}`);
    } catch (err) {
      console.error(`[DB] Failed to connect to cluster "${cluster.name}":`, err.message);
      clusterDown.add(cluster.name);
    }
  }
}

/**
 * Returns all cluster names that are currently reachable.
 */
function getAvailableClusters() {
  return [...connections.keys()].filter(name => !clusterDown.has(name));
}

/**
 * Returns all cluster names (including down ones).
 */
function getAllClusters() {
  return [...connections.keys()];
}

/**
 * Returns true if a specific cluster is currently down.
 */
function isClusterDown(clusterName) {
  return clusterDown.has(clusterName);
}

/**
 * Pick a random available cluster name.
 * Returns null if none are available.
 */
function pickRandomCluster(exclude = []) {
  const available = getAvailableClusters().filter(n => !exclude.includes(n));
  if (!available.length) return null;
  return available[Math.floor(Math.random() * available.length)];
}

/**
 * Get or assign a cluster for a guild.
 * - Checks all cluster GuildCluster models for an existing assignment.
 * - If none found, assigns a random available cluster and saves the record.
 * Returns { clusterName, connection, model } or throws if no clusters available.
 */
async function getGuildCluster(guildId) {
  // Search all clusters for an existing assignment
  for (const [clusterName, model] of GuildCluster.entries()) {
    if (clusterDown.has(clusterName)) continue;
    try {
      const record = await model.findOne({ guildId });
      if (record) {
        return {
          clusterName: record.clusterName,
          connection:  connections.get(record.clusterName),
          isDown:      clusterDown.has(record.clusterName),
        };
      }
    } catch (_) { /* cluster might be down */ }
  }

  // No assignment found — assign a new one
  const clusterName = pickRandomCluster();
  if (!clusterName) throw new Error('No available clusters.');

  const model = GuildCluster.get(clusterName);
  await model.create({ guildId, clusterName });

  console.log(`[DB] Guild "${guildId}" assigned to cluster "${clusterName}"`);

  return {
    clusterName,
    connection: connections.get(clusterName),
    isDown: false,
  };
}

/**
 * Get a mongoose connection by cluster name.
 */
function getConnection(clusterName) {
  return connections.get(clusterName) || null;
}

/**
 * Reassign a guild to a new cluster (used by migrate/drain commands).
 * Does NOT transfer data — only updates the assignment record.
 */
async function reassignGuild(guildId, newClusterName) {
  // Remove old record from all clusters
  for (const model of GuildCluster.values()) {
    try { await model.deleteOne({ guildId }); } catch (_) {}
  }
  // Write new record
  const model = GuildCluster.get(newClusterName);
  if (!model) throw new Error(`Cluster "${newClusterName}" not found.`);
  await model.create({ guildId, clusterName: newClusterName });
}

/**
 * Get all guilds assigned to a specific cluster.
 * Searches across ALL cluster models.
 */
async function getGuildsOnCluster(clusterName) {
  const guilds = [];
  for (const [name, model] of GuildCluster.entries()) {
    if (clusterDown.has(name)) continue;
    try {
      const records = await model.find({ clusterName });
      guilds.push(...records.map(r => r.guildId));
    } catch (_) {}
  }
  return [...new Set(guilds)];
}

/**
 * Transfer all guild data from one cluster to another.
 * Copies every collection document where guildId matches.
 * Used by the drain command (graceful migration with data).
 */
async function transferGuildData(guildId, fromClusterName, toClusterName) {
  const fromConn = connections.get(fromClusterName);
  const toConn   = connections.get(toClusterName);

  if (!fromConn || !toConn) throw new Error('Invalid cluster name(s).');

  const collections = await fromConn.db.listCollections().toArray();

  for (const { name } of collections) {
    if (name === 'guildclusters') continue; // skip assignment meta collection

    const fromColl = fromConn.db.collection(name);
    const toColl   = toConn.db.collection(name);

    const docs = await fromColl.find({ guildId }).toArray();
    if (!docs.length) continue;

    // Remove _id to avoid duplicate key errors on insert
    const cleaned = docs.map(({ _id, ...rest }) => rest);
    await toColl.insertMany(cleaned, { ordered: false }).catch(() => {});

    // Remove from source
    await fromColl.deleteMany({ guildId });
  }
}

module.exports = {
  connectAll,
  getGuildCluster,
  getConnection,
  getAvailableClusters,
  getAllClusters,
  isClusterDown,
  pickRandomCluster,
  reassignGuild,
  getGuildsOnCluster,
  transferGuildData,
};
