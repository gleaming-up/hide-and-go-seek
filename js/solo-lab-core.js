const {PI,sin:S,cos:C,tan:T,atan2:A,hypot:H,abs:B,min:Mn,max:Mx,pow:Pw}=Math,R=6378137,P=PI/180,D=180/PI;
export const n180=d=>((d+540)%360)-180,G=new Map(),dst=(a,b,c,d)=>H((d-b)*P*C((a+c)/2*P),(c-a)*P)*R;
export const brg=(a,b,c,d)=>(A(S((d-b)*P)*C(c*P),C(a*P)*S(c*P)-S(a*P)*C(c*P)*C((d-b)*P))*D+360)%360,foc=(w,h,z)=>(H(w,h)/2.22)*Pw(2,(z||1)-1);
async function getK(){
let fb='',pr='',cs=[],sc=(o,p='')=>{if(!o||typeof o!=='object')return;const f='databaseURL'in o||'authDomain'in o||/firebase/i.test(p);
if(f&&o.apiKey)fb=o.apiKey;for(const[k,v]of Object.entries(o)){const kp=p+'.'+k;
if(typeof v==='string'&&/^AIza[\w-]{30,45}$/.test(v))f||/firebase/i.test(kp)?fb=fb||v:/map|sv|street/i.test(kp)?pr=pr||v:cs.push(v);
else if(v&&typeof v==='object'&&!f)sc(v,kp);}};
try{sc(await import('./config.js'));}catch{}
for(const u of['./js/config.js','./js/streetview.js'])try{const t=await(await fetch(u)).text(),fm=t.match(/firebase[\s\S]{0,140}?apiKey\s*:\s*['"](AIza[\w-]{30,45})/i),mm=t.match(/(?:map|sv|street)\w*\s*[:=]\s*['"](AIza[\w-]{30,45})/i);
if(fm&&!fb)fb=fm[1];if(mm&&!pr)pr=mm[1];for(const x of t.matchAll(/AIza[\w-]{30,45}/g))cs.push(x[0]);}catch{}
const h=(pr!==fb&&pr)||cs.find(x=>x!==fb)||pr||cs[0];if(!h)throw Error('Key不可');return h;}
export async function loadM(log){
if(window.google?.maps?.StreetViewService)return;log('①Mapsキー照合...');const k=await getK();log('②API読込('+k.slice(0,6)+'..'+k.slice(-4)+')');
await new Promise((o,x)=>{const c='__c'+Date.now(),t=setTimeout(()=>x(Error('Timeout')),12e3);window[c]=()=>{clearTimeout(t);o();};
const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+k+'&v=weekly&callback='+c;s.async=true;s.onerror=()=>{clearTimeout(t);x(Error('通信失敗'));};document.head.append(s);});
if(google.maps.importLibrary)await google.maps.importLibrary('streetView');}
export const findP=(svc,a,b)=>new Promise(r=>{const S0=google.maps.StreetViewSource,ts=[[120,S0.OUTDOOR],[350,S0.OUTDOOR],[300,S0.DEFAULT]];let i=0,nx=()=>{if(i>2)return r(0);const[rd,so]=ts[i++];svc.getPanorama({location:{lat:a,lng:b},radius:rd,source:so},(d,s)=>s==='OK'&&d?.location?.pano?r(d):nx());};nx();});
export function unp(cx,cy,w,h,pv,z,la,ln,p,ls){
const f=foc(w,h,z),nx=(cx-w/2)/f,ny=(h/2-cy)/f,p0=pv.pitch*P,ry=C(p0)-ny*S(p0),rz=S(p0)+ny*C(p0),hd=(pv.heading+A(nx,ry)*D+360)%360,pt=A(rz,H(nx,ry))*D,dh=pt<-10?Mn(9,Mx(2.6,2.2/T(-pt*P))):5.5;
return{p,a:la,b:ln,hd,pt,ls:(ls||[]).map(l=>({p:l.pano,h:l.heading||0})),aa:la+dh*C(hd*P)/R*D,ab:ln+dh*S(hd*P)/(R*C(la*P))*D,au:dh*T(pt*P)};}
export function sgt(sp,op,oa,ob,ols,d,al){
if(op===sp.p)return[1,'同一地点(出現)'];if(d>28)return[0,'28m圏外'];if(!al)return[1,'旧:28m内表示(壁透有)'];
if(sp.ls.some(l=>l.p===op)||ols.some(l=>l.pano===sp.p))return[1,'隣接1歩開通'];
const q=[[sp.p,0,null,0]],vs=new Set([sp.p]);
while(q.length){const[c,hp,h0,mt]=q.shift();if(hp>3)continue;const nd=G.get(c)||(c===sp.p?sp:0);if(!nd)continue;
for(const l of nd.ls){const fh=h0??l.h,tr=h0===null?0:Mx(mt,B(n180(l.h-h0)));if(l.p===op)return tr<58?[1,(hp+1)+'歩同一道開通']:[0,'角'+(tr|0)+'°死角遮断！'];if(!vs.has(l.p)){vs.add(l.p);q.push([l.p,hp+1,fh,tr]);}}}
const b1=brg(sp.a,sp.b,oa,ob),a1=sp.ls.some(l=>B(n180(l.h-b1))<=32),a2=ols.some(l=>B(n180((l.heading||0)-(b1+180)%360))<=32);
return a1&&a2?[1,'見通し開通']:d<=7.5&&(a1||a2)?[1,'至近開通']:[0,'裏通り壁越ロック！'];}
export function prj(sp,op,oa,ob,d,pv,z,w,h,al){
let th,tp,d3;if(op===sp.p||!al){th=op===sp.p?sp.hd:brg(oa,ob,sp.a,sp.b);tp=op===sp.p?sp.pt:0;d3=Mx(4,d);}else{const dh=dst(oa,ob,sp.aa,sp.ab);th=brg(oa,ob,sp.aa,sp.ab);tp=A(sp.au,Mx(.8,dh))*D;d3=H(dh,sp.au);}
const f=foc(w,h,z),az=n180(th-pv.heading)*P,er=tp*P,p0=pv.pitch*P,vx=C(er)*S(az),vy=C(er)*C(az),vz=S(er),cy=vy*C(p0)+vz*S(p0),cz=-vy*S(p0)+vz*C(p0);
if(cy<=.12)return 0;const sx=w/2+vx/cy*f,sy=h/2-cz/cy*f;return sx<-110||sx>w+110||sy<-110||sy>h+110?0:{sx,sy,sc:al?(op===sp.p?1:Mn(1.55,Mx(.36,6/Mx(2.5,d3)))):.95};}