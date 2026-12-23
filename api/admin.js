const { db, safeEqual, telegram, addLog } = require("../lib");

function send(res, status, data) {
  res.status(status).setHeader("content-type", "application/json").send(JSON.stringify(data));
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { ok: false, error: "POST only" });

  const password = req.headers["x-admin-password"] || req.body?.password;
  if (!safeEqual(password, process.env.ADMIN_PASSWORD)) {
    return send(res, 401, { ok: false, error: "Wrong admin password" });
  }

  try {
    const ref = db().ref("bappyReactionPro/config");
    const snap = await ref.get();
    const config = snap.val() || {
      emojis: ["❤️", "🔥", "👍", "😍"],
      autoEnabled: true,
      channels: {}
    };
    const action = req.body?.action;

    if (action === "get") {
      const logsSnap = await db().ref("bappyReactionPro/logs").limitToLast(50).get();
      const logs = [];
      logsSnap.forEach(child => logs.unshift({ id: child.key, ...child.val() }));
      return send(res, 200, { ok: true, config, logs });
    }

    if (action === "save") {
      const allowed = ["❤️", "🔥", "👍", "😍"];
      const emojis = Array.isArray(req.body.emojis)
        ? [...new Set(req.body.emojis.filter(e => allowed.includes(e)))]
        : config.emojis;
      if (!emojis.length) return send(res, 400, { ok: false, error: "Select at least one emoji" });
      config.emojis = emojis;
      config.autoEnabled = !!req.body.autoEnabled;
      await ref.set(config);
      await addLog("Settings updated", { emojis, autoEnabled: config.autoEnabled });
      return send(res, 200, { ok: true, config });
    }

    if (action === "addChannel") {
      const input = String(req.body.channel || "").trim();
      if (!input) return send(res, 400, { ok: false, error: "Enter a channel @username or numeric ID" });
      const chat = await telegram("getChat", { chat_id: input });
      config.channels = config.channels || {};
      config.channels[String(chat.id)] = {
        id: chat.id,
        title: chat.title || chat.username || String(chat.id),
        username: chat.username ? "@" + chat.username : "",
        enabled: true
      };
      await ref.set(config);
      await addLog("Channel added", { id: chat.id, title: chat.title });
      return send(res, 200, { ok: true, config });
    }

    if (action === "removeChannel") {
      const id = String(req.body.channelId || "");
      if (config.channels) delete config.channels[id];
      await ref.set(config);
      await addLog("Channel removed", { id });
      return send(res, 200, { ok: true, config });
    }

    if (action === "toggleChannel") {
      const id = String(req.body.channelId || "");
      if (!config.channels?.[id]) return send(res, 404, { ok: false, error: "Channel not found" });
      config.channels[id].enabled = !!req.body.enabled;
      await ref.set(config);
      return send(res, 200, { ok: true, config });
    }

    if (action === "react") {
      const channelId = String(req.body.channelId || "");
      const messageId = Number(req.body.messageId);
      const emoji = String(req.body.emoji || "");
      if (!channelId || !Number.isInteger(messageId) || !["❤️", "🔥", "👍", "😍"].includes(emoji)) {
        return send(res, 400, { ok: false, error: "Channel ID, message ID and valid emoji are required" });
      }
      await telegram("setMessageReaction", {
        chat_id: channelId,
        message_id: messageId,
        reaction: [{ type: "emoji", emoji }],
        is_big: true
      });
      await addLog("Manual reaction sent", { channelId, messageId, emoji });
      return send(res, 200, { ok: true });
    }

    if (action === "setWebhook") {
      const appUrl = process.env.APP_URL;
      const secret = process.env.WEBHOOK_SECRET;
      if (!appUrl || !secret) return send(res, 400, { ok: false, error: "APP_URL or WEBHOOK_SECRET missing" });
      const result = await telegram("setWebhook", {
        url: `${appUrl.replace(/\/$/, "")}/api/webhook`,
        secret_token: secret,
        allowed_updates: ["channel_post"]
      });
      await addLog("Webhook configured");
      return send(res, 200, { ok: true, result });
    }

    return send(res, 400, { ok: false, error: "Unknown action" });
  } catch (error) {
    console.error(error);
    return send(res, 500, { ok: false, error: error.message || "Server error" });
  }
};
