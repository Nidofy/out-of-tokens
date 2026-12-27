import type {Content} from 'oot-core';
import arena from '../../../content/campaign/m7-arena.json';
import origins from '../../../content/campaign/m7-origins.json';
import families from '../../../content/campaign/m7-families.json';
import handover from '../../../content/campaign/m7-handover.json';
import studio from '../../../content/campaign/m7-studio.json';
import activation from '../../../content/campaign/m7-activation.json';
import {withExpansion,validateCitySlice,withMetro,withNegotiations,withCityLife} from 'oot-content/browser';
import rules from '../../../content/campaign/city-v1.json';
import templates from '../../../content/campaign/commissions-city-v1.json';
import texts from '../../../content/campaign/city-i18n-v1.json';

import data from '../../../content/campaign/city-v2.json';
import more from '../../../content/campaign/city-i18n-v2.json';

import terms from '../../../content/campaign/city-v3.json';
import options from '../../../content/campaign/city-i18n-v3.json';

import life from '../../../content/campaign/city-v4.json';
import notes from '../../../content/campaign/city-i18n-v4.json';

export function cityCatalog(content:Content){
    const metro=withMetro(content,validateCitySlice({rules,templates,texts},content),{data,texts:more});
    return withExpansion(withCityLife(withNegotiations(metro,{data:terms,texts:options}),{data:life,texts:notes}),activation,studio,handover,families,origins,arena);
}
