import type {Formation,Tactics,TacticsEnd,Team} from './types.js';

export function tacticsStart(team:Team,tell:Formation,swapCost:number):Tactics{
    const lead=team.players[0]!,vanguard=team.players[1]!;
    const command=Math.round(lead.reason*4+lead.recall*2+team.power*3);
    const charge=Math.round(vanguard.speed*22+vanguard.code*2+team.power*3);
    return {cup:'tactics',tell,swapCost,command,charge,home:1,away:1};
}
export function tacticsOption(b:Tactics,move:TacticsEnd['move']){
    // The returned preview can depend on the tell and the exposed price,
    // never the concealed plan or the arena RNG.
    const power=move==='bait'?b.charge+10:move==='fort'?b.command+10:
        Math.round((b.command+b.charge)/2)+b.swapCost*4+5;
    return {power,against:move==='bait'?'armor' as const:move==='fort'?'riders' as const:'swap' as const};
}
export function tacticsEnd(b:Tactics,move:TacticsEnd['move'],secret:number):TacticsEnd{
    const swapped=secret%100<([0,65,35,12][b.swapCost]??0);
    const formation=!swapped?b.tell:b.tell==='armor'?'riders':'armor';
    const opt=tacticsOption(b,move);
    const read=opt.against==='swap'?swapped:opt.against===formation;
    // A switch ties up command points and exposes the enemy banner.
    // Slower plans need to chase a new formation. The reverse-order
    // charge instead hits the gate during the handover.
    const guard=48-(swapped?4*b.swapCost:0)+(swapped&&move!=='switch'?14:0);
    const destroyed=read&&opt.power>=guard;
    return {cup:'tactics',move,formation,swapped,read,power:opt.power,guard,
        home:read?1:0,away:destroyed?0:1};
}
