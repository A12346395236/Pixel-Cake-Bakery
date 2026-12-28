import { confirmPreparation } from '../menu/dialogs.js';
import { getState, subscribe } from '../state.js';
import { acceptOrder } from '../orders/store.js';
import { ordersView, updateCountdowns } from '../orders/view.js';
import { openDelivery, openOrderResult, openGuestBook, openInventory } from '../orders/dialogs.js';
import { toast } from '../components/ui.js';

export function renderOrders(container) {
  let filter='all';
  const render=()=>{container.innerHTML=ordersView(getState(),filter);updateCountdowns(container);};
  render();
  const unsubscribe=subscribe(render),abort=new AbortController();
  const timer=setInterval(()=>updateCountdowns(container),1000);
  container.addEventListener('click',async event=>{
    const button=event.target.closest('button');if(!button||button.disabled)return;
    if(button.dataset.filter){filter=button.dataset.filter;render();container.querySelector(`[data-filter="${filter}"]`).focus();return;}
    if(button.dataset.prepare){confirmPreparation(button.dataset.prepare,false,()=>{location.hash='studio';});return;}
    if(button.dataset.accept){
      button.disabled=true;const result=await acceptOrder(button.dataset.accept);
      if(!result.ok){toast(result.message);button.disabled=false;}else toast('訂單已接受，交付倒數開始了！');return;
    }
    if(button.dataset.deliver)openDelivery(button.dataset.deliver);
    if(button.dataset.result)openOrderResult(button.dataset.result);
    if(button.dataset.history)openOrderResult(button.dataset.history,true);
    if(button.dataset.ordersAction==='guests')openGuestBook();
    if(button.dataset.ordersAction==='inventory')openInventory();
  },{signal:abort.signal});
  return ()=>{unsubscribe();abort.abort();clearInterval(timer);};
}
