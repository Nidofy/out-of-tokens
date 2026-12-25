import type { CityAction, CityCommand, FallbackOffer } from './model.js';

// Inspect the original payload: structuredClone and JSON can silently drop keys.
type Fields = Record<string, unknown>;
type Validator = (value: unknown) => boolean;
type Shape = Record<string, Validator>;
const id: Validator = v => typeof v === 'string' && v.trim().length > 0;
const version: Validator = v => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const price: Validator = v => typeof v === 'number' && v >= 800 && v <= 1400 && v % 10 === 0;
const oneOf = (...choices:string[]): Validator => v => typeof v === 'string' && choices.includes(v);
const style = oneOf('experience','technical','local');
const tier = oneOf('concept','standard','deep');
const focus = oneOf('tech-dd','coffee-chat','market-research');
const round: Validator = v => v === 1 || v === 2 || v === 3;

function matches(v: Fields, required: Shape, optional: Shape = {}): boolean {
    if (Array.isArray(v)) return false;
    for (const key of Reflect.ownKeys(v)) {
        if (typeof key !== 'string') return false;
        const prop = Object.getOwnPropertyDescriptor(v,key);
        const check = Object.hasOwn(required,key) ? required[key] : Object.hasOwn(optional,key) ? optional[key] : undefined;
        if (!prop?.enumerable || !('value' in prop) || !check?.(prop.value)) return false;
    }
    return Object.keys(required).every(k=>Object.hasOwn(v,k));
}

function team(value: unknown): boolean {
    if (!Array.isArray(value) || value.length < 1 || value.length > 2) return false;
    if (Reflect.ownKeys(value).length !== value.length + 1) return false;
    const seen = new Set<string>();
    for (let i=0; i<value.length; i++) {
        const slot=Object.getOwnPropertyDescriptor(value,i);
        if (!slot?.enumerable || !('value' in slot)) return false;
        const member=slot.value;
        if (!member || typeof member !== 'object' || !matches(member,{
            character:id, role:oneOf('worker'), mode:oneOf('cloud','local'),
        }) || seen.has(member.character)) return false;
        seen.add(member.character);
    }
    return true;
}

const actions: Record<CityAction, {required: Shape; optional?: Shape}> = {
    scout: {required:{actorId:id,focus}},
    'start-demo': {required:{style,tier,team},optional:{assetId:id}},
    'abandon-demo': {required:{}},
    'submit-bid': {required:{pricePermille:price}},
    'revise-bid': {required:{pricePermille:price}},
    'withdraw-bid': {required:{}},
    'defend-round': {required:{round,optionId:id},optional:{speakerId:id,leadId:id}},
    'confirm-contract': {required:{}},
    'decline-contract': {required:{}},
    'respond-lead': {required:{leadId:id,choice:oneOf('inspect','keep','rest')}},
};

// Shape only. No access to the world, private terms, balances or random streams.
export function parseCity(v: Fields): CityCommand {
    const action: unknown = Object.getOwnPropertyDescriptor(v,'action')?.value;
    if (typeof action !== 'string' || !Object.hasOwn(actions,action)) throw Error('INVALID_CITY_COMMAND');
    const shape = actions[action as CityAction];
    const required: Shape = {type:oneOf('city'),action:oneOf(action),expectedVersion:version,...shape.required};
    if (action !== 'respond-lead') required.tenderId=id;
    if (!matches(v,required,shape.optional)) throw Error('INVALID_CITY_COMMAND');
    const command = {...v} as CityCommand;
    if (command.action === 'defend-round' && Object.hasOwn(command,'speakerId') &&
        Object.hasOwn(command,'leadId') && command.speakerId === command.leadId) {
        throw Error('INVALID_CITY_COMMAND');
    }
    if (command.action === 'start-demo') {
        // Do not retain the caller's array, iterator, prototype or member references.
        const members: typeof command.team = [];
        for (let i=0; i<command.team.length; i++) members.push({...command.team[i]!});
        command.team=members;
    }
    return command;
}

// R10 never fabricates an invitation, a date or an active city, even for a test state.
export function closedChapterOffers(): { fallbackOffer: FallbackOffer | null; nextFallbackCheckSlot: number | null } {
    return {fallbackOffer:null,nextFallbackCheckSlot:null};
}
