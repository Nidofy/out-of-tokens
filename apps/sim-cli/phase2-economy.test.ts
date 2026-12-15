import {expect, test} from 'vitest';
import {activityEffects, createInitialState, dispatchCommand, forecastAssignment, getViewModel, liquidCash, previewPeriod} from 'oot-core';
import type {Content, State} from 'oot-core';
import {loadContent, loadFullContent} from 'oot-content';
import {hash, restore, save} from 'oot-persistence';

function apply(s: State, cmd: unknown, c: Content) {
    const r = dispatchCommand(s, cmd, c);
    expect(r.error, JSON.stringify(cmd)).toBeNull();
    return r.state;
}

test.each([0, 1])('the one-day board refreshes all five offers after clarification in slot %i', slot => {
    const c = loadContent(), seed = 1;
    let s = createInitialState(c, seed);
    const job = s.jobs.find(j => j.hidden > 0)!;
    const commands: unknown[] = [];
    const send = (cmd: unknown) => { s = apply(s, cmd, c); commands.push(cmd); };
    if (slot) send({type: 'advance'});
    send({type: 'clarify', job: job.id, character: 'qwen'});
    expect(s.jobs.find(j => j.id === job.id)!.hidden).toBe(job.hidden - 1);
    send({type: 'advance'});
    expect(dispatchCommand(s, {type: 'accept', job: job.id}, c).error).toBeNull();
    while (s.absoluteSlot < 4) send({type: 'advance'});
    expect(s.jobs.filter(j => j.status === 'posted').map(j => j.id)).toEqual(['4-0','4-1','4-2','4-3','4-4']);
    const saved = save(c, seed, commands, s);
    expect(hash(restore(c, saved).state)).toBe(hash(s));
    const before = hash(s);
    const rejected = dispatchCommand(s, {type: 'accept', job: job.id}, c);
    expect(rejected.error).toBe('NOT_POSTED');
    expect(rejected.state).toBe(s);
    expect(rejected.events).toEqual([]);
    expect(hash(s)).toBe(before);
});

test('a campaign attempt retains its full next daylight even when clarification misses', () => {
    const c = loadFullContent();
    const results = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
        let s = createInitialState(c, seed);
        const job = s.jobs.find(j => j.template === 'website')!;
        const r = dispatchCommand(s, {type: 'clarify', job: job.id, character: 'qwen'}, c);
        expect(r.error).toBeNull();
        results.add(r.events[0]!.type);
        s = r.state;
        while (s.absoluteSlot < 8) {
            if (s.absoluteSlot === 4 || s.absoluteSlot === 5)
                expect(dispatchCommand(s, {type: 'accept', job: job.id}, c).error).toBeNull();
            s = apply(s, {type:'advance'}, c);
        }
        expect(s.jobs.find(j => j.id === job.id)!.status).toBe('expired');
    }
    expect(results).toEqual(new Set(['Clarified','ClarificationMiss']));
});

test.each([
    [0, false, 10], [0, true, 3], [31, false, 40], [34, true, 37],
    [38, false, 41], [40, true, 43], [70, false, 73], [99, false, 100]
] as const)('sleep recovery at mood %i, evening shift %s -> %i', (mood, overtime, expected) => {
    const c = loadContent(), s = createInitialState(c);
    s.absoluteSlot = 3;
    const a = s.actors[0]!;
    a.energy = 20;
    a.mood = mood;
    a.load = 5;
    if (overtime) a.lastOvertimeSlot = 2;
    const before = hash(s);
    const next = apply(s, {type:'advance'}, c);
    expect(next.actors[0]).toMatchObject({mood:expected, energy:overtime?50:80, load:0});
    expect(liquidCash(next)).toBe(liquidCash(s));
    expect(hash(s)).toBe(before);
});

test('deep-night activity, crisis and unmet needs stay separate from sleep benefits', () => {
    const c = loadFullContent(), s = createInitialState(c, 2);
    s.absoluteSlot = 3;
    s.cash = -100;
    for (const a of s.actors) a.mood = 20;
    s.actors[0]!.busyUntil = 4;
    s.campaign!.relations[s.actors[1]!.id]!.hunger = 80;
    const next = apply(s, {type:'advance'}, c);
    expect(next.actors.slice(0,3).map(a => a.mood)).toEqual([15,20,25]);
    expect(next.crisisSince).toBe(4);
});

test('attending an evening shift without enough quota still precludes the rest bonus', () => {
    const c = loadContent();
    let s = apply(createInitialState(c), {type:'accept',job:'0-0'}, c);
    s = apply(s, {type:'assign',job:'0-0',team:[{character:'qwen',role:'worker',mode:'cloud'}]}, c);
    s.absoluteSlot = 2;
    s.quota = 0;
    s.actors.find(a=>a.id==='qwen')!.mood = 15;
    s = apply(s, {type:'overtime',character:'qwen'}, c);
    const evening = apply(s, {type:'advance'}, c);
    expect(evening.resources).toEqual([]);
    expect(evening.actors.find(a=>a.id==='qwen')!.mood).toBe(5);
    const morning = apply(evening, {type:'advance'}, c);
    expect(morning.actors.find(a=>a.id==='qwen')!.mood).toBe(8);
});

