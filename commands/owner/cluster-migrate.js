const {
  getGuildsOnCluster,
  getAllClusters,
  pickRandomCluster,
  reassignGuild,
  getAvailableClusters,
} = require('../../utils/database');
const {
  confirmEmbed,
  awaitConfirmation,
  successEmbed,
  errorEmbed,
  infoEmbed,
} = require('../../utils/embeds');
const { isOwner, isDev } = require('../../utils/permissions');

module.exports = {
  name: 'cluster-migrate',
  description: 'Emergency: reassign all guilds from a dead cluster (no data transfer).',
  category: 'owner',

  async execute(client, message, args) {
    if (!isDev(message.author.id)) {
      return message.reply({ embeds: [errorEmbed('Access Denied', 'This command is restricted to bot owners and developers.')] });
    }

    // Usage: !cluster-migrate <clusterName> [targetCluster]
    const sourceCluster = args[0];
    const targetCluster = args[1] || null; // optional fixed target

    if (!sourceCluster) {
      const all = getAllClusters();
      return message.reply({
        embeds: [infoEmbed(
          'Cluster Migrate — Usage',
          `**Usage:** \`${client.config.prefix}cluster-migrate <sourceCluster> [targetCluster]\`\n\n` +
          `**Available clusters:** ${all.map(c => `\`${c}\``).join(', ') || 'none'}\n\n` +
          `If \`targetCluster\` is omitted, guilds are spread across random available clusters.\n\n` +
          `⚠️ This command does **not** transfer data — use when a cluster is unrecoverable.`
        )]
      });
    }

    const allClusters = getAllClusters();
    if (!allClusters.includes(sourceCluster)) {
      return message.reply({ embeds: [errorEmbed('Unknown Cluster', `Cluster \`${sourceCluster}\` does not exist.`)] });
    }

    if (targetCluster) {
      const available = getAvailableClusters();
      if (!available.includes(targetCluster)) {
        return message.reply({ embeds: [errorEmbed('Target Unavailable', `Cluster \`${targetCluster}\` is down or does not exist.`)] });
      }
    }

    // Confirmation step
    const confirmed = await awaitConfirmation(message, confirmEmbed(
      'Cluster Migrate',
      `You are about to **emergency migrate** all guilds from cluster \`${sourceCluster}\`.\n\n` +
      `• **Data will NOT be transferred** (cluster is assumed unrecoverable).\n` +
      `• All affected server owners will be **DM'd** and notified in a server channel.\n` +
      `• Target: ${targetCluster ? `\`${targetCluster}\`` : 'random available clusters'}`
    ));

    if (!confirmed) return;

    await message.reply({ embeds: [infoEmbed('Migrating...', `Finding all guilds on \`${sourceCluster}\`...`)] });

    const guildIds = await getGuildsOnCluster(sourceCluster);

    if (!guildIds.length) {
      return message.reply({ embeds: [infoEmbed('Nothing to Migrate', `No guilds are assigned to cluster \`${sourceCluster}\`.`)] });
    }

    let success = 0;
    let failed  = 0;

    for (const guildId of guildIds) {
      try {
        const newCluster = targetCluster || pickRandomCluster([sourceCluster]);
        if (!newCluster) { failed++; continue; }

        await reassignGuild(guildId, newCluster);
        success++;

        // Notify the guild
        const guild = client.guilds?.cache?.get(guildId);
        if (!guild) continue;

        const notifyEmbed = {
          color: 0xFF4444,
          title: '⚠️ Important: Server Database Cluster Changed',
          description:
            `Due to an internal error, we were **unable to recover cluster \`${sourceCluster}\`**.\n\n` +
            `Your server has been moved to cluster \`${newCluster}\`.\n\n` +
            `**Please kindly reconfigure your server settings** as previous data may not be available.\n\n` +
            `We apologise for the inconvenience.`,
          timestamp: new Date().toISOString(),
        };

        // DM owner
        try {
          const owner = await guild.fetchOwner();
          await owner.user.send({ embeds: [notifyEmbed] });
        } catch (_) {}

        // Post in a random text channel
        try {
          const channels = guild.channels?.cache?.filter(c => c.type === 0 && c.permissionsFor(guild.members.me)?.has('SendMessages'));
          const channel  = channels?.random?.();
          if (channel) await channel.send({ embeds: [notifyEmbed] });
        } catch (_) {}

      } catch (err) {
        console.error(`[cluster-migrate] Failed for guild ${guildId}:`, err);
        failed++;
      }
    }

    await message.reply({
      embeds: [successEmbed(
        'Migration Complete',
        `**Source cluster:** \`${sourceCluster}\`\n` +
        `**Target:** ${targetCluster ? `\`${targetCluster}\`` : 'random clusters'}\n\n` +
        `✅ Migrated: **${success}** guild(s)\n` +
        `❌ Failed: **${failed}** guild(s)`
      )]
    });
  },
};
