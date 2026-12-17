function menuBarImage(image,nativeImage){
  const small=image.resize({width:18,height:18}),bytes=small.toBitmap();
  for(let i=0;i<bytes.length;i+=4){if(Math.max(bytes[i],bytes[i+1],bytes[i+2])<100)bytes[i+3]=0;bytes[i]=bytes[i+1]=bytes[i+2]=0;}
  const result=nativeImage.createFromBitmap(bytes,{width:18,height:18});result.setTemplateImage(true);return result;
}
module.exports={menuBarImage};
