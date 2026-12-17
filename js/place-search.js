export async function searchPlaceByQuery(rawQuery){
const q=String(rawQuery||"").trim();
if(!q)throw new Error("駅名・施設名・住所を入力してください");
try{
const u1=`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=ja&q=${encodeURIComponent(q)}`;
const r1=await fetch(u1,{headers:{Accept:"application/json"}});
if(r1.ok){
const d1=await r1.json();
if(Array.isArray(d1)&&d1.length&&d1[0].lat!=null&&d1[0].lon!=null){
return{lat:+Number(d1[0].lat).toFixed(6),lng:+Number(d1[0].lon).toFixed(6),label:String(d1[0].display_name||q)};
}
}
}catch(e){}
try{
const u2=`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(q)}`;
const r2=await fetch(u2);
if(r2.ok){
const d2=await r2.json();
const c=Array.isArray(d2)&&d2[0]?.geometry?.coordinates;
if(Array.isArray(c)&&c.length>=2){
return{lat:+Number(c[1]).toFixed(6),lng:+Number(c[0]).toFixed(6),label:String(d2[0]?.properties?.title||q)};
}
}
}catch(e){}
throw new Error(`「${q}」が見つかりませんでした。市区町村名や駅名を入れて試してください`);
}