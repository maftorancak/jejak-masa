import { DEFAULT_ECHO_RULES } from '../engine/echoEngine.ts';
import { ECHO_RULES_CATALOG } from '../data/index.ts';

/** Bawaan engine + echoes.json; aturan katalog dengan id/pemicu yang sudah ada dilewati. */
export const ALL_ECHO_RULES = [
  ...DEFAULT_ECHO_RULES,
  ...ECHO_RULES_CATALOG.filter(
    (r) => !DEFAULT_ECHO_RULES.some((d) => d.id === r.id || d.triggerFlagKey === r.triggerFlagKey),
  ),
];
