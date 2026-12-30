import assert from 'node:assert/strict';

/** Called from the existing responsive editorial QA, using its built-site server.
 * The external player is stubbed only for deterministic layout verification;
 * this test does not claim that YouTube playback is accepted in production.
 */

async function verifyHubCardLayout(page, width){
  const cards=page.locator('.v16-workshop-list > [data-workshop-format]');
  assert.equal(await cards.count(),8,'all 8 cards rendered');
  let previousBottom;
  for(let i=0;i<8;i++){
    const card=cards.nth(i);
    await card.scrollIntoViewIfNeeded();
    await card.locator('.v16-workshop-topline p').waitFor({state:'visible'});
    assert.equal(await card.locator('.v16-workshop-number').count(),0,'no isolated numbering on current workshop cards');
    const badge=card.locator('.v16-workshop-topline p');
    const meta=card.locator('.v16-workshop-topline > span');
    assert.equal(await badge.locator('svg[aria-hidden="true"]').count(),1,'matching accessible label icon');
    if(i===0){assert.match((await badge.textContent()).trim(),/^Atelier vidéo$/);assert.match((await meta.textContent()).trim(),/^Épisode 1 · 1 min 49$/)}
    else{assert.match((await badge.textContent()).trim(),/^Atelier audio$/);assert.match((await meta.textContent()).trim(),/^\d+ min · .+$/)}
    const br=await badge.boundingBox(), mr=await meta.boundingBox();
    assert.ok(br&&mr&&mr.y>=br.y+br.height-2,'metadata has its own second line at '+width+'px');
    const img=card.locator('.v19-workshop-shot img');
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el=>el.decode());
    const b=await card.evaluate(el=>{
      const r=el.getBoundingClientRect(), c=getComputedStyle(el);
      const left=r.left+parseFloat(c.borderLeftWidth)+parseFloat(c.paddingLeft);
      const right=r.right-parseFloat(c.borderRightWidth)-parseFloat(c.paddingRight);
      const figure=el.querySelector('.v19-workshop-shot');
      const image=figure.querySelector('img');
      const f=figure.getBoundingClientRect(), im=image.getBoundingClientRect();
      const h=el.querySelector('.v16-workshop-main h2'), hs=getComputedStyle(h);
      const p=el.querySelector('.v16-workshop-objective'), ps=getComputedStyle(p);
      const fit=getComputedStyle(image).objectFit;
      return {format:el.dataset.workshopFormat,left,right,top:r.top+scrollY,bottom:r.bottom+scrollY,
        figureLeft:f.left,figureRight:f.right,figureWidth:f.width,figureHeight:f.height,
        imageLeft:im.left,imageRight:im.right,imageWidth:im.width,imageHeight:im.height,
        titleSize:parseFloat(hs.fontSize),titleLine:parseFloat(hs.lineHeight),bodySize:parseFloat(ps.fontSize),bodyLine:parseFloat(ps.lineHeight),
        fit,clip:getComputedStyle(figure).clipPath,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,
        cardWidth:r.width,cardScrollWidth:el.scrollWidth,cardClientWidth:el.clientWidth};
    });
    const label='card '+i+' '+b.format+' at '+width+'px';
    assert.ok(b.naturalWidth>0&&b.naturalHeight>0,label+' image loaded');
    assert.ok(b.figureLeft>=b.left-2&&b.figureRight<=b.right+2,label+' figure bounds '+JSON.stringify(b));
    assert.ok(b.imageLeft>=b.left-2&&b.imageRight<=b.right+2,label+' image bounds '+JSON.stringify(b));
    assert.ok(b.imageWidth>0&&b.imageHeight>0,label+' nonzero image');
    if(width<=900){
      assert.ok(Math.abs((b.imageLeft-b.left)-(b.right-b.imageRight))<=3,label+' symmetric inner margins '+JSON.stringify(b));
      assert.ok(b.cardScrollWidth<=b.cardClientWidth+3,label+' no clipped card contents');
      assert.ok(b.titleSize>=24&&b.titleSize<=28.1,label+' compact title '+b.titleSize);
      assert.ok(b.titleLine/b.titleSize<=1.2,label+' title leading '+b.titleLine);
      assert.ok(b.bodySize<=17&&b.bodyLine/b.bodySize<=1.5,label+' compact description');
      assert.ok(Math.abs(b.figureWidth/b.figureHeight-16/9)<0.06,label+' responsive image ratio '+JSON.stringify(b));
      if(previousBottom!==undefined)assert.ok(b.top-previousBottom>=12,label+' separation '+(b.top-previousBottom));
    }
    if(b.format==='video'){
      assert.equal(b.fit,'contain',label+' master artwork never cropped');
      assert.equal(b.clip,'none',label+' no clipping polygon on title artwork');
      assert.ok(Math.abs(b.naturalWidth/b.naturalHeight-16/9)<0.01,label+' official 16:9 image');
      assert.ok(Math.abs(b.imageWidth/b.imageHeight-16/9)<0.06,label+' master rendered at 16:9 '+JSON.stringify(b));
    }
    previousBottom=b.bottom;
    if(i<2){
      await card.scrollIntoViewIfNeeded();
      await page.waitForFunction(idx=>Number(getComputedStyle(document.querySelectorAll('.v16-workshop-list > [data-workshop-format]')[idx]).opacity)>=.98,i);
      await card.screenshot({path:'artifacts/video-workshop-hub-'+width+'-'+b.format+'.png',animations:'disabled'});
    }
    console.log('VIDEO_WORKSHOP_HUB '+width+' '+b.format+' '+i+' PASS title='+b.titleSize+'px image='+Math.round(b.imageWidth)+'x'+Math.round(b.imageHeight));
  }
}

