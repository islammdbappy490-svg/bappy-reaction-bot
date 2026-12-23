import { getConfig, telegram, addLog, json } from "../lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  const expected = process.env.WEBHOOK_SECRET;
  const supplied = req.headers["x-telegram-bot-api-secret-token"];
  if (!expected || supplied !== expected) return res.status(401).send("Unauthorized");

  try {
    const update = req.body || {};
    if (update.channel_post) {
      const post = update.channel_post;
      const config = await getConfig();
      const channel = config.channels.find(c => String(c.chatId) === String(post.chat.id));
      if (config.autoEnabled && channel && config.emojis?.length) {
        await telegram("setMessageReaction", {
          chat_id: post.chat.id,
          message_id: post.message_id,
          reaction: [{type:"emoji",emoji:config.emojis[Math.floor(Math.random() * config.emojis.length)]}],
          is_big:false
        });
        await addLog(`Auto reaction sent: ${channel.title} / post ${post.message_id}.`,"success");
      }
      return;
    }

    const msg = update.message;
    if (msg?.chat?.type === "private" && msg.text) {
      const text = msg.text.trim();
      if (text === "/start" || text === "/help") {
        await telegram("sendMessage", {
          chat_id:msg.chat.id,
          text:"Bappy Reaction Bot is online. Add me as a channel administrator, then manage channels and reactions from your Vercel admin panel."
        });
      } else if (text === "/status") {
        const config = await getConfig();
        await telegram("sendMessage", {
          chat_id:msg.chat.id,
          text:`Auto reaction: ${config.autoEnabled ? "ON" : "OFF"}\nManaged channels: ${config.channels.length}\nEnabled emojis: ${(config.emojis || []).join(" ")}`
        });
      }
    }
  } catch (error) {
    try { await addLog(`Webhook error: ${error.message}`,"error"); } catch {}
    return res.status(200).send("OK");
  }
  return res.status(200).send("OK");
}
