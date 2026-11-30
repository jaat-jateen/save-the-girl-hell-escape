export const SAVE_KEY = "save-the-girl-progress-v1";

export const GAME_TAUNT = "Ghee Khatam!";
export const GAME_TAUNT_SUB = "(Aaukaat nhi hai toh aate kyu ho ?)";
export const BULLET_MISS_MODE: "retry" | "restart_game" = "retry";

export const LOCKS = [
  { name: "The Ashen Maze", game: "Hell Maze", icon: "🧭" },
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
  laneCount: 3,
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
  hazardWarningMeters: 30,
  updateEveryTicks: 2,
  jumpDurationMs: 820,
  slideDurationMs: 760,
  dashDurationMs: 1250,
  shieldBlocks: 1,
  orbChance: 0.18,
  shieldChance: 0.06,
  spikeChance: 0.22,
  bladeChance: 0.22,
} as const;

export const MAZE_CONFIG = {
  totalCuts: 8,
  lives: 3,
  timeLimitSec: 75,
  visibilityRadius: 2,
  winPauseMs: 550,
  failPauseMs: 550,
  layout: [
    "#############",
    "#....4..###E#",
    "#.###.#.###.#",
    "#3.T#T#5.T#.#",
    "#.#####.###.#",
    "#..2.T#.#T.8#",
    "###.###.###.#",
    "###.#T.6..#.#",
    "###.#####.#.#",
    "#S.1.T#T.7..#",
    "#############",
  ],
} as const;

