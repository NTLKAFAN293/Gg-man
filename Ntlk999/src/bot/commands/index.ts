import { Message, Client, PermissionFlagsBits, GuildMember } from "discord.js";
import { eq, and } from "drizzle-orm";
import { guildConfigs, commandConfigs } from "../../db";

const defaultCommands: Record<string, string> = {
  timeout: "timeout",
  ban: "ban",
  kick: "kick",
  warn: "warn",
  mute: "mute",
  unmute: "unmute",
};

export async function handleCommand(message: Message, client: Client, db: any) {
  if (!message.guild || !message.member) return;

  const guildConfig = await db.query.guildConfigs.findFirst({
    where: eq(guildConfigs.guildId, message.guild.id),
  });

  const prefix = guildConfig?.prefix || "!";
  console.log(`[CMD] Message: "${message.content}", Prefix: "${prefix}"`);
  
  if (!message.content.startsWith(prefix)) {
    console.log(`[CMD] Message doesn't start with prefix`);
    return;
  }

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const commandName = args.shift()?.toLowerCase();
  console.log(`[CMD] Command name: "${commandName}", Args:`, args);
  if (!commandName) return;

  const cmdConfigs = await db.query.commandConfigs.findMany({
    where: eq(commandConfigs.guildId, message.guild.id),
  });

  let actualCommand = null;
  let cmdConfig = null;

  for (const config of cmdConfigs) {
    console.log(`[CMD] Checking config: name="${config.commandName}", alias="${config.alias}", enabled=${config.enabled}`);
    if (config.alias?.toLowerCase() === commandName || config.commandName === commandName) {
      actualCommand = config.commandName;
      cmdConfig = config;
      break;
    }
  }

  console.log(`[CMD] Found command: "${actualCommand}", enabled: ${cmdConfig?.enabled}`);
  if (!actualCommand || !cmdConfig?.enabled) return;

  const hasPermission = await checkPermission(message.member, cmdConfig, message);
  if (!hasPermission) {
    await message.reply("❌ ليس لديك صلاحية استخدام هذا الأمر.");
    return;
  }

  switch (actualCommand) {
    case "timeout":
      await handleTimeout(message, args);
      break;
    case "ban":
      await handleBan(message, args);
      break;
    case "kick":
      await handleKick(message, args);
      break;
    case "warn":
      await handleWarn(message, args);
      break;
    case "mute":
      await handleMute(message, args);
      break;
    case "unmute":
      await handleUnmute(message, args);
      break;
  }
}

async function checkPermission(member: GuildMember, cmdConfig: any, message: Message): Promise<boolean> {
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const allowedRoles = cmdConfig.allowedRoles || [];
  const allowedUsers = cmdConfig.allowedUsers || [];
  const allowedChannels = cmdConfig.allowedChannels || [];

  if (allowedChannels.length > 0 && !allowedChannels.includes(message.channel.id)) {
    return false;
  }

  if (allowedUsers.length > 0 && allowedUsers.includes(member.id)) return true;

  if (allowedRoles.length > 0) {
    for (const roleId of allowedRoles) {
      if (member.roles.cache.has(roleId)) return true;
    }
  }

  if (allowedChannels.length > 0 && allowedChannels.includes(message.channel.id)) {
    if (allowedRoles.length === 0 && allowedUsers.length === 0) {
      return true;
    }
  }

  if (allowedRoles.length === 0 && allowedUsers.length === 0 && allowedChannels.length === 0) {
    return member.permissions.has(PermissionFlagsBits.ModerateMembers);
  }

  return false;
}

function parseDuration(duration: string): number | null {
  const match = duration.match(/^(\d+)(m|h|d|w)$/);
  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case "m": return value * 60 * 1000;
    case "h": return value * 60 * 60 * 1000;
    case "d": return value * 24 * 60 * 60 * 1000;
    case "w": return value * 7 * 24 * 60 * 60 * 1000;
    default: return null;
  }
}

async function handleTimeout(message: Message, args: string[]) {
  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply("❌ يرجى ذكر المستخدم. مثال: `!timeout @user 1h`");
    return;
  }

  const durationStr = args[1];
  if (!durationStr) {
    await message.reply("❌ يرجى تحديد المدة. مثال: `1m`, `1h`, `1d`, `1w`");
    return;
  }

  const duration = parseDuration(durationStr);
  if (!duration) {
    await message.reply("❌ صيغة المدة غير صحيحة. استخدم: `1m`, `1h`, `1d`, `1w`");
    return;
  }

  const reason = args.slice(2).join(" ") || "لم يتم تحديد سبب";

  try {
    await target.timeout(duration, reason);
    await message.reply({
      embeds: [{
        title: "⏰ تم كتم المستخدم",
        fields: [
          { name: "المستخدم", value: `${target.user.tag}`, inline: true },
          { name: "المدة", value: durationStr, inline: true },
          { name: "السبب", value: reason, inline: false },
          { name: "بواسطة", value: `${message.author.tag}`, inline: true },
        ],
        color: 0xFFA500,
        timestamp: new Date().toISOString(),
      }]
    });
  } catch (error) {
    await message.reply("❌ فشل في كتم المستخدم. تأكد من صلاحيات البوت.");
  }
}

