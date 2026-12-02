import { addInventoryItem, getInventoryCount } from "./inventory-state.js";

export const ALLOY_QUEUE_SLOTS = Object.freeze(["A","B","C","D","E","F","G","H","I","J"]);
export const ALLOY_SMELTER_RECIPES = Object.freeze([
  Object.freeze({id:"petrol_can",name:"Petrol Can",itemId:"petrol_can",image:"./sprites/liquid/petrol_can.png",materials:Object.freeze({coal:1,peat:3}),fuel:Object.freeze({}),durationSeconds:12}),
  Object.freeze({id:"cupronickel_ingot",name:"Cupronickel Ingot",itemId:"cupronickel_ingot",image:"./sprites/cupronickel_ingot.png",materials:Object.freeze({raw_copper:1,nickel_rod:1}),fuel:Object.freeze({petrol_can:1}),durationSeconds:18}),
  Object.freeze({id:"invar_plate",name:"Invar Plate",itemId:"invar_plate",image:"./sprites/invar_plate.png",materials:Object.freeze({raw_iron:1,nickel_ingot:1}),fuel:Object.freeze({petrol_can:1}),durationSeconds:22}),
  Object.freeze({id:"inconel_plate",name:"Inconel Plate",itemId:"inconel_plate",biomeId:"ocean",image:"./sprites/item/ocean/inconel_plate.png",materials:Object.freeze({nickel_ingot:1,chromium_plate:1}),fuel:Object.freeze({petrol_can:3}),durationSeconds:15}),
  Object.freeze({id:"chromarine_ingot",name:"Chromarine Ingot",itemId:"chromarine_ingot",biomeId:"ocean",image:"./sprites/item/ocean/chromarine_ingot.png",materials:Object.freeze({cobalt_ingot:1,chromium_plate:1,aquamarine:1}),fuel:Object.freeze({petrol_can:3}),durationSeconds:20}),
  Object.freeze({id:"salt",name:"Salt",itemId:"salt",biomeId:"ocean",image:"./sprites/item/ocean/salt_powder.png",materials:Object.freeze({sodium:1,seawater:1,coal:1}),fuel:Object.freeze({}),durationSeconds:12}),
  Object.freeze({id:"abyssalite_plate",name:"Abyssalite Plate",itemId:"abyssalite_plate",biomeId:"ocean",image:"./sprites/item/ocean/abyssalite_plate.png",materials:Object.freeze({tungsten_bar:1,chromarine_ingot:1,pearl:1}),fuel:Object.freeze({petrol_can:5}),durationSeconds:30}),
]);

const emptyQueue = () => Array.from({ length: ALLOY_QUEUE_SLOTS.length }, () => null);
const validCostMap = value => value && typeof value === "object" && !Array.isArray(value)
  && Object.entries(value).every(([id, amount]) => typeof id === "string" && Number.isSafeInteger(amount) && amount > 0);
