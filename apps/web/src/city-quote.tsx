import type {CityPreview,CityTenderView} from 'oot-platform';
import {GameGlyph} from './game-glyphs.js';
import {buildTipText,formatDiscountPermille,formatDiscountRangePermille} from './tooltip-copy.js';

type Props={
    english:boolean;row:CityTenderView;price:number;locked:boolean;
    quote:CityPreview['quote'];onChange:(price:number)=>void;
};
const money=(cents:number)=>'¥'+(cents/100).toFixed(2);

/**
 * UI 3.1 Three-Detent Brass Quote Lever + Percentage Slider (`QuoteControls`).
 * Zero raw `‰` permilles — uses intuitive fold/discount labels with `SmartTooltip` score preview.
 */
export function QuoteControls({english,row,price,locked,quote,onChange}:Props){
    const tr=(zh:string,en:string)=>english?en:zh;
    const range=row.pricing;
    if(!range)return null;
    const {min,max,step}=range;
    const presets=[...new Set([row.publicLowPermille,1000,max])].filter((x):x is number=>x!==undefined&&x>=min&&x<=max);
    const title=tr('报价档位','Quote tier');
    const stepLabel=english?`${step/10}%`:`${(step/100).toFixed(step%100===0?0:1)} 折`;

    return <fieldset class="metro-segment-group metro-prices" data-field="price">
        <legend>{title} · {formatDiscountRangePermille(min,max,english)}</legend>
        <div class="metro-segmented" role="group" aria-label={tr('三档黄铜报价拨杆','Three-detent brass quote lever')}>
            {presets.map(n=><button type="button" class="metro-seg-btn" key={n} data-option={String(n)}
                aria-pressed={price===n} disabled={locked}
                data-tip={buildTipText({
                    title:formatDiscountPermille(n,english),
                    lines:[
                        n===row.publicLowPermille?tr('冲标低价线：价格分占优，再低将折损可信度','Competitive low line: high price score without credibility penalty'):
                        n===max?tr('预算封顶线：单期收益最高，价格分偏保守','Budget ceiling: maximum payout within hard cap'):
                        tr('标准基准价：平衡收益与评标竞争力','Standard base quote: balanced payout & score')
                    ]
                })}
                onClick={()=>onChange(n)}>
                <b>{formatDiscountPermille(n,english)}</b>
                <small>{n===row.publicLowPermille?tr('冲标档','Low line'):n===max?tr('溢价上限','Cap'):tr('基准原价','Base')}</small>
            </button>)}
        </div>
        <div class="metro-range">
            <button type="button" disabled={locked||price<=min} data-price-step="down"
                aria-label={tr('下调报价 ','Lower quote by ')+stepLabel} onClick={()=>onChange(price-step)}>−</button>
            <input type="range" value={price} min={min} max={max} step={step} aria-label={title}
                aria-valuetext={formatDiscountPermille(price,english)} disabled={locked} onInput={e=>onChange(e.currentTarget.valueAsNumber)}/>
            <button type="button" disabled={locked||price>=max} data-price-step="up"
                aria-label={tr('上调报价 ','Raise quote by ')+stepLabel} onClick={()=>onChange(price+step)}>+</button>
        </div>
        {quote&&<div class="metro-quote" aria-live="polite"
            data-tip={buildTipText({
                title:tr('报价条款与价格分预估','Quote terms & price score'),
                tag:formatDiscountPermille(price,english),
                lines:[
                    `${tr('合同总额','Contract total')}: ${money(quote.feeCents)}`,
                    `${tr('签约预付','Deposit')}: ${money(quote.advanceCents)}`,
                    `${tr('首期违约罚金','Phase 1 penalty')}: ${money(quote.penaltyCents)}`,
                    `${tr('预估价格分','Est. price score')}: ${quote.points.join('–')} / 100`
                ],
                note:quote.belowLow?tr('⚠️ 低于参考低价线，评标履约可信度分将下降','⚠️ Below reference low line — lowers credibility score'):undefined
            })}>
            <div>
                <b data-price-output>{formatDiscountPermille(price,english)}</b>
                <strong>{money(quote.feeCents)}</strong>
            </div>
            {quote.belowLow&&<small class="metro-warn"><GameGlyph name="warning" size={13}/> {tr('低于参考线，折损可信度','Below low line — lowers credibility')}</small>}
        </div>}
    </fieldset>;
}
