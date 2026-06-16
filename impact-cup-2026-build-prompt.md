# Build Prompt — Impact Cup 2026 Live Cricket Scoring Portal

## 1. Project Overview

Build a real-time web portal for **Impact Cup 2026**, a T20 cricket tournament held in
Niagara Falls, Canada (6 teams, 3 grounds, 3 days). The portal has three audiences:

1. **Admins / scorers** — log in and run live scoring for whichever match is in progress.
2. **Public viewers** — watch live scores, scorecards, the points table, and the playoff bracket on phones and laptops.
3. **Stadium big screen** — a full-screen, auto-refreshing display mode shown on monitors at the venue.

Everything must update in **real time** (no manual page refresh). When an admin records a
ball, every viewer and the stadium screen update within a second or two.

---

## 2. Tech Stack

- **Next.js** (App Router, TypeScript, React Server + Client Components)
- **Firebase Firestore** — primary data store, using real-time `onSnapshot` listeners
- **Firebase Authentication** — email/password for admins only
- **Firebase Hosting** (or Vercel) for deployment
- **Tailwind CSS** for styling
- State: lightweight (React context or Zustand). No heavy backend — Firestore is the source of truth.
- Use Firestore security rules so only authenticated admins can write; everyone can read.

---

## 3. Tournament Configuration

**Format:** T20 — 20 overs per innings, 2 innings per match, 6 legal balls per over.

**Teams (6):**
1. Toronto Panthers
2. Edmonton Renegades
3. Toronto Stars
4. Guelph Legends
5. Ismaili Cricket Club (ICC)
6. United Tigers

**Grounds:** Ground A, Ground S, Ground B

**Structure:** Each team plays 4 group matches across Days 1–2 (12 matches total). The top
4 teams on the points table qualify for Day 3 playoffs:
- **Semi-Final 1:** 1st place vs 4th place
- **Semi-Final 2:** 2nd place vs 3rd place
- **Grand Final:** Winner SF1 vs Winner SF2

**Full schedule** (seed this into Firestore — see Appendix A for the structured version):

*Day 1 — Friday, July 3*
- 8:30–12:00 — Toronto Panthers vs Edmonton Renegades — Ground A
- 8:30–12:00 — Toronto Stars vs Guelph Legends — Ground S
- 12:30–16:00 — Toronto Stars vs Ismaili Cricket Club (ICC) — Ground A
- 12:30–16:00 — Toronto Panthers vs United Tigers — Ground S
- 16:30–20:00 — Ismaili Cricket Club (ICC) vs Guelph Legends — Ground A
- 16:30–20:00 — Edmonton Renegades vs United Tigers — Ground S

*Day 2 — Saturday, July 4*
- 8:00–11:30 — Toronto Stars vs United Tigers — Ground A
- 8:00–11:30 — Ismaili Cricket Club (ICC) vs Toronto Panthers — Ground S
- 8:00–11:30 — Guelph Legends vs Edmonton Renegades — Ground B
- 12:00–15:00 — Toronto Stars vs Toronto Panthers — Ground A
- 12:00–15:00 — Ismaili Cricket Club (ICC) vs Edmonton Renegades — Ground S
- 12:00–15:00 — Guelph Legends vs United Tigers — Ground B

*Day 3 — Sunday, July 5 (Playoffs)*
- 14:00–17:30 — Semi-Final 1: 1st vs 4th — Ground S
- 14:00–17:30 — Semi-Final 2: 2nd vs 3rd — Ground A
- 19:00–22:30 — Grand Final: Winner SF1 vs Winner SF2 — Ground S

---

## 4. User Roles

- **Admin:** authenticated. Can create/edit teams and squads, start/pause/end matches, set
  which match is "LIVE," and enter scoring. Multiple admins may exist (one scorer per ground).
- **Viewer:** no login. Read-only public pages.
- **Display:** no login. Read-only full-screen stadium mode at a dedicated route.

