module.exports = {
  name: 'ping',
  description: 'Replies with Pong and latency.',
  category: 'utility',

  async execute(client, message, args) {
    const sent = await message.reply('🏓 Pinging...');
    const latency = sent.createdTimestamp - message.createdTimestamp;
    await sent.edit(`🏓 Pong! Latency: **${latency}ms**`);
  },
};
