import {GameSession as Old} from '../../../../../../artifacts/t4-8d38153-26/tree/packages/oot-platform/dist/index.js';
import {loadMetroContent as oldContent} from '../../../../../../artifacts/t4-8d38153-26/tree/packages/oot-content/dist/index.js';
import {restore as oldRestore,hashRules as oldHashRules} from '../../../../../../artifacts/t4-8d38153-26/tree/packages/oot-persistence/dist/index.js';
import {restore,hashRules,replay,hash,save} from '../../../../../packages/oot-persistence/dist/index.js';
import {loadMetroContent} from '../../../../../packages/oot-content/dist/index.js';
import {readFileSync} from 'node:fs';
const prev=oldContent(),next=loadMetroContent();
const session=new Old(prev,41);
const start=readFileSync('harness/m6/scenarios/metro/start.json','utf8');
await session.importSave(start);
const initial=JSON.parse(start);
console.log('initial',initial.engineVersion, initial.contentVersion, initial.seed,oldHashRules(prev),hashRules(next));
for(let i=0;i<75;i++){
 const res=session.send(session.view.pending?{type:'choose',index:0}:{type:'advance'});
 if(res.error){console.log('stopped',res.error);break}
 const raw=await session.exportSave();
 const prevState=oldRestore(prev,raw).state;
 try{restore(next,raw)}catch(e){const a=JSON.parse(raw);const n=replay(next,a.seed,a.commands,a.baseSnapshot);console.log('mismatch',i+1,prevState.absoluteSlot,e.message,a.commands.map(x=>x.type),a.engineVersion,a.contentVersion);const now=save(next,a.seed,a.commands,n,a.baseSnapshot);console.log('sameShaRoundTrip',hash(restore(next,now).state)===hash(n));for(const r of Object.values(n.campaign.city.rivals)){if(r.trustByClient)console.log('trust',r.id,r.trustByClient);delete r.trustByClient};console.log('otherFieldsEqual',hash(n)===hash(prevState));break;}
}
