const TIMEOUT_MS = 24 * 60 * 60 * 1000; // 1 Tag

export async function handleForbiddenPing(message, store) {
  if (message.author.bot || !message.inGuild()) return;

  const blockedRoles = await store.getBlockedRoles();

  const hasMentions = message.mentions.users.size > 0 || message.mentions.roles.size > 0;
  if (hasMentions) {
    console.log(
      `[Ping-Check] ${message.author.tag}: verbotene Rollen = [${blockedRoles.join(", ") || "keine gespeichert"}]`,
    );
  }

  if (blockedRoles.length === 0) return;

  const violation = await findViolation(message, blockedRoles);
  if (!violation) {
    if (hasMentions) console.log("[Ping-Check] Kein Verstoss erkannt.");
    return;
  }

  const member = message.member ?? (await message.guild.members.fetch(message.author.id).catch(() => null));
  if (!member) return;

  // Sicherstellen, dass der Bot selbst im Cache ist (fuer moderatable)
  await message.guild.members.fetchMe().catch(() => {});

  if (!member.moderatable) {
    console.warn(
      `[Ping-Check] ${message.author.tag} kann nicht getimeoutet werden (Rolle hoeher als die vom Bot, Admin/Owner, oder Bot hat keine Berechtigung "Mitglieder timeouten").`,
    );
    await message
      .reply({
        content: `${message.author} hat ${violation.text}, konnte aber aufgrund fehlender Berechtigungen nicht getimeoutet werden.`,
        allowedMentions: { parse: [] },
      })
      .catch(() => {});
    return;
  }

  try {
    await member.timeout(TIMEOUT_MS, violation.reason);
  } catch (error) {
    console.error("Timeout fehlgeschlagen:", error);
    return;
  }

  console.log(`[Ping-Check] ${message.author.tag} fuer 1 Tag getimeoutet (${violation.reason}).`);

  try {
    await member.send(
      `Du hast auf **${message.guild.name}** ${violation.text}, obwohl das verboten ist.\n` +
        "Dafuer hast du einen **Timeout fuer 1 Tag** bekommen.",
    );
  } catch {
    // DMs sind geschlossen -> kurze Info im Channel als Fallback
    await message
      .reply({
        content: `${message.author}, du wurdest fuer 1 Tag getimeoutet, weil du eine verbotene Rolle bzw. jemanden mit verbotener Rolle gepingt hast.`,
        allowedMentions: { users: [message.author.id] },
      })
      .catch(() => {});
  }
}

async function findViolation(message, blockedRoles) {
  // 1) Verbotene Rolle direkt gepingt
  const pingedRole = message.mentions.roles.find((role) => blockedRoles.includes(role.id));
  if (pingedRole) {
    return {
      text: `die Rolle **@${pingedRole.name}** gepingt`,
      reason: `Verbotene Rolle gepingt: ${pingedRole.name}`,
    };
  }

  // 2) Mitglied gepingt, das eine verbotene Rolle besitzt (z. B. der Owner)
  const repliedUserId = message.mentions.repliedUser?.id;

  for (const user of message.mentions.users.values()) {
    if (user.id === message.author.id) continue;
    if (user.id === repliedUserId) continue; // Reply-Ping zaehlt nicht

    const target =
      message.guild.members.resolve(user.id) ??
      (await message.guild.members.fetch(user.id).catch(() => null));
    console.log(
      `[Ping-Check] Gepingt: ${user.tag}, Rollen: [${target ? [...target.roles.cache.keys()].join(", ") : "Mitglied nicht gefunden"}]`,
    );
    const forbiddenRole = target?.roles.cache.find((role) => blockedRoles.includes(role.id));

    if (forbiddenRole) {
      return {
        text: `**${target.displayName}** gepingt, der die verbotene Rolle **@${forbiddenRole.name}** besitzt`,
        reason: `Mitglied mit verbotener Rolle gepingt: ${target.displayName} (${forbiddenRole.name})`,
      };
    }
  }

  return null;
}
