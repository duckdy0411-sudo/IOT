function commandRequest(d,latest){
 if(!d||typeof d!=='object')throw new Error('Lệnh không hợp lệ');
 if(d.action==='set_noise'){
  if(typeof d.noise!=='number'||!Number.isFinite(d.noise)||d.noise<30||d.noise>110)throw new Error('dB mô phỏng phải từ 30 đến 110');
  return {action:'set_noise',values:{noise:Math.round(d.noise*10)/10}};
 }
 if(d.action==='mute')return {action:'mute',values:{seconds:60}};
 if(d.action==='sync_alert')return {action:'set_alert',values:{level:latest?.level,limit:latest?.limit}};
 if(['unmute','use_sensor'].includes(d.action))return {action:d.action,values:{}};
 throw new Error('Lệnh không hợp lệ');
}
module.exports={commandRequest};
