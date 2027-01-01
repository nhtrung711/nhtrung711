import fs from 'node:fs'
import sharp from 'sharp'
const login=process.env.GITHUB_REPOSITORY_OWNER
const token=process.env.GITHUB_TOKEN
if(!token || !login){console.log('Using cached public snapshot');process.exit(0)}
const api='https://api.github.com'
async function get(path,body){
 const res=await fetch(api+path,{headers:{authorization:'Bearer '+token,accept:'application/vnd.github+json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
 if(!res.ok)throw Error(path+' '+res.status)
 const result=await res.json()
 if(result.errors)throw Error(JSON.stringify(result.errors))
 return result
}
const fields=`name nameWithOwner url description isFork isPrivate isArchived isEmpty pushedAt createdAt forkCount stargazerCount primaryLanguage{name} repositoryTopics(first:6){nodes{topic{name}}}`
const query=`query($login:String!,$cursor:String,$first:Boolean!){
 user(login:$login){
 login name bio company location websiteUrl createdAt followers{totalCount}
 pinnedItems(first:6,types:[REPOSITORY]) @include(if:$first){nodes{... on Repository{${fields}}}}
 contributionsCollection @include(if:$first){totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{weeks{contributionDays{date contributionCount}}}}
 repositories(first:50,after:$cursor,privacy:PUBLIC,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){
 pageInfo{hasNextPage endCursor}
 nodes{${fields} languages(first:50,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}
 }
 }
}`
let cursor=null,user
const repos=[]
do{
 const {data}=await get('/graphql',{query,variables:{login,cursor,first:!cursor}})
 user??=data.user
 const page=data.user.repositories
 repos.push(...page.nodes.filter(r=>!r.isPrivate))
 cursor=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null
}while(cursor)
const base='https://github.com/'+user.login
const path='/users/'+user.login
const [social,events,account]=await Promise.all([get(path+'/social_accounts'),get(path+'/events/public?per_page=100'),get(path)])
const avatar=new URL(account.avatar_url)
if(avatar.origin!=='https://avatars.githubusercontent.com')throw Error('Unexpected avatar origin')
const response=await fetch(avatar,{redirect:'error'})
if(!response.ok)throw Error('Avatar unavailable')
const bytes=Buffer.from(await response.arrayBuffer())
const photo=sharp(bytes,{limitInputPixels:24000000})
// Preserve the entire avatar, including the edges of non-square images.
const pixels=await photo.rotate().resize(80,80,{fit:'contain',position:'centre',background:'#808080'}).removeAlpha().greyscale().sharpen({sigma:1,m1:1.2,m2:1}).raw().toBuffer()
const levels=[...pixels].sort((a,b)=>a-b)
const lo=levels[128],range=Math.max(1,levels[6271]-lo)
const portrait=Array.from({length:80},(_,y)=>Array.from(pixels.slice(y*80,y*80+80),v=>Math.min(6,Math.max(0,Math.round((v-lo)*6/range)))).join(''))
const c=user.contributionsCollection
const days=c.contributionCalendar.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount]))
if(days.length<360)throw Error('Incomplete calendar')
const langs=Object.create(null)
const active=repos.filter(r=>r.name.toLowerCase()!==login.toLowerCase()&&!r.isEmpty)
for(const r of active.filter(r=>!r.isFork)){
 for(const {size,node} of r.languages.edges)langs[node.name]=(langs[node.name]||0)+size
}
const stats=[c.totalCommitContributions,c.totalPullRequestContributions,c.totalIssueContributions,repos.reduce((s,r)=>s+(r.isFork?0:r.stargazerCount),0),repos.length]
const pins=user.pinnedItems.nodes.filter(r=>r&&!r.isPrivate)
const recent=active.filter(r=>!r.isArchived).sort((a,b)=>Number(a.isFork)-Number(b.isFork)||String(b.pushedAt).localeCompare(String(a.pushedAt)))
const selected=pins.length?pins:recent.slice(0,4)
function summary(r){
 if(r.nameWithOwner===user.login+'/AutoTik-Lite'&&r.description==='nhtzxje x nhtmod')return 'Python automation for Docker and Windows, with Discord and Telegram alerts.'
 if(r.description)return r.description
 if(r.nameWithOwner===user.login+'/'+user.login)return 'Animated pixel art and charts generated from public GitHub activity.'
 if(r.nameWithOwner===user.login+'/Noel3Dpro')return 'A 3D Christmas greeting for the web.'
 return r.nameWithOwner
}
const projects=selected.map(r=>[r.name,r.primaryLanguage?.name||'',summary(r),r.repositoryTopics.nodes[0]?.topic.name||'★ '+r.stargazerCount,r.isFork?'Fork':'Original',r.url,r.stargazerCount,r.forkCount,r.nameWithOwner===user.login+'/'+user.login?null:r.pushedAt?.slice(0,10)])
const stack=[...new Set([...Object.keys(langs).sort((a,b)=>langs[b]-langs[a]),...selected.concat(recent).map(r=>r.primaryLanguage?.name),'Git','GitHub'].filter(Boolean))].slice(0,8)
const links=[['GitHub',base]]
function addLink(title,value){
 if(!value)return
 try{
 const url=new URL(/^[a-z]+:/i.test(value)?value:'https://'+value)
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return
 if(!links.some(([,s])=>new URL(s).href===url.href))links.push([title||url.hostname.replace(/^www\./,''),url.href])
 }catch{}
}
addLink('Website',user.websiteUrl||account.blog)
for(const s of social)addLink(s.provider==='generic'?null:s.provider,s.url)
if(account.twitter_username)addLink('X','https://x.com/'+account.twitter_username)
for(const [label,tab] of [['Repos','repositories'],['Stars','stars'],['Followers','followers']])if(links.length<4)addLink(label,base+'?tab='+tab)
const actions={PushEvent:'Updated',CreateEvent:'Created',ForkEvent:'Forked',PullRequestEvent:'Pull request in',IssuesEvent:'Issue in',ReleaseEvent:'Released',WatchEvent:'Starred',PullRequestReviewEvent:'Reviewed'}
const log=[],seen=new Set()
function add(msg,date){
 if(!date||seen.has(msg)||log.length>=4)return
 seen.add(msg)
 log.push([msg,date.slice(0,10)])
}
for(const e of events.sort((a,b)=>b.created_at.localeCompare(a.created_at))){
 if(!e.public||!actions[e.type]||e.repo.name.toLowerCase()===`${login}/${login}`.toLowerCase())continue
 if(e.type==='CreateEvent'&&e.payload.ref_type!=='repository')continue
 add(actions[e.type]+' '+e.repo.name,e.created_at)
}
for(const r of [...active].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)))add((r.isFork?'Forked ':'Created ')+r.nameWithOwner,r.createdAt)
add('Joined GitHub',user.createdAt)
log.sort((a,b)=>b[1].localeCompare(a[1]))
const profile={login:user.login,name:user.name||user.login,role:user.bio||user.name||user.login,location:user.location,tag:user.company===user.bio?'':user.company,log,stack,projects,links,pinned:!!pins.length}
fs.mkdirSync('profile/data',{recursive:true})
fs.writeFileSync('profile/data/github.json',JSON.stringify({profile,portrait,days,stats,langs,followers:user.followers.totalCount}))


