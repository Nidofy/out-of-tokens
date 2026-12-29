import {candidates,activeJob} from './job-directory.js';
import type { Actor, Balance, Content, State, Version } from './model.js';
export const defaults: Balance = { startingCash: 5000, debt: 8000, debtSlot: 56, weekly: 2300, dailyQuota: 300, upgradedQuota: 600, localCapacity: 120, loanLimit: 5000, interest: 0.05, eventChance: 0.25, rewardScale: 1, crisisLength: 12, bankruptcyFloor: -20000 };
export const balance = (c: Content) => c.balance ?? defaults;
export const round = (n: number) => Math.round(n * 100) / 100;
export function liquidCash(s:State){
    let advances=0;
    for(const j of candidates(s))if(activeJob(j))advances+=j.advance;
    return round(s.cash-s.loan-advances);
}
export const moodFactor = (mood: number) => Math.min(1, .1 + .9 * Math.max(0, mood) / 40);
// A free evening followed by sleep can restore one shift's mood cost up to
// normal productivity. Evening attendance leaves only the usual sleep gain.
export function moodAfterSleep(mood: number, eveningWorked: boolean): number {
    const basic = Math.min(100, mood + 3);
    return eveningWorked ? basic : Math.max(basic, Math.min(40, mood + 10));
}
export const fatigueFactor = (a: Actor, slot: number) => slot % 4 === 0 && a.lastOvertimeSlot !== undefined && slot - a.lastOvertimeSlot <= 2 ? .8 : 1;
// A tired morning replaces the personal rhythm. Multiplying both would create
// unintended 0.96 and 0.64 tiers for peak and trough characters respectively.
export function shiftRhythm(a: Actor, v: Version, slot: number): number {
    const fatigue = fatigueFactor(a, slot);
    return fatigue < 1 ? fatigue : v.rhythm[slot % 4] ?? 1;
}
// The first two chapters have no city revenue buffer. Give ordinary M7
// studios one additional day of continuous negative liquidity per strike.
// A new deficit after full recovery is still a separate crisis.
export const earlyRelief=(s:State,c:Content)=>!!c.campaign?.origins&&!!s.campaign?.career&&
    !s.campaign.career.iron&&s.campaign.chapter<=1;
export const crisisWindow=(s:State,c:Content)=>balance(c).crisisLength+(earlyRelief(s,c)?4:0);

// Covering each third of the actual hole buys another day, once a week.
// Compare integer cents so the last cent never changes tiers by rounding.
export function graceLength(s:State,c:Content,amount:number,liquid:number){
    if(!earlyRelief(s,c)||liquid>=0)return 12;
    const gap=Math.max(1,-Math.round(liquid*100));
    return 12+4*Math.min(3,Math.floor(300*amount/gap));
}
export function crisis(s: State, c: Content) {
    const b = balance(c);
    s.crises = s.crises.filter(n => s.absoluteSlot - n < 112);
    // Advances are liabilities until a milestone is accepted: borrowing customer money cannot erase a crisis.
    const liquid = liquidCash(s);
    if (liquid < 0) {
        if ((s.crisisSince === null || s.absoluteSlot - s.crisisSince >= crisisWindow(s,c)) && s.absoluteSlot >= (s.loanGraceUntil ?? 0)) {
            s.crisisSince = s.absoluteSlot;
            s.crises.push(s.absoluteSlot);
            if (s.crises.length === 2)
                s.reputation = Math.floor(s.reputation * 0.8);
        }
        if (s.cash < b.bankruptcyFloor || s.crises.length >= 3)
            s.bankrupt = true;
    }
    else
        s.crisisSince = null;
    s.peakReputation = Math.max(s.peakReputation, s.reputation);
}
