// Legacy Alloy Smelter recipe data and save migration only.
// The active production system is Furnace; this module does not run a station or queue.

export const ALLOY_SMELTER_RECIPES = Object.freeze([
  Object.freeze({id:"petrol_can",name:"Petrol Can",itemId:"petrol_can",image:"./sprites/liquid/petrol_can.png",materials:Object.freeze({coal:1,peat:3}),fuel:Object.freeze({}),durationSeconds:12}),
  Object.freeze({id:"cupronickel_ingot",name:"Cupronickel Ingot",itemId:"cupronickel_ingot",image:"./sprites/item/jungle/cupronickel_ingot.png",materials:Object.freeze({raw_copper:1,nickel_rod:1}),fuel:Object.freeze({petrol_can:1}),durationSeconds:18}),
  Object.freeze({id:"invar_plate",name:"Invar Plate",itemId:"invar_plate",image:"./sprites/item/jungle/invar_plate.png",materials:Object.freeze({raw_iron:1,nickel_ingot:1}),fuel:Object.freeze({petrol_can:1}),durationSeconds:22}),
  Object.freeze({id:"inconel_plate",name:"Inconel Plate",itemId:"inconel_plate",biomeId:"ocean",image:"./sprites/item/ocean/inconel_plate.png",materials:Object.freeze({nickel_ingot:1,chromium_plate:1}),fuel:Object.freeze({petrol_can:3}),durationSeconds:15}),
  Object.freeze({id:"chromarine_ingot",name:"Chromarine Ingot",itemId:"chromarine_ingot",biomeId:"ocean",image:"./sprites/item/ocean/chromarine_ingot.png",materials:Object.freeze({cobalt_ingot:1,chromium_plate:1,aquamarine:1}),fuel:Object.freeze({petrol_can:3}),durationSeconds:20}),
  Object.freeze({id:"salt",name:"Salt",itemId:"salt",biomeId:"ocean",image:"./sprites/item/ocean/salt_powder.png",materials:Object.freeze({sodium:1,seawater:1,coal:1}),fuel:Object.freeze({}),durationSeconds:12}),
  Object.freeze({id:"abyssalite_plate",name:"Abyssalite Plate",itemId:"abyssalite_plate",biomeId:"ocean",image:"./sprites/item/ocean/abyssalite_plate.png",materials:Object.freeze({tungsten_bar:1,chromarine_ingot:1,pearl:1}),fuel:Object.freeze({petrol_can:5}),durationSeconds:30}),
  Object.freeze({id:"steel_bar",name:"Steel Bar",itemId:"steel_bar",biomeId:"cave",image:"./sprites/item/cave/steel_bar.png",materials:Object.freeze({iron_bar:2,coal:4}),fuel:Object.freeze({}),durationSeconds:20}),
]);

const LEGACY_QUEUE_LENGTH = 10;
const emptyQueue = () => Array.from({length:LEGACY_QUEUE_LENGTH},()=>null);

export function restoreAlloySmelterState(saved, recipes = ALLOY_SMELTER_RECIPES) {
  if (!saved || typeof saved !== "object") {
    return {queue:emptyQueue(),activeSlotIndex:null,progressSeconds:0};
  }
  const known = new Map(recipes.map(recipe=>[recipe.id,recipe]));
  const queue = Array.from({length:LEGACY_QUEUE_LENGTH},(_,index)=>{
    const entry=saved.queue?.[index];
    const id=entry?.recipe?.id==="fuel"?"petrol_can":entry?.recipe?.id;
    const recipe=typeof id==="string"?known.get(id):null;
    return recipe&&Number.isSafeInteger(entry.count)&&entry.count>0
      ?{recipe,count:entry.count}:null;
  });
  const savedIndex=saved.activeSlotIndex;
  const activeSlotIndex=Number.isInteger(savedIndex)&&savedIndex>=0&&savedIndex<queue.length&&queue[savedIndex]
    ?savedIndex:queue.findIndex(Boolean);
  const activeRecipe=activeSlotIndex>=0?queue[activeSlotIndex]?.recipe:null;
  const progressSeconds=activeRecipe&&Number.isFinite(saved.progressSeconds)
    ?Math.max(0,Math.min(activeRecipe.durationSeconds-1,Math.floor(saved.progressSeconds))):0;
  return {queue,activeSlotIndex:activeSlotIndex<0?null:activeSlotIndex,progressSeconds};
}
