const { Events }           = require('@fluxerjs/core');
const { getGuildCluster }  = require('../../utils/database');
const { clusterDownEmbed } = require('../../utils/embeds');

module.exports = {
  name: Events.MessageCreate,

  async execute(client, message) {
    if (message.author.bot) return;

    const prefix = client.config.prefix;
    if (!message.content.startsWith(prefix)) return;

    const args        = message.content.slice(prefix.length).trim().split(/\s+/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    // ── Cluster-down guard ───────────────────────────────────────────────────
    if (command.requiresDb && message.guild) {
      try {
        const { clusterName, isDown } = await getGuildCluster(message.guild.id);
        if (isDown) {
          return message.reply({ embeds: [clusterDownEmbed(clusterName)] });
        }
      } catch (err) {
        // No clusters available at all
        return message.reply({ embeds: [clusterDownEmbed('unknown')] });
      }
    }

    try {
      await command.execute(client, message, args);
    } catch (err) {
      console.error(`[MessageCreate] Error executing "${commandName}":`, err);
      await message.reply('❌ An error occurred while running that command.').catch(() => {});
    }
  },
};

