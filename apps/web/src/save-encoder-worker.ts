import {createWorkerSaveEncoder} from 'oot-platform/worker';
import type {SaveInput} from 'oot-platform/worker';

export interface SaveEncoderWorkerRequest {
 id:number;
 input:SaveInput;
}

export interface SaveEncoderWorkerResponse {
 id:number;
 text?:string;
 error?:string;
}

const scope=globalThis as unknown as {
 onmessage:((e:MessageEvent<SaveEncoderWorkerRequest>)=>void)|null;
 postMessage:(data:SaveEncoderWorkerResponse)=>void;
};

// One verified prefix belongs to this worker and dies with it.
const encoder=createWorkerSaveEncoder();
scope.onmessage=e=>{
 const {id,input}=e.data;
 void encoder.encode(input).then(
  text=>scope.postMessage({id,text}),
  err=>scope.postMessage({id,error:err instanceof Error?err.message:String(err)})
 );
};
