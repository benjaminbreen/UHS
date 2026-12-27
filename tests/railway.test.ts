import { expect, it } from "vitest";
import { resolveSetting } from "../src/content/geography/resolve";
import { integratedSetting } from "../src/content/geography/defaults";
import { packForSetting } from "../src/content/geography/pack";
import { settlementProfile } from "../src/content/settlements/profiles";
import { planSettlement } from "../src/world/v3/plan";
import { DAY, platformDoors, stopAt, timetable, trainLength, trainOver, trainsAt, type Railway } from "../src/world/v3/railway";
import { isVisitor, railDay } from "../src/world/v3/rail-travellers";
import type { Point } from "../src/core/types";

const resolved = resolveSetting("Manchester 1888");
if ("error" in resolved) throw Error(resolved.error);
const setting = integratedSetting(resolved.setting);
const pack = packForSetting(setting);
const flat = () => ({ elevation: 0, moisture: 0.5, water: 100, kind: "river" as const, snow: false });
const town = (seed: string) =>
  planSettlement(
    { id: "town", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 }, profile: settlementProfile(setting) },
    pack,
    seed,
    flat,
    [],
  );
// Straight legs: the test is of the timing, not of the route finder.
const leg = (a: Point, b: Point) => {
  const out: Point[] = [];
  let { x, y } = a;
  while (x !== b.x || y !== b.y) {
    if (x !== b.x) x += Math.sign(b.x - x);
    else y += Math.sign(b.y - y);
    out.push({ x, y });
  }
  return out;
};

it("keeps the platform road and the far road each to one train at a time", () => {
  const line: Railway = {
    axis: "x", level: 0, lo: -120, hi: 120, span: 4,
    station: { door: { x: 0, y: -6 }, platform: { x: -8, y: -2, w: 16, h: 2 }, side: -1 },
  };
  for (const year of [1845, 1888, 1935, 1975, 2010]) {
    const runs = timetable("rail", "town", { ...setting, year }, line);
    expect(runs).toEqual(timetable("rail", "town", { ...setting, year }, line));
    for (const track of [0, 1] as const) {
      // Sample the day: never two trains on one road where they could meet.
      for (let t = 0; t < DAY; t += 20) {
        const on = trainsAt(line, runs, t).filter((s) => s.run.track === track);
        expect(on.length, `${year} track ${track} at ${t}`).toBeLessThanOrEqual(1);
      }
    }
    for (const run of runs.filter((r) => r.dwell)) {
      const [standing] = trainsAt(line, runs, run.at + 5).filter((s) => s.run === run);
      expect(standing.standing).toBe(true);
      expect(standing.head).toBeCloseTo(stopAt(line, run));
      // The coaches stand along the platform, and have doors on it.
      expect(platformDoors(line, run).length).toBeGreaterThan(0);
      expect(trainLength(run)).toBeGreaterThan(8);
    }
  }
});

it("fits travellers' days to trains that are standing at the platform", () => {
  const plan = town("rail-days");
  const line = plan.railway!;
  expect(line?.station).toBeTruthy();
  const runs = timetable("rail-days", plan.site.id, setting, line);
  const visitors = plan.actors.filter((a) => isVisitor(a.id));
  expect(visitors.length).toBeGreaterThanOrEqual(2);
  const days = [
    ...visitors.map((a) => railDay(plan, "rail-days", pack, a.id, plan.work.get(a.id)!.home, leg)),
    railDay(plan, "rail-days", pack, "town-resident", plan.gatherings?.[0] ?? line.station!.door, leg),
  ];
  expect(days.filter(Boolean).length).toBeGreaterThanOrEqual(2);
  for (const day of days) {
    if (!day) continue;
    expect(day.segments[day.segments.length - 1].to).toBeCloseTo(1440);
    const waits = day.segments.filter((s) => s.label.startsWith("Waiting for"));
    expect(waits).toHaveLength(1);
    // Aboard while it stands: a stopping train is at the platform at the end
    // of the wait, with a door where they were waiting.
    const t = waits[0].to * 60;
    const here = trainsAt(line, runs, t).find((s) => s.standing);
    expect(here).toBeTruthy();
    expect(platformDoors(line, here!.run)).toContainEqual(waits[0].pos);
    // And off one: a visitor's first walk, or a commuter's walk home, starts
    // from a door of a train standing then.
    const off =
      day.segments.find((s) => s.path && s.label === "Walking home from the station") ??
      day.segments.find((s) => s.path)!;
    const arriving = trainsAt(line, runs, off.from * 60).find((s) => s.standing);
    expect(arriving).toBeTruthy();
    expect(platformDoors(line, arriving!.run)).toContainEqual(off.pos);
  }
});

it("staffs the station: a stationmaster and porters working the platform", () => {
  const plan = town("rail-days");
  const staff = plan.actors.filter((a) => a.id.includes("-railstaff-"));
  expect(staff.map((a) => a.role)).toContain("Stationmaster");
  expect(staff.some((a) => a.role === "Porter")).toBe(true);
  const p = plan.railway!.station!.platform;
  for (const a of staff) {
    const stations = plan.stations.get(a.id)!;
    expect(stations.at(-1)!.activity).toBe("rest");
    // Their work is on the platform or at the station's door.
    expect(stations.slice(0, -1).some((s) => s.pos.x >= p.x && s.pos.x < p.x + p.w && s.pos.y >= p.y && s.pos.y < p.y + p.h)).toBe(true);
  }
});

it.runIf(!!process.env.FULL)("lays the line clear of every building, not through one", () => {
  for (const name of ["Manchester 1888", "London 1880"]) {
    const r = resolveSetting(name);
    if ("error" in r) throw Error(r.error);
    const s = integratedSetting(r.setting);
    for (const seed of ["a", "b", "c", "d"]) {
      const plan = planSettlement(
        { id: "town", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 }, profile: settlementProfile(s) },
        packForSetting(s),
        seed,
        flat,
        [],
      );
      const rail = plan.railway;
      if (!rail) continue;
      const across = (p: { x: number; y: number; w: number; h: number }) =>
        rail.axis === "x"
          ? p.y < rail.level + rail.span && p.y + p.h > rail.level && p.x <= rail.hi && p.x + p.w > rail.lo
          : p.x < rail.level + rail.span && p.x + p.w > rail.level && p.y <= rail.hi && p.y + p.h > rail.lo;
      expect(plan.places.filter(across).map((p) => `${name} ${seed} ${p.sprite}`)).toEqual([]);
    }
  }
});

