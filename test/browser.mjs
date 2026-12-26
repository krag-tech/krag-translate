// Tests krag-translate.js in Chrome, against the real Google Translate: node test/browser.mjs
// CHROME can hold the path of the browser.
import {spawn} from 'node:child_process';import http from 'node:http';import fs from 'node:fs';import os from 'node:os';const S=os.tmpdir()+'/krag-translate-test',R=new URL('..',import.meta.url).pathname,port=9413,sleep=m=>new Promise(r=>setTimeout(r,m));
const page=(b,h='')=>`<!doctype html><html lang="en"><head><meta charset=utf-8><style>button{background:red!important;font-size:40px}body{margin:20px;font:18px sans-serif}*{letter-spacing:0}</style>${h}</head><body><h1 id=h>Good morning, welcome to our shop</h1><p>We bake bread every day.</p>${b}<script src="/krag-translate.js"></script></body></html>`;
const P={'/':page('<krag-translate id=m languages="en si ta ar" flags></krag-translate><br><krag-translate id=t look=text languages="en,si,ta"></krag-translate><krag-translate id=l look=list languages="si fr" flags="fr:ca"></krag-translate>'),'/two':page('<krag-translate id=m languages="en si ta"></krag-translate>'),'/bad':page('<krag-translate id=m languages="en si xx <img> javascript:alert(1)"></krag-translate>'),'/csp':page('<krag-translate id=m languages="en si"></krag-translate>','<meta http-equiv="Content-Security-Policy" content="script-src \'self\'">')};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(P[u]){r.setHeader('content-type','text/html');return r.end(P[u])}try{r.setHeader('content-type',u.endsWith('.svg')?'image/svg+xml':'text/javascript');r.end(fs.readFileSync(R+u.slice(1)))}catch{r.statusCode=404;r.end()}}).listen(4392,'127.0.0.1');
fs.rmSync(S,{recursive:true,force:true});fs.mkdirSync(S+'/shots',{recursive:true});
const ch=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+S+'/prof-kt','--no-first-run','about:blank'],{stdio:'ignore'});setTimeout(()=>{console.log('TIMEOUT');ch.kill();process.exit(1)},75000);
let ok;for(let i=0;i<50&&!ok;i++){await sleep(200);ok=await fetch(`http://127.0.0.1:${port}/json`).catch(()=>0)}
const t=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const p=new Map;let hosts=new Set;ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.method==='Runtime.exceptionThrown')console.log('ERR',d.params.exceptionDetails.exception?.description);if(d.method==='Network.requestWillBeSent')hosts.add(new URL(d.params.request.url).host);if(d.id)p.get(d.id)?.(d.result)};
const c=(method,params={})=>new Promise(r=>{p.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const e=async x=>(await c('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true})).result.value;
let good=0,bad=0;const is=(n,v,x)=>{v?good++:(bad++,console.log('FAIL',n,x??''))};const until=async(x,ms=9000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await e(x))return true;await sleep(100)}return false};
await c('Network.enable');await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:900,height:700,deviceScaleFactor:1.5,mobile:false});
const go=async u=>{await c('Page.navigate',{url:'http://127.0.0.1:4392'+u});await sleep(900)};
const click=async x=>{const r=await e(`(()=>{const b=(${x}).getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}})()`);for(const type of ['mousePressed','mouseReleased'])await c('Input.dispatchMouseEvent',{type,...r,button:'left',clickCount:1});await sleep(150)};
const key=async k=>{for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key:k,code:k,...(k==='Enter'&&type==='keyDown'?{text:'\r'}:{}),windowsVirtualKeyCode:{ArrowDown:40,Escape:27,Enter:13,Tab:9}[k]});await sleep(150)};
const shot=async n=>fs.writeFileSync(`${S}/shots/${n}.png`,Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'));
const m='document.querySelector("#m").shadowRoot',h='document.querySelector("#h").innerText';
await go('/');is('nothing asked from Google before a choice',![...hosts].some(x=>/google/.test(x)),[...hosts]);
is('names in their own script',await e(`[...${m}.querySelectorAll('li span')].map(x=>x.textContent).join()`)==='English,සිංහල,தமிழ்,العربية',await e(`[...${m}.querySelectorAll('li span')].map(x=>x.textContent).join()`));
is('own language is added',await e(`document.querySelector('#l').shadowRoot.querySelectorAll('li').length`)===3);
is('own flag',await e(`document.querySelector('#l').shadowRoot.querySelectorAll('img').length===2`));
is('page style does not leak in',await e(`getComputedStyle(${m}.querySelector('.open')).backgroundColor`)!=='rgb(255, 0, 0)');
await click(`${m}.querySelector('.open')`);is('opens',await e(`!${m}.querySelector('ul').hidden`));await shot('kt-open');
await key('Escape');is('escape closes',await e(`${m}.querySelector('ul').hidden`));
await key('ArrowDown');await key('ArrowDown');is('arrow keys',await e(`${m}.activeElement?.dataset.code`)==='si',await e(`${m}.activeElement?.dataset.code`));
await e(`window.heard=[];document.addEventListener('krag-translate',x=>heard.push(x.detail.lang))`);
await key('Enter');is('sinhala',await until(`/[\\u0D80-\\u0DFF]/.test(${h})`),await e(h));is('event',await until(`heard.join()==='si'`),await e('heard.join()'));
is('all switchers follow',await e(`document.querySelector('#t').shadowRoot.querySelector('[aria-current=true]').dataset.code`)==='si');
is('names stay',await e(`${m}.querySelectorAll('li span')[0].textContent`)==='English');
await sleep(600);is('page not pushed down',await e(`document.querySelector('#h').getBoundingClientRect().top`)<60,await e(`document.querySelector('#h').getBoundingClientRect().top`));
is('no google bar',await e(`[...document.querySelectorAll('iframe.skiptranslate')].every(f=>getComputedStyle(f).display==='none')`));await shot('kt-si');
await click(`document.querySelector('#t').shadowRoot.querySelectorAll('li button')[2]`);is('tamil straight after',await until(`/[\\u0B80-\\u0BFF]/.test(${h})`),await e(h));
await go('/two');is('stays on the next page',await until(`/[\\u0B80-\\u0BFF]/.test(${h})`),await e(h));is('switcher knows it',await e(`KragTranslate.lang`)==='ta');
await e(`KragTranslate.set('en')`).catch(()=>{});await sleep(1800);is('back to the original',await e(h)==='Good morning, welcome to our shop',await e(h));is('cookie gone',!(await e('document.cookie')).includes('googtrans'),await e('document.cookie'));
await go('/');await e(`KragTranslate.set('ar')`);is('right to left',await until(`document.documentElement.classList.contains('translated-rtl')`));is('arabic not pushed down',await e(`document.querySelector('#h').getBoundingClientRect().top`)<60);await e(`KragTranslate.set('en')`).catch(()=>{});await sleep(1500);
await go('/bad');is('bad codes dropped',await e(`${m}.querySelectorAll('li').length`)===3&&await e(`!${m}.querySelector('ul img')`),await e(`${m}.querySelector('ul').innerHTML`));
is('unknown language says so',/no language/.test(await e(`KragTranslate.set('xx').then(()=>'no error',x=>x.message)`)));
await c('Network.setBlockedURLs',{urls:['*translate.google.com*']});await go('/two');await e(`${m}.querySelectorAll('li button')[1].click()`);is('blocked: tells the visitor',await until(`${m}.querySelector('p').textContent.includes('not available')`));is('blocked: page still fine',await e(h)==='Good morning, welcome to our shop');
await c('Network.setBlockedURLs',{urls:[]});await e(`${m}.querySelectorAll('li button')[1].click()`);is('works after a retry',await until(`/[\\u0D80-\\u0DFF]/.test(${h})`));
console.log(good+' ok, '+bad+' bad');ch.kill();process.exit(bad?1:0)
