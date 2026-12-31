// Rebuild the silent English demo from the local UI recording and reviewed subtitles.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../../work/showcase-070/',import.meta.url))
const list = readFileSync(new URL('../../release/PaperNet-Showcase.en.srt',import.meta.url),'utf8')
  .trim().replaceAll('\r','').split('\n\n')
const topics = ["PAPERNET","01   PREDICT","FIRST TRY","02   SCAN","OCCLUSION","ONE MOVE","RESULT","TWO SCREENS","03   CAMERA","PREDICTION","TEST IT","ONE MOVE","04   CAMPUS","THE PROBLEM","PREVIEW B","PREVIEW D","APPLY","CHECK","05   COMPARE","TRADE-OFF","06   ASSESS","EXPLAIN","EVIDENCE","07   BUILD","AI ASSISTANCE","TRY IT"]
if(list.length !== topics.length) throw Error('Check subtitle chapters')
const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 900
WrapStyle: 0
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Line,Segoe UI,29,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,4,242,26,0,1
Style: Topic,Segoe UI,22,&H00F6D197,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,1,0,1,0,0,4,30,1150,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
const dialogue = list.map((block, i) => {
  const [, interval, line] = block.split('\n')
  const [start, end] = interval.split(' --> ').map(t=>t.slice(1,8)+'.00')
  return ['Topic','Line'].map((style,index) =>
    `Dialogue: 0,${start},${end},${style},,0,0,0,,{\\pos(${index ? 245 : 28},855)}${index ? line : topics[i]}`).join('\n')
}).join('\n')
writeFileSync(cwd+'showcase.ass',header+dialogue+'\n')
const filter = 'fps=25,pad=1440:900:0:0:color=0x10253E,drawbox=x=217:y=831:w=2:h=48:color=0x446685:t=fill,ass=showcase.ass'
execFileSync('ffmpeg',['-v','error','-n','-ss','3','-i','showcase.webm','-t','150','-vf',filter,
  '-c:v','libx264','-preset','veryfast','-crf','18','-threads','4','-pix_fmt','yuv420p',
  '-movflags','+faststart','-an','showcase.mp4'],{cwd,stdio:'inherit'})
