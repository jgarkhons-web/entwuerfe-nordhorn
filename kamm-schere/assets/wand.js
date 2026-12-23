// Plakatwand: zwei Farbflächen mit schräger Kante, Rasterpunkte, Schnitt zum nächsten Plakat. Echter Schatten und Schattenfigur verschmelzen.
window.Wand=(b,zw)=>{const T=THREE,F=h=>new T.Color(h),U={uA0:{value:F(0)},uB0:{value:F(0)},uA1:{value:F(0)},uB1:{value:F(0)},uSA0:{value:F(0)},uSB0:{value:F(0)},uSA1:{value:F(0)},uSB1:{value:F(0)},uL0:{value:new T.Vector4()},uL1:{value:new T.Vector4()},uW:{value:new T.Vector4(0,1,-99,0)},uNorm:{value:1},uFig:{value:0},uFP:{value:new T.Vector4(0,0,1,0)},uFX:{value:new T.Vector4()}};
const m=new T.MeshLambertMaterial({color:0xffffff});m.toneMapped=false;
m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
s.fragmentShader=`varying vec3 vW; uniform vec3 uA0,uB0,uA1,uB1,uSA0,uSB0,uSA1,uSB1; uniform vec4 uL0,uL1,uW,uFP,uFX; uniform float uNorm; uniform int uFig;
float ks(vec2 p,float r){return length(p)-r;}
float el(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y)*(k<1.?1.:k/length(p/(r*r))/min(r.x,r.y)*k/k);}
float ka(vec2 p,vec2 a,vec2 b,float r,float q){vec2 u=p-a,v=b-a;float h=clamp(dot(u,v)/dot(v,v),0.,1.);return length(u-v*h)-mix(r,q,h);}
float su(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float tp(vec2 p,float h,float u,float o){p.x=abs(p.x);vec2 a=vec2(u,-h),c=vec2(o,h),e=c-a,q=p-a;float f=dot(q,normalize(vec2(e.y,-e.x)));return max(f,abs(p.y)-h);}
// Figuren, x = Abstand (innen negativ), y = Loch (innen negativ)
vec2 figur(vec2 p){float d=9.,l=9.;
if(uFig==1){d=ks(p,1.12);d=su(d,ka(p,vec2(.45,-.35),vec2(1.05,-1.9),.62,.42),.5);d=su(d,ka(p,vec2(1.05,-1.9),vec2(.75,-3.1),.42,.75),.6);d=su(d,el(p-vec2(1.9,-3.9),vec2(2.7,1.25)),.9);d=su(d,ka(p,vec2(.35,.9),vec2(1.35,1.55),.2,.02),.25);d=min(d,ka(p,vec2(.55,.75),vec2(1.7,1.12),.17,.02));l=ks(p-vec2(-.42,.30),.17);l=max(l,-ks(p-vec2(-.47,.30),.075));}
else if(uFig==2){float R=1.02,w=.15;vec2 a=vec2(-.68,-.08),c=vec2(.68,.1);float r1=abs(ks(p-a,R))-w,r2=abs(ks(p-c,R))-w;vec2 k1=vec2(-.1,.76),k2=vec2(.1,-.76);float g1=max(r2-.075,ks(p-k1,.42)),g2=max(r1-.075,ks(p-k2,.42));d=min(max(r1,-g1),max(r2,-g2));
vec2 s=p-c-vec2(.42,1.38);s=mat2(.94,.34,-.34,.94)*s;float st=max(abs(s.x)*.72+max(-s.y,0.)*.78-.27,s.y-.15);st=max(st,abs(s.x)-.36);d=min(d,st);l=max(abs(s.y-.02)-.018,abs(s.x)-.27);}
else if(uFig==3){float o=max(uFX.x,.03);vec2 q=vec2(p.x,p.y/o);float R=2.35,h=1.32,m1=max(ks(q-vec2(0,-h),R),ks(q-vec2(0,h),R));float lid=abs(m1)-.10;float ir=max(ks(p-uFX.yz,.80),m1*o);d=min(lid*mix(.6,1.,o),ir);d=min(d,ka(p,vec2(1.9,0.),vec2(2.35,.42),.09,.01));l=max(ks(p-uFX.yz-vec2(-.26,.28),.2),m1*o);l=min(l,max(abs(ks(p-uFX.yz,.50))-.028,m1*o));}
else if(uFig==4){float w=2.15;d=max(max(abs(p.x)-w-p.y*.10,-p.y),p.y-.62);for(int i=0;i<5;i++){float x=(float(i)-2.)*(w*.5),h=1.55+(i==2?.55:(i==1||i==3)?.18:-.1);vec2 q=p-vec2(x*1.06,.5);float t=max(abs(q.x)*.93+q.y*.34*1.55/h-.56,-q.y);d=min(d,t);d=min(d,ks(p-vec2(x*1.06+x*.05,h+.72),.17));}for(int i=0;i<5;i++)l=min(l,abs(p.x-(float(i)-2.)*w*.44)+abs(p.y-.3)-.17);}
else if(uFig==5){d=tp(p-vec2(0,-3.6),3.8,1.75,.80);d=min(d,max(el(p-vec2(0,-.12),vec2(.98,.92)),-p.y-.16));d=min(d,ka(p,vec2(.7,.1),vec2(2.35,-4.6),.07,.10));d=min(d,ka(p,vec2(1.05,-2.9),vec2(1.95,-3.35),.045,.045));l=max(abs(p.x+.05)-.17,abs(p.y+1.75)-.24);l=min(l,max(abs(p.x-.1)-.17,abs(p.y+3.)-.24));}
else if(uFig==6){float w1=.31+uFX.x+uFX.y,w2=-.29-uFX.x+uFX.y;vec2 o1=1.72*vec2(-sin(w1),cos(w1)),o2=1.78*vec2(-sin(w2),cos(w2));float oh=min(ka(p,o1*.3,o1*1.02,.24,.40),ka(p,o2*.3,o2*1.02,.24,.40));d=el(p-vec2(-.05,-.1),vec2(.95,.86));d=su(d,oh,.12);d=su(d,el(p-vec2(-.55,-.28),vec2(.62,.5)),.3);d=su(d,el(p-vec2(.75,-2.45),vec2(1.55,1.75)),.7);d=su(d,ks(p-vec2(2.45,-3.2),.52),.12);d=su(d,ka(p,vec2(-.3,-2.),vec2(-.95,-2.55),.34,.26),.2);l=ks(p-vec2(-.42,.06),.13);l=min(l,min(ka(p,o1*.78,o1*1.04,.10,.17),ka(p,o2*.78,o2*1.04,.10,.17)));l=min(l,ka(p,vec2(-.75,-.42),vec2(-1.75,-.25),.018,.006));l=min(l,ka(p,vec2(-.75,-.5),vec2(-1.72,-.62),.018,.006));}
return vec2(d,l);}
`+s.fragmentShader.replace('#include <opaque_fragment>',`vec2 P=vW.xy;float s=smoothstep(.22,.78,clamp(reflectedLight.directDiffuse.r/uNorm,0.,1.));
mat2 dr=mat2(.866,.5,-.5,.866);vec2 z=dr*P/.125;float pk=(sin(z.x*6.2832)*sin(z.y*6.2832)*.5+.5);
float aa=length(fwidth(P));if(uFig>0){vec2 q=(P-uFP.xy)/uFP.z,f=figur(q)*uFP.z;if(uFig==2)s=mix(s,1.,(1.-smoothstep(2.3,2.45,length(q-vec2(.1,.3))))*uFP.w);float gr=(1.-uFP.w)*2.6;float d=f.x+gr+(uFP.w<1.?(.35*sin(q.x*3.1+uFP.w*5.)*sin(q.y*2.7)*(1.-uFP.w)):0.);float w=.035+aa;s=min(s,smoothstep(-w,w,d));s=max(s,(1.-smoothstep(-.02-aa,.02+aa,f.y))*smoothstep(.8,1.,uFP.w));}

vec3 c0,c1;float d0=dot(P,uL0.xy)-uL0.z,d1=dot(P,uL1.xy)-uL1.z;
float e0=smoothstep(-aa,aa,d0-uL0.w*step(.001,uL0.w)*(.04+pk*pk)),e1=smoothstep(-aa,aa,d1-uL1.w*step(.001,uL1.w)*(.04+pk*pk));
c0=mix(mix(uSB0,uB0,s),mix(uSA0,uA0,s),e0);c1=mix(mix(uSB1,uB1,s),mix(uSA1,uA1,s),e1);
float wd=dot(P,uW.xy),wq=dot(P,vec2(-uW.y,uW.x));if(uW.w>1.5)wd=abs(wd);else if(uW.w>.5){float y=wq/.42;float zf=smoothstep(.13,.19,abs(fract(y)-.5));wd+=zf*1.25;}
float wi=1.-smoothstep(-aa,aa,wd-uW.z);vec3 c=mix(c0,c1,wi);
outgoingLight=c;
#include <opaque_fragment>`)};
const n=new T.Mesh(new T.PlaneGeometry(120,90),m);n.position.z=zw;n.receiveShadow=true;b.szene.add(n);return{U,netz:n}};
