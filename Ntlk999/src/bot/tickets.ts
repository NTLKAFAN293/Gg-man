import {
  Client,
  ButtonInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
  TextChannel,
  ChatInputCommandInteraction,
  StringSelectMenuBuilder,
  StringSelectMenuInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ModalSubmitInteraction,
  MessageActionRowComponentBuilder,
  GuildMember,
  User,
} from "discord.js";
import { db } from "../db";
import { ticketPanels, ticketButtons, tickets } from "../db/schema";
import { eq, and, max } from "drizzle-orm";
import { nanoid } from "nanoid";

const EMOJIS = {
  addPerson: "<:Addperson:1450903703102947469>",
  removePerson: "<:removeperson:1450904784130539642>",
  claim: "<:claim:1450904886349852854>",
  owner: "<:owner:1450905159650553947>",
  rename: "<:rename:1450904973964927108>",
  delete: "<:delete:1450905068369518602>",
  ticket: "🎫",
};

export async function handlePanelCommand(
  interaction: ChatInputCommandInteraction
) {
  if (!interaction.guild || !interaction.member) return;

  const member = interaction.member as GuildMember;
  if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      content: "ليس لديك صلاحية لاستخدام هذا الأمر",
      ephemeral: true,
    });
    return;
  }

  const panels = await db.query.ticketPanels.findMany({
    where: eq(ticketPanels.guildId, interaction.guild.id),
  });

  if (panels.length === 0) {
    await interaction.reply({
      content: "لا توجد بانلات تذاكر. أنشئ واحداً من لوحة التحكم أولاً.",
      ephemeral: true,
    });
    return;
  }

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId("panel_select")
    .setPlaceholder("اختر بانل التذاكر")
    .addOptions(
      panels.map((p) => ({
        label: p.name,
        value: p.id,
        description: p.embedTitle?.substring(0, 50),
      }))
    );

  const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(selectMenu);

  await interaction.reply({
    content: "اختر البانل الذي تريد إرساله:",
    components: [row],
    ephemeral: true,
  });
}

export async function handlePanelSelect(
  interaction: StringSelectMenuInteraction
) {
  const panelId = interaction.values[0];
  const panel = await db.query.ticketPanels.findFirst({
    where: eq(ticketPanels.id, panelId),
  });

  if (!panel) {
    await interaction.reply({ content: "البانل غير موجود", ephemeral: true });
    return;
  }

  const buttons = await db.query.ticketButtons.findMany({
    where: eq(ticketButtons.panelId, panelId),
  });

  const embed = new EmbedBuilder()
    .setTitle(panel.embedTitle || "تذاكر الدعم")
    .setDescription(panel.embedDescription || "اضغط على الزر المناسب لفتح تذكرة")
    .setColor(parseInt((panel.embedColor || "#5865F2").replace("#", ""), 16));

  if (panel.embedImage) {
    embed.setImage(panel.embedImage);
  }
  if (panel.embedThumbnail) {
    embed.setThumbnail(panel.embedThumbnail);
  }

  const buttonRows: ActionRowBuilder<MessageActionRowComponentBuilder>[] = [];
  let currentRow = new ActionRowBuilder<MessageActionRowComponentBuilder>();
  let buttonCount = 0;

  for (const btn of buttons) {
    const button = new ButtonBuilder()
      .setCustomId(`ticket_create_${btn.id}`)
      .setLabel(btn.label)
      .setStyle(ButtonStyle.Primary);

    if (btn.emoji) {
      button.setEmoji(btn.emoji);
    }

    currentRow.addComponents(button);
    buttonCount++;

    if (buttonCount === 5) {
      buttonRows.push(currentRow);
      currentRow = new ActionRowBuilder<MessageActionRowComponentBuilder>();
      buttonCount = 0;
    }
  }

  if (buttonCount > 0) {
    buttonRows.push(currentRow);
  }

  const channel = interaction.channel as TextChannel;
  await channel.send({
    embeds: [embed],
    components: buttonRows,
  });

  await interaction.update({
    content: "تم إرسال البانل بنجاح!",
    components: [],
  });
}

