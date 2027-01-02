import { writeFileSync } from 'node:fs';
import { CUSTOMERS } from '../js/orders/catalog.js';
// Original pixel portraits; already generated assets are bundled with the game.
for (const [index,c] of CUSTOMERS.entries()) {
  const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
  if(only&&!only.includes(c.id))continue;
  const skin=['#f0cdab','#e6bd94','#ddb18e','#f1d6b6'][index%4];
  const accessory={
    bow:`<path fill="${c.accent}" d="M17 3h3v2h2v3h-3V6h-2z"/>`,
    hat:`<path fill="${c.accent}" d="M7 1h10v2h2v3H5V3h2zM3 6h18v2H3z"/>`,
    glasses:`<path fill="${c.accent}" d="M6 11h5v5H6zm7 0h5v5h-5zm-2 1h2v1h-2z"/><path fill="${skin}" d="M7 12h3v3H7zm7 0h3v3h-3z"/>`,
    beret:`<path fill="${c.accent}" d="M7 1h10v2h4v3H5V3h2zM11 0h2v2h-2z"/>`,
    cap:`<path fill="${c.accent}" d="M6 1h11v2h2v4H5V3h1zM16 6h7v2h-7z"/>`,
    scarf:`<path fill="${c.accent}" d="M7 19h11v3h-4v7h-3v-7H7z"/>`,
    star:`<path fill="${c.accent}" d="M17 5h2v2h2v2h-2v2h-2V9h-2V7h2z"/>`,
  }[c.style];
  const hair=index%2===0?'<path d="M5 4h14v16h-3V9H8v11H5z"/>':'<path d="M6 4h12v3h2v8h-3V9H7v6H4V7h2z"/>';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" shape-rendering="crispEdges"><title>${c.name}</title><path fill="#dac6ac" d="M6 31h12v1H6z"/><g fill="${c.hair}">${hair}</g><path fill="${skin}" d="M7 8h10v10h-2v3H9v-3H7z"/><path fill="${c.hair}" d="M6 5h12v5h-2V8h-4v2H6z"/><path fill="#60483d" d="M9 12h1v2H9zm5 0h1v2h-1z"/><path fill="#db9f94" d="M8 15h2v1H8zm6 0h2v1h-2z"/><path fill="${c.shirt}" d="M7 21h10v2h3v6H4v-6h3z"/><path fill="${skin}" d="M3 24h2v4H3zm16 0h2v4h-2z"/><path fill="${c.accent}" d="M10 22h4v6h-4z"/><path fill="#826b58" d="M7 29h4v2H6v-1h1zm6 0h4v1h1v1h-5z"/>${accessory}</svg>`;
  const animal=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" shape-rendering="crispEdges"><title>糯米兔</title><path fill="#bba28e" d="M5 2h5v12H5zm9 0h5v12h-5zM3 11h18v12H3zM6 23h12v8H6z"/><path fill="#fff1de" d="M6 3h3v11H6zm9 0h3v11h-3zM4 12h16v10H4z"/><path fill="#e5b1b8" d="M7 5h1v7H7zm9 0h1v7h-1zM5 18h3v2H5zm11 0h3v2h-3z"/><path fill="#6f5549" d="M7 15h2v2H7zm8 0h2v2h-2zm-4 3h2v2h-2z"/><path fill="#a8bf99" d="M5 23h14v6H5z"/><path fill="#e7b6c6" d="M8 23h8v3H8z"/></svg>`;
  writeFileSync(new URL(`../${c.image}`,import.meta.url),c.style==='animal'?animal:svg);
}
console.log(`Generated ${CUSTOMERS.length} local pixel customer portraits.`);
