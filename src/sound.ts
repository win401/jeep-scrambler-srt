// Synthesize a low firing pulse and filtered wind. Audio starts only on user input.
export function soundtrack(){
  const ctx=new AudioContext()
  const mix=ctx.createGain()
  mix.gain.value=0
  mix.connect(ctx.destination)
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let k=0;k<samples.length;k++)samples[k]=Math.random()*2-1
  const air=ctx.createBufferSource()
  air.buffer=noise
  air.loop=true
  const gust=ctx.createBiquadFilter()
  gust.type='lowpass'
  gust.frequency.value=240
  air.connect(gust).connect(mix)
  air.start()
  const motor=ctx.createGain()
  motor.connect(mix)
  const notes=[1,1.51,2,3,4.01,6].map((r,i)=>{
    const tone=ctx.createOscillator()
    const volume=ctx.createGain()
    volume.gain.value=.18/(i+1)
    tone.frequency.value=43*r
    tone.connect(volume).connect(motor)
    tone.start()
    return {tone,r}
  })
  const crackle=ctx.createBufferSource()
  const sparks=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
  const fire=sparks.getChannelData(0)
  let pulse=0
  for(let i=0;i<fire.length;i++){
    if(Math.random()<.0005)pulse=Math.random()*.64
    fire[i]=(.022+pulse)*(Math.random()*2-1)
    pulse*=.992
  }
  crackle.buffer=sparks
  crackle.loop=true
  const burn=ctx.createGain()
  burn.gain.value=0
  crackle.connect(burn).connect(mix)
  crackle.start()
  let power=0
  function set(progress:number){
    const park=Math.min(1,Math.max(0,(progress-5.65)*2.3))
    power=Math.max(0,Math.min(1,(progress-2.24)*1.45,(4.86-progress)*1.55))
    burn.gain.setTargetAtTime(park*.86,ctx.currentTime,.31)
    motor.gain.setTargetAtTime((.32+power*.5)*(1-park),ctx.currentTime,.2)
    gust.frequency.setTargetAtTime(240+power*440,ctx.currentTime,.25)
    for(const {tone,r} of notes)tone.frequency.setTargetAtTime((43+power*(67+9*Math.sin(progress*13)))*r,ctx.currentTime,.12)
  }
  return {
    set,
    toggle(on:boolean){
      if(on)void ctx.resume()
      mix.gain.setTargetAtTime(on?.44:0,ctx.currentTime,.075)
    },
    rev(){
      const t=ctx.currentTime
      for(const {tone,r} of notes){
        tone.frequency.cancelScheduledValues(t)
        tone.frequency.setTargetAtTime(136*r,t,.17)
        tone.frequency.setTargetAtTime((43+power*17)*r,t+.48,.53)
      }
    },
    close(){void ctx.close()}
  }
}