it.runIf(!!process.env.FULL)("unloads a single open-coast berth into local stock without a ferry or a railway",async()=>{
  const {serviceFreight,freightAt}=await import("../src/world/v3/harbor");
  const pier={x:-20,y:-2,w:24,h:5,root:{x:0,y:0},outward:{x:-1,y:0}};
  const sample=(x:number,y:number)=>({...flat(),water:x>=-20 && x<=2 && Math.abs(y)<=2 ? 1 : x});
  const site=town("single-berth").site;
  const plan=planSettlement(site,pack,"single-berth",sample,[],undefined,undefined,[pier],()=>false);
  const harbor=plan.harbor!;
  expect(harbor.crossing).toBeUndefined();
  expect(harbor.rails).toBeUndefined();
  expect(plan.objects.some(o=>o.passage || o.prop==="ferryTicketBooth")).toBe(false);
  expect(sample(freightAt(harbor,1600).x,freightAt(harbor,1600).y).water).toBeLessThan(0);
  const sling=plan.objects.find(o=>o.id===harbor.manifest)!;
  const store=plan.objects.find(o=>o.id===sling.freight!.store)!;
  const actor=plan.actors.find(a=>a.role==="Grain factor" && a.stockroom===site.id+"-port-wagon")!;
  const buyer=plan.objects.find(o=>o.id===actor.stockroom)!;
  const road={...buyer,inventory:{grain:0}};
  for(const t of [720,1320,1320,3600,4320,4920])serviceFreight(sling,store,buyer,t,road);
  expect([sling.inventory.grain,store.inventory.grain,buyer.inventory.grain,road.inventory.grain]).toEqual([0,0,6,6]);
});

it.runIf(!!process.env.FULL)("works a freight pier and a cross-river ferry on one clock", async () => {
  const {planHarbor, harborRoutine, ferryAt, freightAt, freightLift, serviceFreight}=await import("../src/world/v3/harbor");
  const {itineraryAt}=await import("../src/core/itinerary");
  const plan=town("wharf");
  const piers=[0,-28].map(y=>({x:-20,y:y-2,w:24,h:5,root:{x:0,y},outward:{x:-1,y:0}}));
  const sample=(x:number,y:number)=>({...flat(),water:piers.some(p=>x>=p.x && x<p.x+p.w && y>=p.y && y<p.y+p.h)?1:Math.max(x,-90-x)});
  const railbed=(x:number,y:number)=>x>=12 && x<=16 && y < -18;
  planHarbor(plan,pack,piers,sample,()=>{},railbed,"wharf");
  for (const place of plan.places.filter(p=>p.id.includes("-port-")))
    for (let x=place.x;x<place.x+place.w;x++)
      for (let y=place.y;y<=place.y+place.h;y++) expect(railbed(x,y)).toBe(false);
  const barrow = plan.objects.find(o => o.prop === "lotWheelbarrow")!;
  const dispatch = plan.places.find(p => p.name === "Wharf dispatch office") ?? plan.places.find(p => p.sprite === "worksite-transit-shed")!;
  const dx = dispatch.entrance.x - barrow.pos.x, dy = dispatch.entrance.y - barrow.pos.y;
  expect(barrow.sprite.split("-").at(-1)).toBe(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "west" : "east" : dy < 0 ? "north" : "south");
  const gate=plan.objects.find(o=>o.sprite==="harbor-gate")!;
  expect(gate.kind).toBe("gate");
  expect(plan.solid.has(`${gate.pos.x},${gate.pos.y}`)).toBe(false);
  for (const dx of [-1,1]) expect(plan.solid.has(`${gate.pos.x+dx},${gate.pos.y}`)).toBe(true);
  expect(plan.objects.find(o=>o.prop==="ferryTicketBooth")?.pos.y).toBeLessThan(gate.pos.y);
  expect(plan.objects.some(o=>o.sprite.startsWith("harbor-lorry-"))).toBe(false);
  const later=planSettlement(plan.site,{...pack,setting:{...setting,year:1975}},"later-dock",sample,[],undefined,undefined,piers,railbed);
  const lorry=later.objects.find(o=>o.sprite.startsWith("harbor-lorry-cabover-"))!;
  const {buildingArtCells}=await import("../src/content/graphics/models");
  expect(later.places.flatMap(p=>buildingArtCells(p.sprite,p)).some(p=>
    Math.abs(p.x-lorry.pos.x)<=2 && Math.abs(p.y-lorry.pos.y)<=1)).toBe(false);
  expect(later.harbor?.crossing).toBeUndefined();
  expect(later.objects.some(o=>o.freight?.local)).toBe(true);
  const h=plan.harbor!;
  expect(h).toBeDefined();
  expect(sample(h.crossing!.farGate.x,h.crossing!.farGate.y).water).toBeGreaterThanOrEqual(0);
  expect(ferryAt(h.crossing!,600)).toMatchObject({...h.crossing!.far,moving:false});
  expect(ferryAt(h.crossing!,1200)).toMatchObject({...h.crossing!.ferry,moving:false});
  const routine=harborRoutine(h,4);
  for(let t=270;t<600;t+=30){
    const ship=ferryAt(h.crossing!,t),person=itineraryAt(routine,t);
    expect(Math.abs(ship.x-person.x)).toBeLessThan(8.75);
    expect(Math.abs(ship.y-person.y)).toBeLessThan(1);
  }
  for(let t=0;t<3600;t+=15){
    const ship=freightAt(h,t);
    expect(sample(ship.x,ship.y).water).toBeLessThan(0);
  }
  const sling=plan.objects.find(o=>o.freight)!,store=plan.objects.find(o=>o.id===sling.freight!.store)!;
  const wagon=plan.objects.find(o=>o.id.endsWith("-port-wagon"))!;
  for (let i=0;i<6;i++) {
    const before=i*120+87, release=before+1;
    expect(freightLift(before)).toMatchObject({index:i,attached:true,landed:i});
    expect(freightLift(release)).toMatchObject({attached:false,landed:i+1,height:0});
    serviceFreight(sling,store,wagon,before);
    expect(store.inventory.grain).toBe(i);
    serviceFreight(sling,store,wagon,release);
    expect(store.inventory.grain).toBe(i+1);
  }
  expect(freightLift(3599)).toMatchObject({active:false,landed:6});
  for(const clock of [721,721]){
    serviceFreight(sling,store,wagon,clock);
    expect((sling.inventory.grain??0)+(store.inventory.grain??0)).toBe(6);
  }
  serviceFreight(sling,store,wagon,1400);
  expect(wagon.inventory.grain).toBe(6);expect(store.inventory.grain).toBe(0);
  expect(wagon.sprite).toBe("harbor-freight-truck-laden");
  serviceFreight(sling,store,wagon,1801);
  expect(wagon.inventory.grain).toBe(0);
  expect(wagon.sprite).toBe("harbor-freight-truck");
});

