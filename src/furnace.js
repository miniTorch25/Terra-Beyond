import { INVENTORY_ITEMS } from "./inventory.js?v=cloud-save-recovery-20261224";
import { hasItemTag } from "./item-tags.js?v=item-tags-system-20261224";
import { addInventoryItem, getInventoryCount } from "./inventory-state.js?v=world-item-lifetime-30s-20261219";
import { ALLOY_SMELTER_RECIPES, restoreAlloySmelterState } from "./legacy-alloy-smelter.js?v=cloud-save-recovery-20261224";

export const FURNACE_QUEUE_SLOTS = Object.freeze(["A","B","C","D","E","F","G","H","I","J"]);
export const FURNACE_FUEL_SLOTS = Object.freeze(["Fuel 1","Fuel 2","Fuel 3"]);
export const FURNACE_UNLOCKED_QUEUE_COUNT = 3;
export const FURNACE_CYCLE_SECONDS = 20;
export const FURNACE_FUEL_DURATIONS = Object.freeze({
  item_grass:1, wood_scrap:2, spruce_wood:4, coal:8, peat:8, petrol_can:20,
});

export function getFurnaceFuelDuration(itemId, extraSeconds = 0) {
  const baseDuration = isFurnaceFuelItem(itemId) ? FURNACE_FUEL_DURATIONS[itemId] || 0 : 0;
  if (baseDuration === 0) return 0;
  const bonus = Number.isFinite(extraSeconds) ? Math.max(0, extraSeconds) : 0;
  return baseDuration + bonus;
}
export const FURNACE_RECIPES = Object.freeze({
  raw_copper:"copper_bar", raw_iron:"iron_bar", raw_lead:"lead_bar",
  raw_gold:"gold_bar", raw_tungsten:"tungsten_bar", item_sand:"glass_shard",
  raw_nickel:"nickel_ingot", raw_titanium:"titanium_bar", raw_cobalt:"cobalt_ingot",
  raw_chromium:"chromium_plate",
});

const emptySlots = length => Array.from({length},()=>null);
const cloneSlots = (slots,length) => Array.from({length},(_,index)=>{
  const slot=slots?.[index];
  return slot&&typeof slot.itemId==="string"&&Number.isSafeInteger(slot.count)&&slot.count>0
    ? {itemId:slot.itemId,count:slot.count}:null;
});
const COMMON_RECIPE_BIOMES = Object.freeze({
  raw_copper:"cave",raw_iron:"cave",raw_lead:"cave",
  raw_gold:"deep_caverns",raw_tungsten:"deep_caverns",
  item_sand:"desert",
  raw_nickel:"jungle",raw_titanium:"jungle",
  raw_cobalt:"ocean",raw_chromium:"ocean",
});
const COMMON_RECIPES = Object.freeze(Object.entries(FURNACE_RECIPES).map(([inputId,itemId])=>Object.freeze({
  id:itemId,name:itemId,itemId,biomeId:COMMON_RECIPE_BIOMES[inputId],category:"common",
  materials:Object.freeze({[inputId]:1}),fuel:Object.freeze({}),durationSeconds:FURNACE_CYCLE_SECONDS,
})));
const BRICK_RECIPE = Object.freeze({
  id:"brick",name:"Bricks",itemId:"brick",biomeId:"plains",category:"common",
  materials:Object.freeze({clay_ball:3,wood_scrap:5}),fuel:Object.freeze({}),durationSeconds:10,
});
const PETROL_CAN_RECIPE = Object.freeze({id:"petrol_can",name:"Petrol Can",itemId:"petrol_can",biomeId:"jungle",image:"./sprites/liquid/petrol_can.png",category:"common",materials:Object.freeze({coal:1,peat:3}),fuel:Object.freeze({}),durationSeconds:12});
const PEARL_RECIPE = Object.freeze({id:"pearl",name:"Pearl",itemId:"pearl",biomeId:"ocean",image:"./sprites/item/ocean/sea_pearl.png",category:"common",materials:Object.freeze({sea_sand:1,prismarine_crystal:1}),fuel:Object.freeze({}),durationSeconds:20});
export const FURNACE_COMMON_RECIPES = Object.freeze([BRICK_RECIPE,...COMMON_RECIPES,PETROL_CAN_RECIPE,PEARL_RECIPE]);
export const FURNACE_ALL_RECIPES = Object.freeze([
  ...FURNACE_COMMON_RECIPES,
  ...ALLOY_SMELTER_RECIPES.filter(recipe=>recipe.id!=="petrol_can").map(recipe=>Object.freeze({...recipe,category:"alloy"})),
]);

