import { BUSINESS_TASKS } from './catalog.js';
import { activeEvent } from './model.js';
import { localDate } from './calendar.js';
import { awardXP } from '../growth/actions.js';

export function claimBusinessTask(state,id,displayDate,now=Date.now()) {
  const b=state.business,d=b.today;
  if(displayDate!==b.date||localDate(now)!==b.date||d.claims.includes(id))return {ok:false,message:'這項獎勵目前無法領取。'};
  const task=BUSINESS_TASKS.find(t=>t.id===id);
  const challenge=id==='challenge'&&activeEvent(state,now)?.kind==='challenge'&&d.challengeDone;
  if(!challenge && (!task||d[task.key]<task.target))return {ok:false,message:'任務尚未完成或活動已結束。'};
  const coins=challenge?80:task.coins,xp=challenge?35:task.xp;
  d.claims.push(id);
  state.player.coins=Math.min(999999999,state.player.coins+coins);
  awardXP(state,xp);
  state.growth.dailyClaims++;
  return {ok:true,message:`已領取 ${coins} 金幣與 ${xp} EXP。`};
}