it("operates the passenger gate and buys one ticket per paid keypress", async () => {
  const {createSession,Runtime}=await import("../src/runtime/session");
  const e=createSession("roman","ticket-window"), p=e.state.player;
  p.direction=0;
  const at={...p.pos,y:p.pos.y-1};
  const gate={id:"passenger-gate",kind:"gate" as const,name:"Passenger gate",pos:at,sprite:"harbor-gate",open:false,inventory:{}};
  const booth={id:"booth",kind:"monument" as const,name:"Ticket booth",pos:{...p.pos,x:p.pos.x+1},sprite:"harbor-ticket-office",prop:"ferryTicketBooth",inventory:{}};
  const far={...p.pos,y:p.pos.y+2};
  const outward={...gate,id:"departures",kind:"monument" as const,passage:{destination:far,back:false}};
  const back={...outward,id:"return",pos:far,passage:{destination:at,back:true}};
  e.state.objects.push(gate,booth,outward,back);
  const cross={type:"interact" as const,target:outward.id,action:"passage" as const};
  expect(e.validate(cross)).toMatch(/ticket/i);
  const runtime=new Runtime(e,{cacheTerrain:false});
  try {
    expect(runtime.pressSwing()?.command?.action).toBe("open");
    expect(gate.open).toBe(true);
    expect(runtime.pressSwing()?.command?.action).toBe("close");
    expect(gate.open).toBe(false);
    p.direction=1;
    p.inventory.coin=1;
    const position={...p.pos};
    expect(runtime.pressSwing()?.command?.action).toBe("attend");
    expect(p.inventory["ferry-ticket"]).toBe(1);
    expect(p.inventory.coin).toBe(0);
    runtime.pressSwing();
    expect(p.inventory["ferry-ticket"]).toBe(1);
    expect(p.pos).toEqual(position);
    expect(runtime.command(cross)?.status).toBe("completed");
    expect(p.inventory["ferry-ticket"]).toBe(0);
    expect(p.pos).toEqual(far);
    expect(runtime.command({...cross,target:back.id})?.status).toBe("completed");
    expect(p.pos).toEqual(at);
    expect(e.validate(cross)).toMatch(/ticket/i);
  } finally {
    runtime.dispose();
  }
});

it("steers an unattended truck through eight headings and parks it outside the cab", async () => {
  const {createSession,Runtime}=await import("../src/runtime/session");
  const {truckOffset}=await import("../src/world/v3/conveyances");
  const e=createSession("roman","truck-controls"), p=e.state.player;
  e.world.blocked=(x)=>x>=110;
  e.world.terrain=(_x,y)=>y<94 ? "water" : "paving";
  const truck={id:"truck",name:"Delivery truck",kind:"monument" as const,pos:{x:100,y:100,space:"outside"},
    motor:{facing:6,long:true},sprite:"harbor-lorry-bonnet-1-2-6",inventory:{grain:3}};
  e.state.objects.push(truck);
  p.pos={...truckOffset(truck.pos,6,2,2),space:"outside"};
  const runtime=new Runtime(e,{cacheTerrain:false});
  try {
    expect(runtime.pressSwing()?.command?.action).toBe("drive-vehicle");
    expect(p.drivingVehicle).toBe(truck.id);
    for(const [f,[dx,dy]] of [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]].entries()) {
      expect(runtime.move(dx,dy)?.status).toBe("completed");
      expect(truck.motor.facing).toBe(f);
      expect(truck.sprite.endsWith("-"+f)).toBe(true);
      expect(p.pos).toEqual(truck.pos);
    }
    e.world.canCross=(_from,to)=>to.y>=94;
    for(let i=0;i<10;i++)runtime.move(0,-1);
    expect(runtime.move(0,-1)?.status).toBe("rejected");
    for(let i=0;i<4;i++)runtime.move(0,1);
    for(let i=0;i<10;i++)runtime.move(1,0);
    expect(truck.pos.x).toBe(106);
    expect(runtime.move(1,0)?.status).toBe("rejected");
    expect(runtime.pressSwing()?.command?.action).toBe("leave-vehicle");
    expect(p.drivingVehicle).toBeUndefined();
    expect(p.pos).not.toEqual(truck.pos);
    expect(truck.inventory.grain).toBe(3);
    expect(e.blocked(truck.pos.x,truck.pos.y,"outside")).toBe(true);
  } finally {runtime.dispose();}
});

