"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { dbService } from "@/lib/db";
import { ballsToOvers } from "@/lib/scoring";
import { MapPin, Trophy, Radio, ArrowRight } from "lucide-react";

export default function LiveMatchCard({ match, teams }) {
  const [innings, setInnings] = useState([]);
  const [deliveries, setDeliveries] = useState([]);

  const teamA = teams.find((t) => t.id === match.teamAId) || { name: match.teamAId, shortName: match.teamAId };
  const teamB = teams.find((t) => t.id === match.teamBId) || { name: match.teamBId, shortName: match.teamBId };

  useEffect(() => {
    const unsubscribeInnings = dbService.subscribeToInnings(match.id, (data) => {
      setInnings(data);
    });

    const unsubscribeDeliveries = dbService.subscribeToDeliveries(match.id, (data) => {
      setDeliveries(data);
    });

    return () => {
      unsubscribeInnings();
      unsubscribeDeliveries();
    };
  }, [match.id]);

  const currentInningsNo = match.currentInnings || 1;
  const activeInnings = innings.find((i) => i.inningsNo === currentInningsNo);
  const inactiveInnings = innings.find((i) => i.inningsNo !== currentInningsNo);

  const battingTeam = activeInnings
    ? (activeInnings.battingTeamId === teamA.id ? teamA : teamB)
    : teamA;
  const bowlingTeam = activeInnings
    ? (activeInnings.bowlingTeamId === teamA.id ? teamA : teamB)
    : teamB;

  const currentInningsDeliveries = deliveries.filter(
    (d) => d.inningsId === activeInnings?.id
  );
  const lastBalls = currentInningsDeliveries.slice(-6);

  const currentRunRate = activeInnings && activeInnings.balls > 0
    ? parseFloat(((activeInnings.totalRuns / activeInnings.balls) * 6).toFixed(2))
    : 0.0;

  let targetText = "";
  let runsNeeded = 0;
  let ballsRemaining = 0;
  let reqRunRate = 0.0;

  if (currentInningsNo === 2 && activeInnings && activeInnings.target) {
    runsNeeded = activeInnings.target - activeInnings.totalRuns;
    ballsRemaining = 120 - activeInnings.balls;
    
    if (runsNeeded <= 0) {
      targetText = `${battingTeam.name} has chased the target!`;
    } else if (ballsRemaining <= 0) {
      targetText = `${bowlingTeam.name} wins!`;
    } else {
      reqRunRate = parseFloat(((runsNeeded / ballsRemaining) * 6).toFixed(2));
      targetText = `${battingTeam.shortName} needs ${runsNeeded} runs in ${ballsRemaining} balls (RRR: ${reqRunRate})`;
    }
  }

  const striker = activeInnings && activeInnings.currentStrikerId
    ? activeInnings.battingCard.find((b) => b.playerId === activeInnings.currentStrikerId)
    : null;
  const nonStriker = activeInnings && activeInnings.currentNonStrikerId
    ? activeInnings.battingCard.find((b) => b.playerId === activeInnings.currentNonStrikerId)
    : null;
  const bowler = activeInnings && activeInnings.currentBowlerId
    ? activeInnings.bowlingCard.find((b) => b.playerId === activeInnings.currentBowlerId)
    : null;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md hover:border-emerald-500/30 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:shadow-[0_4px_30px_rgba(16,185,129,0.1)] group flex flex-col h-full">
      <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span>Ground {match.ground}</span>
          <span className="text-slate-600">•</span>
          <span>Day {match.day}</span>
          <span className="text-slate-600">•</span>
          <span className="uppercase tracking-wider text-[10px] text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded bg-emerald-500/5">
            {match.stage === "group" ? `Match ${match.matchNo}` : match.stage.toUpperCase()}
          </span>
        </div>
        
        <div className="flex items-center space-x-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-500">
            {match.status === "innings_break" ? "Innings Break" : "LIVE"}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {match.tossWinnerId && (
            <div className="text-[11px] text-slate-400 mb-3 italic">
              Toss: {teams.find((t) => t.id === match.tossWinnerId)?.shortName} elected to {match.tossDecision}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-300 border border-slate-700">
                  {teamA.shortName[0]}
                </div>
                <span className={`font-bold text-base ${activeInnings?.battingTeamId === teamA.id ? "text-white" : "text-slate-400"}`}>
                  {teamA.name}
                </span>
              </div>
              <div className="flex items-baseline space-x-1">
                {activeInnings?.battingTeamId === teamA.id ? (
                  <>
                    <span className="text-2xl font-black text-emerald-400">{activeInnings.totalRuns}/{activeInnings.totalWickets}</span>
                    <span className="text-xs text-slate-400">({activeInnings.overs} ov)</span>
                  </>
                ) : inactiveInnings?.battingTeamId === teamA.id ? (
                  <>
                    <span className="text-lg font-bold text-slate-300">{inactiveInnings.totalRuns}/{inactiveInnings.totalWickets}</span>
                    <span className="text-xs text-slate-500">({inactiveInnings.overs} ov)</span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">Yet to bat</span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-300 border border-slate-700">
                  {teamB.shortName[0]}
                </div>
                <span className={`font-bold text-base ${activeInnings?.battingTeamId === teamB.id ? "text-white" : "text-slate-400"}`}>
                  {teamB.name}
                </span>
              </div>
              <div className="flex items-baseline space-x-1">
                {activeInnings?.battingTeamId === teamB.id ? (
                  <>
                    <span className="text-2xl font-black text-emerald-400">{activeInnings.totalRuns}/{activeInnings.totalWickets}</span>
                    <span className="text-xs text-slate-400">({activeInnings.overs} ov)</span>
                  </>
                ) : inactiveInnings?.battingTeamId === teamB.id ? (
                  <>
                    <span className="text-lg font-bold text-slate-300">{inactiveInnings.totalRuns}/{inactiveInnings.totalWickets}</span>
                    <span className="text-xs text-slate-500">({inactiveInnings.overs} ov)</span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">Yet to bat</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-3">
          {match.status === "innings_break" ? (
            <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-2.5 text-center text-xs font-semibold text-emerald-400">
              Innings Break — Target: {inactiveInnings ? inactiveInnings.totalRuns + 1 : 0} runs
            </div>
          ) : (
            <>
              {targetText && (
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-2.5 text-center text-xs font-semibold text-emerald-400">
                  {targetText}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <div className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Batting</div>
                  {striker ? (
                    <div className="text-slate-200 truncate font-semibold flex items-center">
                      <span className="text-emerald-400 mr-1">*</span>
                      <span>{striker.name.split(" ").slice(-1)[0]}</span>
                      <span className="text-slate-400 font-normal ml-1.5">{striker.runs}({striker.balls})</span>
                    </div>
                  ) : (
                    <div className="text-slate-500 italic">No batsman</div>
                  )}
                  {nonStriker && (
                    <div className="text-slate-400 truncate flex items-center pl-2">
                      <span>{nonStriker.name.split(" ").slice(-1)[0]}</span>
                      <span className="text-slate-500 ml-1.5">{nonStriker.runs}({nonStriker.balls})</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-right">
                  <div className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Bowling</div>
                  {bowler ? (
                    <div className="text-slate-200 truncate font-semibold">
                      <span>{bowler.name.split(" ").slice(-1)[0]}</span>
                      <span className="text-slate-400 font-normal ml-1.5">
                        {bowler.wickets}-{bowler.runs} <span className="text-[10px] text-slate-500">({bowler.overs} ov)</span>
                      </span>
                    </div>
                  ) : (
                    <div className="text-slate-500 italic">No bowler</div>
                  )}
                  <div className="text-slate-500 text-[10px]">CRR: {currentRunRate}</div>
                </div>
              </div>
            </>
          )}

          {lastBalls.length > 0 && match.status !== "innings_break" && (
            <div className="flex items-center space-x-1.5 mt-2.5">
              <span className="text-[9px] font-bold uppercase text-slate-500 mr-1">Last:</span>
              <div className="flex items-center space-x-1 overflow-x-auto">
                {lastBalls.map((d, idx) => {
                  const isW = d.isWicket;
                  const isFour = d.runsOffBat === 4;
                  const isSix = d.runsOffBat === 6;
                  const isEx = d.extraType !== null;
                  
                  let badgeBg = "bg-slate-800 text-slate-300";
                  let badgeText = d.runsOffBat.toString();

                  if (isW) {
                    badgeBg = "bg-red-600 text-white font-extrabold";
                    badgeText = "W";
                  } else if (isSix) {
                    badgeBg = "bg-purple-600 text-white font-extrabold shadow-[0_0_10px_rgba(147,51,234,0.3)]";
                    badgeText = "6";
                  } else if (isFour) {
                    badgeBg = "bg-blue-600 text-white font-extrabold shadow-[0_0_10px_rgba(37,99,235,0.3)]";
                    badgeText = "4";
                  } else if (isEx) {
                    badgeBg = "bg-amber-600 text-white font-bold";
                    if (d.extraType === "wide") badgeText = `${d.extraRuns}Wd`;
                    else if (d.extraType === "noball") badgeText = `${d.runsOffBat + d.extraRuns}Nb`;
                    else if (d.extraType === "bye") badgeText = `${d.extraRuns}B`;
                    else if (d.extraType === "legbye") badgeText = `${d.extraRuns}Lb`;
                  } else if (d.runsOffBat === 0) {
                    badgeBg = "bg-slate-950 text-slate-600 border border-slate-800/80";
                    badgeText = "•";
                  }

                  return (
                    <span
                      key={idx}
                      className={`w-6 h-6 flex items-center justify-center rounded-full text-[10px] ${badgeBg}`}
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

      <Link
        href={`/match/${match.id}`}
        className="block w-full py-3 bg-slate-950/60 border-t border-slate-800/80 text-center text-xs font-bold text-slate-300 hover:text-emerald-400 hover:bg-slate-900/40 transition-all duration-200 group-hover:bg-slate-900/20"
      >
        <span className="flex items-center justify-center space-x-1">
          <span>View Live Match Portal</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </span>
      </Link>
    </div>
  );
}
