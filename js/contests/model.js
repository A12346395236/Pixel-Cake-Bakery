import { normalizeDocument } from '../studio/model.js';
import { normalizeAssessment } from '../scoring/assessment.js';
import { MEDALS, medalFor, contestWeek } from './catalog.js';

export const createCompetitions = () => ({history:[],receipts:{},unlocked:[]});
const validId = v => typeof v==='string' && /^[a-z0-9-]{1,80}$/i.test(v);
const validTime = n => Number.isSafeInteger(n) && n>=0 && n<=8640000000000000;
const normalizeReward=r=>{
  if(!r || !Number.isSafeInteger(r.coins) || r.coins<0 || r.coins>100000 || !Number.isSafeInteger(r.xp) || r.xp<0 || r.xp>10000)return null;
  const materials={};
  for(const key of ['macaron','flower'])if(Number.isSafeInteger(r.materials?.[key])&&r.materials[key]>0&&r.materials[key]<=10000)materials[key]=r.materials[key];
  return {name:String(r.name||'比賽獎勵').slice(0,40),coins:r.coins,xp:r.xp,materials,...(r.decoration==='medalTopper'?{decoration:r.decoration}:{})};
};
const validContest = v => typeof v==='string' && /^\d{4}-\d{2}-\d{2}-(weekly|flavor|color|shape|free)$/.test(v);
export function normalizeCompetitions(input) {
  const out=createCompetitions();
  if(!input || typeof input!=='object')return out;
  const seen=new Set();
  if(Array.isArray(input.history))out.history=input.history.flatMap(r=>{
    const assessment=normalizeAssessment(r?.assessment);
    if(!r || !validContest(r.contestId) || seen.has(r.contestId) || !validId(r.workId) || !validTime(r.enteredAt) || !assessment || medalFor(assessment.total)!==r.medal)return [];
    const reward=normalizeReward(r.reward);
    if(!reward)return [];
    seen.add(r.contestId);
    const week=contestWeek(r.enteredAt);
    return [{startsAt:validTime(r.startsAt)?r.startsAt:week.startsAt,endsAt:validTime(r.endsAt)?r.endsAt:week.endsAt,contestId:r.contestId,theme:String(r.theme||'蛋糕比賽').slice(0,80),workId:r.workId,
      workName:String(r.workName||'手作蛋糕').slice(0,30),document:normalizeDocument(r.document),
      assessment,medal:r.medal,reward:structuredClone(reward),enteredAt:r.enteredAt}];
  });
  if(input.receipts && typeof input.receipts==='object')for(const [id,r] of Object.entries(input.receipts)){
    if(!validContest(id)||!validId(r?.workId)||!validTime(r.enteredAt)||!Object.hasOwn(MEDALS,r.medal))continue;
    Object.defineProperty(out.receipts,id,{value:{workId:r.workId,enteredAt:r.enteredAt,medal:r.medal},enumerable:true,writable:true,configurable:true});
  }
  // Durable ledgers are never trimmed with the display history.
  for(const r of out.history)out.receipts[r.contestId]??={workId:r.workId,enteredAt:r.enteredAt,medal:r.medal};
  if((Array.isArray(input.unlocked)&&input.unlocked.includes('medalTopper')) || Object.values(out.receipts).some(r=>r.medal==='gold'))out.unlocked.push('medalTopper');
  return out;
}