function writingShift(rhythm: number) {
    const c = loadContent();
    c.events = [];
    const v = c.versions.find(v => v.character==='qwen')!;
    v.rhythm[0] = rhythm;
    const t = c.commissions[0]!;
    c.commissions = [{...t,workload:40,clarity:100,weights:{code:0,write:1,reason:0,create:0,media:0,recall:0}}];
    let s = apply(createInitialState(c), {type:'accept',job:'0-0'}, c);
    s = apply(s, {type:'assign',job:'0-0',team:[{character:'qwen',role:'worker',mode:'cloud'}]}, c);
    return {s,c};
}

test.each([1.2,1,0.8])('the morning after overtime is a trough even with a base rhythm of %s', rhythm => {
    const {s,c} = writingShift(rhythm);
    s.absoluteSlot = 4;
    const q = s.actors.find(a=>a.id==='qwen')!;
    q.lastOvertimeSlot = 2;
    // 10 * .7 writing * 1.1 speed * .8 trough = 6.16 WP at 7 T/WP.
    s.quota = 43.12;
    const before = hash(s);
    const expected = forecastAssignment(s,c,s.jobs[0]!);
    expect(expected.firstSlot.progress).toBe(6.16);
    expect(getViewModel(s,c).jobs[0]!.resourceEstimate.cloud).toBe(43.12);
    expect(previewPeriod(s,c).stops).toEqual([]);
    expect(hash(s)).toBe(before);
    const next = apply(s,{type:'advance'},c);
    expect(next.jobs[0]!.progress).toBe(6.16);
    expect(next.quota).toBe(0);
    expect(getViewModel(next,c).jobs[0]!.resourceEstimate.cloud).toBe(53.9);
    const short = {...s,quota:43.11};
    expect(previewPeriod(short,c).stops).toHaveLength(1);
    expect(apply(short,{type:'advance'},c).resources).toHaveLength(0);
});

test('a scheduled evening shift projects the next trough before the shift is settled', () => {
    const {s,c} = writingShift(1.2);
    s.absoluteSlot = 2;
    s.jobs[0]!.work = 15;
    const scheduled = apply(s,{type:'overtime',character:'qwen'},c);
    // 7.7 this evening + 6.16 next morning needs the afternoon as well.
    expect(forecastAssignment(scheduled,c,scheduled.jobs[0]!).completion).toBe(6);
    let after = scheduled;
    while (after.absoluteSlot<6) after = apply(after,{type:'advance'},c);
    expect(after.jobs[0]!.status).toBe('review');
});

test.each([2, 3])('shift %i books mood once at commitment, including duplicate and replay boundaries', slot => {
    const {c} = writingShift(1.2);
    const commands: unknown[] = [];
    let s = createInitialState(c, 1);
    const send = (cmd: unknown) => {s=apply(s,cmd,c);commands.push(cmd);};
    send({type:'accept',job:'0-0'});
    send({type:'assign',job:'0-0',team:[{character:'qwen',role:'worker',mode:'cloud'}]});
    while (s.absoluteSlot < slot) send({type:'advance'});
    const cmd={type:'overtime' as const,character:'qwen'};
    const mood = () => s.actors.find(a=>a.id==='qwen')!.mood;
    const before = hash(s), charge=slot===2?10:20, expected=mood()-charge;
    expect(activityEffects(s,c,cmd).actors[0]).toMatchObject({joinsOvertime:true,mood:-charge,energy:0});
    expect(hash(s)).toBe(before);
    send(cmd);
    expect(mood()).toBe(expected);
    const committed = hash(s);
    const duplicate = dispatchCommand(s,cmd,c);
    expect(duplicate.error).toBe('ALREADY_OVERTIME');
    expect(duplicate.state).toBe(s);
    expect(hash(s)).toBe(committed);
    s=restore(c,save(c,1,commands,s)).state;
    expect(hash(s)).toBe(committed);
    send({type:'advance'});
    expect(mood()).toBe(expected);
    expect(hash(restore(c,save(c,1,commands,s)).state)).toBe(hash(s));
});

test('the mood used for the work quote is the one actually paid for evening attendance', () => {
    const {s,c} = writingShift(1.2);
    s.absoluteSlot = 2;
    s.actors.find(a=>a.id==='qwen')!.mood = 40;
    const scheduled = apply(s,{type:'overtime',character:'qwen'},c);
    const forecast=forecastAssignment(scheduled,c,scheduled.jobs[0]!);
    expect(forecast.firstSlot.progress).toBe(5.97);
    expect(apply(scheduled,{type:'advance'},c).jobs[0]!.progress).toBe(forecast.firstSlot.progress);
});

test('a pending tip keeps the paid shift and applies the chosen breather after clamping', () => {
    const {s,c} = writingShift(1.2);
    c.events = [loadContent().events.find(e=>e.id==='tip')!];
    c.balance!.eventChance = 1;
    s.absoluteSlot = 2;
    s.actors.find(a=>a.id==='qwen')!.mood = 3;
    const pending = apply(apply(s,{type:'overtime',character:'qwen'},c),{type:'advance'},c);
    expect(pending.pending?.card).toBe('tip');
    expect(pending.actors.find(a=>a.id==='qwen')!.mood).toBe(0);
    const hashBefore=hash(pending);
    const decline=apply(pending,{type:'choose',index:1},c);
    const accept=apply(pending,{type:'choose',index:0},c);
    expect(decline.actors.find(a=>a.id==='qwen')!.mood).toBe(10);
    expect(accept.actors.find(a=>a.id==='qwen')!.mood).toBe(0);
    expect(hash(pending)).toBe(hashBefore);
});
