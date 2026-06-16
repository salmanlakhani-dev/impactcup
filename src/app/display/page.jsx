"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { dbService } from "@/lib/db";
import { Monitor, MapPin, Clock, Trophy, Calendar } from "lucide-react";
import Link from "next/link";

// Web Audio API based Sound Synthesizer for celebration sounds
function playCelebrationSound(type) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    if (type === "wicket") {
      // 1. Noise burst for wicket/crash impact
      const bufferSize = ctx.sampleRate * 0.4; // 0.4 seconds
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 1000;
      noiseFilter.Q.value = 2.0;
      
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.5, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
      
      // 2. Descending tone (dramatic crash fall)
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.65);
      
      oscGain.gain.setValueAtTime(0.35, ctx.currentTime);
      oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    } else {
      // Milestone sound: Beautiful uplifting synth fanfare chimes (C5, E5, G5, C6)
      const notes = [523.25, 659.25, 783.99, 1046.50];
      const noteDuration = 0.14;
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        osc.type = "triangle";
        osc.frequency.value = freq;
        
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1600, ctx.currentTime + idx * noteDuration);
        filter.frequency.exponentialRampToValueAtTime(450, ctx.currentTime + idx * noteDuration + noteDuration);
        
        gain.gain.setValueAtTime(0.0, ctx.currentTime + idx * noteDuration);
        gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + idx * noteDuration + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * noteDuration + noteDuration);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(ctx.currentTime + idx * noteDuration);
        osc.stop(ctx.currentTime + idx * noteDuration + noteDuration);
      });
      
      // Add a sustained warm base chord
      const chord = [261.63, 329.63, 392.00]; // C4, E4, G4
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = "sine";
        osc.frequency.value = freq;
        
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.3);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start();
        osc.stop(ctx.currentTime + 1.3);
      });
    }
  } catch (err) {
    console.error("Audio playback error:", err);
  }
}

// Celebration Overlay with Canvas-based Fireworks Particle system
function CelebrationOverlay({ title, subtitle, type, onClose }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationFrameId;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    class Particle {
      constructor(x, y, color, speedX, speedY) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = speedX;
        this.vy = speedY;
        this.alpha = 1;
        this.decay = Math.random() * 0.015 + 0.012;
        this.gravity = 0.08;
        this.friction = 0.98;
      }

      update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
      }

      draw(c) {
        c.save();
        c.globalAlpha = this.alpha;
        c.beginPath();
        c.arc(this.x, this.y, Math.random() * 3 + 1.5, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.shadowBlur = 10;
        c.shadowColor = this.color;
        c.fill();
        c.restore();
      }
    }

    class Rocket {
      constructor(startX, startY, targetX, targetY, color) {
        this.x = startX;
        this.y = startY;
        this.targetX = targetX;
        this.targetY = targetY;
        this.color = color;
        this.vx = (targetX - startX) / 35;
        this.vy = (targetY - startY) / 35;
        this.frameCount = 0;
        this.exploded = false;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.frameCount++;
        if (this.frameCount >= 35) {
          this.exploded = true;
        }
      }

      draw(c) {
        c.save();
        c.beginPath();
        c.arc(this.x, this.y, 4, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.shadowBlur = 15;
        c.shadowColor = this.color;
        c.fill();
        c.restore();
      }
    }

    let particles = [];
    let rockets = [];
    
    const getColors = () => {
      if (type === "wicket") {
        return ["#ef4444", "#dc2626", "#f43f5e", "#ec4899", "#a855f7", "#ffffff"];
      }
      return ["#fbbf24", "#f59e0b", "#10b981", "#34d399", "#06b6d4", "#f97316", "#ffffff"];
    };
    
    const colors = getColors();

    const spawnRocket = () => {
      const startX = Math.random() * canvas.width;
      const startY = canvas.height;
      const targetX = Math.random() * (canvas.width * 0.8) + (canvas.width * 0.1);
      const targetY = Math.random() * (canvas.height * 0.5) + (canvas.height * 0.15);
      const color = colors[Math.floor(Math.random() * colors.length)];
      rockets.push(new Rocket(startX, startY, targetX, targetY, color));
    };

    // Initial rockets
    for (let i = 0; i < 3; i++) {
      setTimeout(spawnRocket, i * 350);
    }

    const spawnInterval = setInterval(spawnRocket, 650);

    const animate = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.update();
        r.draw(ctx);

        if (r.exploded) {
          const pCount = type === "wicket" ? 65 : 85;
          for (let p = 0; p < pCount; p++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 5 + 2.5;
            const vx = Math.cos(angle) * velocity;
            const vy = Math.sin(angle) * velocity;
            particles.push(new Particle(r.x, r.y, r.color, vx, vy));
          }
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update();
        p.draw(ctx);
        if (p.alpha <= 0) {
          particles.splice(i, 1);
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
      clearInterval(spawnInterval);
    };
  }, [type]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm transition-opacity duration-300">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes celebrate-pop {
          0% {
            transform: scale(0.85);
            opacity: 0;
          }
          70% {
            transform: scale(1.03);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}} />

      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className={`relative z-10 max-w-2xl w-11/12 p-8 sm:p-12 text-center rounded-3xl border backdrop-blur-md transition-all duration-500 scale-100 animate-[celebrate-pop_0.5s_ease-out_forwards]
        ${type === "wicket" 
          ? "bg-red-950/45 border-red-500/40 shadow-[0_0_50px_rgba(239,68,68,0.25)]" 
          : "bg-emerald-950/45 border-emerald-500/40 shadow-[0_0_50px_rgba(16,185,129,0.25)]"
        }`}>
        
        <div className="relative space-y-6">
          <h1 className={`text-5xl sm:text-7xl font-black uppercase tracking-tighter filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] animate-pulse
            ${type === "wicket" 
              ? "text-transparent bg-clip-text bg-gradient-to-b from-white via-red-200 to-red-500" 
              : "text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-200 to-yellow-400"
            }`}>
            {title}
          </h1>

          <div className="flex items-center justify-center space-x-3">
            <div className={`h-1 w-12 rounded-full ${type === "wicket" ? "bg-red-500" : "bg-yellow-400"}`}></div>
            <div className={`h-2.5 w-2.5 rounded-full animate-ping ${type === "wicket" ? "bg-red-500" : "bg-yellow-400"}`}></div>
            <div className={`h-1 w-12 rounded-full ${type === "wicket" ? "bg-red-500" : "bg-yellow-400"}`}></div>
          </div>

          <p className="text-xl sm:text-3xl font-extrabold text-white tracking-wide leading-tight filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
            {subtitle}
          </p>

          <p className="text-xs sm:text-sm font-bold text-slate-400 tracking-widest uppercase">
            {type === "wicket" ? "OUT! A major breakthrough!" : "Incredible achievement on the field!"}
          </p>
        </div>
      </div>
      
      <button 
        onClick={onClose}
        className="absolute bottom-6 right-6 z-20 bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white px-4 py-2 rounded-full text-xs font-bold tracking-wider uppercase border border-slate-800 transition backdrop-blur cursor-pointer"
      >
        Dismiss (Esc)
      </button>
    </div>
  );
}

