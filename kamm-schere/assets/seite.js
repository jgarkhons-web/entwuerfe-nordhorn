(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],D=document.documentElement,ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches,kl=x=>Math.min(1,Math.max(0,x));D.classList.add('js');
// ---- Zeiten
const Z=[[],[],[['8:30','12:30'],['14:00','18:00']],[['8:30','12:30'],['14:00','18:00']],[['8:30','18:00']],[['8:30','18:00']],[['8:00','13:00']]],n=new Date(),d=n.getDay(),mi=n.getHours()*60+n.getMinutes(),md=(n.getMonth()+1)*100+n.getDate(),min=t=>{const[a,b]=t.split(':');return a*60+ +b};
$$(`.woche [data-d="${d}"]`).forEach(e=>e.classList.add('heute'));
const offen=Z[d].find(z=>mi>=min(z[0])&&mi<min(z[1])),bald=Z[d].find(z=>mi<min(z[0]));
const status=[1224,1225,1226,1231,101].includes(md)?'Feiertage: bitte kurz anrufen':offen?`Jetzt geöffnet bis ${offen[1]} Uhr`:bald?`Heute ab ${bald[0]} Uhr geöffnet`:'Gerade geschlossen';$$('[data-status]').forEach(e=>e.textContent=status);
// ---- Leisten und Hinweis
const strecke=$('#strecke'),kopf=$('.kopf'),hin=$('.hinweis');let neu=true;try{neu=!localStorage.getItem('hinweis')}catch{}
const leisten=()=>{const u=scrollY>strecke.offsetTop+strecke.offsetHeight-60,v=scrollY>innerHeight*.6;kopf.classList.toggle('unten',u);$('.anruf').classList.toggle('zeig',v);hin.hidden=!(neu&&u)};
hin.querySelector('button').onclick=()=>{hin.hidden=true;neu=false;try{localStorage.setItem('hinweis','1')}catch{}};addEventListener('scroll',leisten,{passive:true});leisten();
// ---- Kamm als Zeichen
let k='<path d="M20 6h28c8 0 12 5 12 12v384c0 7-4 12-12 12H20C8 340 8 80 20 6z"/>';for(let y=10;y<405;)if(y<200){k+=`<path d="M58 ${y}h92l6 3-6 3H58z"/>`;y+=11}else{k+=`<path d="M58 ${y}h92l6 5-6 5H58z"/>`;y+=17}$('#kamm').innerHTML=k;
// ---- Haarlaenge
const bild=$('#bild'),ist=$('#ist'),soll=$('#soll'),cm=x=>130+x*8.9;let zi=+ist.value,zs=+soll.value,wi=zi,ws=zs,lauf=0;
const zu=i=>{const s=Math.sin(i*127.1)*43758.5;return s-Math.floor(s)};
let g='<path fill="#0b0a0c" d="M40 40c0-14 8-22 20-22h440c12 0 20 8 20 22v32H40z"/>';for(let x=44;x<516;x+=x<270?10:7)g+=`<path fill="#0b0a0c" d="M${x} 70h${x<270?5.4:3.6}v58l-${x<270?2.7:1.8} 5-${x<270?2.7:1.8}-5z"/>`;
bild.innerHTML='<g id="hinten"></g>'+g+'<g id="skala"></g><g id="weg"></g><g id="sch"><g fill="none" stroke="#fff" stroke-width="13"><circle cx="112" cy="-30" r="27"/><circle cx="112" cy="30" r="27"/></g><path id="k1" fill="#fff" d="M95-24 0-2-330 9-334 2-60-14 90-40z"/><path id="k2" fill="#fff" d="M95 24 0 2-330-9-334-2-60 14 90 40z"/><circle r="7" fill="#d20f1a"/></g>';
const H=$('#hinten'),sk=$('#skala');for(let c=10;c<=70;c+=10)sk.innerHTML+=`<path stroke="#fff" stroke-width="3" d="M0 ${cm(c)}h22"/><text x="0" y="${cm(c)-8}" fill="#fff" font-family="Lauf" font-weight="600" font-size="20">${c}</text>`;
const NH=84,haare=[...Array(NH)].map((_,i)=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('fill','none');p.setAttribute('stroke',zu(i)>.72?'#fff':'#0b0a0c');p.setAttribute('stroke-width',1.6+zu(i+9)*3.4);p.setAttribute('stroke-linecap','round');H.append(p);return p});
const male=t=>{wi+=(zi-wi)*.16;ws+=(zs-ws)*.16;const L=cm(wi)-128,kurz=ws<wi;haare.forEach((p,i)=>{const x=62+i*5.05,e=128+L*(.965+.035*zu(i+3)),a=10*Math.sin(t/900+i*.13)*(L/500),b=(zu(i+5)-.5)*14;p.setAttribute('d',`M${x} 122C${x} ${128+L*.35} ${x+b-a} ${128+L*.6} ${x+b*.4+a} ${e}`)});
const mund=kurz&&Math.abs(zs-ws)<.4?9+7*Math.sin(t/260):13;$('#sch').setAttribute('transform',`translate(${ws<wi?452:478} ${cm(ws)})`);$('#k1').setAttribute('transform',`rotate(${mund*.55})`);$('#k2').setAttribute('transform',`rotate(${-mund*.55})`);
if(sicht&&!ruhig||Math.abs(zi-wi)+Math.abs(zs-ws)>.05)lauf=requestAnimationFrame(male);else lauf=0};let sicht=false;const an=()=>{if(!lauf)lauf=requestAnimationFrame(male)};
new IntersectionObserver(([e])=>{sicht=e.isIntersecting;if(sicht)an()}).observe(bild);
const rechne=()=>{zi=+ist.value;zs=+soll.value;$('#istO').textContent=zi+' cm';$('#sollO').textContent=zs+' cm';const u=zs-zi,m=Math.abs(u);
$('#satz').textContent=u<0?`„Mein Haar ist etwa ${zi} cm lang, ${m} cm sollen ab.“`:u>0?`„Ich hätte gern ${m} cm mehr. Geht das mit einer Haarverlängerung?“`:'„Die Länge soll bleiben, nur die Spitzen bitte.“';
$('#dazu').textContent=u<0?(m>15?'Das ist ein großer Schritt. Eine Typberatung vorher lohnt sich.':'Tipp: Messen Sie eine Strähne vom Ansatz bis zur Spitze.'):u>0?`Haar wächst im Schnitt ungefähr einen Zentimeter im Monat. Von allein dauert das rund ${m===1?'einen Monat':m<24?m+' Monate':(Math.round(m/6)/2).toString().replace('.',',')+' Jahre'}.`:'Auch wer wachsen lassen will, lässt oft die Spitzen schneiden.';an()};ist.oninput=soll.oninput=rechne;rechne();
let zieh=null;const holY=e=>{const r=bild.getBoundingClientRect(),s=Math.min(r.width/560,r.height/800);return((e.clientY-r.top-(r.height-800*s)/2)/s-130)/8.9};
bild.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;const y=holY(e);zieh=Math.abs(y-zs)<=Math.abs(y-zi)?soll:ist;bild.setPointerCapture(e.pointerId)});bild.addEventListener('pointermove',e=>{if(zieh){zieh.value=Math.round(holY(e));rechne()}});['pointerup','pointercancel'].forEach(t=>bild.addEventListener(t,()=>zieh=null));

