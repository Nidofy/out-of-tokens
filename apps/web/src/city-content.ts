import type {Content} from 'oot-core';
import {validateCitySlice,withMetro} from 'oot-content/browser';
import rules from '../../../content/campaign/city-v1.json';
import templates from '../../../content/campaign/commissions-city-v1.json';
import texts from '../../../content/campaign/city-i18n-v1.json';

import data from '../../../content/campaign/city-v2.json';
import more from '../../../content/campaign/city-i18n-v2.json';

export function cityCatalog(content:Content){
    return withMetro(content,validateCitySlice({rules,templates,texts},content),{data,texts:more});
}
