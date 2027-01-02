import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json'};
createServer(async(req,res)=>{ try{ let p=req.url.split('?')[0]; if(p.endsWith('/'))p+='index.html';
  const data=await readFile(join(process.cwd(),p));
  res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream'}); res.end(data);
}catch{ res.writeHead(404); res.end('Not found'); } }).listen(process.env.PORT||5173,()=>console.log('Escape the Villa dev server'));
