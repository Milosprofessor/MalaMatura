/**
 * Registar zadataka — arhitektonska priprema za Fazu 2 („Zadaci uskoro“).
 * U Fazi 1 nema probnih zadataka za rešavanje; aplikacija pruža čistu mapu
 * oblasti, nivoa i ličnu ček-listu spremnosti.
 */

const registeredPacks = new Map();

export const TASKS_PHASE = {
  currentPhase: 1,
  tasksAvailable: false,
  plannedTasksPerTopic: 5
};

/**
 * Registruje paket zadataka za određenu temu (spremno za Fazu 2).
 * @param {string} topicId - npr. 'brojevi-operacije:basic:1'
 * @param {Array<object>} tasks
 */
export function registerTaskPack(topicId, tasks) {
  if (typeof topicId !== 'string' || !Array.isArray(tasks)) return;
  registeredPacks.set(topicId, tasks);
}

/**
 * Vraća listu zadataka za zadatu temu (u Fazi 1 uvek prazan niz).
 */
export function getTasksForTopic(topicId) {
  return registeredPacks.get(topicId) || [];
}

/**
 * Vraća broj dostupnih zadataka za zadatu oblast.
 */
export function getTaskCountForDomain(domainId) {
  let count = 0;
  for (const [topicId, tasks] of registeredPacks.entries()) {
    if (topicId.startsWith(`${domainId}:`)) {
      count += tasks.length;
    }
  }
  return count;
}

/**
 * Da li je Faza 2 (interaktivni zadaci) aktivna.
 */
export function isTasksPhaseReady() {
  return TASKS_PHASE.tasksAvailable && registeredPacks.size > 0;
}
