import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getFirestore, 
  collection as firestoreCollection, 
  doc as firestoreDoc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot as firestoreOnSnapshot,
  writeBatch
} from "firebase/firestore";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged
} from "firebase/auth";
import { processDelivery, ballsToOvers } from "./scoring";

// Firebase configuration using environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if Firebase config is fully provided
const isFirebaseConfigured = 
  typeof window !== "undefined" && 
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY && 
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

let firebaseApp;
let firestoreDb = null;
let firebaseAuth = null;

if (isFirebaseConfigured) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp);
    firebaseAuth = getAuth(firebaseApp);
    console.log("Firebase initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Firebase, falling back to local storage:", error);
  }
}

// -------------------------------------------------------------
// LOCAL STORAGE MOCK DATABASE (Fallback)
// -------------------------------------------------------------
class MockDatabase {
  listeners = {};

  constructor() {
    if (typeof window !== "undefined") {
      // Ensure initial seeding if nothing exists
      if (!localStorage.getItem("ic_teams")) {
        this.seedInitialData();
      }
    }
  }

  get(key) {
    if (typeof window === "undefined") return [];
    const data = localStorage.getItem(`ic_${key}`);
    return data ? JSON.parse(data) : [];
  }

  set(key, data) {
    if (typeof window === "undefined") return;
    localStorage.setItem(`ic_${key}`, JSON.stringify(data));
    this.trigger(key, data);
  }

  subscribe(key, callback) {
    if (!this.listeners[key]) {
      this.listeners[key] = [];
    }
    this.listeners[key].push(callback);
    
    // Immediately trigger with current data
    const currentData = this.get(key);
    callback(currentData);

    // Return unsubscribe function
    return () => {
      this.listeners[key] = this.listeners[key].filter((cb) => cb !== callback);
    };
  }

  trigger(key, data) {
    if (this.listeners[key]) {
      this.listeners[key].forEach((callback) => callback(data));
    }
  }

  // Seeding
  seedInitialData() {
    console.log("Seeding mock database...");
    const teamsList = [
      {
        id: "team_panthers",
        name: "Toronto Panthers",
        shortName: "TRP",
        players: [
          { id: "panthers_1", name: "Fahad Khan", role: "Batsman" },
          { id: "panthers_2", name: "Saad Bin Zafar", role: "All-rounder" },
          { id: "panthers_3", name: "Nicholas Kirton", role: "Batsman" },
          { id: "panthers_4", name: "Kaleem Sana", role: "Bowler" },
          { id: "panthers_5", name: "Ravinderpal Singh", role: "Batsman" },
          { id: "panthers_6", name: "Dilon Heyliger", role: "All-rounder" },
          { id: "panthers_7", name: "Jeremy Gordon", role: "Bowler" },
          { id: "panthers_8", name: "Shreyas Movva", role: "Wicketkeeper" },
          { id: "panthers_9", name: "Harsh Thaker", role: "All-rounder" },
          { id: "panthers_10", name: "Pargat Singh", role: "Batsman" },
          { id: "panthers_11", name: "Junaid Siddiqui", role: "Bowler" },
        ]
      },
      {
        id: "team_renegades",
        name: "Edmonton Renegades",
        shortName: "EDR",
        players: [
          { id: "renegades_1", name: "Navneet Dhaliwal", role: "Batsman" },
          { id: "renegades_2", name: "Rayyan Pathan", role: "Batsman" },
          { id: "renegades_3", name: "Matthew Spoors", role: "All-rounder" },
          { id: "renegades_4", name: "Ammar Khalid", role: "Bowler" },
          { id: "renegades_5", name: "Bhupinder Singh", role: "Batsman" },
          { id: "renegades_6", name: "Varun Sehdev", role: "All-rounder" },
          { id: "renegades_7", name: "Kalyan Soti", role: "Bowler" },
          { id: "renegades_8", name: "Rishiv Joshi", role: "Bowler" },
          { id: "renegades_9", name: "Shemar NG", role: "Wicketkeeper" },
          { id: "renegades_10", name: "Salman Nazar", role: "All-rounder" },
          { id: "renegades_11", name: "Muhammad Kamal", role: "Bowler" },
        ]
      },
      {
        id: "team_stars",
        name: "Toronto Stars",
        shortName: "TRS",
        players: [
          { id: "stars_1", name: "Ruvindu Gunasekera", role: "Batsman" },
          { id: "stars_2", name: "Cecil Pervez", role: "Bowler" },
          { id: "stars_3", name: "Hiral Patel", role: "All-rounder" },
          { id: "stars_4", name: "Hamza Tariq", role: "Wicketkeeper" },
          { id: "stars_5", name: "Armaan Kapoor", role: "Batsman" },
          { id: "stars_6", name: "Kanwar Mann", role: "All-rounder" },
          { id: "stars_7", name: "Varun Arora", role: "Bowler" },
          { id: "stars_8", name: "Sukhdeep Brar", role: "Batsman" },
          { id: "stars_9", name: "Gurpal Sidhu", role: "Bowler" },
          { id: "stars_10", name: "Riazuddin Ahmed", role: "All-rounder" },
          { id: "stars_11", name: "Jasmeet Singh", role: "Bowler" },
        ]
      },
      {
        id: "team_legends",
        name: "Guelph Legends",
        shortName: "GUL",
        players: [
          { id: "legends_1", name: "Srimantha Wijeyeratne", role: "Wicketkeeper" },
          { id: "legends_2", name: "Ruvindu Gunasekara", role: "Batsman" },
          { id: "legends_3", name: "Raza-ur-Rehman", role: "All-rounder" },
          { id: "legends_4", name: "Salman Nazar", role: "Bowler" },
          { id: "legends_5", name: "Abraash Khan", role: "Batsman" },
          { id: "legends_6", name: "Nikhil Dutta", role: "All-rounder" },
          { id: "legends_7", name: "Cecil Pervez", role: "Bowler" },
          { id: "legends_8", name: "Pragathi Kumar", role: "Bowler" },
          { id: "legends_9", name: "Yadwinder Singh", role: "Batsman" },
          { id: "legends_10", name: "Sukhdev Singh", role: "All-rounder" },
          { id: "legends_11", name: "Jaskaransandhu Sandhu", role: "Bowler" },
        ]
      },
      {
        id: "team_icc",
        name: "Ismaili Cricket Club (ICC)",
        shortName: "ICC",
        players: [
          { id: "icc_1", name: "Bilal Khan", role: "Batsman" },
          { id: "icc_2", name: "Ahmed Raza", role: "All-rounder" },
          { id: "icc_3", name: "Alyhan Wazir", role: "Wicketkeeper" },
          { id: "icc_4", name: "Zubair Ahmed", role: "Bowler" },
          { id: "icc_5", name: "Karim Vali", role: "Batsman" },
          { id: "icc_6", name: "Rahim Dharani", role: "All-rounder" },
          { id: "icc_7", name: "Amin Jiwani", role: "Bowler" },
          { id: "icc_8", name: "Salim Charania", role: "Batsman" },
          { id: "icc_9", name: "Nizar Lalani", role: "Bowler" },
          { id: "icc_10", name: "Mansoor Nathani", role: "All-rounder" },
          { id: "icc_11", name: "Feroz Kassam", role: "Bowler" },
        ]
      },
      {
        id: "team_tigers",
        name: "United Tigers",
        shortName: "UNT",
        players: [
          { id: "tigers_1", name: "Monank Patel", role: "Wicketkeeper" },
          { id: "tigers_2", name: "Aaron Jones", role: "Batsman" },
          { id: "tigers_3", name: "Steven Taylor", role: "All-rounder" },
          { id: "tigers_4", name: "Corey Anderson", role: "All-rounder" },
          { id: "tigers_5", name: "Saurabh Netravalkar", role: "Bowler" },
          { id: "tigers_6", name: "Harmeet Singh", role: "All-rounder" },
          { id: "tigers_7", name: "Ali Khan", role: "Bowler" },
          { id: "tigers_8", name: "Nosthush Kenjige", role: "Bowler" },
          { id: "tigers_9", name: "Milind Kumar", role: "Batsman" },
          { id: "tigers_10", name: "Shayan Jahangir", role: "Batsman" },
          { id: "tigers_11", name: "Jasdeep Singh", role: "Bowler" },
        ]
      }
    ];

    this.set("teams", teamsList);

    // Seed matches schedule
    const schedule = [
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
    ];

    const matchesList = schedule.map((s) => {
      const teamA = teamsList.find((t) => t.name === s.teamA);
      const teamB = teamsList.find((t) => t.name === s.teamB);

      return {
        id: `match_${s.matchNo}`,
        matchNo: s.matchNo,
        stage: s.stage,
        ground: s.ground,
        day: s.day,
        date: s.date,
        start: s.start,
        end: s.end,
        teamAId: teamA ? teamA.id : s.teamA,
        teamBId: teamB ? teamB.id : s.teamB,
        status: "scheduled",
        isLive: false,
        result: null,
      };
    });

    this.set("matches", matchesList);

    // Initial Standings Setup
    const standingsList = teamsList.map((t) => ({
      teamId: t.id,
      teamName: t.name,
      shortName: t.shortName,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      runsFor: 0,
      oversFor: 0,
      runsAgainst: 0,
      oversAgainst: 0,
      nrr: 0.00,
    }));
    this.set("standings", standingsList);

    this.set("innings", []);
    this.set("deliveries", []);
  }