---

## 5. Firestore Data Model

Use these collections. Keep documents small and denormalize where it helps the live view.

```
teams/{teamId}
  name, shortName, logoUrl, players: [{ id, name, role }]

matches/{matchId}
  matchNo, stage: "group" | "semi1" | "semi2" | "final"
  ground, day, scheduledStart, scheduledEnd
  teamAId, teamBId
  status: "scheduled" | "live" | "innings_break" | "completed"
  tossWinnerId, tossDecision: "bat" | "bowl"
  currentInnings: 1 | 2
  result: { winnerId, margin, marginType: "runs" | "wickets", summary }
  isLive: boolean   // exactly one match should be true at a time per ground

innings/{inningsId}      // 2 per match
  matchId, inningsNo, battingTeamId, bowlingTeamId
  totalRuns, totalWickets, overs, balls, extras: { wides, noBalls, byes, legByes }
  target (for 2nd innings)
  battingCard: [{ playerId, name, runs, balls, fours, sixes, out, dismissal, strikeRate }]
  bowlingCard: [{ playerId, name, overs, maidens, runs, wickets, economy }]
  currentStrikerId, currentNonStrikerId, currentBowlerId

deliveries/{deliveryId}  // ball-by-ball log (append-only)
  matchId, inningsId, over, ballInOver
  bowlerId, strikerId, nonStrikerId
  runsOffBat, extraType: null | "wide" | "noball" | "bye" | "legbye", extraRuns
  isWicket, dismissalType, dismissedPlayerId, fielderId
  commentary (auto-generated text), timestamp

standings/{teamId}       // can be derived, but cache for fast reads
  teamId, played, won, lost, tied, points, runsFor, oversFor, runsAgainst, oversAgainst, nrr

tournament/config        // single doc
  name: "Impact Cup 2026", oversPerInnings: 20, playersPerTeam, qualifyingSpots: 4
```

---

## 6. Admin Scoring Console

A protected `/admin` area. Flow:

### 6a. Match setup
- Pick the match, record toss winner + decision, confirm both playing XIs (select from squad).
- Set the match `isLive`. Open the live scoring screen.

### 6b. Quick mode
A compact panel for fast entry when ball-by-ball isn't needed:
- +0 / +1 / +2 / +3 / +4 / +6 buttons
- Wicket button, Wide, No-ball, Bye, Leg-bye
- Editable total score, wickets, overs, current batsmen, current bowler
- Good for catching up or when a scorer falls behind.

### 6c. Ball-by-ball mode
The detailed entry used per delivery. For each ball, the admin specifies:
- **Runs off the bat:** 0–6
- **Extras:** wide / no-ball (+free hit) / bye / leg-bye, with extra runs
- **Wicket?** If yes, choose dismissal type: **bowled, caught, LBW, run out, stumped,
  hit wicket, caught & bowled, retired hurt.** Capture the **dismissed batter**, the
  **bowler**, and a **fielder** (for caught / run out / stumped).
- Auto-generate commentary, e.g. *"12.4 — Bilal to Ahmed, OUT! LBW, b. Bilal — 24 (18)."*
- An **Undo last ball** button that reverses the delivery and recomputes totals.

