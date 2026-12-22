import {reflectionFeed} from './model/mirrors'
import * as T from 'three'
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js'
import {materials,PI,sin,cos} from './model/parts'
import {body,door} from './model/body'
import {runningGear,axles,trackHalf} from './model/wheels'
import {nose,tailgate} from './model/ends'
import {cabin} from './model/cabin'
import {weathering} from './details'

// Keep a distant, irregular ridgeline in the reflected sky even after PMREM filtering.
function lightTent(renderer:T.WebGLRenderer,sky:T.DataTexture){
  const {width,height}=sky.image
  const pixels=sky.image.data as unknown as Float32Array
  const data=new Float32Array(width*height*4)
  const ridge=Array.from({length:width},(_,j)=>{
    const a=(j/width-.5)*2*PI
    return .052+.034*sin(7*a)+.011*sin(29*a)+.007*sin(62*a)+.068*Math.max(0,cos(5*a))**6
  })
  for(let i=0;i<height;i++){
    const b=(i/height-.5)*PI
    const y=sin(b)
    for(let j=0;j<width;j++){
      const a=(j/width-.5)*2*PI,x=cos(a)*cos(b),z=sin(a)*cos(b)
      let v=y<0 ? .14+.36*(1+y) : .12+.68*y
      if(y<.14 && y>-.09) v=.032
      if(y<-.1 && y>-.42)v+=.66*(1+sin(18*y))*(.5+.5*cos(5*a))
      if(z>.6 && x>-.17 && x<.18 && y>.09 && y<.7)v+=3.2
      if(y>.25 && y<.38 && Math.abs(x)<.78)v+=z>0?1.7:6
      if(y<.14&&y>-.09)v+=.074*(1+cos(45*a))+.12*(1+sin(19*a))
      if(y>-.16 && y<-.115 && z>0)v+=.95
      if(x<-.48 && z<-.55 && y>-.05 && y<.55)v+=5
      if(y>.49&&y<.89 && x>-.24&&x<.16)v+=5
      if(y>.56 && y<.62 && x<.2)v+=2.5
      if(y>.72 && Math.abs(x)<.56 && Math.abs(z)<.53)v+=1.7
      if(z<-.83 && y>.06 && y<.49)v+=3
      if(x<-.65 && Math.abs(z)<.2 && y>.16)v+=3
      if(x>.81 && y>.09 && y<.45)v+=3
      if(x<-.58 && z>.49 && y<.59)v*=.56
      const k=4*(i*width+j)
      const source=4*((height-i-1)*width+(j+312)%width)
      // Clamp the HDR sun: its direct contribution comes from the shadow-casting key light.
      const rise=y-ridge[j]
      const terrain=y<0?.46+.36*(-y):rise<0?.095:1
      const haze=rise>0?Math.exp(-rise*11)*(.98+.48*cos(3*a)):0
      const scale=1.53*Math.min(1,8/(pixels[source+1]+.001))*terrain
      data[k]=v*.17+pixels[source]*scale+haze*2.8
      data[k+1]=v*.18+pixels[source+1]*scale+haze*1.84
      data[k+2]=v*.2+pixels[source+2]*scale+haze*1.05
      data[k+3]=1
    }
  }
  const hdr=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType)
  hdr.mapping=T.EquirectangularReflectionMapping
  hdr.needsUpdate=true
  const gen=new T.PMREMGenerator(renderer)
  const env=gen.fromEquirectangular(hdr)
  gen.dispose()
  hdr.dispose()
  return env
}
function contact(){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const c=canvas.getContext('2d')!
  c.scale(128,128)
  c.translate(4,2)
  function shade(x:number,z:number,w:number,h:number,alpha:number){
    c.save()
    c.translate(x,z)
    c.scale(w,h)
    const grad=c.createRadialGradient(0,0,0,0,0,1)
    grad.addColorStop(0,'rgba(12,9,7,'+alpha+')')
    grad.addColorStop(.48,'rgba(18,14,12,'+alpha*.76+')')
    grad.addColorStop(1,'rgba(30,27,22,0)')
    c.fillStyle=grad
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  shade(.23,-.19,3.4,1.71,.41)
  shade(0,.02,2.47,1.19,.63)
  shade(0,0,3.22,1.55,.8)
  shade(-.16,.04,2.81,1.032,.72)
  for(const x of axles){
    shade(x,0,1.28,1.23,.68)
    for(const z of [-trackHalf,trackHalf]){
      shade(x,z,.655,.37,.68)
      shade(x,z,.31,.23,1)
      shade(x,z,.422,.293,1)
      shade(x,z,.274,.218,1)
      shade(x,z,.184,.195,1)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
  const shadow=new T.Mesh(new T.PlaneGeometry(8,4),mat)
  shadow.rotation.x=-PI/2
  return shadow
}

export function createRig(canvas:HTMLCanvasElement,request:()=>void,desert?:T.Texture){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  renderer.toneMapping=T.NeutralToneMapping
  renderer.toneMappingExposure=1.05
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene()
  const lens=document.createElement('canvas')
  lens.width=lens.height=128
  const ctx=lens.getContext('2d')!
  const halo=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,.86],[.16,.41],[.37,.13],[.7,.034],[1,0]])halo.addColorStop(r,'rgba(255,247,220,'+a+')')
  ctx.fillStyle=halo
  ctx.fillRect(0,0,128,128)
  const glowMap=new T.CanvasTexture(lens)
  const glow=new T.SpriteMaterial({map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  for(const s of [-1,1]){
    const lamp=new T.Sprite(glow)
    lamp.scale.setScalar(.38)
    lamp.position.set(-2.229,1.17,s*.574)
    scene.add(lamp)
  }
  let env:T.WebGLRenderTarget|undefined
  let disposed=false
  scene.environmentIntensity=.92
  const key=new T.DirectionalLight(0xfff1de,2.21)
  key.position.set(-4,7,2)
  key.castShadow=true
  key.shadow.mapSize.set(2048,2048)
  Object.assign(key.shadow.camera,{left:-3.35,right:3.35,top:3.35,bottom:-3.35,near:.3,far:16})
  key.shadow.normalBias=.004
  key.shadow.bias=-.00016
  const rim=new T.DirectionalLight(0xddebff,1.4)
  rim.position.set(1,3,-4)
  scene.add(key,rim,contact())
  const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({opacity:.038,depthWrite:false}))
  floor.receiveShadow=true
  floor.rotation.x=-PI/2
  floor.position.y=-.003
  scene.add(floor)
  const car=new T.Group()
  car.name='Scrambler SRT Concept'
  const p=materials()
  const sunset=new T.Uniform(1)
  weathering(p,desert?{map:desert,sunset}:undefined)
  runningGear(car,p)
  body(car,p)
  const face=nose(car,p)
  const hinge=tailgate(car,p)
  const mirrors=reflectionFeed()
  const {rear,steering,updateInstruments}=cabin(car,p,mirrors)
  const left=door(car,p,1,mirrors),right=door(car,p,-1,mirrors)
  scene.add(car)
  renderer.shadowMap.needsUpdate=true
  const camera=new T.PerspectiveCamera(26,1,.03,120)
  const fill=new T.HemisphereLight(0xfff7ef,0x9c9ba1,1.76)
  scene.add(fill)
  new RGBELoader().setDataType(T.FloatType).load(new URL('./dry_cracked_lake_1k.hdr',import.meta.url).href,sky=>{
    if(!disposed){
      env=lightTent(renderer,sky)
      scene.environment=env.texture
      scene.remove(fill)
      request()
    }
    sky.dispose()
  })
  return {renderer,scene,camera,key,rim,glow,car,p,rear,steering,updateInstruments,mirrors,left,right,face,hinge,sunset,
    dispose(){
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.normalMap?.dispose();o.material.dispose()}})
      glowMap.dispose()
      glow.dispose()
      key.shadow.dispose()
      disposed=true
      env?.dispose()
      renderer.dispose()
    }
  }
}
