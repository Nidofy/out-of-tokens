import type {Bridge,BridgeEnd} from 'oot-core';
import type {T} from './copy.js';
const pct=(x:number)=>Math.min(1,Math.max(0,x));
const smooth=(x:number)=>{const a=pct(x);return a*a*(3-2*a);};
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
function Truck({heavy,rotation}:{heavy:boolean;rotation:number}){
    return <g stroke="#492c27" stroke-width="3" stroke-linejoin="round">
        <ellipse cy="21" rx="67" ry="13" fill="#341d20" opacity=".28" stroke="none"/>
        <path d="M-61 -11H57V11H-61Z" fill="#553d41"/>
        <rect x="-70" y="-5" width="130" height="15" rx="4" fill="#636171"/>
        <path d="M13 -39H42L60 -17V4H12Z" fill={heavy?'#d84025':'#ed922e'}/>
        <path d="M23 -32H39L52 -16H23Z" fill="#bce9f2"/>
        <path d="M34 -29L27 -19" stroke="#fff7c3" stroke-width="4" stroke-linecap="round"/>
        <path d="M62 -6H56V0H63" stroke="#fef4b0" stroke-width="5"/>
        <rect x="6" y="-44" width="40" height="7" rx="3" fill="#fff1bb"/>
        <path d="M-67 -39H6V-2H-67Z" fill={heavy?'#575365':'#d9974a'}/>
        {heavy?<>
            <path d="M-62 -40Q-59 -63 -44 -53Q-30 -76 -17 -55Q-6 -59 2 -40Z" fill="#7f8296"/>
            <path d="M-48 -24L-39 -17M-12 -24L-21 -17" stroke="#fefaec" stroke-width="5"/>
            <path d="M-37 -8Q-30 -19 -23 -8" fill="none" stroke="#fff1bd" stroke-width="3"/>
        </>:<>
            <path d="M-63 -35L1 -6M-63 -5L1 -35" stroke="#ffdf88" stroke-width="6"/>
            <path d="M-30 -37V-4" stroke="#90582e"/>
        </>}
        {[-48,-16,40].map(x=><g key={x} transform={'translate('+x+' 12) rotate('+rotation+')'}>
            <circle r="13" fill="#30293b"/><circle r="7" fill="#ebe7cd" stroke-width="2"/>
            <path d="M-4 -1L4 1" stroke="#835339"/>
        </g>)}
    </g>;
}
// Coordinates describe the deck in the 800 × 450 board. The right span
// flexes under the moving axle load and splits at its failed bearing.
export function BridgeBoard({board:b,end,seconds,t}:{board:Bridge;end?:BridgeEnd|undefined;seconds:number;t:T}){
    const heavy=b.weather==='gale';
    const chosen=!!end&&seconds>=4;
    const drive=smooth((seconds-5.45)/5.55);
    const fail=!!end?.failed.length;
    const crash=fail?pct((seconds-9.03)/1.16):0;
    const fall=crash*crash;
    const x=92+drive*610;
    const cx=fail?Math.min(x,552):x;
    const roadLoad=b.required[2]!;
    const limit=chosen?end!.limit:b.limit;
    const stressed=chosen&&limit<roadLoad;
    const flex=(n:number)=>{
        const beam=Math.max(0,1-Math.abs(552-n)/190);
        const weight=pct(1-Math.abs(cx-552)/160);
        const spring=weight*beam*(heavy?12:6)*(1+Math.sin((seconds-5.45)*13)*.12);
        return spring+beam*(fall*106+(crash>0?Math.sin(crash*Math.PI)*5:0));
    };
    const removed=chosen&&end!.move==='strip';
    const guard=chosen&&end!.move==='guard';
    const cable=chosen&&end!.move==='cable';
    const beamColor=stressed?'#d33523':'#1f7363';
    const wobble=heavy?Math.sin(seconds*8)*1.2:0;
    return <svg class="arena-track" viewBox="0 0 800 450" aria-hidden="true">
        {heavy&&seq(5).map(i=>{
            const n=(seconds*155+i*173)%880-70;
            return <g key={i} transform={'translate('+n+' '+(88+i%3*18)+')'} stroke="#497781" opacity=".8" stroke-width="4" stroke-linecap="round" fill="none">
                <path d="M0 0H50Q63 0 60 -8Q55 -16 49 -10M19 10H72"/><path d="M62 4L76 10L66 16"/>
            </g>;
        })}
        <path d="M30 251H770" stroke="#414c48" stroke-width="82" opacity=".18"/>
        {[125,312,718].map(n=><g key={n} transform={'translate('+n+' 269)'}>
            <ellipse cx="0" cy="24" rx="42" ry="10" fill="none" stroke="#fffed7" stroke-width="3"/>
            <rect x="-24" y="-28" width="48" height="50" rx="5" fill="#625454" stroke="#453030" stroke-width="3"/>
            <rect x="-14" y="-24" width="9" height="46" fill="#baa173"/>
        </g>)}
        <g stroke="#533226" stroke-width="3" stroke-linejoin="round">
        {seq(26).map(i=>{
            const n=36+i*28,w=28;
            const a=flex(n),d=flex(n+w),gap=(i===18?-21:i===19?16:0)*crash;
            return <g key={i} transform={'translate('+gap+' 0)'}>
                <path d={`M${n} ${251+a}l28 ${d-a}v17l-28 ${a-d}Z`} fill="#895436"/>
                <path d={`M${n} ${184+a}l28 ${d-a}v68l-28 ${a-d}Z`} fill={i%2?'#deb778':'#e6c48c'} stroke-width="1.8"/>
                {i%2===0&&<path d={`M${n+6} ${217+a}l20 ${d-a}`} stroke="#fff4bf" stroke-width="5"/>}
            </g>;
        })}
        {cable?<>
            {[192,617].map(n=><rect key={n} x={n-6} y="99" width="12" height="90" rx="3" fill="#31786f"/>)}
            <path d="M36 178L192 101Q405 224 617 101L764 178" stroke="#224858" stroke-width="6" fill="none"/>
            {seq(10).map(i=><path key={i} d={`M${213+i*43} ${103+59*(1-Math.pow((i-4.5)/5,2))}V${185+flex(213+i*43)}`} stroke="#4a727a"/>)}
        </>:seq(7).map(i=>{
            const n=36+i*104,fallAt=flex(n+52),missing=removed&&i===4;
            return <g key={i}>
                <path d={`M${n} ${186+flex(n)}L${n+52} ${128+fallAt}L${n+104} ${186+flex(n+104)}`}
                    fill="none" stroke={missing?'#db5330':'#67443b'} stroke-width={missing?4:13} stroke-dasharray={missing?'7 8':undefined}/>
                {!missing&&<path d={`M${n} ${185+flex(n)}L${n+52} ${128+fallAt}L${n+104} ${185+flex(n+104)}`} fill="none" stroke="#d48837" stroke-width="7"/>}
                <circle cx={n+52} cy={128+fallAt} r="6" fill="#ffe1a3"/>
            </g>;
        })}
        </g>
        {guard&&[184,251].map(y=><g key={y}>
            <path d={'M38 '+y+'H762'} stroke="#163d46" stroke-width="13" fill="none"/>
            <path d={'M38 '+y+'H762'} stroke="#ffda73" stroke-width="7" stroke-dasharray="22 13" fill="none"/>
        </g>)}
        <g transform={`translate(${cx} ${210+flex(cx)+35*fall}) rotate(${wobble+fall*27+Math.atan((flex(cx+30)-flex(cx-30))/60)*57.3})`}>
            <Truck heavy={heavy} rotation={cx*4}/>
        </g>
        {crash>0&&seq(11).map(i=><circle key={i} cx={552+(i-5)*crash*17}
            cy={364-Math.sin(i%5+.3)*42*crash-Math.sin(crash*Math.PI)*44} r={4+i%3*4}
            stroke="#368094" fill="#edffff" stroke-width="2"/>)}
        <g transform={'translate(430 '+(295+flex(430)-crash*235)+')'} stroke={beamColor}>
            <path d="M0 -12V0H258V-12" stroke-width="5" fill="none"/>
            <rect x="-3" y="6" width="258" height="42" rx="19" fill="#fff6d7" stroke-width="3"/>
            <text x="126" y="35" text-anchor="middle" font-size="25" font-weight="850" stroke="none" fill={beamColor}>
                {t('第 7 关 ','#7 ')+limit+' / '+roadLoad}
            </text>
        </g>
    </svg>;
}