  getMatches() {
    return this.get("matches");
  }

  updateMatch(matchId, updates) {
    const matches = this.getMatches();
    const updated = matches.map((m) => {
      if (m.id === matchId) {
        if (updates.isLive === true) {
          const currentMatch = matches.find((x) => x.id === matchId);
          if (currentMatch) {
            matches.forEach((x) => {
              if (x.ground === currentMatch.ground && x.id !== matchId) {
                x.isLive = false;
              }
            });
          }
        }
        return { ...m, ...updates };
      }
      return m;
    });
    this.set("matches", updated);

    if (updates.status === "completed") {
      this.recalculateStandings();
    }
  }

  getInnings(matchId) {
    const allInnings = this.get("innings");
    return allInnings.filter((i) => i.matchId === matchId);
  }

  setInnings(innings) {
    const allInnings = this.get("innings");
    const index = allInnings.findIndex((i) => i.id === innings.id);
    if (index >= 0) {
      allInnings[index] = innings;
    } else {
      allInnings.push(innings);
    }
    this.set("innings", allInnings);
  }

  getDeliveries(matchId) {
    const allDeliveries = this.get("deliveries");
    return allDeliveries.filter((d) => d.matchId === matchId);
  }

  addDelivery(delivery) {
    const allDeliveries = this.get("deliveries");
    allDeliveries.push(delivery);
    this.set("deliveries", allDeliveries);
  }

  deleteLastDelivery(matchId, inningsId) {
    const allDeliveries = this.get("deliveries");
    const inningsDeliveries = allDeliveries.filter((d) => d.inningsId === inningsId);
    if (inningsDeliveries.length === 0) return null;

    const lastDelivery = inningsDeliveries[inningsDeliveries.length - 1];
    
    const index = allDeliveries.findIndex((d) => d.timestamp === lastDelivery.timestamp);
    if (index >= 0) {
      allDeliveries.splice(index, 1);
    }
    
    this.set("deliveries", allDeliveries);
    return lastDelivery;
  }

