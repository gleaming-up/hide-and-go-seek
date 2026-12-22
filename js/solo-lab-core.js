import{walls,toXY,snapWall,checkWallSight}from'./solo-lab-wall.js?v=4';
const{PI,sin:S,cos:C,tan:T,atan2:A,hypot:H,abs:B,min:Mn,max:Mx,pow:Pw}=Math,R=6378137,P=PI/180,D=180/PI;
export const dst=(a,b,c,d)=>H((d-b)*P*C((a+c)/2*P),(c-a)*P)*R;
let fm=0;export const nextFov=()=>(fm=(fm+1)%3,['視野:横90°','視野:長辺90°','視野:縦90°'][fm]);
export const foc=(w,h,z)=>(fm<1?w:fm<2?Mx(w,h):h)/2*Pw(2,(z??1)-1);
export async function loadM(log){
if(window.google?.maps?.StreetViewService)return;log('Key..');
const t=await(await fetch('./js/config.js')).text(),m=t.match(/(?:firebase|authDomain)[\s\S]{0,140}?apiKey\s*:\s*['"](AIza[\w-]{30,45})/i);
const fb=m?m[1]:'',ks=[...t.matchAll(/AIza[\w-]{30,45}/g)].map(x=>x[0]),k=ks.find(x=>x!==fb)||ks[0];
log('Maps..');await new Promise((o,x)=>{const c='__c'+Date.now();window[c]=o;const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+k+'&v=weekly&callback='+c;s.async=1;s.onerror=x;document.head.append(s);});
if(google.maps.importLibrary)await google.maps.importLibrary('streetView');}
export const findP=(svc,a,b)=>new Promise(r=>{const S0=google.maps.StreetViewSource,ts=[[120,S0.OUTDOOR],[350,S0.OUTDOOR],[300,S0.DEFAULT]];let i=0,nx=()=>{if(i>2)return r(0);const[rd,so]=ts[i++];svc.getPanorama({location:{lat:a,lng:b},radius:rd,source:so},(d,s)=>s==='OK'&&d?.location?.pano?r(d):nx());};nx();});
export function unp(cx,cy,w,h,pv,z,la,ln,p,ls){
const f=foc(w,h,z),nx=(cx-w/2)/f,ny=(h/2-cy)/f,p0=pv.pitch*P,ry=C(p0)-ny*S(p0),rz=S(p0)+ny*C(p0),hd=(pv.heading+A(nx,ry)*D+360)%360,pt=A(rz,H(nx,ry))*D,lks=(ls||[]).map(l=>({p:l.pano,h:l.heading||0}));
return{p,a:la,b:ln,hd,pt,ls:lks,...snapWall(la,ln,hd,pt,lks[0]?.h??null),la5:la+5.5*C(hd*P)/R*D,ln5:ln+5.5*S(hd*P)/(R*C(la*P))*D,u5:5.5*T(pt*P)};}
export function sgt(sp,op,oa,ob,ols,d,al){
const da=dst(oa,ob,sp.aa,sp.ab);if(Mn(d,da)>46)return[0,'46m外'];if(!al)return[1,'旧:5.5m平板'];
if(op===sp.p)return[1,sp.mode];
const nb=sp.ls.some(l=>l.p===op)||ols.some(l=>l.pano===sp.p),[vx,vy]=toXY(sp.aa,sp.ab,oa,ob);
if(da<=5.2&&(!sp.hit||(-vx*sp.nx-vy*sp.ny)>0))return[1,sp.mode];
if(walls.length){const r=checkWallSight(oa,ob,sp);return!r[0]&&nb&&d<=7.2&&da<=7.5?[1,'通路隣接']:r;}
return nb?[1,'隣接']:[0,'死角'];}
const cpt=(x,y,z,sh,ch,sp,cp,f,w,h)=>{const rx=x*ch-y*sh,fz=x*sh+y*ch,cy=fz*cp+z*sp;return cy<=.15?0:[w/2+rx/cy*f,h/2-(-fz*sp+z*cp)/cy*f];};
export function prj4(sp,oa,ob,pv,z,w,h,al){
const f=foc(w,h,z),hr=pv.heading*P,pr=pv.pitch*P,sh=S(hr),ch=C(hr),sp0=S(pr),cp0=C(pr);
if(!al){const[x,y]=toXY(sp.la5,sp.ln5,oa,ob),c=cpt(x,y,sp.u5,sh,ch,sp0,cp0,f,w,h);return!c||B(c[0]-w/2)>w||B(c[1]-h/2)>h?0:`translate(${c[0]-44}px,${c[1]-58}px)`;}
const[cx,cy]=toXY(sp.aa,sp.ab,oa,ob),cz=sp.au,tx=sp.tx*.48,ty=sp.ty*.48,hh=.64;
const p=[[cx-tx,cy-ty,cz+hh],[cx+tx,cy+ty,cz+hh],[cx+tx,cy+ty,cz-hh],[cx-tx,cy-ty,cz-hh]].map(q=>cpt(q[0],q[1],q[2],sh,ch,sp0,cp0,f,w,h));
if(p.some(q=>!q))return 0;const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
if(Mx(...xs)<-80||Mn(...xs)>w+80||Mx(...ys)<-80||Mn(...ys)>h+80)return 0;
const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=p,u1=x1-x2,u2=x3-x2,sx=x0-x1+x2-x3,v1=y1-y2,v2=y3-y2,sy=y0-y1+y2-y3,dt=u1*v2-u2*v1;
if(B(dt)<1e-5)return 0;const g=(sx*v2-sy*u2)/dt,k=(u1*sy-v1*sx)/dt,a=x1-x0+g*x1,b=x3-x0+k*x3,d=y1-y0+g*y1,e=y3-y0+k*y3;
return`matrix3d(${a/88},${d/88},0,${g/88},${b/116},${e/116},0,${k/116},0,0,1,0,${x0},${y0},0,1)`;}