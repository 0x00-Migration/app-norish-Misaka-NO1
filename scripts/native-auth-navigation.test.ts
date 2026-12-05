import test from 'node:test';
import assert from 'node:assert/strict';
import {isNativeAuthRuntime,completeNativeAuthentication,leaveNativeAuthentication} from '../src/native-auth-navigation.ts';

test('native auth refreshes server routes and permits repeated login/logout without duplicate departures',()=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,'location');
  Object.defineProperty(globalThis,'location',{value:new URL('http://acde.local'),configurable:true});
  const events:string[]=[];
  const router={replace:(path:string)=>events.push(path),refresh:()=>events.push('refresh')};
  try{
    assert.equal(isNativeAuthRuntime(),true);
    assert.equal(completeNativeAuthentication(router,'/'),true);
    leaveNativeAuthentication(router,'/login?logout=true');
    leaveNativeAuthentication(router,'/login?callbackUrl=late');
    assert.deepEqual(events,['/','refresh','/login?logout=true','refresh']);
    assert.equal(completeNativeAuthentication(router,'/recipes/fixture'),true);
    leaveNativeAuthentication(router,'/login?logout=true');
    assert.deepEqual(events.slice(-4),['/recipes/fixture','refresh','/login?logout=true','refresh']);
    Object.defineProperty(globalThis,'location',{value:new URL('https://example.test'),configurable:true});
    const count=events.length;
    assert.equal(completeNativeAuthentication(router,'/'),false);
    assert.equal(events.length,count);
    assert.equal(isNativeAuthRuntime('http://acde.local.evil.test'),false);
    assert.equal(isNativeAuthRuntime('https://acde.local'),false);
  }finally{if(saved)Object.defineProperty(globalThis,'location',saved);else Reflect.deleteProperty(globalThis,'location');}
});
