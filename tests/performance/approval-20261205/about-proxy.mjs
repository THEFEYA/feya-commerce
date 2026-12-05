import http from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const hero='/editorial/about/about-three-models-approved-v1.png';
const png=await readFile('public'+hero);
const webp=await sharp(png).webp({lossless:true,effort:6}).toBuffer();
async function visiblePixels(bytes) {
  const {data,info}=await sharp(bytes).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(let i=0;i<data.length;i+=4) if(!data[i+3]) data.fill(0,i,i+3);
  return {hash:createHash('sha256').update(data).digest('hex'),width:info.width,height:info.height};
}
const original=await visiblePixels(png),encoded=await visiblePixels(webp);assert.deepEqual(original,encoded);
await mkdir('runtime-results/about-codec',{recursive:true});
await writeFile('runtime-results/about-codec/codec.json',JSON.stringify({png:png.length,webp:webp.length,original,encoded},null,2));
for(const [port,variant] of [[3381,'png'],[3382,'webp']]) {
  http.createServer((req,res)=>{
    if(req.url.split('?')[0]===hero) {
      const bytes=variant==='png'?png:webp;
      res.writeHead(200,{'content-type':'image/'+variant,'content-length':bytes.length,'cache-control':'public, max-age=3600'});res.end(bytes);return;
    }
    const proxy=http.request({hostname:'127.0.0.1',port:3380,path:req.url,method:req.method,
      headers:{...req.headers,host:'127.0.0.1:3380'}},up=>{res.writeHead(up.statusCode,up.headers);up.on('error',()=>res.destroy());up.pipe(res);});
    proxy.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.pipe(proxy);
  }).listen(port,'127.0.0.1');
}
