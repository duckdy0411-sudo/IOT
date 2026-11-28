(()=>{
const stations=window.NoiseWatchPolicy.stations;
function create({containerId,className='',onChange}){
 const requested=new URLSearchParams(location.search).get('node')?.toUpperCase();
 let selected=stations.some(s=>s.id===requested)?requested:'N01';
 const select=document.getElementById('stationSelect'),container=document.getElementById(containerId),cards=new Map();
 function reflect(){
  select.value=selected;
  for(const [id,card]of cards){card.button.className=`${className} ${id===selected?'selected':''}`.trim();card.button.setAttribute('aria-pressed',String(id===selected));}
  const url=new URL(location.href);url.searchParams.set('node',selected);history.replaceState(null,'',url.pathname+url.search+url.hash);
  for(const link of document.querySelectorAll('nav a')){
   const target=new URL(link.getAttribute('href'),location.href);
   if(target.origin===url.origin&&['/','/demo','/mic'].includes(target.pathname)){target.searchParams.set('node',selected);link.href=target.pathname+target.search;}
  }
 }
 function choose(node){
  if(!stations.some(s=>s.id===node)){select.value=selected;return;}
  if(node===selected)return;
  selected=node;reflect();onChange(node);
 }
 for(const station of stations){
  const button=document.createElement('button'),title=document.createElement('strong'),detail=document.createElement('span'),status=document.createElement('span');
  button.type='button';button.dataset.node=station.id;title.textContent=station.id;detail.textContent=station.name;status.textContent='Chờ dữ liệu';
  button.append(title,detail,status);button.addEventListener('click',()=>choose(station.id));container.append(button);cards.set(station.id,{button,status});
 }
 select.addEventListener('change',()=>choose(select.value));reflect();
 return {get value(){return selected;},update(sites,describe){for(const station of stations){const site=sites?.find(s=>s.id===station.id);cards.get(station.id).status.textContent=describe(site,station);}},stations};
}
window.NoiseWatchStations={create};
})();
