import { REST, Routes } from "discord.js";
import { commandData } from "./commands.js";

export async function registerCommands({ token, clientId, guildId }) {
  const rest = new REST({ version: "10" }).setToken(token);
  const route = guildId
    ? Routes.applicationGuildCommands(clientId, guildId)
    : Routes.applicationCommands(clientId);

  await rest.put(route, { body: commandData });
  console.log(guildId
    ? `Slash-Commands fuer Server ${guildId} registriert.`
    : "Globale Slash-Commands registriert.");
}