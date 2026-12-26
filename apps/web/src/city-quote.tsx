import type {CityPreview,CityTenderView} from 'oot-platform';

type Props={
    english:boolean;row:CityTenderView;price:number;locked:boolean;
    quote:CityPreview['quote'];onChange:(price:number)=>void;
};
const money=(cents:number)=>'¥'+(cents/100).toFixed(2);

// Values and price scores come from the same command preview as the submit button.
export function QuoteControls({english,row,price,locked,quote,onChange}:Props){
    const tr=(zh:string,en:string)=>english?en:zh;
    const range=row.pricing;
    if(!range)return null;
    const {min,max,step}=range;
    const presets=[...new Set([row.publicLowPermille,1000,max])].filter((x):x is number=>x!==undefined&&x>=min&&x<=max);
    const title=tr('报价系数','Quote');
    return <fieldset class="metro-segment-group metro-prices" data-field="price">
        <legend>{title} · {min}–{max}‰</legend>
        <div class="metro-segmented" role="group" aria-label={tr('常用报价','Quick quotes')}>
            {presets.map(n=><button class="metro-seg-btn" key={n} data-option={String(n)}
                aria-pressed={price===n} disabled={locked} onClick={()=>onChange(n)}>
                <b>{n}‰</b>
                <small>{n===row.publicLowPermille?tr('低价线','Low line'):n===max?tr('上限','Cap'):tr('原价','Base')}</small>
            </button>)}
        </div>
        <div class="metro-range">
            <button type="button" disabled={locked||price<=min} data-price-step="down"
                aria-label={tr('下调报价 ','Lower quote by ')+step+'‰'} onClick={()=>onChange(price-step)}>−</button>
            <input type="range" value={price} min={min} max={max} step={step} aria-label={title}
                aria-valuetext={price+'‰'} disabled={locked} onInput={e=>onChange(e.currentTarget.valueAsNumber)}/>
            <button type="button" disabled={locked||price>=max} data-price-step="up"
                aria-label={tr('上调报价 ','Raise quote by ')+step+'‰'} onClick={()=>onChange(price+step)}>+</button>
        </div>
        {quote&&<div class="metro-quote" aria-live="polite">
            <div><b data-price-output>{price}‰</b><strong>{tr('总额','Total')} {money(quote.feeCents)}</strong></div>
            <small>{tr('签约预付','Deposit')} {money(quote.advanceCents)} · {tr('首期罚金','Phase 1 penalty')} {money(quote.penaltyCents)}</small>
            <small>{tr('按公开区间估算价格分','Price score from the public range')} {quote.points.join('–')} / 100</small>
            {quote.belowLow&&<small class="metro-warn">{tr('低于参考档，履约可信度会降低。','Below the low line. Credibility will drop.')}</small>}
        </div>}
    </fieldset>;
}