it.runIf(!!process.env.FULL)("delivers a Hudson cargo through the furnished waterfront to the freight wagon", async () => {
  const { prepareConnectedStart } = await import("../src/runtime/map-travel");
  const seed = "hudson-docks", resolved = resolveSetting("Dockworker in New York 1930", seed);
  if ("error" in resolved) throw Error(resolved.error);
  const engine = await prepareConnectedStart(resolved.setting, seed);
  const port = engine.world.harbor!()!;
  const sling = engine.state.objects.find(o => o.id === port.manifest)!;
  const store = engine.state.objects.find(o => o.id === sling.freight!.store)!;
  const wagon = engine.state.objects.find(o => o.id.endsWith("-port-wagon"))!;
  expect(wagon.sprite).toBe("harbor-freight-truck");
  const hour = Math.floor(engine.state.clock / 3600) * 3600;
  engine.state.clock = hour + 87;
  engine.advance(1);
  expect([sling.inventory.grain, store.inventory.grain]).toEqual([5, 1]);
  engine.state.clock = hour + 1319;
  engine.advance(1);
  expect([sling.inventory.grain, store.inventory.grain, wagon.inventory.grain]).toEqual([0, 0, 6]);
  const {vehicleSchedule,deliveryAt,truckOffset}=await import("../src/world/v3/conveyances");
  const truck=engine.state.objects.find(o=>o.motor)!, v=engine.world.vehicle!(truck.id)!;
  const job=v.delivery!, driver=engine.state.actors.find(a=>a.id===v.crew[0])!;
  const stock=engine.state.objects.find(o=>o.id===job.store)!, recipient=engine.state.objects.find(o=>o.id===job.customer)!;
  const {drive,cycle}=vehicleSchedule(v,0);
  const tick=(phase:number)=>{
    engine.state.clock=Math.ceil(cycle*Math.ceil((hour+v.phase*cycle-phase)/cycle)+phase-v.phase*cycle);
    engine.advance(1);
  };
  tick(2*drive+v.waits[0]+job.tails[0]*2+55);
  const loaded=truck.inventory.grain!;
  expect(loaded).toBeGreaterThan(0);
  const balance=stock.inventory.grain;
  engine.advance(1);
  expect(stock.inventory.grain).toBe(balance);
  tick(drive/2);
  expect(driver.pos.space).toBe("cab:"+truck.id);
  const cab=truckOffset(truck.pos,truck.motor!.facing,2,2);
  engine.state.player.pos={...cab,space:"outside"};
  expect(engine.vehicleCab(truck)).toBe(false);
  tick(drive+job.tails[1]*2+30);
  expect(driver.activity).toBe("Unloading the truck");
  expect(truck.inventory.grain! + (recipient.inventory.grain ?? 0)).toBe(loaded);
  tick(drive+job.tails[1]*2+55);
  expect(recipient.inventory.grain).toBe(loaded);
  expect(truck.inventory.grain).toBe(0);
  tick(drive+550);
  expect(driver.pos.space).toBe(job.place);
  expect(deliveryAt(v,engine.state.clock+3000).inOffice).toBe(true);
  expect(driver.origin?.livelihood).toBe("lorry-driver");
  engine.state.player.pos={...job.walks[1][0],space:"outside"};
  const {Runtime}=await import("../src/runtime/session");
  const runtime=new Runtime(engine,{cacheTerrain:false});
  try {
    runtime.pressSwing();
    expect(engine.state.player.drivingVehicle).toBe(truck.id);
    const step=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>!engine.validate({type:"move",dx,dy}));
    expect(step).toBeDefined();
    expect(runtime.move(step![0],step![1])?.status).toBe("completed");
    runtime.pressSwing();
    expect(engine.state.player.drivingVehicle).toBeUndefined();
    const parked={...truck.pos};
    engine.advance(6);
    expect(truck.pos).toEqual(parked);
  } finally {runtime.dispose();}
});

it.each(["cloth","grain"] as const)("transfers the same %s through vessel, lighter, landing and store",async cargo=>{
  const {anchorageAt,planAnchorage,serviceAnchorage}=await import("../src/world/v3/harbor");
  const {launchAt,shoreDirections}=await import("../src/world/v3/shoreline");
  const water=(x:number,_y:number)=>({...flat(),kind:"sea" as const,water:40-x});
  const slip=launchAt({x:20,y:0},shoreDirections[1],water,()=>false,{width:5,dryLength:14,reach:36,waterLength:8})!;
  const plan={site:{id:"port"},solid:new Set<string>(),traffic:new Set<string>()} as Parameters<typeof planAnchorage>[0];
  const a=planAnchorage(plan,slip,{x:22,y:12},water,100,cargo)!;
  const headings=new Set<number>();
  for(let t=0;t<3600;t+=10){
    const {merchant:merchant,lighter}=anchorageAt(a,t);
    expect(water(merchant.x,merchant.y).water).toBeLessThan(-6);
    expect(water(lighter.x,lighter.y).water).toBeLessThan(-2);
    headings.add(merchant.heading);
  }
  expect(headings.size).toBe(cargo==="cloth" ? 8 : 1);
  expect(planAnchorage(plan,slip,{x:22,y:12},(x,y)=>({...water(x,y),water:x>46 ? 1 : 40-x}),100,cargo)).toBeUndefined();
  const object=(id:string):import("../src/core/types").WorldObject=>({id,kind:"monument",name:id,sprite:id,pos:{x:0,y:0,space:"outside"},inventory:{}});
  const pile=object("landing"),store=object("store"),merchant=object("merchant"),lighter=object("lighter");
  pile.lighterage={cargo,site:"port",store:store.id,porter:"porter",lift:-1};
  for(const [o,form] of [[merchant,"merchant"],[lighter,"lighter"]] as const)o.vessel={form,site:"port",skipper:"pilot",finish:0,heading:0};
  pile.pos={...a.landing,space:"outside"};store.pos={...a.store,space:"outside"};
  const porter={pos:pile.pos};
  const tick=(t:number)=>{
    const ships=anchorageAt(a,t);
    for(const o of [merchant,lighter])Object.assign(o.pos,ships[o.vessel!.form]);
    serviceAnchorage(pile,store,merchant,lighter,t,porter);
    return [merchant,lighter,pile,store].map(o=>o.inventory[cargo]??0);
  };
  const load=cargo==="grain" ? 72 : 3, remaining=load-3;
  expect(tick(1)).toEqual([load,0,0,0]);
  expect(tick(1290)).toEqual([remaining,3,0,0]);
  expect(tick(1291)).toEqual([remaining,3,0,0]);
  lighter.vessel!.manual=true;
  expect(tick(1680)).toEqual([remaining,3,0,0]);
  lighter.vessel!.manual=false;
  expect(tick(1686)).toEqual([remaining,0,3,0]);
  expect(tick(1800)).toEqual([remaining,0,2,0]);
  expect(tick(2159)).toEqual([remaining,0,2,0]);
  porter.pos=store.pos;
  expect(tick(2160)).toEqual([remaining,0,2,1]);
  expect(tick(2166)).toEqual([remaining,0,2,1]);
  expect(tick(3601)).toEqual([cargo==="grain" ? remaining : load,0,2,1]);
});

