// Indices in windows count commands. The initial state has prefix zero.
// A step mismatch cannot hide an earlier boundary mismatch on either side.
export function firstDifference(expected,actual){
    const length=expected.steps.length;
    let issue;
    for(let i=0;i<Math.max(length,actual.steps.length);i++){
        const a=expected.steps[i],b=actual.steps[i];
        if(a!==b){
            issue={prefix:Math.min(i+1,length),kind:'step',expected:a??null,actual:b??null};
            break;
        }
    }
    for(let i=0;i<Math.max(expected.windows.length,actual.windows.length);i++){
        const a=expected.windows[i],b=actual.windows[i];
        if(JSON.stringify(a)===JSON.stringify(b))continue;
        const prefix=Math.min(a?.[0]??length,b?.[0]??length);
        if(!issue||prefix<issue.prefix)
            return {prefix,kind:'window',expected:a??null,actual:b??null};
        break;
    }
    return issue??{prefix:length,kind:'length or encoding'};
}