  recalculateStandings() {
    const teams = this.get("teams");
    const matches = this.get("matches");
    const allInnings = this.get("innings");

    const standingsMap = {};
    teams.forEach((t) => {
      standingsMap[t.id] = {
        teamId: t.id,
        teamName: t.name,
        shortName: t.shortName,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        points: 0,
        runsFor: 0,
        oversFor: 0,
        runsAgainst: 0,
        oversAgainst: 0,
        nrr: 0,
      };
    });

    const completedGroupMatches = matches.filter((m) => m.stage === "group" && m.status === "completed");

    completedGroupMatches.forEach((m) => {
      if (!m.result || !m.teamAId || !m.teamBId) return;

      const teamA = standingsMap[m.teamAId];
      const teamB = standingsMap[m.teamBId];

      if (!teamA || !teamB) return;

      teamA.played += 1;
      teamB.played += 1;

      if (m.result.winnerId === "tie") {
        teamA.tied += 1;
        teamB.tied += 1;
        teamA.points += 1;
        teamB.points += 1;
      } else if (m.result.winnerId === m.teamAId) {
        teamA.won += 1;
        teamA.points += 2;
        teamB.lost += 1;
      } else if (m.result.winnerId === m.teamBId) {
        teamB.won += 1;
        teamB.points += 2;
        teamA.lost += 1;
      }

      const innings = allInnings.filter((i) => i.matchId === m.id);
      const inn1 = innings.find((i) => i.inningsNo === 1);
      const inn2 = innings.find((i) => i.inningsNo === 2);

      if (inn1 && inn2) {
        const bat1 = standingsMap[inn1.battingTeamId];
        const bowl1 = standingsMap[inn1.bowlingTeamId];
        const bat2 = standingsMap[inn2.battingTeamId];
        const bowl2 = standingsMap[inn2.bowlingTeamId];

        if (bat1 && bowl1 && bat2 && bowl2) {
          bat1.runsFor += inn1.totalRuns;
          bat2.runsFor += inn2.totalRuns;

          bowl1.runsAgainst += inn1.totalRuns;
          bowl2.runsAgainst += inn2.totalRuns;

          const ballsFaced1 = inn1.totalWickets === 10 ? 120 : inn1.balls;
          const ballsFaced2 = inn2.totalWickets === 10 ? 120 : inn2.balls;

          bat1.oversFor += ballsFaced1;
          bat2.oversFor += ballsFaced2;

          bowl1.oversAgainst += ballsFaced1;
          bowl2.oversAgainst += ballsFaced2;
        }
      }
    });

    const standingsList = Object.values(standingsMap).map((s) => {
      let nrrVal = 0;
      if (s.played > 0) {
        const oversFaced = s.oversFor / 6;
        const oversBowled = s.oversAgainst / 6;

        const runRateFor = oversFaced > 0 ? s.runsFor / oversFaced : 0;
        const runRateAgainst = oversBowled > 0 ? s.runsAgainst / oversBowled : 0;

        nrrVal = parseFloat((runRateFor - runRateAgainst).toFixed(3));
      }
      return {
        ...s,
        nrr: nrrVal,
      };
    });

    standingsList.sort((a, b) => {
      if (b.points !== a.points) {
        return b.points - a.points;
      }
      return b.nrr - a.nrr;
    });

    this.set("standings", standingsList);

    const allGroupMatches = matches.filter((m) => m.stage === "group");
    const allGroupCompleted = allGroupMatches.every((m) => m.status === "completed");

    if (allGroupCompleted) {
      this.populatePlayoffs(standingsList);
    }
  }

  populatePlayoffs(standings) {
    if (standings.length < 4) return;
    
    const first = standings[0].teamId;
    const second = standings[1].teamId;
    const third = standings[2].teamId;
    const fourth = standings[3].teamId;

    const matches = this.getMatches();
    const updated = matches.map((m) => {
      if (m.stage === "semi1") {
        return { ...m, teamAId: first, teamBId: fourth };
      }
      if (m.stage === "semi2") {
        return { ...m, teamAId: second, teamBId: third };
      }
      return m;
    });
    this.set("matches", updated);
  }

  resetData() {
    this.seedInitialData();
  }
}

const mockDb = new MockDatabase();

