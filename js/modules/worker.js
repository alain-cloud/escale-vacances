import {scenarios} from './annual.js';
self.onmessage=({data:{base,config}})=>{
  const defaults=scenarios(base,config);
  self.postMessage(config.variants.map((variant,i)=>Object.keys(variant).length?scenarios(base,{...config,...variant})[i]:defaults[i]));
};
