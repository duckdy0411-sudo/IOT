// Own resubscription explicitly: MQTT.js may otherwise return [] for topics
// already registered by its automatic reconnect handler.
function monitorSubscriptions(client,topics,onState,{setTimer=setTimeout,clearTimer=clearTimeout,retryMs=3000}={}){
 let generation=0,timer=null,connected=false;
 const cancel=()=>{if(timer!==null){clearTimer(timer);timer=null;}};
 function subscribe(){
  cancel();const current=++generation;
  onState({broker:true,subscribed:false,error:''});
  const request=Object.fromEntries(topics.map(topic=>[topic,{qos:0}]));request.resubscribe=true;
  client.subscribe(request,(error,grants)=>{
   if(!connected||current!==generation)return;
   const accepted=new Set((grants||[]).filter(g=>[0,1,2].includes(g.qos)).map(g=>g.topic));
   const ready=!error&&topics.every(topic=>accepted.has(topic));
   onState({broker:true,subscribed:ready,error:ready?'':'Đăng ký MQTT chưa thành công; đang thử lại'});
   if(!ready)timer=setTimer(()=>{timer=null;if(connected)subscribe();},retryMs);
  });
 }
 client.on('connect',()=>{connected=true;subscribe();});
 client.on('close',()=>{connected=false;generation++;cancel();onState({broker:false,subscribed:false,error:''});});
 return {stop(){connected=false;generation++;cancel();}};
}
module.exports={monitorSubscriptions};
