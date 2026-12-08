import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {ACCOUNT_HINT_KEY,accountSavedIds,readAccountHint,writeAccountHint} from '../../lib/customer/accountHint.ts';

function memory(){const m=new Map<string,string>();return {m,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},removeItem:(k:string)=>{m.delete(k);}};}

test('account hint is a non-identifying flag only, and broken storage means guest behaviour',()=>{
 const s=memory();
 assert.equal(readAccountHint(s),false);
 writeAccountHint(true,s);assert.deepEqual([...s.m.entries()],[[ACCOUNT_HINT_KEY,'1']]);assert.equal(readAccountHint(s),true);
 writeAccountHint(false,s);assert.equal(s.m.size,0);assert.equal(readAccountHint(s),false);
 const broken={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}};
 assert.equal(readAccountHint(broken),false);assert.doesNotThrow(()=>writeAccountHint(true,broken));
});

test('membership answer: only an exact ok list switches to the account; 401/404 sign the hint out; else browser list',()=>{
 const a='057fbd51-52f5-4404-b126-e5d75b8599f4';
 assert.deepEqual(accountSavedIds(200,{ok:true,ids:[a.toUpperCase()]}),new Set([a]));
 assert.equal(accountSavedIds(401,{ok:false,code:'sign_in_required'}),'sign_out');
 assert.equal(accountSavedIds(404,{ok:false,code:'preview_disabled'}),'sign_out');
 for(const [status,body] of [[503,{ok:false}],[200,null],[200,{ok:true}],[200,{ok:true,ids:['not-a-uuid']}],[200,{ok:true,ids:Array(208).fill(a)}],[200,{ok:'true',ids:[a]}]] as const)
  assert.equal(accountSavedIds(status,body),null,JSON.stringify(body)?.slice(0,40));
});

test('product Save: guests make no request, signed-in writes canonical id only, no silent copy, same visual control',()=>{
 const src=readFileSync('components/SavedPiecesClient.tsx','utf8');
 const hook=src.slice(src.indexOf('function useAccountSaved'),src.indexOf('export function SavePieceButton'));
 assert.ok(hook.indexOf('if(!readAccountHint())return;')<hook.indexOf('fetch('),'no request before the hint check');
 assert.match(hook,/ACCOUNT_API\+'\?view=ids'/);assert.match(hook,/credentials:'same-origin'/);
 const button=src.slice(src.indexOf('export function SavePieceButton'),src.indexOf('export function SavedPiecesList'));
 assert.match(button,/JSON\.stringify\(\{action:was\?'remove':'merge',ids:\[id\]\}\)/);
 const toggle=button.slice(button.indexOf('async function toggleAccount'),button.indexOf('const errorText'));
 assert.doesNotMatch(toggle,/localStorage|update\(/,'account save never writes the browser list');
 assert.doesNotMatch(button,/price|email|quote/i);
 // Approved PDP control: identical classes and icon; only status text differs by mode.
 assert.match(button,/className="inline-flex items-center hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-\[#d4b26a\]"/);
 assert.match(button,/<Heart size=\{11\} className="inline mr-1" fill=\{saved\?'currentColor':'none'\}\/>\{saved\?'Saved':'Save'\}/);
 const pdp=readFileSync('components/ProductDetailClient.tsx','utf8');
 assert.match(pdp,/<SavePieceButton piece=\{\{id:p\.canonical_product_id,slug,title:shortHead,image:String\(p\.primary_image_url\|\|''\)\}\}\/>/);
});

test('ids view answers membership before any catalog read; account page owns the hint lifecycle',()=>{
 const server=readFileSync('lib/customer/sharedPreviewServer.ts','utf8');
 const get=server.slice(server.indexOf('export async function sharedSavedGet'),server.indexOf('export async function sharedSavedPost'));
 assert.ok(get.indexOf("view')==='ids'")>0&&get.indexOf("view')==='ids'")<get.indexOf('readCachedApprovedStorefrontCatalogV1'));
 assert.match(get,/flow\.identity\(cookie\(request,SHARED_CUSTOMER_SESSION\)\)/);
 const account=readFileSync('components/customer/CustomerAccountPreview.tsx','utf8');
 assert.match(account,/if\(!configured\)\{writeAccountHint\(false\);return;\}if\(!checking\)writeAccountHint\(!!customer&&savedLooksEnabled\);/);
});
