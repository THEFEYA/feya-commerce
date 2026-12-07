import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STUDIO_TOPICS,STUDIO_EMAIL,studioEnquiryMailto} from '../../lib/studioEnquiry.ts';
const read=(path:string)=>readFileSync(path,'utf8');

test('Contact uses a responsive compact layout with unchanged copyable support destinations',()=>{
  const page=read('components/ContactExperienceV13Public.tsx');
  const css=read('components/ContactCompact.module.css');
  assert.match(page,/className=\{s\.channels\}/);
  assert.match(page,/email=\{STUDIO_EMAIL\}/);
  assert.match(page,/email=\{supportPhone\} label="phone number"/);
  assert.match(page,/https:\/\/wa\.me\/380636556288/);
  assert.match(page,/showroom\.webp/);
  assert.match(page,/We are here to help<\/h2>/);
  assert.match(page,/Ask us a question<\/h2>/);
  assert.match(page,/<h3>Feya Portupeya<\/h3>/);
  assert.match(page,/19 Kharkivske Highway, Kyiv, Ukraine/);
  assert.doesNotMatch(page,/[\u0400-\u04ff]/);
  assert.match(css,/\.supportGrid,\.locationsGrid \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/@media \(max-width:520px\)/);
  assert.match(css,/\.channels \{ grid-template-columns:minmax\(0,1fr\)/);
});

test('Topic picker uses approved product dropdown styling, keyboard navigation and original mailto',()=>{
  const form=read('components/OwnerContactFormPreview.tsx');
  for(const name of ['feya-config-trigger','feya-config-menu','feya-config-option','role="listbox"','role="option"','aria-selected','aria-activedescendant','ArrowDown','ArrowUp','Home','End','Escape','pointerdown'])assert.ok(form.includes(name),name);
  assert.doesNotMatch(form,/<select\b|btn-chrome/);
  assert.match(form,/window\.location\.assign\(studioEnquiryMailto\(topic,orderNumber,message\)\)/);
  assert.match(form,/topic\?\.order&&<label/);
  assert.match(form,/\/returns#withdrawal-notice/);
  assert.match(form,/takeSupportOrderNumber\(\)/);
  for(const topic of STUDIO_TOPICS){
    const mail=new URL(studioEnquiryMailto(topic,'FEYA-123456','Test & fit'));
    assert.equal(mail.pathname,STUDIO_EMAIL);
    assert.equal(mail.searchParams.get('subject'),'TheFEYA · '+topic.label);
    assert.equal(mail.searchParams.get('body'),(topic.order?'Order number: FEYA-123456\n\n':'')+'Test & fit');
  }
});

test('compact maps retain explicit consent and exact locations; newsletter remains disabled',()=>{
  const page=read('components/ContactExperienceV13Public.tsx');
  const map=read('components/OwnerLocationMapPreview.tsx');
  const news=read('components/OwnerNewsletterSignupPreview.tsx');
  assert.equal((page.match(/<OwnerLocationMapPreview location="[^"]+" compact\/>/g)||[]).length,2);
  assert.match(map,/loaded\?<iframe/);
  assert.match(map,/onClick=\{\(\)=>setLoaded\(true\)\}/);
  assert.match(map,/Google Maps loads only after you choose to show it/);
  assert.match(news,/button type="submit" disabled/);
  assert.match(news,/No email addresses are being collected or stored/);
  assert.doesNotMatch(news,/fetch\(/);
});

test('contact topics are neutral, grouped, and the menu stays opaque without expanding the form',()=>{
  const css=read('components/ContactCompact.module.css');
  const topics=STUDIO_TOPICS.map(topic=>topic.label);
  assert.deepEqual(topics,['Product details & sizing','Custom design request','Wholesale & group orders','Press or collaboration','Other question','Order questions','Order status & tracking','Change or cancel my order','Damaged or faulty item','Return or exchange']);
  assert.equal(STUDIO_TOPICS.filter(topic=>!topic.order).length,5);
  assert.equal(STUDIO_TOPICS.filter(topic=>topic.order).length,5);
  const picker=css.match(/\.topicRoot \.topicList\s*\{([^}]+)\}/)?.[1]||'';
  assert.match(picker,/position:absolute/);
  assert.match(picker,/background:linear-gradient\(145deg,#1b191c,#111115\)/);
  assert.match(picker,/backdrop-filter:none/);
  assert.match(picker,/inset:100% 0 auto/);
  assert.match(css,/\.topicOption \+ \.topicOption::before/);
  const form=read('components/OwnerContactFormPreview.tsx');
  assert.match(form,/useState<StudioTopic \| null>\(null\)/);
  assert.match(form,/Select a topic \(optional\)/);
  assert.match(form,/\/> Send/);
  assert.doesNotMatch(form,/Open email draft/);
  const noTopic=new URL(studioEnquiryMailto(null,'FEYA-123456','Hello'));
  assert.equal(noTopic.searchParams.get('subject'),'TheFEYA · General enquiry');
  assert.equal(noTopic.searchParams.get('body'),'Hello');
  assert.match(css,/\.mapFrame \{[^}]*min-height:clamp\(210px,16vw,245px\)/);
  assert.match(css,/\.mapWrap \{[^}]*align-self:stretch/);
});
