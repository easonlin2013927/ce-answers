'use strict';
const zlib=require('node:zlib');
function crc(buffer){let c=0xffffffff;for(const b of buffer){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([n,t,data,c]);}
function makeSpinnerFrames(){
  const size=32,header=Buffer.alloc(13);header.writeUInt32BE(size);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
  return Array.from({length:12},(_,frame)=>{
    const pixels=Buffer.alloc(size*(1+size*4));
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const dx=x-15.5,dy=y-15.5,r=Math.hypot(dx,dy);
      if(r<9 || r>14)continue;
      const angle=(Math.atan2(dy,dx)+Math.PI*2)%(Math.PI*2);
      const segment=Math.floor(angle/(Math.PI*2)*12),alpha=45+Math.round(((segment-frame+12)%12)/11*210);
      pixels.set([110,238,201,alpha],y*(1+size*4)+1+x*4);
    }
    return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
  });
}
class TrayActivity {
  constructor(tray,idle,frames,timers=globalThis){this.tray=tray;this.idle=idle;this.frames=frames;this.timers=timers;this.timer=null;this.index=0;}
  start(label){if(this.timer!==null)this.timers.clearInterval(this.timer);this.index=0;this.phase(label);this.tray.setImage(this.frames[0]);this.timer=this.timers.setInterval(()=>{this.index=(this.index+1)%this.frames.length;this.tray.setImage(this.frames[this.index]);},90);}
  phase(label){this.tray.setToolTip('ce-answers · '+label);}
  stop(label='隨時待命'){if(this.timer!==null){this.timers.clearInterval(this.timer);this.timer=null;}this.tray.setImage(this.idle);this.phase(label);}
}
module.exports={TrayActivity,makeSpinnerFrames};
