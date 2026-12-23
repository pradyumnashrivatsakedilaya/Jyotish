/** Small sign in front of a finding. The words beside it always say the same. */
export type MarkKind = 'flag' | 'good' | 'plain';
export const Mark = ({ kind }: { kind: MarkKind }) => <span class={`mark ${kind}`} aria-hidden="true" />;
