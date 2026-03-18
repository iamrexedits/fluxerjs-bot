const { Events } = require('@fluxerjs/core');

module.exports = {
  name: Events.Ready,
  once: true,

  execute(client) {
    console.log(`[Bot] Logged in as ${client.user.tag}`);
  },
};
