"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Guild {
  id: string;
  name: string;
  icon: string | null;
  memberCount: number;
}

interface User {
  username: string;
  avatar: string | null;
}

export default function DashboardPage() {
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/user/guilds");
      const data = await res.json();

      if (!data.success) {
        router.push("/");
        return;
      }

      setUser(data.user);
      setGuilds(Array.isArray(data.guilds) ? data.guilds : []);
    } catch (e) {
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <nav className="bg-discord-surface border-b border-discord-border/30">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="skeleton w-40 h-8 rounded-lg" />
              <div className="skeleton w-32 h-10 rounded-lg" />
            </div>
          </div>
        </nav>
        <div className="max-w-7xl mx-auto p-6">
          <div className="skeleton w-64 h-8 rounded-lg mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card">
                <div className="flex items-center gap-4">
                  <div className="skeleton w-16 h-16 rounded-full" />
                  <div className="flex-1">
                    <div className="skeleton w-32 h-5 rounded mb-2" />
                    <div className="skeleton w-20 h-4 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <nav className="bg-discord-surface/80 backdrop-blur-xl border-b border-discord-border/30 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-10 h-10 rounded-xl shadow-glow"
                />
              ) : (
                <div className="w-10 h-10 bg-discord-blurple rounded-xl flex items-center justify-center shadow-glow text-white font-bold">
                  {user?.username?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-white">لوحة التحكم</h1>
                <p className="text-sm text-discord-text-muted">مرحباً، {user?.username}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="btn-secondary flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              تسجيل الخروج
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <svg className="w-6 h-6 text-discord-blurple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <h2 className="text-2xl font-bold text-white">السيرفرات</h2>
            <span className="badge-primary">{guilds.length} سيرفر</span>
          </div>
          <p className="text-discord-text-muted">السيرفرات التي تملك فيها صلاحية الإدارة والبوت موجود فيها</p>
        </div>

        {guilds.length === 0 ? (
          <div className="card text-center py-16 animate-fade-in">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-discord-elevated rounded-full mb-6">
              <svg className="w-10 h-10 text-discord-text-subtle" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">لا توجد سيرفرات متاحة</h3>
            <p className="text-discord-text-muted mb-6 max-w-md mx-auto">
              تأكد أن البوت موجود في السيرفرات التي تملك فيها صلاحية Administrator
            </p>
            <button onClick={fetchData} className="btn-primary">
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                تحديث
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {guilds.map((guild, index) => (
              <Link key={guild.id} href={`/dashboard/${guild.id}`}>
                <div 
                  className="card card-hover cursor-pointer animate-slide-up group"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="flex items-center gap-4">
                    {guild.icon ? (
                      <img
                        src={guild.icon}
                        alt={guild.name}
                        className="w-16 h-16 rounded-2xl shadow-discord group-hover:shadow-glow transition-shadow"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-discord-blurple to-discord-blurple-hover flex items-center justify-center text-2xl font-bold shadow-discord group-hover:shadow-glow transition-shadow">
                        {guild.name.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg text-white truncate group-hover:text-discord-blurple transition-colors">
                        {guild.name}
                      </h3>
                      <div className="flex items-center gap-2 text-discord-text-muted text-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        {guild.memberCount.toLocaleString()} عضو
                      </div>
                    </div>
                    <div className="text-discord-text-subtle group-hover:text-discord-blurple transition-colors">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="text-center py-8 text-discord-text-subtle text-sm">
        <p>لوحة تحكم البوت - جميع الحقوق محفوظة</p>
      </footer>
    </div>
  );
}
