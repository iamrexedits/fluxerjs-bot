module.exports = {
  name: 'help',
  description: 'Lists all available commands.',
  category: 'utility',

  async execute(client, message, args) {
    if (!client.commands.size) {
      return message.reply('No commands are currently loaded.');
    }

    const hiddenCats = (client.config.hiddenCats || []).map(c => c.toLowerCase());

    // Group commands by category, skipping hidden ones
    const grouped = {};
    for (const [name, cmd] of client.commands) {
      const cat = (cmd.category || 'uncategorized').toLowerCase();
      if (hiddenCats.includes(cat)) continue;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(`\`${name}\` — ${cmd.description || 'No description.'}`);
    }

    if (!Object.keys(grouped).length) {
      return message.reply('No commands available.');
    }

    const lines = [];
    for (const [cat, cmds] of Object.entries(grouped)) {
      lines.push(`**${cat.charAt(0).toUpperCase() + cat.slice(1)}**`);
      lines.push(...cmds);
      lines.push('');
    }

    await message.reply({
      embeds: [{
        color: 0x5865F2,
        title: '📖 Available Commands',
        description: lines.join('\n'),
        footer: { text: `Prefix: ${client.config.prefix}` },
        timestamp: new Date().toISOString(),
      }]
    });
  },
};

