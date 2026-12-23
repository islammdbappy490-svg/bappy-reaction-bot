import { authorized, json, getConfig, saveConfig, getLogs, telegram, addLog } from "../lib.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!authorized(req)) return json(res, 401, { ok:false, error:"Unauthorized. Check your admin password." });
  try {
    if (req.method === "GET") {
      const [config, logs] = await Promise.all([getConfig(), getLogs()]);
      return json(res, 200, { ok:true, config, logs });
    }
    if (req.method !== "POST") return json(res, 405, { ok:false, error:"Method not allowed" });
    const body = req.body || {};
    const config = await getConfig();

    if (body.action === "save") {
      const emojis = Array.isArray(body.emojis) ? body.emojis.filter(e => ["❤️","🔥","👍","😍"].includes(e)) : [];
      if (!emojis.length) return json(res, 400, {ok:false,error:"Select at least one supported emoji."});
      config.autoEnabled = !!body.autoEnabled;
      config.emojis = [...new Set(emojis)];
      await saveConfig(config);
      await addLog(`Settings saved. Auto reaction ${config.autoEnabled ? "enabled" : "disabled"}.`);
      return json(res, 200, {ok:true, config});
    }

    if (body.action === "addChannel") {
      const chatId = String(body.chatId || "").trim();
      const title = String(body.title || chatId).trim();
      if (!/^-?\d+$/.test(chatId) && !/^@[A-Za-z0-9_]{5,}$/.test(chatId)) {
        return json(res, 400, {ok:false,error:"Enter a channel @username or numeric chat ID."});
      }
      const chat = await telegram("getChat", {chat_id:chatId});
      const resolvedId = String(chat.id);
      const resolvedTitle = title === chatId ? (chat.title || chat.username || resolvedId) : title;
      if (!config.channels.some(c => c.chatId === resolvedId)) config.channels.push({chatId:resolvedId,title:resolvedTitle});
      await saveConfig(config);
      await addLog(`Channel added: ${resolvedTitle}`);
      return json(res, 200, {ok:true,config});
    }

    if (body.action === "removeChannel") {
      config.channels = config.channels.filter(c => c.chatId !== String(body.chatId));
      await saveConfig(config);
      await addLog(`Channel removed: ${body.chatId}`);
      return json(res, 200, {ok:true,config});
    }

    if (body.action === "manualReact") {
      const chatId = String(body.chatId || "").trim();
      const messageId = Number(body.messageId);
      const emojis = Array.isArray(body.emojis) ? body.emojis.filter(e => config.emojis.includes(e)) : config.emojis;
      if (!chatId || !Number.isInteger(messageId) || messageId < 1) return json(res,400,{ok:false,error:"Valid chat ID and message ID are required."});
      if (!emojis.length) return json(res,400,{ok:false,error:"Select at least one enabled emoji."});
      const chosenEmoji = emojis[Math.floor(Math.random() * emojis.length)];
      await telegram("setMessageReaction", {chat_id:chatId,message_id:messageId,reaction:[{type:"emoji",emoji:chosenEmoji}],is_big:false});
      await addLog(`Manual reaction sent to ${chatId}, message ${messageId}.`,"success");
      return json(res,200,{ok:true,message:"Reaction request sent using the selected emoji pool."});
    }

    if (body.action === "setupWebhook") {
      const base = process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
      if (!base) return json(res,400,{ok:false,error:"Set APP_URL to your deployed https URL first."});
      const secret = process.env.WEBHOOK_SECRET;
      if (!secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) return json(res,400,{ok:false,error:"Set WEBHOOK_SECRET (letters, numbers, _ or -)."});
      const result = await telegram("setWebhook", {
        url:`${base.replace(/\/$/,"")}/api/webhook`,
        secret_token:secret,
        allowed_updates:["channel_post","message"]
      });
      await addLog("Telegram webhook configured.","success");
      return json(res,200,{ok:true,result,message:"Webhook configured."});
    }

    return json(res,400,{ok:false,error:"Unknown action."});
  } catch (error) {
    return json(res,500,{ok:false,error:error.message || "Server error"});
  }
}
