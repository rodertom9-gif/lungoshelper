import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { getConfig } from "./config.js";
import { handleInteraction } from "./commands.js";
import { loadEnv } from "./env.js";
import { handleForbiddenPing } from "./forbiddenPing.js";
import { Store } from "./storage.js";
import { registerCommands } from "./registration.js";

await loadEnv();

const { token, guildId, botName, dataFile } = getConfig();

if (!token) {
  throw new Error("DISCORD_TOKEN fehlt in deiner .env Datei.");
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});
const store = new Store(dataFile);

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`${botName} ist online als ${readyClient.user.tag}.`);
  try {
    await registerCommands({ token, clientId: readyClient.user.id, guildId });
  } catch (error) {
    console.error("Slash-Command-Registrierung fehlgeschlagen:", error);
  }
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
