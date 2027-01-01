import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as icons from 'simple-icons'
const hash=s=>createHash('sha256').update(s).digest('hex')
const inputKey=hash(['profile/data/github.json','profile/render.mjs','package-lock.json'].map(p=>fs.readFileSync(p,'utf8').replaceAll('\r','')).join('\n'))
const previous=fs.existsSync('README.md')?fs.readFileSync('README.md','utf8').replaceAll('\r',''):''
const marker=body=>`<!-- profile ${hash(inputKey+body)} -->`
const current=previous.split('\n<!-- profile ')[0]
const refs=[...current.matchAll(/(?:src|srcset)="(profile\/cards\/[\w-]+-([0-9a-f]{12})-(?:dark|light)\.svg)"/g)]
function intact([,file,key]){
 return fs.existsSync(file)&&hash(fs.readFileSync(file,'utf8').replaceAll('\r','')).startsWith(key)
}
if(previous===current+'\n'+marker(current)+'\n' && refs.length && refs.every(intact)){
 console.log('No change to public profile or renderer. All cards verified. Skipping render.')
 process.exit(0)
}
const read=n=>JSON.parse(fs.readFileSync('profile/'+n+'.json'))
const {profile:c,portrait,days,stats,langs,followers}=read('data/github')
const clip=(s,n)=>{const chars=Array.from(String(s||'').replace(/[\s\x00-\x1f]+/g,' ').trim());return chars.length>n?chars.slice(0,n-1).join('')+'…':chars.join('')}
const pixelName=c.name.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replaceAll('Đ','D').replace(/\s+/g,' ').trim()
const outputs=new Set()
const base='https://github.com/'+c.login
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const glyphs=Object.fromEntries(Object.entries({
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110e',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e','-':'0000001f000000','_':'0000000000001f'
}).map(([k,v])=>[k,v.match(/../g).map(h=>parseInt(h,16))]))
const files=new Map()
let md=''
fs.mkdirSync('profile/cards',{recursive:true})
for(const theme of ['light','dark']){
const dark=theme==='dark'
const [bg,line,ink,muted,empty,low,mid,red,a]= (dark?'100E13 422231 FFF3F1 CFB0B8 2D1821 632036 A32640 E82247 FF556D':'FFF9F7 EBCFD3 280F1A 78525D F6E7E7 FBBAC0 F27485 DB163F B50B32').split(' ').map(s=>'#'+s)
const colors=[empty,low,mid,red,a]
const text=(x,y,t,size=24,color=ink,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${esc(t)}</text>`
const box=(x,y,w,h,f,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`
const fx=(i,s,k='pop')=>`<g style="animation-name:${k};animation-delay:${Math.round(i)}ms">${s}</g>`
const label=(n,t)=>box(36,34,16,16,a)+text(69,52,`${n} / ${t}`,28)
const paths={
 Stars:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z',
 Repos:'M5 3h14v18H5a3 3 0 0 1 0-6h14M2 18V6a3 3 0 0 1 3-3M7 7h7M7 11h5',
 Followers:'M2 21v-2a6 5 0 0 1 12 0v2 M8 3a4 4 0 1 0 .01 0M16 4a4 4 0 0 1 0 8M17 15q5 1 5 6',
 Fork:'M6 3a2 2 0 1 0 .01 0M18 3a2 2 0 1 0 .01 0M12 17a2 2 0 1 0 .01 0M6 7v2q0 3 6 3t6-3V7M12 12v5',
 Website:'M12 2a10 10 0 1 0 .01 0 M12 2q-8 10 0 20 8-10 0-20M2 12h20',
 Arrow:'M5 19 19 5M6 5h13v13',
 Trophy:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5M7 21h10',
 Fire:'M9 13q-2-7 4-11-1 6 4 9l1-4q7 12-5 15Q0 22 6 9Z',
 Calendar:'M3 5h18v16H3ZM7 2v6M17 2v6M3 10h18M8 15h2M14 15h2',
 Code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18'
}
const compact=n=>new Intl.NumberFormat('en',{notation:'compact'}).format(n)
const icon=(key,x,y,w,color=a)=>`<path transform="translate(${x} ${y}) scale(${w/24})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="${paths[key]||paths.Code}"/>`
const badges=Object.fromEntries(Object.entries(icons).filter(([k])=>k.startsWith('si')).map(([k,v])=>[k.slice(2).toLowerCase(),v]))
function logo(title,x,y,w,url=''){
 const host=url?new URL(url).hostname.replace(/^www\./,''):''
 const name=({'bio.link':'biolink','x.com':'x','twitter.com':'x','youtube.com':'youtube','instagram.com':'instagram','t.me':'telegram','discord.gg':'discord'})[host]||({Shell:'gnubash',Dockerfile:'docker',HTML:'html5','C++':'cplusplus','C#':'sharp',Batchfile:'gnometerminal','Objective-C':'apple'})[title]||title.toLowerCase().replace(/[^a-z0-9]/g,'')
 const brand=badges[name]
 if(host==='linkedin.com'||name==='linkedin')return box(x,y,w,w,a,5)+text(x+w/2,y+w*.78,'in',w*.68,bg,'middle')
 return brand?.path?`<path transform="translate(${x} ${y}) scale(${w/24})" fill="${a}" d="${brand.path}"/>`:icon(paths[title]?title:url?'Website':'Code',x,y,w)
}
function typeBio(width,x,y,font,gap){
 const body=clip(c.role,width*2)
 const words=body.lastIndexOf(' ',width)
 const cut=words>=body.length-width&&words>0?words:width
 const lines=body.length<=width?[body]:[body.slice(0,cut),body.slice(cut).trim()]
 const advance=font*.61
 let count=0
 const chars=lines.map((s,k)=>Array.from(s).map((ch,i)=>{
  const ms=890+count++*34
  return ch===' '?'':fx(ms,text(+(x+i*advance).toFixed(1),y+k*gap,ch,font),'type')
 }).join('')).join('')
 const cursor=box(x+Array.from(lines.at(-1)).length*advance,y+gap*(lines.length-1)-font*.8,12,font*.92,a,2)
 return chars+`<g class="cursor moving">${cursor}</g>`
}
function narrow(id,body){
 if(id.startsWith('header-')){
  const end=body.indexOf('</g>')+4
  const start=body.indexOf('</text>',body.indexOf('</text>')+7)+7
  const name=body.slice(start,body.indexOf('<text x="473" y="317"'))
  return [462,`<g transform="translate(8 8) scale(.57)">${body.slice(0,end)}</g>`+text(290,77,'@'+clip(c.login,18),27,a)+`<g transform="translate(87 68) scale(.42)">${name}</g>`+text(290,226,clip(c.location,20),26,muted)+box(28,274,574,2,line)+text(30,327,'>',30,a)+typeBio(32,63,327,27,37)+text(30,426,compact(followers)+' followers / '+compact(stats[4])+' public repos',25,muted)]
 }
 if(id==='log')return [80+c.log.length*86,label('01','Public activity')+seq(c.log.length,i=>{
  const [msg,date]=c.log[i],y=103+i*86
  return fx(i*150,box(32,y-17,16,16,a)+text(66,y,clip(msg.replace(c.login+'/',''),34),26)+text(66,y+33,date,23,muted),'drop')
 })]
 if(id==='stack')return [96+Math.ceil(c.stack.length/2)*90,label('02','Toolbox')+seq(c.stack.length,i=>{
  const x=24+i%2*297,y=77+Math.floor(i/2)*90
  return fx(i*110,box(x,y,284,78,empty,12)+logo(c.stack[i],x+14,y+16,45)+text(x+72,y+49,clip(c.stack[i],12),Math.min(29,320/c.stack[i].length)),'drop')
 })]
 if(id==='milestones')return [350,label('07','Milestones')+text(602,50,'Past year',23,muted,'end')+[['Fire','Best streak',best+' days'],['Trophy','Busiest day',compact(peakDay[1])+' actions'],['Calendar','Active days',active+' days']].map(([key,title,value],i)=>box(25,78+i*86,580,74,empty,12)+icon(key,41,97+i*86,34)+text(96,124+i*86,title,27)+text(580,124+i*86,value,27,a,'end')).join('')]
 if(id==='year')return [272,label('08','Contribution snake')+`<g transform="translate(8 37) scale(.48)">${graph}</g>`+text(30,202,sum+' contributions',26,a)+text(600,202,run+'d streak',25,ink,'end')+text(30,246,days[0][0]+' / '+end,23,muted)]
 if(id==='projects')return [82,label('09',section)]
 if(id==='push')return [138,text(30,51,'$ git push origin main',25)+seq(14,i=>fx(i*72,box(30+i*15,90,12,12,a)))+fx(1150,text(600,105,'Everything up-to-date',25,ink,'end'),'drop')]
}
async function card(id,alt,h,body,w=1280,url='',end=true,css='',small=false){
const mobile=!small&&w===1280?narrow(id,body):null
if(mobile)await card(id+'-mobile',alt,mobile[0],mobile[1],630,'',true,css,true)
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${dark?'#25131e':'#fff0f1'}"/><stop offset=".72" stop-color="${bg}"/></linearGradient><linearGradient id="hot"><stop stop-color="${a}"/><stop offset="1" stop-color="${red}"/></linearGradient></defs><style>
text{font-family:"JetBrains Mono",Consolas,"Liberation Mono",monospace;font-weight:600}g[style]{transform-box:fill-box;transform-origin:center;animation-duration:12s;animation-iteration-count:infinite;animation-fill-mode:both}
@keyframes pop{0%,100%{opacity:0;transform:scale(.1)}4%,85%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,100%{opacity:0;transform:scaleX(0)}5%,86%{opacity:1;transform:scaleX(1)}}
@keyframes drop{0%,100%{opacity:0;transform:translateY(-24px)}5%,87%{opacity:1;transform:none}}
@keyframes glow{0%,100%{opacity:0}5%,92%{opacity:1}17%,25%{filter:none}20%{filter:brightness(1.6) drop-shadow(0 0 5px ${a})}}
@keyframes type{0%,99%,100%{opacity:0}1%,92%{opacity:1}}
${css}
@media(prefers-reduced-motion:reduce){*{animation:none!important;filter:none!important}.moving{display:none}}
</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="24" fill="url(#bg)" stroke="${line}" stroke-width="2"/>${body}</svg>`
svg=svg.replace(/^@keyframes (\w+).*$/gm,(rule,k)=>['pop','flip','drop','glow','type'].includes(k)&&!body.includes('animation-name:'+k+';')?'':rule)
if(!body.includes('url(#hot)'))svg=svg.replace(/<linearGradient id="hot".*?<\/linearGradient>/,'')

const filename=id+'-'+createHash('sha256').update(svg).digest('hex').slice(0,12)+'-'+theme+'.svg'
outputs.add(filename)
if(!fs.existsSync('profile/cards/'+filename)||fs.readFileSync('profile/cards/'+filename,'utf8')!==svg)fs.writeFileSync('profile/cards/'+filename,svg)
files.set(id+theme,'profile/cards/'+filename)
if(dark&&!small){
const source=(key,media)=>`<source media="${media}" srcset="${files.get(key)}">`
const narrowSources=mobile?source(id+'-mobiledark','(max-width: 767px) and (prefers-color-scheme: dark)')+source(id+'-mobilelight','(max-width: 767px)'):''
const pic=`<picture>${narrowSources}${source(id+'dark','(prefers-color-scheme: dark)')}<img src="${files.get(id+'light')}" width="${w===1280?'100%':w===630?408:200}" alt="${esc(alt)}"></picture>`

md+=(url?`<a href="${esc(url)}">${pic}</a>`:pic)+(end?'\n\n':' ')
}
}
const shades=dark?['#651219','#841923','#bc3036','#f65b52','#ff9785','#ffc6af','#ffe3ce',empty]:['#43090e','#710d13','#a9161a','#d43734','#ed7368','#f6a49b','#ffd2c7',empty]
if(portrait.length!==80||portrait.some(r=>!/^[0-6]{80}$/.test(r)))throw Error('Expected 80x80 avatar')
// Merge adjacent pixels of the same color, then draw the fine grid once.
const tiles=Array.from({length:7},()=>[])
for(const [y,row] of portrait.entries()){
 for(let x=0;x<80;){
  let stop=x+1
  while(stop<80&&row[stop]===row[x])stop++
  tiles[row[x]].push(`M${x*5} ${y*5+2.3}H${stop*5}`)
  x=stop
 }
}
const stripes=tiles.map((d,i)=>d.length?`<path stroke="${shades[i]}" stroke-width="4.6" d="${d.join('')}"/>`:'').join('')
const lines=seq(80,i=>`M${5*i+4.8} 0v400`)
let hero=`<rect x="22" y="22" width="416" height="416" rx="14" fill="${bg}" stroke="${red}" stroke-width="2" class="rim"/><g transform="translate(30 30)">${stripes}<path stroke="${bg}" stroke-width=".4" d="${lines}"/></g>`
hero+=text(473,78,'@'+clip(c.login,17),32,a)+text(1230,78,clip([c.location,c.tag].filter(Boolean).join(' / '),20),29,muted,'end')
if(/^[A-Z0-9 _-]{1,12}$/.test(pixelName)&&/[A-Z0-9]/.test(pixelName)){
 const cols=pixelName.length*6-1,step=Math.min(20,780/cols)
 const dots=[[],[]]
 const letters=seq(cols,x=>{
  const lit=[]
  for(let y=0;y<7;y++){
   const on=glyphs[pixelName[Math.floor(x/6)]]?.[y]&(16>>(x%6))
   const cmd=`M${x*100} ${y*100}h84v84h-84z`
   dots[Number((x*73+y*37+x*y*3)%11<2)].push(cmd)
   if(on)lit.push(cmd)
  }
  return lit.length?fx(280+x*1250/cols,`<path fill="url(#hot)" d="${lit.join('')}"/>`,'glow'):''
 })
 hero+=`<g transform="translate(473 ${195-3.5*step}) scale(${step/100})"><path fill="${empty}" d="${dots[0].join('')}"/><path fill="${low}" d="${dots[1].join('')}"/>${letters}</g>`
}else hero+=fx(200,text(473,222,clip(c.name,27),Math.min(84,1240/Math.min(27,c.name.length)),a),'glow')
hero+=text(473,317,'>',36,a)+typeBio(34,514,317,34,40)
hero+=text(473,410,compact(followers)+' followers  /  '+compact(stats[4])+' public repos',29,muted)
const avatarId='header-'+createHash('sha256').update(portrait.join('')).digest('hex').slice(0,12)
await card(avatarId,[c.name,c.role,c.location].filter(Boolean).join(' · '),460,hero,1280,'',true,`.rim{animation:pulse 4s ease-in-out infinite}.cursor{animation:blink 1.2s steps(1) infinite}@keyframes pulse{50%{filter:drop-shadow(0 0 9px ${red})}}@keyframes blink{50%{opacity:0}}`)
await card('log','GitHub timeline',96+c.log.length*59,label('01','Public activity')+seq(c.log.length,i=>{
 const [msg,date]=c.log[i],y=111+i*59
 return fx(i*260,(i<c.log.length-1?box(54,y,4,59,mid):'')+box(46,y-16,20,20,i?mid:a)+text(96,y,createHash('sha1').update(msg).digest('hex').slice(0,7),24,a)+text(255,y,clip(msg,42),29)+text(1236,y,date,27,muted,'end'),'drop')
}))
await card('stack',c.stack.join(', '),Math.ceil(c.stack.length/4)*100+96,label('02','Toolbox')+seq(c.stack.length,i=>{
 const x=33+i%4*306,y=76+Math.floor(i/4)*100
 return fx(i*110,box(x,y,292,86,empty,14)+logo(c.stack[i],x+16,y+18,50)+text(x+80,y+54,clip(c.stack[i],12),Math.min(29,320/c.stack[i].length)), 'drop')
}))
await card('stats','Activity over the past year, stars and public repositories',398,label('03','Activity')+seq(5,i=>{
const x=77+i*119,n=stats[i]?Math.max(1,Math.round(9*Math.log1p(stats[i])/Math.log1p(Math.max(...stats,1)))):0
return seq(n,j=>fx(i*95+j*103,box(x-32,296-j*22,64,18,j===n-1?a:red),'drop'))+text(x,302-n*22,stats[i],28,ink,'middle')+text(x,355,['Commits','PRs','Issues','Stars','Repos'][i],21,muted,'middle')
}),630,'',false)
const total=Object.values(langs).reduce((a,b)=>a+b,0)
let entries=Object.entries(langs).sort((a,b)=>b[1]-a[1])
if(entries.length>5)entries=[...entries.slice(0,4),['Other',entries.slice(4).reduce((s,v)=>s+v[1],0)]]
const palette=[a,red,mid,muted,low]
let grid='',offset=0
entries.forEach(([lang,n],i)=>{
const next=offset+100*n/total
for(let j=Math.round(offset);j<Math.round(next);j++)grid+=fx(j*14,box(35+j%10*27,93+Math.floor(j/10)*27,23,23,palette[i]))
grid+=box(333,107+i*53,16,16,palette[i])+text(363,123+i*53,clip(lang,10),23)+text(598,123+i*53,(n*100/total).toFixed(1)+'%',23,muted,'end')
offset=next
})
await card('languages','Languages by bytes in original projects',398,label('04','Languages')+(grid||text(35,190,'No public language data',24,muted)),630)
let best=0,run=0,last=0,sum=0
days.forEach(([,v],i)=>{sum+=v;run=v?run+1:0;if(run>best){best=run;last=i}})
const shift=new Date(days[0][0]).getUTCDay()

const monthly=new Map(),week=Array(7).fill(0)
for(const [date,n] of days){
 const key=date.slice(0,7)
 monthly.set(key,(monthly.get(key)||0)+n)
 week[(new Date(date).getUTCDay()+6)%7]+=n
}
const months=[...monthly].slice(-12)
const shortMonth=k=>new Date(k+'-01').toLocaleString('en',{timeZone:'UTC',month:'short'})
function chart(values,labels){
 const peak=Math.max(1,...values),gap=574/values.length
 return seq(values.length,i=>{
  const n=values[i],x=28+gap*(i+.5),height=Math.round(164*n/peak)
  return box(x-gap*.32,266-height,gap*.64,height+3,n===peak?a:n?red:line,3)+fx(80*i,text(x,249-height,compact(n),values.length>8?19:24,ink,'middle'),'drop')+text(x,306,labels[i],21,muted,'middle')
 })
}
await card('monthly','Contributions per month, including this month',340,label('05','Monthly contributions')+chart(months.map(m=>m[1]),months.map(m=>shortMonth(m[0]))),630,'',false)
await card('weekday','Contributions by weekday over the past year',340,label('06','By weekday')+chart(week,['Mon','Tue','Wed','Thu','Fri','Sat','Sun']),630)
const end=days.at(-1)[0]
const active=days.filter(d=>d[1]>0).length
const peakDay=days.reduce((prev,d)=>d[1]>prev[1]?d:prev)
const milestone=(x,key,title,value,detail)=>box(x,85,391,149,empty,15)+icon(key,x+22,107,38)+text(x+79,133,title,27,muted)+text(x+24,181,value,36,ink)+text(x+24,216,detail,24,a)
await card('milestones','Personal records based on the contribution calendar',262,label('07','Milestones')+text(1245,52,'Past year',26,muted,'end')+milestone(33,'Fire','Best streak',best+' days',best?days[last-best+1][0].slice(5)+' to '+days[last][0].slice(5):'No streak yet')+milestone(445,'Trophy','Busiest day',compact(peakDay[1])+' actions',peakDay[1]?peakDay[0]:'No activity yet')+milestone(857,'Calendar','Active days',active+' days',Math.round(100*active/days.length)+'% of calendar'))
// Visit every active day in each week, starting at the closest end.
const columns=Math.ceil((shift+days.length)/7),step=1208/columns
const pos=(x,y)=>[37+x*step,94+y*step].map(n=>+n.toFixed(2))
const route=[],hits=new Map()
let row=3
for(let x=0;x<columns;x++){
 const rows=Array.from({length:7},(_,y)=>y).filter(y=>days[x*7+y-shift]?.[1])
 if(Math.abs(row-rows[0])>Math.abs(row-rows.at(-1)))rows.reverse()
 const visit=()=>{const i=x*7+row-shift;if(!hits.has(i))hits.set(i,route.length);route.push(pos(x,row))}
 visit()
 for(const target of rows)while(row!==target){row+=Math.sign(target-row);visit()}
}
if(days.some((d,i)=>d[1]&&!hits.has(i)))throw Error('Incomplete snake route')
const duration=Math.max(18,route.length*.135),pct=i=>+(8+i*76/route.length).toFixed(3)
let css=`@keyframes travel{${route.map(([x,y],i)=>`${pct(i)}%{transform:translate(${x}px,${y}px)}`).join('')}0%,7%,85%,100%{opacity:0}9%,83%{opacity:1}}`
const blank=seq(days.length,i=>{const j=i+shift,[x,y]=pos(Math.floor(j/7),j%7);return 'M'+x+' '+y+'h'+(step-4).toFixed(2)+'v'+(step-4).toFixed(2)+'h-'+(step-4).toFixed(2)+'z'})
let graph='<path fill="'+empty+'" d="'+blank+'"/>'+seq(days.length,i=>{
 const n=days[i][1],j=i+shift,[x,y]=pos(Math.floor(j/7),j%7)
 const cell=f=>box(x,y,+(step-4).toFixed(2),+(step-4).toFixed(2),f,4)
 if(!n)return ''
 const t=pct(hits.get(i))
 css+=`@keyframes eat${i}{0%,${t}%,100%{opacity:1}${t+.15}%,88%{opacity:0}}`
 return `<g style="animation:eat${i} ${duration}s linear infinite">${cell(colors[Math.min(4,Math.ceil(Math.log2(n+1)))])}</g>`
})
if(active)graph+=seq(8,k=>{
 const i=7-k
 return `<g class="moving" opacity="0" style="animation:travel ${duration}s linear ${i*duration*.76/route.length}s infinite both">${box(0,0,step-4,step-4,i===0?ink:a,5).replace('<rect',`<rect opacity="${1-i*.107}"`)}${i===0?box(4,4,3,4,bg,1)+box(11,4,3,4,bg,1):''}</g>`
})
await card('year',sum+' contributions, current streak '+run+' days',326,label('08','Contribution snake')+text(1246,52,compact(sum)+' contributions',29,a,'end')+graph+text(37,293,days[0][0]+'  /  '+end,26,muted)+text(1244,293,'Current streak  '+run+'d',26,ink,'end'),1280,'',true,css)
const section=c.pinned?'Pinned repositories':'Recent repositories'
if(c.projects.length)await card('projects',section,86,label('09',section))
for(const [i,[name,lang,desc,tag,type,url,stars,forks,pushed]] of c.projects.entries()){
 const lines=[]
 let rest=clip(desc,108)
 for(let j=0;j<3&&rest;j++){
  const cut=rest.lastIndexOf(' ',36),at=rest.length>36&&cut>19?cut:36
  lines.push(j===2?clip(rest,36):rest.slice(0,at))
  rest=rest.slice(at).trim()
 }
 const body=icon('Repos',27,25,31)+text(73,52,clip(name,28),28)+icon('Arrow',571,26,28,muted)
 +lines.map((s,j)=>text(30,103+j*31,s,25,muted)).join('')
 +box(30,196,570,2,line)+box(30,226,14,14,a,7)+text(57,242,clip(lang||'Code',14),24)+text(284,242,type,22,muted)
 +icon('Stars',420,218,26)+text(454,241,compact(stars??0),22)+icon('Fork',514,218,26)+text(547,241,compact(forks??0),22)
 +text(30,289,url===base+'/'+c.login?'GitHub Actions':'Last push  '+(pushed||'—'),22,muted)+text(598,289,tag?.startsWith('★')?'':clip(tag,15),22,a,'end')
 await card('repo'+i,name+' · '+type+' · '+desc,322,fx(140,body,'drop'),630,url,i%2===1||i===c.projects.length-1)
}
for(const [i,[title,url]] of c.links.entries())await card('link'+i,title,95,fx(i*100,logo(title,24,27,40,url)+text(78,56,clip(title,11),24)+icon('Arrow',254,34,23,muted),'drop'),300,url,i%4===3||i===c.links.length-1)
await card('push','git push origin main · Everything up-to-date',106,text(37,63,'$ git push origin main',24)+seq(29,i=>fx(i*48,box(401+i*17,45,14,14,a)))+fx(1560,text(1244,63,'Everything up-to-date',23,ink,'end'),'drop'))
}
const page=md.trim().split('\n\n').map(row=>'<p align="center">'+row+'</p>').join('\n\n')+'\n'
const next=page+'\n'+marker(page)+'\n'
if(previous!==next)fs.writeFileSync('README.md',next)




for(const file of fs.readdirSync('profile/cards'))if(/^(?:header|log|stack|stats|languages|monthly|weekday|milestones|year|projects|repo\d+|link\d+|push)(?:-[a-f0-9]{12})?(?:-mobile)?(?:-[a-f0-9]{12})?-(light|dark)\.svg$/.test(file)&&!outputs.has(file))fs.unlinkSync('profile/cards/'+file)





