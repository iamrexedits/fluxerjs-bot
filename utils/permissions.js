const config = require('../config');

/**
 * Returns true if the user is the bot owner.
 */
function isOwner(userId) {
  return userId === config.ownerId;
}

/**
 * Returns true if the user is a dev (or the owner).
 */
function isDev(userId) {
  return isOwner(userId) || (config.devIds || []).includes(userId);
}

module.exports = { isOwner, isDev };
