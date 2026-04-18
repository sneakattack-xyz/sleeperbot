require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  REST,
  Routes,
} = require("discord.js");

const TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error("Missing DISCORD_BOT_TOKEN or CLIENT_ID environment variable.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

// Map<userId, { timeout: Timeout, guildId: string, channelId: string, endsAt: number }>
const timers = new Map();

const commands = [
  new SlashCommandBuilder()
    .setName("sleepme")
    .setDescription("Disconnect yourself from voice after X minutes")
    .addIntegerOption((option) =>
      option
        .setName("minutes")
        .setDescription("Minutes until disconnect")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(720)
    ),

  new SlashCommandBuilder()
    .setName("sleeptimercancel")
    .setDescription("Cancel your active sleep timer"),
].map((cmd) => cmd.toJSON());

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  await rest.put(Routes.applicationCommands(CLIENT_ID), {
    body: commands,
  });

  console.log("Slash commands registered.");
}

client.once("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "sleepme") {
    const minutes = interaction.options.getInteger("minutes");
    const member = interaction.member;

    if (!member.voice || !member.voice.channel) {
      await interaction.reply({
        content: "You need to be in a voice channel first.",
        ephemeral: true,
      });
      return;
    }

    // Replace existing timer for this user
    const existing = timers.get(member.id);
    if (existing) {
      clearTimeout(existing.timeout);
      timers.delete(member.id);
    }

    const channelId = member.voice.channel.id;
    const guildId = interaction.guild.id;
    const delayMs = minutes * 60 * 1000;
    const endsAt = Date.now() + delayMs;

    const timeout = setTimeout(async () => {
      try {
        const guild = await client.guilds.fetch(guildId);
        const freshMember = await guild.members.fetch(member.id);

        // Only disconnect if still in voice and still in the same channel
        if (
          freshMember.voice &&
          freshMember.voice.channel &&
          freshMember.voice.channel.id === channelId
        ) {
          await freshMember.voice.disconnect();
        }
      } catch (err) {
        console.error("Failed to disconnect member:", err);
      } finally {
        timers.delete(member.id);
      }
    }, delayMs);

    timers.set(member.id, {
      timeout,
      guildId,
      channelId,
      endsAt,
    });

    await interaction.reply({
      content: `Sleep timer set. You will be disconnected in ${minutes} minute(s).`,
      ephemeral: true,
    });

    return;
  }

  if (interaction.commandName === "sleeptimercancel") {
    const existing = timers.get(interaction.user.id);

    if (!existing) {
      await interaction.reply({
        content: "You do not have an active sleep timer.",
        ephemeral: true,
      });
      return;
    }

    clearTimeout(existing.timeout);
    timers.delete(interaction.user.id);

    await interaction.reply({
      content: "Your sleep timer has been canceled.",
      ephemeral: true,
    });
  }
});

(async () => {
  try {
    await registerCommands();
    await client.login(TOKEN);
  } catch (err) {
    console.error("Bot startup failed:", err);
    process.exit(1);
  }
})();