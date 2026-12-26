import {test,expect} from 'vitest';
import {loadFullContent} from 'oot-content';
import {CheckpointCoordinator,GameSession,HostSaves} from 'oot-platform';

function fixture(failure:'before'|'after'|'competing'='after'){
    const session=new GameSession(loadFullContent(),41);
    const posts:{text:string;expectedRevision:number}[]=[];
    let row:{id:'auto';revision:number;text:string;savedAt:number}|null=null;
    const response=(data:unknown)=>new Response(JSON.stringify(data));
    const host=new HostSaves(async(_input,init)=>{
        if(init?.method!=='POST')
            return response({records:[null,null,null,row,null,null,null,null,null]});
        const sent=JSON.parse(String(init.body)) as {text:string;expectedRevision:number};
        const revision=(row?.revision??0)+1;
        posts.push(sent);
        if(sent.expectedRevision!==revision-1)return response({revision:-1});
        if(posts.length===1&&failure==='before')throw Error('OFFLINE');
        const text=posts.length===1&&failure==='competing'?'someone else':sent.text;
        row={id:'auto',revision,text,savedAt:revision*100};
        if(posts.length===1)throw Error('LOST_RESPONSE');
        return response({revision});
    });
    const coord=new CheckpointCoordinator(()=>session.checkpointSnapshot(),host,0);
    const advance=(boundary=false)=>{
        expect(session.send({type:'advance'}).error).toBeNull();
        coord.enqueue(boundary?'day-end':'command');
    };
    return {host,coord,advance,posts};
}

test('read-only host check resolves a lost response, including an unsuccessful close, without an extra write',async()=>{
    const {host,coord,advance,posts}=fixture();
    advance();
    expect((await coord.drain()).kind).toBe('error');
    coord.enqueue('host-checkpoint');
    expect(()=>coord.dispose()).toThrow('CHECKPOINT_PENDING');
    await host.list();
    const result=await coord.reconcileHost();
    expect(result.revision).toBe(1);
    expect(coord.currentStatus).toMatchObject({kind:'saved',savedAt:100,revision:1});
    expect((await coord.checkpointHost()).kind).toBe('saved');
    expect((await coord.checkpointHost()).kind).toBe('saved');
    expect(posts).toHaveLength(1);
    coord.dispose();await host.close();
});

test('a lost boundary acknowledged after a later command stays a prefix, not the current saved state',async()=>{
    const {host,coord,advance,posts}=fixture();
    advance(true);advance(true);advance();
    expect((await coord.drain()).kind).toBe('error');
    // Retry cannot post again, or forget the text which was actually transmitted.
    expect(await coord.retry()).toMatchObject({kind:'error',code:'WRITE_UNCERTAIN'});
    await coord.reconcileHost();
    expect(coord.currentStatus).toMatchObject({kind:'dirty',revision:3});
    expect(posts).toHaveLength(1);
    expect(await coord.drain()).toMatchObject({kind:'saved',revision:3});
    expect(posts.map(p=>[p.expectedRevision,JSON.parse(p.text).commands.length]))
        .toEqual([[0,1],[1,2],[2,3]]);
    coord.dispose();await host.close();
});

test.each([true,false])('a failed first write remains available for manual retry after an empty check (%s)',async empty=>{
    const {host,coord,advance,posts}=fixture('before');
    advance(true);
    expect((await coord.drain()).kind).toBe('error');
    expect((await coord.reconcileHost(empty)).revision).toBe(0);
    expect(coord.currentStatus.kind).toBe('dirty');
    expect(posts).toHaveLength(1);
    expect((await coord.retry()).kind).toBe('saved');
    expect(posts).toHaveLength(2);
    expect(posts[1]).toEqual(posts[0]);
    coord.dispose();await host.close();
});

test('opening the slot list never makes another writer’s revision into an accepted CAS token',async()=>{
    const {host,coord,advance,posts}=fixture('competing');
    advance();await coord.drain();
    expect((await host.list())[3]?.revision).toBe(1);
    await expect(coord.reconcileHost()).rejects.toThrow('SAVE_CONFLICT');
    expect(coord.currentStatus).toMatchObject({kind:'paused',cause:'conflict'});
    await expect(coord.reconcileHost(true)).rejects.toThrow('EXISTING_SAVE');
    advance();await coord.retry();
    expect(posts).toHaveLength(1);
    expect(()=>coord.dispose()).toThrow('CHECKPOINT_PENDING');
    await coord.abandonPending(true);coord.dispose();await host.close();
});

async function boot() {
    const g=new GameSession(loadFullContent(),41);
    expect(g.send({type:'advance'}).error).toBeNull();
    const row={id:'auto' as const,text:JSON.stringify(JSON.parse(await g.exportSave()),null,2),revision:7,savedAt:300};
    const session=new GameSession(loadFullContent(),41);
    await session.importSave(row.text);
    let remote={...row};
    const posts:number[]=[];
    let reads=0;
    const host=new HostSaves(async(_input,init)=>{
        if(init?.method==='POST'){
            const {text,expectedRevision}=JSON.parse(String(init.body));
            posts.push(expectedRevision);
            remote={...remote,text,revision:remote.revision+1};
            return Response.json({revision:remote.revision});
        }
        reads++;
        return Response.json({records:[null,null,null,remote,null,null,null,null,null]});
    });
    const capture=()=>session.checkpointSnapshot();
    return {session,host,capture,row,posts,reads:()=>reads,replace:(text:string,revision:number)=>{remote={...row,text,revision};}};
}

