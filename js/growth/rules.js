export const BAKE_XP = 20;
export const DAILY_XP = 25;
export const UNLOCKS = [
  {id:'medalTopper',contest:true,kind:'比賽裝飾',name:'金獎緞帶糖牌',route:'studio'},
  { id:'fern', level:1, kind:'店鋪家具', name:'窗邊蕨盆', route:'decor' },
  { id:'milk', level:2, kind:'蛋糕口味', name:'牧場鮮乳', route:'studio' },
  { id:'rosette', level:2, kind:'裝飾素材', name:'玫瑰奶霜', route:'studio' },
  { id:'iris', level:3, kind:'新客人', name:'鳶尾郵差', route:'orders' },
  { id:'lamp', level:3, kind:'店鋪家具', name:'琥珀桌燈', route:'decor' },
  { id:'festival', level:4, kind:'新訂單', name:'慶典三層委託', route:'orders' },
  { id:'crown', badge:'first-cake', kind:'成就裝飾', name:'小皇冠糖牌', route:'studio' },
];

export function isUnlocked(state, id) {
  const rule = UNLOCKS.find(item => item.id === id);
  if (!rule) return true;
  if(rule.contest)return state.competitions?.unlocked.includes(id)===true;
  return rule.badge ? state.growth.claims.includes(rule.badge) : state.player.level >= rule.level;
}

export function addExperience(player, amount) {
  player.experience += amount;
  while (player.experience >= player.nextLevelExperience && player.level < 999999) {
    player.experience -= player.nextLevelExperience;
    player.level++;
    player.nextLevelExperience = Math.min(999999, player.nextLevelExperience + 50);
  }
  player.experience = Math.min(player.experience, player.nextLevelExperience);
}