it.runIf(!!process.env.FULL)("walks a landed grain sack to the Amsterdam hoist and pays the porter once",async()=>{
  const {prepareConnectedStart}=await import("../src/runtime/map-travel");
  const seed="sail-1700", resolved=resolveSetting("A porter in Amsterdam 1700",seed);
  if("error" in resolved)throw Error(resolved.error);
  const e=await prepareConnectedStart(resolved.setting,seed), p=e.state.player;
  const a=e.world.anchorage!()!, pile=e.state.objects.find(o=>o.lighterage?.site===a.site)!;
  const store=e.state.objects.find(o=>o.id===pile.lighterage!.store)!;
  const ship=e.state.objects.find(o=>o.vessel?.form==="merchant" && o.vessel.site===a.site)!;
  expect(a.cargo).toBe("grain");
  const {buildingArtCells}=await import("../src/content/graphics/models");
  expect(e.world.places.filter(b=>b.y>a.store.y && b.y<a.store.y+20).some(b=>
    buildingArtCells(b.sprite,b).some(c=>c.x===a.store.x && c.y===a.store.y))).toBe(false);
  expect(p.pos).toMatchObject(a.landing);
  expect(ship.sprite).toContain("fluyt");
  expect(Math.abs(p.pos.x-ship.pos.x)).toBeLessThanOrEqual(11);
  expect(ship.pos.y-p.pos.y).toBeGreaterThanOrEqual(-5);
  expect(ship.pos.y-p.pos.y).toBeLessThanOrEqual(10);
  const coins=p.inventory.coin??0, landed=pile.inventory.grain!, stored=store.inventory.grain??0;
  const work=()=>{
    const next=e.workHere()!.command;
    expect(e.validate(next)).toBeFalsy();
    e.execute(next);
  };
  expect(e.workHere()?.label).toMatch(/grain sack/);
  work();
  expect(p.deliveryLoad).toBe(store.id);
  expect(pile.inventory.grain).toBe(landed-1);
  const route=e.findRoute(p.pos,a.porterPath.at(-2)!);
  expect(route.status).toBe("found");
  for(const tile of route.path){
    if(e.workHere())break;
    const step={type:"move" as const,dx:tile.x-p.pos.x,dy:tile.y-p.pos.y};
    expect(e.validate(step)).toBeFalsy();
    e.execute(step);
  }
  expect(e.workHere()?.label).toMatch(/hoist/);
  work();
  expect(p.deliveryLoad).toBeUndefined();
  expect(store.inventory.grain).toBe(stored+1);
  expect(p.inventory.coin).toBe(coins+1);
  expect(e.state.economy?.work?.done).toBe(true);
  expect(e.validate({type:"interact",target:store.id,action:"unload"})).toBeTruthy();
  const beurs=e.world.places.find(b=>b.claim==="civic-amsterdam-beurs")!;
  const street=e.findRoute(p.pos,beurs.entrance);
  expect(street.status).toBe("found");
  for(const tile of street.path){
    if(Math.hypot(p.pos.x-beurs.entrance.x,p.pos.y-beurs.entrance.y)<=1.1)break;
    const step={type:"move" as const,dx:tile.x-p.pos.x,dy:tile.y-p.pos.y};
    expect(e.validate(step)).toBeFalsy();e.execute(step);
  }
  const enter={type:"interact",target:beurs.id,action:"enter"} as const;
  expect(e.validate(enter)).toBeFalsy();e.execute(enter);
  expect(e.interiorOf(beurs.id)?.institution).toBe("exchange");
  expect(e.exchangeFloor()?.people.map(a=>a?.role)).toEqual(["Grain broker","Spice broker","Share broker","Bill discounter","Merchant lender"]);
  const hire={type:"exchange",action:"hire",desk:0,quantity:1,call:Math.floor(e.state.clock/300)} as const;
  expect(e.validate(hire)).toBeFalsy();e.execute(hire);
  const leave={type:"interact",target:beurs.id+"-exit",action:"exit"} as const;
  expect(e.validate(leave)).toBeFalsy();e.execute(leave);
  expect(p.pos.space).toBe("outside");expect(p.exchanges?.[beurs.id].porter).toBe(true);
  expect(e.validate(hire)).toMatch(/exchange/);
  for(const counter of e.state.objects.filter(o=>o.shopSupply)){
    const place=e.world.place(counter.id.replace(/-counter$/,""))!;
    expect(e.interiorOf(place.id)?.rooms[0].label).toBe(counter.shopSupply!.item==="bread" ? "Bakehouse" : "Shop");
    expect(e.state.actors.some(a=>a.stockroom===counter.id)).toBe(true);
  }
});

it.runIf(!!process.env.FULL).each([false,true])("transfers three booked loads through the crane, chassis and dispatch stock once (steel %s)", async steel=>{
  const {planHarbor,serviceFreight,containerMove}=await import("../src/world/v3/harbor");
  const plan=town("container-call");
  planHarbor(plan,pack,[],flat,()=>{},()=>false,"container-call",{x:0,y:0,name:"Test berth",automated:!steel,steel});
  const stock=plan.objects.find(o=>o.id===plan.terminal!.store)!;
  const desk=plan.objects.find(o=>o.freight?.boxes)!;
  const ship=plan.objects.find(o=>o.terminalVehicle==="feeder")!,carrier=plan.objects.find(o=>o.terminalVehicle==="carrier")!;
  const good=steel ? "steel-coil" : "grain";
  const road={...stock,inventory:{grain:0,"steel-coil":0}};
  for(const [clock,expected] of [
    [31,[9,0,0,0,0]],[32,[6,3,0,0,0]],[98,[6,0,3,0,0]],[196,[6,0,0,3,0]],
    [700,[0,0,0,9,0]],[1320,[0,0,0,0,9]],[2160,[9,0,0,0,9]],[3600,[9,0,0,0,9]],
  ] as const){
    for(let i=0;i<2;i++)serviceFreight(desk,stock,carrier,clock,road,ship);
    expect([ship.inventory[good],desk.freight!.boxes!.hook,carrier.inventory[good],stock.inventory[good],road.inventory[good]]).toEqual(expected.map(n=>steel ? n/3 : n));
  }
  const route=Array.from({length:360},(_,i)=>containerMove(i*10).ship);
  expect(new Set(route.map(p=>p.heading)).size).toBe(8);
  expect(route.every(p=>p.y<=0)).toBe(true);
});

