# Lungos plugins

Ein kleiner Discord-Bot fuer Minecraft-Plugins und Mods.

## Commands

- `/addplugin name link` speichert oder aktualisiert ein Plugin.
- `/addmod name link` speichert oder aktualisiert eine Mod.
- `/listplugins` listet alle Plugins mit Links.
- `/listmods` listet alle Mods mit Links.

- `/addforbiddenpingrole rolle` verbietet das Pingen einer Rolle.
- `/removeforbiddenpingrole rolle` erlaubt das Pingen wieder.

Wer eine verbotene Rolle pingt **oder ein Mitglied, das eine verbotene Rolle besitzt** (z. B. den Owner), bekommt **1 Tag Timeout** und eine **DM**. Der Bot braucht dafuer die Berechtigung `Mitglieder timeouten` und seine Rolle muss ueber den Rollen der Mitglieder stehen.

Die Add-Commands sind auf Nutzer mit `Server verwalten` beschraenkt, damit nicht jeder Links eintragen kann.

## Setup

1. Erstelle im Discord Developer Portal eine Application und einen Bot.
   Setze den Bot-Namen dort auf `Lungos plugins`.
2. Lade den Bot mit dieser URL auf deinen Server ein:

   `https://discord.com/oauth2/authorize?client_id=DEINE_CLIENT_ID&scope=bot%20applications.commands&permissions=0`

3. Kopiere `.env.example` nach `.env` und trage deine Werte ein.
4. Installiere die Pakete:

   ```powershell
   npm install
   ```

   Falls Windows bei dir das falsche `npm` aus `C:\Windows\system32` nimmt, nutze:

   ```powershell
   & "C:\Program Files\nodejs\npm.cmd" install
   ```

5. Registriere die Slash-Commands:

   ```powershell
   .\register-commands.cmd
   ```

6. Starte den Bot:

   ```powershell
   .\start-bot.cmd
   ```

## Hinweise

- Mit `DISCORD_GUILD_ID` in der `.env` werden Commands direkt fuer deinen Server registriert.
- Ohne `DISCORD_GUILD_ID` werden Commands global registriert und brauchen manchmal etwas Zeit.
- Die Daten werden standardmaessig in `data/items.json` gespeichert.
- Fuer Hosting-Panels wie KataBump ist die Startdatei `index.js`.
- Zum einmaligen Registrieren der Slash-Commands kannst du `register-commands.js` als Startdatei setzen und danach wieder auf `index.js` wechseln.
