import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

// Preserve local dependency license texts verbatim. Include build-only notices
// as well, since a transitive package may be bundled into a shared chunk.
export function notices(add,sha){
    const licensed=new Set(),seen=new Map();
    function license(dir){
        const files=readdirSync(dir,{withFileTypes:true});
        const texts=files.filter(e=>e.isFile()&&/^(license|licence|copying|notice)(\.|$)/i.test(e.name));
        if(!texts.length||!files.some(x=>x.name==='package.json'))return;
        const {name,version}=JSON.parse(readFileSync(join(dir,'package.json'),'utf8'));
        if(!name||!version)return;
        const prefix=(name+'-'+version).replace(/[^a-zA-Z0-9_@+-]/g,'_');
        for(const entry of texts){
            const output='notices/dependencies/'+prefix+'/'+entry.name;
            const bytes=readFileSync(join(dir,entry.name));
            if(seen.has(output))assert.equal(seen.get(output),sha(bytes),name);
            else{add(output,bytes);seen.set(output,sha(bytes))}
            licensed.add(name);
        }
    }
    const folders=path=>readdirSync(path,{withFileTypes:true})
        .filter(f=>f.isDirectory()&&!f.isSymbolicLink()).map(f=>f.name).sort();
    const modules='node_modules/.pnpm';
    for(const entry of folders(modules)){
        if(entry==='node_modules'||!folders(join(modules,entry)).includes('node_modules'))continue;
        const root=join(modules,entry,'node_modules');
        for(const sub of folders(root)){
            const base=join(root,sub);
            if(sub.startsWith('@'))for(const pkg of folders(base))license(join(base,pkg));
            else license(base);
        }
    }
    for(const main of ['preact','pixi.js'])assert.ok(licensed.has(main),'LICENSE_REQUIRED '+main);
    const provenance={};
    for(const folder of folders('art')){
        const path='art/'+folder+'/manifest.json';
        if(readdirSync('art/'+folder).includes('manifest.json'))provenance[path]=sha(readFileSync(path));
    }
    add('notices/art-provenance.json',JSON.stringify(provenance,null,2)+'\n');
    add('notices/README.txt',[
        '美术沿用项目既有素材。算力城没有新增外部图片或录音。',
        '美术来源对应源代码提交中的 art 目录，原始清单路径和 SHA-256 记录在 art-provenance.json。',
        '随包许可见 web/art/ai-village/LICENSE.txt 与 web/PAPER-DOLL-LICENSE.txt。',
        'dependencies 保留锁定安装中找到的第三方原始许可文本，含构建工具。收录不表示该依赖已进入运行包。',
        'This is a superset of third-party notices including build-time tools. See manifest.json for the exact delivered files.',
        ''
    ].join('\n'));
    return {notices:seen.size,provenance:Object.keys(provenance).length};
}
