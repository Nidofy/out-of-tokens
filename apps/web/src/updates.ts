export function waitingUpdate(reg: Pick<ServiceWorkerRegistration,'waiting'>, controlled: boolean) {
 return controlled && reg.waiting?.state === 'installed' ? reg.waiting : null;
}
export function activateUpdate(worker: ServiceWorker, service: Pick<ServiceWorkerContainer,'addEventListener'|'removeEventListener'>, reload:()=>void) {
 if(worker.state==='activated'){reload();return;}
 if(worker.state==='redundant')return;
 const done=()=>{service.removeEventListener('controllerchange',done);worker.removeEventListener?.('statechange',onState);reload();};
 const onState=()=>{if(worker.state==='redundant'){service.removeEventListener('controllerchange',done);worker.removeEventListener?.('statechange',onState);}};
 service.addEventListener('controllerchange',done,{once:true});
 worker.addEventListener?.('statechange',onState);
 worker.postMessage({type:'ACTIVATE'});
}
