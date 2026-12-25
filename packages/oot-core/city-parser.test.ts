import {expect, test} from 'vitest';
import {parseCity} from './src/city/preview.js';

const identity={type:'city',tenderId:'t',expectedVersion:0};
test('A04 city commands retain only validated own fields, detached down to each member',()=>{
    const member={character:'qwen',role:'worker',mode:'cloud'};
    const input=Object.assign(Object.create({assetId:'inherited'}) as object,
        {...identity,action:'start-demo',style:'technical',tier:'standard',team:[member]});
    const expected=structuredClone(input);
    const command=parseCity(input);
    expect(command).not.toBe(input);
    expect(command).not.toHaveProperty('assetId');
    expect(Object.getPrototypeOf(command)).toBe(Object.prototype);
    member.character='changed';
    input.team.pop();
    input.style='local';
    expect(command).toStrictEqual(expected);
});

test('A04 defense ignores inherited roles and rejects duplicate own roles',()=>{
    const fields={...identity,action:'defend-round',round:1,optionId:'written'};
    for(const proto of [{speakerId:'a',leadId:'a'},{get leadId(){throw Error('inherited');}}]){
        const input=Object.assign(Object.create(proto) as object,fields,{speakerId:'a'});
        const result=parseCity(input);
        expect(result).not.toHaveProperty('leadId');
        expect(result).toStrictEqual({...fields,speakerId:'a'});
    }
    expect(()=>parseCity({...fields,speakerId:'a',leadId:'a'})).toThrow('INVALID_CITY_COMMAND');
});
