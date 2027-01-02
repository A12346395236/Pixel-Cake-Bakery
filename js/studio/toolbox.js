const GROUPS = [
  {id:'base',label:'蛋糕底座'},
  {id:'cream',label:'奶油'},
  {id:'fruit',label:'水果'},
  {id:'chocolate',label:'巧克力'},
  {id:'candy',label:'糖果'},
  {id:'topper',label:'插牌'},
  {id:'special',label:'特殊裝飾'},
];
const category = button => {
  const type=button.dataset.material;
  if (['candle','crown'].includes(type)) return 'topper';
  if (['cream','pinkCream','rosette'].includes(type)) return 'cream';
  if (['strawberry','blueberry','cherry','kiwi','peach'].includes(type)) return 'fruit';
  if (['chocolate','chocoHeart'].includes(type)) return 'chocolate';
  if (['candy','star','sprinkles'].includes(type)) return 'candy';
  return 'special';
};

export function mountToolbox(root,settings,beforeSwitch) {
  const panel=root.querySelector('.studio-materials'),body=root.querySelector('#studio-material-body');
  const buttons=[...body.querySelectorAll('[data-material]')],brush=body.querySelector('.studio-brush');
  panel.querySelector('.studio-panel-heading h2').textContent='素材工具箱';
  body.replaceChildren();
  const tabs=document.createElement('div');
  tabs.className='toolbox-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','素材分類');
  tabs.innerHTML=GROUPS.map(g=>`<button type="button" data-tool-group="${g.id}" aria-controls="toolbox-${g.id}" aria-pressed="false">${g.label}</button>`).join('');
  panel.insertBefore(tabs,body);
  for (const g of GROUPS) {
    const section=document.createElement('section');
    section.id='toolbox-'+g.id;section.className='toolbox-group';section.dataset.toolPanel=g.id;section.hidden=true;
    const title=document.createElement('h3');title.textContent=g.label;section.append(title);
    if(g.id==='base') {settings.open=true;section.append(settings);}
    else {
      const list=document.createElement('div');list.className='studio-material-list';
      list.append(...buttons.filter(b=>category(b)===g.id));section.append(list);
    }
    if(g.id==='cream'){
      const paint=document.createElement('button');paint.type='button';paint.dataset.mode='paint';paint.className='pixel-button secondary';paint.textContent='開始塗抹奶油';
      section.append(brush,paint);
    }
    body.append(section);
  }
  const fold=root.querySelector('[data-toggle-materials]');
  fold.textContent='收合／展開工具箱';
  let selected='fruit';
  function select(id) {
    selected=id;
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.toolGroup===id));
    for(const section of body.children)section.hidden=section.dataset.toolPanel!==id;
  }
  tabs.addEventListener('click',async e=>{
    const b=e.target.closest('[data-tool-group]');
    if(!b)return;
    await beforeSwitch();
    select(b.dataset.toolGroup);
    panel.classList.remove('is-collapsed');fold.setAttribute('aria-expanded','true');
  });
  tabs.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const index=GROUPS.findIndex(g=>g.id===selected),next=(index+(e.key==='ArrowRight'?1:-1)+GROUPS.length)%GROUPS.length;
    tabs.children[next].focus();tabs.children[next].click();
  });
  select(selected);
  if(matchMedia('(max-width:620px)').matches){panel.classList.add('is-collapsed');fold.setAttribute('aria-expanded','false');}
}
