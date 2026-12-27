export type Cup='bridge'|'soccer';
export type Tier='quick'|'standard'|'local'|'full'|'ticket';
export type Move='strip'|'guard'|'cable'|'wall'|'wing'|'link';
export type Weather='sun'|'breeze'|'gale';
export type Shape='press'|'block'|'compact';
export type ArenaCommand=
    | {type:'arena';action:'enter';cup:Cup;team:string[];tier:Tier}
    | {type:'arena';action:'play';id:string;move:Move};

export type CupRules={id:Cup;min:number;max:number;moves:Move[]};
export type Fee={id:Tier;energy:number;tokens:number;cash:number;power:number};
export type ArenaRules={revision:number;cups:CupRules[];fees:Fee[]};
export type Player={
    id:string;look:string;version:string;reason:number;create:number;code:number;speed:number;stability:number;
    recall:number;planner:boolean
};
export type Team={players:Player[];kin:boolean;duo:boolean;power:number};
export type Bill=Fee&{
    cost:number;quota:number;purchased:number;local:number;electricity:number;
    monday:number;blocked:'cash'|'cloud'|'local'|'ticket'|null
};
export type Rider={
    id:string;energy:number;busy:string|null;owner:string|null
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
export type Board=Bridge|Soccer;
export type BridgeEnd={
    cup:'bridge';move:'strip'|'guard'|'cable';percent:number;limit:number;failed:number[];
    trials:Trial[];home:number;away:number
};
export type SoccerEnd={
    cup:'soccer';move:'wall'|'wing'|'link';attack:number;target:number;
    goals:number;conceded:number;home:number;away:number;table:number;opponent:number
};
export type Outcome=BridgeEnd|SoccerEnd;
export interface Match {
    id:string; slot:number; season:number; weekend:number; rival:number; seedRank:number;
    team:Team; bill:Bill; board:Board
}
export type Replay={
    match:Match;end:Outcome;won:boolean;draw:boolean;basin:boolean;
    delta:number;rating:number;prizes:string[];mood:number
};
export type ArenaState={
    rng:number;entries:number;ratingBT:number;ticketSeason:number;
    prizes:string[];history:Replay[];
    active?:{match:Match;secret:number}
};
