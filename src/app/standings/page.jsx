"use client";

import { useEffect, useState } from "react";
import { dbService } from "@/lib/db";
import { BarChart3, HelpCircle, Shield } from "lucide-react";

export default function StandingsPage() {
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = dbService.subscribeToStandings((data) => {
      setStandings(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Standings...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-900 pb-5 gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Tournament Standings</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            POINTS TABLE
          </h1>
          <p className="text-sm text-slate-400">
            Real-time standings for the Impact Cup 2026 group stage.
          </p>
        </div>
        
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-400 flex items-center space-x-2 max-w-sm">
          <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Qualifying spots: Top 4 teams advance to the Day 3 Semi-Finals.</span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-900 bg-slate-950/20 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-900 text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="py-4 px-6">Rank & Team</th>
                <th className="py-4 px-3 text-center">Played</th>
                <th className="py-4 px-3 text-center">Won</th>
                <th className="py-4 px-3 text-center">Lost</th>
                <th className="py-4 px-3 text-center">Tied</th>
                <th className="py-4 px-3 text-center">Points</th>
                <th className="py-4 px-4 text-center">Runs For (Overs)</th>
                <th className="py-4 px-4 text-center">Runs Against (Overs)</th>
                <th className="py-4 px-6 text-right">NRR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900 text-sm font-semibold">
              {standings.map((row, idx) => {
                const isQualifying = idx < 4;
                const oversFor = (row.oversFor / 6).toFixed(1);
                const oversAgainst = (row.oversAgainst / 6).toFixed(1);
                
                return (
                  <tr
                    key={row.teamId}
                    className={`hover:bg-slate-900/40 transition-colors ${
                      isQualifying ? "bg-emerald-500/[0.01]" : "bg-slate-950/10"
                    }`}
                  >
                    <td className="py-4 px-6 flex items-center space-x-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black border ${
                        isQualifying
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-slate-900 text-slate-500 border-slate-800"
                      }`}>
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-white font-bold">{row.teamName}</div>
                        <div className="text-[10px] text-slate-500 tracking-wider uppercase font-bold">{row.shortName}</div>
                      </div>
                    </td>

                    <td className="py-4 px-3 text-center text-slate-300 font-medium">{row.played}</td>
                    <td className="py-4 px-3 text-center text-emerald-400">{row.won}</td>
                    <td className="py-4 px-3 text-center text-red-400">{row.lost}</td>
                    <td className="py-4 px-3 text-center text-amber-400">{row.tied}</td>
                    
                    <td className="py-4 px-3 text-center">
                      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-md text-xs font-extrabold shadow-[0_0_12px_rgba(16,185,129,0.05)]">
                        {row.points}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-center text-slate-400 font-mono text-xs">
                      {row.runsFor} / <span className="text-slate-500">{oversFor}</span>
                    </td>
                    <td className="py-4 px-4 text-center text-slate-400 font-mono text-xs">
                      {row.runsAgainst} / <span className="text-slate-500">{oversAgainst}</span>
                    </td>

                    <td className="py-4 px-6 text-right font-mono text-base font-extrabold">
                      <span className={row.nrr > 0 ? "text-emerald-400" : row.nrr < 0 ? "text-red-400" : "text-slate-400"}>
                        {row.nrr > 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <section className="bg-slate-950/40 border border-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
          <HelpCircle className="w-4 h-4 text-emerald-400" />
          <span>Net Run Rate (NRR) & Standings Rules</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-400 leading-relaxed">
          <div className="space-y-2">
            <h4 className="font-bold text-slate-200">1. Basic Scoring</h4>
            <ul className="list-disc pl-4 space-y-1">
              <li>Win = 2 points.</li>
              <li>Tie or No-Result = 1 point.</li>
              <li>Loss = 0 points.</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold text-slate-200">2. Net Run Rate Equation</h4>
            <p>
              NRR is calculated as: <br />
              <span className="font-mono text-[11px] text-emerald-400 font-bold">(runs scored / overs faced) − (runs conceded / overs bowled)</span>
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold text-slate-200">3. Bowled Out Rule</h4>
            <p>
              If a team is bowled out (all 10 wickets lost) before their allotted overs are complete, their NRR is calculated as if they had completed their full quota of 20 overs.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
