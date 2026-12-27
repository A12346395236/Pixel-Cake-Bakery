export const STAGE = { width: 600, height: 480 };
export const LIMITS = { history: 20, decorations: 80, strokes: 100, points: 600, works: 12 };
export const SHAPES = [{ id: 'round', label: '圓形', symbol: '●' }, { id: 'square', label: '方形', symbol: '■' }, { id: 'heart', label: '愛心', symbol: '♥' }];
export const FLAVORS = [
  { id: 'vanilla', label: '香草原味', color: '#e7bd85' },
  { id: 'strawberry', label: '草莓蛋糕', color: '#e5a2b4' },
  { id: 'chocolate', label: '可可巧克力', color: '#97705b' },
  { id: 'matcha', label: '日式抹茶', color: '#a8be87' },
  { id: 'lemon', label: '清新檸檬', color: '#e6ce79' },
];
export const COLORS = ['#fff1d4', '#f5b7c8', '#e7bd85', '#97705b', '#c6e5d2', '#bcb0da', '#e78f91', '#6f9d80'];
// Original 8 × 8 pixel sprites. Every placed instance has its own transform.
export const MATERIALS = [
  { type: 'cream', label: '奶油花', category: '奶油', pixels: ['...aa...','..abba..','.abccba.','abbcc bba'.replaceAll(' ',''),'abccccba','.abccba.','..abba..','........'], palette: { a:'#cda88b',b:'#fff6dc',c:'#f2ddbc' } },
  { type: 'pinkCream', label: '草莓奶油', category: '奶油', pixels: ['...aa...','..abba..','.abccba.','abbccbba','abccccba','.abccba.','..abba..','........'], palette: { a:'#c58a98',b:'#ffe2e8',c:'#f1b6c8' } },
  { type: 'strawberry', label: '新鮮草莓', category: '水果', pixels: ['..gg.g..','...gg...','..rrrr..','.rryrrr.','.rrrryr.','..ryrr..','...rr...','........'], palette: { g:'#719a64',r:'#d76d7f',y:'#ffe4b0' } },
  { type: 'cherry', label: '雙子櫻桃', category: '水果', pixels: ['....gg..','...g.g..','..g..g..','.rr..rr.','rrhrrrhr','rrrrrrrr','.rr..rr.','........'], palette: { g:'#79925e',r:'#b95872',h:'#edacb8' } },
  { type: 'blueberry', label: '小藍莓', category: '水果', pixels: ['........','..aa....','.abba...','abbbaa..','.aaaaba.','...abbba','....aaa.','........'], palette: { a:'#697193',b:'#a1a8c7' } },
  { type: 'chocolate', label: '巧克力磚', category: '巧克力', pixels: ['........','.aaaaaa.','.abacaa.','.aaaaaa.','.acacba.','.aaaaaa.','........','........'], palette: { a:'#795342',b:'#bd9574',c:'#9f7358' } },
  { type: 'chocoHeart', label: '可可愛心', category: '巧克力', pixels: ['........','.aa..aa.','abbaabba','abaaaaaa','.aaaaaa.','..aaaa..','...aa...','........'], palette: { a:'#795342',b:'#bc9272' } },
  { type: 'candy', label: '糖果', category: '糖果', pixels: ['........','aa....aa','aba..aba','.abbbba.','.abccba.','aba..aba','aa....aa','........'], palette: { a:'#bd899c',b:'#efb7d1',c:'#fff0de' } },
  { type: 'star', label: '星星糖', category: '糖果', pixels: ['...aa...','...aa...','aaaaaaaa','.abbbba.','..abba..','.ab..ba.','.a....a.','........'], palette: { a:'#d2a457',b:'#ffe3a0' } },
  { type: 'candle', label: '生日蠟燭', category: '蠟燭', pixels: ['...y....','..yoy...','...o....','...aa...','...ab...','...ba...','...ab...','...aa...'], palette: { y:'#f3cd78',o:'#df9b5b',a:'#b08aa9',b:'#ead1e2' } },
  { type: 'bow', label: '粉色蝴蝶結', category: '特殊裝飾', pixels: ['aa....aa','aba..aba','abb aabba'.replaceAll(' ',''),'.abbbba.','..abba..','..a..a..','.aa..aa.','........'], palette: { a:'#ba7c95',b:'#f5b7c8' } },
  { type: 'flower', label: '小雛菊', category: '特殊裝飾', pixels: ['..wwww..','..wwww..','wwwyywww','wwwyywww','..wwww..','..wwww..','...g....','..ggg...'], palette: { w:'#fff8e6',y:'#d9ae5c',g:'#8aab7a' } },
];
export const materialByType = type => MATERIALS.find(material => material.type === type);
