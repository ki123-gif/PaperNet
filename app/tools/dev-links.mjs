import { createReadStream, statSync } from 'node:fs'

// Keep the same links in standalone HTML and the Vite dev server. Only the
// public assets below may leave the app directory. Never mount all of release/.
const entries = new Map([
  ['/', '/home.html'],
  ['/PaperNet-Lab.html', '/index.html'],
  ['/PaperNet-AR.html', '/ar.html'],
  ['/PaperNet-Free.html', '/free.html'],
  ['/PaperNet-Field.html', '/field.html'],
  ['/PaperNet-Report.html', '/report.html'],
])
const media = new Map([
  ['/PaperNet-Cards.pdf','application/pdf'],
  ['/PaperNet-Showcase.mp4','video/mp4'],
  ['/PaperNet-Showcase.en.srt','application/x-subrip; charset=utf-8'],
  ['/PaperNet-Self-Check.html','text/html; charset=utf-8'],
])

export const devLinks = {
  name:'papernet-dev-links',
  apply:'serve',
  configureServer(server) {
    server.middlewares.use((req,res,next)=>{
      if (!req.url || !['GET','HEAD'].includes(req.method)) return next()
      const path=req.url.split('?')[0]
      if (entries.has(path)) {
        req.url=entries.get(path)+req.url.slice(path.length)
        return next()
      }
      if (!media.has(path)) return next()
      const file=new URL('../../release'+path,import.meta.url)
      const {size}=statSync(file)
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
      const start=range ? Number(range[1]) : 0
      const end=range?.[2] ? Math.min(Number(range[2]),size-1) : size-1
      if(start>end){
        res.writeHead(416,{'Content-Range':'bytes */'+size})
        return res.end()
      }
      res.setHeader('Content-Type',media.get(path))
      res.setHeader('Content-Length',end-start+1)
      res.setHeader('Accept-Ranges','bytes')
      if(range){
        res.statusCode=206
        res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
      }
      if(req.method==='HEAD')return res.end()
      const stream=createReadStream(file,{start,end})
      stream.on('error',next)
      res.once('close',()=>stream.destroy())
      stream.pipe(res)
    })
  },
}
