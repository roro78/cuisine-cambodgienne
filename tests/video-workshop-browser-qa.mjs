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
  const legacyRoute='/apprendre/video/crevettes-poivre-vert-kampot/';
  const recipeRoute='/recettes/crevettes-ciboulette-poivre-vert/';
  const route=recipeRoute;
  const id='9zsf3kFitNU';
  const player='https://www.youtube-nocookie.com/embed/'+id;
  // Test substitute: retain the official thumbnail for meaningful layout screenshots;
  // no claim of actual external media playback. The real embed URL is still asserted.
  const previewThumb=(await fs.readFile('dist/images/ateliers/ep01-crevettes-poivre-vert-kampot.jpg')).toString('base64');
  await page.route(player, r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden}img{width:100%;height:100%;object-fit:contain;background:#111}b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:8px;padding:.5em 1em;color:white;background:#d00;font:700 14px sans-serif;text-align:center}</style><img alt="Miniature officielle" src="data:image/jpeg;base64,'+previewThumb+'"><b>▶ Aperçu du lecteur</b>'}));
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
    assert.equal((await page.locator('h1').textContent()).trim(),'Crevettes à la ciboulette et au poivre vert');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://www.cuisine-du-cambodge.com'+recipeRoute);
    assert.ok(await page.evaluate(()=>scrollY<200),'hub opens the recipe at its beginning, not beyond ingredients');
    const atelier=page.locator('#atelier-video');
    assert.equal(await atelier.count(),1,'one embedded video section');
    assert.ok(await atelier.isVisible());
    const iframe=atelier.locator('.recipe-video-frame iframe');
    assert.equal(await iframe.getAttribute('src'),player);
    await iframe.scrollIntoViewIfNeeded();
    assert.ok(await iframe.isVisible());
    const rect=await iframe.boundingBox();
    assert.ok(rect && rect.width>0 && Math.abs(rect.width/rect.height-16/9)<0.05,'16:9 player');
    const pageOverflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(pageOverflow<=3,'no horizontal overflow at '+width+'px');
    assert.equal((await atelier.locator('h2').textContent()).trim(),'La recette en vidéo');
    assert.ok(await atelier.evaluate(el=>Boolean(document.querySelector('#ingredients').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(el.compareDocumentPosition(document.querySelector('#etapes'))&Node.DOCUMENT_POSITION_FOLLOWING)),'ingredients then video then preparation, in document order');
    const flow=await page.evaluate(()=>Object.fromEntries(['#ingredients','#atelier-video','#etapes'].map(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return [sel,{top:r.top,bottom:r.bottom,left:r.left,right:r.right}]})));
    if(width<=900){
      assert.ok(flow['#ingredients'].bottom<=flow['#atelier-video'].top+2 && flow['#atelier-video'].bottom<=flow['#etapes'].top+2,'mobile visible flow ingredients then video then steps: '+JSON.stringify(flow));
    }else{
      assert.ok(flow['#ingredients'].right<=flow['#atelier-video'].left && Math.abs(flow['#atelier-video'].left-flow['#etapes'].left)<=2 && flow['#atelier-video'].bottom<=flow['#etapes'].top+2,'desktop preserves ingredients column and video above written steps: '+JSON.stringify(flow));
    }
    assert.equal(await atelier.locator('.recipe-video-chapters,nav,.recipe-video-intro').count(),0,'no recommendations or chapter cards');
    assert.equal(await atelier.locator('a').count(),1,'one simple YouTube fallback link');
    assert.equal(await page.locator('.recipe-v15-cover img').count(),1,'original recipe cover retained');
    assert.equal(await page.locator('.recipe-ingredient-list li').count(),8,'one existing ingredient list, no duplication');
    assert.equal(await page.locator('.recipe-guided-step').count(),4,'existing four steps retained');
    assert.equal(await atelier.locator('.recipe-video-caption a').getAttribute('href'),'https://www.youtube.com/watch?v='+id);
    const recipeSchema=(await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.map(x=>JSON.parse(x.textContent)))).find(s=>s['@type']==='Recipe');
    assert.equal(recipeSchema.recipeIngredient.length,8);
    assert.equal(recipeSchema.recipeInstructions.length,4);
    const video=recipeSchema.video;
    assert.equal(video['@type'],'VideoObject');
    assert.equal(video['@id'],'https://www.cuisine-du-cambodge.com'+route+'#atelier-video');
    assert.equal(video.embedUrl,player);
    assert.equal(video.duration,'PT1M49S');
    assert.equal(video.uploadDate,'2026-12-30');
    const thumbPath=new URL(video.thumbnailUrl[0]).pathname;
    assert.equal((await page.request.head(base+thumbPath)).status(),200,'local stable video thumbnail');
    assert.ok(await page.locator('[data-serving-action="increase"]').isVisible(),'existing recipe portions retained');
    await page.locator('[data-serving-value="6"]').click();
    assert.equal(await page.locator('[data-serving-current]').first().innerText(),'6');
    assert.equal(await page.locator('[data-ingredient-quantity]').first().innerText(),'600','portions scale the original ingredients');
    await page.locator('[data-serving-value="4"]').click();
    // Scroll explicitly to the anchor and preserve the sticky header's real offset.
    await atelier.evaluate(el=>el.scrollIntoView({block:'start'}));
    await page.waitForTimeout(300);
    await page.screenshot({path:'artifacts/video-workshop-recipe-'+width+'.png',animations:'disabled'});
    // Mobile evidence must show ingredients and the video together, in this order.
    if(width<500){
      await page.evaluate(()=>{const a=document.querySelector('#atelier-video');window.scrollTo(0,a.getBoundingClientRect().top+scrollY-380)});
      await page.waitForTimeout(250);
      await page.screenshot({path:'artifacts/video-workshop-flow-'+width+'.png',animations:'disabled'});
    }
    // Legacy path is a nonduplicative fallback in static preview. Actual Apache 301 is
    // exercised by the source/compiled redirect contract and production HTTP check.
    const old=await page.request.get(base+legacyRoute);
    assert.equal(old.status(),200);
    const oldHtml=await old.text();
    assert.match(oldHtml,/name="robots" content="noindex,follow"/);
    assert.ok(oldHtml.includes('href="https://www.cuisine-du-cambodge.com'+recipeRoute+'"'));
    assert.ok(oldHtml.includes('0; url='+route));
    assert.ok(!oldHtml.includes('<iframe')&&!oldHtml.includes('application/ld+json')&&!oldHtml.includes('recipeIngredient'));
    await page.goto(base+legacyRoute,{waitUntil:'domcontentloaded'});
    await page.waitForURL(base+route);
    assert.equal(await page.locator('#atelier-video').count(),1,'legacy route forwards to the same recipe');
    // Also discover the same existing fiche from the Recettes listing, not only Ateliers.
    await page.goto(base+'/recettes/',{waitUntil:'domcontentloaded'});
    const recipeCard=page.locator('[data-recipe-card][href="'+recipeRoute+'"]');
    assert.equal(await recipeCard.count(),1,'existing recipe catalog entry retained');
    await recipeCard.scrollIntoViewIfNeeded();
    await recipeCard.click();
    await page.waitForURL(base+recipeRoute);
    assert.equal(await page.locator('#atelier-video').count(),1);
    assert.equal(await page.locator('.recipe-quick-links a[href="#atelier-video"]').count(),1);
    await page.locator('.recipe-quick-links a[href="#atelier-video"]').click();
    await page.waitForURL(base+route+'#atelier-video');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://www.cuisine-du-cambodge.com'+recipeRoute);
    await page.locator('.recipe-quick-links a[href="#etapes"]').click();
    await page.waitForURL(base+route+'#etapes');
    assert.equal(await page.locator('#etapes h2').textContent(),'La recette, étape par étape.');
    console.log('VIDEO_WORKSHOP_BROWSER '+width+' PASS (audio routes, both catalog entries, legacy fallback, portions, embedded video and canonical schema)');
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
