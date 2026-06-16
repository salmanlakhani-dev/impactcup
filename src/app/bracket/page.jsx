"use client";

import { useEffect, useState } from "react";
import { dbService } from "@/lib/db";
import { Trophy, Calendar, Sparkles, MapPin, Clock, ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function BracketPage() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeMatches = dbService.subscribeToMatches((data) => {
      setMatches(data);
    });

    let unsubscribeTeams = dbService.subscribeToTeams((data) => {
      setTeams(data);
      setLoading(false);
    });

    return () => {
      unsubscribeMatches();
      unsubscribeTeams();
    };
  }, []);

  const sf1 = matches.find((m) => m.stage === "semi1");
  const sf2 = matches.find((m) => m.stage === "semi2");
  const final = matches.find((m) => m.stage === "final");

  const getTeamName = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    return team ? team.name : teamId;
  };

  const getTeamShort = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    return team ? team.shortName : teamId;
  };

  const getTeamLogoColor = (teamId) => {
    if (typeof teamId === "string" && (teamId.startsWith("Seed") || teamId.startsWith("Winner"))) {
      return "bg-slate-800 text-slate-500 border-slate-700";
    }
    return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  };

  const renderMatchCard = (match, title) => {
    if (!match) {
      return (
        <div className="rounded-xl border border-slate-900 bg-slate-950/20 p-5 text-center text-xs text-slate-500">
          Match details loading...
        </div>
      );
    }

    const tA = teams.find((t) => t.id === match.teamAId) || { name: match.teamAId, shortName: match.teamAId };
    const tB = teams.find((t) => t.id === match.teamBId) || { name: match.teamBId, shortName: match.teamBId };

    const isLive = match.status === "live" || match.status === "innings_break";
    const isCompleted = match.status === "completed";

    return (
      <div className={`relative overflow-hidden rounded-2xl border transition-all duration-300 shadow-lg ${
        isLive 
          ? "bg-slate-900/80 border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.08)] scale-[1.02]" 
          : isCompleted 
            ? "bg-slate-950/40 border-slate-800/80" 
            : "bg-slate-950/20 border-slate-900"
      }`}>
        <div className="px-4 py-2 bg-slate-950/80 border-b border-slate-900 flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">{title}</span>
          
          {isLive ? (
            <div className="flex items-center space-x-1.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500"></span>
              </span>
              <span className="text-[9px] font-black uppercase tracking-widest text-red-500">LIVE</span>
            </div>
          ) : isCompleted ? (
            <div className="flex items-center space-x-1 text-[9px] font-bold text-emerald-400 uppercase tracking-widest">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Final</span>
            </div>
          ) : (
            <div className="flex items-center space-x-1 text-[9px] font-bold text-slate-500 uppercase tracking-widest">
              <Clock className="w-3 h-3" />
              <span>Scheduled</span>
            </div>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black border ${getTeamLogoColor(match.teamAId)}`}>
                {getTeamShort(match.teamAId)[0]}
              </div>
              <span className={`text-xs font-bold truncate ${
                isCompleted && match.result?.winnerId === match.teamAId 
                  ? "text-emerald-400" 
                  : isCompleted && match.result?.winnerId !== match.teamAId 
                    ? "text-slate-500 line-through" 
                    : "text-slate-200"
              }`}>
                {getTeamName(match.teamAId)}
              </span>
            </div>
            {isCompleted && match.result?.winnerId === match.teamAId && (
              <Trophy className="w-3.5 h-3.5 text-yellow-500 shrink-0 ml-2" />
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black border ${getTeamLogoColor(match.teamBId)}`}>
                {getTeamShort(match.teamBId)[0]}
              </div>
              <span className={`text-xs font-bold truncate ${
                isCompleted && match.result?.winnerId === match.teamBId 
                  ? "text-emerald-400" 
                  : isCompleted && match.result?.winnerId !== match.teamBId 
                    ? "text-slate-500 line-through" 
                    : "text-slate-200"
              }`}>
                {getTeamName(match.teamBId)}
              </span>
            </div>
            {isCompleted && match.result?.winnerId === match.teamBId && (
              <Trophy className="w-3.5 h-3.5 text-yellow-500 shrink-0 ml-2" />
            )}
          </div>

          <div className="pt-2 border-t border-slate-900/60 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
            <div className="flex items-center space-x-1">
              <Calendar className="w-3 h-3 text-emerald-400" />
              <span>{match.date.split("-")[2]} JUL • {match.start}</span>
            </div>
            <div className="flex items-center space-x-1">
              <MapPin className="w-3 h-3 text-emerald-400" />
              <span>Ground {match.ground}</span>
            </div>
          </div>
        </div>

        <Link
          href={`/match/${match.id}`}
          className="absolute inset-0 z-10 opacity-0 hover:opacity-100 bg-slate-950/20 backdrop-blur-[1px] flex items-center justify-center transition-all duration-200"
        >
          <span className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold uppercase tracking-wider shadow-lg">
            <span>Match Portal</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        </Link>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Bracket...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <div className="border-b border-slate-900 pb-5">
        <div className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
          <Trophy className="w-3.5 h-3.5" />
          <span>Championship Path</span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">
          TOURNAMENT BRACKET
        </h1>
        <p className="text-sm text-slate-400">
          The road to the Impact Cup 2026 title. The top 4 group stage teams feed into the playoff bracket.
        </p>
      </div>

      <div className="relative overflow-x-auto py-8">
        <div className="min-w-[900px] grid grid-cols-3 gap-8 items-center relative">
          
          <div className="space-y-16 relative">
            <div className="relative">
              {renderMatchCard(sf1, "Semi-Final 1")}
              <div className="absolute right-0 top-1/2 -mr-8 w-8 h-[2px] bg-slate-800"></div>
            </div>

            <div className="relative">
              {renderMatchCard(sf2, "Semi-Final 2")}
              <div className="absolute right-0 top-1/2 -mr-8 w-8 h-[2px] bg-slate-800"></div>
            </div>

            <div className="absolute top-[100px] bottom-[100px] -right-8 w-[2px] bg-slate-800"></div>
          </div>

          <div className="relative px-8">
            <div className="absolute left-0 top-1/2 -ml-8 w-8 h-[2px] bg-slate-800"></div>
            <div className="absolute right-0 top-1/2 -mr-8 w-8 h-[2px] bg-slate-800"></div>
            
            {renderMatchCard(final, "Grand Final")}
          </div>

          <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 shadow-xl relative min-h-[220px]">
            <div className="absolute left-0 top-1/2 -ml-8 w-8 h-[2px] bg-slate-800"></div>
            
            <Trophy className="w-16 h-16 text-yellow-500 animate-pulse mb-3 drop-shadow-[0_0_15px_rgba(234,179,8,0.2)]" />
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">CHAMPION</h3>
            
            {final?.status === "completed" && final.result?.winnerId ? (
              <div className="text-center mt-2 space-y-1">
                <span className="text-xl font-black text-white block">
                  {getTeamName(final.result.winnerId)}
                </span>
                <span className="inline-flex items-center space-x-1 bg-yellow-500/10 border border-yellow-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-yellow-500">
                  <Sparkles className="w-3 h-3" />
                  <span>Impact Cup Winner 2026</span>
                </span>
              </div>
            ) : (
              <div className="text-slate-500 text-xs italic text-center mt-3">
                Awaiting Grand Final completion...
              </div>
            )}
          </div>
          
        </div>
      </div>

      <section className="bg-slate-950/40 border border-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
          Playoff Bracket Rules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-400 leading-relaxed">
          <div className="space-y-2">
            <h4 className="font-bold text-slate-200">Qualifications</h4>
            <p>
              Once the 12 group stage matches are complete, the standings points table is finalized. The top 4 teams fill the bracket:
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>**Semi-Final 1:** Rank #1 vs Rank #4.</li>
              <li>**Semi-Final 2:** Rank #2 vs Rank #3.</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold text-slate-200">The Grand Final</h4>
            <p>
              The winner of Semi-Final 1 and the winner of Semi-Final 2 advance to the Grand Final, played on Sunday evening under the lights at Ground S.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
