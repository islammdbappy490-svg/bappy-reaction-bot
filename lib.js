const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

export async function redis(command, ...args) {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error("Upstash Redis environment variables are missing.");
  const response = await fetch(`${REDIS_URL}/${[command, ...args].map(v => encodeURIComponent(String(v))).join("/")}`, {
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` }
  });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error || "Redis request failed.");
  return data.result;
}

export async function getConfig() {
  const raw = await redis("GET", "bappy:config");
  if (!raw) return { autoEnabled: true, emojis: ["❤️","🔥","👍","😍"], channels: [] };
  try { return JSON.parse(raw); } catch { return { autoEnabled: true, emojis: ["❤️","🔥","👍","😍"], channels: [] }; }
}

export async function saveConfig(config) {
  await redis("SET", "bappy:config", JSON.stringify(config));
}

export async function addLog(message, type="info") {
  const item = JSON.stringify({ message, type, at: new Date().toISOString() });
  await redis("LPUSH", "bappy:logs", item);
  await redis("LTRIM", "bappy:logs", "0", "99");
}

export async function getLogs() {
  const rows = await redis("LRANGE", "bappy:logs", "0", "49");
  return (rows || []).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
}

export async function telegram(method, payload) {
  const token = process.env.BOT_TOKEN;
  if (!token) throw new Error("BOT_TOKEN is not configured.");
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!data.ok) throw new Error(data.description || `Telegram ${method} failed.`);
  return data.result;
}

export function authorized(req) {
  const expected = process.env.ADMIN_PASSWORD;
  const header = req.headers.authorization || "";
  return !!expected && header === `Bearer ${expected}`;
}

export function json(res, status, body) {
  res.status(status).setHeader("Content-Type","application/json; charset=utf-8").send(JSON.stringify(body));
}
