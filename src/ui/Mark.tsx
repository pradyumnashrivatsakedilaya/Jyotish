/** Shape carries the meaning, colour only repeats it. The text beside a mark always says the same. */
import { type Concern, type Result, resultOf } from '../rules/verdict.ts';

/** A filled kumkum drop fails the match, an outlined one asks for care, a leaf is fine, a ring is only a note. */
export type MarkKind = 'flag' | 'care' | 'good' | 'plain';

export const RESULT_MARK: Record<Result, MarkKind> = { fail: 'flag', care: 'care', pass: 'good' };

/** For something that was found. If an exception cancels it, it is only a note. */
export const markOf = (concern: Concern): MarkKind => (concern.state === 'cancelled' ? 'plain' : RESULT_MARK[resultOf(concern)]);

export const Mark = ({ kind }: { kind: MarkKind }) => <span class={`mark ${kind}`} aria-hidden="true" />;
