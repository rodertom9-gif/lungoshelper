import {
  MessageFlags,
  PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";

const addPlugin = new SlashCommandBuilder()
  .setName("addplugin")
  .setDescription("Fuegt ein Minecraft-Plugin zur Liste hinzu.")
  .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
  .setDMPermission(false)
  .addStringOption((option) =>
    option
      .setName("name")
      .setDescription("Name des Plugins")
      .setMaxLength(80)
      .setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName("link")
      .setDescription("Link zur Website")
      .setMaxLength(500)
      .setRequired(true),
  );

const addMod = new SlashCommandBuilder()
  .setName("addmod")
  .setDescription("Fuegt eine Minecraft-Mod zur Liste hinzu.")
  .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
  .setDMPermission(false)
  .addStringOption((option) =>
    option
      .setName("name")
      .setDescription("Name der Mod")
      .setMaxLength(80)
      .setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName("link")
      .setDescription("Link zur Website")
      .setMaxLength(500)
      .setRequired(true),
  );

const listPlugins = new SlashCommandBuilder()
  .setName("listplugins")
  .setDescription("Listet alle gespeicherten Plugins.")
  .setDMPermission(false);

const listMods = new SlashCommandBuilder()
  .setName("listmods")
  .setDescription("Listet alle gespeicherten Mods.")
  .setDMPermission(false);

const addBlocker = new SlashCommandBuilder()
  .setName("addblocker")
  .setDescription("Fuegt eine Rolle zum Blocker hinzu.")
  .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
  .setDMPermission(false)
  .addRoleOption((option) =>
    option
      .setName("rolle")
      .setDescription("Die Rolle, die nicht mehr gepingt werden darf")
      .setRequired(true),
  );

const removeBlocker = new SlashCommandBuilder()
  .setName("removeblocker")
  .setDescription("Entfernt eine Rolle vom Blocker.")
  .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
  .setDMPermission(false)
  .addRoleOption((option) =>
    option
      .setName("rolle")
      .setDescription("Die Rolle, die wieder gepingt werden darf")
      .setRequired(true),
  );

export const commandData = [addPlugin, addMod, listPlugins, listMods, addBlocker, removeBlocker].map((command) =>
  command.toJSON(),
);

export async function handleInteraction(interaction, store, botName) {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  switch (interaction.commandName) {
    case "addplugin":
      await addItem(interaction, store, "plugins", "Plugin");
      break;
    case "addmod":
      await addItem(interaction, store, "mods", "Mod");
      break;
    case "listplugins":
      await listItems(interaction, store, "plugins", botName);
      break;
    case "listmods":
      await listItems(interaction, store, "mods", botName.replace(/plugins/gi, "mods"));
      break;
    case "addblocker":
      await handleAddBlocker(interaction, store);
      break;
    case "removeblocker":
      await handleRemoveBlocker(interaction, store);
      break;
  }
}

async function addItem(interaction, store, type, label) {
  if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild)) {
    await interaction.reply({
      content: "Dafuer brauchst du die Berechtigung `Server verwalten`.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const name = interaction.options.getString("name", true).trim();
  const link = interaction.options.getString("link", true).trim();
  const validUrl = getValidUrl(link);

  if (!name) {
    await interaction.reply({
      content: "Der Name darf nicht leer sein.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (!validUrl) {
    await interaction.reply({
      content: "Bitte nutze einen gueltigen Website-Link mit `http://` oder `https://`.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const result = await store.add(type, { name, link: validUrl });
  const action = result.created ? "gespeichert" : "aktualisiert";

  await interaction.reply({
    content: `${label} **${escapeMarkdown(name)}** wurde ${action}: ${validUrl}`,
    flags: MessageFlags.Ephemeral,
  });
}

async function listItems(interaction, store, type, title) {
  const items = await store.list(type);

  if (items.length === 0) {
    await interaction.reply(`Noch keine ${type === "plugins" ? "Plugins" : "Mods"} gespeichert.`);
    return;
  }

  const lines = items.map(
    (item, index) => `${index + 1}. [${escapeMarkdown(item.name)}](${item.link})`,
  );
  const chunks = chunkLines(lines, 1900);

  await interaction.reply(`**${escapeMarkdown(title)}**\n${chunks[0]}`);

  for (const chunk of chunks.slice(1)) {
    await interaction.followUp(chunk);
  }
}

function getValidUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function chunkLines(lines, maxLength) {
  const chunks = [];
  let current = "";

  for (const line of lines) {
    const next = current ? `${current}\n${line}` : line;
    if (next.length > maxLength && current) {
      chunks.push(current);
      current = line;
    } else {
      current = next;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

function escapeMarkdown(value) {
  return value.replace(/[\\[\]()`*_~|>]/g, "\\$&");
}

async function handleAddBlocker(interaction, store) {
  if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild)) {
    await interaction.reply({
      content: "Dafuer brauchst du die Berechtigung `Server verwalten`.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const role = interaction.options.getRole("rolle", true);
  await store.addBlockedRole(role.id);

  await interaction.reply({
    content: `Die Rolle **${escapeMarkdown(role.name)}** wurde zum Blocker hinzugefuegt. User, die diese Rolle pingen, werden getimeoutet.`,
    flags: MessageFlags.Ephemeral,
  });
}

async function handleRemoveBlocker(interaction, store) {
  if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild)) {
    await interaction.reply({
      content: "Dafuer brauchst du die Berechtigung `Server verwalten`.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const role = interaction.options.getRole("rolle", true);
  await store.removeBlockedRole(role.id);

  await interaction.reply({
    content: `Die Rolle **${escapeMarkdown(role.name)}** wurde vom Blocker entfernt.`,
    flags: MessageFlags.Ephemeral,
  });
}
