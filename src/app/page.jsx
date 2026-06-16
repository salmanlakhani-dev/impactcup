"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { dbService } from "@/lib/db";
import LiveMatchCard from "@/components/LiveMatchCard";
import { Trophy, Calendar, Sparkles, MapPin, Clock, CheckCircle2, Award } from "lucide-react";

export default function Home() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("live");

  useEffect(() => {
    let unsubscribeMatches = () => {};
    let unsubscribeTeams = () => {};
    let unsubscribeStandings = () => {};

    const loadData = async () => {
      unsubscribeMatches = dbService.subscribeToMatches((data) => {
        setMatches(data);
      });

      unsubscribeTeams = dbService.subscribeToTeams((data) => {
        setTeams(data);
      });

      unsubscribeStandings = dbService.subscribeToStandings((data) => {
        setStandings(data);
      });

      setLoading(false);
    };

    loadData();

    return () => {
      unsubscribeMatches();
      unsubscribeTeams();
      unsubscribeStandings();
    };
  }, []);

  const liveMatches = matches.filter((m) => m.status === "live" || m.status === "innings_break");
  const upcomingMatches = matches.filter((m) => m.status === "scheduled");
  const completedMatches = matches.filter((m) => m.status === "completed");

  const formatDate = (dateStr) => {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Scores...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-[#0a0f1d] to-slate-950 border border-slate-800 p-6 sm:p-10 shadow-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl"></div>

        <div className="space-y-4 max-w-xl relative z-10">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full text-xs font-bold text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Niagara Falls Tournament</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
            IMPACT CUP <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">2026</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Welcome to the ultimate T20 cricket challenge. Follow matches in real time across 6 elite squads, 3 premium pitches, and 3 high-intensity days of playoff competition.
          </p>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-300">
            <span className="flex items-center space-x-1"><MapPin className="w-3.5 h-3.5 text-emerald-400" /> <span>Niagara, Canada</span></span>
            <span className="text-slate-700">•</span>
            <span className="flex items-center space-x-1"><Calendar className="w-3.5 h-3.5 text-emerald-400" /> <span>July 3 - July 5, 2026</span></span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 relative z-10 w-full md:w-auto">
          <Link
            href="/schedule"
            className="flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-slate-900 border border-slate-800 text-sm font-bold text-white hover:bg-slate-800 transition-colors"
          >
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>Full Schedule</span>
          </Link>
          <Link
            href="/bracket"
            className="flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/15 hover:shadow-emerald-500/25 transition-all"
          >
            <Trophy className="w-4 h-4" />
            <span>Tournament Bracket</span>
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex space-x-2 bg-slate-950 p-1.5 rounded-xl border border-slate-900">
            {[
              { id: "live", label: "Live Now", count: liveMatches.length },
              { id: "scheduled", label: "Upcoming", count: upcomingMatches.length },
              { id: "completed", label: "Completed", count: completedMatches.length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white border border-slate-800 shadow"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                  activeTab === tab.id ? "bg-slate-800 text-slate-300" : "bg-slate-950 text-slate-600"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {activeTab === "live" && (
              <>
                {liveMatches.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {liveMatches.map((m) => (
                      <LiveMatchCard key={m.id} match={m} teams={teams} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-10 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800/80 flex items-center justify-center mx-auto">
                      <Clock className="w-6 h-6 text-slate-500" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-300">No Matches Live Right Now</h3>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">All grounds are currently inactive. Check the schedule to see when the next matches begin.</p>
                    </div>
                    {upcomingMatches.length > 0 && (
                      <button
                        onClick={() => setActiveTab("scheduled")}
                        className="text-xs font-bold text-emerald-400 hover:underline inline-flex items-center space-x-1"
                      >
                        <span>View upcoming matches</span>
                        <span>&rarr;</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {activeTab === "scheduled" && (
              <div className="space-y-3">
                {upcomingMatches.length > 0 ? (
                  upcomingMatches.slice(0, 6).map((m) => {
                    const tA = teams.find((t) => t.id === m.teamAId) || { id: m.teamAId, name: m.teamAId, shortName: m.teamAId };
                    const tB = teams.find((t) => t.id === m.teamBId) || { id: m.teamBId, name: m.teamBId, shortName: m.teamBId };
                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-slate-900 bg-slate-950/40 p-4 flex items-center justify-between hover:border-slate-800 transition-colors"
                      >
                        <div className="flex items-center space-x-4">
                          <div className="flex flex-col items-center justify-center bg-slate-900 px-3 py-2 rounded-lg border border-slate-800 min-w-[70px]">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{m.date.split("-")[2]} JUL</span>
                            <span className="text-xs font-black text-slate-200">{m.start}</span>
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white flex items-center space-x-1.5">
                              <span>{tA.shortName}</span>
                              <span className="text-slate-500 font-normal text-xs">vs</span>
                              <span>{tB.shortName}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center space-x-1.5 mt-0.5">
                              <span>Ground {m.ground}</span>
                              <span>•</span>
                              <span>Day {m.day}</span>
                              <span>•</span>
                              <span className="text-emerald-500 font-bold uppercase text-[9px]">{m.stage}</span>
                            </div>
                          </div>
                        </div>
                        <Link
                          href={`/match/${m.id}`}
                          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-bold text-slate-300 transition-colors"
                        >
                          Match Portal
                        </Link>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-slate-500 text-xs">No scheduled matches remaining.</div>
                )}
              </div>
            )}

            {activeTab === "completed" && (
              <div className="space-y-3">
                {completedMatches.length > 0 ? (
                  completedMatches.slice(0, 6).map((m) => {
                    const tA = teams.find((t) => t.id === m.teamAId) || { id: m.teamAId, name: m.teamAId, shortName: m.teamAId };
                    const tB = teams.find((t) => t.id === m.teamBId) || { id: m.teamBId, name: m.teamBId, shortName: m.teamBId };
                    const winner = teams.find((t) => t.id === m.result?.winnerId);
                    
                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-slate-900 bg-slate-950/40 p-4 hover:border-slate-800 transition-colors space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-[10px] font-bold text-slate-500 uppercase">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{formatDate(m.date)}</span>
                            <span>•</span>
                            <span>Ground {m.ground}</span>
                            <span>•</span>
                            <span>{m.stage}</span>
                          </div>
                          <Link
                            href={`/match/${m.id}`}
                            className="text-[11px] font-bold text-emerald-400 hover:underline"
                          >
                            Scorecard &rarr;
                          </Link>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className={`text-sm font-bold ${m.result?.winnerId === tA.id ? "text-white" : "text-slate-400"}`}>
                              {tA.name}
                            </div>
                            <div className={`text-sm font-bold ${m.result?.winnerId === tB.id ? "text-white" : "text-slate-400"}`}>
                              {tB.name}
                            </div>
                          </div>
                          
                          <div className="text-right font-semibold text-xs text-slate-400">
                            {m.result?.winnerId === "tie" ? (
                              <span className="text-emerald-400 font-bold">Match Tied</span>
                            ) : (
                              <span>
                                <span className="text-emerald-400 font-bold">{winner?.shortName} </span>
                                {m.result?.summary}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-slate-500 text-xs">No completed matches yet.</div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-900 bg-slate-950/30 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-1.5">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Points Table</span>
              </h2>
              <Link href="/standings" className="text-xs text-emerald-400 hover:underline font-bold">
                View Full
              </Link>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-900 bg-slate-950/80">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3">Team</th>
                    <th className="py-2.5 px-2 text-center">P</th>
                    <th className="py-2.5 px-2 text-center">W</th>
                    <th className="py-2.5 px-2 text-center">PTS</th>
                    <th className="py-2.5 px-3 text-right">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900 text-xs font-semibold">
                  {standings.slice(0, 4).map((row, idx) => (
                    <tr
                      key={row.teamId}
                      className={`hover:bg-slate-900/40 transition-colors ${
                        idx < 4 ? "bg-emerald-500/[0.01]" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-200 truncate max-w-[120px]">
                        <span className="text-[10px] text-slate-500 mr-1.5">{idx + 1}</span>
                        {row.shortName}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-400">{row.played}</td>
                      <td className="py-2.5 px-2 text-center text-slate-400">{row.won}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-emerald-400">{row.points}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                        {row.nrr > 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-[10px] text-slate-500 italic">
              * Top 4 teams qualify for Day 3 playoffs.
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 to-slate-900 p-5 space-y-3 group hover:border-emerald-500/20 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-emerald-500/5 blur-2xl group-hover:bg-emerald-500/10 transition-all"></div>
            <Trophy className="w-8 h-8 text-emerald-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Playoff Bracket Map</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Track the path from Group Standings to the Semi-Finals and the Grand Final on Day 3. Updated in real time as matches complete.
            </p>
            <Link
              href="/bracket"
              className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 group-hover:translate-x-0.5 transition-transform mt-1"
            >
              <span>Explore Bracket Map</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
