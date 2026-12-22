import * as T from 'three'

const {sin,cos,abs}=Math
const {smoothstep}=T.MathUtils
const path=(s:number)=>3.8*sin(.084*s)+1.55*sin(.14*s+.8)
const level=(s:number)=>.34*sin(s*.094)+.09*cos(s*.36)
function height(x:number,s:number){
  const bank=smoothstep(abs(x),1.6,14)
  return level(s)+.04*sin(x*1.2+s*.75)+bank*(1.1+.87*sin(.29*x+.12*s)+.42*cos(.56*x-.44*s)+.26*sin(x*1.6+s*.56))
}

// The camera, wheel ruts, rock beds and shoulders share the same curved centerline.
export function trail(ready:()=>void){
  let lastDistance=-1000
  const loaded=()=>{lastDistance=-1000;ready()}
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(63,1,.045,130)
  const map=new T.TextureLoader().load(new URL('./trailbed.webp',import.meta.url).href,loaded)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  const earth=new T.PlaneGeometry(200,358,220,482)
  const {position,uv}=earth.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),s=position.getY(i)+99
    position.setXYZ(i,x+path(s),height(x,s),-s)
    uv.setXY(i,x/9+.5,s/10)
  }
  earth.computeVertexNormals()
  const soil=new T.MeshLambertMaterial({map,color:0xd6b79c,transparent:true,toneMapped:false})
  soil.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= 1.0-smoothstep(29.,84.,vFogDepth);\n#include <opaque_fragment>')
  }
  const ground=new T.Mesh(earth,soil)
  ground.renderOrder=-2
  scene.add(ground)
  scene.fog=new T.FogExp2(0xb45a32,.026)
  const sun=new T.DirectionalLight(0xffd19b,2.7)
  sun.position.set(7,4,-6)
  scene.add(sun,new T.HemisphereLight(0xfff1ed,0xad6253,1.46))
  let state=242
  const rand=()=> (state=state*16807%2147483647)/2147483647
  const count=3370
  function rocks(n:number,detail:number){
    const rock=new T.IcosahedronGeometry(1,detail)
    const vertices=rock.attributes.position
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
      const r=1+.12*sin(x*5+y*6+z*12)+.07*cos(y*28)+.03*sin(53*x+65*z)
      vertices.setXYZ(i,x*r,Math.min(.71,y*r)+x*.14+sin(z*13+x*19)*.04,z*r)
    }
    rock.computeVertexNormals()
    const material=new T.MeshLambertMaterial({map,toneMapped:false,transparent:true})
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'diffuseColor.a *= 1.0-smoothstep(23.,56.,vFogDepth);\n#include <opaque_fragment>')
    }
    const mesh=new T.InstancedMesh(rock,material,n)
    mesh.renderOrder=-1
    return mesh
  }
  const boulders=rocks(125,7),stones=rocks(count-125,1)
  const shadowCanvas=document.createElement('canvas')
  shadowCanvas.width=shadowCanvas.height=96
  const ink=shadowCanvas.getContext('2d')!
  const fade=ink.createRadialGradient(48,48,0,48,48,48)
  fade.addColorStop(0,'#210f08');fade.addColorStop(.4,'#261308e6');fade.addColorStop(1,'#421d0700')
  ink.fillStyle=fade;ink.fillRect(0,0,96,96)
  const shadowMap=new T.CanvasTexture(shadowCanvas)
  shadowMap.colorSpace=T.SRGBColorSpace
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:shadowMap,opacity:.85,transparent:true,depthWrite:false}),count)
  shadows.renderOrder=-1.5
  const o=new T.Object3D()
  for(let i=0;i<count;i++){
    const s=rand()*316-78
    const big=i<125
    const radius=big?.5+rand()*2.9:.025+rand()**4*.55
    const x=(i%2?1:-1)*((big?7:1.55)+rand()**2*(big?22:11)+radius)
    o.position.set(path(s)+x,height(x,s)-radius*.12,-s)
    o.rotation.set(rand()*.32,rand()*6,.14-rand()*.28)
    o.scale.set(radius,(big?.5+rand()*.86:.48+rand()*.48)*radius,radius*(.75+rand()))
    o.updateMatrix()
    const mesh=big?boulders:stones
    const idx=big?i:i-125
    mesh.setMatrixAt(idx,o.matrix)
    mesh.setColorAt(idx,new T.Color(0xb6a195).multiplyScalar(.32+rand()*.65))
    o.position.x-=radius*.54
    o.position.y+=radius*.12+.012
    o.scale.set(radius*1.99,radius*1.33,1)
    o.rotation.set(-Math.PI/2,0,.54)
    o.updateMatrix()
    shadows.setMatrixAt(i,o.matrix)
  }
  scene.add(boulders,stones,shadows)
  // An independent rear-facing lens renders the same canyon. Keep the terrain
  // alive behind the start line too, so reversing the scroll has no blank frame.
  const rear=new T.PerspectiveCamera(49,2.6,.095,94)
  const target=new T.WebGLRenderTarget(832,320,{depthBuffer:true,stencilBuffer:false})
  const sky=new T.TextureLoader().load(new URL('./dusk.webp',import.meta.url).href,loaded)
  sky.colorSpace=T.SRGBColorSpace
  sky.repeat.set(.93,.79)
  sky.offset.set(.03,-.008)
  return {
    render(renderer:T.WebGLRenderer,w:number,h:number,t:number,look:number,stage:HTMLElement){
      const s=4+154*t
      const turn=(path(s+9)-path(s))/9
      const jolt=sin(s*2.7)*.012+.007*cos(s*5.4)
      camera.aspect=w/h
      camera.fov=w<h?74:61
      camera.updateProjectionMatrix()
      camera.position.set(path(s)-.23,level(s)+1.64+jolt,-s)
      camera.rotation.set((w<h?-.203:-.174)+.009*sin(s*.4),-turn*.84-look*.095,.022*sin(.14*s)+jolt*.2,'YXZ')
      stage.style.setProperty('--bend',(-turn*6-look*2)+'%')
      if(Math.abs(s-lastDistance)>.012){
        // Local curvature of the wake, rather than the next bend in front.
        const behind=Math.atan2(path(s-5)-path(s+1),6)
        rear.position.set(path(s)-.285,level(s)+1.62+jolt,-s+.32)
        rear.rotation.set(-.135+jolt*.38,Math.PI+behind,.008*Math.sin(.09*s),'YXZ')
        sky.offset.x=.032+behind*.06
        scene.background=sky
        renderer.setRenderTarget(target)
        renderer.render(scene,rear)
        renderer.setRenderTarget(null)
        scene.background=null
        lastDistance=s
      }
      renderer.render(scene,camera)
      return {turn,jolt,mirror:target.texture}
    },
    dispose(){
      shadowMap.dispose()
      target.dispose()
      sky.dispose()
      map.dispose()
      for(const mesh of [ground,boulders,stones,shadows]){
        mesh.geometry.dispose()
        mesh.material.dispose()
        if(mesh instanceof T.InstancedMesh)mesh.dispose()
      }
    }
  }
}
