import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

const deadline=Date.now()+32*60*1000;
const head='1239c9ff4aac168bd5266cc148b7294017a06ef9';
let target;
while (Date.now()<deadline) {
  if (!target) {
    const pr=await fetch('https://api.github.com/repos/THEFEYA/feya-commerce/pulls/329',{
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+process.env.GH_TOKEN},
      signal:AbortSignal.timeout(12000)
    }).then(r=>r.ok?r.json():null).catch(()=>null);
    if(pr) {
      assert.equal(pr.head.sha,head,'Approved PR revision changed');
      if(pr.merged) target=pr.merge_commit_sha;
    }
  }
  if(target) {
    const rev=await fetch('https://thefeya.com/api/production-revision',{cache:'no-store',signal:AbortSignal.timeout(12000)})
      .then(r=>r.ok?r.json():null).catch(()=>null);
    if(rev?.production && rev.sha===target) {
      console.log('Verified public production revision',target);
      await writeFile('runtime-results/shop-font-public/expected-after.txt',target+'\n');
      process.exit(0);
    }
  }
  await delay(12000);
}
throw new Error('Public production revision did not reach the merged SHA in the release window');
