/** Non-identifying browser hint that this browser recently had a signed-in customer session.
 * It is NEVER an authorization: the HttpOnly server session decides every read and write.
 * It only lets product pages skip the account request entirely for guests.
 */
export const ACCOUNT_HINT_KEY='feya_customer_account_hint_v1';
type HintStore=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
function store(override?:HintStore):HintStore|null{
 if(override)return override;
 try{return typeof window==='undefined'?null:window.localStorage;}catch{return null;}
}
export function readAccountHint(override?:HintStore){
 try{return store(override)?.getItem(ACCOUNT_HINT_KEY)==='1';}catch{return false;}
}
export function writeAccountHint(on:boolean,override?:HintStore){
 try{const s=store(override);if(!s)return;if(on)s.setItem(ACCOUNT_HINT_KEY,'1');else s.removeItem(ACCOUNT_HINT_KEY);}catch{/* storage unavailable: guest behaviour */}
}
/** Membership answer from GET /api/customer/saved-looks?view=ids; anything else means "use the browser list". */
export function accountSavedIds(status:number,body:unknown):Set<string>|'sign_out'|null{
 if(status===401||status===404)return 'sign_out';
 if(status!==200||!body||typeof body!=='object')return null;
 const b=body as {ok?:unknown;ids?:unknown};
 if(b.ok!==true||!Array.isArray(b.ids)||b.ids.length>207)return null;
 const ids=b.ids.filter((x):x is string=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x)).map(x=>x.toLowerCase());
 return ids.length===b.ids.length?new Set(ids):null;
}
