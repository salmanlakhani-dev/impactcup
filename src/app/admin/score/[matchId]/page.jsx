"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { dbService } from "@/lib/db";
import { 
  Shield, 
  Check, 
  Undo, 
  Edit3, 
  Zap, 
  ArrowLeft, 
  Trophy,
  BookOpen
} from "lucide-react";
import Link from "next/link";

export default function ScoringConsole({ params }) {
  const { matchId } = use(params);
  const router = useRouter();
  const [adminUser, setAdminUser] = useState(null);
  
  // Data States
  const [match, setMatch] = useState(null);
  const [teams, setTeams] = useState([]);
  const [innings, setInnings] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  // Mode state: 'ball' vs 'quick'
  const [mode, setMode] = useState("ball");

  // Detailed Entry States
  const [runsOffBat, setRunsOffBat] = useState(0);
  const [extraType, setExtraType] = useState(null);
  const [extraRuns, setExtraRuns] = useState(0);
  const [isWicket, setIsWicket] = useState(false);
  const [dismissalType, setDismissalType] = useState(null);
  const [dismissedPlayerId, setDismissedPlayerId] = useState("");
  const [fielderId, setFielderId] = useState("");
  const [customRemark, setCustomRemark] = useState("");

  // Player Selector Wizards
  const [tempStrikerId, setTempStrikerId] = useState("");
  const [tempNonStrikerId, setTempNonStrikerId] = useState("");
  const [tempBowlerId, setTempBowlerId] = useState("");

  // Quick mode inputs
  const [quickRuns, setQuickRuns] = useState(0);
  const [quickWickets, setQuickWickets] = useState(0);
  const [quickOvers, setQuickOvers] = useState("0.0");
  const [quickStrikerId, setQuickStrikerId] = useState("");
  const [quickNonStrikerId, setQuickNonStrikerId] = useState("");
  const [quickBowlerId, setQuickBowlerId] = useState("");

  useEffect(() => {
    const unsubscribeAuth = dbService.subscribeToAuth((user) => {
      if (!user) {
        router.push("/login");
      } else {
        setAdminUser(user);
      }
    });

    const unsubscribeMatch = dbService.subscribeToMatch(matchId, (data) => {
      setMatch(data);
    });

    const unsubscribeInnings = dbService.subscribeToInnings(matchId, (data) => {
      setInnings(data);
    });

    const unsubscribeDeliveries = dbService.subscribeToDeliveries(matchId, (data) => {
      setDeliveries(data);
    });

    const unsubscribeTeams = dbService.subscribeToTeams((data) => {
      setTeams(data);
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeMatch();
      unsubscribeInnings();
      unsubscribeDeliveries();
      unsubscribeTeams();
    };
  }, [matchId, router]);

  const currentInningsNo = match?.currentInnings || 1;
  const activeInnings = innings.find((i) => i.inningsNo === currentInningsNo);
  const inactiveInnings = innings.find((i) => i.inningsNo !== currentInningsNo);

  const teamA = teams.find((t) => t.id === match?.teamAId) || { id: match?.teamAId || "", name: "", players: [] };
  const teamB = teams.find((t) => t.id === match?.teamBId) || { id: match?.teamBId || "", name: "", players: [] };

  const battingTeam = activeInnings?.battingTeamId === teamA.id ? teamA : teamB;
  const bowlingTeam = activeInnings?.bowlingTeamId === teamA.id ? teamA : teamB;

  useEffect(() => {
    if (activeInnings && mode === "quick") {
      setQuickRuns(activeInnings.totalRuns);
      setQuickWickets(activeInnings.totalWickets);
      setQuickOvers(activeInnings.overs.toFixed(1));
      setQuickStrikerId(activeInnings.currentStrikerId || "");
      setQuickNonStrikerId(activeInnings.currentNonStrikerId || "");
      setQuickBowlerId(activeInnings.currentBowlerId || "");
    }
  }, [activeInnings, mode]);

  const getAvailableBatters = () => {
    if (!battingTeam || !activeInnings) return [];
    const outPlayerIds = activeInnings.battingCard.filter((b) => b.out).map((b) => b.playerId);
    const creaseIds = [activeInnings.currentStrikerId, activeInnings.currentNonStrikerId].filter(Boolean);
    return battingTeam.players.filter((p) => !outPlayerIds.includes(p.id) && !creaseIds.includes(p.id));
  };

  const getAvailableBowlers = () => {
    if (!bowlingTeam || !activeInnings) return [];
    const lastBowlerId = activeInnings.lastBowlerId;
    return bowlingTeam.players.filter((p) => p.id !== lastBowlerId);
  };

  const handleSelectActivePlayers = async () => {
    if (!activeInnings) return;
    
    const updates = {};
    if (tempStrikerId) updates.currentStrikerId = tempStrikerId;
    if (tempNonStrikerId) updates.currentNonStrikerId = tempNonStrikerId;
    if (tempBowlerId) updates.currentBowlerId = tempBowlerId;

    await dbService.setInnings({
      ...activeInnings,
      ...updates
    });

    setTempStrikerId("");
    setTempNonStrikerId("");
    setTempBowlerId("");
  };

  const handleSubmitDelivery = async () => {
    if (!match || !activeInnings) return;
    if (!activeInnings.currentStrikerId || !activeInnings.currentNonStrikerId || !activeInnings.currentBowlerId) {
      alert("Please select striker, non-striker, and bowler first.");
      return;
    }

    if (isWicket) {
      if (!dismissalType) {
        alert("Please select dismissal type.");
        return;
      }
      const targetDismissedId = dismissedPlayerId || activeInnings.currentStrikerId;
      if (!targetDismissedId) {
        alert("Please select dismissed player.");
        return;
      }
    }

    try {
      const rawDelivery = {
        matchId: match.id,
        inningsId: activeInnings.id,
        bowlerId: activeInnings.currentBowlerId,
        strikerId: activeInnings.currentStrikerId,
        nonStrikerId: activeInnings.currentNonStrikerId,
        runsOffBat,
        extraType,
        extraRuns: extraType === "wide" || extraType === "noball" ? Math.max(1, extraRuns) : extraRuns,
        isWicket,
        dismissalType,
        dismissedPlayerId: isWicket ? (dismissedPlayerId || activeInnings.currentStrikerId) : null,
        fielderId: isWicket && ["caught", "runout", "stumped"].includes(dismissalType || "") ? fielderId : null,
        customRemark: customRemark.trim() || null,
      };

      await dbService.addDelivery(match.id, activeInnings.id, rawDelivery, battingTeam.players, bowlingTeam.players);

      setRunsOffBat(0);
      setExtraType(null);
      setExtraRuns(0);
      setIsWicket(false);
      setDismissalType(null);
      setDismissedPlayerId("");
      setFielderId("");
      setCustomRemark("");
    } catch (e) {
      console.error(e);
      alert("Error adding delivery");
    }
  };

  const handleUndo = async () => {
    if (!match || !activeInnings) return;
    if (confirm("Undo the last delivery recorded? This will recompute scorecards and averages.")) {
      try {
        await dbService.undoLastDelivery(match.id, activeInnings.id, battingTeam.players, bowlingTeam.players);
      } catch (e) {
        console.error(e);
        alert("Error undoing delivery");
      }
    }
  };

  const handleSaveQuickState = async () => {
    if (!activeInnings) return;
    
    const parts = quickOvers.split(".");
    const ovs = parseInt(parts[0]) || 0;
    const bls = parseInt(parts[1]) || 0;
    const totalBallsCount = (ovs * 6) + bls;

    const updatedInnings = {
      ...activeInnings,
      totalRuns: quickRuns,
      totalWickets: quickWickets,
      balls: totalBallsCount,
      overs: parseFloat(quickOvers),
      currentStrikerId: quickStrikerId || null,
      currentNonStrikerId: quickNonStrikerId || null,
      currentBowlerId: quickBowlerId || null
    };

    try {
      await dbService.setInnings(updatedInnings);
      alert("Quick state updated successfully.");
      setMode("ball");
    } catch (e) {
      console.error(e);
      alert("Error updating quick state");
    }
  };

  const handleStartInnings2 = async () => {
    if (!match) return;
    try {
      const inn2Id = `${match.id}_2`;
      const inn2 = {
        id: inn2Id,
        matchId: match.id,
        inningsNo: 2,
        battingTeamId: bowlingTeam.id,
        bowlingTeamId: battingTeam.id,
        totalRuns: 0,
        totalWickets: 0,
        overs: 0,
        balls: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        target: (activeInnings?.totalRuns || 0) + 1,
        battingCard: [],
        bowlingCard: [],
        currentStrikerId: null,
        currentNonStrikerId: null,
        currentBowlerId: null
      };

      await dbService.setInnings(inn2);

      await dbService.updateMatch(match.id, {
        status: "live",
        currentInnings: 2
      });
    } catch (e) {
      console.error(e);
      alert("Error starting second innings");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Scorer Console...</p>
      </div>
    );
  }

  if (match?.status === "completed") {
    return (
      <div className="max-w-md mx-auto my-16 p-8 border border-slate-900 bg-slate-950/40 rounded-2xl text-center space-y-4">
        <Trophy className="w-12 h-12 text-yellow-500 mx-auto" />
        <h2 className="text-lg font-bold text-white uppercase">Match Completed</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          This match has concluded. The final standings and NRR have been recalculated. Scoring inputs are closed.
        </p>
        <Link
          href="/admin"
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Match Hub</span>
        </Link>
      </div>
    );
  }

  const isStrikerUnset = activeInnings && activeInnings.currentStrikerId === null;
  const isNonStrikerUnset = activeInnings && activeInnings.currentNonStrikerId === null;
  const isBowlerUnset = activeInnings && activeInnings.currentBowlerId === null;

  const showPlayerSelectorWizard = activeInnings && (isStrikerUnset || isNonStrikerUnset || isBowlerUnset);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 pb-24">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-900 pb-5 gap-4">
        <div className="flex items-center space-x-3">
          <Link
            href="/admin"
            className="p-2 border border-slate-800 bg-slate-900 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="inline-flex items-center space-x-1 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded text-[10px] font-black uppercase text-red-500 tracking-wider">
              <span>Ground {match?.ground}</span>
              <span>•</span>
              <span>Innings {currentInningsNo}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight mt-1">
              Scoring: {battingTeam?.name} vs {bowlingTeam?.name}
            </h1>
          </div>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-905 self-start md:self-auto">
          <button
            onClick={() => setMode("ball")}
            className={`py-1.5 px-3 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center space-x-1 ${
              mode === "ball"
                ? "bg-slate-900 text-white border border-slate-800 shadow"
                : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Zap className="w-3 h-3 text-emerald-400" />
            <span>Ball-by-Ball</span>
          </button>
          <button
            onClick={() => setMode("quick")}
            className={`py-1.5 px-3 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center space-x-1 ${
              mode === "quick"
                ? "bg-slate-900 text-white border border-slate-800 shadow"
                : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Edit3 className="w-3 h-3 text-amber-500" />
            <span>Quick Edit</span>
          </button>
        </div>
      </div>

      {match?.status === "innings_break" ? (
        <div className="max-w-md mx-auto p-8 border border-slate-900 bg-slate-950/40 rounded-2xl text-center space-y-5">
          <Trophy className="w-12 h-12 text-emerald-400 mx-auto" />
          <h2 className="text-base font-bold text-white uppercase">Innings 1 Concluded</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            First innings score: <span className="text-emerald-400 font-extrabold">{activeInnings?.totalRuns}/{activeInnings?.totalWickets}</span>. <br />
            Target for {bowlingTeam?.name} is {activeInnings ? activeInnings.totalRuns + 1 : 1} runs.
          </p>
          <button
            onClick={handleStartInnings2}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-955 text-xs font-black uppercase tracking-wider rounded-xl transition-all w-full"
          >
            Start Innings 2
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              
              {showPlayerSelectorWizard ? (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.02] p-5 space-y-4 shadow-lg">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-2">
                    <Shield className="w-4 h-4" />
                    <span>Select Active Play crease</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {isStrikerUnset && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Striker Batter</label>
                        <select
                          value={tempStrikerId}
                          onChange={(e) => setTempStrikerId(e.target.value)}
                          className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-xs text-slate-200 rounded-lg"
                        >
                          <option value="" className="bg-slate-900 text-white">-- Select Batter --</option>
                          {getAvailableBatters().map((p) => (
                            <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {isNonStrikerUnset && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Non-Striker</label>
                        <select
                          value={tempNonStrikerId}
                          onChange={(e) => setTempNonStrikerId(e.target.value)}
                          className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-xs text-slate-200 rounded-lg"
                        >
                          <option value="" className="bg-slate-900 text-white">-- Select Batter --</option>
                          {getAvailableBatters().map((p) => (
                            <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {isBowlerUnset && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Active Bowler</label>
                        <select
                          value={tempBowlerId}
                          onChange={(e) => setTempBowlerId(e.target.value)}
                          className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-xs text-slate-200 rounded-lg"
                        >
                          <option value="" className="bg-slate-900 text-white">-- Select Bowler --</option>
                          {getAvailableBowlers().map((p) => (
                            <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleSelectActivePlayers}
                    className="w-full py-2 px-4 bg-amber-500 hover:bg-amber-400 text-slate-955 text-xs font-bold uppercase rounded-lg transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm Selections</span>
                  </button>
                </div>
              ) : null}

              {mode === "ball" ? (
                <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-6">
                  <div className="space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Runs off bat:</span>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                      {[0, 1, 2, 3, 4, 6].map((run) => (
                        <button
                          key={run}
                          onClick={() => setRunsOffBat(run)}
                          className={`py-3.5 rounded-xl font-black text-sm border transition-all ${
                            runsOffBat === run
                              ? "bg-emerald-500 text-slate-955 border-emerald-500 shadow-md shadow-emerald-500/10"
                              : "bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800"
                          }`}
                        >
                          {run}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Extras:</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {[
                        { id: "wide", label: "Wide" },
                        { id: "noball", label: "No Ball" },
                        { id: "bye", label: "Bye" },
                        { id: "legbye", label: "Leg Bye" },
                      ].map((t) => (
                        <button
                          key={t.id}
                          onClick={() => {
                            setExtraType(extraType === t.id ? null : t.id);
                            if (extraType !== t.id) setExtraRuns(1);
                            else setExtraRuns(0);
                          }}
                          className={`py-2.5 px-3 rounded-lg border font-bold transition-all ${
                            extraType === t.id
                              ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                              : "bg-slate-900/60 text-slate-400 border-slate-900"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {extraType && (
                      <div className="flex items-center space-x-3 bg-slate-950/60 p-3 rounded-xl border border-slate-900 mt-2.5">
                        <span className="text-xs text-slate-400">Extra runs run:</span>
                        <div className="flex items-center space-x-1.5">
                          {[0, 1, 2, 3, 4].map((n) => (
                            <button
                              key={n}
                              onClick={() => setExtraRuns(n)}
                              className={`w-8 h-8 rounded-lg text-xs font-bold border ${
                                extraRuns === n
                                  ? "bg-amber-500 text-slate-955 border-amber-500"
                                  : "bg-slate-900 text-slate-400 border-slate-800"
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 pt-2 border-t border-slate-900/60">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dismissal:</span>
                      <button
                        onClick={() => {
                          setIsWicket(!isWicket);
                          if (!isWicket) {
                            setDismissalType("bowled");
                            setDismissedPlayerId(activeInnings?.currentStrikerId || "");
                          } else {
                            setDismissalType(null);
                            setDismissedPlayerId("");
                            setFielderId("");
                          }
                        }}
                        className={`py-1.5 px-3.5 rounded-lg text-[10px] font-extrabold uppercase border tracking-wider transition-all ${
                          isWicket
                            ? "bg-red-500 text-white border-red-500 shadow-md shadow-red-500/10"
                            : "bg-slate-900/60 text-red-500 border-red-500/20"
                        }`}
                      >
                        OUT / WICKET?
                      </button>
                    </div>

                    {isWicket && (
                      <div className="bg-slate-950/40 p-4 border border-slate-900 rounded-xl space-y-4 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <span className="text-slate-400 block font-bold text-[10px] uppercase">Method:</span>
                            <select
                              value={dismissalType || ""}
                              onChange={(e) => setDismissalType(e.target.value)}
                              className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-slate-200 rounded-lg font-semibold"
                            >
                              <option value="bowled" className="bg-slate-900 text-white">Bowled</option>
                              <option value="caught" className="bg-slate-900 text-white">Caught</option>
                              <option value="lbw" className="bg-slate-900 text-white">LBW</option>
                              <option value="stumped" className="bg-slate-900 text-white">Stumped</option>
                              <option value="runout" className="bg-slate-900 text-white">Run Out</option>
                              <option value="caught_bowled" className="bg-slate-900 text-white">Caught & Bowled</option>
                              <option value="hitwicket" className="bg-slate-900 text-white">Hit Wicket</option>
                              <option value="retired_hurt" className="bg-slate-900 text-white">Retired Hurt</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <span className="text-slate-400 block font-bold text-[10px] uppercase">Dismissed Player:</span>
                            <select
                              value={dismissedPlayerId}
                              onChange={(e) => setDismissedPlayerId(e.target.value)}
                              className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-slate-200 rounded-lg font-semibold"
                            >
                              {activeInnings?.currentStrikerId && (
                                <option value={activeInnings.currentStrikerId} className="bg-slate-900 text-white">
                                  {battingTeam.players.find(p => p.id === activeInnings.currentStrikerId)?.name} (Striker)
                                </option>
                              )}
                              {activeInnings?.currentNonStrikerId && (
                                <option value={activeInnings.currentNonStrikerId} className="bg-slate-900 text-white">
                                  {battingTeam.players.find(p => p.id === activeInnings.currentNonStrikerId)?.name} (Non-Striker)
                                </option>
                              )}
                            </select>
                          </div>
                        </div>

                        {["caught", "stumped", "runout"].includes(dismissalType || "") && (
                          <div className="space-y-1">
                            <span className="text-slate-400 block font-bold text-[10px] uppercase">Fielder involved:</span>
                            <select
                              value={fielderId}
                              onChange={(e) => setFielderId(e.target.value)}
                              className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-slate-200 rounded-lg font-semibold"
                            >
                              <option value="" className="bg-slate-900 text-white">-- Select Fielder --</option>
                              {bowlingTeam.players.map((p) => (
                                <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-slate-900/60">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Custom Ball Remark (Optional):</span>
                    <input
                      type="text"
                      value={customRemark}
                      onChange={(e) => setCustomRemark(e.target.value)}
                      placeholder="e.g. Inside edge, dropped catch, or direct hit attempt..."
                      className="block w-full py-2.5 px-3 border border-slate-800 bg-slate-950 text-xs text-slate-200 rounded-lg placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-semibold"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-slate-900/60">
                    <button
                      onClick={handleUndo}
                      className="p-3 bg-slate-900 hover:bg-slate-855 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
                      title="Undo Last Ball"
                    >
                      <Undo className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleSubmitDelivery}
                      disabled={showPlayerSelectorWizard}
                      className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-955 font-black text-sm uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-500/10 disabled:opacity-50"
                    >
                      Record Delivery
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">Quick Score Editor</h3>
                    <p className="text-xs text-slate-500 mt-1">Directly adjust totals and player states to match scores quickly.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-slate-500">Total Runs</label>
                      <input
                        type="number"
                        value={quickRuns}
                        onChange={(e) => setQuickRuns(parseInt(e.target.value) || 0)}
                        className="block w-full py-2.5 px-3 border border-slate-850 bg-slate-900 text-white rounded-lg font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-slate-500">Wickets Down</label>
                      <input
                        type="number"
                        max={10}
                        value={quickWickets}
                        onChange={(e) => setQuickWickets(parseInt(e.target.value) || 0)}
                        className="block w-full py-2.5 px-3 border border-slate-850 bg-slate-900 text-white rounded-lg font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-slate-500">Overs (e.g. 12.3)</label>
                      <input
                        type="text"
                        value={quickOvers}
                        onChange={(e) => setQuickOvers(e.target.value)}
                        className="block w-full py-2.5 px-3 border border-slate-850 bg-slate-900 text-white rounded-lg font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold pt-2 border-t border-slate-900/60">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-slate-500">Striker Batter</label>
                      <select
                        value={quickStrikerId}
                        onChange={(e) => setQuickStrikerId(e.target.value)}
                        className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-slate-200 rounded-lg"
                      >
                        <option value="" className="bg-slate-900 text-white">-- Select Batter --</option>
                        {battingTeam.players.map((p) => (
                          <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-slate-500">Non-Striker</label>
                      <select
                        value={quickNonStrikerId}
                        onChange={(e) => setQuickNonStrikerId(e.target.value)}
                        className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-slate-200 rounded-lg"
                      >
                        <option value="" className="bg-slate-900 text-white">-- Select Batter --</option>
                        {battingTeam.players.map((p) => (
                          <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase text-slate-500">Active Bowler</label>
                      <select
                        value={quickBowlerId}
                        onChange={(e) => setQuickBowlerId(e.target.value)}
                        className="block w-full py-2 px-3 border border-slate-800 bg-slate-900 text-slate-200 rounded-lg"
                      >
                        <option value="" className="bg-slate-900 text-white">-- Select Bowler --</option>
                        {bowlingTeam.players.map((p) => (
                          <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setMode("ball")}
                      className="py-2.5 px-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-lg text-xs font-bold text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveQuickState}
                      className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-955 text-xs font-bold rounded-lg uppercase tracking-wider"
                    >
                      Save Quick State
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center space-x-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  <span>Recent Commentary Feed</span>
                </h3>
                
                <div className="rounded-2xl border border-slate-900 bg-slate-950/40 p-4 space-y-2.5 max-h-[200px] overflow-y-auto">
                  {deliveries.length > 0 ? (
                    deliveries.filter(d => d.inningsId === activeInnings?.id).slice(-4).reverse().map((d, index) => (
                      <div key={index} className="text-xs border-b border-slate-900 pb-2 last:border-0 last:pb-0">
                        <span className="font-mono text-emerald-400 font-bold mr-2">{d.over}.{d.ballInOver}</span>
                        <span className="text-slate-300 font-semibold">{d.commentary}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-slate-500 text-xs italic">No deliveries recorded in this innings.</div>
                  )}
                </div>
              </div>

            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 to-slate-900 p-5 space-y-5 shadow-xl">
                <div className="text-center border-b border-slate-900 pb-4 space-y-1">
                  <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">{battingTeam?.name} Innings</span>
                  <div className="text-3xl font-black text-white tracking-tight">
                    {activeInnings?.totalRuns}/{activeInnings?.totalWickets}
                  </div>
                  <div className="text-xs text-slate-400 font-semibold">
                    {activeInnings?.overs} / 20.0 Overs
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Crease batsmen</span>
                  
                  <div className="flex items-center justify-between text-xs bg-slate-900/60 p-2.5 border border-slate-900 rounded-lg">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <span className="text-emerald-400 font-extrabold">*</span>
                      <span className="font-bold text-slate-200 truncate">
                        {activeInnings?.currentStrikerId 
                          ? battingTeam.players.find(p => p.id === activeInnings.currentStrikerId)?.name 
                          : "Unset Striker"}
                      </span>
                    </div>
                    {activeInnings?.currentStrikerId && (
                      <span className="font-mono font-bold text-slate-400">
                        {activeInnings.battingCard.find(c => c.playerId === activeInnings.currentStrikerId)?.runs || 0}
                        <span className="text-[10px] font-normal text-slate-500">
                          ({activeInnings.battingCard.find(c => c.playerId === activeInnings.currentStrikerId)?.balls || 0})
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs bg-slate-900/40 p-2.5 border border-slate-900 rounded-lg">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <span className="w-1.5"></span>
                      <span className="font-bold text-slate-300 truncate">
                        {activeInnings?.currentNonStrikerId 
                          ? battingTeam.players.find(p => p.id === activeInnings.currentNonStrikerId)?.name 
                          : "Unset Non-Striker"}
                      </span>
                    </div>
                    {activeInnings?.currentNonStrikerId && (
                      <span className="font-mono font-bold text-slate-400">
                        {activeInnings.battingCard.find(c => c.playerId === activeInnings.currentNonStrikerId)?.runs || 0}
                        <span className="text-[10px] font-normal text-slate-500">
                          ({activeInnings.battingCard.find(c => c.playerId === activeInnings.currentNonStrikerId)?.balls || 0})
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Active Bowler</span>
                  
                  <div className="flex items-center justify-between text-xs bg-slate-900/60 p-2.5 border border-slate-900 rounded-lg">
                    <span className="font-bold text-slate-200 truncate">
                      {activeInnings?.currentBowlerId 
                        ? bowlingTeam.players.find(p => p.id === activeInnings.currentBowlerId)?.name 
                        : "Unset Bowler"}
                    </span>
                    {activeInnings?.currentBowlerId && (
                      <span className="font-mono font-bold text-slate-400">
                        {activeInnings.bowlingCard.find(c => c.playerId === activeInnings.currentBowlerId)?.wickets || 0}-
                        {activeInnings.bowlingCard.find(c => c.playerId === activeInnings.currentBowlerId)?.runs || 0}
                        <span className="text-[10px] font-normal text-slate-500 ml-1">
                          ({activeInnings.bowlingCard.find(c => c.playerId === activeInnings.currentBowlerId)?.overs || 0} ov)
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {activeInnings && (
                  <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 text-[10px] font-bold text-slate-500 uppercase flex items-center justify-between">
                    <span>Extras: {activeInnings.totalRuns - activeInnings.battingCard.reduce((sum, c) => sum + c.runs, 0)}</span>
                    <span className="font-mono font-normal">
                      WD: {activeInnings.extras.wides} • NB: {activeInnings.extras.noBalls} • B: {activeInnings.extras.byes} • LB: {activeInnings.extras.legByes}
                    </span>
                  </div>
                )}

              </div>
            </div>

          </div>
        </>
      )}
    </div>
  );
}
