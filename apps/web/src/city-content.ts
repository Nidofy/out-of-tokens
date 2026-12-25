import type {Content} from 'oot-core';
import {validateCitySlice,withCity} from 'oot-content/browser';
import rules from '../../../content/campaign/city-v1.json';
import templates from '../../../content/campaign/commissions-city-v1.json';
import texts from '../../../content/campaign/city-i18n-v1.json';

export function cityCatalog(content:Content){
    return withCity(content,validateCitySlice({rules,templates,texts},content));
}
