import { propDefs, propVisualCells, spriteVisualCells } from "../../content/props/catalog";
import { route } from "../../core/routing";
import { propSprite } from "../../content/props/place";
import { random } from "../../core/random";
import type { Pack, Place, Point, Terrain } from "../../core/types";
import { paintedDoor } from "../../core/doors";
import { buildingModel, buildingArtCells } from "../../content/graphics/models";
import { worksitesFor, type WorksiteProfile } from "../../content/settlements/worksites";
import { establishmentName } from "../../content/settlements/inn-names";
import type { Rect, SettlementPlan } from "./types";
import type { Sample } from "./roads";
import { installAnchorage, planAnchorage } from "./harbor";
import { launchAt, shoreDirections, type Launch } from "./shoreline";
import { fishingWaterfront, portProfileFor, sailingPort } from "../../content/settlements/waterfronts";
import { industrialized, motorized } from "../../content/settlements/modernity";
import { infillStone, streetPalette } from "../../content/settlements/streets/palettes";

const CRAFT_STATION: Partial<Record<WorksiteProfile["kind"], { sprite: string; name: string; description: string }>> = {
  dyehouse: { sprite: "worksite-dye-racks", name: "Dyeing racks and vats", description: "Freshly dyed cloth hung to dry above simmering dye vats and yarn baskets." },
  fullery: { sprite: "worksite-dye-racks", name: "Cloth-drying frame", description: "Timber drying rails hung with fulled woollen cloth beside rinsing tubs." },
  pottery: { sprite: "worksite-pottery-rack", name: "Pottery drying rack", description: "Shelved drying rack loaded with greenware and glazed vessels beside a potter's wheel." },
  tannery: { sprite: "worksite-tanner-rack", name: "Hide-stretching frame", description: "Scraped hides laced taut in a timber frame beside a fleshing beam and bark-tanning tub." },
  weaving: { sprite: "worksite-loom-frame", name: "Outdoor weaving loom", description: "Timber loom strung with bright patterned cloth in progress, flanked by yarn baskets." },
  forge: { sprite: "worksite-smith-bench", name: "Anvil block and quench trough", description: "Iron-banded oak anvil stump, horned anvil, quench trough with smithing tongs, and fuel." },
  boatyard: { sprite: "worksite-carpenter-bench", name: "Shipwright's bench", description: "Joiner's workbench strewn with wood shavings beside shaped timber and tools." },
  carpentry: { sprite: "worksite-carpenter-bench", name: "Joiner's workbench", description: "Heavy mortised workbench scattered with shavings beside a wagon wheel, cask, or sawn timber." },
  brickworks: { sprite: "worksite-mason-bench", name: "Brick and stone banker", description: "Dressed stone and brick-shaping bench with chisels, square, and stone chips." },
  limeworks: { sprite: "worksite-mason-bench", name: "Stone-dressing banker", description: "Stone-dressing bench surrounded by broken limestone chips and mason's tools." },
  stoneworks: { sprite: "worksite-mason-bench", name: "Stonemason's banker", description: "Dressed ashlar block on timber rollers with chisels, square, stone chips, and carved drums." },
  oilpress: { sprite: "worksite-press-yard", name: "Pressing mats and jars", description: "Woven pressing mats stacked under a timber screw beside oil jars." },
  sugarworks: { sprite: "worksite-press-yard", name: "Pressing yard and jars", description: "Pressing mats and curing jars arranged beside the boiling house." },
  brewhouse: { sprite: "worksite-press-yard", name: "Mash trough and grain sacks", description: "Wooden mash trough with paddle beside tied sacks of malted grain and casks." },
  papermill: { sprite: "worksite-paper-yard", name: "Papermaking boards and vat", description: "Drying boards plastered with damp handmade paper sheets beside a dipping vat or pulp trough." },
  ropewalk: { sprite: "worksite-ropewalk", name: "Ropewalk wheel and hawsers", description: "Spoked twisting wheel stretching hemp strands across notched stakes beside coiled hawsers." },
  foundry: { sprite: "worksite-foundry-yard", name: "Bronze foundry and moulds", description: "Cast bronze bells and vessels beside clay casting moulds, glowing crucibles, and ingots." },
  soapworks: { sprite: "worksite-soap-yard", name: "Soap-curing towers and beds", description: "Cross-stacked towers of curing olive-oil soap beside a scored pouring bed or cauldron." },
  sericulture: { sprite: "worksite-silk-yard", name: "Silkworm racks and reeling swift", description: "Bamboo cocoon trays, steaming cocoon basins, and spoked silk-reeling frames." },
  charcoal: { sprite: "worksite-charcoal-yard", name: "Charcoal clamp and sawpit", description: "Turf-covered smoking charcoal kiln with sacks, or a raised oak log with a two-man pit saw." },
};

