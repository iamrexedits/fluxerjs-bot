# 🤖 Fluxer Bot

A powerful, modular, and easily expandable All-In-One bot for [Fluxer](https://fluxer.app) — built with [`@fluxerjs/core`](https://npmjs.com/package/@fluxerjs/core).

---

## ✨ Features

- 📁 **Dynamic Loader** — Commands, events, and handlers are auto-loaded recursively. No manual registration needed.
- 🗂️ **Category Support** — Organize commands and events into category subfolders or keep them flat.
- 🗄️ **Multi-Cluster MongoDB** — Load-balanced database system. Each server is assigned to a cluster and sticks to it.
- ⚠️ **Cluster Down Handling** — If a cluster is down, affected commands show a friendly embed instead of erroring.
- 🔧 **Cluster Management Commands** — `cluster-migrate` and `cluster-drain` for emergency and planned cluster operations.
- 🙈 **Hidden Categories** — Hide owner/dev commands from the help menu via `config.js`.
- 🔑 **Env + Config fallback** — Token and MongoDB URIs are read from `.env` first, falling back to `config.js`.

---

## 📁 File Structure

```
fluxer-bot/
├── index.js                  # Entry point
├── config.js                 # Central configuration
├── .env                      # Environment variables (not committed)
├── .env.example              # Example env file
│
├── utils/
│   ├── loader.js             # Recursive file loader
│   ├── database.js           # MongoDB cluster manager
│   ├── embeds.js             # Reusable embed helpers
│   └── permissions.js        # Owner/dev permission guards
│
├── handlers/
│   ├── database.js           # Connects all clusters at startup
│   ├── commands.js           # Loads all commands into client.commands
│   └── events.js             # Registers all event listeners
│
├── commands/
│   ├── general/
│   │   ├── help.js
│   │   └── ping.js
│   ├── moderation/
│   │   └── kick.js
│   └── owner/
│       ├── cluster-migrate.js
│       └── cluster-drain.js
│
└── events/
    └── client/
        ├── ready.js
        └── messageCreate.js
```

---

## 🚀 Getting Started

### 1. Clone the repo
```bash
git clone https://github.com/Iamrexedits/fluxer-bot.git
cd fluxer-bot
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure the bot
```bash
cp .env.example .env
```
Fill in your `.env`:
```env
FLUXER_BOT_TOKEN=your_token_here
MONGO_URI_CLUSTER1=mongodb+srv://...
MONGO_URI_CLUSTER2=mongodb+srv://...
```
Or edit `config.js` directly for all settings.

### 4. Start the bot
```bash
npm start
```
For development with auto-restart:
```bash
npm run dev
```

---

## ⚙️ Configuration (`config.js`)

| Key | Description |
|-----|-------------|
| `token` | Fluxer bot token (overridden by `FLUXER_BOT_TOKEN` in `.env`) |
| `prefix` | Command prefix (default: `!`) |
| `ownerId` | Bot owner's user ID |
| `devIds` | Array of developer user IDs |
| `mongoClusters` | Array of `{ name, uri }` cluster objects |
| `lavalink` | Lavalink connection settings |
| `hiddenCats` | Categories hidden from `!help` (e.g. `['owner', 'dev']`) |

---

## 📝 Adding Commands

Create a `.js` file anywhere inside `commands/`:

```js
module.exports = {
  name: 'example',
  description: 'An example command.',
  category: 'general',
  requiresDb: false, // set true to show cluster-down embed when DB is unavailable

  async execute(client, message, args) {
    await message.reply('Hello!');
  },
};
```

No registration needed — the loader handles it automatically.

---

## 📡 Adding Events

Create a `.js` file anywhere inside `events/`:

```js
const { Events } = require('@fluxerjs/core');

module.exports = {
  name: Events.MessageCreate,
  once: false, // set true to use client.once()

  async execute(client, ...args) {
    // your logic
  },
};
```

---

## 🗄️ MongoDB Cluster System

- Each guild is **automatically assigned** to a random available cluster on first use.
- The assignment is **sticky** — all guild data stays in one cluster.
- If a cluster goes down, commands with `requiresDb: true` will show a friendly embed.
- Use `!cluster-migrate` or `!cluster-drain` to manage clusters (owner/dev only).

### Cluster Commands

| Command | Description |
|---------|-------------|
| `!cluster-migrate <source> [target]` | Emergency reassign — no data transfer |
| `!cluster-drain <source> [target] [--notify]` | Planned drain — full data transfer |

---

## 📄 License

Licensed under the [Apache 2.0 License](./LICENSE).  
© 2026 Rex ([@Iamrexedits](https://github.com/Iamrexedits))