function normalizeRecipe(recipe) {
  if (!recipe || typeof recipe.id !== "string" || typeof recipe.name !== "string" || typeof recipe.itemId !== "string"
    || !Number.isSafeInteger(recipe.durationSeconds) || recipe.durationSeconds < 1
    || !validCostMap(recipe.materials) || !validCostMap(recipe.fuel)) return null;
  return { id:recipe.id,name:recipe.name,itemId:recipe.itemId,biomeId:typeof recipe.biomeId==="string"?recipe.biomeId:null,image:typeof recipe.image==="string"?recipe.image:"",
    materials:{...recipe.materials},fuel:{...recipe.fuel},durationSeconds:recipe.durationSeconds };
}
function cloneEntry(entry) {
  const recipe=normalizeRecipe(entry?.recipe);
  return recipe&&Number.isSafeInteger(entry.count)&&entry.count>0?{recipe,count:entry.count}:null;
}
export function createAlloySmelterState(){return{queue:emptyQueue(),activeSlotIndex:null,progressSeconds:0};}
export function serializeAlloySmelterState(state){
  return {queue:Array.from({length:ALLOY_QUEUE_SLOTS.length},(_,i)=>cloneEntry(state?.queue?.[i])),
    activeSlotIndex:Number.isInteger(state?.activeSlotIndex)?state.activeSlotIndex:null,
    progressSeconds:Number.isFinite(state?.progressSeconds)?Math.max(0,state.progressSeconds):0};
}
export function restoreAlloySmelterState(saved,recipes=ALLOY_SMELTER_RECIPES){
  if(!saved||typeof saved!=="object")return createAlloySmelterState();
  const known=new Map(recipes.map(recipe=>[recipe.id,normalizeRecipe(recipe)]));
  const queue=Array.from({length:ALLOY_QUEUE_SLOTS.length},(_,i)=>{
    const entry=saved.queue?.[i],savedRecipeId=entry?.recipe?.id==="fuel"?"petrol_can":entry?.recipe?.id,recipe=savedRecipeId?known.get(savedRecipeId):null;
    return recipe&&Number.isSafeInteger(entry.count)&&entry.count>0?{recipe,count:entry.count}:null;
  });
  const savedIndex=saved.activeSlotIndex;
  const activeSlotIndex=Number.isInteger(savedIndex)&&savedIndex>=0&&savedIndex<queue.length&&queue[savedIndex]?savedIndex:queue.findIndex(Boolean);
  const activeRecipe=activeSlotIndex>=0?queue[activeSlotIndex]?.recipe:null;
  const progressSeconds=activeRecipe&&Number.isFinite(saved.progressSeconds)?Math.max(0,Math.min(activeRecipe.durationSeconds-1,saved.progressSeconds)):0;
  return{queue,activeSlotIndex:activeSlotIndex<0?null:activeSlotIndex,progressSeconds};
}
function firstQueuedSlot(queue){return queue.findIndex(Boolean);}
function hasCosts(inventoryState,costs){return Object.entries(costs).every(([id,amount])=>getInventoryCount(inventoryState,id)>=amount);}
function combineCosts(first,second){
  const result={...first};for(const[id,amount]of Object.entries(second))result[id]=(result[id]??0)+amount;return result;
}
function spendCosts(inventoryState,costs){
  const counts={...inventoryState.counts};for(const[id,amount]of Object.entries(costs))counts[id]=(counts[id]??0)-amount;return{...inventoryState,counts};
}
function refundRecipe(inventoryState,recipe){
  let next=inventoryState;for(const[id,amount]of Object.entries(combineCosts(recipe.materials,recipe.fuel)))next=addInventoryItem(next,id,amount);return next;
}
export function enqueueAlloyRecipe(state,inventoryState,recipeId,recipes=ALLOY_SMELTER_RECIPES,unlocked=true){
  if(!unlocked)return{success:false,reason:"station-locked",alloySmelterState:state,inventoryState};
  const recipe=normalizeRecipe(recipes.find(entry=>entry.id===recipeId));
  if(!recipe)return{success:false,reason:"unknown-recipe",alloySmelterState:state,inventoryState};
  if(!hasCosts(inventoryState,recipe.materials))return{success:false,reason:"missing-materials",alloySmelterState:state,inventoryState};
  if(!hasCosts(inventoryState,recipe.fuel))return{success:false,reason:"missing-fuel",alloySmelterState:state,inventoryState};
  const existingIndex=state.queue.findIndex(entry=>entry?.recipe.id===recipe.id);
  const slotIndex=existingIndex>=0?existingIndex:state.queue.findIndex(entry=>!entry);
  if(slotIndex<0)return{success:false,reason:"queue-full",alloySmelterState:state,inventoryState};
  const nextCount=(state.queue[slotIndex]?.count??0)+1;
  if(!Number.isSafeInteger(nextCount))return{success:false,reason:"queue-limit",alloySmelterState:state,inventoryState};
  const queue=state.queue.map(entry=>entry?cloneEntry(entry):null);
  queue[slotIndex]={recipe,count:nextCount};
  const activeSlotIndex=state.activeSlotIndex??firstQueuedSlot(queue);
  return{success:true,slotIndex,alloySmelterState:{...state,queue,activeSlotIndex,progressSeconds:state.activeSlotIndex===null?0:state.progressSeconds},
    inventoryState:spendCosts(inventoryState,combineCosts(recipe.materials,recipe.fuel))};
}
export function cancelAlloyQueueItem(state,inventoryState,slotIndex){
  if(!Number.isInteger(slotIndex)||slotIndex<0||slotIndex>=ALLOY_QUEUE_SLOTS.length||!state.queue[slotIndex])
    return{success:false,reason:"empty-slot",alloySmelterState:state,inventoryState};
  const entry=state.queue[slotIndex],queue=state.queue.map(item=>item?cloneEntry(item):null);
  queue[slotIndex]=entry.count>1?{recipe:entry.recipe,count:entry.count-1}:null;
  const wasActive=slotIndex===state.activeSlotIndex;
  const activeSlotIndex=queue[state.activeSlotIndex]?state.activeSlotIndex:firstQueuedSlot(queue);
  return{success:true,alloySmelterState:{queue,activeSlotIndex:activeSlotIndex<0?null:activeSlotIndex,
    progressSeconds:wasActive||activeSlotIndex!==state.activeSlotIndex?0:state.progressSeconds},
    inventoryState:refundRecipe(inventoryState,entry.recipe)};
}
export function cancelAllAlloyQueue(state,inventoryState){
  let nextInventory=inventoryState;
  for(const entry of state.queue)if(entry){
    const refund=combineCosts(entry.recipe.materials,entry.recipe.fuel);
    for(let i=0;i<entry.count;i++)for(const[id,amount]of Object.entries(refund))nextInventory=addInventoryItem(nextInventory,id,amount);
  }
  return{alloySmelterState:createAlloySmelterState(),inventoryState:nextInventory};
}
export function getAlloySmelterEffectiveDuration(recipe, timeReductionSeconds = 0) {
  const baseDuration = Number.isSafeInteger(recipe?.durationSeconds) && recipe.durationSeconds > 0
    ? recipe.durationSeconds
    : 1;
  const reduction = Number.isFinite(timeReductionSeconds) ? Math.max(0, Math.floor(timeReductionSeconds)) : 0;
  return Math.max(1, baseDuration - reduction);
}

