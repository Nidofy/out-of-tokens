/// <reference lib="dom" />
// The shared platform barrel also declares browser storage. This CLI instantiates only GameSession.
import {createInterface} from 'node:readline';
import {lstat,mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {parseArgs} from 'node:util';
import type {Command,Content} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {GameSession} from 'oot-platform';
import {explain,fullHelp,fullStatus,parseFullLine,previewLine} from './console.js';
import {rejectReserved,verifyRegistry} from './city-seeds.js';
import {verifiedReplay} from './replay.js';

function options(){
    const {values,positionals,tokens}=parseArgs({allowPositionals:true,tokens:true,options:{
        help:{type:'boolean',short:'h'},profile:{type:'string'},seed:{type:'string'},file:{type:'string'},out:{type:'string'}
    }});
    const options=tokens.filter(t=>t.kind==='option');
    if(options.length!==new Set(options.map(t=>t.name)).size)throw Error('请勿重复指定参数');
    const [mode]=positionals;
    if(values.help||mode==='help')return;
    if(positionals.length!==1||(mode!=='play'&&mode!=='replay')||values.profile!=='full')
        throw Error('需要 play 或 replay 并指定 --profile full，输入 --help 查看用法');
    const {seed,file,out}=values;
    if(file?.trim()===''||out?.trim()==='')throw Error('文件名不能为空');
    if(mode==='replay'&&(!file||out||seed!==undefined))throw Error('回放请指定 --file，种子取自存档');
    if(file&&seed!==undefined)throw Error('--file 与 --seed 不能同时使用');
    if(seed!==undefined&&(!/^\d+$/.test(seed)||Number(seed)>0xffffffff))throw Error('INVALID_SEED');
    if(seed!==undefined)rejectReserved(Number(seed));
    return {mode,seed:Number(seed??1),file,out};
}

const report=(e:unknown)=>console.error('操作失败 '+explain(e instanceof Error?e.message:String(e)));

async function play(c:Content,seed:number,file:string|undefined,out:string|undefined){
    // A later writer can still win the race, so save() also uses exclusive creation.
    if(out){
        const exists=await lstat(out).then(()=>true,(e:NodeJS.ErrnoException)=>{
            if(e.code==='ENOENT')return false;
            throw e;
        });
        if(exists)throw Error('EEXIST');
    }
    const game=new GameSession(c,seed);
    const manual='saves/city-manual.json';
    let last=file??manual;
    async function load(path:string){
        // prepareImport validates the complete base and suffix before changing the live game.
        await game.importSave(await readFile(path,'utf8'));
        last=path;
        console.log('LOADED '+path);
    }
    async function save(path:string){
        const text=await game.exportSave();
        const verified=verifiedReplay(c,text);
        await mkdir(dirname(path),{recursive:true});
        await writeFile(path,text,{encoding:'utf8',flag:'wx'});
        last=path;
        console.log('SAVED '+path+' '+verified.digest+' commands='+verified.commands.length);
    }
    if(file)await load(file);
    console.log('Out of Tokens  full  '+c.version+'  输入 help 查看命令');
    console.log(fullStatus(game));
    const terminal=Boolean(process.stdin.isTTY);
    const rl=createInterface({input:process.stdin,output:process.stdout,terminal,crlfDelay:Infinity});
    let failed=false;
    for await(const raw of rl){
        const line=raw.trim();
        if(!line)continue;
        try{
            if(line==='quit')break;
            if(line==='help'){console.log(fullHelp);continue}
            if(line==='status'){console.log(fullStatus(game));continue}
            if(line==='view'){console.log(JSON.stringify(game.view));continue}
            if(line==='city'){console.log(JSON.stringify(game.getCityView()));continue}
            if(/^preview(?:\s|$)/.test(line)){console.log(JSON.stringify(previewLine(line,game)));continue}
            const io=/^(save|load)(?:\s+(.+))?$/.exec(line);
            if(io){
                if(io[1]==='save')await save(io[2]??manual);
                else{await load(io[2]??last);console.log(fullStatus(game))}
                continue;
            }
            // Both text and JSON pass the same authoritative parser in dispatchCommand.
            const result=game.send(parseFullLine(line,game) as Command);
            if(result.error)throw Error(result.error);
            for(const event of result.events)console.log(event.type+' '+event.message);
            if(terminal)console.log(fullStatus(game));
        }catch(error){
            report(error);
            if(!terminal)failed=true;
        }
    }
    if(failed)process.exitCode=1;
    else if(out)await save(out);
}

async function main(){
    if(process.argv.length===3&&process.argv[2]==='seeds'){
        for(const q of verifyRegistry().queues)console.log(q.purpose,q.first+'..'+q.last,q.status);
        return;
    }
    if(process.argv[2]==='batch'){
        const {batch}=await import('./city-batch.js');
        return batch(process.argv.slice(3));
    }
    const args=options();
    if(!args){console.log(fullHelp);return}
    const c=loadCityCandidate();
    if(args.mode==='replay'){
        const result=verifiedReplay(c,await readFile(args.file!,'utf8'));
        console.log(result.message+' profile=full content='+c.version+' seed='+result.state.seed+
            ' commands='+result.commands.length+' migration='+(result.baseSnapshot?.v2?.migrationVersion??'none'));
    }else await play(c,args.seed,args.file,args.out);
}
main().catch(error=>{report(error);process.exitCode=1});
