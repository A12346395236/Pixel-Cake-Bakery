import { normalizeDocument } from '../studio/model.js';
import { isDecorationOnCake } from '../orders/grading.js';
import { assessCake } from '../scoring/assessment.js';
import { awardXP } from '../growth/actions.js';
import { isUnlocked } from '../growth/rules.js';
import { contestById, medalFor, MEDALS } from './catalog.js';

export function entryWorks(state) {
  const seen=new Set();
  return [...state.studio.works,...state.growth.album].filter(w=>{
    if(seen.has(w.id))return false;
    seen.add(w.id);return true;
  });
}
export function checkConditions(contest,doc) {
  const c=contest.conditions,checks=[];
  if(c.flavor)checks.push({label:'指定口味',passed:doc.flavor===c.flavor});
  if(c.shape)checks.push({label:'指定造型',passed:doc.shape===c.shape});
  if(c.creamColor)checks.push({label:'指定奶油顏色',passed:doc.creamColor.toLowerCase()===c.creamColor});
  for(const type of c.types||[])checks.push({label:'指定素材 '+type,passed:doc.decorations.some(d=>d.type===type&&isDecorationOnCake(doc,d))});
  return {ok:checks.every(c=>c.passed),match:checks.length?Math.round(checks.filter(c=>c.passed).length/checks.length*100):null,checks};
}
export function enterContest(state,contestId,workId,now=Date.now(),expectedDocument=null) {
  if(Object.hasOwn(state.competitions.receipts,contestId))return {ok:false,message:'這場比賽已參加並領獎，不會再次發放。'};
  const contest=contestById(contestId,now);
  if(!contest || now<contest.startsAt || now>=contest.endsAt)return {ok:false,message:'這場比賽已截止，請選擇本週的比賽。'};
  const work=entryWorks(state).find(w=>w.id===workId);
  if(!work)return {ok:false,message:'找不到這份成品，請先完成並儲存蛋糕。'};
  const doc=normalizeDocument(work.document);
  if(expectedDocument && JSON.stringify(doc)!==JSON.stringify(expectedDocument))return {ok:false,message:'作品已更新，請重新確認參賽內容。'};
  if(!isUnlocked(state,doc.flavor)||doc.decorations.some(d=>!isUnlocked(state,d.type)))return {ok:false,message:'作品含有尚未解鎖的素材。'};
  const conditions=checkConditions(contest,doc);
  if(!conditions.ok)return {ok:false,message:'作品尚未符合參賽條件，請調整後再完成一份成品。'};
  const assessment=assessCake(doc,conditions.match),medal=medalFor(assessment.total),reward=structuredClone(MEDALS[medal]);
  // No ingredients consumed: a contest judges an already completed work.
  if(state.player.coins+reward.coins>999999999 || Object.entries(reward.materials).some(([k,n])=>state.inventory.items[k]+n>999999999))
    return {ok:false,message:'金幣或材料已達容量上限，請先使用一些再參賽。'};
  state.player.coins+=reward.coins;
  for(const [key,count]of Object.entries(reward.materials))state.inventory.items[key]+=count;
  if(reward.decoration && !state.competitions.unlocked.includes(reward.decoration))state.competitions.unlocked.push(reward.decoration);
  awardXP(state,reward.xp);
  const record={contestId,theme:contest.name,startsAt:contest.startsAt,endsAt:contest.endsAt,workId,workName:work.name,document:structuredClone(doc),assessment,medal,reward,enteredAt:now};
  state.competitions.receipts[contestId]={workId,medal,enteredAt:now};
  state.competitions.history.push(record);
  return {ok:true,record};
}
