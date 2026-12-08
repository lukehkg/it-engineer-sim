export interface ScoreRow { name: string; totalSec: number; at: number }

/** merge server rows with this-browser's local rows (server disk resets on rebuild) */
export function mergeScores(serverRows: ScoreRow[]): ScoreRow[] {
  let local: ScoreRow[] = [];
  try {
    local = JSON.parse(localStorage.getItem('it-sim-my-scores') ?? '[]') as ScoreRow[];
  } catch { local = []; }
  const seenAt = new Set(serverRows.map((r) => r.at));
  for (const row of local) {
    if (!seenAt.has(row.at)) serverRows.push(row);
  }
  return serverRows
    .filter((r) => r && typeof r.totalSec === 'number' && typeof r.name === 'string')
    .sort((a, b) => a.totalSec - b.totalSec)
    .slice(0, 10);
}

/** remember every submitted run on this browser too */
export function rememberLocalScore(row: ScoreRow): void {
  let local: ScoreRow[] = [];
  try {
    local = JSON.parse(localStorage.getItem('it-sim-my-scores') ?? '[]') as ScoreRow[];
  } catch { local = []; }
  local.push(row);
  localStorage.setItem('it-sim-my-scores', JSON.stringify(local.slice(-100)));
}
