export function atmosphere(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')!
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,phase=0,last=0
  const motes=Array.from({length:210},()=>[Math.random(),Math.random(),Math.random()])
  function draw(now:number){
    frame=0
    if(reduced.matches){
      ctx.clearRect(0,0,canvas.width,canvas.height)
      return
    }
    frame=requestAnimationFrame(draw)
    if(now-last<32)return
    last=now
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
    ctx.clearRect(0,0,w,h)
    const t=now/1000
    const night=Math.min(1,Math.max(0,(phase-5.57)*2.1))
    if(night>0){
      ctx.fillStyle='#fff3de'
      for(const [a,b,c] of motes){
        ctx.globalAlpha=night*(.41+.35*Math.sin(t*(1+c*2)+a*217))
        ctx.fillRect(a*w,b*h*.41,.5+c,.5+c)
      }
      const streak=(t%9)/.79
      if(streak<1){
        ctx.globalAlpha=Math.sin(streak*Math.PI)*night
        const x=w*(.83-streak*.32),y=h*(.06+streak*.29)
        const light=ctx.createLinearGradient(x,y,x+w*.065,y-h*.059)
        light.addColorStop(0,'#fff')
        light.addColorStop(1,'transparent')
        ctx.strokeStyle=light
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.lineTo(x+w*.065,y-h*.059)
        ctx.stroke()
      }
      const narrow=w/h<=1.02
      const zoom=1+.21*Math.min(1,(7-phase)/.85)
      const ph=narrow?Math.min(h,w*1.06):h
      ctx.save()
      ctx.translate(w*(.5+(narrow?.214:.169)*zoom),h*(.68+.02*zoom)+ph*.079*zoom)
      ctx.scale(zoom*ph/820,zoom*ph/820)
      ctx.globalCompositeOperation='lighter'
      for(let i=0;i<60;i++){
        const [a,b,c]=motes[i]
        const age=(a+t*(.37+c*.35))%1
        ctx.fillStyle='#ff8529'
        ctx.globalAlpha=night*(1-age)*.88
        ctx.fillRect((b-.5)*39+age*age*44+Math.sin(t*4+a*37)*5,-age*120,-1.45,2.9)
      }
      for(let i=0;i<18;i++){
        const [a,b,c]=motes[i]
        const x=(a-.5)*46,y=-12-(21+b*26)*(.83+.21*Math.sin(t*10+c*35))
        ctx.globalAlpha=night*.22
        ctx.fillStyle='#ff9c36'
        ctx.beginPath()
        ctx.moveTo(x-8,8)
        ctx.quadraticCurveTo(x-10,y*.64,x+7*Math.sin(t*9+c*18),y)
        ctx.lineTo(x+7,5)
        ctx.fill()
      }
      ctx.restore()
    }else{
      const road=phase>=2.49&&phase<3.94
      ctx.fillStyle='#fec982'
      for(const [a,b,c] of motes){
        ctx.globalAlpha=(.12+.38*c)*(road?.5:1)
        const u=(a+t*(.032+c*.055)+phase*.13)%1
        const y=(road?.32:.55)+b*(road?.19:.36)+.013*Math.sin(t+30*c)
        ctx.fillRect(u*w,y*h,road?c*2:1+c*2,.42+c)
      }
    }
    ctx.globalAlpha=1
  }
  frame=requestAnimationFrame(draw)
  return {
    move(value:number){phase=value;if(!frame&&!reduced.matches)frame=requestAnimationFrame(draw)},
    dispose(){cancelAnimationFrame(frame)}
  }
}