it("kills whoever is on the line when a train runs over it, and no one beside it", async () => {
  const {createSession}=await import("../src/runtime/session");
  const e=createSession("roman","train-hit"), p=e.state.player;
  const line: Railway = { axis: "x", level: p.pos.y - 1, lo: p.pos.x - 200, hi: p.pos.x + 200, span: 4 };
  const runs = timetable("train-hit", "town", setting, line);
  const run = runs.find((r) => r.track === 0)!;
  Object.assign(e.world, { planAt: () => ({ site: { id: "town" }, railway: line }) });
  Object.assign(e.world.pack, { setting });
  e.state.manifest.seed = "train-hit";
  // Through the cell well before the train comes, beside the line as it passes.
  const day = Math.ceil(e.state.clock / DAY) * DAY;
  const passes = (at: Point) => [...Array(240).keys()].some((i) => trainOver(line, [run], day + run.at - 1200 + i * 10, day + run.at - 1190 + i * 10, at));
  expect(passes({ x: p.pos.x, y: line.level })).toBe(true);
  expect(passes({ x: p.pos.x, y: line.level + 4 })).toBe(false);
  p.pos = { ...p.pos, y: line.level };
  e.advance(day + run.at + run.dwell + 1200 - e.state.clock);
  expect(p.dead).toBe("being hit by a train");
});

it("selects procedural global port profiles across eras, supports N/S piers, and lands regional cargoes", async () => {
  const { portProfileFor, portQuay } = await import("../src/content/settlements/waterfronts");
  const { serviceFreight, freightAt, harborRoutine, serviceAnchorage } = await import("../src/world/v3/harbor");
  const { items } = await import("../src/content/packs");

  const cases: [string, string, string, "stone" | "timber" | "modern"][] = [
    ["A merchant in Alexandria, 100 BCE", "ancient-med-nile", "grain", "stone"],
    ["A merchant in Athens, 400 BCE", "ancient-med-nile", "wine", "stone"],
    ["A merchant in Venice, 1520", "medieval-euro", "pepper", "stone"],
    ["A merchant in Guangzhou, 1650", "east-asian-junk", "silk", "stone"],
    ["A merchant in Osaka, 1750", "east-asian-junk", "grain", "timber"],
    ["A merchant in Aden, 1550", "indian-ocean-dhow", "coffee", "stone"],
    ["A merchant in Havana, 1750", "atlantic-sail", "pipe-tobacco", "stone"],
    ["A merchant in Boston, 1750", "atlantic-sail", "wood", "timber"],
    ["A merchant in Lisbon, 1650", "atlantic-sail", "wine", "stone"],
    ["A dockworker in Marseille, 1920", "industrial-steam", "wine", "modern"],
    ["A dockworker in Yokohama, 1925", "industrial-steam", "tea", "modern"],
    ["A dockworker in Santos, 1925", "industrial-steam", "coffee", "modern"],
    ["A dockworker in New York, 1910", "industrial-steam", "grain", "modern"],
  ];
  for (const [prompt, family, cargo, bulkhead] of cases) {
    const r = resolveSetting(prompt, "port-global");
    if ("error" in r) throw Error(`${prompt}: ${r.error}`);
    const s = { ...integratedSetting(r.setting), water: r.setting.water === "none" ? "coast-s" as const : r.setting.water, settlement: "port" as const };
    const p = portProfileFor(s, s.placeId);
    expect(p, prompt).toBeDefined();
    expect(p!.family, prompt).toBe(family);
    expect(p!.cargo, prompt).toBe(cargo);
    expect(p!.bulkhead, prompt).toBe(bulkhead);
    if (cargo !== "cloth") expect(items[cargo], `${prompt} cargo ${cargo}`).toBeDefined();
    if (p!.secondaryGood) expect(items[p!.secondaryGood], `${prompt} secondary ${p!.secondaryGood}`).toBeDefined();
    expect(portQuay(s, s.placeId)).toBeDefined();
  }
  // Rural villages, camps and inland towns do not become commercial ports.
  const rural = resolveSetting("A farmer in Umbria, 1500", "port-rural");
  if ("error" in rural) throw Error(rural.error);
  expect(portProfileFor({ ...rural.setting, settlement: "village" })).toBeUndefined();
  expect(portQuay({ ...rural.setting, settlement: "village" })).toBeUndefined();

  // North/south-facing coastal pier (axis: "y") with non-grain regional cargo (Marseille 1920 wine).
  const marsRes = resolveSetting("A dockworker in Marseille, 1920", "ns-pier");
  if ("error" in marsRes) throw Error(marsRes.error);
  const marsSet = { ...integratedSetting(marsRes.setting), settlement: "port" as const, water: "coast-s" as const };
  const marsPack = packForSetting(marsSet);
  const nsPier = { x: -2, y: -3, w: 5, h: 24, root: { x: 0, y: 0 }, outward: { x: 0, y: 1 } };
  const nsSample = (x: number, y: number) => ({
    ...flat(),
    water: x >= -2 && x <= 2 && y >= -3 && y <= 20 ? 1 : -y,
  });
  const nsSite = { id: "mars", cx: 0, cy: 0, home: true, center: { x: 0, y: -30 }, profile: settlementProfile(marsSet) };
  const nsPlan = planSettlement(nsSite, marsPack, "ns-pier", nsSample, [], undefined, undefined, [nsPier], () => false);
  const nsHarbor = nsPlan.harbor!;
  expect(nsHarbor).toBeDefined();
  expect(nsHarbor.axis).toBe("y");
  expect(nsHarbor.cargoGood).toBe("wine");
  for (let t = 0; t < 3600; t += 60) {
    const ship = freightAt(nsHarbor, t);
    expect(nsSample(ship.x, ship.y).water).toBeLessThan(0);
  }
  const nsRoutine = harborRoutine(nsHarbor, 0);
  expect(nsRoutine.segments.some((seg) => seg.carry === "wine")).toBe(true);
  const nsSling = nsPlan.objects.find((o) => o.id === nsHarbor.manifest)!;
  const nsStore = nsPlan.objects.find((o) => o.id === nsSling.freight!.store)!;
  const nsBuyer = nsPlan.objects.find((o) => o.id === nsSite.id + "-port-wagon")!;
  const nsRoad = { ...nsBuyer, inventory: { wine: 0 } };
  for (const t of [720, 1320, 1320, 3600, 4320, 4920]) serviceFreight(nsSling, nsStore, nsBuyer, t, nsRoad);
  expect([nsSling.inventory.wine, nsStore.inventory.wine, nsBuyer.inventory.wine, nsRoad.inventory.wine]).toEqual([0, 0, 6, 6]);

  // Procedural pre-industrial sailing port (Guangzhou 1650 silk & porcelain) outside the legacy 9-city list.
  const gzRes = resolveSetting("A merchant in Guangzhou, 1650", "gz-port");
  if ("error" in gzRes) throw Error(gzRes.error);
  const gzSet = { ...integratedSetting(gzRes.setting), settlement: "port" as const, water: "coast-s" as const };
  const gzPack = packForSetting(gzSet);
  const gzSample = (_x: number, y: number) => ({ ...flat(), water: 44 - y });
  const gzSite = { id: "gz", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 }, profile: settlementProfile(gzSet) };
  const gzPlan = planSettlement(gzSite, gzPack, "gz-port", gzSample, []);
  expect(gzPlan.anchorage).toBeDefined();
  expect(gzPlan.anchorage!.cargo).toBe("silk");
  expect(gzPlan.places.some((p) => p.claim === "port-warehouse")).toBe(true);
  expect(gzPlan.objects.some((o) => o.shopSupply && (o.shopSupply.item === "porcelain-bowl" || o.shopSupply.item === "tea"))).toBe(true);
  const gzPile = gzPlan.objects.find((o) => o.lighterage?.site === gzSite.id)!;
  const gzStore = gzPlan.objects.find((o) => o.id === gzPile.lighterage!.store)!;
  const gzMerchant = gzPlan.objects.find((o) => o.id === gzSite.id + "-merchant")!;
  expect(gzMerchant.sprite.startsWith("harbor-junk-")).toBe(true);
  const gzLighter = gzPlan.objects.find((o) => o.id === gzSite.id + "-lighter")!;
  const gzPorter = gzPlan.actors.find((a) => a.id === gzPile.lighterage!.porter)!;
  gzLighter.pos = { ...gzMerchant.pos };
  serviceAnchorage(gzPile, gzStore, gzMerchant, gzLighter, 1300, gzPorter);
  expect(gzLighter.inventory.silk).toBeGreaterThan(0);
});