export async function verifyVideoWorkshopJourney(page, base, width){
  const route='/apprendre/video/crevettes-poivre-vert-kampot/';
  const recipeRoute='/recettes/crevettes-ciboulette-poivre-vert/';
  const id='9zsf3kFitNU';
  const player='https://www.youtube-nocookie.com/embed/'+id;
  await page.route(player, r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>YouTube test placeholder</title>'}));
  try {
    assert.equal((await page.goto(base+'/apprendre/',{waitUntil:'domcontentloaded'}))?.status(),200);
    await verifyHubCardLayout(page,width);
    const audioCards=page.locator('[data-workshop-format="audio"]');
    assert.equal(await audioCards.count(),7,'The seven released audio workshops remain visible');
    const audioLinks=await audioCards.locator('a').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
    assert.equal(new Set(audioLinks).size,7);
    for(const url of audioLinks){
      assert.ok(url?.startsWith('/apprendre/pratique/'));
      const resp=await page.request.get(base+url);
      assert.equal(resp.status(),200,url);
      const html=await resp.text();
      assert.match(html,/<audio[^>]+src="[^"]+\.mp3"[^>]+data-cooking-audio/,url+' retains audio');
    }
    const audioLabels=await audioCards.locator('.v16-workshop-topline p').allTextContents();
    assert.ok(audioLabels.every(x=>x.includes('Atelier audio')));
    const videoCard=page.locator('[data-workshop-format="video"]');
    assert.equal(await videoCard.count(),1);
    // Off-screen editorial cards may be subject to CSS content-visibility/scroll reveal.
    // Verify the actual rendered badge after bringing it into the viewport.
    await videoCard.scrollIntoViewIfNeeded();
    const videoLabel=videoCard.locator('.v16-workshop-topline p');
    await videoLabel.waitFor({state:'visible'});
    assert.match(await videoLabel.textContent(),/Atelier vidéo/i);
    assert.ok(await videoLabel.isVisible(),'video badge visible after scroll');
    assert.equal(await videoCard.locator('a').getAttribute('href'),route);
    await videoCard.locator('a').click();
    await page.waitForURL(base+route);
    assert.equal(await page.locator('h1').innerText(),'Crevettes au poivre vert de Kampot');
    const iframe=page.locator('.video-atelier-frame iframe');
    assert.equal(await iframe.getAttribute('src'),player);
    assert.ok(await iframe.isVisible());
    const rect=await iframe.boundingBox();
    assert.ok(rect && rect.width>0 && Math.abs(rect.width/rect.height-16/9)<0.05,'16:9 player');
    const pageOverflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(pageOverflow<=3,'no horizontal overflow at '+width+'px');
    assert.equal(await page.locator('.video-atelier-ingredients ul li').count(),8);
    assert.equal(await page.locator('.video-atelier-chapters ol li').count(),6);
    assert.equal(await page.locator('.video-atelier-caption a').getAttribute('href'),'https://www.youtube.com/watch?v='+id);
    const links=await page.locator('.video-atelier-chapter-title a').evaluateAll(nodes=>nodes.map(x=>x.href));
    assert.deepEqual(links.map(url=>new URL(url).searchParams.get('t')),['29s','51s','60s','70s','81s','87s']);
    const structured=await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.map(x=>JSON.parse(x.textContent)));
    const video=structured.find(x=>x['@type']==='VideoObject');
    assert.ok(video,'VideoObject');
    assert.equal(video.embedUrl,player);
    assert.equal(video.duration,'PT1M49S');
    assert.equal(video.uploadDate,'2026-12-30');
    const thumbPath=new URL(video.thumbnailUrl[0]).pathname;
    assert.equal((await page.request.head(base+thumbPath)).status(),200,'local stable video thumbnail');
    const primary=page.locator('.video-atelier-primary');
    assert.equal(await primary.getAttribute('href'),recipeRoute);
    await primary.click();
    await page.waitForURL(base+recipeRoute);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://www.cuisine-du-cambodge.com'+recipeRoute);
    const recipeSchema=await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.map(x=>JSON.parse(x.textContent)).find(s=>s['@type']==='Recipe'));
    assert.equal(recipeSchema.recipeIngredient.length,8);
    assert.equal(recipeSchema.recipeInstructions.length,4);
    assert.ok(await page.locator('[data-serving-action="increase"]').isVisible(),'existing recipe portions retained');
    assert.equal(await page.locator('a[href="'+route+'"]').count(),1,'reciprocal video link');
    await page.locator('a[href="'+route+'"]').click();
    await page.waitForURL(base+route);
    console.log('VIDEO_WORKSHOP_BROWSER '+width+' PASS (audio routes, link roundtrip, metadata and local player layout)');
  }finally{
    await page.unroute(player);
  }
}


