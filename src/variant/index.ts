/**
 * THE ONE PLACE a variant plugs in. Everything else reads the active variant from here.
 * See VARIANT_GUIDE.md.
 */
import { jokerHoldem } from './joker-holdem';
import type { Variant } from './types';

export const VARIANT: Variant = jokerHoldem;

export type { Variant } from './types';
