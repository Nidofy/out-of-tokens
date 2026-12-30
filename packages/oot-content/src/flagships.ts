import type {Content} from 'oot-core';
import projects from '../../../content/campaign/projects-b1.json' with {type:'json'};
import commissions from '../../../content/campaign/commissions-m5.json' with {type:'json'};

// Select authored rows only. withExpansion validates the full combined graph
// using the same strict schemas as the existing campaign and browser host.
const ids=['canal-artisan-atlas','winter-grid','open-eval-commons'];
export const isFlagship=({id}:{id:string})=>ids.includes(id);
export const isFlagshipStep=({id}:{id:string})=>id.startsWith('m8-project-');
export const flagshipProjects=projects.filter(isFlagship);
export const flagshipSteps=commissions.filter(isFlagshipStep);

export function checkFlagships(c:Content){
    const used=new Set<string>();
    for(const [i,id] of ids.entries()){
        const d=c.campaign!.projects!.find(p=>p.id===id);
        if(!d||d.chapter!==i+2||d.requiredForChapter||d.routes.length!==2||!d.research||
           !d.reputation||!!d.oldStreetTrust!==(i===0)||!!d.honor!==(i===2))throw Error('INVALID_FLAGSHIP_PROJECT');
        for(const route of d.routes){
            if(route.steps.length!==3)throw Error('INVALID_FLAGSHIP_ROUTE');
            for(const step of route.steps){
                const t=c.commissions.find(t=>t.id===step.template)!;
                if(!isFlagshipStep(t)||used.has(t.id)||t.minChapter!==d.chapter||!t.titleEn||!t.descriptionEn||
                    (i>0&&!t.highAssurance))throw Error('INVALID_FLAGSHIP_STEP');
                used.add(t.id);
            }
        }
    }
    if(used.size!==flagshipSteps.length)throw Error('INVALID_FLAGSHIP_STEP');
}
