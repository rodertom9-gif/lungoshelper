import { getConfig } from "./config.js";
import { loadEnv } from "./env.js";
import { registerCommands } from "./registration.js";

await loadEnv();
const { token, clientId, guildId } = getConfig();
if (!token || !clientId) {
  throw new Error("DISCORD_TOKEN und DISCORD_CLIENT_ID muessen gesetzt sein.");
}
await registerCommands({ token, clientId, guildId });