export default function StadiumDisplayPage() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [innings, setInnings] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Auto rotation states
  const [activeLiveIndex, setActiveLiveIndex] = useState(0);

  // References to track previous state for milestone celebrations
  const prevInningsRef = useRef(null);
  const prevInningsIdRef = useRef(null);

  // Celebration overlay state
  const [celebration, setCelebration] = useState({
    active: false,
    title: "",
    subtitle: "",
    type: "milestone"
  });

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

  // Filter live matches
  const liveMatches = useMemo(() => {
    return matches.filter((m) => m.status === "live" || m.status === "innings_break");
  }, [matches]);

  // Reset active index if it exceeds the number of live matches
  useEffect(() => {
    if (activeLiveIndex >= liveMatches.length && liveMatches.length > 0) {
      setActiveLiveIndex(0);
    }
  }, [liveMatches.length, activeLiveIndex]);

  const activeMatch = liveMatches[activeLiveIndex] || liveMatches[0];
  const activeMatchId = activeMatch?.id;

  // Subscribe to all innings for live matches to calculate rotation scores
  useEffect(() => {
    if (!activeMatchId) return;

    const unsubscribeInnings = dbService.subscribeToInnings(activeMatchId, (data) => {
      setInnings(data);
    });

    return () => unsubscribeInnings();
  }, [activeMatchId]);

  const currentInningsNo = activeMatch?.currentInnings || 1;
  const activeInnings = innings.find((i) => i.inningsNo === currentInningsNo);

  const tA = activeMatch ? (teams.find((t) => t.id === activeMatch.teamAId) || { id: activeMatch.teamAId, name: activeMatch.teamAId, shortName: activeMatch.teamAId }) : null;
  const tB = activeMatch ? (teams.find((t) => t.id === activeMatch.teamBId) || { id: activeMatch.teamBId, name: activeMatch.teamBId, shortName: activeMatch.teamBId }) : null;

  const battingTeam = activeInnings
    ? (activeInnings.battingTeamId === tA?.id ? tA : tB)
    : tA;
  const bowlingTeam = activeInnings
    ? (activeInnings.bowlingTeamId === tA?.id ? tA : tB)
    : tB;

  // Milestone checking listener
  useEffect(() => {
    if (!activeInnings) {
      prevInningsRef.current = null;
      prevInningsIdRef.current = null;
      return;
    }

    // Reset if match or innings changes to avoid false triggers
    if (prevInningsIdRef.current !== activeInnings.id) {
      prevInningsRef.current = activeInnings;
      prevInningsIdRef.current = activeInnings.id;
      return;
    }

    const prevInnings = prevInningsRef.current;
    if (!prevInnings) {
      prevInningsRef.current = activeInnings;
      return;
    }

    // 1. Check Wickets
    if (activeInnings.totalWickets > prevInnings.totalWickets) {
      const newlyOut = activeInnings.battingCard.find(
        (b) => b.out && !prevInnings.battingCard.find((pb) => pb.playerId === b.playerId)?.out
      );
      const nameStr = newlyOut ? newlyOut.name : "Batsman";
      
      setCelebration({
        active: true,
        title: "WICKET!",
        subtitle: newlyOut ? `${nameStr} - ${newlyOut.dismissal}` : `${bowlingTeam?.name || "Bowler"} takes a wicket!`,
        type: "wicket"
      });
      playCelebrationSound("wicket");
    }
    // 2. Check Team 50 Runs
    else if (activeInnings.totalRuns >= 50 && prevInnings.totalRuns < 50) {
      setCelebration({
        active: true,
        title: "50 RUNS!",
        subtitle: `${battingTeam?.name || "Team"} reaches 50 runs milestone`,
        type: "milestone"
      });
      playCelebrationSound("milestone");
    }
    // 3. Check Team 100 Runs
    else if (activeInnings.totalRuns >= 100 && prevInnings.totalRuns < 100) {
      setCelebration({
        active: true,
        title: "100 RUNS!",
        subtitle: `${battingTeam?.name || "Team"} reaches 100 runs milestone`,
        type: "milestone"
      });
      playCelebrationSound("milestone");
    }
    // 4. Check Batter 50 or 100
    else {
      for (const b of activeInnings.battingCard) {
        const prevB = prevInnings.battingCard.find((pb) => pb.playerId === b.playerId);
        const prevRuns = prevB ? prevB.runs : 0;
        
        if (b.runs >= 50 && prevRuns < 50) {
          setCelebration({
            active: true,
            title: "HALF CENTURY!",
            subtitle: `${b.name} scores 50 runs off ${b.balls} balls`,
            type: "milestone"
          });
          playCelebrationSound("milestone");
          break;
        } else if (b.runs >= 100 && prevRuns < 100) {
          setCelebration({
            active: true,
            title: "CENTURY!",
            subtitle: `${b.name} scores 100 runs off ${b.balls} balls`,
            type: "milestone"
          });
          playCelebrationSound("milestone");
          break;
        }
      }
    }

    prevInningsRef.current = activeInnings;
  }, [activeInnings, battingTeam, bowlingTeam]);

  // Timer for auto-rotating between active matches (10 seconds)
  useEffect(() => {
    if (liveMatches.length <= 1) return;

    const interval = setInterval(() => {
      setActiveLiveIndex((prev) => (prev + 1) % liveMatches.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [liveMatches.length]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-black min-h-screen text-slate-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-emerald-500"></div>
        <p className="mt-4 text-emerald-400 text-sm font-black tracking-widest uppercase">Initializing Display Board...</p>
      </div>
    );
  }

  // Case 1: No Matches Live
  if (liveMatches.length === 0) {
    const nextScheduled = matches.find((m) => m.status === "scheduled");
    const tA = nextScheduled ? (teams.find(t => t.id === nextScheduled.teamAId) || { name: nextScheduled.teamAId }) : null;
    const tB = nextScheduled ? (teams.find(t => t.id === nextScheduled.teamBId) || { name: nextScheduled.teamBId }) : null;

    return (
      <div className="flex-1 bg-black text-white min-h-screen flex flex-col items-center justify-center p-8 text-center space-y-8 select-none">
        <div className="relative w-24 h-24 overflow-hidden rounded-2xl bg-emerald-500/5 flex items-center justify-center border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)]">
          <img src="/logo.jpeg" alt="Logo" className="w-full h-full object-cover" />
          <Trophy className="absolute text-emerald-400 w-12 h-12" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight uppercase text-white">
            IMPACT CUP <span className="text-emerald-400">2026</span>
          </h1>
          <p className="text-sm font-bold tracking-widest text-slate-500 uppercase">NIAGARA FALLS, CANADA</p>
        </div>

        <div className="max-w-md w-full bg-slate-950/80 border border-slate-900 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">NEXT LIVE MATCH</div>
          
          {nextScheduled ? (
            <div className="space-y-3">
              <div className="text-xl font-black text-white">
                {tA?.name} <span className="text-slate-500 text-sm font-normal">vs</span> {tB?.name}
              </div>
              <div className="text-xs text-slate-400 flex items-center justify-center space-x-3 font-semibold uppercase">
                <span className="flex items-center space-x-1"><MapPin className="w-3.5 h-3.5 text-emerald-400" /> <span>Ground {nextScheduled.ground}</span></span>
                <span>•</span>
                <span className="flex items-center space-x-1"><Clock className="w-3.5 h-3.5 text-emerald-400" /> <span>{nextScheduled.start}</span></span>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 text-xs italic">All tournament matches have concluded.</div>
          )}
        </div>
        
        <div className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">
          Stadium Display Board • Always-on Live Broadcast
        </div>
      </div>
    );
  }

  // Case 2: Live Match Display (Auto rotating if multiple)
  const inn1 = innings.find((i) => i.inningsNo === 1);
  const inn2 = innings.find((i) => i.inningsNo === 2);

  const striker = activeInnings?.currentStrikerId
    ? activeInnings.battingCard.find((b) => b.playerId === activeInnings.currentStrikerId)
    : null;
  const nonStriker = activeInnings?.currentNonStrikerId
    ? activeInnings.battingCard.find((b) => b.playerId === activeInnings.currentNonStrikerId)
    : null;
  const bowler = activeInnings?.currentBowlerId
    ? activeInnings.bowlingCard.find((b) => b.playerId === activeInnings.currentBowlerId)
    : null;

  // CRR and target
  const currentRunRate = activeInnings && activeInnings.balls > 0
    ? parseFloat(((activeInnings.totalRuns / activeInnings.balls) * 6).toFixed(2))
    : 0.0;

  let runsNeeded = 0;
  let ballsRemaining = 0;
  let reqRunRate = 0.0;
  let targetText = "";

  if (currentInningsNo === 2 && activeInnings && activeInnings.target) {
    runsNeeded = activeInnings.target - activeInnings.totalRuns;
    ballsRemaining = 120 - activeInnings.balls;
    if (runsNeeded > 0 && ballsRemaining > 0) {
      reqRunRate = parseFloat(((runsNeeded / ballsRemaining) * 6).toFixed(2));
      targetText = `${battingTeam.shortName} NEEDS ${runsNeeded} RUNS IN ${ballsRemaining} BALLS (RRR: ${reqRunRate})`;
    } else if (runsNeeded <= 0) {
      targetText = `${battingTeam.shortName} HAS WON THE MATCH!`;
    }
  }

  return (
    <div className="flex-1 bg-black text-white min-h-screen flex flex-col justify-between p-8 sm:p-12 font-sans select-none relative">
      {/* Background neon accents */}
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-emerald-500/[0.03] blur-3xl"></div>
      
      {/* Auto rotation bar indicator */}
      {liveMatches.length > 1 && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-slate-900 overflow-hidden">
          <div className="h-full bg-emerald-500 animate-[loading-bar_10s_linear_infinite]"></div>
        </div>
      )}

      {/* Top Bar: Venue & Rotation Info */}
      <div className="flex items-center justify-between border-b border-slate-900 pb-6">
        <div className="flex items-center space-x-3">
          <MapPin className="w-8 h-8 text-emerald-400" />
          <div>
            <div className="text-3xl font-black uppercase text-white tracking-wide">PITCH GROUND {activeMatch.ground}</div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">Niagara Falls T20 Tournament</div>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-right">
          <div className="inline-flex items-center space-x-2 bg-red-500/10 border border-red-500/25 px-4 py-1.5 rounded-full text-xs font-black text-red-500 tracking-wider">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <span>{activeMatch.status === "innings_break" ? "INNINGS BREAK" : "LIVE BROADCAST"}</span>
          </div>
          {liveMatches.length > 1 && (
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
              Ground {activeMatch.ground} ({activeLiveIndex + 1}/{liveMatches.length})
            </div>
          )}
        </div>
      </div>

      {/* Center Piece: Massive Scoreboard */}
      <div className="space-y-10 my-auto py-10">
        
        {/* Teams Head-to-Head and huge Scores */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          
          {/* Batting Team */}
          <div className="space-y-4 text-center lg:text-left">
            <span className="inline-block text-xs font-extrabold text-slate-500 uppercase tracking-widest bg-slate-900 border border-slate-800 px-3 py-1 rounded">
              BATTING INNINGS
            </span>
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-black uppercase text-white tracking-tight leading-none">
              {battingTeam.name}
            </h2>
            <div className="text-7xl sm:text-8xl lg:text-9xl font-black text-emerald-400 tracking-tighter leading-none">
              {activeInnings ? activeInnings.totalRuns : "0"}
              <span className="text-5xl sm:text-6xl font-black text-slate-500 mx-3">/</span>
              {activeInnings ? activeInnings.totalWickets : "0"}
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-400">
              OVERS: {activeInnings ? activeInnings.overs : "0.0"} <span className="text-slate-600">/ 20.0</span>
            </div>
          </div>

          {/* Bowling Team / Chasing Info */}
          <div className="space-y-6 flex flex-col items-center lg:items-end justify-center text-center lg:text-right bg-slate-900/10 border border-slate-900 rounded-3xl p-8 lg:p-12">
            
            {/* Target Display */}
            {currentInningsNo === 2 && targetText ? (
              <div className="space-y-4">
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest block">TARGET REQUIRED</span>
                <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-amber-400 tracking-tight leading-snug animate-pulse-slow">
                  {targetText}
                </div>
                <div className="text-lg font-bold text-slate-400">
                  REQUIRED RUN RATE: {reqRunRate} <span className="text-slate-600">| CRR: {currentRunRate}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest block">FIRST INNINGS CURRENT RATE</span>
                <div className="text-5xl font-black text-emerald-400">
                  {currentRunRate} <span className="text-xl text-slate-500 font-bold uppercase">RUNS/OVER</span>
                </div>
                <div className="text-sm font-semibold text-slate-400 uppercase">
                  Projected Score: {activeInnings ? Math.round(currentRunRate * 20) : "0"} runs
                </div>
              </div>
            )}
            
            {/* Bowling Team Name */}
            <div className="pt-4 border-t border-slate-900/60 w-full text-center lg:text-right">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">OPPOSITION DEFENDING</span>
              <span className="text-lg font-extrabold text-slate-300 uppercase block mt-1">{bowlingTeam.name}</span>
            </div>

          </div>

        </div>

        {/* Large Crease Batter / Bowler displays */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-slate-900">
          
          {/* Striker */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-2xl space-y-2 text-center md:text-left">
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block">STRIKER *</span>
            <div className="text-xl sm:text-2xl font-black text-white truncate">{striker ? striker.name : "UNSET BATTER"}</div>
            {striker && (
              <div className="text-2xl font-bold text-slate-300">
                {striker.runs} <span className="text-sm font-semibold text-slate-500">runs off {striker.balls} balls</span>
              </div>
            )}
          </div>

          {/* Non-Striker */}
          <div className="bg-slate-900/40 border border-slate-900 p-5 rounded-2xl space-y-2 text-center md:text-left">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">NON-STRIKER</span>
            <div className="text-xl sm:text-2xl font-black text-slate-350 truncate">{nonStriker ? nonStriker.name : "UNSET BATTER"}</div>
            {nonStriker && (
              <div className="text-2xl font-bold text-slate-400">
                {nonStriker.runs} <span className="text-sm font-semibold text-slate-500 font-normal">runs off {nonStriker.balls} balls</span>
              </div>
            )}
          </div>

          {/* Bowler */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-2xl space-y-2 text-center md:text-right">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">ACTIVE BOWLER</span>
            <div className="text-xl sm:text-2xl font-black text-white truncate">{bowler ? bowler.name : "UNSET BOWLER"}</div>
            {bowler && (
              <div className="text-2xl font-bold text-emerald-400">
                {bowler.wickets} - {bowler.runs} <span className="text-sm font-semibold text-slate-500 ml-1">({bowler.overs} ov)</span>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Bottom Bar: Brand & Clock details */}
      <div className="border-t border-slate-900 pt-6 flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
        <span>IMPACT CUP 2026 LIVE UPDATES</span>
        <span className="animate-pulse">REAL-TIME DATA FEED CONNECTED</span>
        <span>NIAGARA FALLS, CANADA</span>
      </div>

      {celebration.active && (
        <CelebrationOverlay
          title={celebration.title}
          subtitle={celebration.subtitle}
          type={celebration.type}
          onClose={() => setCelebration((prev) => ({ ...prev, active: false }))}
        />
      )}
    </div>
  );
}
