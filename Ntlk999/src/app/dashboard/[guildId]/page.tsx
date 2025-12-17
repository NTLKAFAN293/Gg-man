"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface GuildData {
  id: string;
  name: string;
  icon: string | null;
  config: any;
  commands: any[];
  protection: any;
  roles: any[];
  channels: any[];
}

export default function GuildPage() {
  const params = useParams();
  const router = useRouter();
  const [guild, setGuild] = useState<GuildData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"commands" | "protection">("commands");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchGuildData();
  }, [params.guildId]);

  const fetchGuildData = async () => {
    try {
      const res = await fetch(`/api/guild/${params.guildId}`);
      const data = await res.json();

      if (!data.success) {
        router.push("/dashboard");
        return;
      }

      setGuild(data.guild);
    } catch (e) {
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const updateCommand = async (commandId: string, updates: any) => {
    setSaving(true);
    try {
      await fetch(`/api/guild/${params.guildId}/command/${commandId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      await fetchGuildData();
    } finally {
      setSaving(false);
    }
  };

  const updateProtection = async (updates: any) => {
    setSaving(true);
    try {
      await fetch(`/api/guild/${params.guildId}/protection`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      await fetchGuildData();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">جاري التحميل...</div>
      </div>
    );
  }

  if (!guild) return null;

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/dashboard" className="text-gray-400 hover:text-white">
            ← العودة
          </Link>
          <div className="flex items-center gap-4">
            {guild.icon ? (
              <img src={guild.icon} alt={guild.name} className="w-12 h-12 rounded-full" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-discord-blurple flex items-center justify-center text-xl font-bold">
                {guild.name.charAt(0)}
              </div>
            )}
            <h1 className="text-2xl font-bold">{guild.name}</h1>
          </div>
          {saving && <span className="text-discord-green text-sm">جاري الحفظ...</span>}
        </div>

        <div className="flex gap-4 mb-6">
          <button
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "commands"
                ? "bg-discord-blurple text-white"
                : "bg-discord-darker text-gray-400 hover:text-white"
            }`}
            onClick={() => setActiveTab("commands")}
          >
            الأوامر الإدارية
          </button>
          <button
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "protection"
                ? "bg-discord-blurple text-white"
                : "bg-discord-darker text-gray-400 hover:text-white"
            }`}
            onClick={() => setActiveTab("protection")}
          >
            الحماية
          </button>
        </div>

        {activeTab === "commands" && (
          <div className="space-y-4">
            {guild.commands.map((cmd) => (
              <CommandCard
                key={cmd.id}
                command={cmd}
                roles={guild.roles}
                channels={guild.channels}
                onUpdate={(updates) => updateCommand(cmd.id, updates)}
              />
            ))}
          </div>
        )}

        {activeTab === "protection" && (
          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">حماية الروابط</h3>
                  <p className="text-gray-400 text-sm">منع إرسال الروابط باستخدام AutoMod</p>
                </div>
                <Toggle
                  active={guild.protection?.antiLink || false}
                  onChange={(v) => updateProtection({ antiLink: v })}
                />
              </div>
              {guild.protection?.antiLink && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <MultiSelect
                    label="الرتب المسموح لها"
                    options={guild.roles}
                    selected={guild.protection?.antiLinkAllowedRoles || []}
                    onChange={(v) => updateProtection({ antiLinkAllowedRoles: v })}
                  />
                </div>
              )}
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">حماية البوتات</h3>
                  <p className="text-gray-400 text-sm">طرد أي بوت يدخل السيرفر تلقائياً</p>
                </div>
                <Toggle
                  active={guild.protection?.antiBot || false}
                  onChange={(v) => updateProtection({ antiBot: v })}
                />
              </div>
              {guild.protection?.antiBot && (
                <div className="mt-4 pt-4 border-t border-gray-700 space-y-4">
                  <p className="text-sm text-gray-400">
                    ملاحظة: صاحب السيرفر والأشخاص المسموح لهم يمكنهم إضافة بوتات (إلا في وضع الاختبار)
                  </p>
                  <MultiSelect
                    label="الرتب المسموح لها بإضافة بوتات"
                    options={guild.roles}
                    selected={guild.protection?.antiBotAllowedRoles || []}
                    onChange={(v) => updateProtection({ antiBotAllowedRoles: v })}
                  />
                  <UserInput
                    label="الأشخاص المسموح لهم (معرف Discord)"
                    values={guild.protection?.antiBotAllowedUsers || []}
                    onChange={(v) => updateProtection({ antiBotAllowedUsers: v })}
                    placeholder="أدخل معرف المستخدم"
                  />
                </div>
              )}
            </div>

            <div className="card bg-yellow-900/20 border border-yellow-600/30">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-yellow-400">وضع الاختبار</h3>
                  <p className="text-gray-400 text-sm">عند التفعيل، حتى صاحب السيرفر يخضع للحماية (لاختبار الحماية بنفسك)</p>
                </div>
                <Toggle
                  active={guild.protection?.testMode || false}
                  onChange={(v) => updateProtection({ testMode: v })}
                />
              </div>
              {guild.protection?.testMode && (
                <div className="mt-4 pt-4 border-t border-yellow-600/30">
                  <p className="text-sm text-yellow-400">
                    تحذير: وضع الاختبار مفعل - سيتم طرد أي بوت تضيفه حتى لو كنت صاحب السيرفر!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CommandCard({ command, roles, channels, onUpdate }: any) {
  const [alias, setAlias] = useState(command.alias || "");
  const [showSettings, setShowSettings] = useState(false);

  const commandNames: Record<string, string> = {
    timeout: "كتم مؤقت (Timeout)",
    ban: "حظر (Ban)",
    kick: "طرد (Kick)",
    warn: "تحذير (Warn)",
    mute: "كتم (Mute)",
    unmute: "إلغاء الكتم (Unmute)",
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Toggle active={command.enabled} onChange={(v) => onUpdate({ enabled: v })} />
          <div>
            <h3 className="font-semibold">{commandNames[command.commandName] || command.commandName}</h3>
            <p className="text-gray-400 text-sm">
              الأمر: <code className="bg-discord-darkest px-2 py-0.5 rounded">{command.alias || command.commandName}</code>
            </p>
          </div>
        </div>
        <button
          className="text-gray-400 hover:text-white"
          onClick={() => setShowSettings(!showSettings)}
        >
          {showSettings ? "إخفاء" : "إعدادات"}
        </button>
      </div>

      {showSettings && (
        <div className="mt-4 pt-4 border-t border-gray-700 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">الاختصار الكتابي</label>
            <div className="flex gap-2">
              <input
                type="text"
                className="input flex-1"
                placeholder={command.commandName}
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
              />
              <button
                className="btn-primary"
                onClick={() => onUpdate({ alias: alias || null })}
              >
                حفظ
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              مثال: اكتب "wl" لتستخدم الأمر بدلاً من "{command.commandName}"
            </p>
          </div>

          <MultiSelect
            label="الرتب المسموح لها"
            options={roles}
            selected={command.allowedRoles || []}
            onChange={(v) => onUpdate({ allowedRoles: v })}
          />

          <MultiSelect
            label="القنوات المسموح فيها"
            options={channels}
            selected={command.allowedChannels || []}
            onChange={(v) => onUpdate({ allowedChannels: v })}
          />
        </div>
      )}
    </div>
  );
}

function Toggle({ active, onChange }: { active: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`relative inline-flex h-7 w-14 items-center rounded-full cursor-pointer transition-colors duration-300 ${
        active ? "bg-discord-green" : "bg-discord-border"
      }`}
      onClick={() => onChange(!active)}
    >
      <span
        className="absolute h-5 w-5 rounded-full bg-white shadow-lg transition-all duration-300"
        style={{
          insetInlineStart: active ? "24px" : "2px",
        }}
      />
    </button>
  );
}

function MultiSelect({ label, options, selected, onChange }: any) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOption = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s: string) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-2">{label}</label>
      <div className="relative">
        <button
          className="input text-right flex justify-between items-center"
          onClick={() => setIsOpen(!isOpen)}
        >
          <span>{selected.length > 0 ? `${selected.length} محدد` : "اختر..."}</span>
          <span>▼</span>
        </button>
        {isOpen && (
          <div className="absolute z-10 w-full mt-1 bg-discord-darkest border border-gray-600 rounded-md max-h-48 overflow-y-auto">
            {options.map((opt: any) => (
              <label
                key={opt.id}
                className="flex items-center gap-2 px-4 py-2 hover:bg-discord-dark cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(opt.id)}
                  onChange={() => toggleOption(opt.id)}
                />
                <span>{opt.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function UserInput({ label, values, onChange, placeholder }: any) {
  const [inputValue, setInputValue] = useState("");

  const addUser = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
      setInputValue("");
    }
  };

  const removeUser = (id: string) => {
    onChange(values.filter((v: string) => v !== id));
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-2">{label}</label>
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          className="input flex-1"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && addUser()}
        />
        <button className="btn-primary" onClick={addUser}>
          إضافة
        </button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {values.map((id: string) => (
            <span
              key={id}
              className="bg-discord-blurple/30 text-sm px-3 py-1 rounded-full flex items-center gap-2"
            >
              {id}
              <button
                className="text-red-400 hover:text-red-300"
                onClick={() => removeUser(id)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
