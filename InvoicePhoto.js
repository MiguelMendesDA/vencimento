// Retry a photo with overlapping crops so small invoice codes occupy more
// of the decoder's image. No image leaves the device.
export async function scanInvoiceCrops(file, decode, isCurrent, progress) {
  const url=URL.createObjectURL(file), image=new Image();
  try {
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});
    const width=image.naturalWidth,height=image.naturalHeight;
    const side=Math.min(width,height);
    const regions=[];
    for(const scale of [0.65,0.4]) {
      const size=side*scale;
      for(const y of [0.5,0.25,0.75]) {
        for(const x of [0.5,0.25,0.75]) {
          regions.push([Math.max(0,Math.min(width-size,width*x-size/2)),Math.max(0,Math.min(height-size,height*y-size/2)),size]);
        }
      }
    }
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1000;
    const context=canvas.getContext('2d');
    for(let i=0;i<regions.length;i++) {
      if(!isCurrent())return '';
      progress(i+1,regions.length);
      const [x,y,size]=regions[i];
      context.drawImage(image,x,y,size,size,0,0,1000,1000);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob||!isCurrent())return '';
      try {
        const result=await decode(new File([blob],'qr-recorte.png',{type:'image/png'}));
        if(result)return result;
      }catch{ /* Try the next region. */ }
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    return '';
  }finally{URL.revokeObjectURL(url);}
}
