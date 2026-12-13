const bridge = globalThis.Capacitor;

/** Detect the packaged app while leaving the browser build dependency-free. */
export const native = bridge?.isNativePlatform() ?? false;
const filesystem = native ? bridge.registerPlugin('Filesystem') : null;
const share = native ? bridge.registerPlugin('Share') : null;

/** Present a generated file through the native share sheet. */
export async function shareFile(name, content) {
  const {uri} = await filesystem.writeFile({
    path:'exports/'+name, data:content, directory:'CACHE', encoding:'utf8', recursive:true
  });
  await share.share({title:name,files:[uri]});
}
