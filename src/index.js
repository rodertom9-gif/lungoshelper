import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { getConfig } from "./config.js";
import { handleInteraction } from "./commands.js";
import { loadEnv } from "./env.js";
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
  if (message.author.bot || !message.inGuild()) return;

  const blockedRoles = await store.getBlockedRoles();
  if (!blockedRoles || blockedRoles.length === 0) return;

  const mentionedMembers = message.mentions.members;
  const mentionedRoles = message.mentions.roles;

  let pingedBlockedRole = false;

  if (mentionedMembers && mentionedMembers.size > 0) {
    for (const [id, member] of mentionedMembers) {
      if (member.id === message.author.id) continue;
      if (member.roles.cache.some(r => blockedRoles.includes(r.id))) {
        pingedBlockedRole = true;
        break;
      }
    }
  }

  if (!pingedBlockedRole && mentionedRoles && mentionedRoles.size > 0) {
    if (mentionedRoles.some(r => blockedRoles.includes(r.id))) {
      pingedBlockedRole = true;
    }
  }

  if (pingedBlockedRole) {
    try {
      if (message.member.moderatable) {
        await message.member.timeout(60 * 60 * 1000, "Ping einer blockierten Rolle");
        await message.reply({
          content: `${message.author}, du wurdest fuer 1 Stunde getimeoutet, weil du eine blockierte Rolle gepingt hast.`
        });
      } else {
        await message.reply({
          content: `${message.author} hat eine blockierte Rolle gepingt, konnte aber aufgrund fehlender Berechtigungen nicht getimeoutet werden.`
        });
      }
    } catch (e) {
      console.error("Timeout fehlgeschlagen:", e);
    }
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
