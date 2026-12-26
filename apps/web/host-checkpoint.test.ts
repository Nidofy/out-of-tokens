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
