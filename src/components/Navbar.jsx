"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { dbService } from "@/lib/db";
import { Trophy, Calendar, BarChart3, ShieldAlert, Monitor, Home, LogOut } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [adminUser, setAdminUser] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const unsubscribe = dbService.subscribeToAuth((user) => {
      setAdminUser(user);
    });

    const handleScroll = () => {
      if (window.scrollY > 10) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      unsubscribe();
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await dbService.logout();
      router.push("/");
    } catch (e) {
      console.error("Logout failed:", e);
    }
  };

  if (pathname.startsWith("/display")) return null;

  const navItems = [
    { name: "Live Scores", path: "/", icon: Home },
    { name: "Schedule", path: "/schedule", icon: Calendar },
    { name: "Standings", path: "/standings", icon: BarChart3 },
    { name: "Playoff Bracket", path: "/bracket", icon: Trophy },
    { name: "Stadium Display", path: "/display", icon: Monitor },
  ];

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled 
          ? "bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 shadow-lg" 
          : "bg-slate-950/40 backdrop-blur-sm border-b border-slate-900/30"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative w-10 h-10 overflow-hidden rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 group-hover:border-emerald-500/50 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <img
                src="/logo.jpeg"
                alt="Impact Cup Logo"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              <Trophy className="absolute text-emerald-400 w-5 h-5 group-hover:animate-bounce" />
            </div>
            <div>
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white group-hover:text-emerald-400 transition-colors duration-200">
                IMPACT CUP
              </span>
              <span className="block text-[10px] text-emerald-400 font-bold tracking-widest uppercase -mt-1">
                Niagara 2026
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex space-x-1 lg:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]"
                      : "text-slate-400 hover:text-white hover:bg-slate-900/60"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-emerald-400" : "text-slate-400"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center space-x-3">
            {adminUser ? (
              <div className="flex items-center space-x-2">
                <Link
                  href="/admin"
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all duration-200 ${
                    pathname.startsWith("/admin")
                      ? "bg-amber-500/15 text-amber-400 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.1)]"
                      : "bg-slate-900/80 text-amber-400 border-amber-500/20 hover:bg-amber-500/10 hover:border-amber-500/40"
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Console</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200"
                  title="Logout Admin"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className={`flex items-center space-x-1 px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all duration-200 ${
                  pathname === "/login"
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-900 hover:border-slate-700"
                }`}
              >
                <span>Admin Login</span>
              </Link>
            )}
          </div>
        </div>

        <div className="flex md:hidden items-center justify-around py-3 border-t border-slate-900/60 bg-slate-950/95 fixed bottom-0 left-0 right-0 z-50 backdrop-blur-md shadow-2xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex flex-col items-center justify-center py-1 px-3 rounded-md transition-all duration-200 ${
                  isActive ? "text-emerald-400 scale-105" : "text-slate-500 hover:text-slate-300"
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="text-[9px] font-bold tracking-tight">{item.name.split(" ")[1] || item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
