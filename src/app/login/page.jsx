"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { dbService } from "@/lib/db";
import { Trophy, Mail, Lock, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [isFirebase, setIsFirebase] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      setIsFirebase(dbService.isFirebase());
    });
    const unsubscribe = dbService.subscribeToAuth((user) => {
      if (user) {
        router.push("/admin");
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await dbService.login(email, password);
      router.push("/admin");
    } catch (err) {
      setError(err.message || "Failed to log in. Please check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemo = () => {
    if (isFirebase) {
      setEmail("salman@elevatetm.com");
      setPassword("");
    } else {
      setEmail("admin@impactcup.com");
      setPassword("admin123");
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8 bg-gradient-to-b from-[#05070f] via-[#090e1f] to-[#05070f]">
      <div className="max-w-md w-full space-y-8 bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl p-6 sm:p-10 shadow-2xl relative">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 rounded-full bg-emerald-500/5 blur-2xl"></div>

        <div className="text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Trophy className="h-6 w-6 text-emerald-400" />
          </div>
          <h2 className="mt-4 text-2xl font-black text-white tracking-tight">
            Scorer Console Login
          </h2>
          <p className="mt-1.5 text-xs text-slate-400 uppercase tracking-widest font-bold">
            {isFirebase ? "Firebase Live Database" : "Impact Cup 2026 Admin"}
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 flex items-start space-x-2 text-xs text-red-400 font-semibold">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="email-address" className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Admin Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-slate-800 bg-slate-950/60 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-semibold"
                  placeholder={isFirebase ? "salman@elevatetm.com" : "admin@impactcup.com"}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-slate-800 bg-slate-950/60 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-semibold"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-slate-950 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 shadow-lg shadow-emerald-500/10 transition-all disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Login to Console"}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-800/80 text-center space-y-3.5">
          <div className="text-xs text-slate-400">
            {isFirebase ? (
              <span>
                <span className="font-bold text-emerald-400">Live Firebase Connection Active:</span> Use the email below and the password configured in your Firebase Auth dashboard.
              </span>
            ) : (
              <span>
                <span className="font-bold text-slate-350">Sandbox Testing Mode:</span> Use the credentials below to access the scoring features.
              </span>
            )}
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-left space-y-1 text-slate-400 relative">
            {isFirebase ? (
              <>
                <div><span className="text-emerald-400 font-bold">Email:</span> salman@elevatetm.com</div>
                <div><span className="text-emerald-400 font-bold">Pass :</span> [Firebase Auth Password]</div>
              </>
            ) : (
              <>
                <div><span className="text-emerald-400 font-bold">Email:</span> admin@impactcup.com</div>
                <div><span className="text-emerald-400 font-bold">Pass :</span> admin123</div>
              </>
            )}
            
            <button
              onClick={handleUseDemo}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg text-[9px] font-bold text-emerald-400 hover:bg-slate-800 transition-all uppercase tracking-wider"
            >
              Fill Email
            </button>
          </div>
        </div>


      </div>
    </div>
  );
}
