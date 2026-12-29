// League outcome first. Tie-break on the actual standings, score
// differential or remaining hit points. Preserve draws at equal scores.
export function compare(x,y){
    return y.delta-x.delta||y.secondary-x.secondary||y.margin-x.margin;
}
export function placement(replay){
    const e=replay.end;
    const secondary=e.cup==='tron'?-e.rank:e.cup==='soccer'?e.table-e.opponent:e.cup==='boss'?Number(e.first):0;
    return {won:replay.won,draw:replay.draw,delta:replay.delta,secondary,margin:e.cup==='boss'?e.home:e.home-e.away};
}
export function first(arms){
    const sorted=arms.slice().sort(compare);
    return compare(sorted[0],sorted[1])<0?sorted[0].move:null;
}
