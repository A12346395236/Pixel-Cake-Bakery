import { localDate } from '../business/calendar.js';

// Local Monday 00:00 to next Monday 00:00, using calendar arithmetic across DST.
export function contestWeek(now = Date.now()) {
  const start=new Date(now);start.setHours(0,0,0,0);
  start.setDate(start.getDate()-(start.getDay()+6)%7);
  const end=new Date(start);end.setDate(end.getDate()+7);
  return {key:localDate(start.getTime()),startsAt:start.getTime(),endsAt:end.getTime()};
}
export function currentContests(now = Date.now()) {
  const week=contestWeek(now);
  const definitions=[
    {type:'weekly',name:'每週主題 · 草莓花園',description:'以草莓口味搭配新鮮草莓與小雛菊，做出花園的感覺。',conditions:{flavor:'strawberry',types:['strawberry','flower']}},
    {type:'flavor',name:'指定口味 · 濃情可可',description:'使用巧克力蛋糕胚，呈現自己的可可靈感。',conditions:{flavor:'chocolate'}},
    {type:'color',name:'指定顏色 · 草莓粉',description:'主體奶油使用草莓粉 #f5b7c8。',conditions:{creamColor:'#f5b7c8'}},
    {type:'shape',name:'特殊造型 · 心意甜點',description:'使用愛心造型，裝飾可自由發揮。',conditions:{shape:'heart'}},
    {type:'free',name:'自由創作 · 我的招牌',description:'不限造型與口味，讓完成度與創意說話。',conditions:{}},
  ];
  return definitions.map(c=>({...c,...week,id:week.key+'-'+c.type}));
}
export const contestById = (id,now) => currentContests(now).find(c=>c.id===id);
export const medalFor = score => score>=90?'gold':score>=80?'silver':score>=70?'bronze':'participation';
export const MEDALS = {
  gold:{name:'第一名標準 · 金獎',coins:900,xp:100,decoration:'medalTopper',materials:{}},
  silver:{name:'第二名標準 · 銀獎',coins:500,xp:65,materials:{macaron:5,flower:5}},
  bronze:{name:'第三名標準 · 銅獎',coins:280,xp:90,materials:{}},
  participation:{name:'參賽獎',coins:90,xp:20,materials:{}},
};
