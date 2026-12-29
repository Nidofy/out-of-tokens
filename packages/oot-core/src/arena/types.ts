export type Cup='bridge'|'soccer'|'tron'|'tactics'|'boss';
export type Tier='quick'|'standard'|'local'|'full'|'ticket';
export type Move='strip'|'guard'|'cable'|'wall'|'wing'|'link'|TronEnd['move']|TacticsEnd['move']|BossEnd['move'];
export type Weather='sun'|'breeze'|'gale';
export type Shape='press'|'block'|'compact';
export type ArenaCommand=
    | {type:'arena';action:'enter';cup:Cup;team:string[];tier:Tier;format?:RaceFormat}
    | {type:'arena';action:'play';id:string;move:Move};

export type CupRules={id:Cup;min:number;max:number;moves:Move[]};
export type Fee={id:Tier;energy:number;tokens:number;cash:number;power:number};
export type ArenaRules={revision:number;cups:CupRules[];fees:Fee[]};
export type Player={
    outfit?:import('../model.js').OutfitSeriesId;
    accessory?:import('../model.js').UniversalAccessoryId;
    id:string;look:string;version:string;reason:number;create:number;code:number;speed:number;stability:number;
    recall:number;planner:boolean;boosted:boolean
};
export type Team={players:Player[];kin:boolean;duo:boolean;power:number};
export type Bill=Fee&{
    cost:number;quota:number;purchased:number;local:number;electricity:number;
    monday:number;blocked:'cash'|'cloud'|'local'|'ticket'|null
};
export type Rider={
    id:string;energy:number;busy:string|null;owner:string|null;kit:string|null;planner:boolean
};

export type Trial={load:number;cost:number;limit:number;points:number;rivalCost:number;rivalLimit:number;rivalPoints:number};
export type Bridge={
    cup:'bridge';weather:Weather;cost:number;limit:number;required:number[];
    trials:Trial[];home:number;away:number;
};
export type Soccer={
    cup:'soccer';shape:Shape;depth:number;space:number;pace:number;coordination:number;
    home:number;away:number;table:number;opponent:number;
};
export type RaceFormat='duel'|'four';
export type Circuit='lanes'|'bowl'|'pincer';
export type Formation='armor'|'riders';
export type Side={lane:number;claims:number[];trail:number[];stamps:number[]};
export type Standings={
    home:number;away:number;rank:number;leader:number;cut:number;gap:number;order:number[];
};
export type Tron=Standings&{
    cup:'tron';format:RaceFormat;circuit:Circuit;width:number;height:number;
    sides:Side[];record:number;pace:number;control:number;bonus:number
};
export type TronEnd=Standings&{
    cup:'tron';move:'cut'|'edge'|'dash';sides:Side[];diagonal:boolean;target:number;
    blocked:number;qualified:boolean;record:boolean;bonus:number;fill:number;
};
export type Tactics={
    cup:'tactics';tell:Formation;swapCost:number;command:number;charge:number;
    home:number;away:number
};
export type TacticsEnd={
    cup:'tactics';move:'bait'|'fort'|'switch';formation:Formation;
    swapped:boolean;read:boolean;power:number;guard:number;home:number;away:number;
};
export type Injury={id:string;damage:number};
export type Boss={
    cup:'boss';home:number;away:number;life:number;damage:number;hazards:Injury[];
    chain:'planner'|'family'|'duo'|'none';weakness:number;strike:number;
};
export type RaidBeat={stage:1|2;dealt:number;hit:number;friendly:number;home:number;away:number};
export type BossEnd={
    cup:'boss';move:'ward'|'combo'|'greed';rate:number;friendly:number;
    stage:1|2;beats:RaidBeat[];first:boolean;second:boolean;wipe:boolean;home:number;away:number;
    guest:string;grant:boolean;
};
export type Board=Bridge|Soccer|Tron|Tactics|Boss;
export type BridgeEnd={
    cup:'bridge';move:'strip'|'guard'|'cable';percent:number;limit:number;failed:number[];
    trials:Trial[];home:number;away:number
};
export type SoccerEnd={
    cup:'soccer';move:'wall'|'wing'|'link';attack:number;target:number;
    goals:number;conceded:number;home:number;away:number;table:number;opponent:number
};
export type Outcome=BridgeEnd|SoccerEnd|TronEnd|TacticsEnd|BossEnd;
export interface Match {
    id:string; run:number; slot:number; season:number; weekend:number; rival:number; seedRank:number;
    team:Team; bill:Bill; board:Board
}
export type Replay={
    match:Match;end:Outcome;won:boolean;draw:boolean;basin:boolean;
    delta:number;rating:number;prizes:string[];mood:number
};
// One entry per quarterly raid, keyed by run and weekend like the match.
export type HallAlbum=Record<string,Replay>;
export type ArenaState={
    rng:number;entries:number;ratingBT:number;ticketSeason:number;
    prizes:string[];history:Replay[];stars:number;best:Record<RaceFormat,number>;album:HallAlbum;
    active?:{match:Match;secret:number}
};
