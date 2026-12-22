import * as T from 'three'
import {trail} from './trail'
import {campsite} from './details'
import {dustTrail} from './dust'
import {createRig} from './rig'
import {axles,trackHalf} from './model/wheels'

const {lerp,smoothstep,clamp}=T.MathUtils
// Stop, bearing, elevation, focus point, camera distance, frame width, screen anchor, minimum frame height.
const shots=[
  [0,-.87,.138,-.055,1,0,12.6,8.46,.688,.568,3.99],
  [.16,-.87,.138,-.055,1,0,12.6,8.46,.688,.568,3.99],
  [.54,-1.49,.08,-.99,1,0,9.5,5.9,.50,.52,2.95],
  [1,-2.06,.18,-2.26,1.09,0,5,3.47,.33,.513,1.9],
  [1.5,-1.24,.038,-1.16,.942,.2,7,5.32,.50,.51,2.7],
  [2,-.408,.119,axles[0],.512,trackHalf,4.5,2.66,.305,.535,1.52],
  [2.31,.48,.66,-.07,1.37,.18,5.6,3.95,.5,.52,2.15],
  [2.52,1.47,.32,-.42,1.49,.36,1.68,1.46,.5,.5,.95],
  [3.94,-1.06,.116,-.45,1,.3,9,5.8,.5,.57,3.2],
  [4.34,-.26,.081,0,1,0,11.7,7.7,.5,.598,4.1],
  [5,2.14,.77,.683,1.275,0,7,5.04,.68,.53,2.7],
  [5.56,2.784,.33,.2,1,0,11,6.74,.50,.54,3.64],
  [6,1.28,.214,1.35,1.04,0,9,6.55,.416,.576,3.54],
  [6.37,1.13,.168,1.64,1.05,0,9.2,6.15,.4,.587,3.4],
  [7,.83,.123,0,1,0,16,11.8,.304,.672,6.46]
]
const mobile=[
  [5.27,.674],[5.27,.674],[4.16,.605],[2.41,.662],[4.41,.611],[1.76,.672],
  [2.9,.52],[1.35,.5],[5.23,.53],[5.89,.568],[3.98,.679],[4.45,.608],
  [4.9,.58],[4.85,.59],[8.85,.677]
]
export function drive(canvas:HTMLCanvasElement){
  let raf=0,previous=0
  function invalidate(){
    if(!raf)raf=requestAnimationFrame(draw)
  }
  const desert=new T.TextureLoader().load(new URL('./dusk.webp',import.meta.url).href,invalidate)
  desert.colorSpace=T.SRGBColorSpace
  const rig=createRig(canvas,invalidate,desert)
  const {renderer,camera,scene,key,rim,glow,p,car,steering,left,right,rear}=rig
  const stage=canvas.parentElement!
  const driver=new T.PerspectiveCamera(75,1,.025,7)
  const steeringOrigin=steering.quaternion.clone()
  let road:ReturnType<typeof trail>|undefined
  const kit=campsite(car,p)
  const lOrigin=left.position.clone(),rOrigin=right.position.clone()
  const bulbs=scene.children.filter(o=>o instanceof T.Sprite)
  const wheels=car.children.filter(obj=>obj.name.endsWith(' wheel'))
  const suspension=new T.Group()
  suspension.add(...car.children.filter(o=>!wheels.includes(o)))
  car.add(suspension)
  const dust=dustTrail(scene)
  const aim=new T.Vector3()
  const color=new T.Color()
  const dayKey=new T.Color(0xffdac2),moonKey=new T.Color(0xacc7ff)
  const dayRim=new T.Color(0xff9f49),moonRim=new T.Color(0x8dbeff)
  key.position.set(-4,5,4)
  rim.position.set(4,2,-3)
  p.paint.color.set(0xf75b0a)
  let w=0,h=0,section=0,mx=0,my=0,px=0,py=0,headlights=true,flipped=false
  let inDrive=false,cruise=0,doorAngle=0,seatAngle=0,lastSection=-1
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function draw(now:number){
    raf=0
    if(!w||!h)return
    const dt=clamp((now-previous)/1000,.001,.062)
    previous=now
    const ease=reduced.matches?1:1-Math.exp(-dt*7.5)
    px=lerp(px,mx,ease)
    py=lerp(py,my,ease)
    const inCab=section>=2.49&&section<3.94
    const follow=Math.abs(px-mx)+Math.abs(py-my)>.001
    if(!road&&section>1.2&&section<3.94)road=trail(invalidate)
    if(inCab&&road){
      canvas.style.opacity="1"
      stage.style.setProperty("--hero","0")
      stage.style.setProperty("--wipe","110%")
      // Render the moving trail, then the actual vehicle interior from the driver's seat.
      const {turn,jolt,mirror}=road.render(renderer,w,h,clamp((section-2.49)/1.45,0,1),px,stage)
      inDrive=true
      rig.mirrors.show(mirror)
      const speed=Math.round(12+clamp((section-2.49)*1.42,0,1)*73+6*Math.sin(section*13))
      rig.updateInstruments(clamp((section-2.49)/1.45,0,1),turn,speed)
      // Restore cockpit lighting even on a deep link directly into the drive.
      key.color.copy(dayKey);key.intensity=1.91
      rim.color.copy(dayRim);rim.intensity=2.32
      scene.environmentIntensity=.82
      renderer.toneMappingExposure=.98
      driver.aspect=w/h
      driver.fov=driver.aspect<1.02?96:clamp(80-3*driver.aspect,66,78)
      driver.position.set(.216,1.621+jolt*.42,.347+turn*.012)
      driver.rotation.set((driver.aspect<1.02?-.072:-.115)+jolt*.32+py*.035,Math.PI/2-(driver.aspect<1.02?.126:.013)+px*.071,turn*.029+jolt*.31,'YXZ')
      driver.updateProjectionMatrix()
      steering.quaternion.copy(steeringOrigin)
      steering.rotateZ(-turn*1.34+jolt*.81)
      suspension.rotation.set(0,0,0)
      suspension.position.y=0
      dust.update(0,0,canvas.height)
      renderer.autoClear=false
      renderer.clearDepth()
      renderer.render(scene,driver)
      renderer.autoClear=true
      if(follow)invalidate()
      return
    }
    if(inDrive){rig.mirrors.hide();rig.updateInstruments(0,0,0);inDrive=false}
    steering.quaternion.copy(steeringOrigin)
    const i=shots.findIndex((_,k)=>k===shots.length-2||shots[k+1][0]>section)
    const a=shots[i],b=shots[i+1]
    const t=smoothstep(section,a[0],b[0])
    const blend=(k:number)=>lerp(a[k],b[k],t)
    const narrow=w/h<=1.02
    const chase=smoothstep(section,3.9,4.07)*(1-smoothstep(section,4.36,4.77))
    const camp=smoothstep(section,5.66,6.24)
    const span=narrow?Math.max(lerp(mobile[i][0],mobile[i+1][0],t),w/h*blend(10)*1.61):Math.max(blend(7),w/h*blend(10))
    const u=narrow?.5-.213*smoothstep(section,6.36,7):blend(8)
    const v=narrow?lerp(mobile[i][1],mobile[i+1][1],t):blend(9)
    const yaw=blend(1)+px*.064
    const elev=blend(2)+py*.026
    const distance=blend(6)
    aim.set(blend(3),blend(4),blend(5))
    camera.position.setFromSphericalCoords(distance,Math.PI/2-elev,yaw).add(aim)
    camera.lookAt(aim)
    camera.fov=2*Math.atan(span*h/(2*w*distance))*180/Math.PI
    camera.setViewOffset(w,h,(.5-u)*w,(.5-v)*h,w,h)
    const night=smoothstep(section,5.16,5.96)
    rig.sunset.value=1-night
    const hero=1-smoothstep(section,.075,.185)
    stage.style.setProperty('--hero',hero>0?'1':'0')
    stage.style.setProperty('--wipe',(110-120*hero)+'%')
    stage.style.setProperty('--hero-width',(4.66/span*100)+'%')
    stage.style.setProperty('--hero-x',((u-.012+px*.009)*100)+'%')
    stage.style.setProperty('--hero-y',((v+(narrow?.023:.03)+py*.006)*100)+'%')
    canvas.style.opacity=hero===1?'0':'1'
    if(hero===1){
      if(follow)invalidate()
      return
    }
    const explode=smoothstep(section,.68,.993)*(1-smoothstep(section,1.06,1.37))
    rig.face.slots.position.z=explode*.32
    rig.face.lamps.forEach((lamp,j)=>lamp.position.set((j?1:-1)*explode*.108,.042*explode,.57*explode))
    rig.hinge.rotation.x=smoothstep(section,6,6.31)*Math.PI/2
    const time=reduced.matches?0:now*.001
    const fire=camp*(9+Math.sin(time*12)+.63*Math.sin(time*23))
    kit(smoothstep(section,6.24,6.47),fire)
    key.color.lerpColors(dayKey,moonKey,night)
    key.intensity=lerp(1.83,.55,night)
    rim.color.lerpColors(dayRim,moonRim,night)
    rim.intensity=lerp(4.35,2.6,night)
    scene.environmentIntensity=lerp(.81,.23,night)
    renderer.toneMappingExposure=lerp(.96,.81,night)
    const beam=headlights?1:1-Math.exp(-((section-1)**2)*19)
    bulbs.forEach((lamp,i)=>lamp.position.set(-2.229-explode*.57,1.17+.042*explode,(i?1:-1)*(.574+explode*.108)))
    glow.opacity=beam*smoothstep(-Math.sin(yaw),.15,.81)*lerp(1.6,1.2,smoothstep(section,.35,1))
    p.led.emissiveIntensity=beam*5.5
    p.led.color.lerpColors(color.set(0x505257),dayKey,beam)
    p.tail.emissiveIntensity=1.2+night*2
    const approach=smoothstep(section,5.41,5.76)*(1-smoothstep(section,5.76,6.02))
    const speed=reduced.matches?0:chase+approach*.48
    const impact=smoothstep(section,1.68,1.94)*(1-smoothstep(section,2.01,2.26))
    cruise+=speed*dt
    const cycle=section*88+cruise*23
    suspension.position.y=speed*(.024*Math.sin(cycle)+.013*Math.sin(cycle*2.37))-impact*.05
    suspension.rotation.z=speed*(.012*Math.cos(cycle)-.009)+impact*.024
    suspension.rotation.x=-impact*.04
    const reveal=1-smoothstep(section,.11,.43)
    dust.update(section*4.1+time*.23,speed+reveal*.82,canvas.height)
    stage.style.setProperty('--run',(-4.4+(section-3.94)*10)*chase+'%')
    const roll=cruise*16+smoothstep(section,1.53,2.49)*Math.PI*2+smoothstep(section,3.92,4.79)*24+smoothstep(section,5.35,6.02)*9
    for(const wheel of wheels)wheel.rotation.z=roll*Math.sign(wheel.position.z)
    const opening=smoothstep(section,4.59,4.92)*(1-smoothstep(section,5.12,5.45))
    const detach=smoothstep(section,4.75,4.98)*(1-smoothstep(section,5.1,5.32))
    left.position.copy(lOrigin)
    right.position.copy(rOrigin)
    left.position.y+=detach*.31
    right.position.y+=detach*.31
    left.position.z+=detach*.75
    right.position.z-=detach*.75
    left.scale.setScalar(1-detach*.999)
    right.scale.copy(left.scale)
    left.visible=right.visible=detach<.998
    const targetDoor=opening*1.08
    const targetSeat=(flipped?1:smoothstep(section,5.07,5.33))*(1-smoothstep(section,5.49,5.85))*Math.PI
    const moving=Math.abs(doorAngle-targetDoor)+Math.abs(seatAngle-targetSeat)>.0001
    doorAngle=lerp(doorAngle,targetDoor,ease)
    seatAngle=lerp(seatAngle,targetSeat,ease)
    left.rotation.y=-doorAngle
    right.rotation.y=doorAngle
    rear.rotation.y=seatAngle
    if(moving||lastSection!==section)renderer.shadowMap.needsUpdate=true
    lastSection=section
    renderer.render(scene,camera)
    if(moving||follow||(!reduced.matches&&(camp>0||speed>0||reveal>0)))invalidate()
  }
  const resize=()=>{
    w=canvas.clientWidth
    h=canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(w,h,false)
    invalidate()
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  return {
    move(progress:number){section=clamp(progress,0,7);invalidate()},
    point(x:number,y:number){if(!reduced.matches){mx=x;my=y;invalidate()}},
    lights(on:boolean){headlights=on;invalidate()},
    flip(on:boolean){flipped=on;invalidate()},
    dispose(){observer.disconnect();cancelAnimationFrame(raf);road?.dispose();dust.dispose();desert.dispose();rig.dispose()}
  }
}
