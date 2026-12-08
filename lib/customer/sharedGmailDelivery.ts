/** Fixed-endpoint Gmail delivery. Caller has already applied closed pilot allowlist and durable send limits.
 * Existing mailbox, dedicated gmail.send OAuth credential only; never use connected-chat credentials.
 */
import {strictPilotEmail,type OtpDelivery} from './sharedOtpFlow.ts';
import {GMAIL_SEND_SCOPE,type SharedPreviewConfig} from './sharedPreviewPolicy.ts';
type GmailConfig=SharedPreviewConfig['gmail'];
/** Exchange the dedicated refresh token. The access token never leaves this server call.
 * scope is 'exact' only when Google returned exactly gmail.send; a returned broader scope is refused.
 */
export async function exchangeGmailSendToken(config:GmailConfig,fetcher:typeof fetch=fetch){
 const token=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,refresh_token:config.refreshToken,grant_type:'refresh_token'})});
 if(!token.ok)throw Error('Customer mail unavailable');
 const result=await token.json() as {access_token?:unknown;token_type?:unknown;scope?:unknown};
 if(typeof result.access_token!=='string'||result.access_token.length<16||result.access_token.length>8192||/\s/.test(result.access_token)||String(result.token_type).toLowerCase()!=='bearer')throw Error('Customer mail unavailable');
 // When returned, the scope must be exactly the dedicated send-only scope.
 // Its actual authorization is a separate operator verification gate.
 if(result.scope!==undefined&&(typeof result.scope!=='string'||result.scope.trim()!==GMAIL_SEND_SCOPE))throw Error('Customer mail scope refused');
 return {accessToken:result.access_token,scope:result.scope===undefined?'not_returned' as const:'exact' as const};
}
/** Plain-text message from the configured sender to one already-authorized recipient. */
export async function sendGmailPlainText(config:GmailConfig,message:{to:string;subject:string;lines:string[]},fetcher:typeof fetch=fetch){
 if(strictPilotEmail(message.to)!==message.to||strictPilotEmail(config.sender)!==config.sender
  ||!/^[\x20-\x7e]{1,120}$/.test(message.subject)||message.lines.some(l=>!/^[\x20-\x7e]*$/.test(l)))throw Error('Invalid delivery input');
 const {accessToken}=await exchangeGmailSendToken(config,fetcher);
 const mime=[
  'From: TheFEYA <'+config.sender+'>','To: '+message.to,'Date: '+new Date().toUTCString(),
  'Subject: '+message.subject,'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: 7bit','',
  ...message.lines,''
 ].join('\r\n');
 const sent=await fetcher('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{authorization:'Bearer '+accessToken,'content-type':'application/json'},body:JSON.stringify({raw:Buffer.from(mime,'utf8').toString('base64url')})});
 if(!sent.ok)throw Error('Customer mail unavailable');
 const receipt=await sent.json() as {id?:unknown};if(typeof receipt.id!=='string'||!receipt.id)throw Error('Customer mail unavailable');
}
export function createCustomerGmailDelivery(config:GmailConfig,fetcher:typeof fetch=fetch):OtpDelivery{
 return async ({email,code,expiresAt})=>{
  if(strictPilotEmail(email)!==email||!/^\d{6}$/.test(code)||!Number.isFinite(expiresAt.valueOf())||expiresAt.valueOf()<=Date.now())throw Error('Invalid delivery input');
  await sendGmailPlainText(config,{to:email,subject:'Your TheFEYA sign-in code',lines:[
   'Your TheFEYA sign-in code is: '+code,'','This code expires in five minutes. Do not share it.','If you did not request it, you can ignore this message.'
  ]},fetcher);
 };
}
