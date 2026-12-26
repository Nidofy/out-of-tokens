import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import ts from 'typescript';
import {expect,test} from 'vitest';

const get=(name:string)=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8');
const {coreAssets}=JSON.parse(get('offline-assets.json')) as {coreAssets:string[]};

test('X04 · the installed module workers use separate entries and shared cached imports',()=>{
    const entry=(name:string)=>{
        const matches=coreAssets.filter(path=>path.startsWith('assets/'+name+'-')&&path.endsWith('.js'));
        expect(matches).toHaveLength(1);
        return matches[0]!;
    };
    const imports=(file:string)=>ts.preProcessFile(get(file),true,true).importedFiles
        .map(row=>posix.join(posix.dirname(file),row.fileName));
    const shell=entry('index');
    const main=new Set(imports(shell));
    for(const role of ['experience','save-encoder']){
        const worker=entry(role+'-worker');
        expect(get(shell)).toContain(posix.basename(worker));
        expect(main.has(worker)).toBe(false);
        const dependencies=new Set(imports(worker));
        for(const path of dependencies){
            expect(coreAssets).toContain(path);
            expect(path).not.toMatch(/legacy|secondary-panels/);
            expect(path).not.toBe(shell);
            expect(path).not.toBe(worker);
            for(const dep of imports(path))dependencies.add(dep);
        }
        expect([...dependencies].some(name=>main.has(name))).toBe(true);
    }
});
