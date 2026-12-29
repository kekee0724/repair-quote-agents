import { App } from "./script.js";
class SiteActions{
 static registerActions(actions){
  actions.register({name:"get_shop_catalog",description:"Read the three demo repair shops, slots, warranty and price breakdowns. Call before quoting any price.",effect:"read",inputSchema:{type:"object",properties:{},additionalProperties:false},execute:()=>App.page.getState()});
  actions.register({name:"run_negotiation",description:"Run the buyer/merchant/arbiter negotiation on this page with the visitor's limits. Returns quotes, vetoes and the best valid offer. Does not book.",effect:"write",inputSchema:{type:"object",additionalProperties:false,properties:{issue:{type:"string"},maxPrice:{type:"number"},minWarranty:{type:"number"}}},execute:(a)=>App.page.negotiate(a||{})});
  actions.register({name:"confirm_booking",description:"Book the best valid offer from the last negotiation. Simulated demo booking; the visitor confirms first.",effect:"irreversible",inputSchema:{type:"object",additionalProperties:false,properties:{shop:{type:"string"}}},execute:(a)=>App.page.confirmBooking(a||{})});
 }
}
export const registerActions = SiteActions.registerActions;
