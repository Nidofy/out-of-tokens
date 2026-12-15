import {afterEach,expect,test,vi} from 'vitest';

// A disposable Web Audio stand-in. Simulate devices that start suspended and
// devices already permitted to run. No real audio or system settings.
async function lab(start:'suspended'|'running'|'unavailable'|'async'='suspended') {
    vi.resetModules();
    const calls:string[]=[];
    let task:(()=>void)|null=null;
    const doc={hidden:false,documentElement:{dataset:{motion:'full'}}};
    vi.stubGlobal('document',doc);
    vi.stubGlobal('window',{
        requestIdleCallback:(cb:()=>void)=>{task=cb;return 7;},
        cancelIdleCallback:(id:number)=>{expect(id).toBe(7);task=null;},
        AudioContext:class {
            state=start==='async'?'suspended':start;
            currentTime=0;
            sampleRate=48000;
            constructor(){calls.push('new');if(start==='unavailable')throw Error('not available');}
            suspend(){this.state='suspended';calls.push('suspend');return Promise.resolve();}
            resume(){
                calls.push('resume');
                if(start==='async')return Promise.resolve().then(()=>{this.state='running';});
                this.state='running';return Promise.resolve();
            }
            createBuffer(){return {getChannelData:()=>new Float32Array(3120)};}
            createBufferSource(){return {connect(){},start(){calls.push('flip');}};}
            createBiquadFilter(){return {frequency:{},Q:{},connect(){}};}
            createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
        }
    });
    const f=await import('./src/audio-foley.js');
    return {f,calls,doc,flush:()=>{const fn=task;task=null;fn?.();}};
}
const on={sfx:true,ambience:false};

afterEach(()=>vi.unstubAllGlobals());

test.each(['suspended','running'] as const)('prepare a silent %s context and reuse for first real gesture',async start=>{
    const {f,calls,flush}=await lab(start);
    const cancel=f.prepareFoley(on);
    expect(calls).toEqual([]);
    flush();
    const prepared=start==='running'?['new','suspend']:['new'];
    expect(calls).toEqual(prepared);
    f.unlockAudio();
    f.playFoley('flip',true);
    f.prepareFoley(on);flush();f.unlockAudio();
    expect(calls).toEqual([...prepared,'resume','flip']);
    cancel();
});

test('a gesture before idle wins and the idle task never suspends its sound',async()=>{
    const {f,calls,flush}=await lab('running');
    f.prepareFoley(on);f.unlockAudio();flush();f.playFoley('flip');
    expect(calls).toEqual(['new','flip']);
});

test('no preparation while muted, unmounted, hidden or motion suppressed',async()=>{
    const {f,calls,doc,flush}=await lab();
    f.prepareFoley({...on,sfx:false});flush();
    f.prepareFoley(on)();flush();
    doc.hidden=true;f.prepareFoley(on);flush();
    doc.hidden=false;f.prepareFoley(on);doc.documentElement.dataset.motion='still';flush();
    f.unlockAudio();f.playFoley('flip');
    expect(calls).toEqual([]);
});

test('discard an unavailable device without blocking the next unlock attempt',async()=>{
    const {f,calls,flush}=await lab('unavailable');
    f.prepareFoley(on);flush();f.unlockAudio();
    expect(calls).toEqual(['new','new']);
});

test('the first effect can run before the game motion preference reaches the document',async()=>{
    const {f,calls,doc,flush}=await lab();
    vi.stubGlobal('matchMedia',()=>({matches:true}));
    doc.documentElement.dataset.motion='';
    f.prepareFoley(on);
    doc.documentElement.dataset.motion='full';
    flush();
    expect(calls).toEqual(['new']);
});

test.each([false,true])('asynchronous resume keeps the first sound and rechecks reduced motion (%s)',async still=>{
    const {f,calls,doc,flush}=await lab('async');
    f.prepareFoley(on);flush();f.unlockAudio();f.playFoley('flip');
    if(still)doc.documentElement.dataset.motion='still';
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(calls).toEqual(still?['new','resume']:['new','resume','flip']);
});