test('cold-loaded host saves survive five closes and a disposal each without rotating a single backup',async()=>{
    const {host,capture,row,posts,reads}=await boot();
    for(let i=0;i<5;i++){
        const coord=new CheckpointCoordinator(capture,host,{loadedAuto:row});
        expect(coord.currentStatus).toMatchObject({kind:'saved',savedAt:300});
        for(let j=0;j<2;j++)expect((await coord.checkpointHost()).kind).toBe('saved');
        coord.dispose();
    }
    expect(posts).toEqual([]);
    expect(reads()).toBe(10);
    await host.close();
});

test.each([7,8])('unchanged cold session cannot acknowledge or replace different host text at revision %i',async rev=>{
    const {host,capture,row,posts,replace}=await boot();
    const coord=new CheckpointCoordinator(capture,host,{loadedAuto:row});
    replace('changed externally',rev);
    await expect(coord.checkpointHost()).rejects.toThrow('SAVE_CONFLICT');
    expect(coord.currentStatus).toMatchObject({kind:'paused',cause:'conflict'});
    expect(posts).toEqual([]);
    coord.dispose();await host.close();
});

test('a positive CAS revision alone is not evidence that a switched file was already saved',async()=>{
    const {host,capture,row,posts}=await boot();
    expect(()=>new CheckpointCoordinator(capture,host,{loadedAuto:{...row,id:'manual-1'}})).toThrow('INVALID_AUTOSAVE');
    const coord=new CheckpointCoordinator(capture,host,row.revision);
    expect(coord.currentStatus.kind).toBe('idle');
    expect((await coord.checkpointHost()).kind).toBe('saved');
    expect(posts).toEqual([7]);
    coord.dispose();await host.close();
});

test('a close while encoding a new command joins its pending write',async()=>{
    const {host,capture,row,posts,session}=await boot();
    const coord=new CheckpointCoordinator(capture,host,{loadedAuto:row});
    expect(session.send({type:'advance'}).error).toBeNull();
    let onSaving!:()=>void;
    const started=new Promise<void>(resolve=>{onSaving=resolve;});
    coord.subscribe(status=>{if(status.kind==='saving')onSaving();});
    coord.enqueue('command');
    await started;
    expect((await coord.checkpointHost()).kind).toBe('saved');
    expect((await coord.checkpointHost()).kind).toBe('saved');
    expect(posts).toEqual([7]);
    coord.dispose();await host.close();
});

test('preview and cancel cannot unlock an uncertain write before reconciliation',async()=>{
    const {session,host,capture,row,posts}=await boot();
    const original=host.write.bind(host);
    const interrupted=new HostSaves(async(_url,init)=>{
        if(init?.method==='POST'){
            const {text,expectedRevision}=JSON.parse(String(init.body));
            if(attempts++===0)throw Error('OFFLINE');
            await original('auto',text,expectedRevision);
            throw Error('LOST_RESPONSE');
        }
        return Response.json({records:await host.list()});
    });
    let attempts=0;
    const coord=new CheckpointCoordinator(capture,interrupted,{loadedAuto:row});
    const advance=()=>{
        expect(session.send({type:'advance'}).error).toBeNull();
        coord.enqueue('command');
    };
    advance();
    expect((await coord.drain()).kind).toBe('error');
    advance();
    expect((await interrupted.read('auto'))?.revision).toBe(7);
    expect(await coord.retry()).toMatchObject({kind:'error',code:'WRITE_UNCERTAIN'});
    expect(attempts).toBe(1);
    expect((await coord.reconcileHost()).committed).toBe(false);
    expect((await coord.retry()).kind).toBe('error');
    expect(attempts).toBe(2);
    expect((await coord.reconcileHost()).committed).toBe(true);
    expect((await coord.checkpointHost()).kind).toBe('saved');
    expect(posts).toEqual([7]);
    expect(JSON.parse((await host.read('auto'))!.text).commands).toHaveLength(3);
    coord.dispose();await interrupted.close();await host.close();
});
test('only the post-switch read may release a discarded session’s uncertain request',async()=>{
    const {host,coord,advance,posts}=fixture('before');
    advance();await coord.drain();
    expect(await host.read('manual-1')).toBeNull();
    await expect(host.write('auto','ignored',0)).rejects.toThrow('WRITE_UNCERTAIN');
    await coord.abandonPending(true);coord.dispose();
    expect(await host.readAfterSwitch()).toBeNull();
    expect(await host.write('auto','new session',0)).toBe(1);
    expect(posts).toHaveLength(2);
    await host.close();
});