export function advanceAlloySmelter(state,inventoryState,elapsedSeconds=1,timeReductionSeconds=0){
  if(!Number.isSafeInteger(elapsedSeconds)||elapsedSeconds<1)throw new RangeError("Elapsed Alloy Smelter time must be a positive integer.");
  const queue=state.queue.map(entry=>entry?cloneEntry(entry):null);
  let activeSlotIndex=state.activeSlotIndex,progressSeconds=state.progressSeconds,nextInventory=inventoryState;
  const completed=[];let changed=false;
  for(let second=0;second<elapsedSeconds;second++){
    if(activeSlotIndex===null||!queue[activeSlotIndex])activeSlotIndex=firstQueuedSlot(queue);
    if(activeSlotIndex<0){activeSlotIndex=null;progressSeconds=0;break;}
    const entry=queue[activeSlotIndex];progressSeconds++;changed=true;
    const effectiveDuration=getAlloySmelterEffectiveDuration(entry.recipe,timeReductionSeconds);
    if(progressSeconds<effectiveDuration)continue;
    nextInventory=addInventoryItem(nextInventory,entry.recipe.itemId,1);
    completed.push({slot:ALLOY_QUEUE_SLOTS[activeSlotIndex],itemId:entry.recipe.itemId,name:entry.recipe.name,amount:1});
    queue[activeSlotIndex]=entry.count>1?{recipe:entry.recipe,count:entry.count-1}:null;
    progressSeconds=0;
    if(!queue[activeSlotIndex]){activeSlotIndex=firstQueuedSlot(queue);if(activeSlotIndex<0)activeSlotIndex=null;}
  }
  return{alloySmelterState:{queue,activeSlotIndex,progressSeconds},inventoryState:nextInventory,completed,changed};
}
