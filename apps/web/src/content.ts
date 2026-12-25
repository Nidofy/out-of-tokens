import living from '../../../content/campaign/living-m6.json';
import office from '../../../content/campaign/office-o4a.json';
import {validateContent,validateCitySlice,withCity} from 'oot-content/browser';
import versions from '../../../content/campaign/versions-m2.json';
import commissions from '../../../content/campaign/commissions-m5.json';
import events from '../../../content/campaign/events-m5.json';
import campaign from '../../../content/campaign/m5.json';
import projects from '../../../content/campaign/projects-b1.json';
import chapterCommissions from '../../../content/campaign/commissions-b1.json';
import balance from '../../../content/balance/standard.json';
export const content=validateContent({version:'office-2',versions,commissions:[...commissions,...chapterCommissions],events,campaign:{...campaign,projects,office,living},balance});


export async function loadCityCandidate(){
    const [rules,templates,texts]=await Promise.all([
        import('../../../content/campaign/city-v1.json'),
        import('../../../content/campaign/commissions-city-v1.json'),
        import('../../../content/campaign/city-i18n-v1.json')
    ]);
    return withCity(content,validateCitySlice({rules:rules.default,templates:templates.default,texts:texts.default},content));
}

// Only requested explicitly by the migration host.
export const loadLegacyExporter=()=>import('./legacy-export-host.js');
