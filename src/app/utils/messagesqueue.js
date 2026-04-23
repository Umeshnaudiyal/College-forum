/*
================================================
PRODUCTION QUEUE — per-user, rate-limited,
with global inter-user stagger
================================================
*/

const queues = {}; // userId → array of tasks
const running = {}; // userId → boolean
const dailyCount = {}; // userId → { date, count }

// Global inter-user send tracker — prevents two users sending simultaneously
let lastGlobalSend = 0;
const GLOBAL_GAP_MS = 3000; // min 3s between ANY two sends across all users

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// ─── Daily limit check ────────────────────────────────────────────────────────
const DAILY_LIMIT = 100; // safe ceiling per number per day

export const canSendToday = (userId) => {
  const today = new Date().toISOString().slice(0, 10); // "2024-01-15"
  const record = dailyCount[userId];

  if (!record || record.date !== today) {
    dailyCount[userId] = { date: today, count: 0 };
    return true;
  }

  return record.count < DAILY_LIMIT;
};

const incrementDailyCount = (userId) => {
  const today = new Date().toISOString().slice(0, 10);
  if (!dailyCount[userId] || dailyCount[userId].date !== today) {
    dailyCount[userId] = { date: today, count: 1 };
  } else {
    dailyCount[userId].count++;
  }
};

export const getDailyCount = (userId) => {
  const today = new Date().toISOString().slice(0, 10);
  const record = dailyCount[userId];
  if (!record || record.date !== today) return 0;
  return record.count;
};

// ─── Queue runner ─────────────────────────────────────────────────────────────
const runQueue = async (userId) => {
  if (running[userId]) return;
  running[userId] = true;

  while (queues[userId]?.length > 0) {
    const task = queues[userId].shift();

    // Global stagger — wait if another user just sent
    const now = Date.now();
    const sinceLastGlobal = now - lastGlobalSend;
    if (sinceLastGlobal < GLOBAL_GAP_MS) {
      await sleep(GLOBAL_GAP_MS - sinceLastGlobal + jitter(500, 2000));
    }

    lastGlobalSend = Date.now();
    incrementDailyCount(userId);

    await task();

    // Per-user inter-message delay
    const delay = jitter(5000, 12000);
    console.log(`⏱ Next message for ${userId} in ${delay / 1000}s`);
    await sleep(delay);
  }

  running[userId] = false;
};

// ─── Add to queue ─────────────────────────────────────────────────────────────
export const addToQueue = (userId, task) => {
  if (!queues[userId]) queues[userId] = [];
  queues[userId].push(task);
  runQueue(userId); // starts if not already running
};

export const getQueueLength = (userId) => queues[userId]?.length || 0;

export const clearQueue = (userId) => {
  queues[userId] = [];
  running[userId] = false;
};
