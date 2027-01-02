import { normalizeDocument } from '../studio/model.js';
import { materialByType } from '../studio/catalog.js';
import { gradeCake, isDecorationOnCake } from '../orders/grading.js';

export const SCORE_VERSION = 1;
export const scoreGrade = total => total >= 90 ? '完美蛋糕' : total >= 80 ? '優秀蛋糕' : total >= 70 ? '美味蛋糕' : total >= 60 ? '普通蛋糕' : '需要再加強';
const clamp = n => Math.max(0, Math.min(20, Math.round(n)));
const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const distance = (a,b) => Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));
const onCakePoint = (doc,p) => isDecorationOnCake(doc,{...p,width:0,height:0,scale:1});

/** Pure, versioned rubric. The document remains the existing studio document. */
export function assessCake(document, requirementMatch = null) {
  const doc = normalizeDocument(document);
  const placed = doc.decorations.filter(d=>isDecorationOnCake(doc,d));
  const strokePoints = doc.strokes.flatMap(s=>s.points);
  const visibleInk = strokePoints.filter(p=>onCakePoint(doc,p)).length;
  const totalMarks = doc.decorations.length + strokePoints.length;
  const validRatio = totalMarks ? (placed.length+visibleInk)/totalMarks : 1;
  const unique = placed.filter((d,i)=>!placed.slice(0,i).some(p=>Math.hypot(d.x-p.x,d.y-p.y)<12));
  const categories = new Set(unique.map(d=>materialByType(d.type).category));
  const types = new Set(unique.map(d=>d.type));
  const paint = doc.strokes.filter(s=>s.points.length>=2 && s.points.some(p=>onCakePoint(doc,p)));
  const colors = [...new Set([doc.spongeColor,doc.creamColor,...paint.map(s=>s.color)].map(c=>c.toLowerCase()))];
  const contrast = distance(doc.spongeColor,doc.creamColor);
  // A readable base contrast plus a small, coherent icing palette earns full color marks.
  const colorScore = 8 + (contrast>=25 && contrast<=300 ? 8 : 3) + (colors.length<=4 ? 4 : Math.max(0,8-colors.length));
  const spaced = placed.length ? unique.length/placed.length : 1;
  const restrained = placed.length ? placed.filter(d=>d.scale<=1.7 && d.scale>=.5).length/placed.length : 1;
  const detailCount = unique.length + (paint.length ? 2 : 0);
  const details = [
    {id:'appearance',label:'外觀完整度',score:clamp(20*validRatio),note:`有效放在蛋糕範圍內的裝飾／筆畫點：${Math.round(validRatio*100)}%。`},
    {id:'richness',label:'裝飾豐富度',score:clamp(Math.min(8,types.size*2)+Math.min(8,categories.size*2)+Math.min(4,unique.length)+(paint.length?2:0)),note:`${types.size} 種素材、${categories.size} 類裝飾、${paint.length} 條有效奶油線。`},
    {id:'color',label:'色彩搭配',score:clamp(colorScore),note:`蛋糕胚與奶油色差 ${Math.round(contrast)}；使用 ${colors.length} 種基底／塗抹色。色差 25～300、最多 4 色可獲滿分。`},
    {id:'finesse',label:'蛋糕製作精緻度',score:clamp(8*spaced+4*restrained+Math.min(8,detailCount*2)),note:`相鄰裝飾中心至少間隔 12 像素；適中尺寸 0.5～1.7 倍；${detailCount} 個有效細節。`},
    {id:'requirements',label:'顧客／主題需求符合度',score:clamp(requirementMatch===null?20:requirementMatch/5),note:requirementMatch===null?'自由創作，沒有指定需求，本項 20 分。':`指定需求實際符合 ${Math.max(0,Math.min(100,Math.round(requirementMatch)))}%。`},
  ];
  const total = details.reduce((sum,d)=>sum+d.score,0);
  const weakest = [...details].sort((a,b)=>a.score-b.score)[0];
  return {version:SCORE_VERSION,total,grade:scoreGrade(total),details,
    comment:total>=90?'層次與細節都讓人想細細品嚐，這份心意很出色！':`謝謝這份甜蜜！再留意「${weakest.label}」，作品會更有魅力。`};
}

export function normalizeAssessment(value) {
  if (value?.version!==SCORE_VERSION || !Number.isInteger(value.total) || value.total<0 || value.total>100 || !Array.isArray(value.details) || value.details.length!==5) return null;
  const ids=['appearance','richness','color','finesse','requirements'];
  if(value.details.some((d,i)=>d.id!==ids[i] || !Number.isInteger(d.score) || d.score<0 || d.score>20) || value.details.reduce((s,d)=>s+d.score,0)!==value.total)return null;
  return {version:SCORE_VERSION,total:value.total,grade:scoreGrade(value.total),
    details:value.details.map(d=>({id:d.id,label:String(d.label).slice(0,30),score:d.score,note:String(d.note).slice(0,250)})),comment:String(value.comment||'').slice(0,200)};
}

export function assessOrderCake(order,document,customer) {
  const doc=normalizeDocument(document);
  const actual={...doc,decorations:doc.decorations.filter(d=>isDecorationOnCake(doc,d))};
  // Off-cake fruit or decorations cannot satisfy the new quality rubric.
  return assessCake(doc,gradeCake(order,actual,customer).match);
}
