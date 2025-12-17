import { pgTable, text, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  discordId: text("discord_id").unique().notNull(),
  username: text("username").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const verificationCodes = pgTable("verification_codes", {
  id: text("id").primaryKey(),
  discordUsername: text("discord_username").notNull(),
  discordId: text("discord_id"),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const guilds = pgTable("guilds", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon"),
  ownerId: text("owner_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const guildConfigs = pgTable("guild_configs", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").references(() => guilds.id).notNull(),
  prefix: text("prefix").default("!").notNull(),
  language: text("language").default("ar").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const commandConfigs = pgTable("command_configs", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").references(() => guilds.id).notNull(),
  commandName: text("command_name").notNull(),
  alias: text("alias"),
  enabled: boolean("enabled").default(true).notNull(),
  allowedRoles: jsonb("allowed_roles").$type<string[]>().default([]),
  allowedUsers: jsonb("allowed_users").$type<string[]>().default([]),
  allowedChannels: jsonb("allowed_channels").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const protectionSettings = pgTable("protection_settings", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").references(() => guilds.id).notNull(),
  antiLink: boolean("anti_link").default(false).notNull(),
  antiLinkAllowedRoles: jsonb("anti_link_allowed_roles").$type<string[]>().default([]),
  antiLinkAllowedUsers: jsonb("anti_link_allowed_users").$type<string[]>().default([]),
  antiBot: boolean("anti_bot").default(false).notNull(),
  antiBotAllowedRoles: jsonb("anti_bot_allowed_roles").$type<string[]>().default([]),
  antiBotAllowedUsers: jsonb("anti_bot_allowed_users").$type<string[]>().default([]),
  automodRuleId: text("automod_rule_id"),
  testMode: boolean("test_mode").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
