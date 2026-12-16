// Capacitor injects Plugins into the native WebView. The static app does not
// import the npm runtime that provides registerPlugin. Resolve only on export.
const bridge = globalThis.Capacitor;
export const native = bridge?.isNativePlatform?.() === true;

async function binaryData(blob) {
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let raw='';
  for(let offset=0;offset<bytes.length;offset+=8192){
    raw+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  }
  return btoa(raw);
}

/** Write text or binary content to the private cache and open the share sheet. */
export async function shareFile(name,content) {
  const {Filesystem,Share}=bridge?.Plugins??{};
  if(!Filesystem?.writeFile||!Share?.share)throw Error('Native export unavailable');
  const payload=typeof content==='string'?{data:content,encoding:'utf8'}:{data:await binaryData(content)};
  const {uri}=await Filesystem.writeFile({
    path:'exports/'+name, directory:'CACHE', recursive:true, ...payload
  });
  await Share.share({title:name,files:[uri]});
}