const key = (x: number, y: number) => `${x},${y}`;
const cells = (r: Rect, f: (x: number, y: number) => void) => {
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) f(x, y);
};
export function planWorksites(
  plan: SettlementPlan, pack: Pack, seed: string, sample: Sample,
  dry: (r: Rect, occupied?: boolean, core?: Rect, hinterland?: boolean) => boolean,
  paint: (r: Rect, t: Terrain, reserve?: boolean) => void,
  grade: (r: Rect) => void,
  connect: (a: Point, b: Point, label: string, width?: number, area?: Rect) => unknown,
  reserve: (r: Rect) => void,
) {
  const s = pack.setting;
  if (!s?.worksiteRevision) return;
  const { center: c, profile: { radius } } = plan.site;
  const placed = new Set<string>();
  let processingCount = 0;
  const role = s.role?.toLowerCase().replace(/ /g,"-");
  const isPortCity = !!portProfileFor(s, plan.site.namedId ?? (plan.site.home ? s.placeId : undefined), radius);
  const priority=(p:ReturnType<typeof worksitesFor>[number])=>p.roles?.includes(role??"") || p.kind==="boatyard" && (!!fishingWaterfront(s) || isPortCity);
  const overlook = s.placeId === "overlook-hotel";
  const profiles = worksitesFor(s).sort((a,b) =>
    (overlook ? Number(b.kind === "inn") - Number(a.kind === "inn") : 0) ||
    Number(!!a.revision)-Number(!!b.revision) ||
    Number(!a.scope.bounds)-Number(!b.scope.bounds) ||
    Number(!a.urban)-Number(!b.urban) ||
    (a.revision && b.revision ? Number(!a.essential)-Number(!b.essential) || Number(!priority(a))-Number(!priority(b)) ||
    random(seed,"worksite-order",a.id)-random(seed,"worksite-order",b.id) : 0));
  for (const profile of profiles) {
    if (profile.revision && !profile.essential && !(profile.kind === "boatyard" && isPortCity) && processingCount >= 2) continue;
    const slot = profile.kind === "caravanserai" ? "inn" : profile.kind;
    if (placed.has(slot)) continue;
    const station = CRAFT_STATION[profile.kind];
    const isOverlook = overlook && profile.kind === "inn";
    const mainFrame = isOverlook ? "worksite-pavilion-hospital" : profile.frame;
    const main = buildingModel(mainFrame), store = buildingModel(profile.outbuilding.frame);
    const [mw, mh] = main.footprint, [sw, sh] = store.footprint;
    const pad = 2 + Math.ceil(Math.max(0, main.anchor[0]-mw*8, main.bounds[2]-main.anchor[0]-mw*8)/16);
    const top = 2 + Math.ceil(Math.max(0,main.bounds[3]-mh*16)/16);
    const gap = (station && !profile.launch ? 6 : 4) + Math.ceil(Math.max(0,store.bounds[3]-sh*16)/16);
    const w = Math.max(mw, sw) + pad*2, h = top + mh + gap + sh + 3;
    const fringe = profile.siting !== "urban" || isOverlook;
    const fit = (r: Rect, occupied = true, core = r) => dry(r,occupied,core,fringe);
    const area = {x:c.x-radius-110,y:c.y-radius-110,w:(radius+110)*2,h:(radius+110)*2};
    const first = isOverlook ? 14 : profile.siting === "fringe" ? radius + Math.ceil(Math.hypot(w,h)/2) + 8 :
      profile.siting === "waterside" ? Math.max(30,Math.floor(radius*.65)) :
      profile.revision ? Math.max(42,Math.ceil(Math.hypot(w,h)/2)+24) : 30;
    // A town's square, hall and sanctuary are planned after the yards, so a
    // yard keeps clear of the civic core or it takes the temple's ground. An
    // industrial city's grid is laid around its yards, but not round its
    // square: those blocks are its street fronts. A hotel is no works yard and
    // keeps the wider berth, or it takes the town hall's place on the square.
    const core = radius >= 40 ? Math.round(radius*(industrialized(s) && !profile.inn ? .3 : .45))+Math.ceil(Math.hypot(w,h)/2) : 0;
    const install = (r: Rect, launch?: Launch) => {
      const id = `${plan.site.id}-worksite-${profile.id}`;
      const place = (suffix: string, frame: string, name: string, x: number, y: number): Place => {
        const m = buildingModel(frame), [w,h] = m.footprint;
        const p: Place = { id: `${id}${suffix}`, name, sprite: frame, x,y,w,h,
          entrance: {x:x+m.entrance[0],y:y+m.entrance[1]}, owner: `${plan.site.id}-community`,
          access: "public", claim: frame.startsWith("yard-stable-") ? "yard-stable" : `worksite-${profile.id}${suffix}`, entranceLabel: "Enter",
          description: `${profile.note} Basis: ${profile.basis}.` };
        const door = paintedDoor(p);
        if (door) { p.door = door; p.entrance = {x:door.x,y:door.y+1}; }
        return p;
      };
      const named = isOverlook
        ? "The Overlook Hotel"
        : profile.inn && establishmentName(profile.id, s, pack.names, (k) => random(seed, id, "inn-name", k),
          (name) => plan.places.some((p) => p.name === name));
      const hall = place("", mainFrame, named || profile.label, r.x + pad, r.y + top);
      if (isOverlook) {
        hall.claim = "venue-venue.overlook";
        hall.description = "The Overlook Hotel — an isolated mountain resort high in the Colorado Rockies, closed for the winter season.";
      } else if (named) hall.description = `${profile.label}. ${hall.description}`;
      const buildings = [hall,
        place("-store",profile.outbuilding.frame,profile.outbuilding.label,r.x+pad,r.y+top+mh+gap)];
      const offset=launch && Math.floor(launch.workingLength/2);
      const boat = launch && {x:launch.origin.x+launch.direction.x*offset!,y:launch.origin.y+launch.direction.y*offset!};
      const footprint=launch && buildingModel(`${profile.launch!.frame}-${launch.direction.id}`).footprint;
      const hull=boat && {x:boat.x-Math.floor(footprint![0]/2),y:boat.y-Math.floor(footprint![1]/2),w:footprint![0],h:footprint![1]};
      if(hull) cells(hull,(x,y)=>plan.solid.add(key(x,y)));
      buildings[0].institution = profile.kind;
      buildings[0].workCapacity = profile.capacity;
      buildings[0].workRoles = profile.hires ? [...profile.hires, ...profile.roles ?? []] : profile.roles;
      for (const p of buildings) {
        cells(p,(x,y)=>plan.solid.add(key(x,y)));
        // Equipment can project in front of a workshop door, leaving an aisle to it.
        for(let y=p.entrance.y;y<p.y+p.h;y++)
          plan.solid.delete(key(p.entrance.x,y));
      }
      const gate = launch ? {x:Math.max(r.x+1,Math.min(r.x+w-2,launch.origin.x)),
        y:Math.max(r.y+1,Math.min(r.y+h-2,launch.origin.y))} : {x:r.x+w-2,y:r.y+h-1};
      const workingAccess=launch && {x:launch.origin.x-launch.direction.x*2,y:launch.origin.y-launch.direction.y*2};
      if (!connect(gate,c,`worksite-${profile.id}`,0,area) ||
          workingAccess && !connect(workingAccess,gate,`worksite-${profile.id}-launch`,0,area)) {
        for (const p of buildings) cells(p,(x,y)=>plan.solid.delete(key(x,y)));
        if(hull) cells(hull,(x,y)=>plan.solid.delete(key(x,y)));
        return false;
      }
      placed.add(slot);
      if (profile.revision && !profile.essential) processingCount++;
      // A modern hospital or works stands in kept grounds, not a bare yard.
      if(!launch) {paint(r,profile.siting==="urban" && motorized(s) ? "grass" : "dirt");grade(r);}
      // A paved town gravels its work yards rather than leave them to mud.
      const gravel = !launch && pack.setting && infillStone(streetPalette(pack.setting));
      cells(r,(x,y)=>{
        plan.reserved.add(key(x,y));
        if(!launch) plan.pavement?.set(key(x,y),"yard");
        if(gravel) (plan.earth ??= new Map()).set(key(x,y),"gravel");
      });
      for (const p of buildings) {
        if(launch) {
          const apron={x:p.x-1,y:p.y,w:p.w+2,h:p.h+3};
          paint(apron,"dirt");
          cells(apron,(x,y)=>plan.pavement?.set(key(x,y),"yard"));
        }
        grade(p);
        cells(p,(x,y)=>plan.built?.add(key(x,y)));
        for (const at of buildingArtCells(p.sprite,p)) plan.placement.clearance.add(key(at.x,at.y));
        connect(p.entrance,gate,`worksite-${profile.id}${p.id.endsWith("-store")?"-store":"-door"}`,0,area);
        plan.places.push(p);
        plan.objects.push({id:`${p.id}-exit`,name:"Return to the work yard",kind:"exit",pos:{x:6,y:9,space:p.id},sprite:"door-open",inventory:{}});
      }
      reserve(r);
      plan.plots.push({...r,id:`${id}-yard`,kind:"public",owner:`${plan.site.id}-community`,access:gate});
      if (launch && profile.launch) {
        const {origin,direction,lane}=launch;
        cells(lane,(x,y)=>plan.reserved.add(key(x,y)));
        reserve(lane);
        (plan.launches??=[]).push(launch);
        for(const p of launch.dry) paint({...p,w:1,h:1},"dirt");
        if(profile.launch.wayFrame) {
          const length=Math.abs(launch.water.x-origin.x)+Math.abs(launch.water.y-origin.y);
          for(let d=profile.launch.dryLength;d<length-1;d+=2) {
            const at={x:origin.x+direction.x*d,y:origin.y+direction.y*d};
            plan.objects.push({id:`${id}-way-${d}`,kind:"monument",name:"Timber launching way",
              sprite:`${profile.launch.wayFrame}-${direction.x ? "east" : "north"}`,
              pos:{...at,space:"outside"},inventory:{},owner:buildings[0].owner});
          }
        }
        plan.objects.push({id:`${id}-boat`,kind:"monument",name:profile.launch.label ?? "Clinker-built boat on stocks",
          description:profile.launch.description ?? "Overlapping planks, curved frames and a keel supported on timber stocks. The clear ground ahead leads to launching water.",
          sprite:`${profile.launch.frame}-${direction.id}`,pos:{...boat!,space:"outside"},inventory:{},owner:buildings[0].owner});
        if(profile.launch.fleet==="lateen" && (sample(launch.water.x,launch.water.y).kind==="sea" ||
            s.settlement==="port" && (s.water.startsWith("coast") || s.water==="island"))) {
          const door=buildings[1].entrance;
          const store=[4,-4,3,-3].map(dx=>({x:door.x+dx,y:door.y+3})).find(p=>
            sample(p.x+2,p.y+1).water>1 && !plan.solid.has(key(p.x+2,p.y+1)) &&
            [-1,0,1].every(dx=>[0,-1].every(dy=>!plan.solid.has(key(p.x+dx,p.y+dy)) &&
              !plan.traffic.has(key(p.x+dx,p.y+dy)) && sample(p.x+dx,p.y+dy).water>1)));

          const a=store && planAnchorage(plan,launch,store,sample,s.playableMap ? s.playableMap.size/2 : Infinity,"cloth",!!sailingPort(plan.site.namedId ?? (plan.site.home ? s.placeId : undefined),s.year));
          if(a) installAnchorage(plan,a,direction.id,id,s,seed,sample,paint);
        }
        plan.plots.push({...lane,id:`${id}-launch`,kind:"public",owner:buildings[0].owner,access:origin});
      }
      let stationAt: Point | undefined;
      if (station) {
        const minX = r.x + 3;
        const maxX = Math.max(minX, r.x + r.w - 4);
        const rows = launch ? [r.y + top + mh + 2] : [r.y + top + mh + 4, r.y + top + mh + 3, r.y + top + mh + 5];
        const mid = Math.round((minX + maxX) / 2);
        const xs = Array.from({ length: maxX - minX + 1 }, (_, i) => minX + i)
          .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
        const routeTo = (from:Point,stand:Point,x:number,y:number) =>
          route(from,stand,p => plan.solid.has(key(p.x,p.y)) || (p.y===y && Math.abs(p.x-x)<=2) ? Infinity : 1,
            {bounds:r,maxNodes:r.w*r.h});
        outer: for (const sy of rows) for (const sx of xs) {
          if ([-2,-1,0,1,2].some(dx=>plan.solid.has(key(sx+dx,sy)) || plan.traffic.has(key(sx+dx,sy)))) continue;
          const stand={x:sx,y:sy+1};
          if (plan.solid.has(key(stand.x,stand.y))) continue;
          const paths=buildings.map(p=>routeTo(p.entrance,stand,sx,sy));
          if (paths.some(p=>p.status!=="found")) continue;
          for (const path of paths) for (const p of path.path) plan.traffic.add(key(p.x,p.y));
          const work=[stand,...[-1,1].map(dx=>({x:sx+dx,y:sy+1})).filter(p=>!plan.solid.has(key(p.x,p.y)))];
          for (const p of work) plan.traffic.add(key(p.x,p.y));
          plan.slots.set(hall.id,{yard:[buildings[1].entrance],work,furnished:true});
          stationAt={x:sx,y:sy};
          break outer;
        }
        if (stationAt) {
          for (let dx = -2; dx <= 2; dx++) {
            const k = key(stationAt.x + dx, stationAt.y);
            if (!plan.traffic.has(k)) plan.solid.add(k);
          }
          plan.objects.push({
            id: `${id}-station`, name: station.name, description: station.description,
            kind: "monument", sprite: station.sprite, pos: { ...stationAt, space: "outside" },
            inventory: {}, owner: buildings[0].owner,
          });
        }
      }
      const supplies = profile.supplies ?? (profile.kind === "mill" ?
        [{prop:"grainSacks",label:"Stored grain"},{prop:"crate",label:"Mill supplies"}] :
        profile.kind === "mine" ? [{prop:"fieldStone",label:"Waste rock"},{prop:"pick",label:"Mining pick"},{prop:"bench",label:"Ore-sorting bench"}] :
        [{prop:"liddedBasket",label:"Linen store"}]);
      const taken = new Set<string>();
      for (const o of plan.objects) {
        if (o.pos.space !== "outside" || o.pos.x<r.x-4 || o.pos.x>r.x+r.w+4 || o.pos.y<r.y-2 || o.pos.y>r.y+r.h+5) continue;
        for (const q of spriteVisualCells(o.sprite,o.pos)) taken.add(key(q.x,q.y));
      }
      for (const [i,{prop,label}] of supplies.entries()) {
        const sprite=prop==="fieldStone" ? "rock" : propSprite(prop)!;
        const storage=buildings[1].entrance, use=stationAt ?? hall.entrance;
        const dest=propDefs[prop]?.container ? storage : use;
        const spots:Point[]=[];
        cells(r,(x,y)=>{
          if (Math.hypot(x-dest.x,y-dest.y)<=6) spots.push({x,y});
        });
        spots.sort((a,b)=>Math.hypot(a.x-dest.x,a.y-dest.y)-Math.hypot(b.x-dest.x,b.y-dest.y));
        const at=spots.find(p=>{
          const visual=propVisualCells(prop,p,sprite);
          return visual.every(q=>q.x>=r.x && q.x<r.x+r.w && q.y>=r.y && q.y<r.y+r.h &&
            !plan.traffic.has(key(q.x,q.y)) && !plan.solid.has(key(q.x,q.y)) && !taken.has(key(q.x,q.y)) &&
            !plan.placement.clearance.has(key(q.x,q.y))) &&
            [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>plan.traffic.has(key(p.x+dx,p.y+dy)));
        });
        if (!at) continue;
        for (const q of propVisualCells(prop,at,sprite)) taken.add(key(q.x,q.y));
        plan.objects.push({id:`${id}-supplies-${i}`,name:label,prop,kind:"container",pos:{...at,space:"outside"},
          sprite,inventory:prop==="grainSacks" ? {grain:12} : {},owner:buildings[0].owner});
      }
      const batch = profile.kind === "papermill" ? ["paper-fibre","paper-quire","paper"] :
        profile.kind === "weaving" ? [s.culture === "andean" ? "wool" : "cotton","cloth-bolt","cloth"] :
        profile.kind === "forge" && s.year >= -800 ? ["iron-ore","nails","iron"] :
        profile.kind === "carpentry" ? ["wood","wooden-bowl","bowls"] : undefined;
      if (batch && stationAt) {
        const fixture = plan.objects.find(o=>o.id===id+"-station")!;
        const store = plan.objects.find(o=>o.id.startsWith(id+"-supplies-") && propDefs[o.prop ?? ""]?.container);
        const stand = plan.slots.get(hall.id)!.work[0];
        const pile = [-3,3,-4,4].flatMap(dx=>[0,1,-1].map(dy=>({x:stationAt!.x+dx,y:stationAt!.y+dy})))
          .find(p=>p.x>=r.x && p.x<r.x+r.w && p.y>=r.y && p.y<r.y+r.h && !taken.has(key(p.x,p.y)) &&
            !plan.traffic.has(key(p.x,p.y)) && !plan.solid.has(key(p.x,p.y)));
        const door=buildings[1].entrance;
        const receipt=[1,-1,2,-2].flatMap(dx=>[0,1].map(dy=>({x:door.x+dx,y:door.y+dy})))
          .find(p=>p.x>=r.x && p.x<r.x+r.w && p.y>=r.y && p.y<r.y+r.h &&
            !plan.traffic.has(key(p.x,p.y)) && !plan.solid.has(key(p.x,p.y)) && !taken.has(key(p.x,p.y)));
        if (pile && store && receipt) {
          for(const p of [pile,receipt])plan.reserved.add(key(p.x,p.y));
          fixture.workshop={input:batch[0],output:batch[1],store:store.id,door:buildings[1].entrance,
            gate,stand,pile,receipt,frame:"study-propb-batch-"+batch[2],trade:profile.roles?.[0] ?? "craftsperson"};
        }
      }
      return true;
    };
    let chosen: Rect | undefined, tries = 0;
    const failures: Point[] = [];
    const bearing = random(seed,"worksite",plan.site.id,profile.id)*Math.PI*2;
    if(profile.launch) {
      for(let ring=Math.max(first,core);ring<=radius+90 && !chosen && tries<4;ring+=12)
        for(let i=0;i<32 && !chosen && tries<4;i++) {
          const a=((i*7)%32)*Math.PI/16+bearing;
          const origin={x:Math.round(c.x+Math.cos(a)*ring),y:Math.round(c.y+Math.sin(a)*ring)};
          for(const direction of shoreDirections) {
            if(tries>=4) break;
            const launch=launchAt(origin,direction,sample,(x,y)=>plan.reserved.has(key(x,y)),profile.launch);
            if(!launch || (s.worksiteRevision??1)>=5 && !launch.dry.every(p=>fit({...p,w:1,h:1}))) continue;
            for(const sign of [1,-1]) {
              if(tries>=4) break;
              const side=(direction.x ? h/2+5 : w/2+5)*sign;
              const r={x:Math.round(origin.x-direction.y*side+direction.x*4-w/2),
                y:Math.round(origin.y+direction.x*side+direction.y*4-h/2),w,h};
              const half=s.playableMap && s.playableMap.size/2;
              if(half && [r,launch.lane].some(p=>p.x< -half+4 || p.y< -half+4 || p.x+p.w>half-4 || p.y+p.h>half-4)) continue;
              if(!fit(r,true,r)) continue;
              tries++;
              if(install(r,launch)) {chosen=r;break;}
            }
            if(chosen) break;
          }
        }
      continue;
    }
    for (let ring = Math.max(first, core); ring <= radius + 90 && !chosen && tries < 4; ring += 12)
      for (let i = 0; i < 32 && !chosen && tries < 4; i++) {
        const a = ((i*7)%32) * Math.PI / 16 + bearing;
        const r = { x: Math.round(c.x + Math.cos(a)*ring-w/2), y: Math.round(c.y + Math.sin(a)*ring-h/2), w, h };
        const half = s.playableMap && s.playableMap.size/2;
        if (half && (r.x < -half+4 || r.y < -half+4 || r.x+w > half-4 || r.y+h > half-4)) continue;
        // The grid's two main roads cross at the centre; a yard across either cuts the town in half.
        if (motorized(s) && (r.x-10 < c.x && r.x+w+10 > c.x || r.y-10 < c.y && r.y+h+10 > c.y)) continue;
        if (profile.waterSupply) {
          let fresh = false;
          for (let dy = -24; dy <= r.h+24 && !fresh; dy += 4)
            for (let dx = -24; dx <= r.w+24; dx += 4) {
              const f = sample(r.x+dx,r.y+dy);
              if (f.kind === (profile.waterSupply === "sea" ? "sea" : "river") && f.water < 4) { fresh = true; break; }
            }
          if (!fresh) continue;
        }
        if (profile.power === "water") {
          let flowing = false;
          for (let y = r.y+top+mh-4; y < r.y+top+mh+1 && !flowing; y++)
            for (let x = r.x+pad+mw; x <= r.x+pad+mw+7; x++) {
              const f = sample(x,y);
              if (f.kind === "river" && f.water < 4) { flowing = true; break; }
            }
          if (!flowing) continue;
        }
        if (!fit({x:r.x,y:r.y,w:1,h:1}) || !fit({x:r.x+r.w-1,y:r.y+r.h-1,w:1,h:1}) ||
          !fit(r,true,fringe ? {...r,w:1,h:1} : r) ||
          !fit({x:r.x+pad,y:r.y+top,w:mw,h:mh}) ||
          !fit({x:r.x+pad,y:r.y+top+mh+gap,w:sw,h:sh})) continue;
        if (failures.some(p=>Math.hypot(p.x-r.x,p.y-r.y)<12)) continue;
        tries++;
        if (install(r)) chosen = r;
        else failures.push(r);
      }
  }
}
