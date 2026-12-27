import type {Command, CityAction} from 'oot-core';
// Explicit review inventory: new commands/actions cannot silently bypass availability review.
export const commandCoverage:Record<Command['type'],'activity'|'settlement'|'disabled'>={
    city:'disabled',staff:'activity',seal:'settlement','deep-scan':'activity','reset-audit':'activity',
    campaign:'activity',office:'activity',scope:'activity',overtime:'activity',loan:'activity',repay:'activity',
    arena:'settlement',career:'settlement',restart:'settlement',advance:'settlement',choose:'settlement',accept:'activity',reject:'activity',
    deliver:'settlement',rework:'activity',clarify:'activity',respond:'activity',assign:'activity',buy:'activity',
};
export const campaignCoverage:Record<Extract<Command,{type:'campaign'}>['action'],'occupancy-or-location'|'gain-only'|'other'|'disabled'>={
    'accept-fallback':'disabled','decline-fallback':'disabled',
    pin:'other',fan:'other',policy:'other',craft:'other',equip:'other',feature:'other',expertise:'other',develop:'occupancy-or-location',
    train:'occupancy-or-location',align:'occupancy-or-location',chat:'occupancy-or-location',gift:'occupancy-or-location',
    meal:'occupancy-or-location',study:'occupancy-or-location',recall:'occupancy-or-location',story:'occupancy-or-location',expedition:'occupancy-or-location',
    tea:'gain-only',duo:'gain-only','chat-reply':'gain-only',
    'project-start':'other','project-next':'other',visit:'other',recruit:'other',unlock:'other',switch:'other',
    software:'other',hardware:'other',chapter:'other',subscribe:'other',ending:'other',endless:'other',bid:'other',challenge:'other',
};

export const cityCoverage: Record<CityAction,'disabled'> = {
    scout:'disabled','start-demo':'disabled','abandon-demo':'disabled',
    'submit-bid':'disabled','revise-bid':'disabled','withdraw-bid':'disabled',
    'defend-round':'disabled','confirm-contract':'disabled','decline-contract':'disabled',
    'respond-lead':'disabled',
};


// The R10 inventory above remains the compatibility baseline for office-2.
export function coverageFor(c:import('oot-core').Content){
    const rules=c.campaign?.city?.rules;
    const city:Record<CityAction,'disabled'|'attendance'|'demo'|'bid'|'contract'|'lead'>={...cityCoverage};
    for(const action of rules?.actions??[]){
        if(action==='respond-lead'){city[action]='lead';continue}
        city[action]=action==='scout'||action==='defend-round'?'attendance':action.endsWith('-demo')?'demo':
            action.endsWith('-bid')?'bid':'contract';
    }
    return {city,fallback:rules?'campaign':'disabled',legacyBid:rules?'disabled':'campaign'};
}
