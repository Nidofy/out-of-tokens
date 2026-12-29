import type {Cup,Move,Replay,Side,Trial,Injury,Formation} from './types.js';

export interface ArenaClashFrame {
    readonly atMs:number;
    readonly cup:Cup;
    readonly kind:'opening'|'clash'|'tactic'|'armorBreak'|'finish';
    readonly home:number;
    readonly away:number;
    readonly homeDelta:number;
    readonly awayDelta:number;
    readonly move?:Move;
    readonly stage?:1|2;
    readonly dealt?:number;
    readonly hit?:number;
    readonly friendly?:number;
    readonly span?:number;
    readonly trial?:Readonly<Trial>;
    readonly hazards?:readonly Readonly<Injury>[];
    readonly formation?:Formation;
    readonly swapped?:boolean;
    readonly read?:boolean;
    readonly power?:number;
    readonly guard?:number;
    readonly rank?:number;
    readonly points?:readonly number[];
    readonly table?:number;
    readonly opponent?:number;
    readonly won?:boolean;
    readonly draw?:boolean;
}

type Score=Pick<ArenaClashFrame,'home'|'away'>;
type Beat=Score&Partial<Omit<ArenaClashFrame,'atMs'|'cup'|'homeDelta'|'awayDelta'>>;
function spans(trials:Trial[],from:number,score:Score){
    const result:Beat[]=[];
    let {home,away}=score;
    for(let i=from;i<trials.length;i++){
        home+=trials[i]!.points;
        away+=trials[i]!.rivalPoints;
        result.push({home,away,span:i+1,trial:{...trials[i]!}});
    }
    return result;
}

// Stamps are local to each lane. A short lane finishes before the other lanes.
function race(sides:Side[],start?:Side[]):Beat[]{
    const offsets=sides.map((_,i)=>start?.[i]?.trail.length??0);
    const points=sides.map((_,i)=>start?.[i]?.claims.length??0);
    const steps=Math.max(...sides.map((side,i)=>side.trail.length-offsets[i]!));
    const result:Beat[]=[];
    for(let tick=1;tick<=steps;tick++){
        for(const [i,side] of sides.entries()){
            let n=points[i]!;
            while(n<side.stamps.length&&side.stamps[n]!<=offsets[i]!+tick)n++;
            points[i]=n;
        }
        result.push({home:points[0]!,away:Math.max(...points.slice(1)),points:[...points]});
    }
    return result;
}

/** Playback only. No simulation, interpolation, hidden moves or new damage rolls. */
export function arenaClashFrames(replay:Replay):ArenaClashFrame[]{
    const b=replay.match.board,e=replay.end;
    if(b.cup!==e.cup)throw Error('INVALID_ARENA_REPLAY');
    let initial:Beat={home:0,away:0},before:Beat[]=[],after:Beat[]=[];
    if(b.cup==='bridge'&&e.cup==='bridge'){
        before=spans(b.trials,0,initial);
        after=spans(e.trials,b.trials.length,b);
    }else if(b.cup==='tron'&&e.cup==='tron'){
        before=race(b.sides);
        after=race(e.sides,b.sides);
    }else if(b.cup==='boss'&&e.cup==='boss'){
        initial={home:b.life,away:b.away+b.damage,stage:1};
        before=[{home:b.home,away:b.away,stage:1,hit:b.life-b.home,dealt:b.damage,friendly:0,hazards:b.hazards.map(h=>({...h}))}];
        let previous=before[0]!;
        for(const beat of e.beats){
            if(beat.stage!==previous.stage){
                // A phase reset is a distinct beat. It cannot erase the zero-HP strike.
                after.push({kind:'armorBreak',stage:beat.stage,home:previous.home,away:beat.away+beat.dealt});
            }
            after.push({...beat});
            previous=beat;
        }
    }else if(b.cup==='soccer'&&e.cup==='soccer'){
        before=[{home:b.home,away:b.away,table:b.table,opponent:b.opponent}];
        for(let i=1;i<=e.goals;i++)after.push({home:b.home+i,away:b.away});
        for(let i=1;i<=e.conceded;i++)after.push({home:e.home,away:b.away+i});
    }else if(b.cup==='tactics'&&e.cup==='tactics'){
        initial={home:b.home,away:b.away};
        after.push({home:e.home,away:e.away,formation:e.formation,swapped:e.swapped,
            read:e.read,power:e.power,guard:e.guard});
    }
    const frames:ArenaClashFrame[]=[];
    function push(atMs:number,kind:ArenaClashFrame['kind'],beat:Beat){
        const last=frames.at(-1)??beat;
        frames.push({atMs,kind,cup:b.cup,...beat,homeDelta:beat.home-last.home,awayDelta:beat.away-last.away});
    }
    function sequence(beats:Beat[],start:number,stop:number){
        beats.forEach((beat,i)=>push(start+Math.round(i*(stop-start)/Math.max(1,beats.length-1)),'clash',beat));
    }
    push(0,'opening',initial);
    sequence(before.length?before:[initial],800,1850);
    push(2000,'tactic',{home:b.home,away:b.away,move:e.move,...(b.cup==='boss'?{stage:1 as const}:{})});
    sequence(after.length?after:[{home:e.home,away:e.away}],2250,3400);
    push(4600,'finish',{home:e.home,away:e.away,won:replay.won,draw:replay.draw,
        ...(e.cup==='boss'?{stage:e.stage}:{}),...(e.cup==='tron'?{rank:e.rank}:{}),...(e.cup==='soccer'?{table:e.table,opponent:e.opponent}:{})});
    return frames;
}
