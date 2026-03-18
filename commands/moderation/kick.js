module.exports = {
  name: 'kick',
  description: 'Kicks a mentioned member.',
  category: 'moderation',

  async execute(client, message, args) {
    // Permission check (adapt once Fluxer fully supports permissions)
    if (!message.member?.permissions?.has?.('KickMembers')) {
      return message.reply('❌ You do not have permission to kick members.');
    }

    const target = message.mentions?.members?.first();
    if (!target) return message.reply('❌ Please mention a member to kick.');

    try {
      await target.kick();
      await message.reply(`✅ **${target.user.tag}** has been kicked.`);
    } catch (err) {
      console.error('[kick]', err);
      await message.reply('❌ Failed to kick that member.');
    }
  },
};
