// Haarband: Fläche entlang einer Linie. mitte[i], halb[i] (halbe Breite als Vektor) füllt die Szene, fertig(a,e) zeigt nur den Abschnitt a..e (Bogenlänge).
window.Bandstoff=(farbe,{glanz=.36,fein=30,tief=.66,hell=1.22,rippe=.6}={})=>{const T=THREE,m=new T.MeshPhysicalMaterial({color:farbe,roughness:glanz,metalness:0,side:T.DoubleSide});
const kopf='varying vec2 vB; varying vec3 vQ; float zuf(float n){return fract(sin(n*91.17)*4375.85);}\n'+
// Strähnen: je Haar eigene Helligkeit und eigene Länge am Rand
'float haar(vec2 b,float k){float u=b.x*k,q=smoothstep(.35,.95,fwidth(u)),i=floor(u),f=fract(u),w=sin(b.y*(1.1+zuf(i)*1.7)+zuf(i+7.)*40.)*.5+.5;return mix(mix(zuf(i+floor(b.y*.13+zuf(i)*9.)),w,.45)*(1.-pow(abs(f*2.-1.),3.)*.55),.45,q);}\n';
const rand='float rd=min(vB.x,1.-vB.x),ha=floor(vB.x*46.);if(rd<.10+.05*sin(vB.y*2.3+ha)&&zuf(ha+floor(vB.y*1.4+zuf(ha)*5.))>.30+rd*7.)discard;';
m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 band; attribute vec3 quer; varying vec2 vB; varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=band; vQ=normalMatrix*quer;');
s.fragmentShader=kopf+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n${rand}float h1=haar(vB,${fein.toFixed(1)}),h2=haar(vB*vec2(1.,.6)+3.,11.);diffuseColor.rgb*=mix(${tief.toFixed(2)},${hell.toFixed(2)},h1*.5+h2*.5);`)
.replace('#include <normal_fragment_maps>',`if(dot(normal,vViewPosition)<0.)normal=-normal;{float e=.008;float g=(haar(vB+vec2(e,0),${fein.toFixed(1)})-haar(vB-vec2(e,0),${fein.toFixed(1)}))*.42+(haar((vB+vec2(e,0))*vec2(1.,.6)+3.,11.)-haar((vB-vec2(e,0))*vec2(1.,.6)+3.,11.))*.5;normal=normalize(normal-normalize(vQ)*g*${rippe.toFixed(2)});}`)
.replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*(.75+.6*h2);')};return m};
window.Haarband=(szene,n,stoff)=>{const T=THREE,Q=5,g=new T.BufferGeometry(),po=new Float32Array(n*Q*3),no=new Float32Array(n*Q*3),qu=new Float32Array(n*Q*3),ba=new Float32Array(n*Q*2),ix=[];
for(let i=0;i<n-1;i++)for(let j=0;j<Q-1;j++){const a=i*Q+j;ix.push(a,a+Q,a+1,a+1,a+Q,a+Q+1)}
const at=(k,a,s)=>{const b=new T.BufferAttribute(a,s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b},AP=at('position',po,3),AN=at('normal',no,3),AQ=at('quer',qu,3),AB=at('band',ba,2);g.setIndex(ix);
const netz=new T.Mesh(g,stoff);netz.frustumCulled=false;netz.castShadow=netz.receiveShadow=true;szene.add(netz);
const mitte=new Float32Array(n*3),halb=new Float32Array(n*3),L=new Float32Array(n);
return{netz,mitte,halb,n,laenge(){for(let i=1;i<n;i++){const k=i*3;L[i]=L[i-1]+Math.hypot(mitte[k]-mitte[k-3],mitte[k+1]-mitte[k-2],mitte[k+2]-mitte[k-1])}return L[n-1]},L,
fertig(a,e,spitze=.35,versatz=0){netz.visible=e-a>.02;if(!netz.visible)return;let i0=0,i1=n-1;while(i0<n-2&&L[i0+1]<a)i0++;while(i1>1&&L[i1-1]>e)i1--;
for(let i=0;i<n;i++){const c=Math.min(i1,Math.max(i0,i)),k=c*3,v=Math.max(0,c-1)*3,z=Math.min(n-1,c+1)*3,s=Math.min(e,Math.max(a,L[c]));
let tx=mitte[z]-mitte[v],ty=mitte[z+1]-mitte[v+1],tz=mitte[z+2]-mitte[v+2],hx=halb[k],hy=halb[k+1],hz=halb[k+2],f=Math.min(1,(s-a)/spitze,(e-s)/spitze);f=Math.sqrt(Math.max(0,f));const hl=Math.hypot(hx,hy,hz)||1e-6;
let nx=hy*tz-hz*ty,ny=hz*tx-hx*tz,nz=hx*ty-hy*tx;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
for(let j=0;j<Q;j++){const u=j/(Q-1)*2-1,q=(i*Q+j)*3,w=u*f,b=(1-u*u)*hl*.22*f;po[q]=mitte[k]+hx*w+nx*b;po[q+1]=mitte[k+1]+hy*w+ny*b;po[q+2]=mitte[k+2]+hz*w+nz*b;
const y=u*.62/hl;let ax=nx+hx*y,ay=ny+hy*y,az=nz+hz*y;const al=Math.hypot(ax,ay,az);no[q]=ax/al;no[q+1]=ay/al;no[q+2]=az/al;qu[q]=hx/hl;qu[q+1]=hy/hl;qu[q+2]=hz/hl;const p=(i*Q+j)*2;ba[p]=j/(Q-1);ba[p+1]=s+versatz}}
AP.needsUpdate=AN.needsUpdate=AQ.needsUpdate=AB.needsUpdate=true}}};
