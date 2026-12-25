/* Generated from Asset Studio V14 approved identity inventory. No runtime property overrides. */
const STUDIO_RUNTIME_CONTRACT={"schemaVersion":1,"identityRevision":"6a6472ca0676ce1cd97ac5f25128fab039f4aa0466e7b0069cd38e5dd6ba5aa4","itemCount":1813,"types":["airDuct","axe","backArch","backBench","backBooks","backBottle","backCabinet","backCandle","backClock","backCurtain","backDesk","backDoor","backLantern","backNeon","backPanels","backPeg","backPendant","backPicture","backPlanks","backPlant","backPlaster","backRail","backRoundWindow","backSconce","backShelf","backShutters","backSpot","backStone","backStool","backTable","backTiles","backVent","backWall","backWindow","battery","beacon","beamSensor","beamSource","bell","block","boulder","bridge","button","cable","cableClip","cableHook","cableInput","cablePulley","cableRing","chainsaw","checkpoint","chest","collectible","crate","crumble","darkZone","diamond","dropBlock","dropChute","dual","echo","enemyEmber","enemyRoller","enemySpring","enemyThrower","fan","fog","freezer","gate","gear","girder","hammer","hint","key","keyGate","ladder","lamp","laser","lava","lever","lift","light","lighter","listener","lockBoard","magicWand","magnet","massScale","matches","metalWeight","mirror","moon","mossGrip","moving","oneWay","outAppleTree","outArch","outBarrelPier","outBeehive","outBench","outBikeRack","outBin","outBirch","outBirdBath","outBirdhouse","outBollard","outBramble","outBranch","outBrokenPillar","outBrokenWall","outBunting","outBusShelter","outBush","outCactus","outCampRing","outCampTent","outCanoe","outCart","outCoffeeKiosk","outCypress","outDrinkTable","outFarmStall","outFence","outFenceGate","outFern","outFestivalBanner","outFlowerKiosk","outFlowers","outFootbridge","outFountain","outFrostBirches","outFrostHedge","outFrostLog","outFrostOak","outFrostPineTall","outFrostPines","outFrostRocks","outFrozenBasin","outFruitCrates","outGardenLantern","outGardenSwing","outGardenTools","outGazebo","outGreenhouse","outHarvestBasket","outHay","outHedge","outIcicles","outIcyReeds","outIronFence","outIvy","outJuniper","outLamp","outLampDouble","outLampModern","outLattice","outLavender","outLeaves","outLilyPads","outLog","outLogPile","outMailbox","outMaple","outMarketAwning","outMushrooms","outNoticeBoard","outOak","outObelisk","outPalm","outParasol","outParkSeat","outPicnic","outPine","outPlanter","outPotStack","outPumpkins","outRaisedBed","outRecycle","outReeds","outRiverBoulder","outRiverDock","outRock","outRockStack","outRopeCoil","outRoseTrellis","outRubble","outSandbags","outScarecrow","outSkis","outSled","outSnowBench","outSnowBridge","outSnowDrifts","outSnowFence","outSnowLamp","outSnowPlanter","outSnowPost","outSnowShovel","outSnowStall","outSnowWell","outSnowbank","outSnowman","outStatue","outStoneArch","outStoneTrough","outStones","outStreetBarrier","outStreetClock","outStringLights","outStump","outSunflowers","outTallGrass","outTerrace","outTicketBooth","outTrafficCone","outTrailMarker","outWall","outWateringCan","outWaypost","outWell","outWheelbarrow","outWillow","outWoodCrates","pickaxe","planter","portal","powerBranch","powerRouter","rayFilter","rayFork","rayPrism","rope","ropeEye","ropePost","ropePulley","rotating","seed","shadowGate","shadowModePad","shadowSwitch","shard","slime","snowGlobe","socket","spikes","spring","star","switch","sword","throwStone","timedButton","tree","updraft","vine","water","waterHose","waterSplitter","waterTank","waterTap","waterWheel","weight","winch","wind"]};
let studioRuntimeLiveCatalog=null,studioRuntimeCheckAt=0,studioRuntimePending=null;
function studioRuntimeKnownTypes(localTypes){
  // Both the bundled Studio contract and the actual engine must support a type.
  const allowed=new Set(studioRuntimeLiveCatalog?.live?studioRuntimeLiveCatalog.types:STUDIO_RUNTIME_CONTRACT.types);
  return new Set([...localTypes].filter(type=>allowed.has(type)));
}
function studioRuntimeRefresh(){
  // Non-blocking diagnostics. Existing levels always use the validated bundled
  // contract; availability flags never remove an object already in a level.
  if(studioRuntimePending)return studioRuntimePending;
  if(Date.now()-studioRuntimeCheckAt<60000)return Promise.resolve(studioRuntimeLiveCatalog);
  studioRuntimeCheckAt=Date.now();
  studioRuntimePending=(async()=>{
    try{
      const response=await fetch("/hra/api/catalog",{cache:"no-store",signal:AbortSignal.timeout(6000)});
      if(!response.ok)throw Error("catalog unavailable");
      const data=await response.json();
      if(data.schemaVersion!==1||data.identityRevision!==STUDIO_RUNTIME_CONTRACT.identityRevision||
         data.itemCount!==STUDIO_RUNTIME_CONTRACT.itemCount||JSON.stringify(data.types)!==JSON.stringify(STUDIO_RUNTIME_CONTRACT.types))throw Error("catalog mismatch");
      studioRuntimeLiveCatalog=data;
    }catch{studioRuntimeLiveCatalog=null;}
    finally{studioRuntimePending=null;}
    return studioRuntimeLiveCatalog;
  })();
  return studioRuntimePending;
}
