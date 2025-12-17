import { REST, Routes, SlashCommandBuilder } from "discord.js";

const commands = [
  new SlashCommandBuilder()
    .setName("panel")
    .setDescription("إرسال بانل التذاكر في القناة الحالية")
    .toJSON(),
];

export async function registerCommands(clientId: string) {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    console.error("No DISCORD_TOKEN found");
    return;
  }

  const rest = new REST({ version: "10" }).setToken(token);

  try {
    console.log("Registering slash commands...");
    await rest.put(Routes.applicationCommands(clientId), { body: commands });
    console.log("Slash commands registered successfully!");
  } catch (error) {
    console.error("Error registering commands:", error);
  }
}