async function handleBan(message: Message, args: string[]) {
  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply("❌ يرجى ذكر المستخدم. مثال: `!ban @user سبب الحظر`");
    return;
  }

  const reason = args.slice(1).join(" ") || "لم يتم تحديد سبب";

  try {
    await target.ban({ reason });
    await message.reply({
      embeds: [{
        title: "🔨 تم حظر المستخدم",
        fields: [
          { name: "المستخدم", value: `${target.user.tag}`, inline: true },
          { name: "السبب", value: reason, inline: false },
          { name: "بواسطة", value: `${message.author.tag}`, inline: true },
        ],
        color: 0xED4245,
        timestamp: new Date().toISOString(),
      }]
    });
  } catch (error) {
    await message.reply("❌ فشل في حظر المستخدم. تأكد من صلاحيات البوت.");
  }
}

async function handleKick(message: Message, args: string[]) {
  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply("❌ يرجى ذكر المستخدم. مثال: `!kick @user سبب الطرد`");
    return;
  }

  const reason = args.slice(1).join(" ") || "لم يتم تحديد سبب";

  try {
    await target.kick(reason);
    await message.reply({
      embeds: [{
        title: "👢 تم طرد المستخدم",
        fields: [
          { name: "المستخدم", value: `${target.user.tag}`, inline: true },
          { name: "السبب", value: reason, inline: false },
          { name: "بواسطة", value: `${message.author.tag}`, inline: true },
        ],
        color: 0xFFA500,
        timestamp: new Date().toISOString(),
      }]
    });
  } catch (error) {
    await message.reply("❌ فشل في طرد المستخدم. تأكد من صلاحيات البوت.");
  }
}

async function handleWarn(message: Message, args: string[]) {
  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply("❌ يرجى ذكر المستخدم. مثال: `!warn @user سبب التحذير`");
    return;
  }

  const reason = args.slice(1).join(" ") || "لم يتم تحديد سبب";

  await message.reply({
    embeds: [{
      title: "⚠️ تحذير",
      fields: [
        { name: "المستخدم", value: `${target.user.tag}`, inline: true },
        { name: "السبب", value: reason, inline: false },
        { name: "بواسطة", value: `${message.author.tag}`, inline: true },
      ],
      color: 0xFFFF00,
      timestamp: new Date().toISOString(),
    }]
  });
}

async function handleMute(message: Message, args: string[]) {
  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply("❌ يرجى ذكر المستخدم. مثال: `!mute @user 1h`");
    return;
  }

  const durationStr = args[1] || "1h";
  const duration = parseDuration(durationStr);
  if (!duration) {
    await message.reply("❌ صيغة المدة غير صحيحة.");
    return;
  }

  const reason = args.slice(2).join(" ") || "لم يتم تحديد سبب";

  try {
    await target.timeout(duration, reason);
    await message.reply({
      embeds: [{
        title: "🔇 تم كتم المستخدم",
        fields: [
          { name: "المستخدم", value: `${target.user.tag}`, inline: true },
          { name: "المدة", value: durationStr, inline: true },
          { name: "السبب", value: reason, inline: false },
        ],
        color: 0x808080,
        timestamp: new Date().toISOString(),
      }]
    });
  } catch (error) {
    await message.reply("❌ فشل في كتم المستخدم.");
  }
}

async function handleUnmute(message: Message, args: string[]) {
  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply("❌ يرجى ذكر المستخدم. مثال: `!unmute @user`");
    return;
  }

  try {
    await target.timeout(null);
    await message.reply({
      embeds: [{
        title: "🔊 تم إلغاء كتم المستخدم",
        fields: [
          { name: "المستخدم", value: `${target.user.tag}`, inline: true },
          { name: "بواسطة", value: `${message.author.tag}`, inline: true },
        ],
        color: 0x57F287,
        timestamp: new Date().toISOString(),
      }]
    });
  } catch (error) {
    await message.reply("❌ فشل في إلغاء كتم المستخدم.");
  }
}
