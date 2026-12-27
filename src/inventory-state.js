export const WORLD_ITEM_LIMIT = 32;
export const WORLD_ITEM_LIFETIME = 30_000;

export function createInventoryState(items=[]) {
 const counts={},uniqueIds=[]; for(const item of items){counts[item.id]=item.count??0;if(item.unique)uniqueIds.push(item.id);}
 return {counts,uniqueIds,detached:[],nextId:1};
}
export function getInventoryCount(state,itemId){return Math.max(0,Math.floor(state.counts[itemId]??0));}
export function addInventoryItem(state,itemId,amount=1){
 if(!Object.hasOwn(state.counts,itemId))throw new RangeError(`Unknown inventory item: ${itemId}`);
 if(!Number.isInteger(amount)||amount<=0)throw new RangeError("Item amount must be a positive integer.");
 const current=getInventoryCount(state,itemId),next=state.uniqueIds?.includes(itemId)?Math.min(1,current+amount):current+amount;
 return {...state,counts:{...state.counts,[itemId]:next}};
}
export function isInventoryDropTarget({overSlot=false,inventoryOpen=false,overInventoryButton=false}={}){return Boolean(overInventoryButton||(overSlot&&inventoryOpen));}
export function takeInventoryItem(state,itemId,now=Date.now(),maxDetached=WORLD_ITEM_LIMIT,lifetime=WORLD_ITEM_LIFETIME){
 if(state.detached.length>=maxDetached||getInventoryCount(state,itemId)<1)return {state,detachedItem:null};
 const detachedItem={instanceId:state.nextId,itemId,stackCount:1,expiresAt:now+lifetime};
 return {state:{...state,counts:{...state.counts,[itemId]:getInventoryCount(state,itemId)-1},detached:[...state.detached,detachedItem],nextId:state.nextId+1},detachedItem};
}
export function mergeDetachedItems(state,targetInstanceId,sourceInstanceId,now=Date.now(),lifetime=WORLD_ITEM_LIFETIME){
 if(targetInstanceId===sourceInstanceId)return {state,mergedItem:null};
 const target=state.detached.find(entry=>entry.instanceId===targetInstanceId);
 const source=state.detached.find(entry=>entry.instanceId===sourceInstanceId);
 if(!target||!source||target.itemId!==source.itemId||state.uniqueIds?.includes(target.itemId))return {state,mergedItem:null};
 const total=(target.stackCount??1)+(source.stackCount??1);
 if(!Number.isSafeInteger(total))return {state,mergedItem:null};
 const placedWater=[target,source].filter(entry=>entry.itemId==="water"&&Number.isFinite(entry.placedAt)&&entry.placedBiomeId==="tundra").sort((a,b)=>a.placedAt-b.placedAt)[0];
 const mergedItem={...target,stackCount:total,expiresAt:now+lifetime,...(placedWater?{placedAt:placedWater.placedAt,placedBiomeId:"tundra"}:{})};
 return {state:{...state,detached:state.detached.filter(entry=>entry.instanceId!==sourceInstanceId).map(entry=>entry.instanceId===targetInstanceId?mergedItem:entry)},mergedItem};
}

export function mergeNearbyDetachedItems(state,positions,mergeRadius=58,now=Date.now(),lifetime=WORLD_ITEM_LIFETIME,excludedIds=[]){
 if(!Number.isFinite(mergeRadius)||mergeRadius<0)throw new RangeError("Merge radius must be a non-negative finite number.");
 let nextState=state;
 const removedIds=[];
 const mergedItems=[];
 const excluded=new Set(excludedIds);
 for(let i=0;i<nextState.detached.length;i++){
  const target=nextState.detached[i];
  const targetPosition=positions?.[target.instanceId];
  if(excluded.has(target.instanceId)||!targetPosition||!Number.isFinite(targetPosition.x)||!Number.isFinite(targetPosition.y)||nextState.uniqueIds?.includes(target.itemId))continue;
  for(let j=i+1;j<nextState.detached.length;){
   const source=nextState.detached[j];
   if(excluded.has(source.instanceId)||source.itemId!==target.itemId){j++;continue;}
   const sourcePosition=positions?.[source.instanceId];
   if(!sourcePosition||!Number.isFinite(sourcePosition.x)||!Number.isFinite(sourcePosition.y)){j++;continue;}
   const distance=Math.hypot(sourcePosition.x-targetPosition.x,sourcePosition.y-targetPosition.y);
   if(distance>mergeRadius+0.5){j++;continue;}
   const result=mergeDetachedItems(nextState,target.instanceId,source.instanceId,now,lifetime);
   if(!result.mergedItem){j++;continue;}
   nextState=result.state;
   removedIds.push(source.instanceId);
   mergedItems.push(result.mergedItem);
  }
 }
 return {state:nextState,removedIds,mergedItems};
}
export function returnInventoryItem(state,instanceId){
 const detachedItem=state.detached.find(entry=>entry.instanceId===instanceId);if(!detachedItem)return state;
 const amount=detachedItem.stackCount??1,current=getInventoryCount(state,detachedItem.itemId),next=state.uniqueIds?.includes(detachedItem.itemId)?Math.min(1,current+amount):current+amount;
 return {...state,counts:{...state.counts,[detachedItem.itemId]:next},detached:state.detached.filter(entry=>entry.instanceId!==instanceId)};
}
export function expireInventoryItem(state,instanceId,now=Date.now(),lifetime=WORLD_ITEM_LIFETIME){
 const entry=state.detached.find(item=>item.instanceId===instanceId);if(!entry||entry.expiresAt>now)return state;
 const remaining=(entry.stackCount??1)-1;
 if(remaining<=0)return {...state,detached:state.detached.filter(item=>item.instanceId!==instanceId)};
 return {...state,detached:state.detached.map(item=>item.instanceId===instanceId?{...item,stackCount:remaining,expiresAt:now+lifetime}:item)};
}


