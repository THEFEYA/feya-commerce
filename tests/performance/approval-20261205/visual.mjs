import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,basename} from 'node:path';
import sharp from 'sharp';

const pairs=JSON.parse(await readFile(new URL('./artwork-pairs.json',import.meta.url)));
const out='runtime-results/artwork-visual';
await mkdir(out,{recursive:true});
const report=[];
const pictures=[];
const accept='image/avif,image/webp,image/apng,image/*,*/*;q=0.8';
async function download(url){
  const res=await fetch(url,{headers:{accept},signal:AbortSignal.timeout(18000)});
  assert.equal(res.status,200);
  return Buffer.from(await res.arrayBuffer());
}

function ssim(a,b,width,height){
  let total=0,windows=0;
  for(let y=0;y<height;y+=8)for(let x=0;x<width;x+=8){
    let m=0,n=0,aa=0,bb=0,ab=0,k=0;
    for(let i=y;i<Math.min(y+8,height);i++)for(let j=x;j<Math.min(x+8,width);j++){
      const start=(i*width+j)*3;
      const u=.2126*a[start]+.7152*a[start+1]+.0722*a[start+2];
      const v=.2126*b[start]+.7152*b[start+1]+.0722*b[start+2];
      m+=u; n+=v; aa+=u*u; bb+=v*v; ab+=u*v; k++;
    }
    m/=k; n/=k;
    const va=aa/k-m*m,vb=bb/k-n*n,cov=ab/k-m*n;
    total+=(2*m*n+6.5025)*(2*cov+58.5225)/((m*m+n*n+6.5025)*(va+vb+58.5225));
    windows++;
  }
  return total/windows;
}

for(const p of pairs){
  const name=basename(new URL(p.original).pathname);
  const [a,b]=await Promise.all([download(p.original),download(p.target)]);
  const [om,vm]=await Promise.all([sharp(a).metadata(),sharp(b).metadata()]);
  assert.ok(Math.abs(vm.height-om.height*vm.width/om.width)<=1);
  const original=await sharp(a).resize(vm.width,vm.height,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().png().toBuffer();
  const mobile=await sharp(b).ensureAlpha().png().toBuffer();
  const row={group:p.group,name,originalWidth:om.width,originalHeight:om.height,mobileWidth:vm.width,mobileHeight:vm.height,alphaSource:!!om.hasAlpha,alphaMobile:!!vm.hasAlpha,bytesBefore:a.length,bytesMobile:b.length};
  for(const [key,background] of [['dark','#191619'],['light','#fff']]){
    const [left,right]=await Promise.all([original,mobile].map(bytes=>sharp(bytes).flatten({background}).removeAlpha().toColourspace('srgb').raw().toBuffer()));
    assert.equal(left.length,vm.width*vm.height*3);assert.equal(right.length,left.length);
    row[key]=ssim(left,right,vm.width,vm.height);
  }
  if(name==='home-hero-editorial-v3.webp'||name==='hero-gold-smile-v1.webp'){
    const thumbs=await Promise.all([original,mobile].map(v=>sharp(v).flatten({background:'#29212a'}).resize(300,330,{fit:'contain',background:'#29212a'}).png().toBuffer()));
    const y=pictures.length?330:0;
    pictures.push({input:thumbs[0],left:0,top:y},{input:thumbs[1],left:300,top:y});
  }
  report.push(row);
}
assert.equal(report.length,19);
await writeFile(join(out,'evidence.json'),JSON.stringify(report,null,2));
await sharp({create:{width:600,height:660,channels:3,background:'#29212a'}}).composite(pictures).png().toFile(join(out,'portrait-comparison.png'));
