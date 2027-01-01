import fs from 'node:fs'
const {login}=JSON.parse(fs.readFileSync('profile/config.json'))
if(!process.env.GITHUB_TOKEN){console.log('No token. Using local snapshot.');process.exit(0)}
const query=`query($login:String!){user(login:$login){followers{totalCount} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{weeks{contributionDays{date contributionCount}}}} repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){totalCount nodes{name isFork stargazerCount languages(first:30,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`
const res=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN},body:JSON.stringify({query,variables:{login}})})
const {data,errors}=await res.json()
if(!res.ok||errors)throw Error(JSON.stringify(errors)||res.statusText)
const {followers,repositories:r,contributionsCollection:c}=data.user
const langs={}
let stars=0
for(const repo of r.nodes){
 if(repo.isFork)continue
 stars+=repo.stargazerCount
 if(repo.name===login)continue
 for(const {size,node} of repo.languages.edges)langs[node.name]=(langs[node.name]||0)+size
}
const days=c.contributionCalendar.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount]))
if(days.length<360)throw Error('Incomplete calendar')
fs.mkdirSync('profile/data',{recursive:true})
fs.writeFileSync('profile/data/github.json',JSON.stringify({days,langs,followers:followers.totalCount,stats:[c.totalCommitContributions,c.totalPullRequestContributions,c.totalIssueContributions,stars,r.totalCount]}))
