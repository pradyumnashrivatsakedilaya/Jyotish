import type { DoshaState, ExcuseId } from './parihara.ts';

/** 18 of 36 is the usual pass mark. Raman's readable pages give no figure. */
export const PASS_MARK = 18;
export const GOOD_MARK = 25;
export type Band = 'low' | 'medium' | 'good';
export const bandOf = (total: number): Band =>
  total < PASS_MARK ? 'low' : total < GOOD_MARK ? 'medium' : 'good';

export type ConcernId =
  | 'nadi' | 'bhakoot' | 'gana' | 'rajju' | 'vedha' | 'kujaBride' | 'kujaGroom' | 'dashaSandhi';

export interface Concern {
  id: ConcernId;
  state: DoshaState;
  excuses: ExcuseId[];
}

export interface Verdict {
  band: Band;
  /** Everything that was found, including what the policy softened or cancelled. */
  concerns: Concern[];
  /** True when something still needs to be talked over with an astrologer. What is only softened does. */
  discuss: boolean;
}