// Focused CLI entry: serve the production build and exercise all viewport sizes.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port=4413;
  const base='http://127.0.0.1:'+port;
  const cli=fileURLToPath(new URL('../node_modules/astro/astro.js',import.meta.url));
  const proc=spawn(process.execPath,[cli,'preview','--host','127.0.0.1','--port',String(port)],{stdio:['ignore','pipe','pipe']});
  let log='';
  for(const stream of [proc.stdout,proc.stderr]) stream.on('data',c=>{log+=String(c)});
  let browser;
  try {
    await fs.mkdir('artifacts',{recursive:true});
    let ready=false;
    for(let n=0;n<60;n++){
      if(proc.exitCode!==null) throw Error('Astro preview failed: '+log);
      try{if((await fetch(base+'/apprendre/',{signal:AbortSignal.timeout(1700)})).ok){ready=true;break}}catch{}
      await new Promise(resolve=>setTimeout(resolve,350));
    }
    assert.ok(ready,'Astro preview runs: '+log);
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
    for(const [width,height] of [[360,800],[390,844],[412,915],[430,932],[768,1024],[1440,900]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
      try{
        await verifyVideoWorkshopJourney(page,base,width);
        await page.screenshot({path:'artifacts/video-workshop-'+width+'.png',animations:'disabled',fullPage:true});
      }finally{await page.close()}
    }
  }finally{await browser?.close();proc.kill('SIGTERM')}
}
