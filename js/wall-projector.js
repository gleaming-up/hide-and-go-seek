const DEG=Math.PI/180,R_EARTH=6378137,memWallCache=new Map();
export function latLngToXY(lat,lng,rLat,rLng){return{x:(lng-rLng)*DEG*R_EARTH*Math.cos(rLat*DEG),y:(lat-rLat)*DEG*R_EARTH};}
export function xyToLatLng(x,y,rLat,rLng){return{lat:rLat+(y/R_EARTH)/DEG,lng:rLng+(x/(R_EARTH*Math.cos(rLat*DEG)))/DEG};}
export function distMeters(aLat,aLng,bLat,bLng){const p=latLngToXY(bLat,bLng,aLat,aLng);return Math.hypot(p.x,p.y);}
function makeKey(lat,lng,rad){return`${lat.toFixed(3)}_${lng.toFixed(3)}_${Math.round(rad/25)*25}`;}
export async function prefetchAreaWalls(cLat,cLng,radius=150,sharedJson='',onSaveShared=null){
  const key=makeKey(cLat,cLng,radius);
  if(memWallCache.has(key))return memWallCache.get(key);
  try{const ss=sessionStorage.getItem('rgs_walls_'+key);if(ss){const p=JSON.parse(ss);memWallCache.set(key,p);return p;}}catch(_){}
  if(sharedJson){try{const p=JSON.parse(sharedJson);if(Array.isArray(p)){memWallCache.set(key,p);try{sessionStorage.setItem('rgs_walls_'+key,sharedJson);}catch(_){}return p;}}catch(_){}}
  const r=Math.min(520,Math.max(80,Math.round(radius+55)));
  const q=`[out:json][timeout:3];(way["building"](around:${r},${cLat},${cLng});way["barrier"](around:${r},${cLat},${cLng}););out geom;`;
  const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),3000);
  try{
    const res=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q),signal:ctrl.signal});
    clearTimeout(tm);if(!res.ok)throw new Error('HTTP '+res.status);
    const data=await res.json(),segs=[];
    for(const el of(data.elements||[])){
      const g=el.geometry;if(!Array.isArray(g)||g.length<2)continue;
      for(let i=0;i<g.length-1;i++){
        segs.push([Number(g[i].lat.toFixed(6)),Number(g[i].lon.toFixed(6)),Number(g[i+1].lat.toFixed(6)),Number(g[i+1].lon.toFixed(6))]);
        if(segs.length>=620)break;
      }
      if(segs.length>=620)break;
    }
    memWallCache.set(key,segs);
    const str=JSON.stringify(segs);
    if(str.length<=60000){try{sessionStorage.setItem('rgs_walls_'+key,str);}catch(_){}if(typeof onSaveShared==='function')onSaveShared(key,str);}
    return segs;
  }catch(_){clearTimeout(tm);memWallCache.set(key,[]);return[];}
}
function raySegHit(dx,dy,ax,ay,bx,by){
  const vx=bx-ax,vy=by-ay,det=dx*(-vy)-dy*(-vx);
  if(Math.abs(det)<1e-7)return null;
  const t=(ax*(-vy)-ay*(-vx))/det,u=(dx*ay-dy*ax)/det;
  return(t>=1.2&&u>=0&&u<=1)?{t,u,vx,vy}:null;
}
export function castWallAnchor({camLat,camLng,rayHdg,rayPit,segments=[],maxRange=48}){
  const radH=rayHdg*DEG,radP=rayPit*DEG,dx=Math.sin(radH),dy=Math.cos(radH);
  let best=null;
  for(const s of segments){
    const a=latLngToXY(s[0],s[1],camLat,camLng),b=latLngToXY(s[2],s[3],camLat,camLng),h=raySegHit(dx,dy,a.x,a.y,b.x,b.y);
    if(h&&h.t<=maxRange&&(!best||h.t<best.t))best=h;
  }
  if(best){
    const len=Math.hypot(best.vx,best.vy)||1;
    let nx=-best.vy/len,ny=best.vx/len;
    if(nx*dx+ny*dy>0){nx=-nx;ny=-ny;}
    const dist=Math.max(1.5,best.t-0.08),ll=xyToLatLng(dx*best.t+nx*0.08,dy*best.t+ny*0.08,camLat,camLng),upM=Math.max(-2.2,Math.min(8.5,Math.tan(radP)*dist));
    return{wallHit:true,wallLat:Number(ll.lat.toFixed(6)),wallLng:Number(ll.lng.toFixed(6)),wallNx:Number(nx.toFixed(4)),wallNy:Number(ny.toFixed(4)),wallDist:Number(dist.toFixed(2)),wallUpM:Number(upM.toFixed(2))};
  }
  const est=rayPit<-8?Math.max(3.5,Math.min(18,1.6/Math.tan(-radP))):9.5,ll=xyToLatLng(dx*est,dy*est,camLat,camLng),upM=Math.max(-1.6,Math.min(5.0,Math.tan(radP)*est));
  return{wallHit:false,wallLat:Number(ll.lat.toFixed(6)),wallLng:Number(ll.lng.toFixed(6)),wallNx:Number((-dx).toFixed(4)),wallNy:Number((-dy).toFixed(4)),wallDist:Number(est.toFixed(2)),wallUpM:Number(upM.toFixed(2))};
}
function getFov(zoom,vw,vh){
  const bDeg=Math.max(25,Math.min(125,90/Math.pow(2,Number(zoom||1)-1))),f=(vw*0.5)/Math.tan(bDeg*DEG*0.5);
  return{f,cx:vw*0.5,cy:vh*0.5};
}
export function screenPointToRay(clientX,clientY,vw,vh,pov,zoom=1){
  const{f,cx,cy}=getFov(zoom,vw,vh),x=(clientX-cx)/f,y=(cy-clientY)/f,p=(pov.pitch||0)*DEG,h=(pov.heading||0)*DEG;
  const cp=Math.cos(p),sp=Math.sin(p),ch=Math.cos(h),sh=Math.sin(h);
  const cyCam=y*cp+sp,czCam=-y*sp+cp;
  const wx=x*ch+czCam*sh,wy=-x*sh+czCam*ch,wz=cyCam;
  const rayHdg=((Math.atan2(wx,wy)/DEG)+360)%360;
  const rayPit=Math.atan2(wz,Math.hypot(wx,wy))/DEG;
  return{rayHdg,rayPit};
}
function worldToCam(wx,wy,wz,hdg,pit){
  const h=hdg*DEG,p=pit*DEG,ch=Math.cos(h),sh=Math.sin(h),cp=Math.cos(p),sp=Math.sin(p);
  const rx=wx*ch-wy*sh,fwd=wx*sh+wy*ch;
  return{x:rx,y:wz*cp-fwd*sp,z:wz*sp+fwd*cp};
}
function segBlocks(px,py,segs,rLat,rLng){
  const dist=Math.hypot(px,py);if(dist<7.2)return false;
  const dx=px/dist,dy=py/dist;
  for(const s of segs){
    const a=latLngToXY(s[0],s[1],rLat,rLng),b=latLngToXY(s[2],s[3],rLat,rLng),h=raySegHit(dx,dy,a.x,a.y,b.x,b.y);
    if(h&&h.t<dist-0.85)return true;
  }
  return false;
}
function solveH(w,h,pts){
  const src=[[0,0],[w,0],[w,h],[0,h]],A=[],B=[];
  for(let i=0;i<4;i++){const[x,y]=src[i],[u,v]=pts[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v);}
  for(let i=0;i<8;i++){
    let m=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;
    [A[i],A[m]]=[A[m],A[i]];[B[i],B[m]]=[B[m],B[i]];
    const pv=A[i][i]||1e-12;for(let c=i;c<8;c++)A[i][c]/=pv;B[i]/=pv;
    for(let r=0;r<8;r++){if(r===i)continue;const f=A[r][i];for(let c=i;c<8;c++)A[r][c]-=f*A[i][c];B[r]-=f*B[i];}
  }
  const[h0,h1,h2,h3,h4,h5,h6,h7]=B;
  return`matrix3d(${h0.toFixed(6)},${h3.toFixed(6)},0,${h6.toFixed(8)},${h1.toFixed(6)},${h4.toFixed(6)},0,${h7.toFixed(8)},0,0,1,0,${h2.toFixed(2)},${h5.toFixed(2)},0,1)`;
}
export function projectPosterToScreen({viewerLat,viewerLng,hdg,pit,zoom,vw,vh,target,segments=[],maxVisibleM=28,previewMode=false}){
  const aLat=target.wallLat??target.hideLat??target.lat,aLng=target.wallLng??target.hideLng??target.lng;
  if(typeof aLat!=='number'||typeof aLng!=='number')return{visible:false};
  const c=latLngToXY(aLat,aLng,viewerLat,viewerLng),dist=Math.hypot(c.x,c.y);
  if(!previewMode&&dist>maxVisibleM)return{visible:false,dist};
  let nx=Number(target.wallNx||0),ny=Number(target.wallNy||0);
  if(Math.hypot(nx,ny)<0.2){const d=dist||1;nx=-c.x/d;ny=-c.y/d;}
  const fCos=(nx*(-c.x)+ny*(-c.y))/((dist||1)*(Math.hypot(nx,ny)||1));
  if(!previewMode&&target.wallHit&&fCos<-0.12)return{visible:false,dist,reason:'backface'};
  const tx=-ny,ty=nx,hw=0.58,hh=0.72,cz=Number(target.wallUpM||0);
  if(!previewMode&&segments.length>0&&dist>=7.2){
    if(segBlocks(c.x,c.y,segments,viewerLat,viewerLng)&&segBlocks(c.x-tx*hw,c.y-ty*hw,segments,viewerLat,viewerLng)&&segBlocks(c.x+tx*hw,c.y+ty*hw,segments,viewerLat,viewerLng))return{visible:false,dist,reason:'occluded'};
  }
  const c3=[[c.x-tx*hw,c.y-ty*hw,cz+hh],[c.x+tx*hw,c.y+ty*hw,cz+hh],[c.x+tx*hw,c.y+ty*hw,cz-hh],[c.x-tx*hw,c.y-ty*hw,cz-hh]];
  const{f,cx,cy}=getFov(zoom,vw,vh),p2=[];
  for(const[wx,wy,wz]of c3){const cm=worldToCam(wx,wy,wz,hdg,pit);if(cm.z<=0.35)return{visible:false,dist};p2.push([cx+(cm.x/cm.z)*f,cy-(cm.y/cm.z)*f]);}
  const bw=120,bh=150,matrix=solveH(bw,bh,p2),ctr=p2.reduce((a,b)=>[a[0]+b[0]*0.25,a[1]+b[1]*0.25],[0,0]);
  const alpha=previewMode?0.96:Math.max(0.32,Math.min(0.96,0.28+Math.max(0,fCos)*0.74));
  return{visible:true,dist,baseW:bw,baseH:bh,matrix,centerX:ctr[0],centerY:ctr[1],opacity:Number(alpha.toFixed(2)),facingCos:Number(fCos.toFixed(2)),hitPadPx:dist<10?26:16};
}
export function projectGroundSpot({viewerLat,viewerLng,hdg,pit,zoom,vw,vh,lat,lng,upM=-1.2}){
  const c=latLngToXY(lat,lng,viewerLat,viewerLng),dist=Math.hypot(c.x,c.y),cm=worldToCam(c.x,c.y,upM,hdg,pit);
  if(cm.z<=0.4)return{visible:false,dist};
  const{f,cx,cy}=getFov(zoom,vw,vh);
  return{visible:true,dist,x:cx+(cm.x/cm.z)*f,y:cy-(cm.y/cm.z)*f,scale:Math.max(0.35,Math.min(2.2,8.5/Math.max(2,dist)))};
}
export function updateRainbowSpotlight(el,oniPlayer,viewerState){
  if(!el)return;
  if(!oniPlayer||typeof oniPlayer.lat!=='number'||!viewerState){el.style.display='none';return;}
  const g=projectGroundSpot({viewerLat:viewerState.lat,viewerLng:viewerState.lng,hdg:viewerState.hdg,pit:viewerState.pit,zoom:viewerState.zoom,vw:window.innerWidth,vh:window.innerHeight,lat:oniPlayer.lat,lng:oniPlayer.lng,upM:-1.35});
  if(!g.visible||g.dist>36){el.style.display='none';return;}
  const rel=(Number(oniPlayer.hdg||0)-Number(viewerState.hdg||0)),sz=Math.round(210*g.scale);
  el.style.display='block';el.style.width=sz+'px';el.style.height=sz+'px';el.style.left=g.x+'px';el.style.top=g.y+'px';
  el.style.transform=`translate(-50%,-50%) rotateX(62deg) rotateZ(${rel.toFixed(1)}deg)`;
}