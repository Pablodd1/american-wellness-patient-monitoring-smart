import http from 'node:http';
// Local synthetic identity fixture only. Never part of the hosted application.
let failNextSave=false;
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1:4173');
 if(url.origin!=='http://127.0.0.1:4173') {res.writeHead(400).end();return;}
 if(url.pathname==='/__smoke__/fail-next-save'&&req.method==='POST'){failNextSave=true;res.writeHead(200,{'Content-Type':'application/json'}).end('{"armed":true}');return;}
 if(failNextSave&&url.pathname==='/api/test-case'&&req.method==='POST'){failNextSave=false;res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"Simulated test storage outage. Keep your draft open and retry."}');return;}
 const headers={...req.headers,host:'127.0.0.1:8787','oai-authenticated-user-id':'local-smoke-fictional-owner','oai-authenticated-user-email':'smoke@example.invalid'};
 if(headers.origin==='http://127.0.0.1:4173')headers.origin='http://127.0.0.1:8787';
 const upstream=http.request('http://127.0.0.1:8787'+url.pathname+url.search,{method:req.method,headers},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res);});
 upstream.on('error',()=>{res.writeHead(502).end('Local smoke worker unavailable');});req.pipe(upstream);
 }catch{res.writeHead(500).end('Local smoke harness error');}});
server.listen(4173,'127.0.0.1',()=>console.log('Synthetic local smoke UI: http://127.0.0.1:4173'));
