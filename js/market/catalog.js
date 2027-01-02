// The ID is the saved inventory key. Prices are per unit.
export const CATEGORIES = { base: '基礎食材', fruit: '水果', flavor: '口味', decor: '裝飾' };

function item(label, category, price, level, initial, description) {
  return { label, category, price, level, initial, description };
}

export const INGREDIENTS = {
  flour: item('麵粉', 'base', 4, 1, 80, '細磨低筋麵粉，烤出鬆軟的蛋糕胚。'),
  egg: item('雞蛋', 'base', 6, 1, 60, '打入麵糊，讓每一層都蓬鬆飽滿。'),
  milk: item('牛奶', 'base', 5, 1, 30, '溫潤的鮮乳，為蛋糕胚增添濕潤口感。'),
  butter: item('奶油', 'base', 8, 1, 50, '金黃的無鹽奶油，烤出濃郁奶香。'),
  sugar: item('砂糖', 'base', 3, 1, 40, '細緻的甜味，也能製作糖果與星星糖。'),
  cream: item('鮮奶油', 'base', 5, 1, 100, '用來抹面、擠花，也用在每一筆奶油塗抹。'),
  strawberry: item('草莓', 'fruit', 10, 1, 60, '酸甜的紅果，可以拌進蛋糕或擺在頂層。'),
  blueberry: item('藍莓', 'fruit', 8, 1, 40, '小巧的藍紫色莓果，適合成簇點綴。'),
  cherry: item('櫻桃', 'fruit', 9, 1, 40, '帶梗的紅櫻桃，為奶油花添上一點亮色。'),
  kiwi: item('奇異果', 'fruit', 12, 2, 0, '切開翠綠的果肉，露出一圈細小果籽。'),
  peach: item('桃子', 'fruit', 15, 3, 0, '粉橘色的果實，為蛋糕帶來柔和色彩。'),
  chocolate: item('巧克力', 'flavor', 11, 1, 40, '搭配可可粉烤成巧克力蛋糕，也能做成裝飾。'),
  matcha: item('抹茶', 'flavor', 12, 1, 30, '茶葉細磨成粉，揉出清香的綠色蛋糕胚。'),
  vanilla: item('香草', 'flavor', 7, 1, 30, '剖開香草莢，為原味蛋糕添上溫暖香氣。'),
  mango: item('芒果', 'flavor', 16, 2, 0, '金黃果泥，拌進麵糊就成了芒果口味。'),
  caramel: item('焦糖', 'flavor', 18, 3, 0, '琥珀色糖漿，烤出帶有焦香的蛋糕胚。'),
  cocoa: item('可可粉', 'flavor', 8, 1, 30, '和巧克力一起使用，加深蛋糕的可可風味。'),
  lemon: item('檸檬', 'flavor', 8, 1, 30, '清新的果皮香氣，適合做成檸檬蛋糕。'),
  candle: item('蠟燭', 'decor', 8, 1, 20, '一根小小生日蠟燭，留給重要的願望。'),
  sprinkles: item('糖珠', 'decor', 5, 1, 0, '一撮繽紛的小糖珠，點亮奶油表面。'),
  macaron: item('馬卡龍', 'decor', 18, 3, 0, '兩片杏仁餅殼夾著奶霜，適合放在頂層。'),
  cookie: item('餅乾', 'decor', 10, 2, 0, '帶著巧克力豆的酥脆餅乾。'),
  ribbon: item('蝴蝶結', 'decor', 9, 1, 20, '粉色糖飾，替成品繫上一個小結。'),
  flower: item('食用花', 'decor', 8, 1, 20, '淡色的小雛菊，點綴花園風的蛋糕。'),
};

export const DECOR_INGREDIENT = {
  medalTopper: 'sugar', rosette: 'cream', crown: 'sugar',
  cream: 'cream', pinkCream: 'cream', strawberry: 'strawberry', blueberry: 'blueberry',
  cherry: 'cherry', kiwi: 'kiwi', peach: 'peach', chocolate: 'chocolate', chocoHeart: 'chocolate',
  candy: 'sugar', star: 'sugar', candle: 'candle', bow: 'ribbon', flower: 'flower',
  sprinkles: 'sprinkles', macaron: 'macaron', cookie: 'cookie',
};
