require('dotenv').config();
const { Client } = require('@fluxerjs/core');
const config      = require('./config');
const { loadHandlers } = require('./utils/loader');

// Token: env takes priority, fallback to config.js
const TOKEN = process.env.TOKEN || config.token;
if (!TOKEN || TOKEN === 'YOUR_FLUXER_TOKEN_HERE') {
  console.error('[Bot] No token configured! Set FLUXER_BOT_TOKEN in .env or token in config.js');
  process.exit(1);
}

const client = new Client({ intents: 0 });

// Attach useful collections/config to the client
client.commands = new Map();
client.config   = config;

// Load all handlers (database → commands → events)
loadHandlers(client);

// Login
client.login(TOKEN);

