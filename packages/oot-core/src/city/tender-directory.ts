import type {CityState,TenderState} from './model.js';

// Transient indexes are only attached to an exclusive transaction. A tender
// changes status in place. An insertion must also invalidate the sorted list.
interface Index {all:TenderState[];pending:TenderState[]}
const privateCities=new WeakMap<CityState,Index|null>();
export function startCityIndex(city?:CityState){
    if(city&&!privateCities.has(city))privateCities.set(city,null);
}
export function closeCityIndex(city?:CityState){
    if(city)privateCities.delete(city);
}
export function insertTender(city:CityState,t:TenderState){
    city.tenders[t.id]=t;
    if(privateCities.has(city))privateCities.set(city,null);
}
const live=(t:TenderState)=>!t.marketResolved||t.status==='signed'||t.status==='building'||t.status==='ready';
export function refreshCityIndex(city?:CityState){
    if(!city)return;
    const current=privateCities.get(city);
    if(current===undefined){startCityIndex(city);return;}
    if(!current)return;
    const rows=current.pending;
    let n=0;
    for(const row of rows)if(live(row))rows[n++]=row;
    rows.length=n;
}
function sorted(city:CityState){
    return Object.keys(city.tenders).sort().map(id=>city.tenders[id]!);
}
function index(city:CityState){
    let table=privateCities.get(city);
    if(table===null){
        const all=sorted(city);
        table={all,pending:all.filter(live)};
        privateCities.set(city,table);
    }
    return table;
}
export const ordered=(city:CityState)=>index(city)?.all??sorted(city);
export const pendingTenders=(city:CityState)=>index(city)?.pending??sorted(city);
export const demoCandidates=(city:CityState)=>index(city)?.pending??Object.values(city.tenders);
