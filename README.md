# Bappy Reaction Pro — Vercel Telegram Bot

Features:
- Automatic reactions to new posts in configured channels.
- Manual reaction to a specific channel post from the admin panel.
- Admin-selectable ❤️ 🔥 👍 😍 emoji pool; one is randomly selected per post (Telegram bots can set one reaction per message).
- Multiple channel configuration.
- Activity log.
- Telegram webhook integration.

## 1. Create an Upstash Redis database
Create a Redis database at https://console.upstash.com/ and copy:
- REST URL
- REST token

The bot stores channel settings and activity logs in Redis. Vercel functions do not provide durable local storage.

## 2. Upload to GitHub and import into Vercel
Upload all files/folders in this project to a private GitHub repository. Import that repository in Vercel.

## 3. Add Vercel Environment Variables
In Vercel → Project → Settings → Environment Variables, add:

- `BOT_TOKEN` = token from @BotFather (keep secret)
- `ADMIN_PASSWORD` = a long, unique admin panel password
- `WEBHOOK_SECRET` = random letters/numbers/underscore/hyphen, 20+ characters
- `APP_URL` = your deployed HTTPS URL, e.g. `https://your-project.vercel.app`
- `UPSTASH_REDIS_REST_URL` = Upstash REST URL
- `UPSTASH_REDIS_REST_TOKEN` = Upstash REST token

Redeploy after adding variables.

## 4. Configure Telegram
1. Add the bot to your Telegram channel as an administrator.
2. Enable the channel permission required to manage messages/reactions. Telegram may restrict reactions based on channel settings.
3. Open `https://YOUR-APP.vercel.app/admin`.
4. Log in with `ADMIN_PASSWORD`.
5. Add the channel using `@channelusername` or numeric chat ID.
6. Choose emojis and enable Auto Reaction.
7. Press **Configure Webhook** once.

## 5. Manual reactions
In the admin panel, enter the channel @username or numeric chat ID and the post's numeric message ID, then press Send Selected Reactions.

## Important
- Never paste your BotFather token into chat, GitHub, or frontend files. Only store it in Vercel Environment Variables.
- Keep the GitHub repository private.
- Only use this bot in channels you own or administer, and only for genuine channel engagement. Do not use it to impersonate users or evade Telegram limits.
- The admin panel is protected by a shared password. Choose a strong password and do not share it.
- This project uses the Telegram Bot API webhook. Vercel functions are event-driven, not an always-running bot process. The bot randomly chooses one enabled emoji for each post because Telegram bots can set only one reaction per message.
- Telegram only permits reactions supported by the channel's reaction settings and the bot's current permissions.
