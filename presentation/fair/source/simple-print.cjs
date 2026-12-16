const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs');
(async()=>{let b=await chromium.launch({channel:'msedge',headless:true});try{const p=await b.newPage({viewport:{width:1160,height:840}});const imgs=pages=>pages.map(a=>'<img src="data:image/png;base64,'+fs.readFileSync('simple'+a+'.png').toString('base64')+'">').join('');const pages=Array.from({length:10},(_,i)=>i+1);
await p.setContent("<style>body{display:grid;grid-template-columns:repeat(2,570px);gap:4px;background:#eee}img{width:570px;height:320px}</style>"+imgs(pages));await p.screenshot({path:'simpleproof.png',fullPage:true});
await p.setContent('<title>RheinWerk | The 250th Housing</title><style>@page{size:1280px 720px;margin:0}body{margin:0}img{display:block;width:1280px;height:720px;break-after:page}img:last-child{break-after:auto}</style>'+imgs(pages));
await p.pdf({path:path.resolve('..','The 250th Housing.pdf'),printBackground:true,preferCSSPageSize:true})}finally{await b.close()}})()