export async function handleTicketCreate(
  interaction: ButtonInteraction,
  buttonId: string
) {
  if (!interaction.guild || !interaction.member) return;

  const button = await db.query.ticketButtons.findFirst({
    where: eq(ticketButtons.id, buttonId),
  });

  if (!button) {
    await interaction.reply({ content: "حدث خطأ", ephemeral: true });
    return;
  }

  const panel = await db.query.ticketPanels.findFirst({
    where: eq(ticketPanels.id, button.panelId),
  });

  if (!panel) {
    await interaction.reply({ content: "البانل غير موجود", ephemeral: true });
    return;
  }

  const existingTicket = await db.query.tickets.findFirst({
    where: and(
      eq(tickets.guildId, interaction.guild.id),
      eq(tickets.userId, interaction.user.id),
      eq(tickets.status, "open")
    ),
  });

  if (existingTicket) {
    await interaction.reply({
      content: `لديك تذكرة مفتوحة بالفعل: <#${existingTicket.channelId}>`,
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const maxTicketResult = await db
    .select({ maxNum: max(tickets.ticketNumber) })
    .from(tickets)
    .where(eq(tickets.guildId, interaction.guild.id));

  const ticketNumber = (maxTicketResult[0]?.maxNum || 0) + 1;

  const category = interaction.guild.channels.cache.get(button.categoryId);

  const ticketChannel = await interaction.guild.channels.create({
    name: `ticket-${ticketNumber}`,
    type: ChannelType.GuildText,
    parent: category?.type === ChannelType.GuildCategory ? button.categoryId : undefined,
    permissionOverwrites: [
      {
        id: interaction.guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: interaction.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.EmbedLinks,
        ],
      },
      ...(panel.supportRoleId
        ? [
            {
              id: panel.supportRoleId,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ManageMessages,
              ],
            },
          ]
        : []),
    ],
  });

  const ticketId = nanoid();
  await db.insert(tickets).values({
    id: ticketId,
    guildId: interaction.guild.id,
    channelId: ticketChannel.id,
    userId: interaction.user.id,
    panelId: panel.id,
    buttonId: button.id,
    ticketNumber,
    status: "open",
  });

  const welcomeEmbed = new EmbedBuilder()
    .setTitle(`${EMOJIS.ticket} تذكرة #${ticketNumber}`)
    .setDescription(panel.welcomeMessage || "مرحباً! سيتم الرد عليك قريباً.")
    .setColor(0x5865f2)
    .addFields(
      { name: "صاحب التذكرة", value: `<@${interaction.user.id}>`, inline: true },
      { name: "القسم", value: button.label, inline: true }
    )
    .setTimestamp();

  const controlButtons = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_add_${ticketId}`)
      .setEmoji(EMOJIS.addPerson)
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`ticket_remove_${ticketId}`)
      .setEmoji(EMOJIS.removePerson)
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`ticket_claim_${ticketId}`)
      .setEmoji(EMOJIS.claim)
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`ticket_owner_${ticketId}`)
      .setEmoji(EMOJIS.owner)
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`ticket_rename_${ticketId}`)
      .setEmoji(EMOJIS.rename)
      .setStyle(ButtonStyle.Secondary)
  );

  const deleteButton = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_delete_${ticketId}`)
      .setEmoji(EMOJIS.delete)
      .setLabel("حذف التذكرة")
      .setStyle(ButtonStyle.Danger)
  );

  const mention = panel.supportRoleId ? `<@&${panel.supportRoleId}>` : "";

  await ticketChannel.send({
    content: `${mention} <@${interaction.user.id}>`,
    embeds: [welcomeEmbed],
    components: [controlButtons, deleteButton],
  });

  await interaction.editReply({
    content: `تم إنشاء تذكرتك: ${ticketChannel}`,
  });
}

