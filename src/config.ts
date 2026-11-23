export const SAVE_KEY = "save-the-girl-progress-v1";

export const GAME_TAUNT = "ghee kkhatam ho gya kyya?";
export const BULLET_MISS_MODE: "retry" | "restart_game" = "retry";

export const LOCKS = [
  { name: "The Ashen Gate", game: "Runner", icon: "🏃" },
  { name: "The Memory Seal", game: "Memory Flip", icon: "🃏" },
  { name: "The Riddle Seal", game: "Hell Riddles", icon: "🧩" },
  { name: "The Demon Lord", game: "Boss Fight", icon: "👹" },
] as const;

export const GIRL_LINES = [
  "Shabaash! Bas teen aur!",
  "Tum kar sakte ho, aage badho!",
  "Bas ek aur, main intezaar kar rahi hoon!",
] as const;

export const RUNNER_CONFIG = {
  targetMeters: 1000,
  tickMs: 48,
  startSpeed: 25,
  speedGainEveryMeters: 150,
  speedGain: 2.4,
  spawnEveryMs: 1500,
  obstacleStartMeters: 88,
  laneChangeCooldownMs: 100,
  fireballChance: 0.36,
  collisionDistance: 9,
} as const;

export const MEMORY_STAGES = [
  { matchSize: 2, iconCount: 12, label: "PAIRS" },
  { matchSize: 3, iconCount: 8, label: "TRIPLETS" },
  { matchSize: 4, iconCount: 6, label: "QUADS" },
] as const;
export const MEMORY_CONFIG = { mismatchRevealMs: 800, matchPauseMs: 500 } as const;

export const MEMORY_ICONS = [
  { icon: "🔥", label: "HELLFIRE" },
  { icon: "💀", label: "DEMON SKULL" },
  { icon: "🗝️", label: "SKELETON KEY" },
  { icon: "⛓️", label: "IRON CHAINS" },
  { icon: "🗡️", label: "CURSED DAGGER" },
  { icon: "😈", label: "HORNED BEAST" },
  { icon: "🩸", label: "BLOOD DROP" },
  { icon: "🕯️", label: "RITUAL CANDLE" },
  { icon: "🐍", label: "HELL SERPENT" },
  { icon: "🦇", label: "CAVE BAT" },
  { icon: "👁️", label: "EVIL EYE" },
  { icon: "💔", label: "BROKEN HEART" },
] as const;

export const RIDDLE_COUNT = 3;
export const RIDDLE_CONFIG = { wrongAnswerPauseMs: 650 } as const;
export const RIDDLES = [
  { question: "Main bina pair ke daudta, bina muh ke dahadta. Kaun?", choices: ["Aag", "Dhuaan", "Andhera", "Paani"], answer: 0 },
  { question: "Jitna mujhe kaato, utna hi main bada hota jaaun. Kya hoon?", choices: ["Jungle", "Gaddha", "Rassi", "Raasta"], answer: 1 },
  { question: "Hell ka woh kaunsa darwaza hai jo bina chaabi khulta hai?", choices: ["Tijori", "Dimaag", "Joota", "Fridge"], answer: 1 },
  { question: "Mere daant hain par main khaata nahi. Demon ke paas zaroor hota hoon. Kya?", choices: ["Kanghi", "Talwaar", "Zanjeer", "Taala"], answer: 0 },
  { question: "Aisi cheez jo jitni jalti hai, utni hi roshni deti hai?", choices: ["Torch", "Mombatti", "Suraj", "Jugaad"], answer: 1 },
  { question: "Mujhe todoge toh awaaz nahi, par dil zaroor tootega. Main kaun?", choices: ["Pathar", "Vaada", "Khidki", "Biscuit"], answer: 1 },
  { question: "Ek demon ko sabse zyada kis cheez se darr lagta hai?", choices: ["Mirror", "Nahana", "Dono", "Bijli ka bill"], answer: 2 },
  { question: "Kaali raat mein sabse pehle kaun dikhta hai?", choices: ["Andhera", "Taare", "Darr", "Wi-Fi"], answer: 0 },
  { question: "Mere paas keys hain, par tala nahi khol sakta. Kya hoon?", choices: ["Piano", "Demon", "Guard", "Pocket"], answer: 0 },
  { question: "Aag mein paida, paani mein khatam. Main kaun?", choices: ["Raakh", "Machhli", "Ice", "Dhuan"], answer: 0 },
  { question: "Hell ka sabse thanda kona kaunsa hai?", choices: ["Fridge", "Demon ka dil", "North Pole", "Chhat"], answer: 1 },
  { question: "Kaun sa monster subah uthkar sabse pehle kya karta hai?", choices: ["Darta hai", "Daat saaf", "Good morning", "Alarm ko maarta"], answer: 3 },
  { question: "Jitna zyada baanto, utni zyada badhti hai. Kya?", choices: ["Aag", "Dosti", "Riddle", "Afwaah"], answer: 1 },
  { question: "Na pankh, na pair, phir bhi aasman mein udta hoon. Main?", choices: ["Patang", "Dhuaan", "Demon", "Sapna"], answer: 1 },
  { question: "Mujhe pakad nahi sakte, par main tumhara peecha karta hoon. Kaun?", choices: ["Saaya", "Darr", "Dono", "Teacher"], answer: 2 },
  { question: "Hell mein sabse lambi line kis cheez ki hoti hai?", choices: ["Saza", "Demon ki salary", "Chai", "Exit gate"], answer: 3 },
  { question: "Bina haath ke taali bajata hai, bina muh ke gaata hai. Kya?", choices: ["Hawa", "Radio", "Bhoot", "Dhol"], answer: 0 },
  { question: "Ek pair par khada, sir pe topi, andhere mein kaam kare. Kaun?", choices: ["Jinn", "Streetlight", "Mombatti", "Guard"], answer: 2 },
  { question: "Mere bina raat adhuri, par main khud kabhi sota nahi. Kya?", choices: ["Chaand", "Chowkidar", "Nightmare", "Chai"], answer: 0 },
  { question: "Demon ka favourite subject kya hoga?", choices: ["Maths", "History", "Hell-ography", "PT"], answer: 2 },
  { question: "Jab main zinda hoon toh bolta nahi, marne par awaaz karta hoon. Kya?", choices: ["Ghanti", "Patakha", "Echo", "Dhol"], answer: 1 },
  { question: "Kaun si cheez girti hai par kabhi chot nahi lagti?", choices: ["Raat", "Baarish", "Demon", "Mood"], answer: 0 },
  { question: "Hell ka sabse popular dance move kaunsa hai?", choices: ["Moonwalk", "Fire-step", "Bhangra", "Demon ka loading"], answer: 1 },
  { question: "Main hamesha aage badhta hoon, kabhi peeche nahi aata. Kaun?", choices: ["Samay", "Demon", "Train", "Line"], answer: 0 },
] as const;

export const BULLET_CONFIG = {
  tickMs: 24,
  heartbeatMs: 660,
  speedByLock: [0.0014, 0.002, 0.0027, 0.0035],
  hitWindowByLock: [11, 9, 8, 7],
  movingTargetFromLock: 2,
  targetWobble: 7,
  retryMessageMs: 1500,
} as const;