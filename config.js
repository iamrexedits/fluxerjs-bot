module.exports = {
  // ─── Bot ────────────────────────────────────────────────────────────────────
  token: 'YOUR_FLUXER_TOKEN_HERE',   // overridden by FLUXER_BOT_TOKEN in .env
  prefix: '!',
  ownerId: '1472160982460035111',
  devIds: [1472160982460035111],                         // array of dev user IDs

  // ─── MongoDB Clusters ────────────────────────────────────────────────────────
  // Add as many clusters as you need. Each entry needs a name + uri.
  // uri is overridden per-cluster by MONGO_URI_<NAME> in .env (optional).
  // Example: MONGO_URI_CLUSTER1=mongodb+srv://...
  mongoClusters: [
    { name: 'cluster1', uri: 'mongodb+srv://codex:codex@cdx-in-1.0idu7ol.mongodb.net/?appName=cdx-in-1' },
    { name: 'cluster2', uri: 'mongodb+srv://codex:codex@cdx-in-2.nvi4kep.mongodb.net/?appName=cdx-in-2' },
    { name: 'cluster3', uri: 'mongodb+srv://codex:codex@cdx-us-1.zunskft.mongodb.net/?appName=cdx-us-1' },
  ],

  // ─── Lavalink ────────────────────────────────────────────────────────────────
  lavalink: {
    host: 'localhost',
    port: 2333,
    password: 'youshallnotpass',
    secure: false,
  },

  // ─── Help Menu ───────────────────────────────────────────────────────────────
  // Any category listed here will be completely hidden from the help command.
  hiddenCats: ['owner', 'dev'],

  // ─── Cluster Down Embed ──────────────────────────────────────────────────────
  clusterDownColor: 0xFF4444,
  clusterDownTitle: '⚠️ Database Unavailable',
  clusterDownDescription:
    'The database cluster assigned to this server is currently **down**.\n' +
    'We are working on a fix — please be patient.\n\n' +
    'Commands that do not require the database are still available.',
};
