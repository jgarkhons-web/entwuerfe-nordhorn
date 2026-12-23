// Pas de deux: alles ist eine Funktion von t (Scrollweg 0..1) und einer ruhigen Eigenbewegung. Drehbuch: _quellen/Kamm & Schere/drehbuch.md
window.Tanz=async(b,{hoch,grob})=>{
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),G=Math.PI/180,kl=(x,a=0,e=1)=>Math.min(e,Math.max(a,x)),st=(x,a,e)=>kl((x-a)/(e-a)),we=x=>x*x*x*(x*(x*6-15)+10),li=(a,e,x)=>a+(e-a)*x;
const ROT='#d20f1a',DR='#7d060c',SW='#0b0a0c',WE='#f3f0ea',GR='#b4aca4',N=8,mo=i=>i/(N-1),TH=9*G,ZW=-2.4,h=hoch;
const m=await Modell(b,MODELL),teile={K:[],A:[],B:[],S:[]};m.liste.forEach(e=>teile[e.name[0]].push(e));m.U.uLos.value=1;
b.r.toneMapping=T.ACESFilmicToneMapping;b.r.toneMappingExposure=1.05;
b.studio([[[-4,7,5],[7,2.2],10],[[7,1.5,4],[1.1,8],11],[[-8,0,2],[1.6,9],5,0xffffff],[[0,-7,3],[9,3],1.6,0xff2418],[[2,3,-8],[12,5],.9,0xff3020],[[0,1,9],[3.4,.5],6],[[3,-3,8],[5,5],1.1]],0x3b3536);
const licht=new T.DirectionalLight(0xffffff,3.1);licht.castShadow=true;licht.shadow.mapSize.setScalar(grob?1536:2048);licht.shadow.radius=grob?2:3;licht.shadow.normalBias=.02;licht.shadow.bias=-.0006;Object.assign(licht.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:46});b.szene.add(licht,licht.target);
const w=Wand(b,ZW),U=w.U;
// ---- Plaetze: Worte [Moment, Text, wer, von, bis, Farbe, x, y, Groesse]; Paar [x,y,z, rollen, nicken, um die eigene Achse, Groesse, offen]
const WORTE=(h?[[0,'Kamm','K',0,1,WE,-2.75,3.55,.80],[0,'& Schere','S',0,1,WE,-2.8,1.35,.655],[1,'Länger','K',.62,.92,ROT,-2.75,3.1,.80],[2,'Kürzer','S',.62,.92,WE,-2.75,3.1,.80],[3,'Hoch','K',.60,.8,SW,-2.75,3.0,.655],[3,'zeit','S',.74,.94,SW,.3,3.48,.655],[4,'Schön','K',.62,.92,WE,-2.7,2.9,.93],[5,'Meisterin','S',.62,.92,WE,-2.8,2.6,.585],[6,'Gildehaus','K',.62,.92,WE,-2.8,-4.35,.555],[7,'Bis bald','S',.62,.92,WE,-2.8,3.1,.70]]
:[[0,'Kamm','K',0,1,WE,-6.55,.55,1.12],[0,'& Schere','S',0,1,WE,-6.2,-2.45,1.0],[1,'Länger','K',.62,.92,ROT,-6.35,-.75,1.15],[2,'Kürzer','S',.62,.92,WE,-6.5,-.75,1.0],[3,'Hoch','K',.60,.8,SW,-6.5,-.95,1.02],[3,'zeit','S',.74,.94,SW,-1.75,-.2,1.02],[4,'Schön','K',.62,.92,WE,-6.4,-.85,1.16],[5,'Meisterin','S',.62,.92,WE,-6.6,-2.0,.86],[6,'Gildehaus','K',.62,.92,WE,-6.6,-3.75,.82],[7,'Bis bald','S',.62,.92,WE,-6.5,-.7,1.05]]);
const P=h?{K:[[-1.15,-2.1,.3,-22,8,18,.82],[1.2,-2.0,.5,-62,10,20,.80],[-1.35,-4.75,-.3,72,0,24,.55],[.3,-.55,-.7,52,0,-12,.8],[.0,-1.25,.3,96,0,0,.86],[-.25,-.6,.3,96,0,0,.86],[.25,.35,.3,20,0,0,.84],[-1.95,-2.7,.2,24,6,-20,.66]],
S:[[1.15,-1.9,.6,20,0,-16,.80,.42],[1.5,-4.2,.4,28,0,-20,.6,.3],[-.35,-1.15,.3,-86,0,0,.80,.5],[-1.25,-3.2,.4,-84,0,0,.72,.0],[.15,-.05,.3,83,0,0,.58,.04],[1.3,-3.2,.5,24,0,-18,.74,.5],[.25,.35,.75,-70,0,0,.84,.0],[-.35,-1.7,.4,4,0,0,.82,.5]]}
:{K:[[3.2,.35,.3,-24,8,20,.98],[5.0,.55,.5,-24,10,22,.96],[1.9,-3.3,-.4,76,0,24,.62],[4.0,.75,-.8,52,0,-12,.92],[3.4,.95,.3,97,0,0,.98],[3.5,2.35,.3,99,0,0,.96],[3.75,1.35,.3,20,0,0,.98],[1.75,2.75,.2,62,6,-24,.66]],
S:[[5.65,-.05,.7,17,0,-18,.98,.32],[2.6,-2.5,.4,58,0,-24,.74,.35],[2.45,1.5,.3,-84,0,0,1.0,.5],[-1.3,-2.45,.4,-84,0,0,.80,.0],[3.0,3.35,-.6,83,0,0,.76,.04],[5.9,-1.9,.5,14,0,-18,.78,.5],[3.75,1.35,.8,-70,0,0,.98,.0],[3.15,.55,.4,3,0,0,.95,.5]]};
// Tanz zwischen den Momenten: [Radius, Drehsinn, Pirouette Kamm, Rolle Kamm, Pirouette Schere, Rolle Schere]
const TA=[[0,1,0,0,0,0],[2.0,-1,360,-360,-360,360],[1.9,1,360,0,360,-360],[2.1,-1,-360,360,360,0],[1.8,1,360,-360,-360,360],[2.2,-1,360,360,-360,-360],[1.9,1,-360,0,360,360]];
TA[0]=[2.0,1,360,360,-360,-360];TA[1]=[0,1,0,0,0,0];
const KAM=h?[[0,0,-.35,0,30,-4,1,0,0,0],[.075,.2,-.3,0,27,20,6,0,0,0],[mo(1),0,-.35,0,30,3,0,0,0,0],[.198,0,.1,0,9.5,-34,12,-10,0,0],[.214,0,0,0,8.6,-40,14,-12,0,0],[.25,0,-.3,0,27,8,2,0,0,0],[mo(2),0,-.35,0,30,3,0,0,0,0],[.36,0,-.3,0,26,-20,6,0,0,0],[mo(3),0,-.35,0,30,-3,0,0,0,0],[.5,0,-.3,0,26,20,5,0,0,0],[mo(4),0,-.35,0,30,0,0,0,0,0],[.645,0,-.3,0,26,-20,6,0,0,0],[mo(5),0,-.35,0,30,3,0,0,0,0],[.785,0,-.3,0,26,18,6,0,0,0],[mo(6),0,-.35,0,30,0,0,0,0,0],[.925,0,-.3,0,26,-18,4,0,0,0],[1,0,-.35,0,30,0,0,0,0,0]]
:[[0,0,0,0,19.6,-5,1,0,0,0],[.075,.6,.2,0,16.5,24,7,0,0,0],[mo(1),0,0,0,19.6,4,0,0,0,0],[.198,.1,.1,0,6.4,-36,13,-12,0,0],[.214,.1,0,0,5.7,-42,15,-14,0,0],[.25,0,0,0,17,10,3,0,0,0],[mo(2),0,0,0,19.6,3,0,0,0,0],[.36,.3,0,0,16,-24,7,0,0,0],[mo(3),0,0,0,19.6,-3,0,0,0,0],[.5,.3,.2,0,16,24,6,0,0,0],[mo(4),0,0,0,19.6,0,0,0,0,0],[.645,.4,.2,0,16,-24,7,0,0,0],[mo(5),0,0,0,19.6,4,0,0,0,0],[.785,.4,.2,0,16,22,6,0,0,0],[mo(6),0,0,0,19.6,0,0,0,0,0],[.925,.3,0,0,16,-22,5,0,0,0],[1,0,0,0,19.6,0,0,0,0,0]];
// Wand je Moment: [Farbe oben, unten, Schatten oben, unten, Winkel der Kante, Abstand, Raster]
const WA=h?[[ROT,SW,DR,'#000',24,-5.2,0],[WE,ROT,GR,DR,-28,-4.9,1.6],[SW,ROT,'#000',DR,16,1.2,0],[WE,ROT,'#8a8078',DR,20,-6.0,1.3],[ROT,SW,DR,'#000',-20,-5.7,0],[SW,ROT,'#000',DR,9,1.7,0],[WE,ROT,SW,DR,9,-2.6,0],[ROT,SW,DR,'#000',-28,-5.6,0]]
:[[ROT,SW,DR,'#000',38,-5.6,0],[WE,ROT,GR,DR,-34,-4.6,1.8],[SW,ROT,'#000',DR,63,-.35,0],[WE,ROT,'#8a8078',DR,30,-5.9,1.5],[ROT,SW,DR,'#000',-38,-5.2,0],[SW,ROT,'#000',DR,63,-.1,0],[WE,ROT,SW,DR,7,-1.05,0],[ROT,SW,DR,'#000',-38,-5.3,0]];
// Schnitt zur naechsten Wand: [Winkel, Art 0 glatt 1 Kammzaehne 2 von der Mitte auf, von, bis]
const SN=[[-60,1,.26,.60],[-8,2,.50,.66],[40,0,.26,.6],[-50,1,.26,.6],[70,0,.26,.6],[-35,1,.26,.6],[55,0,.26,.6]];
const wandFuell=(k,i)=>{const a=WA[i];['uA','uB','uSA','uSB'].forEach((n,j)=>U[n+k].value.set(a[j]));U['uL'+k].value.set(-Math.sin(a[4]*G),Math.cos(a[4]*G),a[5],a[6])};
// ---- Worte als Haarbaender
const stoffe={},bst=(f,k='')=>stoffe[f+k]||=Bandstoff(f,{glanz:f===SW?.3:.4}),VB=90,NIB=38*G,co=Math.cos(TH),si=Math.sin(TH);
const worte=WORTE.map(([mom,text,wer,von,bis,farbe,x,y,s])=>{const{p,z}=bandwort(text),C=kurve(p,grob?4:6),n=C.length,B=Haarband(b.szene,n+VB,bst(farbe)),ZZ=ZW+.42,lage=(a,c)=>[x+(a*co-c*si)*s,y+(a*si+c*co)*s];
C.forEach((q,i)=>{const a=C[Math.max(0,i-1)],e=C[Math.min(n-1,i+1)],l=Math.hypot(e[0]-a[0],e[1]-a[1])||1,dx=(e[0]-a[0])/l,dy=(e[1]-a[1])/l,ab=Math.abs(-dy*Math.cos(NIB)+dx*Math.sin(NIB)),br=.33*(.10+.90*kl(q[2]))*(.42+.58*ab)/2*s,[X,Y]=lage(q[0],q[1]),k=i*3;B.mitte[k]=X;B.mitte[k+1]=Y;B.mitte[k+2]=ZZ+.34*i/n+.05*Math.sin(i*.21);
const nx=-dy*co-dx*si,ny=-dy*si+dx*co;B.halb[k]=nx*br;B.halb[k+1]=ny*br;B.halb[k+2]=br*.35*Math.sin(i*.13)});
const zus=z.map(([a,c,l,r])=>{const Z=Haarband(b.szene,7,bst(farbe)),[X,Y]=lage(a,c),w=r*G+TH;for(let i=0;i<7;i++){const u=(i/6-.5)*l*s,k=i*3;Z.mitte[k]=X+Math.cos(w)*u;Z.mitte[k+1]=Y+Math.sin(w)*u;Z.mitte[k+2]=ZZ+.42;Z.halb[k]=-Math.sin(w)*.13*s;Z.halb[k+1]=Math.cos(w)*.13*s;Z.halb[k+2]=0}Z.l=Z.laenge();return Z});
B.laenge();const ruhe=B.mitte.slice(0,n*3);return{mom,wer,von,bis,B,n,zus,ruhe,lang:B.L[n-1],anf:V(ruhe[0],ruhe[1],ZZ+1.1),s,farbe:new T.Color(farbe)}});
const wort=(wer,mom)=>worte.find(a=>a.wer===wer&&a.mom===mom);
// ---- Haltungen
const ANS={K:V(-.22,2.16,0),S:V(.60,2.30,0)},E=new T.Euler(),qa=new T.Quaternion(),va=V(),dreh=(o,q)=>q.setFromEuler(E.set(o[4]*G,o[5]*G,o[3]*G,'ZXY')),zeit={t:0,m:0,e:1,schnapp:0,wirbel:0};
const ansatz=(wer,o,z)=>z.copy(ANS[wer]).multiplyScalar(o[6]).applyQuaternion(dreh(o,qa)).add(va.set(o[0],o[1],o[2]));
const misch=(a,c,x)=>a.map((v,i)=>li(v,c[i],x)),z1=V(),z2=V();
const schreib=(wer,W,f)=>{const r=P[wer][W.mom],o=r.slice(),e=f*f*(3-2*f),rest=1-e;o[3]+=rest*(wer==='K'?-34:30);o[5]+=rest*150;ansatz(wer,r,z1);
z1.lerp(W.anf,rest);z1.y+=(.85*Math.sin(f*Math.PI*3.4)+1.2)*rest*W.s*Math.min(1,f*6);z1.z+=1.2*Math.sin(Math.PI*f);ansatz(wer,o,z2);o[0]+=z1.x-z2.x;o[1]+=z1.y-z2.y;o[2]+=z1.z-z2.z;return o};
const SCH=.575; // Augenblick des Schnitts im Uebergang 1
const GE={K:[-1.2,h?4.4:4.1,0,-38,0,10,.9],S:[1.02,0,0,-90,0,0,.92,1.05],S0:[7,-1.5,1.5,-60,0,-120,.92,.6]};
const haltung=(wer,t)=>{t=kl(t);const x=t*(N-1),i=Math.min(N-2,Math.floor(x)),g=x-i,a=P[wer][i],c=P[wer][i+1];let o;
if(i===0&&zeit.e<1){const W=wort(wer,0);o=schreib(wer,W,wer==='K'?st(zeit.e,.02,.5):st(zeit.e,.36,.98));if(wer==='S'){const y=1-we(st(zeit.e,0,.36));o[0]+=9*y;o[1]+=3*y;o[3]+=240*y}return o}
const W=wort(wer,i+1),k=TA[i],s0=.2,s1=W?W.von:.9;
if(i===1){ // der Schnitt
if(wer==='K')o=g<.5?misch(a,GE.K,we(st(g,.18,.42))):misch(GE.K,c,we(st(g,.64,.92)));
else if(g<W.von){o=g<.62?misch(misch(a,GE.S0,we(st(g,.15,.3))),GE.S,we(st(g,.28,.46))):misch(GE.S,schreib('S',W,0),we(st(g,.62,W.von)));if(g>.46)o[7]=li(1.05,-.02,st(g,.545,SCH)**2)+.5*we(st(g,SCH+.02,.64))}
else o=schreib('S',W,st(g,W.von,W.bis))}
else{o=W?(g<W.von?misch(a,schreib(wer,W,0),we(st(g,s0,s1))):schreib(wer,W,st(g,W.von,W.bis))):misch(a,c,we(st(g,s0,s1)));
const u=st(g,s0,.60),y=we(u),r=Math.sin(Math.PI*u)**1.2*k[0]*(h?.62:1),f=(wer==='K'?0:Math.PI)+k[1]*2*Math.PI*y,j=wer==='K'?2:4,mit=Math.sin(Math.PI*u)*.55;
o[0]=li(o[0],0,mit*.5)+r*Math.cos(f);o[1]=li(o[1],h?-.6:.2,mit)+r*.72*Math.sin(f);o[2]+=r*.75*Math.sin(f+1.2)+Math.sin(Math.PI*u)*1.1;
o[5]+=k[j]*y;o[3]+=k[j+1]*y}
if(wer==='S'&&o[7]===undefined)o[7]=.3;return o};
const nahe=(t,i,a=.024,e=.045)=>1-we(st(Math.abs(t-mo(i)),a,e));
const leben=(wer,t,o)=>{const m=zeit.m,p=wer==='K'?0:2;let r=0;for(let i=0;i<N;i++)r=Math.max(r,nahe(t,i));o[3]+=r*1.6*Math.sin(m*.9+p);o[1]+=r*.07*Math.sin(m*1.2+p);o[5]+=r*4*Math.sin(m*.7+p*1.7)+zeit.wirbel*(wer==='K'?1:-1);
const mu=nahe(t,6);o[3]-=mu*zeit.muehle;
if(wer==='S'){const an=nahe(t,2)*.42*(.5+.5*Math.sin(m*2.6))*(Math.sin(m*.8)>-.25?1:.2)+nahe(t,7)*.16*Math.sin(m*1.9)+nahe(t,0)*.10*Math.sin(m*1.4)+nahe(t,1)*.1*Math.sin(m*1.7);o[7]=Math.max(-.02,o[7]*(1-nahe(t,2)*.75)+an);o[7]=li(o[7],-.02,zeit.schnapp)}return o};
zeit.muehle=0;
const qb=new T.Quaternion(),qc=new T.Quaternion(),zA=new T.Vector3(0,0,1),pv=V(),sv=V();
const stelle=(gr,o,w)=>{dreh(o,qa);qb.copy(qa);if(w)qb.multiply(qc.setFromAxisAngle(zA,w));for(const e of teile[gr]){pv.copy(e.p).multiplyScalar(o[6]).applyQuaternion(qb).add(va.set(o[0],o[1],o[2]));qc.copy(qb).multiply(e.q);m.setze(e,pv,qc,sv.copy(e.s).multiplyScalar(o[6]))}};
// ---- Schleppen: jeder zieht ein Band hinter sich her, das seiner Bahn folgt
const NS=grob?44:64,schl={};for(const k of['K','S']){const f=new T.Color();schl[k]={B:Haarband(b.szene,NS,Bandstoff(0xffffff)),f}}
const quer=V(),tan=V(),X=V(),rq=V();
const schleppe=(wer,t,sicht)=>{const{B}=schl[wer],p=wer==='K'?0:3,m=zeit.m;
for(let i=0;i<NS;i++){const u=i/(NS-1),k=i*3,o=haltung(wer,t-u*.03);if(i===0)leben(wer,t,o);ansatz(wer,o,X);const a=u*.30*(1+u),f=u*13-m*1.7+p;
B.mitte[k]=X.x+a*Math.cos(f)+u*(wer==='K'?.9:1.1);B.mitte[k+1]=X.y+a*.8*Math.sin(f)-u*u*2.1+u*.6;B.mitte[k+2]=X.z+a*Math.sin(f+.8)-u*.5}
breite(B,0,NS,.17,p);const L=B.laenge();B.fertig(0,L*sicht,.7)};
const breite=(B,von,bis,b0,p,H)=>{if(H)rq.set(...H);else rq.set(.3,.9,.3);for(let i=von;i<bis;i++){const k=i*3,a=Math.max(von,i-1)*3,c=Math.min(bis-1,i+1)*3;tan.set(B.mitte[c]-B.mitte[a],B.mitte[c+1]-B.mitte[a+1],B.mitte[c+2]-B.mitte[a+2]).normalize();rq.addScaledVector(tan,-rq.dot(tan));if(rq.lengthSq()<1e-6)rq.set(tan.y,-tan.x,.01);rq.normalize();quer.copy(rq);const d=1.0*Math.sin(p-zeit.m*.5+(i-von)*.08)*Math.min(1,(i-von)/20);X.crossVectors(tan,quer);quer.multiplyScalar(Math.cos(d)).addScaledVector(X,Math.sin(d));B.halb[k]=quer.x*b0;B.halb[k+1]=quer.y*b0;B.halb[k+2]=quer.z*b0}};
// ---- Wort schreiben und abziehen
const wortStelle=(W,t)=>{const x=t*(N-1),d=x-W.mom;let auf_=0,ab=0;
if(W.mom===0)auf_=zeit.e<1?(W.wer==='K'?st(zeit.e,.02,.46):st(zeit.e,.36,.92)):1;else auf_=st(d,W.von-1,W.bis-1);
ab=we(st(d,.17,.50));const B=W.B,an=auf_>0&&ab<1;W.zus.forEach((Z,i)=>{const s=st(auf_,.86,1)*(1-st(ab,.02,.2));Z.netz.visible=an&&s>.02;if(Z.netz.visible)Z.fertig(0,Z.l*s,.03)});if(!an){B.netz.visible=false;return}
const n=W.n,h_=auf_*(n-1),j=Math.min(n-2,Math.floor(h_)),fr=h_-j,m=zeit.m;
for(let i=0;i<n;i++){const k=i*3,q=Math.max(0,1-(h_-i)/26),hebt=auf_<1?q*q*.75:0,los=ab>0?Math.max(0,1-Math.abs(i/n-ab*1.3)/.14):0;B.mitte[k]=W.ruhe[k];B.mitte[k+1]=W.ruhe[k+1]+los*.25*Math.sin(i*.3);B.mitte[k+2]=W.ruhe[k+2]+hebt+los*.9+.025*Math.sin(m*1.5+i*.09)}
const o=leben(W.wer,t,haltung(W.wer,t));ansatz(W.wer,o,z2);const e=Math.min(n-1,j+1)*3,a=j*3,ex=li(B.mitte[a],B.mitte[e],fr),ey=li(B.mitte[a+1],B.mitte[e+1],fr),ez=li(B.mitte[a+2],B.mitte[e+2],fr),u0=Math.max(0,j-3)*3;tan.set(ex-B.mitte[u0],ey-B.mitte[u0+1],ez-B.mitte[u0+2]+.02).normalize();
if(auf_>=1)tan.set(h?.35:.9,h?-.8:.25,.5).normalize();const l=Math.hypot(z2.x-ex,z2.y-ey,z2.z-ez),r=l*.5+.3;z1.set(0,1,0).applyQuaternion(dreh(o,qa));
const p1=[ex+tan.x*r,ey+tan.y*r,ez+tan.z*r],p2=[z2.x+z1.x*r*.8,z2.y+z1.y*r*.8,z2.z+z1.z*r*.8],am=.19*Math.sqrt(l),lq=Math.hypot(z2.x-ex,z2.y-ey)||1,qx=(ey-z2.y)/lq,qy=(z2.x-ex)/lq; // Welle nur quer zur Verbindung, sonst entstehen Spitzen
for(let i=j+1;i<n;i++){const k=i*3;B.mitte[k]=ex;B.mitte[k+1]=ey;B.mitte[k+2]=ez;if(i===j+1)continue;}
for(let i=0;i<VB;i++){const u=i/(VB-1),v=1-u,k=(n+i)*3,b0=v*v*v,b1=3*v*v*u,b2=3*v*u*u,b3=u*u*u,f=u*10.5-m*1.6,s=Math.sin(Math.PI*u)*am;B.mitte[k]=ex*b0+p1[0]*b1+p2[0]*b2+z2.x*b3+s*Math.sin(f)*qx;B.mitte[k+1]=ey*b0+p1[1]*b1+p2[1]*b2+z2.y*b3+s*Math.sin(f)*qy;B.mitte[k+2]=ez*b0+p1[2]*b1+p2[2]*b2+z2.z*b3+s*1.6*Math.cos(f)}
const H0=[B.halb[a],B.halb[a+1],B.halb[a+2]];breite(B,n,n+VB,.15*W.s,1,H0);const h0=Math.hypot(...H0);for(let i=0;i<14;i++){const k=(n+i)*3,f=li(h0/(.15*W.s),1,i/14);for(let c=0;c<3;c++)B.halb[k+c]*=f}
const L=B.laenge(),ein=W.wer!=='K'?0:W.mom===3?we(st(d,-.34,-.2)):h&&W.mom===0?we(st(zeit.e,.42,.6)):0;B.fertig(ab*L,li(L,W.lang,ein),.3)};
// ---- Straehne, die durchgeschnitten wird
const NG=grob?60:90,G1=Haarband(b.szene,NG,bst(ROT,'g')),G2=Haarband(b.szene,NG,bst(ROT,'g')),NB=grob?50:90,flusen=new T.InstancedMesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-.2,0,0),V(0,.09,.03),V(.2,0,0)),8,.0075,4),new T.MeshStandardMaterial({color:ROT,roughness:.4}),NB);flusen.castShadow=true;flusen.frustumCulled=false;b.szene.add(flusen);
const M4=new T.Matrix4(),zz=n=>{const s=Math.sin(n*127.1)*43758.5;return s-Math.floor(s)};
const schnitt=t=>{const g=t*(N-1)-1,an=g>.2&&g<1;flusen.visible=an&&g>SCH;if(!an){G1.netz.visible=G2.netz.visible=false;return}
const o=leben('K',t,haltung('K',t));ansatz('K',o,z2);const el=we(st(g,.2,.42)),ta=Math.max(0,g-SCH)*1.9,Y0=-(h?9:6.5),oben=.12;
for(let i=0;i<NG;i++){const u=i/(NG-1),k=i*3,wl=.10*Math.sin(u*7-zeit.m*1.2)*(1-u);
{const Y1=ta>0?oben:Y0,y=li(z2.y,Y1,u),x=li(z2.x,0,we(kl((z2.y-y)/(z2.y-oben)))),fe=ta>0?Math.exp(-ta*5)*Math.sin(ta*34)*u*.5+u*u*Math.min(1,ta*3)*.5:0;G1.mitte[k]=x+wl-fe;G1.mitte[k+1]=y+(ta>0?u*u*Math.min(.9,ta*4):0);G1.mitte[k+2]=.02+.05*Math.sin(u*5)+fe*.6}
{const y=li(oben,Y0,u),f=ta*ta*26;G2.mitte[k]=.55*ta*(1-u)*Math.sin(u*6+ta*5)*2+.02*Math.sin(u*9);G2.mitte[k+1]=y-f-(1-u)*ta*.4;G2.mitte[k+2]=.02+ta*(1-u)*1.8*Math.cos(u*4+ta*3)}
for(const B of[G1,G2]){B.halb[k]=.24;B.halb[k+1]=0;B.halb[k+2]=.05+.05*Math.sin(u*8)}}
const L1=G1.laenge(),L2=G2.laenge(),ganz=ta>0?L1+L2:el*L1,wg=we(st(g,.6,.78));G1.fertig(L1*0,Math.min(L1,ganz)*(1-wg),ta>0||ganz<L1?.12:.0001);G2.fertig(0,ta>0?L2:0,.12,L1);
if(flusen.visible){for(let i=0;i<NB;i++){const a=zz(i),c=zz(i+50),d=zz(i+90),y=.12-ta*ta*(18+8*c)+ta*(2.6*a-.4);pv.set((a-.5)*.5+(c-.5)*ta*5,y,(d-.4)*ta*5);qc.setFromEuler(E.set(a*6+ta*9*c,c*6+ta*7,d*6+ta*5));M4.compose(pv,qc,sv.setScalar(.5+c));flusen.setMatrixAt(i,M4)}flusen.instanceMatrix.needsUpdate=true}};
// ---- Haarknoten (Hochsteckfrisur) aus ineinander gedrehten Straehnen
const knoten=new T.Group(),ARM=9,KN=[],HK=Bandstoff('#c00c16',{fein:64,tief:.10,hell:1.5,rippe:1.5,glanz:.34});b.szene.add(knoten);
for(let a=0;a<ARM+3;a++){const lo=a>=ARM,n=90,B=Haarband(knoten,n,HK),R=1.32;for(let i=0;i<n;i++){const u=i/(n-1),k=i*3;
if(lo){const s=a-ARM,y=-.75-u*(1.5+s*.35),r=.13+.09*u;B.mitte[k]=-.95+s*.34+r*Math.cos(u*17+s*2);B.mitte[k+1]=y;B.mitte[k+2]=.2+r*Math.sin(u*17+s*2);continue}
const r=R*Math.pow(1-u,.85)+.05,w=a/ARM*Math.PI*2+u*4.4,z=Math.sqrt(Math.max(0,1-(r/(R*1.04))**2))*1.02;B.mitte[k]=r*Math.cos(w)*1.04;B.mitte[k+1]=r*Math.sin(w)*.96;B.mitte[k+2]=z+.11*Math.sin(a*2.1)+.05*Math.sin(u*9+a)}
for(let i=0;i<n;i++){const k=i*3,v=Math.max(0,i-1)*3,c=Math.min(n-1,i+1)*3,u=i/(n-1);tan.set(B.mitte[c]-B.mitte[v],B.mitte[c+1]-B.mitte[v+1],B.mitte[c+2]-B.mitte[v+2]).normalize();if(lo){quer.set(.02,1,.0).addScaledVector(tan,-.6).normalize().multiplyScalar(.085)}else{X.set(B.mitte[k]*.8,B.mitte[k+1]*.8,B.mitte[k+2]+.35).normalize();quer.crossVectors(tan,X).normalize();quer.addScaledVector(X,.55).normalize().multiplyScalar(.31*Math.pow(1-u,.5)+.07)}
B.halb[k]=quer.x;B.halb[k+1]=quer.y;B.halb[k+2]=quer.z}B.l=B.laenge();KN.push(B)}
const kern=new T.Mesh(new T.SphereGeometry(.2,20,14),new T.MeshStandardMaterial({color:'#8d0a12',roughness:.55}));kern.position.z=.86;knoten.add(kern);
const KP=h?[.55,-.75,.35,.88]:[4.3,.75,.3,1.12];
const knotenStelle=t=>{const x=t*(N-1),auf_=st(x,2.55,2.95),ab=st(x,3.2,3.5);knoten.visible=auf_>0&&ab<1;if(!knoten.visible)return;knoten.position.set(KP[0],KP[1],KP[2]);knoten.scale.setScalar(KP[3]);kern.scale.setScalar(Math.max(.001,we(st(auf_,.6,1))*(1-we(st(ab,.6,1)))));knoten.rotation.set(.12*Math.sin(zeit.m*.5),.22*Math.sin(zeit.m*.37)+zeit.wirbel*.004,-(1-we(auf_))*2.4+ab*3);
KN.forEach((B,i)=>{const f=we(st(auf_,i*.03,.68+i*.03)),a=we(st(ab,i*.03,.7+i*.03));if(B.f===f&&B.a===a)return;B.f=f;B.a=a;B.fertig(a*B.l,f*B.l,.25)})};
// ---- Schattenfiguren: [Moment, Nummer, haengt an, Versatz x, y, Groesse]
const FI=h?[[2,1,'S',1.95,.05,.80],[3,2,'S',2.35,.0,.78],[4,3,'K',.1,-1.12,.92],[5,4,'K',0,-.28,.86],[6,5,'K',0,0,.92],[7,6,'S',0,-.05,.92]]:[[2,1,'S',2.35,.1,1.02],[3,2,'S',2.9,.15,.92],[4,3,'K',.1,-1.25,1.06],[5,4,'K',0,-.3,1.02],[6,5,'K',0,0,1.08],[7,6,'S',0,-.05,1.1]];
const LI=h?[[-.34,.62],[-.34,.62],[-.1,.85],[-.34,.4],[-.34,.62],[-.1,.62],[-.34,.62],[-.52,.5]]:[[-.42,.52],[-.42,.52],[-.18,.82],[-.25,.3],[-.42,.52],[-.42,.52],[-.42,.52],[-.72,.3]],LV=V(),maus={x:0,y:0,zx:0,zy:0},fahrt=Fahrt(KAM),fa=new T.Color(),fb=new T.Color(),blick={x:0,y:0,lid:1};
const wurf=(x,y,z,ziel)=>{const d=(z-ZW)/LV.z;return ziel.set(x-LV.x*d,y-LV.y*d,0)};
let bw=1,bh=1;b.beiGroesse=(x,y)=>{bw=x;bh=y};bw=b.r.domElement.clientWidth;bh=b.r.domElement.clientHeight;
const stand=t=>{t=kl(t);const x=t*(N-1),i=Math.min(N-2,Math.floor(x)),g=x-i;
// Licht folgt leicht der Maus, der Schatten wandert mit
const lx=we(g);LV.set(li(LI[i][0],LI[i+1][0],lx),li(LI[i][1],LI[i+1][1],lx),1);LV.x-=maus.x*.10;LV.y+=maus.y*.08;licht.position.copy(LV).normalize().multiplyScalar(22);U.uNorm.value=licht.intensity*(LV.z/LV.length())/Math.PI;
wandFuell(0,i);wandFuell(1,i+1);const s=SN[i],f=st(g,s[2],s[3]);U.uW.value.set(Math.cos(s[0]*G),Math.sin(s[0]*G),s[1]===2?(f<=0?-99:li(-.4,16,we(f))):li(-13,13,we(f)),s[1]);if(f<=0&&s[1]!==2)U.uW.value.z=-99;if(f>=1)U.uW.value.z=99;
const k=leben('K',t,haltung('K',t)),sc=leben('S',t,haltung('S',t));stelle('K',k);stelle('S',sc);stelle('A',sc,sc[7]/2);stelle('B',sc,-sc[7]/2);m.fertig();
worte.forEach(W=>wortStelle(W,t));schnitt(t);knotenStelle(t);
fa.set(i===0&&false?WE:WORTE.find(a=>a[0]===i)[5]);fb.set(WORTE.find(a=>a[0]===i+1)[5]);
for(const w of['K','S']){const sf=schl[w].B.netz.material;sf.color.copy(st(g,.42,.44)>=.5?fb:fa);const ruht=wort(w,Math.round(x)),r=nahe(t,Math.round(x),.02,.05);let v=1-r;if(i===1&&g>.15&&g<.97)v=0;if(zeit.e<1)v=0;if((i===0||i>1)&&wort(w,i+1)&&g>.6)v=Math.min(v,1-st(g,.6,.7));schleppe(w,t,v)}
let F=null;for(const q of FI)if(Math.abs(t-mo(q[0]))<.05)F=q;U.uFig.value=F?F[1]:0;if(F){const o=F[2]==='K'?P.K[F[0]]:P.S[F[0]];wurf(o[0],o[1],o[2],z1);U.uFP.value.set(z1.x+F[3],z1.y+F[4],F[5],we(1-st(Math.abs(t-mo(F[0])),.016,.042)));
if(F[1]===3){const bl=zeit.m%4.2;blick.lid=bl<.26?Math.abs(bl-.13)/.13:1;U.uFX.value.set(blick.lid,maus.x*.62,maus.y*.26,0)}if(F[1]===6)U.uFX.value.set(sc[7]/2,sc[3]*G,0,0)}
const kf=fahrt(t);const eng=Math.max(1,(h?.462:1.6)/(bw/bh));kf[3]*=eng;if(zeit.e<1){const y=1-we(zeit.e);kf[4]+=16*y;kf[3]*=1-.12*y}kf[4]+=maus.x*4;kf[5]+=maus.y*2.5;stelleKamera(b.kamera,kf,bw,bh);b.kamera.updateMatrixWorld()};
flusen.visible=knoten.visible=true;b.r.render(b.szene,b.kamera); // sonst ruckelt der erste Schnitt
return{stand,zeit,maus,mo,N,haltung,projekt(x,y,z=ZW+.7){z1.set(x,y,z).project(b.kamera);return[(z1.x*.5+.5)*bw,(-z1.y*.5+.5)*bh]},U}};
