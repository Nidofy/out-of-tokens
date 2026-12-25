import type { Actor, State } from '../model.js';

/** Always pass the slot before the clock advances, including when observing a choice. */
export function restEligible(s:State, actor:Actor, worked:ReadonlySet<string>):boolean {
    return !worked.has(actor.id) && actor.busyUntil <= s.absoluteSlot;
}
