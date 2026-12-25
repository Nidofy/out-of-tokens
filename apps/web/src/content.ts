import living from '../../../content/campaign/living-m6.json';
import office from '../../../content/campaign/office-o4a.json';
import type {Content} from 'oot-core';
import {cityCatalog} from './city-content.js';
import {validateContent} from 'oot-content/browser';
import versions from '../../../content/campaign/versions-m2.json';
import commissions from '../../../content/campaign/commissions-m5.json';
import events from '../../../content/campaign/events-m5.json';
import campaign from '../../../content/campaign/m5.json';
import projects from '../../../content/campaign/projects-b1.json';
import chapterCommissions from '../../../content/campaign/commissions-b1.json';
import balance from '../../../content/balance/standard.json';
export const content=validateContent({version:'office-2',versions,commissions:[...commissions,...chapterCommissions],events,campaign:{...campaign,projects,office,living},balance});


export async function loadCityCandidate(){return cityCatalog(content)}

// Use the same validated catalog for standalone Web and its assignment worker.
// Keep the original catalog for the embedded host and pre-city lab sessions.
let full:Content|undefined;
export function campaignContent(){
    return full??=cityCatalog(content);
}
export function assignmentContent(version:string){
    return version===content.version?content:campaignContent();
}

// Only requested explicitly by the migration host.
export const loadLegacyExporter=()=>import('./legacy-export-host.js');