export const MEMORY_STAGES = [
  { matchSize: 2, iconCount: 12, label: "PAIRS" },
  { matchSize: 3, iconCount: 8, label: "TRIPLETS" },
  { matchSize: 4, iconCount: 6, label: "QUADS" },
] as const;
export const MEMORY_CONFIG = { mismatchRevealMs: 550, matchPauseMs: 220 } as const;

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
export const RIDDLE_CONFIG = { wrongAnswerPauseMs: 5000 } as const;
export const RIDDLES = [
  { question: "Main bina pair ke daudta, bina muh ke dahadta. Kaun?", choices: ["Aag", "Dhuaan", "Andhera", "Paani"], answer: 0, explanation: "Aag pairon ke bina phailti hai aur laptein dahadti hui dikhti hain—demon ka favourite drama!" },
  { question: "Jitna mujhe kaato, utna hi main bada hota jaaun. Kya hoon?", choices: ["Jungle", "Gaddha", "Rassi", "Raasta"], answer: 1, explanation: "Zameen khodkar gaddhe ko kaatoge toh woh aur gehra aur bada hota jayega." },
  { question: "Hell ka woh kaunsa darwaza hai jo bina chaabi khulta hai?", choices: ["Tijori", "Dimaag", "Joota", "Fridge"], answer: 1, explanation: "Dimaag ka darwaza sochne se khulta hai—chaabi dhoondhte-dhoondhte demon thak jayega." },
  { question: "Mere daant hain par main khaata nahi. Demon ke paas zaroor hota hoon. Kya?", choices: ["Kanghi", "Talwaar", "Zanjeer", "Taala"], answer: 0, explanation: "Kanghi ke daant hote hain, par woh khaana nahi khaati—bas demon ke baal seedhe karti hai." },
  { question: "Aisi cheez jo jitni jalti hai, utni hi roshni deti hai?", choices: ["Torch", "Mombatti", "Suraj", "Jugaad"], answer: 1, explanation: "Mombatti jalte-jalte apni lau se roshni deti hai; uska wax bas dheere-dheere khatam hota hai." },
  { question: "Mujhe todoge toh awaaz nahi, par dil zaroor tootega. Main kaun?", choices: ["Pathar", "Vaada", "Khidki", "Biscuit"], answer: 1, explanation: "Vaada tootne par kaanch jaisi awaaz nahi aati, lekin bharosa aur dil dukhta hai." },
  { question: "Ek demon ko sabse zyada kis cheez se darr lagta hai?", choices: ["Mirror", "Nahana", "Dono", "Bijli ka bill"], answer: 2, explanation: "Aaine mein apna chehra dekhna aur nahaana—demon ke liye dono hi horror hain!" },
  { question: "Kaali raat mein sabse pehle kaun dikhta hai?", choices: ["Andhera", "Taare", "Darr", "Wi-Fi"], answer: 0, explanation: "Raat hote hi pehle andhera chhaata hai; taare uske baad nazar aate hain." },
  { question: "Mere paas keys hain, par tala nahi khol sakta. Kya hoon?", choices: ["Piano", "Demon", "Guard", "Pocket"], answer: 0, explanation: "Piano ki keys sur bajati hain, tala nahi kholti—lockpick banne ka sapna adhura!" },
  { question: "Aag mein paida, paani mein khatam. Main kaun?", choices: ["Raakh", "Machhli", "Ice", "Dhuan"], answer: 0, explanation: "Aag bujhne ke baad raakh bachti hai, aur paani use baha ya bhigo deta hai." },
  { question: "Hell ka sabse thanda kona kaunsa hai?", choices: ["Fridge", "Demon ka dil", "North Pole", "Chhat"], answer: 1, explanation: "Yeh mazaak wali paheli hai: demon ka dil itna thanda hai ki fridge bhi jealous ho jaaye." },
  { question: "Kaun sa monster subah uthkar sabse pehle kya karta hai?", choices: ["Darta hai", "Daat saaf", "Good morning", "Alarm ko maarta"], answer: 3, explanation: "Monster ko subah ka alarm bilkul pasand nahi—pehle alarm ko hi thappad padta hai!" },
  { question: "Jitna zyada baanto, utni zyada badhti hai. Kya?", choices: ["Aag", "Dosti", "Riddle", "Afwaah"], answer: 1, explanation: "Dosti baantne se kam nahi hoti; jitne logon se baanto, utni gehri hoti hai." },
  { question: "Na pankh, na pair, phir bhi aasman mein udta hoon. Main?", choices: ["Patang", "Dhuaan", "Demon", "Sapna"], answer: 1, explanation: "Dhuaan bina pankhon ke garam hawa ke saath upar aasman ki taraf uthta hai." },
  { question: "Mujhe pakad nahi sakte, par main tumhara peecha karta hoon. Kaun?", choices: ["Saaya", "Darr", "Dono", "Teacher"], answer: 2, explanation: "Saaya roshni mein tumhare saath chalta hai, aur darr kabhi-kabhi dimaag ke peeche laga rehta hai." },
  { question: "Hell mein sabse lambi line kis cheez ki hoti hai?", choices: ["Saza", "Demon ki salary", "Chai", "Exit gate"], answer: 3, explanation: "Sab demon se bachkar bhaagna chahte hain, isliye exit gate par lambi line lagti hai." },
  { question: "Bina haath ke taali bajata hai, bina muh ke gaata hai. Kya?", choices: ["Hawa", "Radio", "Bhoot", "Dhol"], answer: 0, explanation: "Hawa darwaze-patte takrakar taali jaisi awaaz karti aur seeti ki tarah gaati hai." },
  { question: "Ek pair par khada, sir pe topi, andhere mein kaam kare. Kaun?", choices: ["Jinn", "Streetlight", "Mombatti", "Guard"], answer: 2, explanation: "Mombatti ka ek lamba tana pair jaisa, upar lau topi jaisi, aur kaam roshni dena hai." },
  { question: "Mere bina raat adhuri, par main khud kabhi sota nahi. Kya?", choices: ["Chaand", "Chowkidar", "Nightmare", "Chai"], answer: 0, explanation: "Chaand raat ko aasman mein chamakta rehta hai, use sone ki zaroorat nahi." },
  { question: "Demon ka favourite subject kya hoga?", choices: ["Maths", "History", "Hell-ography", "PT"], answer: 2, explanation: "Hell-ography, yani Geography ka hell wala version—demon ki report card mein full marks!" },
  { question: "Jab main zinda hoon toh bolta nahi, marne par awaaz karta hoon. Kya?", choices: ["Ghanti", "Patakha", "Echo", "Dhol"], answer: 1, explanation: "Patakha jalte waqt chup rehta hai aur phootte hi zor ki awaaz karta hai." },
  { question: "Kaun si cheez girti hai par kabhi chot nahi lagti?", choices: ["Raat", "Baarish", "Demon", "Mood"], answer: 0, explanation: "Hum kehte hain 'raat gir gayi', par raat ko chot lagne ka sawaal hi nahi!" },
  { question: "Hell ka sabse popular dance move kaunsa hai?", choices: ["Moonwalk", "Fire-step", "Bhangra", "Demon ka loading"], answer: 1, explanation: "Fire-step mein demon aag ke beech dance karta hai—bas dance floor jalne na paaye!" },
  { question: "Main hamesha aage badhta hoon, kabhi peeche nahi aata. Kaun?", choices: ["Samay", "Demon", "Train", "Line"], answer: 0, explanation: "Samay lagataar aage badhta hai; rewind ka remote abhi tak kisi demon ko nahi mila." },
] as const;

export const BULLET_CONFIG = {
  tickMs: 16,
  heartbeatMs: 660,
  speedByLock: [0.015, 0.019, 0.024, 0.028],
  hitWindowByLock: [2.2, 1.9, 1.6, 1.3],
  movingTargetFromLock: 2,
  targetWobble: 7,
  targetWobblePeriodMs: 520,
  shotResultDelayMs: 300,
  winPauseMs: 1300,
  retryMessageMs: 1500,
} as const;

export const BOSS_CONFIG = {
  totalStones: 30,
  stonesPerElement: 10,
  laneCount: 3,
  runupTickMs: 40,
  runupSpawnMs: 850,
  stoneStartY: 6,
  stoneFallSpeedPerSec: 44,
  catchMinY: 72,
  catchMaxY: 96,
  maxHealth: 100 as number,
  damagePerHit: 20,
  lives: 3 as number,
  minimumStonesToFight: 5,
  postureChangeMs: 1100,
  shieldPostureChance: 0.34,
  teleportPostureChance: 0.29,
  attackEveryMs: 3300,
  projectileWarningMs: 1250,
  elementEffectMs: 1500,
  failPauseMs: 650,
  winPauseMs: 1000,
} as const;