it("bakes regional hulls & landmarks, places customs quarters with port sentries, expands shipyards, and runs sea passage manifests", async () => {
  const fs = await import("node:fs");
  const harborAtlas = JSON.parse(fs.readFileSync("public/packs/harbor.json", "utf8")) as { frames: Record<string, unknown> };
  for (const key of [
    "harbor-junk-0-2", "harbor-junk-rig-2", "harbor-junk-rig-furled-2",
    "harbor-roundship-0-2", "harbor-roundship-rig-2", "harbor-roundship-rig-furled-2",
    "harbor-carrack-0-2", "harbor-carrack-rig-2", "harbor-carrack-rig-furled-2",
    "harbor-tug-2", "harbor-treadwheel-crane",
    "harbor-beacon-ancient", "harbor-lighthouse-stone", "harbor-lighthouse-modern",
  ]) expect(harborAtlas.frames[key], `harbor frame ${key}`).toBeDefined();

  const { portCustomsFor, seaRoutesFrom } = await import("../src/content/settlements/waterfronts");
  const { harborVenueFor, fairById } = await import("../src/content/fairs");
  const { govSecurityFor } = await import("../src/content/settlements/government");
  const { worksitesFor } = await import("../src/content/settlements/worksites");

  // All 7 maritime families produce walk-in 6-room Customs & Dockyard complexes with guarded bonded vaults.
  for (const fam of ["ancient-med-nile", "medieval-euro", "indian-ocean-dhow", "east-asian-junk", "atlantic-sail", "industrial-steam", "modern-port"] as const) {
    const complex = harborVenueFor(fam, "harbor-test");
    expect(fairById(complex.id)?.harbor).toBe(fam);
    expect(complex.areas.length).toBe(6);
    expect(complex.areas.some((a) => a.id === "bonded-vault" && a.palace?.room === "store")).toBe(true);
  }

  // Global boatyard/shipyard coverage across antiquity, Mediterranean, East Asia, Indian Ocean, Atlantic & industrial eras.
  for (const [prompt, expectedYard] of [
    ["A merchant in Alexandria, 100 BCE", "ancient-med-shipyard"],
    ["A merchant in Venice, 1520", "mediterranean-arsenal"],
    ["A merchant in Nagasaki, 1640", "junk-yard"],
    ["A merchant in Kilwa, 1400", "dhow-yard"],
    ["A merchant in Havana, 1760", "atlantic-naval-dockyard"],
    ["A dockworker in Marseille, 1920", "industrial-steel-shipyard"],
  ] as const) {
    const r = resolveSetting(prompt, "yard-check");
    if ("error" in r) throw Error(r.error);
    const yards = worksitesFor(r.setting).filter((w) => w.kind === "boatyard");
    expect(yards.some((w) => w.id === expectedYard), `${prompt} -> ${yards.map((w) => w.id)}`).toBe(true);
  }

  // Venice 1520 sailing port: carrack hull, treadwheel crane, customs house with walk-in venueRoom,
  // Dogana port sentries, ship chandler, sailors' tavern, and interactive sea-passage manifest board.
  const venRes = resolveSetting("A merchant in Venice, 1520", "ven-phase3");
  if ("error" in venRes) throw Error(venRes.error);
  const venSet = { ...integratedSetting(venRes.setting), settlement: "port" as const, water: "coast-s" as const };
  const venPack = packForSetting(venSet);
  const venSample = (_x: number, y: number) => ({ ...flat(), water: 44 - y });
  const venSite = { id: "ven", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 }, profile: settlementProfile(venSet) };
  const venPlan = planSettlement(venSite, venPack, "ven-phase3", venSample, []);
  const venShip = venPlan.objects.find((o) => o.id === "ven-merchant")!;
  expect(venShip.sprite.startsWith("harbor-carrack-")).toBe(true);
  expect(venPlan.objects.some((o) => o.sprite === "harbor-treadwheel-crane")).toBe(true);
  expect(venPlan.objects.some((o) => o.sprite === "harbor-lighthouse-stone")).toBe(true);
  const customs = venPlan.places.find((p) => p.claim === "harbor-customs-medieval-euro");
  expect(customs?.venueRoom?.venue).toMatch(/^harbor-medieval-euro-/);
  expect(venPlan.actors.some((a) => a.post?.precinct?.kind === "customs")).toBe(true);
  expect(govSecurityFor(venSet, undefined, "customs").guardTitle).toBe("Dogana Watchman");
  expect(portCustomsFor(venSet, "medieval-euro").customsName).toContain("Dogana");
  expect(venPlan.places.some((p) => p.id.endsWith("-ship-chandler"))).toBe(true);
  expect(venPlan.places.some((p) => p.id.endsWith("-sailors-tavern"))).toBe(true);
  expect(venPlan.objects.some((o) => o.seaPassage?.family === "medieval-euro")).toBe(true);
  expect(seaRoutesFrom(venSet).length).toBeGreaterThanOrEqual(2);

  // Narrow river port (Guangzhou 1650 on a 12-cell river channel) lands its silk junk via compact river berth.
  const rivRes = resolveSetting("A merchant in Guangzhou, 1650", "gz-river");
  if ("error" in rivRes) throw Error(rivRes.error);
  const rivSet = { ...integratedSetting(rivRes.setting), settlement: "port" as const, water: "river-ew" as const };
  const rivPack = packForSetting(rivSet);
  const rivSample = (_x: number, y: number) => ({
    ...flat(),
    kind: "river" as const,
    water: y < 34 ? 34 - y : y > 46 ? y - 46 : -Math.min(y - 34, 46 - y),
  });
  const rivSite = { id: "gzr", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 }, profile: settlementProfile(rivSet) };
  const rivPlan = planSettlement(rivSite, rivPack, "gz-river", rivSample, []);
  expect(rivPlan.anchorage).toBeDefined();
  expect(rivPlan.objects.find((o) => o.id === "gzr-merchant")?.sprite.startsWith("harbor-junk-")).toBe(true);
});

