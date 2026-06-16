"use client";

import { useEffect, useState, use } from "react";
import { dbService } from "@/lib/db";
import { 
  Trophy, 
  MapPin, 
  Clock, 
  BookOpen, 
  Table, 
  Activity, 
  ChevronRight, 
  ArrowLeft,
  Calendar,
  Zap,
  AlertCircle
} from "lucide-react";
import Link from "next/link";

export default function MatchPortal({ params }) {
  const { id: matchId } = use(params);
  const [match, setMatch] = useState(null);
  const [teams, setTeams] = useState([]);
  const [innings, setInnings] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("live");

  useEffect(() => {
    let unsubscribeMatch = dbService.subscribeToMatch(matchId, (data) => {
      setMatch(data);
    });

    let unsubscribeInnings = dbService.subscribeToInnings(matchId, (data) => {
      setInnings(data);
    });

    let unsubscribeDeliveries = dbService.subscribeToDeliveries(matchId, (data) => {
      setDeliveries(data);
    });

    let unsubscribeTeams = dbService.subscribeToTeams((data) => {
      setTeams(data);
      setLoading(false);
    });

    return () => {
      unsubscribeMatch();
      unsubscribeInnings();
      unsubscribeDeliveries();
      unsubscribeTeams();
    };
  }, [matchId]);

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-semibold tracking-wider uppercase">Loading Match Portal...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 border border-slate-900 bg-slate-950/40 rounded-2xl text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-white uppercase">Match Not Found</h2>
        <p className="text-xs text-slate-400">The match you are looking for does not exist in the schedule.</p>
        <Link href="/" className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-400 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </div>
    );
  }

  const teamA = teams.find((t) => t.id === match.teamAId) || { id: match.teamAId, name: match.teamAId, shortName: match.teamAId, players: [] };
  const teamB = teams.find((t) => t.id === match.teamBId) || { id: match.teamBId, name: match.teamBId, shortName: match.teamBId, players: [] };

  // Innings breakdown
  const inn1 = innings.find((i) => i.inningsNo === 1);
  const inn2 = innings.find((i) => i.inningsNo === 2);
  const currentInningsNo = match.currentInnings || 1;
  const activeInnings = innings.find((i) => i.inningsNo === currentInningsNo);

  const battingTeam = activeInnings
    ? (activeInnings.battingTeamId === teamA.id ? teamA : teamB)
    : teamA;
  const bowlingTeam = activeInnings
    ? (activeInnings.bowlingTeamId === teamA.id ? teamA : teamB)
    : teamB;

  const isLive = match.status === "live" || match.status === "innings_break";
  const isCompleted = match.status === "completed";

  // Calculate run rates
  const currentRunRate = activeInnings && activeInnings.balls > 0
    ? parseFloat(((activeInnings.totalRuns / activeInnings.balls) * 6).toFixed(2))
    : 0.0;

  // 2nd innings targets
  let runsNeeded = 0;
  let ballsRemaining = 0;
  let reqRunRate = 0.0;
  let targetText = "";

  if (currentInningsNo === 2 && activeInnings && activeInnings.target) {
    runsNeeded = activeInnings.target - activeInnings.totalRuns;
    ballsRemaining = 120 - activeInnings.balls;
    if (runsNeeded > 0 && ballsRemaining > 0) {
      reqRunRate = parseFloat(((runsNeeded / ballsRemaining) * 6).toFixed(2));
      targetText = `${battingTeam.shortName} needs ${runsNeeded} runs in ${ballsRemaining} balls (RRR: ${reqRunRate})`;
    } else if (runsNeeded <= 0) {
      targetText = `${battingTeam.name} has chased down the target!`;
    }
  }

  // Active crease players
  const striker = activeInnings?.currentStrikerId
    ? activeInnings.battingCard.find((b) => b.playerId === activeInnings.currentStrikerId)
    : null;
  const nonStriker = activeInnings?.currentNonStrikerId
    ? activeInnings.battingCard.find((b) => b.playerId === activeInnings.currentNonStrikerId)
    : null;
  const bowler = activeInnings?.currentBowlerId
    ? activeInnings.bowlingCard.find((b) => b.playerId === activeInnings.currentBowlerId)
    : null;

  // Last 12 balls (for Live tab ticker)
  const currentInningsDeliveries = deliveries.filter(d => d.inningsId === activeInnings?.id);
  const lastBallsTicker = currentInningsDeliveries.slice(-12);

  // Compute Fall of Wickets for an Innings
  const getFallOfWickets = (innId, battingPlayers) => {
    const innDeliveries = deliveries.filter((d) => d.inningsId === innId && d.isWicket);
    const fows = [];
    
    // Sort chronologically
    innDeliveries.sort((a, b) => a.timestamp - b.timestamp);
    
    let wicketCount = 0;
    let runningScore = 0;
    
    // We need to re-evaluate what the score was at the moment of each wicket.
    // To do this simply, we match deliveries in order
    const allInnDeliveries = deliveries.filter((d) => d.inningsId === innId).sort((a, b) => a.timestamp - b.timestamp);
    
    allInnDeliveries.forEach((d) => {
      let runContribution = d.runsOffBat;
      if (d.extraType === "wide" || d.extraType === "noball" || d.extraType === "bye" || d.extraType === "legbye") {
        runContribution += d.extraRuns;
      }
      runningScore += runContribution;
      
      if (d.isWicket) {
        wicketCount += 1;
        const dismissedBatter = battingPlayers.find((p) => p.id === d.dismissedPlayerId || p.id === d.strikerId);
        const nameStr = dismissedBatter ? dismissedBatter.name.split(" ").slice(-1)[0] : "Batsman";
        fows.push(`${wicketCount}-${runningScore} (${nameStr}, ${d.over}.${d.ballInOver} ov)`);
      }
    });

    return fows.join(", ");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      {/* Navigation & Match Header Details */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-900 pb-5 gap-4">
        <div className="flex items-center space-x-3">
          <Link
            href="/"
            className="p-2 border border-slate-800 bg-slate-900 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ground {match.ground}</span>
              <span>•</span>
              <span className="text-emerald-400 uppercase tracking-widest text-[10px] border border-emerald-500/20 px-1.5 py-0.5 rounded bg-emerald-500/5">
                {match.stage === "group" ? `Match ${match.matchNo}` : match.stage.toUpperCase()}
              </span>
            </div>
            
            {/* Status Pulse */}
            <h1 className="text-lg sm:text-xl font-black text-white uppercase mt-1 flex items-center space-x-2">
              <span>{teamA.name} vs {teamB.name}</span>
              {isLive && (
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              )}
            </h1>
          </div>
        </div>

        {/* Live / Completed Badge */}
        <div>
          {isLive ? (
            <span className="bg-red-500/10 text-red-500 border border-red-500/20 px-3 py-1.5 rounded-lg font-black tracking-widest text-xs uppercase block text-center">
              {match.status === "innings_break" ? "Innings Break" : "LIVE SCOREBOARD"}
            </span>
          ) : isCompleted ? (
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-lg font-black tracking-widest text-xs uppercase block text-center">
              Match Completed
            </span>
          ) : (
            <span className="bg-slate-900 text-slate-400 border border-slate-800 px-3 py-1.5 rounded-lg font-bold text-xs uppercase block text-center">
              Upcoming Match
            </span>
          )}
        </div>
      </div>

      {/* Main Scoreboard Display (if live or completed) */}
      {(isLive || isCompleted) && (
        <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-950 via-[#0b101f] to-slate-950 p-6 sm:p-8 shadow-2xl relative">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 rounded-full bg-emerald-500/5 blur-3xl"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            
            {/* Team A Details */}
            <div className="text-center md:text-left space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">First Innings</span>
              <h3 className="text-xl font-black text-white">{teamA.name}</h3>
              <div className="text-3xl font-black text-emerald-400">
                {inn1 ? `${inn1.totalRuns}/${inn1.totalWickets}` : "0/0"}
                <span className="text-sm font-normal text-slate-400 ml-2">
                  ({inn1 ? inn1.overs : "0.0"} ov)
                </span>
              </div>
            </div>

            {/* Match Status / Target Middle Column */}
            <div className="flex flex-col items-center justify-center text-center py-4 px-6 bg-slate-900/40 border border-slate-900 rounded-2xl">
              {isCompleted && match.result ? (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Result</span>
                  <Trophy className="w-8 h-8 text-yellow-500 mx-auto animate-bounce-slow" />
                  <span className="text-sm font-bold text-white block mt-1.5">
                    {match.result.winnerId === "tie" ? "Match Tied" : `${teams.find(t => t.id === match.result?.winnerId)?.shortName} ${match.result.summary}`}
                  </span>
                </div>
              ) : match.status === "innings_break" ? (
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold text-amber-500 uppercase tracking-widest block">Innings Break</span>
                  <span className="text-xs text-slate-400">
                    {teamB.name} needs <span className="text-emerald-400 font-extrabold">{inn1 ? inn1.totalRuns + 1 : 1}</span> runs to win.
                  </span>
                </div>
              ) : targetText ? (
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Chasing Target</span>
                  <div className="text-xs font-bold text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 px-3 py-1.5 rounded-lg animate-pulse-slow">
                    {targetText}
                  </div>
                  <span className="text-[10px] text-slate-500 block font-semibold">CRR: {currentRunRate} • RRR: {reqRunRate}</span>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">First Innings Live</span>
                  <span className="text-xs font-bold text-emerald-400 block">CRR: {currentRunRate}</span>
                  <span className="text-[10px] text-slate-500">Powerplay (Overs 0-6) active</span>
                </div>
              )}
            </div>

            {/* Team B Details */}
            <div className="text-center md:text-right space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Second Innings</span>
              <h3 className="text-xl font-black text-white">{teamB.name}</h3>
              <div className="text-3xl font-black text-emerald-400">
                {inn2 ? `${inn2.totalRuns}/${inn2.totalWickets}` : "Yet to bat"}
                {inn2 && (
                  <span className="text-sm font-normal text-slate-400 ml-2">
                    ({inn2.overs} ov)
                  </span>
                )}
              </div>
            </div>

          </div>
        </section>
      )}

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-900">
        {[
          { id: "live", label: "Live Crease", icon: Activity },
          { id: "scorecard", label: "Full Scorecard", icon: Table },
          { id: "commentary", label: "Ball Commentary", icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 py-3.5 px-5 border-b-2 text-xs font-bold uppercase tracking-wider transition-all -mb-[2px] ${
                activeTab === tab.id
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-slate-500 hover:text-slate-350"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="space-y-6">
        
        {/* TAB: LIVE CREASE DETAILS */}
        {activeTab === "live" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Crease Details Card (Col span 2) */}
            <div className="lg:col-span-2 space-y-6">
              {isCompleted ? (
                <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-8 text-center text-xs text-slate-500">
                  Select &quot;Full Scorecard&quot; tab to view completed match details.
                </div>
              ) : match.status === "innings_break" ? (
                <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-8 text-center text-xs text-slate-500">
                  First innings completed. Awaiting second innings play to resume.
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-6">
                  {/* Batter crease list */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 border-l-2 border-emerald-500 pl-2">
                      Active Batter
                    </h3>

                    <div className="overflow-x-auto rounded-xl border border-slate-900">
                      <table className="w-full text-left border-collapse text-xs font-semibold text-slate-300">
                        <thead>
                          <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500 font-bold">
                            <th className="py-2.5 px-4">Batsman</th>
                            <th className="py-2.5 px-3 text-center">Runs</th>
                            <th className="py-2.5 px-3 text-center">Balls</th>
                            <th className="py-2.5 px-3 text-center">4s</th>
                            <th className="py-2.5 px-3 text-center">6s</th>
                            <th className="py-2.5 px-4 text-right">SR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900">
                          {/* Striker */}
                          <tr className="bg-emerald-500/[0.01]">
                            <td className="py-3 px-4 font-bold text-white flex items-center space-x-1.5">
                              <span className="text-emerald-400 font-extrabold">*</span>
                              <span>{striker ? striker.name : "Unset Batsman"}</span>
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-slate-200">{striker?.runs || 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{striker?.balls || 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{striker?.fours || 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{striker?.sixes || 0}</td>
                            <td className="py-3 px-4 text-right font-mono text-slate-400">{striker?.strikeRate ? striker.strikeRate.toFixed(2) : "0.00"}</td>
                          </tr>
                          
                          {/* Non striker */}
                          <tr>
                            <td className="py-3 px-4 font-semibold text-slate-300 flex items-center space-x-1.5">
                              <span className="w-1.5"></span>
                              <span>{nonStriker ? nonStriker.name : "Unset Batsman"}</span>
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-slate-200">{nonStriker?.runs || 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{nonStriker?.balls || 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{nonStriker?.fours || 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{nonStriker?.sixes || 0}</td>
                            <td className="py-3 px-4 text-right font-mono text-slate-400">{nonStriker?.strikeRate ? nonStriker.strikeRate.toFixed(2) : "0.00"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Bowler crease list */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 border-l-2 border-emerald-500 pl-2">
                      Active Bowler
                    </h3>

                    <div className="overflow-x-auto rounded-xl border border-slate-900">
                      <table className="w-full text-left border-collapse text-xs font-semibold text-slate-300">
                        <thead>
                          <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500 font-bold">
                            <th className="py-2.5 px-4">Bowler</th>
                            <th className="py-2.5 px-3 text-center">Overs</th>
                            <th className="py-2.5 px-3 text-center">Maidens</th>
                            <th className="py-2.5 px-3 text-center">Runs</th>
                            <th className="py-2.5 px-3 text-center">Wickets</th>
                            <th className="py-2.5 px-4 text-right">Econ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900">
                          <tr>
                            <td className="py-3 px-4 font-bold text-white">{bowler ? bowler.name : "Unset Bowler"}</td>
                            <td className="py-3 px-3 text-center text-slate-300">{bowler ? bowler.overs : "0.0"}</td>
                            <td className="py-3 px-3 text-center text-slate-400">{bowler ? bowler.maidens : 0}</td>
                            <td className="py-3 px-3 text-center text-slate-400 font-semibold">{bowler ? bowler.runs : 0}</td>
                            <td className="py-3 px-3 text-center text-emerald-400 font-extrabold">{bowler ? bowler.wickets : 0}</td>
                            <td className="py-3 px-4 text-right font-mono text-slate-400">{bowler ? bowler.economy.toFixed(2) : "0.00"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Last balls ticker & summary sidebar (Col span 1) */}
            <div className="space-y-6">
              {/* Ball ticker */}
              {lastBallsTicker.length > 0 && !isCompleted && match.status !== "innings_break" && (
                <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>Recent Ball Ticker</span>
                  </h3>
                  
                  <div className="flex flex-wrap gap-2">
                    {lastBallsTicker.map((d, idx) => {
                      const isW = d.isWicket;
                      const isFour = d.runsOffBat === 4;
                      const isSix = d.runsOffBat === 6;
                      const isEx = d.extraType !== null;
                      
                      let badgeBg = "bg-slate-900 text-slate-400 border border-slate-800/80";
                      let badgeText = d.runsOffBat.toString();

                      if (isW) {
                        badgeBg = "bg-red-600 text-white font-extrabold";
                        badgeText = "W";
                      } else if (isSix) {
                        badgeBg = "bg-purple-600 text-white font-extrabold";
                        badgeText = "6";
                      } else if (isFour) {
                        badgeBg = "bg-blue-600 text-white font-extrabold";
                        badgeText = "4";
                      } else if (isEx) {
                        badgeBg = "bg-amber-600 text-white font-bold";
                        if (d.extraType === "wide") badgeText = "Wd";
                        else if (d.extraType === "noball") badgeText = "Nb";
                        else if (d.extraType === "bye") badgeText = "B";
                        else if (d.extraType === "legbye") badgeText = "Lb";
                      } else if (d.runsOffBat === 0) {
                        badgeText = "•";
                      }

                      return (
                        <span
                          key={idx}
                          className={`w-8 h-8 flex items-center justify-center rounded-full text-xs ${badgeBg}`}
                          title={d.commentary}
                        >
                          {badgeText}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: FULL SCORECARD */}
        {activeTab === "scorecard" && (
          <div className="space-y-8">
            {/* Innings 1 Scorecard */}
            {inn1 ? (
              <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-6">
                <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    {teamA.name} Innings Scorecard
                  </h3>
                  <span className="text-sm font-black text-emerald-400">
                    {inn1.totalRuns}/{inn1.totalWickets} ({inn1.overs} ov)
                  </span>
                </div>

                {/* Batting Card */}
                <div className="overflow-x-auto rounded-xl border border-slate-900">
                  <table className="w-full text-left border-collapse text-xs font-semibold text-slate-355">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500 font-bold">
                        <th className="py-3 px-4">Batter</th>
                        <th className="py-3 px-3">Dismissal</th>
                        <th className="py-3 px-3 text-center">Runs</th>
                        <th className="py-3 px-3 text-center">Balls</th>
                        <th className="py-3 px-3 text-center">4s</th>
                        <th className="py-3 px-3 text-center">6s</th>
                        <th className="py-3 px-4 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {inn1.battingCard.map((b) => (
                        <tr key={b.playerId} className="hover:bg-slate-900/10">
                          <td className="py-3 px-4 font-bold text-slate-200">{b.name}</td>
                          <td className="py-3 px-3 text-slate-500 italic font-normal">{b.out ? b.dismissal : "not out"}</td>
                          <td className="py-3 px-3 text-center font-bold text-slate-200">{b.runs}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.balls}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.fours}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.sixes}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-400">{b.strikeRate ? b.strikeRate.toFixed(2) : "0.00"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Innings 1 Bowling Card */}
                <div className="overflow-x-auto rounded-xl border border-slate-900">
                  <table className="w-full text-left border-collapse text-xs font-semibold text-slate-355">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500 font-bold">
                        <th className="py-3 px-4">Bowler</th>
                        <th className="py-3 px-3 text-center">Overs</th>
                        <th className="py-3 px-3 text-center">Maidens</th>
                        <th className="py-3 px-3 text-center">Runs</th>
                        <th className="py-3 px-3 text-center">Wickets</th>
                        <th className="py-3 px-4 text-right">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {inn1.bowlingCard.map((b) => (
                        <tr key={b.playerId} className="hover:bg-slate-900/10">
                          <td className="py-3 px-4 font-bold text-slate-200">{b.name}</td>
                          <td className="py-3 px-3 text-center text-slate-350">{b.overs}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.maidens}</td>
                          <td className="py-3 px-3 text-center text-slate-400 font-semibold">{b.runs}</td>
                          <td className="py-3 px-3 text-center text-emerald-400 font-bold">{b.wickets}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-400">{b.economy ? b.economy.toFixed(2) : "0.00"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Innings 1 Extras & Fall of Wickets */}
                <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3 text-xs font-semibold text-slate-400">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase mr-2">Extras:</span>
                    <span>
                      {inn1.totalRuns - inn1.battingCard.reduce((s, c) => s + c.runs, 0)} (w {inn1.extras.wides}, nb {inn1.extras.noBalls}, b {inn1.extras.byes}, lb {inn1.extras.legByes})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase mr-2">Fall of Wickets:</span>
                    <span className="text-slate-300 font-mono text-[11px] leading-relaxed">
                      {getFallOfWickets(inn1.id, teamA.players) || "None"}
                    </span>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs italic">First innings has not started yet.</div>
            )}

            {/* Innings 2 Scorecard */}
            {inn2 ? (
              <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-6">
                <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    {teamB.name} Innings Scorecard
                  </h3>
                  <span className="text-sm font-black text-emerald-400">
                    {inn2.totalRuns}/{inn2.totalWickets} ({inn2.overs} ov)
                  </span>
                </div>

                {/* Batting Card */}
                <div className="overflow-x-auto rounded-xl border border-slate-900">
                  <table className="w-full text-left border-collapse text-xs font-semibold text-slate-355">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500 font-bold">
                        <th className="py-3 px-4">Batter</th>
                        <th className="py-3 px-3">Dismissal</th>
                        <th className="py-3 px-3 text-center">Runs</th>
                        <th className="py-3 px-3 text-center">Balls</th>
                        <th className="py-3 px-3 text-center">4s</th>
                        <th className="py-3 px-3 text-center">6s</th>
                        <th className="py-3 px-4 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {inn2.battingCard.map((b) => (
                        <tr key={b.playerId} className="hover:bg-slate-900/10">
                          <td className="py-3 px-4 font-bold text-slate-200">{b.name}</td>
                          <td className="py-3 px-3 text-slate-500 italic font-normal">{b.out ? b.dismissal : "not out"}</td>
                          <td className="py-3 px-3 text-center font-bold text-slate-200">{b.runs}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.balls}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.fours}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.sixes}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-400">{b.strikeRate ? b.strikeRate.toFixed(2) : "0.00"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Innings 2 Bowling Card */}
                <div className="overflow-x-auto rounded-xl border border-slate-900">
                  <table className="w-full text-left border-collapse text-xs font-semibold text-slate-355">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500 font-bold">
                        <th className="py-3 px-4">Bowler</th>
                        <th className="py-3 px-3 text-center">Overs</th>
                        <th className="py-3 px-3 text-center">Maidens</th>
                        <th className="py-3 px-3 text-center">Runs</th>
                        <th className="py-3 px-3 text-center">Wickets</th>
                        <th className="py-3 px-4 text-right">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {inn2.bowlingCard.map((b) => (
                        <tr key={b.playerId} className="hover:bg-slate-900/10">
                          <td className="py-3 px-4 font-bold text-slate-200">{b.name}</td>
                          <td className="py-3 px-3 text-center text-slate-350">{b.overs}</td>
                          <td className="py-3 px-3 text-center text-slate-400">{b.maidens}</td>
                          <td className="py-3 px-3 text-center text-slate-400 font-semibold">{b.runs}</td>
                          <td className="py-3 px-3 text-center text-emerald-400 font-bold">{b.wickets}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-400">{b.economy ? b.economy.toFixed(2) : "0.00"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Innings 2 Extras & Fall of Wickets */}
                <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3 text-xs font-semibold text-slate-400">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase mr-2">Extras:</span>
                    <span>
                      {inn2.totalRuns - inn2.battingCard.reduce((s, c) => s + c.runs, 0)} (w {inn2.extras.wides}, nb {inn2.extras.noBalls}, b {inn2.extras.byes}, lb {inn2.extras.legByes})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase mr-2">Fall of Wickets:</span>
                    <span className="text-slate-300 font-mono text-[11px] leading-relaxed">
                      {getFallOfWickets(inn2.id, teamB.players) || "None"}
                    </span>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-12 bg-slate-950/20 border border-slate-900 rounded-2xl text-slate-500 text-xs italic">Second innings has not started yet.</div>
            )}
          </div>
        )}

        {/* TAB: BALL COMMENTARY */}
        {activeTab === "commentary" && (
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 border-l-2 border-emerald-500 pl-2">
              Commentary Feed
            </h3>
            
            <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-4">
              {deliveries.length > 0 ? (
                // Sort deliveries descending (most recent first)
                [...deliveries].sort((a, b) => b.timestamp - a.timestamp).map((d, index) => {
                  const isW = d.isWicket;
                  const isBound = d.runsOffBat === 4 || d.runsOffBat === 6;
                  
                  return (
                    <div 
                      key={index} 
                      className={`py-3.5 border-b border-slate-900 last:border-0 flex items-start space-x-3 text-xs ${
                        isW ? "bg-red-500/[0.02]" : isBound ? "bg-emerald-500/[0.01]" : ""
                      }`}
                    >
                      <span className={`font-mono text-center font-black min-w-[36px] py-1 rounded ${
                        isW 
                          ? "bg-red-950 text-red-400" 
                          : isBound 
                            ? "bg-emerald-950 text-emerald-400" 
                            : "bg-slate-900 text-slate-400"
                      }`}>
                        {d.over}.{d.ballInOver}
                      </span>
                      <div className="space-y-1">
                        <p className="text-slate-200 font-semibold leading-relaxed">{d.commentary}</p>
                        <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                          Innings {d.inningsId.endsWith("_2") ? 2 : 1}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 text-slate-500 text-xs italic">No deliveries recorded for this match yet.</div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
