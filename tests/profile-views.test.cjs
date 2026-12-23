/* Run from repository root with Playwright installed, then:
   node tests/profile-views.test.cjs http://127.0.0.1:8765
   Start a static HTTP server rooted at the repository before running. */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8765';
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox']});
 try {
  const context = await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  const page = await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  const toggle=page.locator('[data-site-theme]');
  const panel=page.locator('#portfolio-theme-picker');
  await toggle.click();
  await panel.waitFor({state:'visible'});
  const original=await page.locator('#resume-view > .wrap > section').evaluateAll(nodes=>nodes.map(n=>n.id));
  const sectionIds=[...original].sort();
  assert.equal(await page.locator('html').getAttribute('data-profile-view'),'classic');
  assert.equal(await page.locator('.hero').isVisible(),true);
  assert.equal(await page.locator('.profile-intro').isVisible(),false);
  let runs=0;
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:900});
   for(const view of ['detailed','cozy','minimalist','classic']){
    await panel.locator('label:has(input[name="portfolio-view"][value="'+view+'"])').click();
    assert.equal(await page.locator('html').getAttribute('data-profile-view'),view);
    assert.equal(await page.locator('.profile-intro').isVisible(),view==='cozy'||view==='minimalist');
    assert.equal(await page.locator('.fs-story').isVisible(),view==='detailed');
    assert.equal(await page.locator('.hero').isVisible(),view==='classic');
    assert.deepEqual((await page.locator('#resume-view > .wrap > section').evaluateAll(nodes=>nodes.map(n=>n.id))).sort(),sectionIds);
    if(view==='classic') assert.deepEqual(await page.locator('#resume-view > .wrap > section').evaluateAll(nodes=>nodes.map(n=>n.id)),original);
    else assert.equal(await page.locator('#resume-view > .wrap > section').first().getAttribute('id'),'selected');
    for(const mode of ['light','dark']){
     await panel.locator('label:has(input[name="portfolio-mode"][value="'+mode+'"])').click();
     assert.equal(await page.locator('html').getAttribute('data-theme'),mode);
     for(const palette of ['aurora','forest','graphite']){
      await panel.locator('label:has(input[name="portfolio-palette"][value="'+palette+'"])').click();
      assert.equal(await page.locator('html').getAttribute('data-palette'),palette);
      assert.equal(await page.locator('html').getAttribute('data-profile-view'),view);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`Horizontal overflow: ${width}/${view}/${mode}/${palette}`);
      assert.equal(await page.locator('h1').count(),1);
      assert.equal(await page.getByRole('heading',{level:1}).count(),1);
      runs++;
     }
    }
   }
  }
  await page.setViewportSize({width:1440,height:960});
  await panel.locator('label:has(input[name="portfolio-view"][value="cozy"])').click();
  await panel.locator('label:has(input[name="portfolio-mode"][value="system"])').click();
  await panel.locator('label:has(input[name="portfolio-palette"][value="aurora"])').click();
  await page.keyboard.press('Escape');
  assert.equal(await panel.isVisible(),false);
  assert.equal(await toggle.evaluate(el=>el===document.activeElement),true);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('html').getAttribute('data-profile-view'),'cozy');
  assert.equal(await page.locator('html').getAttribute('data-theme-preference'),'system');
  await page.goto(base+'/open-source-projects/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-site-theme]').click();
  assert.equal(await page.locator('input[name="portfolio-view"]').count(),0);
  // Existing profile preference survives visiting another page.
  await page.goto(base,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('html').getAttribute('data-profile-view'),'cozy');
  assert.deepEqual(errors,[]);
  console.log('PASS: '+runs+' view/mode/palette/viewport combinations; persistence, keyboard dismissal, canonical sections, and secondary-page isolation');
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
