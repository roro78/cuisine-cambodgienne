// Offline output only. No hosting, social or audio API calls.
import { readFileSync,writeFileSync } from 'node:fs';
import { expectedWorkshopHtaccess,workshopCutoverApproved } from './workshop-cutover-seo.mjs';
import { expectedLegacyHtaccess,legacyRedirects } from './legacy-redirects-seo.mjs';
// Compiled .htaccess = short source + generated workshop 301 (when the
// cutover is approved) + generated legacy 301 (audit 2027-01-01). The source
// public/.htaccess itself is never rewritten here.
writeFileSync('dist/.htaccess',expectedLegacyHtaccess(expectedWorkshopHtaccess(readFileSync('public/.htaccess','utf8'))));
console.log((workshopCutoverApproved()?'Six workshop 301 redirects staged':'No workshop 301 redirects before release')
  +' + '+legacyRedirects.length+' legacy 301 redirects staged');
