const {PI,sin:S,cos:C,tan:T,hypot:H,abs:B,min:Mn,max:Mx}=Math,R=6378137,P=PI/180,D=180/PI;
export let walls=[],polys=[],ctr={a:0,b:0};
export const toXY=(la,ln,a0,b0)=>[(ln-b0)*P*R*C(a0*P),(la-a0)*P*R];
export const toLL=(x,y,a0,b0)=>[a0+(y/R)*D,b0+(x/(R*C(a0*P)))*D];

export async function preloadWalls(lat,lng){
  if(H((lng-ctr.b)*P*R*C(lat*P),(lat-ctr.a)*P*R)<95&&walls.length)return polys.length;
  ctr={a:lat,b:lng};walls=[];polys=[];
  const q=`[out:json][timeout:8];(way["building"](around:260,${lat.toFixed(5)},${lng.toFixed(5)});way["barrier"](around:160,${lat.toFixed(5)},${lng.toFixed(5)}););out geom;`;
  for(const ep of['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
    try{
      const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),7000);
      const r=await fetch(ep,{method:'POST',body:'data='+encodeURIComponent(q),signal:ac.signal});
      clearTimeout(tm);if(!r.ok)continue;
      const j=await r.json();
      for(const w of(j.elements||[])){
        const g=w.geometry;if(!g||g.length<2)continue;
        if(g.length>=3)polys.push(g.map(n=>[n.lat,n.lon]));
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

export function snapWall(la,ln,hd,pt,roadHdg){
  const dx=S(hd*P),dy=C(hd*P),MAXR=48;
  let best=999,bSeg=null;
  for(const w of walls){
    const [x1,y1]=toXY(w[0],w[1],la,ln),[x2,y2]=toXY(w[2],w[3],la,ln);
    const t=hit(0,0,dx*MAXR,dy*MAXR,x1,y1,x2,y2);
    if(t!==null){const d=t*MAXR;if(d>=2.0&&d<best){best=d;bSeg=[x1,y1,x2,y2,w];}}
  }
  if(bSeg){
    const [x1,y1,x2,y2,wRef]=bSeg,wx=x2-x1,wy=y2-y1,wl=Mx(.01,H(wx,wy));
    let tx=wx/wl,ty=wy/wl,nx=-ty,ny=tx;
    if(nx*(-dx)+ny*(-dy)<0){nx=-nx;ny=-ny;}
    tx=-ny;ty=nx;
    const hx=dx*best+nx*0.08,hy=dy*best+ny*0.08,[aa,ab]=toLL(hx,hy,la,ln);
    const au=Mn(3.2,Mx(-1.5,best*T(pt*P)));
    return{aa,ab,au,ds:best,hit:1,nx,ny,tx,ty,wRef,mode:`壁3D密着(${best.toFixed(1)}m)`};
  }
  const dEst=pt<-4?Mn(32,Mx(2.6,2.15/T(-pt*P))):12.0;
  const [aa,ab]=toLL(dx*dEst,dy*dEst,la,ln);
  let nx=-dx,ny=-dy;
  if(roadHdg!==null){
    const rx=S(roadHdg*P),ry=C(roadHdg*P);
    nx=-ry;ny=rx;if(nx*(-dx)+ny*(-dy)<0){nx=-nx;ny=-ny;}
  }
  const tx=-ny,ty=nx,au=Mn(2.5,Mx(-1.4,dEst*T(pt*P)));
  return{aa,ab,au,ds:dEst,hit:0,nx,ny,tx,ty,wRef:null,mode:`推定壁面(${dEst.toFixed(1)}m)`};
}

export function checkWallSight(oa,ob,sp){
  const [cx,cy]=toXY(sp.aa,sp.ab,oa,ob),dist=Mx(.1,H(cx,cy));
  if(sp.hit){
    const cosInc=(-cx*sp.nx-cy*sp.ny)/dist;
    if(cosInc<0.07)return[0,'壁の裏面側（死角遮断）'];
  }
  if(!walls.length)return[1,'見通し開通'];
  const pts=[[cx,cy],[cx+sp.tx*0.44,cy+sp.ty*0.44],[cx-sp.tx*0.44,cy-sp.ty*0.44]];
  let blk=0;
  for(let k=0;k<3;k++){
    const [px,py]=pts[k];let b=0;
    for(const w of walls){
      if(sp.wRef===w)continue;
      const [x1,y1]=toXY(w[0],w[1],oa,ob),[x2,y2]=toXY(w[2],w[3],oa,ob);
      const t=hit(0,0,px,py,x1,y1,x2,y2);
      if(t!==null&&t>0.04&&t<0.98){b=1;break;}
    }
    if(b){if(k===0)return[0,'建物壁で遮蔽中（死角）'];blk++;}
  }
  return blk>=1?[0,'曲がり角で遮蔽中（死角）']:[1,sp.mode];
}