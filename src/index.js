import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { getConfig } from "./config.js";
import { handleInteraction } from "./commands.js";
import { loadEnv } from "./env.js";
import { handleForbiddenPing } from "./forbiddenPing.js";
import { Store } from "./storage.js";

await loadEnv();

const { token, botName, dataFile } = getConfig();

if (!token) {
  throw new Error("DISCORD_TOKEN fehlt in deiner .env Datei.");
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});
const store = new Store(dataFile);

client.once(Events.ClientReady, (readyClient) => {
  console.log(`${botName} ist online als ${readyClient.user.tag}.`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    await handleInteraction(interaction, store, botName);
  } catch (error) {
    console.error(error);
    await replyWithError(interaction);
  }
});

client.on(Events.MessageCreate, async (message) => {
  try {
    await handleForbiddenPing(message, store);
  } catch (error) {
    console.error(error);
  }
});

await client.login(token);

async function replyWithError(interaction) {
  if (!interaction.isRepliable()) {
    return;
  }

  const message = {
    content: "Da ist etwas schiefgelaufen. Schau bitte in die Konsole vom Bot.",
    flags: MessageFlags.Ephemeral,
  };

  if (interaction.replied || interaction.deferred) {
    await interaction.followUp(message);
  } else {
    await interaction.reply(message);
  }
}
