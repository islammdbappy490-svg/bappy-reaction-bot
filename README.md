# Bappy Reaction Pro — Firebase edition

## Deploy
1. Upload all files in this folder to the root of the GitHub repository connected to Vercel, replacing the old project files.
2. In Vercel → Project → Settings → Environment Variables, set these values for Production:
   - `BOT_TOKEN`: Telegram bot token from BotFather
   - `ADMIN_PASSWORD`: private admin password
   - `WEBHOOK_SECRET`: random secret string (letters/numbers, 20+ characters)
   - `APP_URL`: the exact production URL, e.g. `https://your-project.vercel.app`
   - `FIREBASE_DATABASE_URL`: Firebase Realtime Database URL
   - `FIREBASE_SERVICE_ACCOUNT`: the complete service-account JSON as one value
3. Redeploy from Vercel.
4. Open `/admin`, log in, add a channel, and press **Set Telegram Webhook**.
5. Add the bot as an administrator in each channel. Telegram must permit reactions in that channel.

## Firebase
Create a Realtime Database. Server-side service account credentials are used by `firebase-admin`. Keep the service-account JSON private; never commit it to GitHub.

## Notes
- The bot selects one random emoji from the enabled emoji pool per new channel post.
- Telegram bot API supports one reaction per message in this implementation.
- Manual reaction needs the numeric channel ID and message ID.
- This project is a prepared implementation; verify deployment, Firebase rules, bot permissions and webhook from your own accounts.
