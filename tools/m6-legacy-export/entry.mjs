import './csp.js';
import {engineVersion,liquidCash} from 'oot-core';
import {content} from 'office-content';
import {hashBrowser,hashRulesBrowser,extractMigrationSnapshot} from 'oot-persistence/browser';
import {identifyLegacy,digestText,progressOf} from 'adapter';
import {historyOf,verifySource,milestones} from 'source-history';
import source from 'pinned-identity';

self.onmessage=async ({data})=>{
    const {text,requestId,sourceTextHash}=data;
    try {
        if(engineVersion!==source.sourceEngine || content.version!==source.sourceContent ||
            await hashBrowser(content)!==source.sourceContentHash || await hashRulesBrowser(content)!==source.sourceRulesHash ||
            await hashBrowser(identifyLegacy(text))!==await hashBrowser(source) ||
            await hashBrowser(data.source)!==await hashBrowser(source)) throw Error('INCOMPATIBLE_SAVE');
        if(sourceTextHash!==await digestText(text))throw Error('HASH_MISMATCH');
        const raw=JSON.parse(text);
        const verified=await verifySource(content,text),{state}=verified;
        const old=extractMigrationSnapshot(state);
        if(('snapshot' in raw||'snapshotHash' in raw)&&(!raw.snapshot||
            await hashBrowser(raw.snapshot)!==raw.snapshotHash||await hashBrowser(old)!==raw.snapshotHash))throw Error('HASH_MISMATCH');
        const v2=progressOf(state,content,source,sourceTextHash,raw.stateHash,liquidCash(state));
        if(source.mapping>=3)v2.memory=historyOf(content,verified);
        if(source.mapping===4){
            const progress=milestones(content,verified);
            if(Object.keys(progress).length)v2.wardrobeProgress=progress;
        }
        const snapshot={...old,cash:v2.fullState?state.cash:v2.netCents/100,v2};
        self.postMessage({requestId,snapshot,snapshotHash:await hashBrowser(snapshot)});
    }catch(e){
        self.postMessage({requestId,error:['INCOMPATIBLE_SAVE','MIGRATION_UNAVAILABLE','HASH_MISMATCH'].includes(e.message)
            ?e.message:'HASH_MISMATCH'});
    }
};
