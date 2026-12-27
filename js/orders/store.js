import { transactState } from '../state.js';
import { acceptOrderInState, deliverOrderInState, claimOrderInState, syncOrdersInState } from './actions.js';

export const acceptOrder = id => transactState(state=>acceptOrderInState(state,id));
export const deliverOrder = (id,workId) => transactState(state=>deliverOrderInState(state,id,workId));
export const claimOrder = id => transactState(state=>claimOrderInState(state,id));
export const syncOrders = () => transactState(state=>syncOrdersInState(state));
