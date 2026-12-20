const TIMEOUT_MS = 24 * 60 * 60 * 1000; // 1 Tag

export async function handleForbiddenPing(message, store) {
  if (message.author.bot || !message.inGuild()) return;

  const blockedRoles = await store.getBlockedRoles();
  if (blockedRoles.length === 0) return;

  const pingedRole = message.mentions.roles.find((role) => blockedRoles.includes(role.id));
  if (!pingedRole) return;

  const member = message.member ?? (await message.guild.members.fetch(message.author.id).catch(() => null));
  if (!member) return;

  // Sicherstellen, dass der Bot selbst im Cache ist (fuer moderatable)
  await message.guild.members.fetchMe().catch(() => {});

  if (!member.moderatable) {
    await message
      .reply({
        content: `${message.author} hat die verbotene Rolle **${pingedRole.name}** gepingt, konnte aber aufgrund fehlender Berechtigungen nicht getimeoutet werden.`,
        allowedMentions: { parse: [] },
      })
      .catch(() => {});
    return;
  }

  try {
    await member.timeout(TIMEOUT_MS, `Verbotene Rolle gepingt: ${pingedRole.name}`);
  } catch (error) {
    console.error("Timeout fehlgeschlagen:", error);
    return;
  }

  try {
    await member.send(
      `Du hast auf **${message.guild.name}** die Rolle **@${pingedRole.name}** gepingt, obwohl das verboten ist.\n` +
        "Dafuer hast du einen **Timeout fuer 1 Tag** bekommen.",
    );
  } catch {
    // DMs sind geschlossen -> kurze Info im Channel als Fallback
    await message
      .reply({
        content: `${message.author}, du wurdest fuer 1 Tag getimeoutet, weil du eine verbotene Rolle gepingt hast.`,
        allowedMentions: { users: [message.author.id] },
      })
      .catch(() => {});
  }
}
