const config = require('../config');

/**
 * Returns a plain embed object compatible with Fluxer/Discord-like APIs.
 * Fluxer uses the same embed structure as Discord.
 */

function clusterDownEmbed(clusterName) {
  return {
    color: config.clusterDownColor,
    title: config.clusterDownTitle,
    description: config.clusterDownDescription,
    footer: { text: `Affected cluster: ${clusterName}` },
    timestamp: new Date().toISOString(),
  };
}

function successEmbed(title, description) {
  return {
    color: 0x43B581,
    title: `✅ ${title}`,
    description,
    timestamp: new Date().toISOString(),
  };
}

function errorEmbed(title, description) {
  return {
    color: 0xFF4444,
    title: `❌ ${title}`,
    description,
    timestamp: new Date().toISOString(),
  };
}

function infoEmbed(title, description) {
  return {
    color: 0x5865F2,
    title: `ℹ️ ${title}`,
    description,
    timestamp: new Date().toISOString(),
  };
}

function warningEmbed(title, description) {
  return {
    color: 0xFAA61A,
    title: `⚠️ ${title}`,
    description,
    timestamp: new Date().toISOString(),
  };
}

function confirmEmbed(title, description) {
  return {
    color: 0xFAA61A,
    title: `⚠️ Confirm: ${title}`,
    description: `${description}\n\n✅ **Confirm** — React with ✅ to proceed.\n❌ **Cancel** — React with ❌ to abort.\n\n_This will auto-cancel in 30 seconds._`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Send a confirmation embed and wait for owner/dev to react.
 * Resolves true (confirmed) or false (cancelled/timed out).
 */
async function awaitConfirmation(message, embed) {
  const sent = await message.reply({ embeds: [embed] });

  try {
    await sent.react('✅');
    await sent.react('❌');
  } catch (_) {}

  return new Promise((resolve) => {
    const filter = (reaction, user) => {
      return ['✅', '❌'].includes(reaction.emoji.name) && user.id === message.author.id;
    };

    const collector = sent.createReactionCollector({ filter, max: 1, time: 30_000 });

    collector.on('collect', (reaction) => {
      resolve(reaction.emoji.name === '✅');
    });

    collector.on('end', (collected) => {
      if (!collected.size) {
        sent.edit({ embeds: [errorEmbed('Timed Out', 'No response received. Operation cancelled.')] }).catch(() => {});
        resolve(false);
      }
    });
  });
}

module.exports = {
  clusterDownEmbed,
  successEmbed,
  errorEmbed,
  infoEmbed,
  warningEmbed,
  confirmEmbed,
  awaitConfirmation,
};
