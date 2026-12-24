/** The rules of the lockout task, without any 3D. */
export type LotoStep = 'power' | 'lock' | 'test' | 'mistake' | 'done';
export type LotoAction = 'pull-lever' | 'place-lock' | 'press-start' | 'restart';

export interface LotoState {
  step: LotoStep;
  /** The machine turns exactly while this is true. */
  powered: boolean;
  locked: boolean;
}

export const LOTO_START: LotoState = { step: 'power', powered: true, locked: false };

export function lotoNext(state: LotoState, action: LotoAction): LotoState {
  const { step } = state;
  if (action === 'restart') return LOTO_START;
  if (action === 'pull-lever' && state.powered) return { step: 'lock', powered: false, locked: false };
  if (action === 'place-lock' && step === 'lock') return { step: 'test', powered: false, locked: true };
  if (action === 'press-start' && step === 'lock') return { step: 'mistake', powered: true, locked: false };
  if (action === 'press-start' && step === 'test') return { step: 'done', powered: false, locked: true };
  return state;
}
