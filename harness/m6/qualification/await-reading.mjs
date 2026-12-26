import {setTimeout as pause} from 'node:timers/promises';

// Await a resolved browser reading. In particular, a pending promise that
// ultimately resolves to false must never be treated as a positive reading.
export async function waitForReading(read,label,timeout=30000){
    const until=performance.now()+timeout;
    do{
        const value=await read();
        if(value)return value;
        await pause(30);
    }while(performance.now()<until);
    throw Error('MISSING_OBSERVATION '+label);
}
