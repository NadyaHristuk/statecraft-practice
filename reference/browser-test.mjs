import assert from 'node:assert/strict';
import {startReference} from './server.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=await startReference({port:0,apiPort:0});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const ready=()=>page.waitForFunction(()=>document.querySelector('#content').getAttribute('aria-busy')==='false'&&!document.querySelector('.skeleton'));
const notice=async text=>page.waitForFunction(t=>document.querySelector('#notice').textContent.includes(t),text);
const mode=async(s)=>{await page.selectOption('#scenario',s);await ready()};
const check=async(name,fn)=>{await fn();console.log('PASS '+name)};
try{
 await page.goto(app.url);await page.getByText('48 courses found').waitFor();
 await check('catalog URL/filter/back and responsive layout',async()=>{
  await page.selectOption('#category','ui');await page.getByText('16 courses found').waitFor();
  assert.match(page.url(),/category=ui/);await page.goBack();await page.getByText('48 courses found').waitFor();
  await page.getByRole('button',{name:'Next'}).click();await page.getByText('Page 2 of 6').waitFor();
  await page.goBack();await page.getByText('Page 1 of 6').waitFor();
  for(const width of [375,768,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 });
 await check('empty, temporary failure, auth expiry and offline cache',async()=>{
  await mode('M03');await page.getByText('No courses match these filters.').waitFor();
  await mode('M05');await page.getByText('48 courses found').waitFor();
  await mode('M07');await notice('Session expired');
  await mode('M01');await page.getByText('48 courses found').waitFor();
  await mode('M12');await notice('stale');assert.ok(await page.locator('[data-favorite]').first().isDisabled());
  await mode('M01');
 });
 await check('out-of-order search, detail not found and rate-limit wait',async()=>{
  await mode('M10');
  await page.locator('#search').fill('layout');await page.waitForTimeout(400);
  await page.locator('#search').fill('keyboard');
  await page.getByRole('heading',{name:'Keyboard Navigation — Foundations'}).waitFor();
  await page.waitForTimeout(1900);
  assert.equal(await page.getByRole('heading',{name:'Responsive Layout Basics — Foundations'}).count(),0);
  await mode('M01');await page.locator('#search').fill('');await page.getByText('48 courses found').waitFor();
  await mode('M08');await page.getByRole('button',{name:'View details'}).first().click();await notice('Course not found');
  await page.getByRole('button',{name:'Catalog'}).click();await ready();
  await mode('M06');await notice('Rate limited');assert.ok(await page.locator('#retry').isDisabled());
  await page.waitForFunction(()=>!document.querySelector('#retry').disabled);
  await mode('M01');await page.getByText('48 courses found').waitFor();
 });
 await check('optimistic favorite rollback and successful retry',async()=>{
  await mode('M11');const save=page.locator('[data-favorite=C02]');assert.equal(await save.textContent(),'Save course');
  await save.click();await notice('Previous state restored');assert.equal(await save.textContent(),'Save course');
  await mode('M01');await save.click();await notice('Course saved');assert.equal(await save.textContent(),'Remove saved');
  await page.getByRole('button',{name:'Saved',exact:true}).click();await page.getByRole('heading',{name:'Responsive Layout Basics — Practice'}).waitFor();
 });
 await check('plan conflict keeps draft; explicit overwrite retry',async()=>{
  await page.getByRole('button',{name:'Learning plan'}).click();await page.locator('#note-P01').waitFor();
  await page.locator('#note-P01').fill('My local draft');
  await mode('M09');assert.equal(await page.locator('#note-P01').inputValue(),'My local draft');
  await page.locator('[data-plan=P01]').getByRole('button',{name:'Save changes'}).click();
  await page.getByRole('heading',{name:'Version conflict'}).waitFor();
  assert.equal(await page.locator('#note-P01').inputValue(),'My local draft');
  await page.getByRole('button',{name:'Keep my draft and retry'}).click();await notice('Plan updated');
  await ready();assert.equal(await page.locator('#note-P01').inputValue(),'My local draft');
  assert.equal(await page.locator('[data-plan=P01] button').isEnabled(),true);
 });
 await check('sign out clears private plan',async()=>{
  await page.getByRole('button',{name:'Sign out'}).click();await page.getByText('Sign in as the demo member to view your personal data.').waitFor();assert.equal(await page.locator('#note-P01').count(),0);
 });
 assert.deepEqual(errors,[]);if(process.env.SCREENSHOT_PATH){await page.getByRole('button',{name:'Catalog'}).click();await ready();await page.screenshot({path:process.env.SCREENSHOT_PATH})}
}finally{await browser.close();await app.close()}
