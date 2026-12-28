const $=id=>document.getElementById(id);
// Keep achievement indices stable for existing saves.
const achievements=[
  '首次坠落','累计失败 100 次','镜流无伤 30 层','罗刹单局治疗 3 次',
  '连续落回起点 3 次','单局触发 3 次追捕','剩 1 心通关',
  '第 99 层坠落','首次通关','无尽 300 层'
];
const guide=`自动跳跃，左右可穿屏
移动　A / D、方向键或拖动
技能　Shift、空格或点按
暂停　Esc / P　　重试　R

镜流　落地恢复冲刺，连跳转魄
罗刹　满花开结界，留花可救坠

金晶挡伤，绿令降警戒
踩敌高跳，▲ 禁踩
警戒满时避开封锁线`;
let state='home',mode='story',char='jingliu',audioCtx,timer,last=0,acc=0,pointer=null;
let save={best:{},got:[],deaths:0,sound:true};
function storageError(){$('storage').textContent='浏览器存储不可用 · 仅本次有效'}
try{Object.assign(save,JSON.parse(localStorage.getItem('yueyu.1')||'{}'))}catch{storageError()}
function persist(){try{localStorage.setItem('yueyu.1',JSON.stringify(save))}catch{storageError()}}
function dateKey(){
  const d=new Date();
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
function key(){return mode==='daily'?'daily'+dateKey():mode}
function toast(s){
  clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,1800);
}
function unlock(i){
  if(save.got.includes(i))return;
