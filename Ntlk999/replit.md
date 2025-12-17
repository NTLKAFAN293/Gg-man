# Discord Bot Dashboard

## Overview
A Discord bot with a web dashboard similar to ProBot.io. Users can control the bot through the dashboard after authenticating via Discord DM verification.

## Project Structure
```
├── src/
│   ├── app/                    # Next.js pages
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── guild/         # Guild management endpoints
│   │   │   └── user/          # User endpoints
│   │   ├── dashboard/         # Dashboard pages
│   │   └── page.tsx           # Login page
│   ├── bot/                   # Discord bot
│   │   ├── commands/          # Bot commands
│   │   ├── events/            # Event handlers
│   │   └── index.ts           # Bot entry point
│   └── db/                    # Database schema and connection
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.cjs
├── postcss.config.cjs
└── drizzle.config.ts
```

## Features
1. **Authentication**: DM-based verification with secure code generation (crypto.randomBytes)
   - Rate limiting: 3 requests per 5 minutes per username
   - Codes expire after 10 minutes
   - Previous unused codes are invalidated when new one is sent

2. **Dashboard**: Shows servers where user has Administrator permission
   - Server configuration with tabs for Commands and Protection

3. **Admin Commands**: 
   - timeout/wl - كتم مؤقت (customizable alias)
   - ban - حظر
   - kick - طرد
   - warn - تحذير
   - mute - كتم
   - unmute - إلغاء الكتم
   - All commands support role/user/channel restrictions

4. **Protection Features**:
   - Anti-link (via Discord AutoMod) - except for admins and allowed roles
   - Anti-bot - kicks bots on join except from allowed users

## Tech Stack
- Discord.js v14
- Next.js 14 (React)
- PostgreSQL with Drizzle ORM
- TypeScript
- TailwindCSS

## Environment Variables
- DATABASE_URL: PostgreSQL connection string
- DISCORD_BOT_TOKEN: Discord bot token
- DISCORD_CLIENT_ID: Discord application client ID
- DISCORD_CLIENT_SECRET: Discord OAuth2 client secret

## Running the Project
- Development: `npm run dev` (runs both bot and web dashboard)
- Bot only: `npm run bot`
- Web only: `npm run web`

## Database
Uses Drizzle ORM with PostgreSQL. Run `npx drizzle-kit push:pg` to sync schema.

Tables:
- users: Discord user info
- sessions: Login sessions
- verificationCodes: DM verification codes
- guilds: Discord server info
- guildConfigs: Server settings (prefix, language)
- commandConfigs: Per-command settings (alias, allowed roles/users/channels)
- protectionSettings: Anti-link, anti-bot settings

## User Preferences
- Language: Arabic (RTL interface)
- Style: Discord-like dark theme

## Security Notes
- Discord integration uses environment secrets (not Replit integrations)
- Verification codes use cryptographically secure random generation
- Rate limiting prevents abuse of verification endpoint

## Recent Changes
- Initial project setup (Dec 16, 2025)
- Added rate limiting and secure code generation
- Fixed channel-only permission checking
- Complete UI/UX redesign with Discord-inspired theme (Dec 16, 2025)
  - Modern dark theme with gradients and glass morphism
  - Step indicator for login flow
  - Skeleton loaders for dashboard
  - Responsive grid layout for guild cards
  - RTL support for Arabic interface
- Fixed webpack native module errors by separating discord.js from Next.js
- Changed verification code from 8 to 6 characters