const FURNACE_BIOME_ORDER=Object.freeze(["plains","tundra","cave","deep_caverns","desert","jungle","ocean","lava_fields"]);
export function getVisibleFurnaceRecipes(category, unlockedBiomeIds = [], hideLockedBiomeRecipe = true) {
  const unlocked = unlockedBiomeIds instanceof Set
    ? unlockedBiomeIds
    : new Set(unlockedBiomeIds || []);
  const visible = FURNACE_ALL_RECIPES.filter(recipe =>
    recipe.category === category
    && (!hideLockedBiomeRecipe || !recipe.biomeId || unlocked.has(recipe.biomeId))
  );
  visible.sort((a,b)=>FURNACE_BIOME_ORDER.indexOf(a.biomeId||"plains")-FURNACE_BIOME_ORDER.indexOf(b.biomeId||"plains"));
  if (category === "common") visible.sort((a,b)=>Number(b.id==="brick")-Number(a.id==="brick"));
  return visible;
}
const recipeById = new Map(FURNACE_ALL_RECIPES.map(recipe=>[recipe.id,recipe]));
const normalizeRecipe = recipe => {
  if(!recipe||typeof recipe.id!=="string"||!Number.isSafeInteger(recipe.durationSeconds)||recipe.durationSeconds<1
    ||!recipe.materials||!recipe.fuel)return null;
  const known=recipeById.get(recipe.id);
  return known&&isFurnaceOutputItem(known.itemId)?known:null;
};
const cloneQueueEntry = entry => {
  const recipe=normalizeRecipe(entry?.recipe);
  return recipe&&Number.isSafeInteger(entry.count)&&entry.count>0?{recipe,count:entry.count}:null;
};
const firstQueuedSlot = queue => queue.findIndex(Boolean);
const combineCosts = (materials={},fuel={}) => {
  const costs={...materials};
  for(const[id,amount]of Object.entries(fuel))costs[id]=(costs[id]??0)+amount;
  return costs;
};
const hasCosts = (inventoryState,costs) => Object.entries(costs).every(([id,amount])=>getInventoryCount(inventoryState,id)>=amount);
const spendCosts = (inventoryState,costs) => {
  const counts={...inventoryState.counts};
  for(const[id,amount]of Object.entries(costs))counts[id]=(counts[id]??0)-amount;
  return {...inventoryState,counts};
};
const refundCosts = (inventoryState,costs,quantity=1) => {
  let next=inventoryState;
  for(const[id,amount]of Object.entries(costs))if(amount>0)next=addInventoryItem(next,id,amount*quantity);
  return next;
};

export function createFurnaceState(){
  return {queue:emptySlots(FURNACE_QUEUE_SLOTS.length),activeSlotIndex:null,progressSeconds:0,
    fuels:emptySlots(FURNACE_FUEL_SLOTS.length),burningFuelItemId:null,fuelRemainingSeconds:0};
}

export function getFurnaceEffectiveDuration(recipe,timeReductions={}){
  const normalized=normalizeRecipe(recipe);
  if(!normalized)return 1;
  const reduction=typeof timeReductions==="number"
    ? (normalized.category==="alloy"?0:Math.max(0,FURNACE_CYCLE_SECONDS-timeReductions))
    : Math.max(0,Number(timeReductions?.[normalized.category])||0);
  return Math.max(1,normalized.durationSeconds-reduction);
}

export function getFurnaceRecipeStatus(inventoryState,recipe){
  const normalized=normalizeRecipe(recipe);
  if(!normalized)return "missing";
  const costs=combineCosts(normalized.materials,normalized.fuel);
  const values=Object.entries(costs).map(([id,amount])=>({count:getInventoryCount(inventoryState,id),amount}));
  if(values.some(value=>value.count===0))return "missing";
  if(values.some(value=>value.count<value.amount))return "insufficient";
  return "ready";
}

export function getFurnaceRecipeCosts(recipe){
  const normalized=normalizeRecipe(recipe);
  return normalized?combineCosts(normalized.materials,normalized.fuel):{};
}

