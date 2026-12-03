import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

const deadline=Date.now()+32*60*1000;
const head='fef75b938158d4f22ba3a4d93792954a4ed05559';
let target;
while (Date.now()<deadline) {
  if (!target) {
    const pr=await fetch('https://api.github.com/repos/THEFEYA/feya-commerce/pulls/327',{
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
      await writeFile('runtime-results/release327/expected-after.txt',target+'\n');
      process.exit(0);
    }
  }
  await delay(12000);
}
throw new Error('Public production revision did not reach the merged SHA in the release window');
