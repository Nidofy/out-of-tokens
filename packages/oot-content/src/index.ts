import { existsSync, readFileSync } from 'node:fs';
import type { Content } from 'oot-core';
import { validateContent, withExpansion, contentVersion, withMetro, withNegotiations, withCityLife, validateCitySlice } from './browser.js';
export { applySistersSoulPack, sistersSoulPackSchema, type SistersSoulPack } from './browser.js';
export { validateContent, validateCitySlice, cityFingerprints, type CitySlice } from './browser.js';
export function loadContent(): Content {
    const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../../content/${path}`, import.meta.url), 'utf8'));
    return validateContent({ version: contentVersion, versions: read('versions/initial.json'), commissions: read('commissions/initial.json'), events: read('events/initial.json'), balance: read('balance/standard.json') });
}
export function loadCampaignContent(): Content {
    const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../../content/${path}`, import.meta.url), 'utf8'));
    const c = loadContent();
    return validateContent({ ...c, version: 'm1-1', events: [...c.events, ...read('campaign/events-m1.json') as Content['events']], versions: read('campaign/versions-m1.json'), campaign: read('campaign/m1.json') });
}

export function loadAlphaContent(): Content {
 const read=(path:string):unknown=>JSON.parse(readFileSync(new URL(`../../../content/${path}`,import.meta.url),'utf8'));
 return validateContent({...loadContent(),version:'m2-1',versions:read('campaign/versions-m2.json'),commissions:read('campaign/commissions-m2.json'),events:read('campaign/events-m2.json'),campaign:read('campaign/m2.json')});
}

export function loadFullContent(): Content {
 const campaign=JSON.parse(readFileSync(new URL('../../../content/campaign/m5.json',import.meta.url),'utf8'));
 const read=(name:string)=>JSON.parse(readFileSync(new URL('../../../content/campaign/'+name,import.meta.url),'utf8'));
 return validateContent({...loadAlphaContent(),version:'office-2',campaign:{...campaign,living:read('living-m6.json'),office:read('office-o4a.json'),projects:read('projects-b1.json')},commissions:[...read('commissions-m5.json'),...read('commissions-b1.json')],events:read('events-m5.json')});
}


// Separate from loadFullContent until the R13 activation checkpoint.
export function loadCitySlice(){
    const read=(name:string):unknown=>JSON.parse(readFileSync(
        new URL('../../../content/campaign/'+name+'-v1.json',import.meta.url),'utf8'
    ));
    return validateCitySlice({rules:read('city'),templates:read('commissions-city'),texts:read('city-i18n')},loadFullContent());
}

export function loadCityCandidate(){
    const read=(name:string)=>JSON.parse(readFileSync(new URL('../../../content/campaign/'+name+'.json',import.meta.url),'utf8'));
    const soul=new URL('../../../content/campaign/m8-sisters-soul.json',import.meta.url);
    return withExpansion(loadLivingCityContent(),read('m7-activation'),read('m7-studio'),read('m7-handover'),read('m7-families'),read('m7-origins'),read('m7-arena'),
        existsSync(soul)?read('m8-sisters-soul'):undefined);
}

export function loadMetroContent(){
    const read=(name:string):unknown=>JSON.parse(readFileSync(
        new URL('../../../content/campaign/'+name+'-v2.json',import.meta.url),'utf8'
    ));
    return withMetro(loadFullContent(),loadCitySlice(),{data:read('city'),texts:read('city-i18n')});
}

export function loadNegotiationContent(){
    const read=(name:string):unknown=>JSON.parse(readFileSync(
        new URL('../../../content/campaign/'+name+'-v3.json',import.meta.url),'utf8'
    ));
    return withNegotiations(loadMetroContent(),{data:read('city'),texts:read('city-i18n')});
}

export function loadLivingCityContent(){
    const read=(name:string):unknown=>JSON.parse(readFileSync(
        new URL('../../../content/campaign/'+name+'-v4.json',import.meta.url),'utf8'
    ));
    return withCityLife(loadNegotiationContent(),{data:read('city'),texts:read('city-i18n')});
}