export function enqueueFurnaceRecipe(state,inventoryState,recipeId,unlockedBiomeIds=null){
  const recipe=recipeById.get(recipeId);
  if(!recipe)return {success:false,reason:"unknown-recipe",furnaceState:state,inventoryState};
  if(!isFurnaceOutputItem(recipe.itemId))return {success:false,reason:"invalid-output-tag",furnaceState:state,inventoryState};
  if(recipe.biomeId&&unlockedBiomeIds&&!(unlockedBiomeIds instanceof Set?unlockedBiomeIds:new Set(unlockedBiomeIds)).has(recipe.biomeId))
    return {success:false,reason:"biome-locked",furnaceState:state,inventoryState};
  const costs=combineCosts(recipe.materials,recipe.fuel);
  if(!hasCosts(inventoryState,costs)){
    const missingMaterials=!hasCosts(inventoryState,recipe.materials);
    return {success:false,reason:missingMaterials?"missing-materials":"missing-recipe-fuel",furnaceState:state,inventoryState};
  }
  const existingIndex=state.queue.findIndex(entry=>entry?.recipe.id===recipe.id);
  const slotIndex=existingIndex>=0?existingIndex:state.queue.findIndex((entry,index)=>index<FURNACE_UNLOCKED_QUEUE_COUNT&&!entry);
  if(slotIndex<0)return {success:false,reason:"queue-full",furnaceState:state,inventoryState};
  if(slotIndex>=FURNACE_UNLOCKED_QUEUE_COUNT&&existingIndex<0)
    return {success:false,reason:"queue-full",furnaceState:state,inventoryState};
  const nextCount=(state.queue[slotIndex]?.count??0)+1;
  if(!Number.isSafeInteger(nextCount))return {success:false,reason:"queue-limit",furnaceState:state,inventoryState};
  const queue=state.queue.map(entry=>entry?cloneQueueEntry(entry):null);
  queue[slotIndex]={recipe,count:nextCount};
  const activeSlotIndex=state.activeSlotIndex??firstQueuedSlot(queue);
  return {success:true,slotIndex,furnaceState:{...state,queue,activeSlotIndex,progressSeconds:state.activeSlotIndex===null?0:state.progressSeconds},
    inventoryState:spendCosts(inventoryState,costs)};
}

export function cancelFurnaceQueueItem(state,inventoryState,slotIndex){
  if(!Number.isInteger(slotIndex)||slotIndex<0||slotIndex>=FURNACE_QUEUE_SLOTS.length||!state.queue[slotIndex])
    return {success:false,reason:"empty-slot",furnaceState:state,inventoryState};
  const entry=state.queue[slotIndex],queue=state.queue.map(item=>item?cloneQueueEntry(item):null);
  queue[slotIndex]=entry.count>1?{recipe:entry.recipe,count:entry.count-1}:null;
  const wasActive=slotIndex===state.activeSlotIndex;
  const activeSlotIndex=queue[state.activeSlotIndex]?state.activeSlotIndex:firstQueuedSlot(queue);
  return {success:true,furnaceState:{...state,queue,activeSlotIndex:activeSlotIndex<0?null:activeSlotIndex,
    progressSeconds:wasActive||activeSlotIndex!==state.activeSlotIndex?0:state.progressSeconds},
    inventoryState:refundCosts(inventoryState,combineCosts(entry.recipe.materials,entry.recipe.fuel))};
}

export function cancelAllFurnaceQueue(state,inventoryState){
  let nextInventory=inventoryState;
  for(const entry of state.queue)if(entry)
    nextInventory=refundCosts(nextInventory,combineCosts(entry.recipe.materials,entry.recipe.fuel),entry.count);
  return {furnaceState:{...state,queue:emptySlots(FURNACE_QUEUE_SLOTS.length),activeSlotIndex:null,progressSeconds:0},inventoryState:nextInventory};
}

export function insertFurnaceFuel(state,inventoryState,itemId,amount=Math.min(20,getInventoryCount(inventoryState,itemId))){
  if(!isFurnaceFuelItem(itemId))return {success:false,reason:"invalid-item",furnaceState:state,inventoryState};
  const owned=getInventoryCount(inventoryState,itemId);
  if(!Number.isSafeInteger(amount)||amount<1||amount>owned)return {success:false,reason:owned<1?"not-owned":"invalid-amount",furnaceState:state,inventoryState};
  const sameIndex=state.fuels.findIndex(slot=>slot?.itemId===itemId);
  const slotIndex=sameIndex>=0?sameIndex:state.fuels.findIndex(slot=>!slot);
  if(slotIndex<0)return {success:false,reason:"fuel-slots-full",furnaceState:state,inventoryState};
  const fuels=state.fuels.map(slot=>slot?{...slot}:null);
  fuels[slotIndex]={itemId,count:(fuels[slotIndex]?.count??0)+amount};
  return {success:true,slotIndex,furnaceState:{...state,fuels},inventoryState:{...inventoryState,counts:{...inventoryState.counts,[itemId]:owned-amount}}};
}

