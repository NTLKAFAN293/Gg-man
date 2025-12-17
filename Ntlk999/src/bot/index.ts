import { Client, GatewayIntentBits, Partials, Events, InteractionType } from "discord.js";
import { db, guilds, guildConfigs, protectionSettings, commandConfigs } from "../db";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { handleCommand } from "./commands";
import { handleGuildMemberAdd } from "./events/guildMemberAdd";
import { startBotServer } from "./server";
import {
  handlePanelCommand,
  handlePanelSelect,
  handleTicketCreate,
  handleTicketButton,
  handleTicketModal,
} from "./tickets";
import { registerCommands } from "./registerCommands";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Channel, Partials.Message],
});

// Start the bot server immediately so API endpoints work
startBotServer(3001);

client.once(Events.ClientReady, async (c) => {
  console.log(`Bot is ready! Logged in as ${c.user.tag}`);
  console.log(`Serving ${c.guilds.cache.size} guilds`);
  
  await registerCommands(c.user.id);
  
  for (const [guildId, guild] of c.guilds.cache) {
    await syncGuild(guild);
  }
});

async function syncGuild(guild: any) {
  try {
    const existingGuild = await db.query.guilds.findFirst({
      where: eq(guilds.id, guild.id),
    });

    if (!existingGuild) {
      await db.insert(guilds).values({
        id: guild.id,
        name: guild.name,
        icon: guild.iconURL(),
        ownerId: guild.ownerId,
      });

      await db.insert(guildConfigs).values({
        id: nanoid(),
        guildId: guild.id,
      });

      await db.insert(protectionSettings).values({
        id: nanoid(),
        guildId: guild.id,
      });

      const defaultCommands = ["timeout", "ban", "kick", "warn", "mute", "unmute"];
      for (const cmd of defaultCommands) {
        await db.insert(commandConfigs).values({
          id: nanoid(),
          guildId: guild.id,
          commandName: cmd,
        });
      }
    } else {
      await db.update(guilds)
        .set({ name: guild.name, icon: guild.iconURL(), updatedAt: new Date() })
        .where(eq(guilds.id, guild.id));
    }
  } catch (error) {
    console.error(`Error syncing guild ${guild.id}:`, error);
  }
}

client.on(Events.GuildCreate, async (guild) => {
  console.log(`Joined new guild: ${guild.name}`);
  await syncGuild(guild);
});

client.on(Events.GuildMemberAdd, async (member) => {
  await handleGuildMemberAdd(member, db);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  if (message.guild) {
    await handleCommand(message, client, db);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "panel") {
        await handlePanelCommand(interaction);
      }
    } else if (interaction.isStringSelectMenu()) {
      if (interaction.customId === "panel_select") {
        await handlePanelSelect(interaction);
      }
    } else if (interaction.isButton()) {
      const customId = interaction.customId;
      
      if (customId.startsWith("ticket_create_")) {
        const buttonId = customId.replace("ticket_create_", "");
        await handleTicketCreate(interaction, buttonId);
      } else if (customId.startsWith("ticket_")) {
        const parts = customId.split("_");
        const action = parts[1];
        const ticketId = parts.slice(2).join("_");
        await handleTicketButton(interaction, action, ticketId);
      } else if (customId === "ticket_cancel_delete") {
        await interaction.update({ content: "تم الإلغاء", components: [] });
      }
    } else if (interaction.type === InteractionType.ModalSubmit) {
      if (interaction.customId.startsWith("modal_")) {
        await handleTicketModal(interaction);
      }
    }
  } catch (error) {
    console.error("Interaction error:", error);
  }
});

export { client };

console.log("Attempting to login to Discord...");
client.login(process.env.DISCORD_TOKEN)
  .then(() => {
    console.log("Discord login successful!");
  })
  .catch((error) => {
    console.error("Failed to login to Discord:", error.message);
    console.error("Please check your DISCORD_TOKEN is valid");
  });
