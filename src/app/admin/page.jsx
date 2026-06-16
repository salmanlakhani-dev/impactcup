"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { dbService } from "@/lib/db";
import { Shield, Play, RotateCcw, CheckCircle2, ChevronRight, Settings } from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState(null);
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  // Setup match states
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [tossWinnerId, setTossWinnerId] = useState("");
  const [tossDecision, setTossDecision] = useState("bat");
  const [selectedPlayersA, setSelectedPlayersA] = useState([]);
  const [selectedPlayersB, setSelectedPlayersB] = useState([]);

  useEffect(() => {
    const unsubscribeAuth = dbService.subscribeToAuth((user) => {
      if (!user) {
        router.push("/login");
      } else {
        setAdminUser(user);
      }
    });

    const unsubscribeMatches = dbService.subscribeToMatches((data) => {
      setMatches(data);
    });

    const unsubscribeTeams = dbService.subscribeToTeams((data) => {
      setTeams(data);
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeMatches();
      unsubscribeTeams();
    };
  }, [router]);

  const handleSelectMatch = (match) => {
    setSelectedMatch(match);
    setTossWinnerId(match.teamAId);
    setTossDecision("bat");
    
    const teamA = teams.find((t) => t.id === match.teamAId);
    const teamB = teams.find((t) => t.id === match.teamBId);
    
    if (teamA) setSelectedPlayersA(teamA.players.map((p) => p.id));
    if (teamB) setSelectedPlayersB(teamB.players.map((p) => p.id));
  };

  const handleStartMatch = async () => {
    if (!selectedMatch) return;

    try {
      const battingTeamId = tossWinnerId === selectedMatch.teamAId
        ? (tossDecision === "bat" ? selectedMatch.teamAId : selectedMatch.teamBId)
        : (tossDecision === "bat" ? selectedMatch.teamBId : selectedMatch.teamAId);

      const bowlingTeamId = battingTeamId === selectedMatch.teamAId
        ? selectedMatch.teamBId
        : selectedMatch.teamAId;

      const innId = `${selectedMatch.id}_1`;
      const inn1 = {
        id: innId,
        matchId: selectedMatch.id,
        inningsNo: 1,
        battingTeamId,
        bowlingTeamId,
        totalRuns: 0,
        totalWickets: 0,
        overs: 0.0,
        balls: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        battingCard: [],
        bowlingCard: [],
        currentStrikerId: null,
        currentNonStrikerId: null,
        currentBowlerId: null
      };

      await dbService.setInnings(inn1);

      await dbService.updateMatch(selectedMatch.id, {
        status: "live",
        isLive: true,
        tossWinnerId,
        tossDecision,
        currentInnings: 1
      });

      router.push(`/admin/score/${selectedMatch.id}`);
    } catch (e) {
      console.error("Failed to start match:", e);
      alert("Error initializing match scoring");
    }
  };

  const handleResetSandbox = () => {
    if (confirm("Are you sure you want to reset all tournament matches, scores, and standings? This will seed fresh, scheduled group fixtures.")) {
      if (dbService.isFirebase()) {
        dbService.seedFirebaseDatabase();
      } else {
        dbService.resetMockData();
      }
      setSelectedMatch(null);
      alert("Sandbox data reset successful.");
    }
  };

  const handleForceComplete = async (matchId) => {
    if (confirm("Force complete this match? (Will set status to completed)")) {
      await dbService.updateMatch(matchId, {
        status: "completed",
        isLive: false,
      });
    }
  };

  const getTeamShort = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    return team ? team.shortName : teamId;
  };

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-900 pb-5 gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 text-xs font-semibold text-amber-500 uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Admin Scorer Panel</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            MATCH CONTROL HUB
          </h1>
          <p className="text-sm text-slate-400">
            Set up fixtures, input tosses, and manage the live scoring consoles.
          </p>
        </div>

        <button
          onClick={handleResetSandbox}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-red-950/20 text-red-400 hover:bg-red-950/40 border border-red-500/20 rounded-xl text-xs font-bold transition-all uppercase tracking-wider"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Sandbox Data</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-base font-bold text-slate-200 uppercase tracking-wider flex items-center space-x-2">
            <span>Select Match to Score</span>
          </h2>

          <div className="space-y-4">
            {matches.map((m) => {
              const tA = teams.find((t) => t.id === m.teamAId) || { id: m.teamAId, name: m.teamAId, shortName: m.teamAId };
              const tB = teams.find((t) => t.id === m.teamBId) || { id: m.teamBId, name: m.teamBId, shortName: m.teamBId };
              
              const isSelected = selectedMatch?.id === m.id;
              const isLive = m.status === "live" || m.status === "innings_break";
              const isCompleted = m.status === "completed";

              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300 ${
                    isSelected
                      ? "bg-slate-900/40 border-amber-500/40 shadow-lg"
                      : isLive
                        ? "bg-slate-900/20 border-red-500/20"
                        : "bg-slate-950/20 border-slate-900"
                  }`}
                >
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-500 uppercase">
                      <span className="text-emerald-400 font-extrabold">{m.stage.toUpperCase()}</span>
                      <span>•</span>
                      <span>Ground {m.ground}</span>
                      <span>•</span>
                      <span>Day {m.day}</span>
                      <span>•</span>
                      <span>{m.start}</span>
                    </div>

                    <div className="text-base font-bold text-white flex items-center space-x-2.5 truncate">
                      <span>{tA.name}</span>
                      <span className="text-xs text-slate-500 font-normal">vs</span>
                      <span>{tB.name}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    {isCompleted ? (
                      <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </span>
                    ) : isLive ? (
                      <div className="flex items-center space-x-2">
                        <Link
                          href={`/admin/score/${m.id}`}
                          className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1 shadow-lg shadow-red-500/10"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Scoring Console</span>
                        </Link>
                        <button
                          onClick={() => handleForceComplete(m.id)}
                          className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800 rounded-lg text-xs font-bold"
                          title="Force Complete"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSelectMatch(m)}
                        className={`px-4 py-2 border rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-1 transition-all ${
                          isSelected
                            ? "bg-amber-500 text-slate-955 border-amber-500"
                            : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
                        }`}
                      >
                        <span>Configure Match</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          {selectedMatch ? (
            <div className="rounded-2xl border border-amber-500/25 bg-slate-950/40 p-5 space-y-6 sticky top-24 shadow-xl">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-1.5">
                  <Settings className="w-4 h-4" />
                  <span>Setup Match #{selectedMatch.matchNo}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">Configure toss and player squads before scoring.</p>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">1. Toss Details</label>
                
                <div className="space-y-1">
                  <span className="text-xs text-slate-300">Toss Winner:</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setTossWinnerId(selectedMatch.teamAId)}
                      className={`py-2 px-3 rounded-lg text-xs font-bold truncate border transition-all ${
                        tossWinnerId === selectedMatch.teamAId
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-slate-950 text-slate-400 border-slate-900"
                      }`}
                    >
                      {getTeamShort(selectedMatch.teamAId)}
                    </button>
                    <button
                      onClick={() => setTossWinnerId(selectedMatch.teamBId)}
                      className={`py-2 px-3 rounded-lg text-xs font-bold truncate border transition-all ${
                        tossWinnerId === selectedMatch.teamBId
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-slate-950 text-slate-400 border-slate-900"
                      }`}
                    >
                      {getTeamShort(selectedMatch.teamBId)}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-slate-300">Decision:</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setTossDecision("bat")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                        tossDecision === "bat"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-slate-950 text-slate-400 border-slate-900"
                      }`}
                    >
                      Elected to Bat
                    </button>
                    <button
                      onClick={() => setTossDecision("bowl")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                        tossDecision === "bowl"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-slate-950 text-slate-400 border-slate-900"
                      }`}
                    >
                      Elected to Bowl
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">2. Confirm Playing XIs</label>
                <div className="bg-slate-950/80 border border-slate-900 rounded-xl p-3 text-xs text-slate-400 leading-relaxed">
                  Sandbox squads are auto-populated. Both teams contain exactly 11 active squad players. They are checked in and ready.
                </div>
              </div>

              <button
                onClick={handleStartMatch}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-955 text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-amber-500/10"
              >
                Start Scoring Live
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-900 bg-slate-950/10 p-10 text-center space-y-3 sticky top-24">
              <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800/80 flex items-center justify-center mx-auto text-slate-500">
                <Settings className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-slate-300 uppercase">Scoring Setup Wizard</h3>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Select a scheduled match from the list on the left to configure the toss details and player playing XI rosters.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
