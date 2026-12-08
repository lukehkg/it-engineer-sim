export type StepType = 'click' | 'choose';

export interface FixStep {
  /** instruction shown to the player */
  label: string;
  type: StepType;
  /** emoji icon shown big in the mini-game */
  icon: string;
  /** choose-type: option labels */
  options?: string[];
  /** choose-type: correct option index */
  correct?: number;
  /** seconds to complete this step */
  timeLimitSec: number;
}

export interface TicketDef {
  id: string;
  coworker: string;
  /** speech-bubble request */
  request: string;
  /** emoji shown in bubble / queue / mini-game header */
  emoji: string;
  accent: number;
  steps: FixStep[];
  basePoints: number;
}

export interface ActiveTicket {
  def: TicketDef;
  deskIndex: number;
  /** seconds remaining before the coworker rage-quits */
  patience: number;
  patienceMax: number;
  /** true while its mini-game is open (patience paused) */
  frozen: boolean;
  /** name of the bot currently working on it (player fixes open a modal instead) */
  worker?: string | null;
}

export interface MiniGameResult {
  deskIndex: number;
  success: boolean;
  points: number;
  quality: number;
}

/** per-worker (player or bot) fix tally for the "who fixed most" ranking */
export interface WorkerStat {
  name: string;
  fixes: number;
  points: number;
}

/** AI-generated (or fallback) multiple-choice quiz question */
export interface QuizQuestion {
  question: string;
  choices: string[];
  /** index of the correct choice */
  answer: number;
  explain: string;
}



