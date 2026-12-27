import type {Boss,BossEnd,Match} from 'oot-core';
import type {GameView} from 'oot-platform';
import {Token} from './look.js';
import {raid} from './timeline.js';

const party=[[118,155],[211,253],[107,363]] as const;
const hues=['#105f76','#277251','#a84423'];
const pin=(x:number,y:number)=>({left:x/8+'%',top:y/4.5+'%'});
function Life({x,n,d,red}:{x:number;n:number;d:number;red:boolean}){
    return <g transform={'translate('+x+' 32)'}>
        <rect x="-4" y="-4" rx="12" width="305" height="55" fill="#1a2424" stroke="#dfbd76" stroke-width="3"/>
        {n>0&&<rect width={297*n/d} height="47" rx="8" fill={red?'#b73225':'#006858'}/>}
        <text x="149" y="35" text-anchor="middle" font-size="32" font-weight="900" fill="#fff5d4">{n} / {d}</text>
    </g>;
}
export function RaidBoard({board:b,end:e,match,seconds:s,view}:{
    board:Boss;end:BossEnd|undefined;match:Match;seconds:number;view:GameView
}){
    const {stage,phase,beat,index,home,away,struck}=raid(b,e,s);
    const lost=!home,down=!away;
    const ward=!!beat&&e?.move==='ward';
    const link=!!beat&&e?.move==='combo';
    const jump=Math.sin(Math.PI*Math.min(1,phase/.76));
    const hit=struck&&phase<.88;
    const join=beat?index%3:-1;
    const blink=down?.6:hit?1.2:.98;
    const swing=beat&&phase>.68&&!down?-85*Math.sin((phase-.68)*Math.PI/.32):0;
    const enemyX=590+swing,enemyY=260+Math.sin(s*3)*6+(down?55:0);
    const hitX=enemyX-72,hitY=enemyY-33;
    return <>
        <svg class="arena-track" viewBox="0 0 800 450" aria-hidden="true">
            <ellipse cx="411" cy="281" rx="328" ry="107" stroke="#bf874a" stroke-width="5" fill="#ffe7b5" fill-opacity=".52"/>
            <ellipse cx="409" cy="281" rx="302" ry="87" stroke="#b18f53" stroke-width="3" fill="none" stroke-dasharray="20 7"/>
            <path d="M399 187L493 276L399 366L305 276Z" fill="#b36d3b" fill-opacity=".21" stroke="#fff4d4" stroke-width="4"/>
            <ellipse cx={enemyX} cy="377" rx="119" ry="26" fill="#783317" opacity=".32"/>
            {ward&&<ellipse cx="170" cy="253" rx="137" ry="163" stroke="#01666d" stroke-width="11" fill="#32d8b0" fill-opacity=".27"/>}
            {party.map(([x,y],i)=><ellipse key={i} cx={x} cy={y+36} rx="54" ry="15" fill="#502817" opacity=".31"/>)}
        </svg>
        <img class={'arena-automaton'+(down?' fallen':'')} alt=""
            style={{...pin(enemyX,enemyY),filter:'brightness('+blink+')'}}
            src={'./art/arena/bosses/arena-boss-stage'+stage+'.webp'}/>
        {party.map(([x,y],i)=><span key={i} class={'arena-pin raid-pin'+(lost?' fallen':'')}
            style={pin(x+(lost?0:(join===i||link?81:11)*jump),y-28*jump+(lost?33:0))}>
            <Token view={view} player={match.team.players[i]!}
                face={lost?'iron_basin':down?'smug':hit&&beat?.friendly?'flustered':'focused'}/>
        </span>)}
        <svg class="arena-track" viewBox="0 0 800 450" aria-hidden="true">
            <Life x={46} n={home} d={b.life} red={false}/>
            <Life x={457} n={away} d={stage===1?1500:3000} red/>
            <g transform="translate(400 56)">
                <circle r="34" fill="#623327" stroke="#efc367" stroke-width="5"/>
                <text x="0" y="12" font-weight="900" font-size="38" text-anchor="middle" fill="#ffebac">{stage===1?'Ⅰ':'Ⅱ'}</text>
            </g>
            {beat&&phase<.66&&party.map(([x,y],i)=>(join===i||link)&&<g key={i}>
                <path d={'M'+(x+68)+' '+(y-18)+'L'+hitX+' '+hitY} fill="none" stroke={hues[i]} stroke-width="12"
                    stroke-dasharray="28 11" stroke-dashoffset={-phase*368}/>
                <circle cx={x+68+(hitX-x-68)*Math.min(1,phase/.56)} cy={y-18+(hitY-y+18)*Math.min(1,phase/.56)}
                    r="16" stroke={hues[i]} stroke-width="5" fill="#ffe8ab"/>
            </g>)}
            {beat&&hit&&<g transform={'translate('+hitX+' '+hitY+')'}>
                {Array.from({length:9},(_,i)=><path key={i} d="M-8-29L0-74L8-29Z" transform={'rotate('+40*i+')'}
                    stroke="#af5b21" stroke-width="3" fill="#ffe26a"/>)}
                <text text-anchor="middle" y="-74" font-size="48" fill="#fffdc4" stroke="#803713"
                    stroke-width="10" style={{paintOrder:'stroke'}} font-weight="900">−{beat.dealt}</text>
            </g>}
            {beat&&phase>.65&&beat.friendly>0&&<g>
                <path d="M123 140Q272 141 229 256Q213 360 127 360" fill="none"
                    stroke="#ad321c" stroke-width="10" stroke-dasharray="13 10"/>
                <text x="217" y="367" font-weight="900" font-size="42" fill="#fff1ce" stroke="#932807"
                    stroke-width="10" style={{paintOrder:'stroke'}}>−{beat.friendly}</text>
            </g>}
        </svg>
    </>;
}
