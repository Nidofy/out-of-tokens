import type {Soccer,SoccerEnd,Match} from 'oot-core';
import type {GameView} from 'oot-platform';
import {Token} from './look.js';
type Point=[number,number];
const ease=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const between=(a:Point,b:Point,k:number):Point=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
function path(points:Point[],progress:number){
    const index=Math.min(points.length-2,Math.floor(progress*(points.length-1)));
    return between(points[index]!,points[index+1]!,ease(progress*(points.length-1)-index));
}
const position=([x,y]:Point)=>({left:(x/8)+'%',top:(y/4.5)+'%'});
export function Football({board,end,seconds,match,view}:{board:Soccer;end?:SoccerEnd|undefined;seconds:number;match:Match;view:GameView}){
    const meet=board.depth;
    const shoot=end?.move==='wing',wall=end?.move==='wall';
    const progress=Math.max(0,Math.min(1,(seconds-5)/6.75));
    const press=board.shape==='press';
    const goals=end?.goals??0,conceded=end?.conceded??0;
    // Play every scoring drive once before the final freeze. If neither
    // side scored, the replay still shows the save or the failed pass.
    const count=Math.max(1,goals+conceded);
    const drive=Math.min(count-1,Math.floor(progress*count));
    const phase=progress*count-drive;
    const attacking=progress>0;
    const goal=drive<goals;
    const receives=conceded>0&&!goal;
    const defended=wall&&progress>.5;
    const x=622-meet*3;
    const time=seconds<4?seconds:0;
    const wide:Point[]=[[263,295],[350,275],[509,113],[651,100],[703,164],[768,224]];
    const pair:Point[]=[[263,295],[389,147],[474,270],[571,146],[638,241],[765,226]];
    const save:Point[]=[[540,140],[452,185],[268,246],[125,264],[215,362]];
    const counter:Point[]=[[263,295],[527,172],[571,223],[451,243],[225,174],[31,223]];
    const route=wall?save:receives?counter:shoot?wide:pair;
    const attempt:Point[]=drive%2===0?route:route.map(([a,b])=>[a,450-b]);
    const stopped=!receives&&!goal&&!wall;
    const motion=Math.min(1,phase*1.14)*(stopped?.58:1);
    const ball=attacking?path(attempt,motion):[263+Math.sin(time*2)*8,295] as Point;
    const dash=ease(motion*1.65);
    const offense:Point[]=[
        between([205,278+Math.sin(time*2)*7],wall?[90,275]:receives?[125,275]:shoot?[462,201]:[542,237],dash),
        between([254,131+Math.cos(time*2)*5],wall?[90,180]:receives?[255,150]:shoot?[629,104]:[628,145],dash)
    ];
    const defense:Point[]=[
        between([x,134+Math.sin(time)*9],wall?[276,159]:receives?[202,167]:press?[412,174]:[559,180],dash),
        between([x+76,291+Math.cos(time*2)*6],wall?[347,275]:receives?[368,282]:press?[369,233]:[647,264],dash)
    ];
    const trace=attempt.slice(0,Math.floor(motion*(attempt.length-1))+1);
    const completed=drive+Number(motion>.94);
    const scored=Math.min(completed,goals),lost=Math.min(conceded,Math.max(0,completed-goals));
    return <>
        <svg viewBox="0 0 800 450" class="arena-track" aria-hidden="true">
            <path d="M60 223H735" stroke="#f6f0cf" stroke-dasharray="8 16" stroke-width="2" fill="none" opacity=".75"/>
            <path d={`M${x-40} 55V395`} stroke="#bb452a" stroke-width="5" stroke-dasharray="10 7"/>
            {!attacking&&<rect x={x+70} y="58" width={650-x} height="87" rx="16" fill="#fffede" fill-opacity=".35" stroke="#ffe14d" stroke-width="5"/>}
            {attacking&&<polyline points={[...trace,ball].map(v=>v.join(',')).join(' ')} fill="none" stroke-linejoin="round" stroke-linecap="round"
                stroke={receives?'#b63229':'#1a615b'} stroke-width="8" stroke-dasharray="13 9"/>}
            {wall&&attacking&&<path d="M54 161V291" stroke="#1d6759" stroke-linecap="round" stroke-width="11"/>}
            {(goal||receives)&&motion>.94&&<circle cx={ball[0]} cy={ball[1]} r="42" fill="none" stroke="#fffad4" stroke-width="8" stroke-dasharray="8 9"/>}
        </svg>
        {offense.map((point,i)=><span key={'us'+i} class="arena-pin" style={position(point)}>
            <Token view={view} player={match.team.players[i]!} face={defended||goal&&progress===1?'happy':'focused'}/>
        </span>)}
        {defense.map((point,i)=><span key={'them'+i} class="arena-pin arena-rival" style={position(point)}>
            <img src={'./art/arena/npcs/npc_'+(i?'masked_challenger':'quartermaster')+'-avatar.webp'} alt=""/>
        </span>)}
        <svg viewBox="0 0 800 450" class="arena-track" aria-hidden="true"
            data-drive={attacking?drive:undefined} data-shot={attacking?(receives?'away':goal?'home':'saved'):undefined}>
            {attacking&&<g data-tally={scored+'-'+lost}>
                <rect x="312" y="377" width="176" height="57" rx="21" fill="#183b37" stroke="#ffe7a8" stroke-width="3"/>
                <text x="400" y="419" fill="#fffad4" font-size="38" font-weight="900" text-anchor="middle">{board.home+scored} – {board.away+lost}</text>
            </g>}
            <ellipse cx={ball[0]} cy={ball[1]+18} rx="17" ry="6" fill="#402a2b" opacity=".36"/>
            <g transform={`translate(${ball[0]} ${ball[1]}) rotate(${720*motion})`}>
                <circle r="19" fill="#fffbed" stroke="#27333a" stroke-width="4"/>
                <path d="M0 -9L9 -3L5 7H-5L-9 -3ZM-16 -8L-12 -12L-10 -6ZM10 -13L16 -7L11 -6ZM-2 17L4 17L0 11Z" fill="#27333a"/>
            </g>
        </svg>
    </>;
}
