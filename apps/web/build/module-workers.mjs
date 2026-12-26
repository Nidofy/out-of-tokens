import {resolve,dirname} from 'node:path';
// Treat the two module workers as separate entries in the production graph.
// Vite still owns ?worker&url in development and in the isolated profiling build.
const sharedEntry='\0oot-module-worker:';
export const moduleWorkers={
    name:'oot-module-workers',apply:'build',enforce:'pre',
    resolveId(id,importer){
        if(!importer||!['./experience-worker.ts?worker&url','./save-encoder-worker.ts?worker&url'].includes(id))return;
        return sharedEntry+resolve(dirname(importer),id.split('?')[0]).replaceAll('\\','/');
    },
    load(id){
        if(!id.startsWith(sharedEntry))return;
        const ref=this.emitFile({type:'chunk',id:id.slice(sharedEntry.length)});
        return 'export default import.meta.ROLLUP_FILE_URL_'+ref+';';
    }
};
