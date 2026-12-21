const rect=document.getElementById('rect');let start;
window.ce.onSelectionImage(data=>{document.getElementById('screen').src=data;});
addEventListener('keydown',event=>{if(event.key==='Escape')window.ce.selectRegion(null);});
addEventListener('pointerdown',event=>{if(event.button!==0)return;start={x1:event.clientX,y1:event.clientY};rect.style.display='block';document.getElementById('shade').style.display='none';});
addEventListener('pointermove',event=>{if(!start)return;Object.assign(rect.style,{left:Math.min(start.x1,event.clientX)+'px',top:Math.min(start.y1,event.clientY)+'px',width:Math.abs(event.clientX-start.x1)+'px',height:Math.abs(event.clientY-start.y1)+'px'});});
addEventListener('pointerup',event=>{if(start){window.ce.selectRegion({...start,x2:event.clientX,y2:event.clientY});start=null;}});