// -------------------------------------------------------------
// HYBRID DATABASE SERVICE INTERFACE
// -------------------------------------------------------------
export const dbService = {
  isFirebase: () => !!firestoreDb,

  subscribeToAuth: (callback) => {
    if (firebaseAuth) {
      return onAuthStateChanged(firebaseAuth, (user) => {
        if (user) {
          callback({ uid: user.uid, email: user.email, isAdmin: true });
        } else {
          callback(null);
        }
      });
    } else {
      if (typeof window !== "undefined") {
        const checkAuth = () => {
          const loggedIn = localStorage.getItem("ic_admin_logged_in") === "true";
          if (loggedIn) {
            callback({ uid: "mock_admin_uid", email: "admin@impactcup.com", isAdmin: true });
          } else {
            callback(null);
          }
        };
        checkAuth();
        
        window.addEventListener("auth_change", checkAuth);
        return () => window.removeEventListener("auth_change", checkAuth);
      }
      callback(null);
      return () => {};
    }
  },

  login: async (email, password) => {
    if (firebaseAuth) {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
      return cred.user;
    } else {
      if (email === "admin@impactcup.com" && password === "admin123") {
        localStorage.setItem("ic_admin_logged_in", "true");
        window.dispatchEvent(new Event("auth_change"));
        return { uid: "mock_admin_uid", email: "admin@impactcup.com", isAdmin: true };
      } else {
        throw new Error("Invalid admin credentials");
      }
    }
  },

  logout: async () => {
    if (firebaseAuth) {
      await signOut(firebaseAuth);
    } else {
      localStorage.setItem("ic_admin_logged_in", "false");
      window.dispatchEvent(new Event("auth_change"));
    }
  },

  subscribeToMatches: (callback) => {
    if (firestoreDb) {
      return firestoreOnSnapshot(
        query(firestoreCollection(firestoreDb, "matches"), orderBy("matchNo", "asc")),
        (snapshot) => {
          const matches = [];
          snapshot.forEach((doc) => {
            matches.push({ id: doc.id, ...doc.data() });
          });
          callback(matches);
        }
      );
    } else {
      return mockDb.subscribe("matches", callback);
    }
  },

  subscribeToMatch: (matchId, callback) => {
    if (firestoreDb) {
      return firestoreOnSnapshot(firestoreDoc(firestoreDb, "matches", matchId), (doc) => {
        if (doc.exists()) {
          callback({ id: doc.id, ...doc.data() });
        } else {
          callback(null);
        }
      });
    } else {
      return mockDb.subscribe("matches", (matches) => {
        const match = matches.find((m) => m.id === matchId) || null;
        callback(match);
      });
    }
  },

  subscribeToTeams: (callback) => {
    if (firestoreDb) {
      return firestoreOnSnapshot(firestoreCollection(firestoreDb, "teams"), (snapshot) => {
        const teams = [];
        snapshot.forEach((doc) => {
          teams.push({ id: doc.id, ...doc.data() });
        });
        callback(teams);
      });
    } else {
      return mockDb.subscribe("teams", callback);
    }
  },

  subscribeToInnings: (matchId, callback) => {
    if (firestoreDb) {
      return firestoreOnSnapshot(
        query(firestoreCollection(firestoreDb, "innings"), where("matchId", "==", matchId)),
        (snapshot) => {
          const innings = [];
          snapshot.forEach((doc) => {
            innings.push({ id: doc.id, ...doc.data() });
          });
          callback(innings.sort((a, b) => a.inningsNo - b.inningsNo));
        }
      );
    } else {
      return mockDb.subscribe("innings", (allInnings) => {
        const innings = allInnings.filter((i) => i.matchId === matchId);
        callback(innings.sort((a, b) => a.inningsNo - b.inningsNo));
      });
    }
  },

  subscribeToDeliveries: (matchId, callback) => {
    if (firestoreDb) {
      return firestoreOnSnapshot(
        query(
          firestoreCollection(firestoreDb, "deliveries"),
          where("matchId", "==", matchId),
          orderBy("timestamp", "asc")
        ),
        (snapshot) => {
          const deliveries = [];
          snapshot.forEach((doc) => {
            deliveries.push({ id: doc.id, ...doc.data() });
          });
          callback(deliveries);
        }
      );
    } else {
      return mockDb.subscribe("deliveries", (allDeliveries) => {
        const deliveries = allDeliveries.filter((d) => d.matchId === matchId);
        callback(deliveries.sort((a, b) => a.timestamp - b.timestamp));
      });
    }
  },

  subscribeToStandings: (callback) => {
    if (firestoreDb) {
      return firestoreOnSnapshot(
        query(firestoreCollection(firestoreDb, "standings"), orderBy("points", "desc")),
        (snapshot) => {
          const standings = [];
          snapshot.forEach((doc) => {
            standings.push({ teamId: doc.id, ...doc.data() });
          });
          standings.sort((a, b) => {
            if (b.points !== a.points) return b.points - a.points;
            return b.nrr - a.nrr;
          });
          callback(standings);
        }
      );
    } else {
      return mockDb.subscribe("standings", callback);
    }
  },

  updateMatch: async (matchId, updates) => {
    if (firestoreDb) {
      if (updates.isLive === true) {
        const matchRef = firestoreDoc(firestoreDb, "matches", matchId);
        const matchDoc = await getDoc(matchRef);
        if (matchDoc.exists()) {
          const currentMatch = matchDoc.data();
          const q = query(
            firestoreCollection(firestoreDb, "matches"),
            where("ground", "==", currentMatch.ground),
            where("isLive", "==", true)
          );
          const liveSnap = await getDocs(q);
          const batch = writeBatch(firestoreDb);
          liveSnap.forEach((doc) => {
            if (doc.id !== matchId) {
              batch.update(doc.ref, { isLive: false });
            }
          });
          batch.update(matchRef, updates);
          await batch.commit();
        }
      } else {
        await updateDoc(firestoreDoc(firestoreDb, "matches", matchId), updates);
      }
      
      if (updates.status === "completed") {
        await dbService.triggerNRRRecalculation();
      }
    } else {
      mockDb.updateMatch(matchId, updates);
    }
  },

  setInnings: async (innings) => {
    if (firestoreDb) {
      await setDoc(firestoreDoc(firestoreDb, "innings", innings.id), innings);
    } else {
      mockDb.setInnings(innings);
    }
  },

  addDelivery: async (
    matchId,
    inningsId,
    rawDelivery,
    battingPlayers,
    bowlingPlayers
  ) => {
    let innings;
    if (firestoreDb) {
      const snap = await getDoc(firestoreDoc(firestoreDb, "innings", inningsId));
      if (!snap.exists()) throw new Error("Innings not found");
      innings = snap.data();
    } else {
      const allInn = mockDb.getInnings(matchId);
      const found = allInn.find((i) => i.id === inningsId);
      if (!found) throw new Error("Innings not found");
      innings = found;
    }

    const deliveryInput = {
      ...rawDelivery,
      timestamp: Date.now()
    };
    const { updatedInnings, processedDelivery } = processDelivery(
      innings,
      deliveryInput,
      battingPlayers,
      bowlingPlayers
    );

    if (firestoreDb) {
      const batch = writeBatch(firestoreDb);
      const deliveryRef = firestoreDoc(firestoreCollection(firestoreDb, "deliveries"));
      
      batch.set(deliveryRef, processedDelivery);
      batch.set(firestoreDoc(firestoreDb, "innings", inningsId), updatedInnings);

      const isTargetChased = updatedInnings.inningsNo === 2 && updatedInnings.target && updatedInnings.totalRuns >= updatedInnings.target;
      const isOversCompleted = updatedInnings.balls >= 120;
      const isAllOut = updatedInnings.totalWickets >= 10;

      if (isTargetChased || isOversCompleted || isAllOut) {
        if (updatedInnings.inningsNo === 1) {
          batch.update(firestoreDoc(firestoreDb, "matches", matchId), {
            status: "innings_break",
            currentInnings: 2
          });
          
          const inn2Id = `${matchId}_2`;
          const inn2 = {
            id: inn2Id,
            matchId,
            inningsNo: 2,
            battingTeamId: innings.bowlingTeamId,
            bowlingTeamId: innings.battingTeamId,
            totalRuns: 0,
            totalWickets: 0,
            overs: 0,
            balls: 0,
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
            target: updatedInnings.totalRuns + 1,
            battingCard: [],
            bowlingCard: [],
            currentStrikerId: null,
            currentNonStrikerId: null,
            currentBowlerId: null
          };
          batch.set(firestoreDoc(firestoreDb, "innings", inn2Id), inn2);
        } else {
          const matchSnap = await getDoc(firestoreDoc(firestoreDb, "matches", matchId));
          const matchData = matchSnap.data();
          const inn1Snap = await getDoc(firestoreDoc(firestoreDb, "innings", `${matchId}_1`));
          const inn1Data = inn1Snap.data();
          
          let winnerId = null;
          let margin = 0;
          let marginType = "runs";
          let summary = "";

          const inn1Runs = inn1Data.totalRuns;
          const inn2Runs = updatedInnings.totalRuns;

          if (inn1Runs === inn2Runs) {
            winnerId = "tie";
            marginType = "tie";
            summary = "Match Tied! Scores level.";
          } else if (inn2Runs > inn1Runs) {
            winnerId = updatedInnings.battingTeamId;
            margin = 10 - updatedInnings.totalWickets;
            marginType = "wickets";
            summary = `won by ${margin} wickets`;
          } else {
            winnerId = updatedInnings.bowlingTeamId;
            margin = inn1Runs - inn2Runs;
            marginType = "runs";
            summary = `won by ${margin} runs`;
          }

          batch.update(firestoreDoc(firestoreDb, "matches", matchId), {
            status: "completed",
            result: {
              winnerId,
              margin,
              marginType,
              summary
            }
          });
        }
      }

      await batch.commit();

      const finalInningsEnd = isTargetChased || isOversCompleted || isAllOut;
      if (finalInningsEnd && updatedInnings.inningsNo === 2) {
        await dbService.triggerNRRRecalculation();
      }
    } else {
      mockDb.addDelivery(processedDelivery);
      mockDb.setInnings(updatedInnings);

      const isTargetChased = updatedInnings.inningsNo === 2 && updatedInnings.target && updatedInnings.totalRuns >= updatedInnings.target;
      const isOversCompleted = updatedInnings.balls >= 120;
      const isAllOut = updatedInnings.totalWickets >= 10;

      if (isTargetChased || isOversCompleted || isAllOut) {
        if (updatedInnings.inningsNo === 1) {
          mockDb.updateMatch(matchId, {
            status: "innings_break",
            currentInnings: 2
          });
          const inn2Id = `${matchId}_2`;
          const inn2 = {
            id: inn2Id,
            matchId,
            inningsNo: 2,
            battingTeamId: innings.bowlingTeamId,
            bowlingTeamId: innings.battingTeamId,
            totalRuns: 0,
            totalWickets: 0,
            overs: 0,
            balls: 0,
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
            target: updatedInnings.totalRuns + 1,
            battingCard: [],
            bowlingCard: [],
            currentStrikerId: null,
            currentNonStrikerId: null,
            currentBowlerId: null
          };
          mockDb.setInnings(inn2);
        } else {
          const match = mockDb.getMatches().find((m) => m.id === matchId);
          const inn1 = mockDb.getInnings(matchId).find((i) => i.inningsNo === 1);
          const inn1Runs = inn1.totalRuns;
          const inn2Runs = updatedInnings.totalRuns;

          let winnerId = null;
          let margin = 0;
          let marginType = "runs";
          let summary = "";

          if (inn1Runs === inn2Runs) {
            winnerId = "tie";
            marginType = "tie";
            summary = "Match Tied! Scores level.";
          } else if (inn2Runs > inn1Runs) {
            winnerId = updatedInnings.battingTeamId;
            margin = 10 - updatedInnings.totalWickets;
            marginType = "wickets";
            summary = `won by ${margin} wickets`;
          } else {
            winnerId = updatedInnings.bowlingTeamId;
            margin = inn1Runs - inn2Runs;
            marginType = "runs";
            summary = `won by ${margin} runs`;
          }

          mockDb.updateMatch(matchId, {
            status: "completed",
            result: {
              winnerId,
              margin,
              marginType,
              summary
            }
          });
        }
      }
    }
  },

  undoLastDelivery: async (
    matchId,
    inningsId,
    battingPlayers,
    bowlingPlayers
  ) => {
    if (firestoreDb) {
      const q = query(
        firestoreCollection(firestoreDb, "deliveries"),
        where("inningsId", "==", inningsId),
        orderBy("timestamp", "desc"),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) return;

      const lastDelDoc = snap.docs[0];
      const lastDelivery = lastDelDoc.data();

      const innSnap = await getDoc(firestoreDoc(firestoreDb, "innings", inningsId));
      if (!innSnap.exists()) return;
      const initialInnings = innSnap.data();

      const allDelsSnap = await getDocs(
        query(
          firestoreCollection(firestoreDb, "deliveries"),
          where("inningsId", "==", inningsId),
          orderBy("timestamp", "asc")
        )
      );

      const freshInnings = {
        id: initialInnings.id,
        matchId: initialInnings.matchId,
        inningsNo: initialInnings.inningsNo,
        battingTeamId: initialInnings.battingTeamId,
        bowlingTeamId: initialInnings.bowlingTeamId,
        totalRuns: 0,
        totalWickets: 0,
        overs: 0,
        balls: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        target: initialInnings.target,
        battingCard: [],
        bowlingCard: [],
        currentStrikerId: null,
        currentNonStrikerId: null,
        currentBowlerId: null
      };

      const docsToReplay = allDelsSnap.docs.filter((d) => d.id !== lastDelDoc.id);
      
      let tempInnings = freshInnings;
      for (const doc of docsToReplay) {
        const delData = doc.data();
        const { updatedInnings } = processDelivery(tempInnings, delData, battingPlayers, bowlingPlayers);
        tempInnings = updatedInnings;
      }

      if (docsToReplay.length > 0) {
        const lastReplayedDel = docsToReplay[docsToReplay.length - 1].data();
        tempInnings.currentStrikerId = lastDelivery.strikerId;
        tempInnings.currentNonStrikerId = lastDelivery.nonStrikerId;
        tempInnings.currentBowlerId = lastDelivery.bowlerId;
      } else {
        tempInnings.currentStrikerId = null;
        tempInnings.currentNonStrikerId = null;
        tempInnings.currentBowlerId = null;
      }

      const batch = writeBatch(firestoreDb);
      batch.delete(lastDelDoc.ref);
      batch.set(firestoreDoc(firestoreDb, "innings", inningsId), tempInnings);
      
      const matchRef = firestoreDoc(firestoreDb, "matches", matchId);
      batch.update(matchRef, {
        status: "live",
        result: null
      });

      await batch.commit();
      await dbService.triggerNRRRecalculation();
    } else {
      const lastDelivery = mockDb.deleteLastDelivery(matchId, inningsId);
      if (!lastDelivery) return;

      const inningsList = mockDb.getInnings(matchId);
      const currentInnings = inningsList.find((i) => i.id === inningsId);

      const allDeliveries = mockDb.getDeliveries(matchId).filter((d) => d.inningsId === inningsId);
      
      const freshInnings = {
        id: currentInnings.id,
        matchId: currentInnings.matchId,
        inningsNo: currentInnings.inningsNo,
        battingTeamId: currentInnings.battingTeamId,
        bowlingTeamId: currentInnings.bowlingTeamId,
        totalRuns: 0,
        totalWickets: 0,
        overs: 0,
        balls: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        target: currentInnings.target,
        battingCard: [],
        bowlingCard: [],
        currentStrikerId: lastDelivery.strikerId,
        currentNonStrikerId: lastDelivery.nonStrikerId,
        currentBowlerId: lastDelivery.bowlerId
      };

      let tempInnings = freshInnings;
      for (const del of allDeliveries) {
        const { updatedInnings } = processDelivery(tempInnings, del, battingPlayers, bowlingPlayers);
        tempInnings = updatedInnings;
      }

      tempInnings.currentStrikerId = lastDelivery.strikerId;
      tempInnings.currentNonStrikerId = lastDelivery.nonStrikerId;
      tempInnings.currentBowlerId = lastDelivery.bowlerId;

      mockDb.setInnings(tempInnings);
      mockDb.updateMatch(matchId, {
        status: "live",
        result: null
      });
    }
  },

  triggerNRRRecalculation: async () => {
    if (!firestoreDb) {
      mockDb.recalculateStandings();
      return;
    }

    try {
      const teamsSnap = await getDocs(firestoreCollection(firestoreDb, "teams"));
      const matchesSnap = await getDocs(
        query(
          firestoreCollection(firestoreDb, "matches"),
          where("stage", "==", "group"),
          where("status", "==", "completed")
        )
      );

      const teams = [];
      teamsSnap.forEach((doc) => teams.push({ id: doc.id, ...doc.data() }));

      const completedMatches = [];
      matchesSnap.forEach((doc) => completedMatches.push({ id: doc.id, ...doc.data() }));

      const inningsSnap = await getDocs(firestoreCollection(firestoreDb, "innings"));
      const innings = [];
      inningsSnap.forEach((doc) => innings.push({ id: doc.id, ...doc.data() }));

      const standingsMap = {};
      teams.forEach((t) => {
        standingsMap[t.id] = {
          teamId: t.id,
          teamName: t.name,
          shortName: t.shortName,
          played: 0,
          won: 0,
          lost: 0,
          tied: 0,
          points: 0,
          runsFor: 0,
          oversFor: 0,
          runsAgainst: 0,
          oversAgainst: 0,
          nrr: 0,
        };
      });

      completedMatches.forEach((m) => {
        if (!m.result || !m.teamAId || !m.teamBId) return;

        const teamA = standingsMap[m.teamAId];
        const teamB = standingsMap[m.teamBId];

        if (!teamA || !teamB) return;

        teamA.played += 1;
        teamB.played += 1;

        if (m.result.winnerId === "tie") {
          teamA.tied += 1;
          teamB.tied += 1;
          teamA.points += 1;
          teamB.points += 1;
        } else if (m.result.winnerId === m.teamAId) {
          teamA.won += 1;
          teamA.points += 2;
          teamB.lost += 1;
        } else if (m.result.winnerId === m.teamBId) {
          teamB.won += 1;
          teamB.points += 2;
          teamA.lost += 1;
        }

        const matchInnings = innings.filter((i) => i.matchId === m.id);
        const inn1 = matchInnings.find((i) => i.inningsNo === 1);
        const inn2 = matchInnings.find((i) => i.inningsNo === 2);

        if (inn1 && inn2) {
          const bat1 = standingsMap[inn1.battingTeamId];
          const bowl1 = standingsMap[inn1.bowlingTeamId];
          const bat2 = standingsMap[inn2.battingTeamId];
          const bowl2 = standingsMap[inn2.bowlingTeamId];

          if (bat1 && bowl1 && bat2 && bowl2) {
            bat1.runsFor += inn1.totalRuns;
            bat2.runsFor += inn2.totalRuns;

            bowl1.runsAgainst += inn1.totalRuns;
            bowl2.runsAgainst += inn2.totalRuns;

            const ballsFaced1 = inn1.totalWickets === 10 ? 120 : inn1.balls;
            const ballsFaced2 = inn2.totalWickets === 10 ? 120 : inn2.balls;

            bat1.oversFor += ballsFaced1;
            bat2.oversFor += ballsFaced2;

            bowl1.oversAgainst += ballsFaced1;
            bowl2.oversAgainst += ballsFaced2;
          }
        }
      });

      const batch = writeBatch(firestoreDb);
      
      const standingsList = Object.values(standingsMap).map((s) => {
        let nrrVal = 0;
        if (s.played > 0) {
          const oversFaced = s.oversFor / 6;
          const oversBowled = s.oversAgainst / 6;
          const runRateFor = oversFaced > 0 ? s.runsFor / oversFaced : 0;
          const runRateAgainst = oversBowled > 0 ? s.runsAgainst / oversBowled : 0;
          nrrVal = parseFloat((runRateFor - runRateAgainst).toFixed(3));
        }
        
        const finalStanding = {
          ...s,
          nrr: nrrVal
        };

        const docRef = firestoreDoc(firestoreDb, "standings", s.teamId);
        batch.set(docRef, finalStanding);

        return finalStanding;
      });

      await batch.commit();

      const allGroupMatchesQuery = query(firestoreCollection(firestoreDb, "matches"), where("stage", "==", "group"));
      const allGroupMatchesSnap = await getDocs(allGroupMatchesQuery);
      const allGroupMatches = [];
      allGroupMatchesSnap.forEach((doc) => allGroupMatches.push(doc.data()));
      const allGroupCompleted = allGroupMatches.every((m) => m.status === "completed");

      if (allGroupCompleted && standingsList.length >= 4) {
        standingsList.sort((a, b) => {
          if (b.points !== a.points) return b.points - a.points;
          return b.nrr - a.nrr;
        });

        const first = standingsList[0].teamId;
        const second = standingsList[1].teamId;
        const third = standingsList[2].teamId;
        const fourth = standingsList[3].teamId;

        const playSnap = await getDocs(firestoreCollection(firestoreDb, "matches"));
        const playBatch = writeBatch(firestoreDb);
        playSnap.forEach((doc) => {
          const data = doc.data();
          if (data.stage === "semi1") {
            playBatch.update(doc.ref, { teamAId: first, teamBId: fourth });
          } else if (data.stage === "semi2") {
            playBatch.update(doc.ref, { teamAId: second, teamBId: third });
          }
        });
        await playBatch.commit();
      }
    } catch (e) {
      console.error("Failed to trigger NRR calculation in Firestore:", e);
    }
  },

  resetMockData: () => {
    if (!firestoreDb) {
      mockDb.resetData();
    }
  },

  seedFirebaseDatabase: async () => {
    if (!firestoreDb) return;
    console.log("Seeding Firestore Database...");
    
    const teamsList = [
      {
        id: "team_panthers",
        name: "Toronto Panthers",
        shortName: "TRP",
        players: [
          { id: "panthers_1", name: "Fahad Khan", role: "Batsman" },
          { id: "panthers_2", name: "Saad Bin Zafar", role: "All-rounder" },
          { id: "panthers_3", name: "Nicholas Kirton", role: "Batsman" },
          { id: "panthers_4", name: "Kaleem Sana", role: "Bowler" },
          { id: "panthers_5", name: "Ravinderpal Singh", role: "Batsman" },
          { id: "panthers_6", name: "Dilon Heyliger", role: "All-rounder" },
          { id: "panthers_7", name: "Jeremy Gordon", role: "Bowler" },
          { id: "panthers_8", name: "Shreyas Movva", role: "Wicketkeeper" },
          { id: "panthers_9", name: "Harsh Thaker", role: "All-rounder" },
          { id: "panthers_10", name: "Pargat Singh", role: "Batsman" },
          { id: "panthers_11", name: "Junaid Siddiqui", role: "Bowler" },
        ]
      },
      {
        id: "team_renegades",
        name: "Edmonton Renegades",
        shortName: "EDR",
        players: [
          { id: "renegades_1", name: "Navneet Dhaliwal", role: "Batsman" },
          { id: "renegades_2", name: "Rayyan Pathan", role: "Batsman" },
          { id: "renegades_3", name: "Matthew Spoors", role: "All-rounder" },
          { id: "renegades_4", name: "Ammar Khalid", role: "Bowler" },
          { id: "renegades_5", name: "Bhupinder Singh", role: "Batsman" },
          { id: "renegades_6", name: "Varun Sehdev", role: "All-rounder" },
          { id: "renegades_7", name: "Kalyan Soti", role: "Bowler" },
          { id: "renegades_8", name: "Rishiv Joshi", role: "Bowler" },
          { id: "renegades_9", name: "Shemar NG", role: "Wicketkeeper" },
          { id: "renegades_10", name: "Salman Nazar", role: "All-rounder" },
          { id: "renegades_11", name: "Muhammad Kamal", role: "Bowler" },
        ]
      },
      {
        id: "team_stars",
        name: "Toronto Stars",
        shortName: "TRS",
        players: [
          { id: "stars_1", name: "Ruvindu Gunasekera", role: "Batsman" },
          { id: "stars_2", name: "Cecil Pervez", role: "Bowler" },
          { id: "stars_3", name: "Hiral Patel", role: "All-rounder" },
          { id: "stars_4", name: "Hamza Tariq", role: "Wicketkeeper" },
          { id: "stars_5", name: "Armaan Kapoor", role: "Batsman" },
          { id: "stars_6", name: "Kanwar Mann", role: "All-rounder" },
          { id: "stars_7", name: "Varun Arora", role: "Bowler" },
          { id: "stars_8", name: "Sukhdeep Brar", role: "Batsman" },
          { id: "stars_9", name: "Gurpal Sidhu", role: "Bowler" },
          { id: "stars_10", name: "Riazuddin Ahmed", role: "All-rounder" },
          { id: "stars_11", name: "Jasmeet Singh", role: "Bowler" },
        ]
      },
      {
        id: "team_legends",
        name: "Guelph Legends",
        shortName: "GUL",
        players: [
          { id: "legends_1", name: "Srimantha Wijeyeratne", role: "Wicketkeeper" },
          { id: "legends_2", name: "Ruvindu Gunasekara", role: "Batsman" },
          { id: "legends_3", name: "Raza-ur-Rehman", role: "All-rounder" },
          { id: "legends_4", name: "Salman Nazar", role: "Bowler" },
          { id: "legends_5", name: "Abraash Khan", role: "Batsman" },
          { id: "legends_6", name: "Nikhil Dutta", role: "All-rounder" },
          { id: "legends_7", name: "Cecil Pervez", role: "Bowler" },
          { id: "legends_8", name: "Pragathi Kumar", role: "Bowler" },
          { id: "legends_9", name: "Yadwinder Singh", role: "Batsman" },
          { id: "legends_10", name: "Sukhdev Singh", role: "All-rounder" },
          { id: "legends_11", name: "Jaskaransandhu Sandhu", role: "Bowler" },
        ]
      },
      {
        id: "team_icc",
        name: "Ismaili Cricket Club (ICC)",
        shortName: "ICC",
        players: [
          { id: "icc_1", name: "Bilal Khan", role: "Batsman" },
          { id: "icc_2", name: "Ahmed Raza", role: "All-rounder" },
          { id: "icc_3", name: "Alyhan Wazir", role: "Wicketkeeper" },
          { id: "icc_4", name: "Zubair Ahmed", role: "Bowler" },
          { id: "icc_5", name: "Karim Vali", role: "Batsman" },
          { id: "icc_6", name: "Rahim Dharani", role: "All-rounder" },
          { id: "icc_7", name: "Amin Jiwani", role: "Bowler" },
          { id: "icc_8", name: "Salim Charania", role: "Batsman" },
          { id: "icc_9", name: "Nizar Lalani", role: "Bowler" },
          { id: "icc_10", name: "Mansoor Nathani", role: "All-rounder" },
          { id: "icc_11", name: "Feroz Kassam", role: "Bowler" },
        ]
      },
      {
        id: "team_tigers",
        name: "United Tigers",
        shortName: "UNT",
        players: [
          { id: "tigers_1", name: "Monank Patel", role: "Wicketkeeper" },
          { id: "tigers_2", name: "Aaron Jones", role: "Batsman" },
          { id: "tigers_3", name: "Steven Taylor", role: "All-rounder" },
          { id: "tigers_4", name: "Corey Anderson", role: "All-rounder" },
          { id: "tigers_5", name: "Saurabh Netravalkar", role: "Bowler" },
          { id: "tigers_6", name: "Harmeet Singh", role: "All-rounder" },
          { id: "tigers_7", name: "Ali Khan", role: "Bowler" },
          { id: "tigers_8", name: "Nosthush Kenjige", role: "Bowler" },
          { id: "tigers_9", name: "Milind Kumar", role: "Batsman" },
          { id: "tigers_10", name: "Shayan Jahangir", role: "Batsman" },
          { id: "tigers_11", name: "Jasdeep Singh", role: "Bowler" },
        ]
      }
    ];

    const schedule = [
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
    ];

    const batch = writeBatch(firestoreDb);

    teamsList.forEach((t) => {
      batch.set(firestoreDoc(firestoreDb, "teams", t.id), t);
      
      const standing = {
        teamId: t.id,
        teamName: t.name,
        shortName: t.shortName,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        points: 0,
        runsFor: 0,
        oversFor: 0,
        runsAgainst: 0,
        oversAgainst: 0,
        nrr: 0.00,
      };
      batch.set(firestoreDoc(firestoreDb, "standings", t.id), standing);
    });

    schedule.forEach((s) => {
      const teamA = teamsList.find((t) => t.name === s.teamA);
      const teamB = teamsList.find((t) => t.name === s.teamB);

      const m = {
        id: `match_${s.matchNo}`,
        matchNo: s.matchNo,
        stage: s.stage,
        ground: s.ground,
        day: s.day,
        date: s.date,
        start: s.start,
        end: s.end,
        teamAId: teamA ? teamA.id : s.teamA,
        teamBId: teamB ? teamB.id : s.teamB,
        status: "scheduled",
        isLive: false,
        result: null,
      };
      batch.set(firestoreDoc(firestoreDb, "matches", m.id), m);
    });

    await batch.commit();
    console.log("Firestore seeding completed.");
  }
};
