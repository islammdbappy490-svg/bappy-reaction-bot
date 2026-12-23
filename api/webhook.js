const { db, telegram, addLog, safeEqual } = require("../lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(200).send("OK");
  try {
    const expected = process.env.WEBHOOK_SECRET || "";
    const supplied = req.headers["x-telegram-bot-api-secret-token"] || "";
    if (!safeEqual(supplied, expected)) return res.status(401).send("Unauthorized");

    const update = req.body || {};
    const post = update.channel_post;
    if (!post || !post.chat || !post.message_id) return res.status(200).send("OK");

    const snap = await db().ref("bappyReactionPro/config").get();
    const config = snap.val() || {};
    const channel = config.channels?.[String(post.chat.id)];
    if (!config.autoEnabled || !channel || !channel.enabled) return res.status(200).send("OK");

    const emojis = Array.isArray(config.emojis) && config.emojis.length
      ? config.emojis
      : ["❤️", "🔥", "👍", "😍"];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];

    await telegram("setMessageReaction", {
      chat_id: post.chat.id,
      message_id: post.message_id,
      reaction: [{ type: "emoji", emoji }],
      is_big: true
    });
    await addLog("Automatic reaction sent", {
      channelId: post.chat.id,
      messageId: post.message_id,
      emoji
    });
    return res.status(200).send("OK");
  } catch (error) {
    console.error("Webhook error:", error);
    return res.status(200).send("OK");
  }
};