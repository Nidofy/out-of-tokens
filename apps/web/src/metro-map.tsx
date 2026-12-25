import {useLayoutEffect,useRef,useState} from 'preact/hooks';
type Props={english:boolean;open:()=>void};

export function CampusSwitch({english,open,metro=false}:{metro?:boolean}&Props){
    const campus=english?'Campus':'小院日常',city=english?'Silicon Metro':'算力城';
    return <nav class="metro-switch" aria-label={english?'Location':'区域'}>
        {metro?<button data-show-campus onClick={open}>{campus}</button>:<b aria-current="page">{campus}</b>}
        {metro?<b aria-current="page">{city}</b>:<button data-open-city onClick={open}>{city}</button>}
    </nav>;
}

// The point belongs to the original map backdrop. Test actual painted bounds,
// including cover crop and a separate focus ring for both controls.
export function MetroSign({english,open}:Props){
    const host=useRef<HTMLSpanElement>(null);
    const [point,setPoint]=useState<{left:number;top:number}|null>(null);
    useLayoutEffect(()=>{
        const map=host.current!.parentElement!,img=map.parentElement!.querySelector<HTMLImageElement>('.ui2-town-map-bg')!;
        const pins=Array.from(map.querySelectorAll<HTMLElement>('.ui2-map-pin'));
        const measure=()=>{
            const box=map.getBoundingClientRect(),b=img.getBoundingClientRect();
            if(innerWidth<=619||innerHeight<500||!img.naturalWidth||!b.width||!b.height)return setPoint(null);
            const scale=Math.max(b.width/img.naturalWidth,b.height/img.naturalHeight);
            const x=b.left+b.width/2-.33*img.naturalWidth*scale,y=b.top+b.height/2-.24*img.naturalHeight*scale;
            const clear=pins.every(pin=>{
                const p=pin.getBoundingClientRect();
                return x+62<p.left||x-62>p.right||y+35<p.top||y-35>p.bottom;
            });
            if(!clear||x-58<box.left||x+58>box.right||y-29<box.top||y+29>box.bottom)return setPoint(null);
            setPoint({left:x-box.left,top:y-box.top});
        };
        const ro=new ResizeObserver(measure);
        [img,map,...pins].forEach(el=>ro.observe(el));
        img.addEventListener('load',measure);
        img.addEventListener('error',measure);
        window.addEventListener('resize',measure);
        measure();
        return ()=>{
            img.removeEventListener('load',measure);
            img.removeEventListener('error',measure);
            window.removeEventListener('resize',measure);
            ro.disconnect();
        };
    },[english]);
    return <span ref={host} class="metro-sign-anchor">
        {point&&<button class="metro-sign" data-metro-sign style={{left:point.left+'px',top:point.top+'px'}} onClick={open}>{english?'Silicon Metro':'算力城'} <span aria-hidden="true">›</span></button>}
    </span>;
}
