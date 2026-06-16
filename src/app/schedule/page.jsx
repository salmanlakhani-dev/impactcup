"use client";

import { useEffect, useState } from "react";
import { dbService } from "@/lib/db";
import { Calendar, MapPin, Clock, Trophy, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function SchedulePage() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(1);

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

  const getTeamName = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    return team ? team.name : teamId;
  };

  const getTeamShort = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    return team ? team.shortName : teamId;
  };

  const day1Matches = matches.filter((m) => m.day === 1);
  const day2Matches = matches.filter((m) => m.day === 2);
  const day3Matches = matches.filter((m) => m.day === 3);

  const activeDayMatches = 
    selectedDay === 1 ? day1Matches : 
    selectedDay === 2 ? day2Matches : 
    day3Matches;

  const getDayLabel = (day) => {
    if (day === 1) return "Day 1 — Friday, July 3";
    if (day === 2) return "Day 2 — Saturday, July 4";
    return "Day 3 — Sunday, July 5 (Playoffs)";
  };

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Schedule...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="border-b border-slate-900 pb-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" />
            <span>Full Fixtures List</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            TOURNAMENT SCHEDULE
          </h1>
          <p className="text-sm text-slate-400">
            Niagara Falls, Canada T20 Tournament Schedule. 3 grounds, 3 days.
          </p>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-905 max-w-md w-full md:w-auto">
          {[1, 2, 3].map((day) => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`flex-1 py-2 px-4 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-all ${
                selectedDay === day
                  ? "bg-slate-900 text-white border border-slate-800 shadow"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              Day {day}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-extrabold text-slate-200 border-l-2 border-emerald-500 pl-3 uppercase tracking-wider">
          {getDayLabel(selectedDay)}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeDayMatches.length > 0 ? (
            activeDayMatches.map((m) => {
              const tA = teams.find((t) => t.id === m.teamAId) || { id: m.teamAId, name: m.teamAId, shortName: m.teamAId };
              const tB = teams.find((t) => t.id === m.teamBId) || { id: m.teamBId, name: m.teamBId, shortName: m.teamBId };

              const isLive = m.status === "live" || m.status === "innings_break";
              const isCompleted = m.status === "completed";
              const winner = teams.find((t) => t.id === m.result?.winnerId);

              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between hover:border-slate-800 transition-all duration-300 shadow-md ${
                    isLive
                      ? "bg-slate-900/40 border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.04)]"
                      : isCompleted
                        ? "bg-slate-950/20 border-slate-900/60"
                        : "bg-slate-950/40 border-slate-900"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-emerald-400 font-extrabold">
                          {m.stage === "group" ? `Match ${m.matchNo}` : m.stage.toUpperCase()}
                        </span>
                        <span>•</span>
                        <span>Ground {m.ground}</span>
                      </div>
                      
                      {isLive ? (
                        <span className="bg-red-500/10 text-red-500 border border-red-500/20 px-2 py-0.5 rounded font-black tracking-widest text-[9px]">
                          LIVE
                        </span>
                      ) : isCompleted ? (
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black tracking-widest text-[9px] flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>Final</span>
                        </span>
                      ) : (
                        <span className="bg-slate-900 text-slate-400 border border-slate-800 px-2 py-0.5 rounded font-bold text-[9px]">
                          Upcoming
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 border border-slate-700">
                            {getTeamShort(m.teamAId)[0]}
                          </div>
                          <span className={`text-sm font-bold truncate ${
                            isCompleted && m.result?.winnerId === m.teamAId ? "text-emerald-400" : isCompleted ? "text-slate-500" : "text-white"
                          }`}>
                            {getTeamName(m.teamAId)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 border border-slate-700">
                            {getTeamShort(m.teamBId)[0]}
                          </div>
                          <span className={`text-sm font-bold truncate ${
                            isCompleted && m.result?.winnerId === m.teamBId ? "text-emerald-400" : isCompleted ? "text-slate-500" : "text-white"
                          }`}>
                            {getTeamName(m.teamBId)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-900/60 flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{m.start} - {m.end}</span>
                    </div>

                    {isCompleted && m.result ? (
                      <div className="text-right text-[11px] font-semibold text-slate-400 max-w-[180px] truncate">
                        {m.result.winnerId === "tie" ? (
                          <span className="text-emerald-400 font-bold">Match Tied</span>
                        ) : (
                          <span>
                            <span className="text-emerald-400 font-bold">{winner?.shortName} </span>
                            {m.result.summary}
                          </span>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={`/match/${m.id}`}
                        className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
                      >
                        <span>Match Portal</span>
                        <span>&rarr;</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 text-center py-12 bg-slate-950/20 border border-slate-900 rounded-2xl text-slate-500 text-sm">
              No matches scheduled for this day.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
