import { getState } from '../state.js';
import { shouldSyncOrders } from './actions.js';
import { syncOrders } from './store.js';
import { toast } from '../components/ui.js';

export function startCustomerEngine() {
  let busy=false,failed=false;
  const tick=async()=>{
    if(busy||!shouldSyncOrders(getState()))return;
    busy=true;
    const result=await syncOrders();
    if(!result.ok&&!failed)toast(result.message);
    failed=!result.ok;busy=false;
  };
  tick();
  const timer=setInterval(tick,1000);
  const visible=()=>{if(!document.hidden)tick();};
  document.addEventListener('visibilitychange',visible);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
}
