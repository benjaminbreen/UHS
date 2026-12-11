export const livingVertex = `
precision mediump float;
uniform mat4 uProjectionMatrix;
uniform highp vec2 resolution;
attribute vec2 inPosition;
attribute vec2 inTexCoord;
varying vec2 fragCoord;
void main(){
 gl_Position=uProjectionMatrix*vec4(inPosition,1.,1.);
 fragCoord=vec2(inTexCoord.x,1.-inTexCoord.y)*resolution;
}`;

export const livingFragment = `
precision highp float;
uniform vec2 resolution;
uniform sampler2D uMainSampler;
uniform sampler2D iChannel1;
uniform sampler2D iChannel2;
uniform sampler2D iChannel3;
uniform vec2 worldOrigin;
uniform float waterTime;
uniform vec3 sun;
uniform vec4 lightTint;
uniform vec4 bankParams;
uniform vec4 polishParams;
uniform vec4 oceanParams;
uniform vec4 waveParams;
varying vec2 fragCoord;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 clearTone(float n,float row){return texture2D(iChannel1,vec2((clamp(n,0.,15.)+.5)/32.,(row+.5)/200.)).rgb;}
vec3 swampTone(float n,float row){return texture2D(iChannel1,vec2((clamp(n,0.,15.)+16.5)/32.,(row+.5)/200.)).rgb;}
float murkMix=0.;
// Clear water skips the swamp fetch: the sea is most of the pixels.
vec3 tone(float n,float row){return murkMix>0.?mix(clearTone(n,row),swampTone(n,row),murkMix):clearTone(n,row);}
void main(){
 vec2 local=floor(vec2(fragCoord.x,resolution.y-fragCoord.y));
 vec4 m=texture2D(uMainSampler,(local+.5)/resolution);
 float row=floor(m.g*255.+.5)-1.;if(row<0.)discard;
 float raw=floor(m.r*255.+.5),kind=floor(mod(row,40.)/8.);
 vec2 p=worldOrigin+local;
 // Inland water packs six bits of flow angle and two of murk into blue;
 // the sea keeps the whole byte for its sub-step depth fraction.
 float blue=floor(m.b*255.+.5);
 bool inland=kind<.5||kind>1.5;
 murkMix=inland?mod(blue,4.)/3.:0.;
 if(raw<128.){
   float d=(128.-raw)/127.;
   float extent=kind<.5?1.5:kind<1.5?3.:kind>3.5?.45:1.;
   float steps=max(1.,bankParams.z-1.);
   float band=floor(clamp(d/(bankParams.x/extent),0.,1.)*steps)/steps;
   vec3 dry=tone(9.,row),wet=tone(10.,row),contact=tone(11.,row);
   // A sea beach in the colour of the coast's rock; yzw is 0 where there is none.
   if(kind>.5&&kind<1.5&&oceanParams.y>0.){dry*=oceanParams.yzw;wet*=oceanParams.yzw;contact*=oceanParams.yzw;}
   vec3 bank=band<.35?mix(contact,wet,band/.35):mix(wet,dry,(band-.35)/.65);
   bank=mix(dry,bank,bankParams.y);
   if(d>.94)bank=mix(bank,tone(12.,row),bankParams.w);
   if(polishParams.z>.5){
     float clump=noise(floor(p/2.)/5.)*.24+noise(p/23.)*.15;
     float edge=clamp((d-(1.-polishParams.x*.6)+clump-.15)/max(.1,polishParams.x*.6),0.,1.);
     edge=floor(edge*5.)/5.;
     bool seaBank=kind>.5&&kind<1.5;
     // Past a river's mud the turf shows an undercut; a sea beach fades cleanly
     // into dry upper sand instead of drawing a dark green rim across it.
     if(edge>(seaBank?.55:.7))discard;
     if(!seaBank){
       if(edge>.5)bank=tone(13.,row)*.5;
       else if(edge>.1)bank=mix(dry,wet,.55+edge*.5);
     }
     if(noise(floor(p/2.)/2.)>.78&&d>.24&&d<.72)bank=mix(bank,wet,.18);
   }
   if(kind>.5&&kind<1.5){
     bool frozen=row<160.&&mod(row,80.)>=40.;
     // Each wave runs up the sand as a thin sheet with a lace edge, and the
     // last one's high-water mark stays as a faint line where it drained.
     float t=waterTime*.5;
     float run=max(0.,sin(t*.8+noise(p/41.)*5.))*.14+.01;
     float lace=noise(p/vec2(5.,3.));
     if(!frozen&&d<run){
       bank=mix(bank,tone(1.,row),.45*(1.-d/run));
       if(d>run-.025&&lace>.3)bank=mix(bank,vec3(.95,1.,.95),.8);
     }
     float back=.16+noise(p/60.)*.04;
     if(!frozen&&abs(d-back)<.008&&lace>.45)bank=mix(bank,vec3(.92,.94,.86),.35);
     // Subtle wind ripples and sparse shell/mineral flecks across dry beach sand.
     if(!frozen&&d>back+.015){
       float patchMask=smoothstep(.35,.75,noise(p/34.));
       float ripple=sin(p.y*.55+p.x*.14+noise(p/18.)*4.2);
       bank*=1.+ripple*.028*patchMask;
       float fleck=hash(floor(p));
       if(fleck>.986)bank=mix(bank,vec3(.95,.93,.87),.32);
       else if(fleck<.014)bank*=.93;
     }
     // Broken high-tide wrack line just landward of the drain mark: dark
     // kelp/seaweed drifts and occasional bleached shell specks.
     if(!frozen){
       float wrack=back+.055+(noise(p/29.)-.5)*.045;
       float distW=abs(d-wrack);
       float cluster=noise(p/19.);
       float wisp=noise(floor(p)/vec2(3.5,2.2));
       if(distW<.026&&cluster>.44&&wisp>.54){
         float core=1.-smoothstep(.004,.026,distW);
         vec3 kelp=mix(bank*.62,vec3(.30,.28,.21),.45);
         bank=mix(bank,kelp,core*(wisp>.68?.76:.46));
       }else if(distW<.036&&cluster>.40&&hash(floor(p)+vec2(7.3,13.1))>.968){
         bank=mix(bank,vec3(.94,.91,.83),.48);
       }
     }
   }
   vec4 bankArt=texture2D(iChannel2,(local+.5)/resolution);
   bank=mix(bank,bankArt.rgb,bankArt.a);
   gl_FragColor=vec4(bank*lightTint.rgb,1.);return;
 }
 float depth=(raw-128.)/16.;
 float angle=(inland?floor(blue/4.)/64.:m.b)*6.2831853;vec2 flow=vec2(cos(angle),sin(angle));
 bool ocean=kind>.5&&kind<1.5;
 if(ocean&&raw>192.)depth=4.+(raw-192.)/4.;
 if(ocean)depth+=m.b*(raw>192.?.25:.0625);
 float t=waterTime*.5;
 vec4 art=texture2D(iChannel2,(local+.5)/resolution);
 vec4 bends=texture2D(iChannel3,(local+.5)/resolution);
 float encoded=floor(bends.b*255.+.5),solid=step(128.,encoded),delay=mod(encoded,128.)/8.;
 vec2 displacement=(bends.rg*255.-128.)/4.;
 vec2 q=p+displacement-flow*t*(kind<.5||kind>3.5?13.:kind>2.5?1.5:kind>1.5?3.:8.);
 if(ocean)q=p+displacement+vec2(sin(t*.55+p.y/100.)*2.,cos(t*.43+p.x/110.)*2.);
 float warp=sin(q.y/19.+t*.35)*5.+sin(q.x/33.-q.y/27.)*5.;
 float a=sin((q.x+warp)/12.+sin(q.y/16.)*1.3);
 float b=sin(q.y/8.+sin(q.x/23.+t*.2)*1.7);
 float wave=sin((dot(p,flow)-delay)/17.-t*1.6+sin(p.x/32.)*.7);
 // Increasing time moves constant-phase crests toward smaller shore distances.
 if(ocean)wave=sin(depth*2.2+t*1.6-delay/17.+noise(p/64.)*.25);
 float cluster=noise((q+vec2(warp*.5,0.))/vec2(32.,16.))*.7+noise(q/vec2(8.,4.))*.3;
 float detail=noise((q+vec2(13.,57.))/vec2(16.,8.));
 // The small octave is read on a skewed grid: square to the tiles, its
 // lattice showed as tile-sized blocks in the shallows.
 float bed=noise(p/49.)*1.4+noise(vec2(p.x+p.y*.6,p.y-p.x*.6)/22.)*.5;
 float depthTone=clamp(depth*(kind>.5&&kind<1.5?.58:.95)+bed-.8,0.,6.8);
 depthTone+=polishParams.z*.95;
 float z=depthTone*.82+(a+b)*(ocean?.08:.18)+wave*(ocean?.2:.35)+(detail-.5)*(ocean?.18:.4);
 float net=abs(sin((q.x+warp+(cluster-.5)*12.)/7.)+sin(q.y/7.+sin(q.x/16.)+(detail-.5)*2.));
 float causticRange=ocean?1.-smoothstep(1.,3.,depth):1.-step(6.,depth);
 float caustic=(net<.1?.5:net<.2?.2:0.)*waveParams.w*min(1.,depth*2.)*causticRange;
 float gradSteps=ocean?8.:2.;
 float k=clamp(floor(z+1.),0.,8.),f=floor(fract(max(0.,z+1.))*gradSteps)/gradSteps;
 vec3 color=mix(tone(k,row),tone(min(k+1.,8.),row),f);
 color=mix(color,tone(max(k-3.,0.),row),caustic*mix(1.,.08,murkMix)*(1.+polishParams.z*.8));
 float fishGrid=polishParams.z>.5?40.:80.;
 vec2 fishCell=floor(p/fishGrid),fishLocal=mod(p,fishGrid);
 float fishSeed=hash(fishCell);
 vec2 fish=vec2(fishGrid*.5+sin(t*.23+fishSeed*40.)*fishGrid*.28,fishGrid*.5+cos(t*.17+fishSeed*50.)*fishGrid*.25);
 vec2 fp=floor(fishLocal-fish);
 if(mod(row,64.)<32.&&depth>.8&&depth<5.&&solid<.5&&fishSeed>.55){
   if((abs(fp.x)<3.&&abs(fp.y)<1.)||(fp.x<-2.&&fp.x>-5.&&abs(fp.y-sin(t*5.))<2.))
     color=mix(color,vec3(.1,.3,.35),.45*exp(-depth*.18));
 }
 if(ocean&&solid<.5){
   vec3 foam=vec3(.95,1.,.96);
   // Breakers roll in across the shelf, thickening and breaking up as they
   // near the beach; past the surf only the odd whitecap shows.
   float swell=noise(p/vec2(23.,17.)+vec2(t*.05,0.));
   float phase=depth*5.5+t*1.5+swell*2.4-delay/17.;
   float crest=sin(phase);
   float zone=1.-smoothstep(2.,5.,depth);
   float lace=noise((p+displacement)/vec2(6.,4.))*.65+noise(p/3.)*.35;
   if(zone>0.&&depth>.25){
     float width=.06+.22*zone;
     if(crest>1.-width&&lace>.6-.32*zone)color=mix(color,foam,.55+.35*zone);
     // The spent wave behind a crest: lacework on its shoreward side.
     else if(crest<.2&&crest>-.6&&cos(phase)<0.&&net<.35&&lace>.45)color=mix(color,foam,.5*zone);
   }
   // Out on the open water, short ripple lines lying along the swell.
   float rip=mod(p.y+sin(p.x/9.+t*.4)*2.+noise(p/40.)*6.,7.);
   if(depth>1.5&&rip<1.&&noise((p+vec2(t*2.,0.))/vec2(14.,5.))>.64)color=mix(color,tone(0.,row),.28);
   if(depth>3.5&&depth<13.){
     vec2 cap=floor(p/vec2(37.,23.)),at=mod(p,vec2(37.,23.));
     float s=hash(cap),life=sin(t*.9+s*30.);
     if(s>.72&&life>.55&&at.y<1.&&at.x>10.&&at.x<14.+s*6.)color=mix(color,foam,.75*(life-.55)/.45);
     else if(s>.72&&life>.75&&at.y>=1.&&at.y<2.&&at.x>12.&&at.x<13.+s*4.)color=mix(color,tone(0.,row),.4);
   }
 }
 float wash=fract(t*(kind>2.5&&kind<3.5?.15:.35)+sin((p.x+p.y)/27.)*.12);
 float target=(1.-wash)*.28;
 if(!ocean&&solid<.5&&abs(depth-target)<.06&&noise(p/vec2(11.,9.))>.32)color=mix(color,vec3(.91,.98,.87),sin(wash*3.14159)*.4);
 if(polishParams.z>.5&&solid<.5){
   float lap=sin(t*1.7+noise(p/19.)*5.);
   float rim=.08+(lap+1.)*.065;
   float broken=noise((p+displacement)/7.);
   // The sea's swash is broader than a river's lap.
   float swash=ocean?1.8:1.;
   if(depth<rim+.07*swash&&depth>rim-.06*swash&&broken>.2)color=mix(color,vec3(.96,1.,.92),polishParams.y*(.75+.2*lap));
   if(depth>.15&&depth<.65&&abs(depth-rim-.23)<.045&&broken>.48)color=mix(color,vec3(.92,1.,.94),polishParams.y*.45);
   // The same lap breaks round whatever stands in the water. An object's
   // drawn shadow marks its waterline, so leaves in the air get none.
   float reach=lap>0.?2.:1.;
   float touch=max(texture2D(iChannel2,(local+vec2(.5,.5-reach))/resolution).a,max(texture2D(iChannel2,(local+vec2(.5-reach,.5))/resolution).a,texture2D(iChannel2,(local+vec2(.5+reach,.5))/resolution).a));
   if(art.a>.15&&art.a<.45&&touch>.6&&broken>.3)color=mix(color,vec3(.96,1.,.92),polishParams.y*(.75+.2*lap));
 }
 // Sparse, world-anchored reflective facets follow the same daylight phase as shadows.
 vec2 glitterCell=floor(p/vec2(13.,9.));vec2 g=mod(p,vec2(13.,9.));
 float pulse=sin(t*2.3+hash(glitterCell)*45.);
 if(solid<.5&&lightTint.a>.05&&hash(glitterCell)>.8&&g.y<1.&&g.x<3.&&pulse>.93) color=mix(color,sun,(pulse-.93)/.07*.8*lightTint.a);
 if(ocean){
   float offshore=smoothstep(5.,13.,depth)*oceanParams.x;
   vec2 drift=vec2(sin(t*.21+p.y/160.)*12.,cos(t*.17+p.x/190.)*10.);
   float slow=noise((p+drift+vec2(t*3.,t*1.7))/90.)*.6+noise((p-drift+vec2(-t*2.,t*2.4))/43.)*.4;
   float deepMix=floor((.5+(slow-.5)*.2)*48.)/48.;
   vec3 deep=mix(tone(5.,row),tone(6.,row),deepMix);
   color=mix(color,deep,offshore);
 }
 color=mix(color,art.rgb,art.a);
 gl_FragColor=vec4(color*lightTint.rgb,1.);
}`;
