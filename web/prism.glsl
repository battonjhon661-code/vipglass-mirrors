#version 300 es
precision highp float;
uniform sampler2D studio, lake, villa, salon;
uniform vec2 res, origin, motion;
uniform vec3 mode;
uniform float span, time, turn, dolly, zoom, entry;
in vec2 uv;
out vec4 outColor;

// Coordinates in metres relative to the centre of the installation. y points down.
const vec3 pearl=vec3(.97,.982,1.);
const vec3 blue=vec3(.025,.186,.96);
const vec3 ice=vec3(.76,.94,1.);
float sq(float a){return a*a;}
float bell(float f,float s){return exp(-sq(f/s));}
float line(float x,float w){return 1.-smoothstep(.0,w,abs(x));}
float clamp1(float x){return clamp(x,0.,1.);}
mat2 R(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float ripple(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 film(vec2 coord) {
 vec2 v=clamp(coord,vec2(.001),vec2(.999));
 if(mode.x>.999)return texture(lake,v).rgb;
 if(mode.y>.999)return texture(villa,v).rgb;
 if(mode.z>.999)return texture(salon,v).rgb;
 return texture(lake,v).rgb*mode.x+texture(villa,v).rgb*mode.y+texture(salon,v).rgb*mode.z;
}
float rr(vec2 p,vec2 b,float r){
 vec2 v=abs(p)-b+r;
 return length(max(v,0.))+min(0.,max(v.x,v.y))-r;
}
// Signed distance to three mirror templates, with a continuous cut between profiles.
float shape(vec2 p){
 vec2 m=p;
 m.x+=.04*sin(12.*p.y+.55)+.083*p.y;
 m.x*=1.24+.17*cos(p.y*18.-.3);
 m.y+=.043*sin(11.*p.x-.4);
 vec2 a=abs(m);
 float wave=sqrt(sqrt(sq(dot(a,a))-.77*sq(a.x*a.y)))-.316;
 float circle=length(p)-.299;
 vec2 ar=p-vec2(.0,-.055);
 float arch=ar.y<0.?length(ar)-.263:rr(p-vec2(0.,.05),vec2(.263,.267),.013);
 return dot(mode,vec3(wave,circle,arch));
}
vec3 environment(vec3 d,vec3 pos){
 float k=d.x*.81+d.z*.4+.24*pos.x+sin(.45*time)*.09;
 float l=d.y-.26*d.x+.41*pos.y;
 vec3 c=mix(vec3(.137,.165,.20),pearl*.92,smoothstep(-.8,.74,l));
 c*=.77+.22*cos(14.*k+4.*l);
 c=mix(c,vec3(.055,.058,.075),smoothstep(.004,.045,.112-abs(k-.4))*.95);
 c=mix(c,vec3(.028,.122,.52),smoothstep(.0,.08,.23-abs(k+.44))*.87);
 c=mix(c,vec3(.038,.054,.072),smoothstep(-.038,.0,.13-abs(l+.01)));
 c+=pearl*(1.9*bell(l-.21,.06)+1.4*bell(l+.42,.09)+.8*bell(k-.68,.033)+.68*bell(k+.22,.014));
 c+=ice*bell(k-.08,.09);
 c+=vec3(.75,.49,.28)*bell(k+.68,.09);
 return c;
}
vec3 gloss(vec2 p,float energy){
 float r=dot(p,p);
 p=R(.39)*p;
 return energy*(vec3(.96,.98,1.)*(.46*exp(-r*510.)+1.6*exp(-r*18000.))+
   pearl*bell(p.x,.057)*bell(p.y,.0013)+ice*.65*bell(p.y,.03)*bell(p.x,.0015));
}
struct Plane{vec2 p,back;vec3 d,n,u,v;};
Plane meet(vec2 xy,vec3 center,float az,float tilt,float spin,float thick){
 vec3 o=vec3(0.,-.015,2.4)-center;
 vec3 d=normalize(vec3(xy.x,xy.y+.015,-2.4));
 vec3 n=vec3(0.,0.,1.);n.yz=R(tilt)*n.yz;n.xz=R(az)*n.xz;
 vec3 u=normalize(cross(vec3(0.,1.,0.),n)),v=cross(n,u);
 float k=dot(d,n);
 vec3 h=o-d*dot(o,n)/k;
 vec3 b=h-d*thick/k;
 vec2 q=R(-spin)*vec2(dot(h,u),dot(h,v));
 vec2 r=R(-spin)*vec2(dot(b,u),dot(b,v));
 return Plane(q,r,d,n,u*cos(spin)+v*sin(spin),v*cos(spin)-u*sin(spin));
}
vec3 backplate(vec2 p) {
 vec2 v=origin+p*span/res;
 return texture(studio,clamp(v,vec2(.001),vec2(.999))).rgb;
}
vec3 story(vec2 p,vec2 flex,float flick,float focus) {
 vec2 pan=vec2(dot(mode,vec3(.51,.69,.677)),.482)+flex*vec2(.21,.105);
 vec2 size=vec2(.607,1.08);
 vec2 whole=(uv-.5)*min(vec2(1.),vec2(res.x/res.y*.5625,res.y/res.x*1.777778))+.5;
 vec2 coord=mix(pan+p*size,whole,focus);
 vec3 base=film(coord);
 float f=p.x-.33*p.y+.23*flick;
 base+=pearl*(.115*bell(f,.068)+.037*bell(f+.114,.042))*(1.-focus);
 return base;
}
float objectAlpha=0.;
vec3 scene(vec2 xy,float a,float focus,float px){
 vec2 flex=vec2(motion.x+a,motion.y);
 float parting=.54*dolly+.2*(1.-entry);
 vec2 pulse=vec2(sin(time*.95),sin(time*.95+1.7));
 vec3 outLight=vec3(0),T=vec3(1);
 float orbit=a*.7+motion.x*.58;
 float sway=sin(.59*time)+motion.x*3.5;
 float mirrorAngle=.12+.09*pulse.y+orbit;
 // Front fluted panel. Cylindrical glass bends rays towards/away from the lake.
 vec2 q=xy;
 vec3 loc=vec3(.326+parting+.135*orbit+.019*pulse.y,.037+.013*pulse.x,.23);
 Plane pane=meet(q,loc,.49-orbit*.74,.126+.079*flex.y,-.145-.14*orbit,.026);
 vec2 dim=vec2(.126,.218);
 float shell=rr(pane.p,dim,.034);
 float edge=rr(pane.back,dim,.034);
 float f=smoothstep(-px,px,-shell);
 float side=smoothstep(-px,px,-min(shell,edge));
 if(side>0.){
   float strip=fract(pane.p.x*55.+.4)*2.-1.;
   float nx=strip*.91;
   vec3 norm=normalize(pane.n*sqrt(1.-nx*nx)+pane.u*nx);
   vec3 ray=refract(pane.d,norm,1./1.53);
   vec3 emerge=refract(ray,pane.n,1.53);
   vec2 shift=ray.xy*.026+emerge.xy*.054;
   float x=dot(norm,-pane.d);
   float spec=.066+.84*pow(1.-clamp1(x),4.);
   vec3 sheen=environment(reflect(pane.d,norm),loc)*spec;
   float rim=max(1.-f,1.-smoothstep(.0,.0045,abs(max(shell,edge))));
   float highlight=.32*bell(strip+.22+orbit*.88,.17);
   float core=smoothstep(.35,1.,abs(strip));
   float ao=bell(pane.p.x+.025,.113)*bell(pane.p.y-.045,.16);
   vec3 glaze=vec3(.815,.879,.923)-vec3(.34,.265,.20)*core-.1*ao;
   vec3 alum=environment(reflect(pane.d,pane.u),loc)*ice*.61;
   vec3 filmLight=sheen+ice*(highlight+.067+.139*bell(pane.p.y+.137,.029));
   outLight+=side*mix(filmLight,alum+ice*line(shell,.0016)*.8,rim);
   T*=mix(vec3(1.),glaze*(1.-spec)*(1.-rim),side);
   q+=shift*f;
 }
 // A thick, polished silver mirror in front of a translucent cobalt disc.
 Plane m=meet(q,vec3(.002,-.018+.009*pulse.x,.019),mirrorAngle*(1.-focus),.044+flex.y*.21,.055*pulse.y-.047+orbit*.1,.024);
 float d=shape(m.p),b=shape(m.back);
 float outside=min(d,b);
 float cover=smoothstep(-px,px,-outside);
 if(cover>0.){
   vec3 image=story(q,flex+.056*pulse,sway,focus);
   float rim=smoothstep(-.019-px,-.019+px,d);
   if(rim>0.){
     vec2 deriv=normalize(vec2(shape(m.p+vec2(.0003,0.))-d,shape(m.p+vec2(0.,.0003))-d));
     vec3 tangent=normalize(m.u*deriv.x+m.v*deriv.y);
     float n=clamp(d/.009+.985,-.999,.999);
     vec3 normal=m.n*sqrt(1.-n*n)+n*tangent;
     vec3 metal=environment(reflect(m.d,normal),vec3(m.p,.0))*.97;
     vec3 wall=environment(reflect(m.d,tangent),vec3(m.p,.0))*(.36+.44*line(b,.003));
     metal=mix(metal,wall,smoothstep(-px,px,d+.0008));
     metal+=pearl*(.9*line(d+.0168,.0021)+.72*line(d+.0037,.0018)+.57*line(b,.0015));
     metal*=1.-.91*bell(d+.0193,.0018);
     image=mix(image,metal,rim);
   }
   outLight+=T*cover*image;
   T*=1.-cover;
 }
 // Cobalt disc in transmission. The second boundary is visible at grazing angles.
 vec3 discPos=vec3(-.232-parting-orbit*.155+.024*pulse.x,.003+.011*pulse.y,-.207);
 Plane disc=meet(q,discPos,-.51-orbit*.68,-.08,0.,.037);
 float rad=.268;
 float ca=length(disc.p)-rad,cb=length(disc.back)-rad;
 float c=smoothstep(-px,px,-min(ca,cb));
 if(c>0.){
   float x=disc.p.x-.41*disc.p.y+.103*sway;
   vec3 redir=refract(disc.d,disc.n,.656);
   vec2 trans=q+redir.xy*.049;
   vec3 source=backplate(trans);
   float band=bell(x+.126,.062);
   float lobe=bell(disc.p.y+.245,.109);
   vec3 cobalt=vec3(.012,.065,.51)+vec3(.038,.24,.49)*(1.-disc.p.y*2.3);
   vec3 glass=source*cobalt+blue*.14;
   glass+=ice*(.124*band+.08*lobe+.112*bell(x-.09,.048));
   glass+=vec3(.16,.27,.54)*bell(ca+.026,.015)*smoothstep(.0,.13,disc.p.y);
   glass+=vec3(.26,.32,.5)*bell(x+.185,.008)*(1.-smoothstep(-.2,.12,disc.p.y));
   glass*=1.-.39*bell(d,.036);
   glass*=1.-.55*bell(length(disc.p-vec2(.24,0.)),.195);
   float outer=smoothstep(-.004,0.,ca),inner=bell(cb,.003);
   vec3 border=blue*.34+blue*inner*.67+ice*line(ca,.0013);
   glass=mix(glass,border,outer)+ice*(line(ca+.003,.0019)*.74+.39*inner);
   outLight+=T*glass*c;
   T*=1.-c;
 }
 vec3 floorLight=backplate(q);
 float ao=bell(q.y-.347,.026)*bell(q.x,.325)+.52*bell(q.y-.31,.111)*bell(q.x,.38);
 floorLight*=1.-.41*ao*(1.-focus);
 outLight+=T*floorLight;
 #ifdef PREVIEW
 objectAlpha=clamp1(1.-T.g+.35*ao);
 #endif
 float y=m.p.y+.186+.064*sin(time*.83);
 // The flare sources are tied to the polished rim, not screen coordinates.
 outLight+=pearl*line(d+.009,.016)*(.54*bell(y,.058)+.44*bell(m.p.y-.22,.048));
 if(abs(d)<.12 && m.p.x<-.05){
   float glow=pow(max(0.,cos(time*1.72)),6.);
   outLight+=gloss(vec2(d+.009,y),glow*.84);
 }
 if(abs(d)<.14&&m.p.x>.0){
   float glow=pow(max(0.,cos(time*1.56+2.55)),6.);
   outLight+=gloss(vec2(d+.009,m.p.y-.227+.053*pulse.y),glow*.82);
 }
 return outLight;
}
void main() {
 
 vec2 xy=(uv-mix(origin,vec2(.5),smoothstep(.0,.82,dolly)))*res/(span*zoom);
 float focus=smoothstep(.045,.97,dolly);
 float px=.86/(span*zoom);
 float floorY=.338;
 bool ground=xy.y>floorY;
 vec2 ray=xy;
 if(ground){
   ray.y=2.*floorY-ray.y;
   ray.x+=.00135*sin(uv.y*692.)+.0009*(ripple(floor(uv*res))-.5);
 }
 vec3 color=scene(ray,turn*(1.-focus),focus,px);
 if(ground){
   vec3 floorColor=backplate(xy);
   float y=xy.y-floorY;
   float streak=bell(xy.x-.34+y*.95,.182)*exp(-17.*y);
   float blueCast=bell(xy.x+.244+y*1.48,.183)*exp(-8.*y);
   float ao=bell(xy.x,.34)*exp(-y*32.);
   floorColor*=1.-.23*ao;
   floorColor=mix(floorColor,blue,blueCast*.39);
   floorColor+=vec3(.245,.375,.385)*(.5+.5*cos((xy.x+1.25*y)*275.))*streak;
   color=mix(floorColor,color,.41*exp(-14.*y));
   color=mix(color,pearl,.47*smoothstep(.04,.21,y));
   color=mix(color,vec3(.99,.994,1.),smoothstep(.15,.55,y));
 }
 #ifdef PREVIEW
 float d=max(0.,xy.y-floorY);
 float opacity=ground?max(.46*objectAlpha*exp(-13.*d),bell(xy.x,.38)*exp(-13.*d)*.6):objectAlpha;
 vec3 sharp=clamp(1.-(1.-color)/max(opacity,.00001),0.,1.);
 outColor=vec4(sharp,opacity);
 #else
 outColor=vec4(color,1.);
 #endif
}