export function cancelFurnaceFuelItem(state,inventoryState,slotIndex){
  if(!Number.isInteger(slotIndex)||slotIndex<0||slotIndex>=FURNACE_FUEL_SLOTS.length||!state.fuels[slotIndex])
    return {success:false,reason:"empty-slot",furnaceState:state,inventoryState};
  const slot=state.fuels[slotIndex];
  const fuels=state.fuels.map(entry=>entry?{...entry}:null);
  fuels[slotIndex]=slot.count>1?{...slot,count:slot.count-1}:null;
  return {success:true,slotIndex,itemId:slot.itemId,furnaceState:{...state,fuels},
    inventoryState:addInventoryItem(inventoryState,slot.itemId,1)};
}

export function cancelAllFurnaceFuel(state,inventoryState){
  let nextInventory=inventoryState;
  for(const slot of state.fuels)if(slot)nextInventory=addInventoryItem(nextInventory,slot.itemId,slot.count);
  return {furnaceState:{...state,fuels:emptySlots(FURNACE_FUEL_SLOTS.length)},inventoryState:nextInventory};
}

function compactFuelSlots(fuels){
  const remaining=fuels.filter(Boolean).map(slot=>({...slot}));
  return [...remaining,...emptySlots(FURNACE_FUEL_SLOTS.length-remaining.length)];
}

export function advanceFurnace(state,inventoryState,elapsedSeconds=1,timeReductions={}){
  if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<=0)throw new RangeError("Elapsed Furnace time must be a positive number.");
  const next={...state,queue:state.queue.map(entry=>entry?cloneQueueEntry(entry):null),fuels:cloneSlots(state.fuels,FURNACE_FUEL_SLOTS.length)};
  let nextInventory=inventoryState,changed=false;
  const completed=[];
  for(let remaining=elapsedSeconds;remaining>0;remaining-=0.25){
    const step=Math.min(0.25,remaining);
    if(next.activeSlotIndex===null||!next.queue[next.activeSlotIndex])next.activeSlotIndex=firstQueuedSlot(next.queue);
    if(next.activeSlotIndex<0){next.activeSlotIndex=null;next.progressSeconds=0;break;}
    const active=next.queue[next.activeSlotIndex];
    if(!next.burningFuelItemId||next.fuelRemainingSeconds<=0){
      next.burningFuelItemId=null;next.fuelRemainingSeconds=0;next.fuels=compactFuelSlots(next.fuels);
      const queuedFuel=next.fuels[0];
      if(!queuedFuel){
        const drained=Math.max(0,next.progressSeconds-step);
        if(drained!==next.progressSeconds){next.progressSeconds=drained;changed=true;}
        continue;
      }
      const remainingCount=queuedFuel.count-1;
      next.fuels=compactFuelSlots([{itemId:queuedFuel.itemId,count:remainingCount},...next.fuels.slice(1)]);
      if(remainingCount<=0)next.fuels=compactFuelSlots(next.fuels.map((slot,index)=>index===0?null:slot));
      next.burningFuelItemId=queuedFuel.itemId;
      next.fuelRemainingSeconds=getFurnaceFuelDuration(queuedFuel.itemId,timeReductions.fuelBonusSeconds);
      changed=true;
    }
    next.fuelRemainingSeconds=Math.max(0,next.fuelRemainingSeconds-step);
    next.progressSeconds=Number((next.progressSeconds+step).toFixed(2));
    changed=true;
    if(next.fuelRemainingSeconds<=0){
      next.fuelRemainingSeconds=0;
      next.burningFuelItemId=null;
    }
    const duration=getFurnaceEffectiveDuration(active.recipe,timeReductions);
    if(next.progressSeconds>=duration){
      nextInventory=addInventoryItem(nextInventory,active.recipe.itemId,1);
      completed.push({slot:FURNACE_QUEUE_SLOTS[next.activeSlotIndex],itemId:active.recipe.itemId,name:active.recipe.name,amount:1,category:active.recipe.category});
      next.queue[next.activeSlotIndex]=active.count>1?{recipe:active.recipe,count:active.count-1}:null;
      next.progressSeconds=0;
      if(!next.queue[next.activeSlotIndex]){next.activeSlotIndex=firstQueuedSlot(next.queue);if(next.activeSlotIndex<0)next.activeSlotIndex=null;}
    }
  }
  return {furnaceState:next,inventoryState:nextInventory,completed,changed};
}