export const INVENTORY_UI_STORAGE_KEY = "terra-beyond-inventory-ui";

const INVENTORY_UI_ACTIONS = Object.freeze({
 item: new Set(["drop", "info", "duplicate"]),
 tool: new Set(["info", "equip", "drag"]),
 artifact: new Set(["info", "equip", "drag"]),
 skill_tree: new Set(["info"]),
});
const INVENTORY_CATEGORY_MIGRATIONS = Object.freeze({ liquid:"item", sword:"tool" });
const normalizeInventoryCategory = category => INVENTORY_CATEGORY_MIGRATIONS[category] || category;

function getDefaultInventoryUiAction(category) {
 return category === "item" ? "drop" : "info";
}

export function loadInventoryUiState(storage) {
 const fallback = { category: "item", action: "drop", actionsByCategory: {} };
 try {
  const saved = JSON.parse(storage.getItem(INVENTORY_UI_STORAGE_KEY) || "null");
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return fallback;

  const normalizedSavedCategory = normalizeInventoryCategory(saved.category);
  const category = Object.hasOwn(INVENTORY_UI_ACTIONS, normalizedSavedCategory) ? normalizedSavedCategory : fallback.category;
  const actionsByCategory = {};
  if (saved.actionsByCategory && typeof saved.actionsByCategory === "object" && !Array.isArray(saved.actionsByCategory)) {
   for (const [rawCategory, action] of Object.entries(saved.actionsByCategory)) {
    const normalizedCategory = normalizeInventoryCategory(rawCategory);
    if (Object.hasOwn(INVENTORY_UI_ACTIONS, normalizedCategory)
      && INVENTORY_UI_ACTIONS[normalizedCategory].has(action)
      && (rawCategory === saved.category || !Object.hasOwn(actionsByCategory, normalizedCategory))) {
     actionsByCategory[normalizedCategory] = action;
    }
   }
  }
  const actionCategory = normalizeInventoryCategory(saved.category);
  if (Object.hasOwn(INVENTORY_UI_ACTIONS, actionCategory)
    && INVENTORY_UI_ACTIONS[actionCategory].has(saved.action)) {
   actionsByCategory[actionCategory] = saved.action;
  }

  return {
   category,
   action: actionsByCategory[category] || getDefaultInventoryUiAction(category),
   actionsByCategory,
  };
 } catch {
  return fallback;
 }
}

export function saveInventoryUiState(storage, preference) {
 const category = normalizeInventoryCategory(preference?.category);
 const action = preference?.action;
 if (!Object.hasOwn(INVENTORY_UI_ACTIONS, category) || !INVENTORY_UI_ACTIONS[category].has(action)) return false;

 const actionsByCategory = {};
 if (preference.actionsByCategory && typeof preference.actionsByCategory === "object" && !Array.isArray(preference.actionsByCategory)) {
  for (const [rawCategory, savedAction] of Object.entries(preference.actionsByCategory)) {
   const savedCategory = normalizeInventoryCategory(rawCategory);
   if (Object.hasOwn(INVENTORY_UI_ACTIONS, savedCategory) && INVENTORY_UI_ACTIONS[savedCategory].has(savedAction)) {
    actionsByCategory[savedCategory] = savedAction;
   }
  }
 }
 actionsByCategory[category] = action;

 try {
  storage.setItem(INVENTORY_UI_STORAGE_KEY, JSON.stringify({ category, actionsByCategory }));
  return true;
 } catch {
  return false;
 }
}
