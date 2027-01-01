import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as icons from 'simple-icons'
import subset from 'subset-font'
const read=n=>JSON.parse(fs.readFileSync('profile/'+n+'.json'))
const c=read('config'), portrait=read('portrait'), {days,stats,langs,followers}=read('data/github')
const font=fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')
const base='https://github.com/'+c.login
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const glyphs={N:[17,25,25,21,19,19,17],H:[17,17,17,31,17,17,17],T:[31,4,4,4,4,4,4],Z:[31,1,2,4,8,16,31],X:[17,17,10,4,10,17,17],J:[7,2,2,2,2,18,12],E:[31,16,16,30,16,16,31]}
let md=''
fs.mkdirSync('profile/cards',{recursive:true})
for(const theme of ['light','dark']){
const dark=theme==='dark'
const [bg,line,ink,muted,empty,low,mid,red,a]= (dark?'140A0B 2E1A1C FBF3EC C29F99 24100F 5A0D12 9A1218 E1141A FF5A5E':'FBF3EC EAD3CC 1E0B0C 7A5E5A F1E2DD F7C6BF F08A80 E1141A 9A0B10').split(' ').map(s=>'#'+s)
const colors=[empty,low,mid,red,a]
const text=(x,y,t,size=24,color=ink,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${esc(t)}</text>`
const box=(x,y,w,h,f,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`
const fx=(i,s,k='pop')=>`<g style="animation-name:${k};animation-delay:${Math.round(i)}ms">${s}</g>`
const label=(n,t)=>box(36,34,16,16,a)+text(69,52,`${n} / ${t}`,25)
const logo=(slug,x,y,w)=>{const icon=icons['si'+slug];return icon?`<path transform="translate(${x} ${y}) scale(${w/24})" fill="${a}" d="${icon.path}"/>`:box(x,y,w,w,a,6)+text(x+w/2,y+w*.73,slug[0],w*.65,bg,'middle')}
async function card(id,alt,h,body,w=1280,url='',end=true){
const chars=[...body.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(m=>m[1]).join('')+'<>-&'
const data=await subset(font,chars,{targetFormat:'woff2'})
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title><style>
@font-face{font-family:JB;src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2')}
text{font-family:JB,monospace}g{transform-box:fill-box;transform-origin:center;animation-duration:12s;animation-iteration-count:infinite;animation-fill-mode:both}
@keyframes pop{0%,100%{opacity:0;transform:scale(.1)}4%,85%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,100%{opacity:0;transform:scaleX(0)}5%,86%{opacity:1;transform:scaleX(1)}}
@keyframes drop{0%,100%{opacity:0;transform:translateY(-24px)}5%,87%{opacity:1;transform:none}}
@keyframes glow{0%,100%{opacity:0}5%{opacity:1;filter:brightness(1.65)}12%,87%{opacity:1;filter:none}}
@media(prefers-reduced-motion:reduce){g{animation:none!important}}
</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="24" fill="${bg}" stroke="${line}" stroke-width="2"/>${body}</svg>`
fs.writeFileSync(`profile/cards/${id}-${theme}.svg`,svg)
if(!dark){
const path='profile/cards/'+id
const pic=`<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><img src="${path}-light.svg" width="${w===1280?100:w===630?49:23}%" alt="${esc(alt)}"></picture>`
md+=(url?`<a href="${url}">${pic}</a>`:pic)+(end?'\n\n':' ')
}
}
const shades=dark?['#651219','#841923','#bc3036','#f65b52','#ff9785','#ffc6af','#ffe3ce',empty]:['#43090e','#710d13','#a9161a','#d43734','#ed7368','#f6a49b','#ffd2c7',empty]
if (portrait.length !== 40 || portrait.some(row => !/^[0-7]{40}$/.test(row))) throw Error('Expected a 40x40 portrait')
let hero=seq(79,d=>fx(d*14,seq(40,x=>{
  const y=d-x
  return y<0 || y>=40 ? '' : box(30+x*9,30+y*9,8,8,shades[portrait[y][x]],1.6)
})))
hero+=text(443,78,'@'+c.login,28,a)+text(1230,78,c.location+'  /  '+c.tag,24,muted,'end')
hero+=seq(41,x=>seq(7,y=>{
const on=glyphs[c.name[Math.floor(x/6)]]?.[y]&(16>>(x%6))
const cell=f=>box(443+x*19,127+y*19,16,16,f,3)
return cell((x*73+y*37+x*y*3)%11<2?low:empty)+(on?fx(280+x*31,cell(a),'glow'):'')
}))
hero+=text(443,331,c.role,32)+text(443,374,(followers?followers+' followers  /  ':'')+stats[4]+' public repositories',22,muted)
await card('header',c.name+' · '+c.role+' · '+c.location,420,hero)
await card('log','GitHub timeline',332,label('01','git log --graph')+text(1240,52,'HEAD -> main',22,a,'end')+seq(c.log.length,i=>{
const [msg,date]=c.log[i],y=111+i*59
return fx(i*260,(i<3?box(54,y,4,59,mid):'')+box(46,y-16,20,20,i?mid:a)+text(96,y,createHash('sha1').update(msg).digest('hex').slice(0,7),24,a)+text(255,y,msg,26)+text(1236,y,date,23,muted,'end'),'drop')
}))
await card('stack',c.stack.join(', '),244,label('02','Toolbox')+seq(8,i=>{
const x=36+i*152
return fx(i*125,box(x,83,140,134,empty,15)+logo(['Python','Javascript','Docker','Git','Github','Swift','Html5','Gnubash'][i],x+43,103,54)+text(x+70,196,c.stack[i],20,ink,'middle'),'flip')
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
grid+=box(333,107+i*53,16,16,palette[i])+text(363,123+i*53,lang,21)+text(598,123+i*53,(n*100/total).toFixed(1)+'%',20,muted,'end')
offset=next
})
await card('languages','Languages by bytes in original projects',398,label('04','Languages')+grid,630)
let best=0,run=0,last=0,sum=0
days.forEach(([,v],i)=>{sum+=v;run=v?run+1:0;if(run>best){best=run;last=i}})
const shift=new Date(days[0][0]).getUTCDay()
const graph=seq(days.length,i=>{
const n=days[i][1],j=i+shift,hot=best&&i>last-best&&i<=last
const cell=f=>box(36+Math.floor(j/7)*16,119+j%7*16,13,13,f)
return fx(j*3,cell(colors[Math.min(4,Math.ceil(Math.log2(n+1)))]))+(hot?fx(1350+800*(i-last+best)/best,cell(a),'glow'):'')
})
await card('year',sum+' contributions, longest streak '+best+' days',304,label('05','Contribution calendar')+graph+text(36,269,days[0][0],21,muted)+text(882,269,days.at(-1)[0],21,muted,'end')+text(947,112,sum+' contributions',26,a)+text(947,160,'Current  '+run+'d',25)+text(947,203,'Longest  '+best+'d',25)+text(947,251,best?days[last-best+1][0].slice(5)+' / '+days[last][0].slice(5):'',22,muted))
await card('projects','Selected repositories',86,label('06','Selected repositories'))
for(const [i,[name,lang,desc,tag,type]] of c.projects.entries()){
await card('repo'+i,name+' · '+type+' · '+desc,217,fx(150,box(34,32,17,17,a)+text(69,52,name,28)+text(34,107,desc,23)+text(34,177,lang,23,a)+text(595,177,tag+'  /  '+type,22,muted,'end'),'drop'),630,base+'/'+name,i%2===1)
}
for(const [i,[title,path]] of c.links.entries())await card('link'+i,title,95,fx(i*130,logo(['Github','Git','Github','Github'][i],29,29,37)+text(84,56,title,25)+text(265,55,'>',24,a),'flip'),300,base+path,i===3)
await card('push','git push origin main · Everything up-to-date',106,text(37,63,'$ git push origin main',24)+seq(29,i=>fx(i*48,box(401+i*17,45,14,14,a)))+fx(1560,text(1244,63,'Everything up-to-date',23,ink,'end'),'drop'))
}
fs.writeFileSync('README.md',md)