export function migrateLegacyFurnaceState(savedFurnace,savedAlloySmelter,extraFuelSeconds=0,smeltTimeReduction=0){
  const furnace=savedFurnace&&typeof savedFurnace==="object"?savedFurnace:{};
  const currentFurnaceState=Array.isArray(furnace.queue)?restoreFurnaceState(furnace,extraFuelSeconds,smeltTimeReduction):null;
  const legacyAlloy=restoreAlloySmelterState(savedAlloySmelter);
  const hasLegacyAlloyJobs=legacyAlloy.queue.some(Boolean);
  if(currentFurnaceState&&!hasLegacyAlloyJobs)return {state:currentFurnaceState,refunds:{}};
  const entries=[];
  const refunds={};
  const addEntry=(recipe,count,progress=0)=>{
    if(!recipe||!Number.isSafeInteger(count)||count<1)return;
    const existing=entries.find(entry=>entry.recipe.id===recipe.id);
    if(existing){
      existing.count+=count;
      if(existing.progress===0&&progress>0)existing.progress=progress;
    }else entries.push({recipe,count,progress:Math.max(0,Math.floor(progress||0))});
  };

  if(currentFurnaceState){
    for(let index=0;index<currentFurnaceState.queue.length;index++){
      const entry=currentFurnaceState.queue[index];
      if(entry)addEntry(entry.recipe,entry.count,index===currentFurnaceState.activeSlotIndex?currentFurnaceState.progressSeconds:0);
    }
  }else{
    for(const slot of furnace.inputs||[]){
      if(!slot||!isFurnaceInputItem(slot.itemId))continue;
      const itemId=FURNACE_RECIPES[slot.itemId];
      addEntry(recipeById.get(itemId),slot.count,entries.length===0?Math.max(0,Math.floor(furnace.progressSeconds||0)):0);
    }
  }

  const activeLegacyIndex=legacyAlloy.activeSlotIndex;
  for(let index=0;index<legacyAlloy.queue.length;index++){
    const entry=legacyAlloy.queue[index];
    if(entry)addEntry(recipeById.get(entry.recipe.id),entry.count,index===activeLegacyIndex?legacyAlloy.progressSeconds:0);
  }

  const queue=emptySlots(FURNACE_QUEUE_SLOTS.length);
  entries.forEach((entry,index)=>{
    if(index<FURNACE_QUEUE_SLOTS.length)queue[index]={recipe:entry.recipe,count:entry.count};
    else{
      const costs=combineCosts(entry.recipe.materials,entry.recipe.fuel);
      for(const[id,amount]of Object.entries(costs))refunds[id]=(refunds[id]??0)+amount*entry.count;
    }
  });

  let fuels,burningFuelItemId=null,fuelRemainingSeconds=0;
  if(currentFurnaceState){
    fuels=cloneSlots(currentFurnaceState.fuels,FURNACE_FUEL_SLOTS.length)
      .filter(slot=>slot&&isFurnaceFuelItem(slot.itemId));
    burningFuelItemId=currentFurnaceState.burningFuelItemId;
    fuelRemainingSeconds=currentFurnaceState.fuelRemainingSeconds;
  }else{
    fuels=cloneSlots(furnace.fuels,FURNACE_FUEL_SLOTS.length)
      .filter(slot=>slot&&isFurnaceFuelItem(slot.itemId));
    const firstFuel=fuels[0];
    if(firstFuel&&Number.isFinite(furnace.fuelRemainingSeconds)&&furnace.fuelRemainingSeconds>0
      &&furnace.fuelRemainingSeconds<=getFurnaceFuelDuration(firstFuel.itemId,extraFuelSeconds)){
      burningFuelItemId=firstFuel.itemId;
      fuelRemainingSeconds=furnace.fuelRemainingSeconds;
      fuels[0]=firstFuel.count>1?{...firstFuel,count:firstFuel.count-1}:null;
      fuels=compactFuelSlots(fuels);
    }
  }
  fuels=compactFuelSlots(fuels);

  const activeSlotIndex=queue.findIndex(Boolean);
  const activeEntry=activeSlotIndex>=0?entries[activeSlotIndex]:null;
  const progressSeconds=activeEntry
    ?Math.min(getFurnaceEffectiveDuration(activeEntry.recipe,{})-1,Math.max(0,Math.floor(activeEntry.progress||0)))
    :0;
  return {state:{queue,activeSlotIndex:activeSlotIndex<0?null:activeSlotIndex,progressSeconds,fuels,
    burningFuelItemId,fuelRemainingSeconds},refunds};
}

