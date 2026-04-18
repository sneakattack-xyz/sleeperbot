# Discord Sleep Timer Bot

A simple open-source Discord bot that disconnects a user from voice after a set amount of time.

## Features

- `/sleepme <minutes>`
- `/sleeptimercancel`
- Docker-ready
- Minimal setup

## Requirements

- Node.js 20+
- A Discord bot token
- A Discord application ID

## Limitations

Restarting the bot will clear timers as they are only stored in memory.

## Environment Variables

Create a `.env` file with:

```env
DISCORD_BOT_TOKEN=your_bot_token
CLIENT_ID=your_application_id

## Add to your server
If you'd like to add to your own server, https://discord.com/oauth2/authorize?client_id=1494837169599152138 will add my own implementation to your server.

Created by Gardner Thompson aka sneakattack aka butterscotch
