export interface HintRequest {
  level: number;
  /** parts still missing from the board */
  missing: string[];
  /** parts the trainee recently misplaced */
  wrong: string[];
}

export async function getHint(req: HintRequest): Promise<string> {
  try {
    // relative → works on the Node server AND on static hosting (404 → fallback)
    const r = await fetch('api/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json()) as { hint?: string };
    if (j.hint) return j.hint;
    throw new Error('empty hint');
  } catch {
    return 'Re-check the numbered slots — they follow the real install sequence.';
  }
}
