const {
  getGuildsOnCluster,
  getAllClusters,
  getAvailableClusters,
  pickRandomCluster,
  reassignGuild,
  transferGuildData,
} = require('../../utils/database');
const {
  confirmEmbed,
  awaitConfirmation,
  successEmbed,
  errorEmbed,
  infoEmbed,
} = require('../../utils/embeds');
const { isDev } = require('../../utils/permissions');

module.exports = {
  name: 'cluster-drain',
  description: 'Planned: drain a cluster by transferring all guild data to other clusters.',
  category: 'owner',

  async execute(client, message, args) {
    if (!isDev(message.author.id)) {
      return message.reply({ embeds: [errorEmbed('Access Denied', 'This command is restricted to bot owners and developers.')] });
    }

    // Usage: !cluster-drain <sourceCluster> [targetCluster] [--notify]
    const sourceCluster = args[0];
    const targetCluster = args.find(a => !a.startsWith('--') && a !== sourceCluster) || null;
    const notify        = args.includes('--notify');

    if (!sourceCluster) {
      const all = getAllClusters();
      return message.reply({
        embeds: [infoEmbed(
          'Cluster Drain — Usage',
          `**Usage:** \`${client.config.prefix}cluster-drain <sourceCluster> [targetCluster] [--notify]\`\n\n` +
          `**Available clusters:** ${all.map(c => `\`${c}\``).join(', ') || 'none'}\n\n` +
          `• Data is **fully transferred** to the new cluster.\n` +
          `• Add \`--notify\` to DM server owners and post in their server.\n` +
          `• If \`targetCluster\` is omitted, guilds are spread across random available clusters.`
        )]
      });
    }

    const allClusters = getAllClusters();
    if (!allClusters.includes(sourceCluster)) {
      return message.reply({ embeds: [errorEmbed('Unknown Cluster', `Cluster \`${sourceCluster}\` does not exist.`)] });
    }

    if (targetCluster) {
      const available = getAvailableClusters();
      if (!available.includes(targetCluster) || targetCluster === sourceCluster) {
        return message.reply({ embeds: [errorEmbed('Invalid Target', `Cluster \`${targetCluster}\` is unavailable, down, or the same as source.`)] });
      }
    }

    // Confirmation
    const confirmed = await awaitConfirmation(message, confirmEmbed(
      'Cluster Drain',
      `You are about to **drain** cluster \`${sourceCluster}\`.\n\n` +
      `• **All guild data will be transferred** to the target cluster.\n` +
      `• Target: ${targetCluster ? `\`${targetCluster}\`` : 'random available clusters'}\n` +
      `• Server notifications: **${notify ? 'Yes (--notify)' : 'No'}**`
    ));

    if (!confirmed) return;

    await message.reply({ embeds: [infoEmbed('Draining...', `Finding all guilds on \`${sourceCluster}\`...`)] });

    const guildIds = await getGuildsOnCluster(sourceCluster);

    if (!guildIds.length) {
      return message.reply({ embeds: [infoEmbed('Nothing to Drain', `No guilds are assigned to cluster \`${sourceCluster}\`.`)] });
    }

    let success = 0;
    let failed  = 0;

    for (const guildId of guildIds) {
      try {
        const newCluster = targetCluster || pickRandomCluster([sourceCluster]);
        if (!newCluster) { failed++; continue; }

        // Transfer data first, then update assignment
        await transferGuildData(guildId, sourceCluster, newCluster);
        await reassignGuild(guildId, newCluster);
        success++;

        if (notify) {
          const guild = client.guilds?.cache?.get(guildId);
          if (!guild) continue;

          const notifyEmbed = {
            color: 0xFAA61A,
            title: '🔧 Server Infrastructure Update',
            description:
              `Your server's database cluster has been migrated from \`${sourceCluster}\` to \`${newCluster}\` as part of planned maintenance.\n\n` +
              `All your server data has been transferred. No action is required on your part.\n\n` +
              `If you notice any issues, please contact support.`,
            timestamp: new Date().toISOString(),
          };

          try {
            const owner = await guild.fetchOwner();
            await owner.user.send({ embeds: [notifyEmbed] });
          } catch (_) {}

          try {
            const channels = guild.channels?.cache?.filter(c => c.type === 0 && c.permissionsFor(guild.members.me)?.has('SendMessages'));
            const channel  = channels?.random?.();
            if (channel) await channel.send({ embeds: [notifyEmbed] });
          } catch (_) {}
        }

      } catch (err) {
        console.error(`[cluster-drain] Failed for guild ${guildId}:`, err);
        failed++;
      }
    }

    await message.reply({
      embeds: [successEmbed(
        'Drain Complete',
        `**Source cluster:** \`${sourceCluster}\`\n` +
        `**Target:** ${targetCluster ? `\`${targetCluster}\`` : 'random clusters'}\n` +
        `**Notifications sent:** ${notify ? 'Yes' : 'No'}\n\n` +
        `✅ Drained: **${success}** guild(s)\n` +
        `❌ Failed: **${failed}** guild(s)`
      )]
    });
  },
};
