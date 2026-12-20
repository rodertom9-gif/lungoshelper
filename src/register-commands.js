import { REST, Routes } from "discord.js";
import { commandData } from "./commands.js";
import { getConfig } from "./config.js";
import { loadEnv } from "./env.js";

await loadEnv();

const { token, clientId, guildId } = getConfig();

if (!token) {
  throw new Error("DISCORD_TOKEN fehlt in deiner .env Datei.");
}

if (!clientId) {
  throw new Error("DISCORD_CLIENT_ID fehlt in deiner .env Datei.");
}

const rest = new REST({ version: "10" }).setToken(token);

if (guildId) {
  await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
    body: commandData,
  });
  console.log(`Slash-Commands fuer Server ${guildId} registriert.`);
} else {
  await rest.put(Routes.applicationCommands(clientId), {
    body: commandData,
  });
  console.log("Globale Slash-Commands registriert. Das kann bis zu einer Stunde dauern.");
}
