export async function calculate(base,config){
  let worker;
  try{
    worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
    return await new Promise((resolve,reject)=>{
      worker.onmessage=ev=>resolve(ev.data);
      worker.onerror=reject;
      worker.postMessage({base,config});
    });
  }catch{
    const {scenarios}=await import('./annual.js');
    const defaults=scenarios(base,config);
    return config.variants.map((variant,i)=>Object.keys(variant).length?scenarios(base,{...config,...variant})[i]:defaults[i]);
  }finally{worker?.terminate();}
}
