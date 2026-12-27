import type {Match,Tron,TronEnd} from 'oot-core';
import type {GameView} from 'oot-platform';
import {Token} from './look.js';
import {race} from './timeline.js';

const colors=['#0a786c','#bd432b','#625197','#a26016'];
const paints=['#64d7c0','#ff9881','#bcacfa','#ffc35e'];
export function CircuitBoard({board:b,match,view,end,seconds:s}:{
    board:Tron;match:Match;view:GameView;end:TronEnd|undefined;seconds:number
}){
    const cars=race(b,end,s);
    const size=22,x=(n:number)=>48+size*(n%b.width+.5),y=(n:number)=>27+size*(Math.floor(n/b.width)+.5);
    const starts=cars.map(({side,length,count})=>{
        const trail=side.trail.slice(0,Math.floor(length)),tail=trail.at(-1)!;
        const next=side.trail[trail.length]??tail,k=length%1;
        const u=x(tail)+(x(next)-x(tail))*k,v=y(tail)+(y(next)-y(tail))*k;
        return {id:side.lane,trail,side,count,u,v};
    });
    const lead=starts[0]!;
    return <>
        <svg viewBox="0 0 800 450" class="arena-track" aria-hidden="true">
            <rect x="42" y="21" width="716" height="408" rx="10" fill="#17302d" fill-opacity=".9" stroke="#eac990" stroke-width="4"/>
            <path d={Array.from({length:b.width-1},(_,i)=>'M'+(48+(i+1)*size)+' 27v396').join('')+
                Array.from({length:b.height-1},(_,j)=>'M48 '+(27+(j+1)*size)+'h704').join('')}
                stroke="#ffea9840" fill="none"/>
            {starts.map(({id,side,count})=><path key={id} fill={paints[id]} opacity=".93"
                d={side.claims.slice(0,count).map(n=>'M'+(x(n)-10)+' '+(y(n)-10)+'h20v20h-20Z').join('')}/>)}
            {starts.map(({id,trail,u,v,count})=>{
                const line=trail.map(n=>x(n)+','+y(n)).join(' ')+' '+u+','+v;
                const slowed=end?.target===id&&s>=5;
                return <g key={id} data-rider-score={count}>
                    <polyline points={line} stroke={colors[id]} stroke-width="11" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
                    <polyline points={line} stroke="#fffbe8" stroke-width="3" stroke-linecap="round" stroke-dasharray="16 8" fill="none"/>
                    {id>0&&<g transform={'translate('+u+' '+v+')'}>
                        <circle r="27" fill="#fff5cb" stroke={colors[id]} stroke-width="7"/>
                        <text x="0" y="11" font-size="32" text-anchor="middle" fill={colors[id]} font-weight="900">{id+1}</text>
                        {slowed&&<path d="M-38 33H38m-67-11v22m58-22v22" stroke="#fffa79" stroke-width="10" stroke-linecap="round"/>}
                    </g>}
                </g>;
            })}
        </svg>
        <span class="arena-pin arena-car" style={{left:(Math.max(56,Math.min(744,lead.u))/8)+'%',top:(Math.max(68,lead.v)/4.5)+'%'}}>
            <Token player={match.team.players[0]!} view={view} face={s<12?'focused':end?.rank===1?'happy':'speechless'}/>
        </span>
    </>;
}
