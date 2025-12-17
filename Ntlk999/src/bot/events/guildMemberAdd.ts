import { GuildMember } from "discord.js";
import { eq } from "drizzle-orm";
import { protectionSettings } from "../../db";

export async function handleGuildMemberAdd(member: GuildMember, db: any) {
  if (!member.user.bot) return;

  const protection = await db.query.protectionSettings.findFirst({
    where: eq(protectionSettings.guildId, member.guild.id),
  });

  if (!protection?.antiBot) return;

  const allowedUsers = protection.antiBotAllowedUsers || [];
  const allowedRoles = protection.antiBotAllowedRoles || [];
  const testMode = protection.testMode || false;
  
  const auditLogs = await member.guild.fetchAuditLogs({
    type: 28,
    limit: 1,
  });

  const addedBy = auditLogs.entries.first()?.executor;
  
  if (!testMode && addedBy) {
    if (allowedUsers.includes(addedBy.id)) {
      return;
    }
    
    if (addedBy.id === member.guild.ownerId) {
      return;
    }
    
    try {
      const adderMember = await member.guild.members.fetch(addedBy.id);
      const hasAllowedRole = adderMember.roles.cache.some(role => allowedRoles.includes(role.id));
      if (hasAllowedRole) {
        return;
      }
    } catch (e) {
    }
  }

  try {
    await member.kick("حماية ضد البوتات - تم الطرد تلقائياً");
    console.log(`Kicked bot ${member.user.tag} from ${member.guild.name}`);
  } catch (error) {
    console.error(`Failed to kick bot ${member.user.tag}:`, error);
  }
}