export async function handleTicketButton(
  interaction: ButtonInteraction,
  action: string,
  ticketId: string
) {
  const ticket = await db.query.tickets.findFirst({
    where: eq(tickets.id, ticketId),
  });

  if (!ticket) {
    await interaction.reply({ content: "التذكرة غير موجودة", ephemeral: true });
    return;
  }

  const panel = await db.query.ticketPanels.findFirst({
    where: eq(ticketPanels.id, ticket.panelId),
  });

  const member = interaction.member as GuildMember;
  const isSupport = panel?.supportRoleId
    ? member.roles.cache.has(panel.supportRoleId)
    : member.permissions.has(PermissionFlagsBits.ManageChannels);
  const isOwner = interaction.user.id === ticket.userId;

  if (action === "owner") {
    await interaction.reply({
      content: `صاحب التذكرة: <@${ticket.userId}>`,
      ephemeral: true,
    });
    return;
  }

  if (!isSupport && !member.permissions.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      content: "هذه الأزرار لفريق الدعم فقط",
      ephemeral: true,
    });
    return;
  }

  const channel = interaction.channel as TextChannel;

  switch (action) {
    case "add": {
      const modal = new ModalBuilder()
        .setCustomId(`modal_add_${ticketId}`)
        .setTitle("إضافة شخص للتذكرة")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId("user_id")
              .setLabel("معرف المستخدم")
              .setStyle(TextInputStyle.Short)
              .setPlaceholder("123456789012345678")
              .setRequired(true)
          )
        );
      await interaction.showModal(modal);
      break;
    }

    case "remove": {
      const modal = new ModalBuilder()
        .setCustomId(`modal_remove_${ticketId}`)
        .setTitle("إزالة شخص من التذكرة")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId("user_id")
              .setLabel("معرف المستخدم")
              .setStyle(TextInputStyle.Short)
              .setPlaceholder("123456789012345678")
              .setRequired(true)
          )
        );
      await interaction.showModal(modal);
      break;
    }

    case "claim": {
      await db
        .update(tickets)
        .set({ claimedBy: interaction.user.id })
        .where(eq(tickets.id, ticketId));

      await interaction.reply({
        content: `تم استلام التذكرة بواسطة <@${interaction.user.id}>`,
      });
      break;
    }

    case "rename": {
      const modal = new ModalBuilder()
        .setCustomId(`modal_rename_${ticketId}`)
        .setTitle("تغيير اسم التذكرة")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId("new_name")
              .setLabel("الاسم الجديد")
              .setStyle(TextInputStyle.Short)
              .setPlaceholder("ticket-vip")
              .setRequired(true)
          )
        );
      await interaction.showModal(modal);
      break;
    }

    case "delete": {
      const confirmRow = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket_confirm_delete_${ticketId}`)
          .setLabel("تأكيد الحذف")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("ticket_cancel_delete")
          .setLabel("إلغاء")
          .setStyle(ButtonStyle.Secondary)
      );

      await interaction.reply({
        content: "هل أنت متأكد من حذف هذه التذكرة؟",
        components: [confirmRow],
        ephemeral: true,
      });
      break;
    }

    case "confirm_delete": {
      await interaction.deferReply({ ephemeral: true });
      await db
        .update(tickets)
        .set({ status: "closed", closedAt: new Date() })
        .where(eq(tickets.id, ticketId));

      await interaction.editReply({ content: "جاري حذف التذكرة..." });
      setTimeout(() => channel.delete().catch(() => {}), 3000);
      break;
    }
  }
}

export async function handleTicketModal(interaction: ModalSubmitInteraction) {
  const [_, action, ticketId] = interaction.customId.split("_");

  const ticket = await db.query.tickets.findFirst({
    where: eq(tickets.id, ticketId),
  });

  if (!ticket) {
    await interaction.reply({ content: "التذكرة غير موجودة", ephemeral: true });
    return;
  }

  const channel = interaction.channel as TextChannel;

  switch (action) {
    case "add": {
      const userId = interaction.fields.getTextInputValue("user_id");
      try {
        const user = await interaction.guild!.members.fetch(userId);
        await channel.permissionOverwrites.edit(user.id, {
          ViewChannel: true,
          SendMessages: true,
        });
        await interaction.reply({
          content: `تمت إضافة <@${userId}> للتذكرة`,
        });
      } catch {
        await interaction.reply({
          content: "لم يتم العثور على المستخدم",
          ephemeral: true,
        });
      }
      break;
    }

    case "remove": {
      const userId = interaction.fields.getTextInputValue("user_id");
      try {
        await channel.permissionOverwrites.delete(userId);
        await interaction.reply({
          content: `تمت إزالة <@${userId}> من التذكرة`,
        });
      } catch {
        await interaction.reply({
          content: "حدث خطأ",
          ephemeral: true,
        });
      }
      break;
    }

    case "rename": {
      const newName = interaction.fields.getTextInputValue("new_name");
      try {
        await channel.setName(newName);
        await interaction.reply({
          content: `تم تغيير اسم التذكرة إلى: ${newName}`,
        });
      } catch {
        await interaction.reply({
          content: "حدث خطأ في تغيير الاسم",
          ephemeral: true,
        });
      }
      break;
    }
  }
}
