import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {createRig} from './rig'
import {axles,trackHalf} from './model/wheels'
import {PI,sin,cos} from './model/parts'

export const views=['전체','측면','후면','실내','휠','그릴']
const poses=[
  [-.765,.183,-.03,.959,0,1],
  [0,.102,0,.97,0,.98],
  [2.39,.219,.243,.94,0,1.02],
  [1.54,1.049,-.192,1.266,.071,.204],
  [-.298,.093,axles[0],.47,trackHalf,.364],
  [-1.204,.082,-2.125,1.064,.018,.337],
]
export function studio(canvas:HTMLCanvasElement,manual:()=>void){
  const rig=createRig(canvas,request)
  const {renderer,scene,camera,glow,car,p,rear,left,right}=rig
  let lit=true
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true
  controls.dampingFactor=.12
  controls.enablePan=false
  controls.minPolarAngle=.19
  controls.maxPolarAngle=PI*.494
  controls.minDistance=1.04
  controls.maxDistance=55
  controls.autoRotateSpeed=.92
  const home=new T.Vector3()
  let base=7,current=0,frame=0,last=0,doors=false,flipped=false,dirty=true
  let flight:{from:T.Vector3;to:T.Vector3;az:number;da:number;el:number;de:number;dist:number;end:number;start:number}|null=null
  const lowMotion=matchMedia('(prefers-reduced-motion: reduce)')
  function view(i:number,instant=false){
    current=i
    const [a,e,x,y,z,d]=poses[i]
    const focusX=camera.aspect<.86&&i<3?x*.32:x
    const az=controls.getAzimuthalAngle(),el=PI/2-controls.getPolarAngle()
    const da=Math.atan2(sin(a-az),cos(a-az))
    flight={from:controls.target.clone(),to:home.set(focusX,y,z).clone(),az,da,el,de:e-el,dist:controls.getDistance(),end:i===3?1.96:d*base,start:performance.now()-(instant||lowMotion.matches?1200:0)}
    controls.autoRotate=false
    request()
  }
  function request(){
    dirty=true
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function draw(now:number){
    frame=0
    const dt=Math.min(.05,(now-last)/1000)
    last=now
    if(flight){
      const f=flight
      const u=T.MathUtils.clamp((now-f.start)/880,0,1)
      const t=u*u*(3-2*u)
      const a=f.az+f.da*t,e=f.el+f.de*t,r=f.dist+(f.end-f.dist)*t
      controls.target.lerpVectors(f.from,f.to,t)
      camera.position.set(r*sin(a)*cos(e),r*sin(e),r*cos(e)*cos(a)).add(controls.target)
      if(u===1)flight=null
    }
    const open=doors?-1.05:0, flip=flipped?PI:0
    const animate=Math.abs(open-left.rotation.y)+Math.abs(flip-rear.rotation.y)>.0001
    if(animate){
      const k=lowMotion.matches?1:1-Math.exp(-dt*9)
      left.rotation.y+=(open-left.rotation.y)*k
      right.rotation.y=-left.rotation.y
      rear.rotation.y+=(flip-rear.rotation.y)*k
      renderer.shadowMap.needsUpdate=true
    }
    const changed=controls.update(dt)
    canvas.classList.toggle('magnified',controls.getDistance()<base*.88)
    if(changed||animate||dirty){
      glow.opacity=lit?T.MathUtils.smoothstep(-sin(controls.getAzimuthalAngle()),.29,.86)*.88*T.MathUtils.smoothstep(controls.getDistance(),1.5,8):0
      camera.zoom=T.MathUtils.lerp(.56,1,T.MathUtils.clamp((controls.getDistance()-2.05)/3.85,0,1))
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    }
    dirty=false
    if(animate||flight||controls.autoRotate||changed)request()
  }
  function stop(){
    flight=null
    controls.autoRotate=false
    manual()
    request()
  }
  controls.addEventListener('start',stop)
  controls.addEventListener('change',request)
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    const ratio=w/h
    const span=Math.max(4.19,(ratio<.86?5.85:6.54)/ratio)
    base=Math.max(16.8,span*2.09)
    camera.fov=Math.atan(span/(2*base))*360/PI
    camera.setViewOffset(w,h,0,Math.round(h*(ratio<.86?.012:-.006)),w,h)
    camera.updateProjectionMatrix()
    const spinning=controls.autoRotate
    view(current,true)
    controls.autoRotate=spinning
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    view,
    spin(on:boolean){flight=null;controls.autoRotate=on;request()},
    color(value:string){p.paint.color.set(value);request()},
    lights(on:boolean){lit=on;p.led.emissiveIntensity=on?3:0;p.tail.emissiveIntensity=on?1:0;p.led.color.set(on?0xf9faff:0x575860);request()},
    doors(on:boolean){doors=on;request()},
    bench(on:boolean){flipped=on;request()},
    zoom(factor:number){flight=null;camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);request()},
    async save(){
      const {GLTFExporter}=await import('three/examples/jsm/exporters/GLTFExporter.js')
      const glb=await new GLTFExporter().parseAsync(car,{binary:true,onlyVisible:true})
      const url=URL.createObjectURL(new Blob([glb as ArrayBuffer],{type:'model/gltf-binary'}))
      const a=document.createElement('a')
      a.href=url;a.download='scrambler-srt-v2.glb';a.click()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
    },
    dispose(){
      observer.disconnect()
      cancelAnimationFrame(frame)
      controls.dispose()
      rig.dispose()
    }
  }
}
