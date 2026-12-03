import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const studio=process.argv[2];
if(!studio)throw Error('Usage: node scripts/prepare-residays-assets.mjs <batterseaworks-site directory>');
const sharp=createRequire(path.join(studio,'package.json'))('sharp');
const target='assets/residays';await fs.mkdir(target,{recursive:true});
const shots={progress:'04_Residency_Progress',history:'02_Travel_History_Export',replay:'03_Replay_Every_Journey',import:'06_Import_in_Minutes',footprint:'07_Travel_Footprint',highlights:'08_Travel_Highlights'};
for(const [name,source] of Object.entries(shots)){
 for(const width of [360,720,1080]){
  for(const format of ['webp','avif'])await sharp(path.join(studio,`src/assets/apps/residays/en-US/${source}.png`)).resize({width,withoutEnlargement:true})[format]({quality:format==='webp'?84:60}).toFile(`${target}/${name}-${width}.${format}`);
 }
}
for(const width of [64,128,256])await sharp(path.join(studio,'src/assets/apps/residays/icon.png')).resize(width).webp({quality:90}).toFile(`${target}/icon-${width}.webp`);
for(const lang of ['en','es'])await fs.copyFile(path.join(studio,`public/media/badges/${lang}.svg`),`${target}/app-store-${lang}.svg`);
for(const extension of ['jpg','mp4','webm'])await fs.copyFile(path.join(studio,`public/media/video/residays/hero.${extension}`),`${target}/overview.${extension}`);
const icon=await fs.readFile(`${target}/icon-256.webp`),screen=await fs.readFile(`${target}/progress-720.webp`);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="bg"><stop stop-color="#f3f7ff"/><stop offset="1" stop-color="#dce7ff"/></linearGradient><clipPath id="screen"><rect x="820" y="50" width="290" height="700" rx="30"/></clipPath></defs><rect width="1200" height="630" fill="url(#bg)"/><image href="data:image/webp;base64,${icon.toString('base64')}" x="75" y="70" width="82" height="82"/><g font-family="Helvetica,Arial,sans-serif" fill="#102b55"><text x="75" y="240" font-size="72" font-weight="700">ResiDays</text><text x="75" y="330" font-size="42" font-weight="600">Your travels. Your days.</text><text x="75" y="390" font-size="42" font-weight="600">In one place.</text><text x="75" y="490" font-size="25">Canada PR · Citizenship · U.S. presence</text><text x="75" y="555" font-size="21">For iPhone. From the maker of CountToday.</text></g><image href="data:image/webp;base64,${screen.toString('base64')}" x="820" y="50" width="290" height="629" clip-path="url(#screen)"/></svg>`;
await sharp(Buffer.from(svg)).jpeg({quality:88}).toFile(`${target}/share.jpg`);
console.log('Prepared optimized ResiDays screenshots, app icon, official Apple badges and existing overview video.');