### 6d. Cricket scoring rules the app MUST enforce
- A legal delivery increments the ball count; **wides and no-balls do NOT** (re-bowl).
- 6 legal balls = 1 over completed → **swap striker/non-striker** and prompt for the next bowler.
- **Odd runs off the bat rotate strike.** Byes/leg-byes also rotate on odd run counts.
- No-ball adds 1 run + makes the next delivery a **free hit** (batter can't be bowled/caught/LBW out).
- Wide adds 1 run (+ any extra runs run).
- On a wicket: increment wickets, mark batter out in the batting card, bring in the next batter.
- Innings ends at **10 wickets, 20 overs, or target chased.**
- Update batting card (runs/balls/4s/6s/strike rate) and bowling card (overs/maidens/runs/
  wickets/economy) live on every ball.
- Track **current run rate**, and in the 2nd innings the **target, required run rate, and
  runs/balls remaining.** Mark the **powerplay** (first 6 overs).
- At match end, compute the result: batting-first team wins **by runs**, chasing team wins
  **by wickets**; equal scores = **tie.** Write `result` and update `standings`.

---

## 7. Public Viewer Experience (read-only, real-time)

- **Home / Live now:** cards for every match currently `live` across all grounds, with live
  score, overs, batsmen, and a "LIVE" pulse. Tapping opens the full live view.
- **Live match page:** big scoreboard (score/wickets, overs, run rate, target & required rate
  in 2nd innings), the two batsmen with their stats, current bowler, last 6 balls, and a
  scrolling ball-by-ball commentary feed.
- **Full scorecard:** complete batting + bowling cards for both innings, extras breakdown, fall of wickets.
- **Points table:** all 6 teams ranked by points then NRR — played, won, lost, points, NRR.
- **Bracket / tournament map:** a visual, interactive bracket. Group stage feeds the top 4
  into SF1 (1 v 4) and SF2 (2 v 3), which feed the Grand Final. Completed matches show
  results; live matches glow; upcoming show the scheduled time. This is the centerpiece —
  make it polished and clearly readable at a glance.
- **Schedule page:** the full Day 1 / Day 2 / Day 3 fixture list grouped by day and ground,
  with status badges (scheduled / live / completed).

---

## 8. Stadium Display Mode

A dedicated route (e.g. `/display` or `/display/[ground]`) optimized for a large monitor:
- Full-screen, high-contrast, large typography legible from a distance.
- Shows the live match score, overs, batsmen, bowler, target, and last few balls.
- Auto-rotates between live matches if more than one ground is active.
- No interactive chrome — pure read-only, real-time, always-on.

---

## 9. Standings & Qualification Logic

- **Win = 2 points, Tie/No-result = 1, Loss = 0.**
- **Tiebreaker: Net Run Rate (NRR)** = (runs scored / overs faced) − (runs conceded / overs bowled).
- After every completed match, recompute each team's row in `standings`.
- The bracket reads the **final group standings**: rank 1–4 fill SF1 (1 v 4) and SF2 (2 v 3).
- Allow an admin override to manually lock qualifiers if NRR is contested.

---

## 10. Real-time Requirements

- Use Firestore `onSnapshot` listeners on the live match, its innings, and recent deliveries.
- Public pages and the stadium display must reflect admin edits within ~1–2 seconds.
- Keep the deliveries feed paginated (last ~12 balls live; full log on the scorecard).

---

## 11. Design & UX Direction

- Energetic, sporty, modern. Team color accents; clean cards; bold live scores.
- Mobile-first for viewers; large-format for the stadium screen.
- Clear status states: **LIVE** (pulsing), **UPCOMING**, **COMPLETED**.
- The bracket/tournament map should feel premium and animated, since it's the part people
  will gather around. Smooth transitions when a result locks in.
- Accessible color contrast and large tap targets in the admin console (scorers work fast).

---

## 12. Build Order / Milestones

1. **Scaffold:** Next.js + Tailwind + Firebase init (Firestore + Auth). Env config.
2. **Data + seed:** define collections; seed teams and the full schedule from Appendix A.
3. **Auth + admin shell:** email/password login, protected `/admin` routes.
4. **Match setup + quick scoring:** toss, XIs, set live, quick-mode buttons writing to Firestore.
5. **Ball-by-ball engine:** deliveries, strike rotation, extras, wickets, undo, live cards.
6. **Public live view + scorecard:** real-time listeners, commentary feed.
7. **Standings engine:** points + NRR recompute on match completion.
8. **Bracket / tournament map + schedule pages.**
9. **Stadium display mode.**
10. **Security rules, polish, and deploy.**

---

## 13. Firestore Security Rules (intent)

- `read`: allowed for everyone (public viewers + display).
- `write`: only for authenticated users whose UID is in an `admins` allowlist.
- Validate that exactly one match per ground is `isLive` at a time.

---

## Appendix A — Schedule as seed data

```json
[
  { "matchNo": 1, "stage": "group", "day": 1, "date": "2026-07-03", "start": "08:30", "end": "12:00", "ground": "A", "teamA": "Toronto Panthers", "teamB": "Edmonton Renegades" },
  { "matchNo": 2, "stage": "group", "day": 1, "date": "2026-07-03", "start": "08:30", "end": "12:00", "ground": "S", "teamA": "Toronto Stars", "teamB": "Guelph Legends" },
  { "matchNo": 3, "stage": "group", "day": 1, "date": "2026-07-03", "start": "12:30", "end": "16:00", "ground": "A", "teamA": "Toronto Stars", "teamB": "Ismaili Cricket Club (ICC)" },
  { "matchNo": 4, "stage": "group", "day": 1, "date": "2026-07-03", "start": "12:30", "end": "16:00", "ground": "S", "teamA": "Toronto Panthers", "teamB": "United Tigers" },
  { "matchNo": 5, "stage": "group", "day": 1, "date": "2026-07-03", "start": "16:30", "end": "20:00", "ground": "A", "teamA": "Ismaili Cricket Club (ICC)", "teamB": "Guelph Legends" },
  { "matchNo": 6, "stage": "group", "day": 1, "date": "2026-07-03", "start": "16:30", "end": "20:00", "ground": "S", "teamA": "Edmonton Renegades", "teamB": "United Tigers" },
  { "matchNo": 7, "stage": "group", "day": 2, "date": "2026-07-04", "start": "08:00", "end": "11:30", "ground": "A", "teamA": "Toronto Stars", "teamB": "United Tigers" },
  { "matchNo": 8, "stage": "group", "day": 2, "date": "2026-07-04", "start": "08:00", "end": "11:30", "ground": "S", "teamA": "Ismaili Cricket Club (ICC)", "teamB": "Toronto Panthers" },
  { "matchNo": 9, "stage": "group", "day": 2, "date": "2026-07-04", "start": "08:00", "end": "11:30", "ground": "B", "teamA": "Guelph Legends", "teamB": "Edmonton Renegades" },
  { "matchNo": 10, "stage": "group", "day": 2, "date": "2026-07-04", "start": "12:00", "end": "15:00", "ground": "A", "teamA": "Toronto Stars", "teamB": "Toronto Panthers" },
  { "matchNo": 11, "stage": "group", "day": 2, "date": "2026-07-04", "start": "12:00", "end": "15:00", "ground": "S", "teamA": "Ismaili Cricket Club (ICC)", "teamB": "Edmonton Renegades" },
  { "matchNo": 12, "stage": "group", "day": 2, "date": "2026-07-04", "start": "12:00", "end": "15:00", "ground": "B", "teamA": "Guelph Legends", "teamB": "United Tigers" },
  { "matchNo": 13, "stage": "semi1", "day": 3, "date": "2026-07-05", "start": "14:00", "end": "17:30", "ground": "S", "teamA": "Seed 1", "teamB": "Seed 4" },
  { "matchNo": 14, "stage": "semi2", "day": 3, "date": "2026-07-05", "start": "14:00", "end": "17:30", "ground": "A", "teamA": "Seed 2", "teamB": "Seed 3" },
  { "matchNo": 15, "stage": "final", "day": 3, "date": "2026-07-05", "start": "19:00", "end": "22:30", "ground": "S", "teamA": "Winner SF1", "teamB": "Winner SF2" }
]
```

## Appendix B — Teams

Toronto Panthers · Edmonton Renegades · Toronto Stars · Guelph Legends · Ismaili Cricket Club (ICC) · United Tigers

(Add each team's player squad in the admin console before the tournament.)