export function restoreFurnaceState(saved,extraFuelSeconds=0,smeltTimeReduction=0){
  if(!saved||typeof saved!=="object")return createFurnaceState();
  if(!Array.isArray(saved.queue)){
    return migrateLegacyFurnaceState(saved,null,extraFuelSeconds,smeltTimeReduction).state;
  }
  const queue=Array.from({length:FURNACE_QUEUE_SLOTS.length},(_,index)=>cloneQueueEntry(saved.queue[index]));
  const savedIndex=saved.activeSlotIndex;
  const activeSlotIndex=Number.isInteger(savedIndex)&&savedIndex>=0&&savedIndex<queue.length&&queue[savedIndex]?savedIndex:firstQueuedSlot(queue);
  const active=activeSlotIndex>=0?queue[activeSlotIndex]:null;
  const progressSeconds=active&&Number.isFinite(saved.progressSeconds)
    ?Math.max(0,Math.min(getFurnaceEffectiveDuration(active.recipe,{common:smeltTimeReduction,alloy:smeltTimeReduction})-0.01,saved.progressSeconds)):0;
  const fuels=cloneSlots(saved.fuels,FURNACE_FUEL_SLOTS.length).filter(slot=>slot&&isFurnaceFuelItem(slot.itemId));
  const normalizedFuels=[...fuels,...emptySlots(FURNACE_FUEL_SLOTS.length-fuels.length)];
  const burningFuelItemId=isFurnaceFuelItem(saved.burningFuelItemId)?saved.burningFuelItemId:null;
  const maxFuel=burningFuelItemId?getFurnaceFuelDuration(burningFuelItemId,extraFuelSeconds):0;
  const fuelRemainingSeconds=burningFuelItemId&&Number.isFinite(saved.fuelRemainingSeconds)
    ?Math.max(0,Math.min(maxFuel,saved.fuelRemainingSeconds)):0;
  return {queue,activeSlotIndex:activeSlotIndex<0?null:activeSlotIndex,progressSeconds,fuels:normalizedFuels,
    burningFuelItemId:fuelRemainingSeconds>0?burningFuelItemId:null,fuelRemainingSeconds};
}

export function serializeFurnaceState(state){
  return {queue:Array.from({length:FURNACE_QUEUE_SLOTS.length},(_,index)=>cloneQueueEntry(state?.queue?.[index])),
    activeSlotIndex:Number.isInteger(state?.activeSlotIndex)?state.activeSlotIndex:null,
    progressSeconds:Number.isFinite(state?.progressSeconds)?Math.max(0,state.progressSeconds):0,
    fuels:cloneSlots(state?.fuels,FURNACE_FUEL_SLOTS.length),burningFuelItemId:state?.burningFuelItemId??null,
    fuelRemainingSeconds:state?.fuelRemainingSeconds??0};
}

// Tag-driven predicates. Duration and recipe maps provide processing values.
export function isFurnaceOutputItem(itemId){
  const item=INVENTORY_ITEMS.find(entry=>entry.id===itemId);
  return hasItemTag(item,"Smelted");
}
export function isFurnaceInputItem(itemId){
  const item=INVENTORY_ITEMS.find(entry=>entry.id===itemId);
  return hasItemTag(item,"Smelting")&&Object.hasOwn(FURNACE_RECIPES,itemId);
}
export function isFurnaceFuelItem(itemId){
  const item=INVENTORY_ITEMS.find(entry=>entry.id===itemId);
  return hasItemTag(item,"Fuel")&&Object.hasOwn(FURNACE_FUEL_DURATIONS,itemId);
}
