import test from 'node:test';
import assert from 'node:assert/strict';
import {isNativeAuthRuntime,completeNativeAuthentication,leaveNativeAuthentication} from '../src/native-auth-navigation.ts';

test('native auth refreshes session before routes and permits repeated login/logout without duplicate departures',async()=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,'location');
  Object.defineProperty(globalThis,'location',{value:new URL('http://acde.local'),configurable:true});
  const events:string[]=[];
  const router={replace:(path:string)=>events.push(path),refresh:()=>events.push('refresh')};
  try{
    assert.equal(isNativeAuthRuntime(),true);
    let ready!:(valid:boolean)=>void;
    const pending=completeNativeAuthentication(router,'/',()=>new Promise<boolean>(r=>{ready=r;}));
    assert.deepEqual(events,[]);
    ready(true);assert.equal(await pending,true);
    leaveNativeAuthentication(router,'/login?logout=true');
    leaveNativeAuthentication(router,'/login?callbackUrl=late');
    assert.deepEqual(events,['/','refresh','/login?logout=true','refresh']);
    assert.equal(await completeNativeAuthentication(router,'/recipes/fixture',async()=>true),true);
    leaveNativeAuthentication(router,'/login?logout=true');
    assert.deepEqual(events.slice(-4),['/recipes/fixture','refresh','/login?logout=true','refresh']);
    Object.defineProperty(globalThis,'location',{value:new URL('https://example.test'),configurable:true});
    const count=events.length;
    assert.equal(await completeNativeAuthentication(router,'/',async()=>{throw Error('browser must not refetch');}),false);
    assert.equal(events.length,count);
    assert.equal(isNativeAuthRuntime('http://acde.local.evil.test'),false);
    assert.equal(isNativeAuthRuntime('https://acde.local'),false);
    Object.defineProperty(globalThis,'location',{value:new URL('http://acde.local'),configurable:true});
    await assert.rejects(completeNativeAuthentication(router,'/',async()=>false));
    assert.equal(events.length,count);
    await assert.rejects(completeNativeAuthentication(router,'/',async()=>{throw Error('session unavailable');}));
    assert.equal(events.length,count);
  }finally{if(saved)Object.defineProperty(globalThis,'location',saved);else Reflect.deleteProperty(globalThis,'location');}
});