it.runIf(!!process.env.FULL)("books direct sea passages from quay manifest boards and embarks onto period ship decks", async () => {
  const { createSettingSession } = await import("../src/runtime/session");
  const { seaRoutesFrom } = await import("../src/content/settlements/waterfronts");
  const { hullFor } = await import("../src/content/ships");
  const { CARDS } = await import("../src/content/cards");

  // All maritime workday slots resolve to real cards.
  for (const slot of ["harbor-quay", "harbor-rigging", "harbor-watch"]) {
    expect(CARDS.some((c) => c.slot === slot), slot).toBe(true);
  }
  // Period hulls exist for ancient, Renaissance, East Asian, and modern ports.
  expect(hullFor({ lon: 29.9, lat: 31.2, year: -100 }, "alex")?.id).toBe("roundship");
  expect(hullFor({ lon: 12.3, lat: 45.4, year: 1520 }, "ven")?.id).toBe("carrack");
  expect(hullFor({ lon: 129.9, lat: 32.7, year: 1640 }, "nag")?.id).toBe("junk");
  expect(hullFor({ lon: -82.3, lat: 23.1, year: 1920 }, "hav")?.id).toBe("steamer");

  // Inspecting a seaPassage board lists posted outward routes and booking deducts fare + queues voyage.
  const res = resolveSetting("A merchant in Venice, 1520", "ven-voyage");
  if ("error" in res) throw Error(res.error);
  const e = createSettingSession(res.setting, "ven-voyage");
  const routes = seaRoutesFrom(res.setting, 3);
  expect(routes.length).toBeGreaterThanOrEqual(2);
  const board: import("../src/core/types").WorldObject = {
    id: "test-sea-board",
    kind: "monument",
    name: "Venice · Sailings & Manifest Board",
    sprite: "harbor-yard-sign",
    pos: { x: e.state.player.pos.x + 1, y: e.state.player.pos.y, space: "outside" },
    inventory: {},
    seaPassage: { portName: "Venice", family: "medieval-euro", cargoLabel: "silk" },
  };
  e.state.objects.push(board);
  e.state.player.inventory.coin = 25;
  const inspected = e.inspect(board.id)!;
  const sailAff = inspected.affordances.find((a) => a.label.startsWith(`Sail to ${routes[0].name}`));
  expect(sailAff?.enabled).toBe(true);
  e.execute(sailAff!.command);
  expect(e.pendingSeaVoyage?.placeId).toBe(routes[0].placeId);
  expect(e.state.player.inventory.coin).toBe(25 - routes[0].fare);

  // Embarking places the player on a live rolling ship deck with destination & quay shore.
  const shore = { x: e.state.player.pos.x, y: e.state.player.pos.y };
  expect(e.embarkVoyage(routes[0].days, shore, routes[0].name)).toBe(true);
  expect(e.state.voyage?.destination).toBe(routes[0].name);
  expect(e.state.player.pos.space).toBe("ship:voyage:0");
  expect(e.shipLook()?.hull.id).toBe("carrack");
  // A ship out of Venice is Venetian wherever it is bound.
  const home = { lon: res.setting.lon, lat: res.setting.lat };
  for (const r of routes) {
    const out = createSettingSession(res.setting, "ven-voyage");
    out.embarkVoyage(r.days, shore, r.name, home);
    expect(out.shipLook()?.nation, r.name).toBe("venetian");
  }
});
