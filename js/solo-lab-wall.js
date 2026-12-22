const {PI,sin:S,cos:C,tan:T,hypot:H,abs:B,min:Mn,max:Mx}=Math,R=6378137,P=PI/180,D=180/PI;
export let walls=[],polys=[],ctr={a:0,b:0};
const toXY=(la,ln,a0,b0)=>[(ln-b0)*P*R*C(a0*P),(la-a0)*P*R];
const toLL=(x,y,a0,b0)=>[a0+(y/R)*D,b0+(x/(R*C(a0*P)))*D];

export async function preloadWalls(lat,lng){
  if(H((lng-ctr.b)*P*R*C(lat*P),(lat-ctr.a)*P*R)<95&&walls.length)return polys.length;
  ctr={a:lat,b:lng};walls=[];polys=[];
  const q=`[out:json][timeout:7];(way["building"](around:230,${lat.toFixed(5)},${lng.toFixed(5)}););out geom;`;
  for(const ep of['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
    try{
      const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),6500);
      const r=await fetch(ep,{method:'POST',body:'data='+encodeURIComponent(q),signal:ac.signal});
      clearTimeout(tm);if(!r.ok)continue;
      const j=await r.json();
      for(const w of(j.elements||[])){
        const g=w.geometry;if(!g||g.length<3)continue;
        polys.push(g.map(n=>[n.lat,n.lon]));
        for(let i=0;i<g.length-1;i++)walls.push([g[i].lat,g[i].lon,g[i+1].lat,g[i+1].lon]);
      }
      return polys.length;
    }catch{}
  }
  return 0;
}

function hit(ax,ay,bx,by,cx,cy,dx,dy){
  const rx=bx-ax,ry=by-ay,sx=dx-cx,sy=dy-cy,dn=rx*sy-ry*sx;
  if(B(dn)<1e-8)return null;
  const qx=cx-ax,qy=cy-ay,t=(qx*sy-qy*sx)/dn,u=(qx*ry-qy*rx)/dn;
  return(t>=0&&t<=1&&u>=0&&u<=1)?t:null;
}

export function snapWall(la,ln,hd,pt){
  const dx=S(hd*P),dy=C(hd*P);let best=999;
  for(const w of walls){
    const [x1,y1]=toXY(w[0],w[1],la,ln),[x2,y2]=toXY(w[2],w[3],la,ln);
    const t=hit(0,0,dx*24,dy*24,x1,y1,x2,y2);
    if(t!==null){const d=t*24;if(d>=2.5&&d<best)best=d;}
  }
  if(best<999){
    const ds=Mx(2.2,best-0.45),[aa,ab]=toLL(dx*ds,dy*ds,la,ln);
    const au=Mn(2.6,Mx(-1.6,ds*T(pt*P)));
    return{aa,ab,au,ds,hit:1,mode:`壁レーザー吸着(${ds.toFixed(1)}m先)`};
  }
  const dg=pt<-5?Mn(20,Mx(2.8,2.1/T(-pt*P))):8.5,[aa,ab]=toLL(dx*dg,dy*dg,la,ln);
  return{aa,ab,au:-1.1,ds:dg,hit:0,mode:`広場・地面接地(${dg.toFixed(1)}m先)`};
}

export function wallBlocked(oa,ob,ta,tb){
  if(!walls.length)return 0;
  const [tx,ty]=toXY(ta,tb,oa,ob);
  for(const w of walls){
    const [x1,y1]=toXY(w[0],w[1],oa,ob),[x2,y2]=toXY(w[2],w[3],oa,ob);
    const t=hit(0,0,tx,ty,x1,y1,x2,y2);
    if(t!==null&&t>0.08&&t<0.94)return 1;
  }
  return 0;
}