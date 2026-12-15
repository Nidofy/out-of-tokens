import {expect,test,vi} from 'vitest';
import {createActorAnchors,createCameraPresenter,officeCamera,separateOfficeLabels} from './src/office-scene-spec.js';

test('the canvas bounds are the exact clip for both actors and labels at all camera settings',()=>{
 for(const [width,height] of [[1280,720],[790,980],[375,812],[959.5,619.25]] as const)
 for(const zone of ['overview','work-left','work-right','meeting','lounge'] as const)
 for(const focus of [null,{x:530,y:210}])
 for(const zoom of [1,1.23,1.5]){
  expect(officeCamera(width,height,zone,focus,zoom,{x:-200,y:42}).clip).toEqual({x:0,y:0,width,height});
 }
});

test('stationary camera leaves the DOM clean, moving camera and resize update the transform',()=>{
 const move=vi.fn(),present=createCameraPresenter(move);
 const camera=officeCamera(1280,720,'overview');
 present(camera);
 present({...camera});
 expect(move).toHaveBeenCalledTimes(1);
 for(const key of ['scale','x','y'] as const){
  camera[key]+=0.00001;
  present(camera);
 }
 expect(move).toHaveBeenCalledTimes(4);
 const resized=officeCamera(720,1280,'meeting',null,1.3);
 present(resized);
 expect(move).toHaveBeenLastCalledWith(resized);
 expect(move).toHaveBeenCalledTimes(5);
});

test('head positions drive only the subscribed bubble, replay the latest map and clear lost actors',()=>{
 const feed=createActorAnchors(),initial={x:4,y:12,visible:true};
 feed.publish({a:initial});
 const render=vi.fn(),unbind=feed.subscribe(render);
 expect(render).toHaveBeenCalledWith({a:initial});
 feed.publish({a:{...initial}});
 expect(render).toHaveBeenCalledTimes(1);
 feed.publish({a:{...initial,x:5}});
 feed.publish({a:{...initial,x:5,y:13}});
 feed.publish({a:{...initial,x:5,y:13,visible:false}});
 feed.publish({b:initial});
 feed.publish({});
 expect(render).toHaveBeenCalledTimes(6);
 expect(render).toHaveBeenLastCalledWith({});
 unbind();
 feed.publish({a:initial,b:initial});
 expect(render).toHaveBeenCalledTimes(6);
 expect(feed.read()).toEqual({a:initial,b:initial});
 const next=vi.fn(),leave=feed.subscribe(next);
 expect(next).toHaveBeenCalledWith(feed.read());
 leave();
});

test('face avoidance keeps stable tie order and computes at most one distance per candidate',()=>{
 const base={id:'a',x:128,y:110,width:20,height:20};
 const face={x:118,y:110,width:20,height:20};
 const tied=separateOfficeLabels([base],400,300,[face]);
 expect(tied).toEqual([{...base,x:105}]);
 const rows=Array.from({length:12},(_,i)=>({...base,id:String(i),x:75+i*46}));
 const faces=rows.map(r=>({...face,x:r.x-10}));
 const distance=vi.spyOn(Math,'hypot');
 try{
  const result=separateOfficeLabels(rows,640,320,faces);
  expect(result).toHaveLength(12);
  expect(distance.mock.calls.length).toBeLessThanOrEqual(4*(12*12+11*12/2));
 }finally{distance.mockRestore();}
});
