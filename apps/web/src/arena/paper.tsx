import type {Match,Tactics,TacticsEnd} from 'oot-core';
import type {GameView} from 'oot-platform';
import {Token} from './look.js';

type Point=[number,number];
const unit=(t:number)=>Math.min(1,Math.max(0,t));
const smooth=(t:number)=>unit(t)**2*(3-2*unit(t));
function march(points:Point[],t:number):Point{
    const pos=(points.length-1)*unit(t),n=Math.min(points.length-2,Math.floor(pos));
    const [x,y]=points[n]!,[u,v]=points[n+1]!;
    return [x+(u-x)*smooth(pos-n),y+(v-y)*smooth(pos-n)];
}
function Flag({x,lost,color,reverse}:{x:number;lost:boolean;color:string;reverse:boolean}){
    return <g transform={'translate('+x+' 263) scale('+(reverse?-1:1)+' 1)'}>
        <ellipse rx="40" ry="14" fill="#613111" opacity=".3"/>
        <path d="M-32 3L-21-14H21L32 3Z" fill={color} stroke="#422e19" stroke-width="4"/>
        <g transform={'rotate('+(lost?74:0)+')'}>
            <path d="M0-10V-158" stroke="#704628" stroke-width="9"/>
            <path d="M-7-155L0-173L7-155Z" fill="#f8bc53" stroke="#70310c" stroke-width="3"/>
            <path d="M4-148Q28-140 41-147T88-145L68-113L91-82Q71-94 48-87T4-91Z" stroke="#472716" stroke-width="5" fill={color}/>
            <path d="M33-133L46-117L33-101L20-117Z" fill="#fff1b5"/>
        </g>
    </g>;
}
function Unit({x,y,riders}:{x:number;y:number;riders:boolean}){
    return <g transform={'translate('+x+','+y+')'}>
        <ellipse cy="28" rx="37" ry="11" fill="#3e251b" opacity=".3"/>
        <circle cy="5" r="31" fill="#822d1e"/>
        <circle r="31" fill="#d04f36" stroke="#ffda93" stroke-width="5"/>
        {riders?<path d="M-19 16L-3-3L-10-2L-18 7L-23-1L-6-22L-1-17Q20-15 18 16Z" fill="#fff5cb"/>:
            <path d="M-18 -13Q-5 -12 0-22Q5-12 18-13V3L0 20L-18 3ZM0-14V10" fill="#fff5cb" stroke="#973a20" stroke-width="2"/>}
    </g>;
}
function Arrow({line,t,tint}:{line:Point[];t:number;tint:string}){
    const [x,y]=march(line,t);
    const [lastX,lastY]=march(line,t-.02);
    return <g>
        <polyline points={[...line.slice(0,Math.floor(t*(line.length-1))+1),[x,y]].map(p=>p.join(',')).join(' ')}
            stroke={tint} stroke-width="10" stroke-linejoin="round" fill="none" stroke-dasharray="18 6"/>
        <path d="M23 0L-16-16L-7 0L-16 16Z" transform={'translate('+x+' '+y+') rotate('+Math.atan2(y-lastY,x-lastX)*180/Math.PI+')'}
            fill={tint} stroke="#ffefb6" stroke-width="3"/>
    </g>;
}
export function PaperBoard({board:b,end:e,match,seconds:s,view}:{
    board:Tactics;end:TacticsEnd|undefined;match:Match;seconds:number;view:GameView
}){
    const running=!!e&&s>=5,done=s>=10.6;
    const t=unit((s-5)/5.6);
    const flank=(running?e.formation:b.tell)==='riders';
    const homeLost=done&&e?.home===0,awayLost=done&&e?.away===0;
    const swap=running&&e.move==='switch',hold=running&&e.move==='fort';
    const route:Point[]=swap?[[211,149],[323,302],[386,240],[551,301],[698,241]]:
        hold?[[305,270],[147,290],[365,352],[548,332],[698,241]]:
        [[305,270],[381,348],[529,344],[632,276],[698,241]];
    const raid:Point[]=flank?[[543,270],[481,367],[250,367],[161,312],[94,238]]:
        [[559,193],[452,209],[324,228],[193,237],[97,238]];
    const push=running?Math.min(t,e.read?.61:1):0;
    const counter=running?Math.min(t,e.read?(e.away?.76:1):.41):0;
    const [x,y]=march(raid,push);
    const attack=march(route,counter);
    const command=march(swap?[[305,270],[210,137],[331,142]]:[[211,149],hold?[143,174]:[308,145]],t);
    const force=swap?[attack,command]:[command,attack];
    return <>
        <svg class="arena-track" viewBox="0 0 800 450" aria-hidden="true">
            {Array.from({length:9},(_,i)=><path key={i} d={'M'+(96+i*76)+' 80V387'} stroke="#895c33" stroke-opacity=".34" stroke-width="3"/>)}
            {Array.from({length:5},(_,i)=><path key={i} d={'M94 '+(80+i*76)+'H706'} stroke="#895c33" stroke-opacity=".34" stroke-width="3"/>)}
            <circle cx="400" cy="232" r="93" stroke="#855216" stroke-width="5" fill="none" stroke-dasharray="9 7"/>
            <path d="M400 156L476 232L400 308L324 232Z" fill="#a97437" fill-opacity=".13" stroke="#875821" stroke-width="3"/>
            <Flag x={85} color="#137461" reverse={false} lost={homeLost}/>
            <Flag x={715} color="#b54829" reverse lost={awayLost}/>
            {running&&<>
                <Arrow line={route} t={counter} tint="#006653"/>
                <Arrow line={raid} t={push} tint="#b43818"/>
                {hold&&<path d="M148 128Q287 225 143 338" stroke="#1c9272" stroke-width="16" fill="none"/>}
                {swap&&<path d="M221 128L332 280M200 278L337 122" stroke="#147766" stroke-width="8" fill="none" stroke-dasharray="16 10"/>}
            </>}
            <Unit x={x} y={y} riders={flank}/>
            <Unit x={flank?582:511} y={flank?154:278} riders={flank}/>
            {done&&(homeLost||awayLost)&&<g transform={'translate('+(homeLost?100:700)+' 247)'}>
                {Array.from({length:10},(_,i)=><path key={i} transform={'rotate('+36*i+')'} d="M-7-57L0-96L7-57Z"
                    fill="#ffda4d" stroke="#a3531c" stroke-width="3"/>)}
            </g>}
        </svg>
        {force.map(([a,d],i)=><span key={i} class="arena-pin banner-token" style={{left:a/8+'%',top:d/4.5+'%'}}>
            <Token view={view} player={match.team.players[i]!} face={awayLost?'smug':homeLost?'speechless':'focused'}/>
        </span>)}
    </>;
}
