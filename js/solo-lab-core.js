import{walls,snapWall,wallBlocked}from'./solo-lab-wall.js?v=3';
const {PI,sin:S,cos:C,tan:T,atan2:A,hypot:H,abs:B,min:Mn,max:Mx,pow:Pw}=Math,R=6378137,P=PI/180,D=180/PI;
export const n180=d=>((d+540)%360)-180,dst=(a,b,c,d)=>H((d-b)*P*C((a+c)/2*P),(c-a)*P)*R;
const brg=(a,b,c,d)=>(A(S((d-b)*P)*C(c*P),C(a*P)*S(c*P)-S(a*P)*C(c*P)*C((d-b)*P))*D+360)%360,foc=(w,h,z)=>(H(w,h)/2.22)*Pw(2,(z||1)-1);
async function getK(){
const t=await(await fetch('./js/config.js')).text(),fm=t.match(/(?:firebase|authDomain)[\s\S]{0,150}?apiKey\s*:\s*['"](AIza[\w-]{30,45})/i);
const fb=fm?fm[1]:'',ks=[...t.matchAll(/AIza[\w-]{30,45}/g)].map(x=>x[0]),k=ks.find(x=>x!==fb)||ks[0];
if(!k)throw Error('Key不可');return k;}
export async function loadM(log){
if(window.google?.maps?.StreetViewService)return;log('①Key..');const k=await getK();log('②Maps..');
await new Promise((o,x)=>{const c='__c'+Date.now(),t=setTimeout(()=>x(Error('Timeout')),12e3);window[c]=()=>{clearTimeout(t);o();};
const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+k+'&v=weekly&callback='+c;s.async=true;s.onerror=()=>{clearTimeout(t);x(Error('Err'));};document.head.append(s);});
if(google.maps.importLibrary)await google.maps.importLibrary('streetView');}
export const findP=(svc,a,b)=>new Promise(r=>{const S0=google.maps.StreetViewSource,ts=[[120,S0.OUTDOOR],[350,S0.OUTDOOR],[300,S0.DEFAULT]];let i=0,nx=()=>{if(i>2)return r(0);const[rd,so]=ts[i++];svc.getPanorama({location:{lat:a,lng:b},radius:rd,source:so},(d,s)=>s==='OK'&&d?.location?.pano?r(d):nx());};nx();});
export function unp(cx,cy,w,h,pv,z,la,ln,p,ls){
const f=foc(w,h,z),nx=(cx-w/2)/f,ny=(h/2-cy)/f,p0=pv.pitch*P,ry=C(p0)-ny*S(p0),rz=S(p0)+ny*C(p0),hd=(pv.heading+A(nx,ry)*D+360)%360,pt=A(rz,H(nx,ry))*D;
return{p,a:la,b:ln,hd,pt,ls:(ls||[]).map(l=>({p:l.pano,h:l.heading||0})),...snapWall(la,ln,hd,pt),la5:la+5.5*C(hd*P)/R*D,ln5:ln+5.5*S(hd*P)/(R*C(la*P))*D,u5:5.5*T(pt*P)};}
export function sgt(sp,op,oa,ob,ols,d,al){
const da=dst(oa,ob,sp.aa,sp.ab);if(Mn(d,da)>30)return[0,'30m外'];if(!al)return[1,'旧:5.5m空中'];
if(op===sp.p||da<=6.5)return[1,'至近・'+sp.mode];
const nb=sp.ls.some(l=>l.p===op)||ols.some(l=>l.pano===sp.p);if(nb&&d<=8)return[1,'通路隣接'];
if(walls.length)return wallBlocked(oa,ob,sp.aa,sp.ab)?[0,'建物壁で遮蔽(死角)']:[1,'見通し・'+sp.mode];
if(nb)return[1,'隣接開通'];
for(const x of sp.ls)for(const y of ols)if(x.p===y.pano&&B(n180(x.h+180-(y.heading||0)))<58)return[1,'2歩開通'];
return[0,'死角'];}
export function prj(sp,oa,ob,pv,z,w,h,al){
const ta=al?sp.aa:sp.la5,tb=al?sp.ab:sp.ln5,tu=al?sp.au:sp.u5,dh=dst(oa,ob,ta,tb),th=dh<.3?sp.hd:brg(oa,ob,ta,tb),tp=A(tu,Mx(.6,dh))*D,d3=H(dh,tu);
const f=foc(w,h,z),az=n180(th-pv.heading)*P,er=tp*P,p0=pv.pitch*P,vx=C(er)*S(az),vy=C(er)*C(az),vz=S(er),cy=vy*C(p0)+vz*S(p0),cz=-vy*S(p0)+vz*C(p0);
if(cy<=.12)return 0;const sx=w/2+vx/cy*f,sy=h/2-cz/cy*f;
return sx<-110||sx>w+110||sy<-110||sy>h+110?0:{sx,sy,sc:al?Mn(1.5,Mx(.34,6.2/Mx(2.4,d3))):.95};}