// ---- Buehne
const c=$('#buehne'),mos=$$('.mo'),hochK=()=>innerWidth<innerHeight*.8;
const ruhe=()=>{D.classList.add('ruhe');mos.forEach((a,i)=>{const p=document.createElement('picture');p.innerHTML=`<source media="(max-aspect-ratio:4/5)" srcset="assets/still/${i+1}-hoch.webp" width="780" height="1500"><img src="assets/still/${i+1}-quer.webp" width="1120" height="900" alt="" >`;a.prepend(p)})};
const start=async()=>{if(ruhig){ruhe();return}const grob=matchMedia('(pointer:coarse)').matches,b=Buehne(c,{sicht:26,maxDpr:grob?1.75:2});if(!b){ruhe();return}
c.classList.remove('bereit');const hoch=hochK(),t3=await Tanz(b,{hoch,grob}),{zeit,maus,N}=t3;
let t=0,alt=0,intro=scrollY>20?1:0,schnell=1,zug=null;zeit.e=intro;
// Unterzeilen: [x, y in der Szene, Farbe, Breite in em]
const TX=hoch?[[-2.7,-4.95,'#fff'],[-2.7,1.75,'#0b0a0c',13],[-2.7,2.15,'#fff',14],[-2.7,2.15,'#0b0a0c',13],[-2.6,1.85,'#fff',15],[-2.7,1.7,'#fff',14],[-2.7,3.9,'#0b0a0c'],[-2.7,-4.75,'#fff']]:[[-6.1,-3.35,'#fff'],[-6.3,-3.25,'#fff',14],[-6.4,-1.55,'#fff',19],[-6.4,-1.75,'#0b0a0c',13],[-6.3,-1.65,'#fff',24],[-6.5,-2.75,'#fff',24],[-6.4,2.3,'#0b0a0c'],[-6.4,-1.75,'#fff']],KF=['#fff','#0b0a0c','#fff','#0b0a0c','#fff','#fff','#0b0a0c','#fff'];
const texte=()=>{const x=t*(N-1),[ax]=t3.projekt(0,0),[bx]=t3.projekt(1,0),u=bx-ax,i=Math.min(N-2,Math.floor(x));kopf.style.setProperty('--kf',KF[x-i>(i===1?.58:.45)?i+1:i]);
mos.forEach((m,i)=>{const d=x-i,a=i?kl((d+.10)/.09):kl((zeit.e-.82)/.18),e=kl((d-.16)/.10),on=a>0&&e<1;m.classList.toggle('an',on);if(!on)return;const[X,Y]=t3.projekt(TX[i][0],TX[i][1]),z=m.lastElementChild;m.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) rotate(-9deg)`;m.style.setProperty('--f',TX[i][2]);m.style.setProperty('--u',Math.max(hoch?15.5:15,u*(hoch?.29:.235)).toFixed(1)+'px');if(TX[i][3])m.style.setProperty('--b',TX[i][3]+'em');z.style.clipPath=`inset(-20% ${(100-a*104).toFixed(1)}% -20% ${(e*104-2).toFixed(1)}%)`});$('.weiter').style.opacity=t>.01||zeit.e<1?0:1};
const ziel=()=>kl((scrollY-strecke.offsetTop)/(strecke.offsetHeight-innerHeight));t=ziel();
b.zeichne=jetzt=>{const dt=Math.min(.05,(jetzt-alt)/1000||.016);alt=jetzt;zeit.m+=dt;if(zeit.e<1)zeit.e=Math.min(1,zeit.e+dt/2.9*schnell);const z=ziel();t+=(z-t)*(1-Math.exp(-dt*9));if(Math.abs(z-t)<2e-5)t=z;
if(Math.abs(t-6/7)<.022)zeit.muehle=(zeit.muehle+dt*16)%360;maus.x+=(maus.zx-maus.x)*.06;maus.y+=(maus.zy-maus.y)*.06;zeit.schnapp=Math.max(0,zeit.schnapp-dt*4);if(!zug)zeit.wirbel*=Math.exp(-dt*1.6);t3.stand(t);texte();return true};
const ab=()=>{schnell=7};['wheel','touchmove','keydown','pointerdown'].forEach(e=>addEventListener(e,ab,{passive:true,once:true}));
if(!grob)addEventListener('pointermove',e=>{maus.zx=e.clientX/innerWidth*2-1;maus.zy=e.clientY/innerHeight*2-1},{passive:true});
c.addEventListener('pointerdown',e=>{zeit.schnapp=1;zug=[e.clientX,zeit.wirbel];c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(zug)zeit.wirbel=zug[1]+(e.clientX-zug[0])*.7;if(grob&&zug)maus.zx=Math.max(-1,Math.min(1,(e.clientX-zug[0])/150))});['pointerup','pointercancel'].forEach(k=>c.addEventListener(k,()=>{zug=null;if(grob)maus.zx=0}));
c.addEventListener('webglcontextlost',ruhe,{once:true});addEventListener('resize',()=>{if(hochK()!==hoch)location.reload()});
window.seite={b,momente:[...Array(N)].map((_,i)=>i/(N-1)),stand(x){b.zeichne=null;t=x;zeit.e=1;zeit.m=3;maus.x=maus.y=0;t3.stand(x);texte();b.r.render(b.szene,b.kamera)}};b.wecke()};
start().catch(e=>{console.error(e);ruhe()})})();
