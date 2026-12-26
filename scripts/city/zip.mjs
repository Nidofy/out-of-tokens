// Deterministic, UTF-8 ZIP32 of an explicit file map. Store already compressed files verbatim.
import {deflateRawSync,crc32} from 'node:zlib';
import assert from 'node:assert/strict';
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16LE(n);return b};
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
export function archive(entries){
    const data=[],central=[],stamp=u16(33); // 1980-01-01, independent of the local clock
    let offset=0;
    const paths=Object.keys(entries).sort();
    assert.ok(paths.length<65535);
    for(const name of paths){
        assert.ok(!name.includes('\\')&&!name.includes(':')&&!name.split('/').some(p=>!p||p==='.'||p==='..'));
        const file=Buffer.from(name),bytes=entries[name];
        const deflated=deflateRawSync(bytes,{level:9});
        const store=deflated.length>=bytes.length;
        const contents=store?bytes:deflated;
        const fields=[u16(20),u16(0x800),u16(store?0:8),u16(0),stamp,u32(crc32(bytes)),
            u32(contents.length),u32(bytes.length),u16(file.length),u16(0)];
        const local=Buffer.concat([u32(0x04034b50),...fields,file]);
        data.push(local,contents);
        central.push(Buffer.concat([u32(0x02014b50),u16(20),...fields,u16(0),u16(0),u16(0),u32(0),u32(offset),file]));
        offset+=local.length+contents.length;
    }
    const directory=Buffer.concat(central);
    return Buffer.concat([...data,directory,u32(0x06054b50),u16(0),u16(0),u16(paths.length),u16(paths.length),
        u32(directory.length),u32(offset),u16(0)]);
}
