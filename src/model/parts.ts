import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type XYZ = [number,number,number]
export type XY = [number,number]
export type Mat = T.Material
export const { PI, sin, cos } = Math
export const sides = [-1,1]
export const finish = (color:number, roughness=.48, metalness=.1) =>
  new T.MeshStandardMaterial({color, roughness, metalness})
// A repeatable micro-grain for rubber and grained interior panels.
function grain(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=512
  const ctx=tile.getContext('2d')!
  const image=ctx.createImageData(512,512)
  let seed=81
  for(let i=0;i<image.data.length;i+=4){
    seed=16807*seed%2147483647
    image.data[i]=128+(seed%119)-59
    image.data[i+1]=128+((seed>>9)%119)-59
    image.data[i+2]=244
    image.data[i+3]=255
  }
  ctx.putImageData(image,0,0)
  const map=new T.CanvasTexture(tile)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(3,3)
  map.anisotropy=4
  return map
}
export function materials() {
  const normalMap=grain()
  function textured(color:number,roughness:number,strength:number){
    return new T.MeshStandardMaterial({color,roughness,normalMap,normalScale:new T.Vector2(strength,strength)})
  }
  const paint = new T.MeshPhysicalMaterial({color:0xff6309,metalness:.42,roughness:.205,clearcoat:1,clearcoatRoughness:.105})
  const led = finish(0xf9faff,.19,.4)
  led.emissive.set(0xfff9ef)
  led.emissiveIntensity=3
  const glass = new T.MeshPhysicalMaterial({color:0x314347,roughness:.06,metalness:.54,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false})
  const tail = finish(0x980b0b,.2,.36)
  tail.emissive.set(0xf40c00)
  const windshield = new T.MeshPhysicalMaterial({color:0x243238,roughness:.085,metalness:.33,ior:1.52,transparent:true,opacity:.42,depthWrite:false})
  return {paint, led, glass, windshield, tail, steel:finish(0x9ca0a2,.3,.92), chrome:finish(0xdfe0df,.16,.94),
    black:finish(0x151619,.44,.34), trim:textured(0x202124,.46,.23), dark:finish(0x060709,.76,0),
    tire:textured(0x242421,.68,.41), lugs:textured(0x292925,.73,.28), leather:textured(0x211f1e,.56,.3),
    fabric:textured(0x353432,.84,.68), graphite:finish(0x39393b,.32,.78), bronze:finish(0x806650,.435,.8),
    copper:finish(0xf88d33,.31,.63), amber:finish(0xff8106,.21,.18), red:finish(0xb30913,.24,.37)}
}
export type Palette = ReturnType<typeof materials>

export function group(parent:T.Object3D,name:string,p:XYZ=[0,0,0]){
  const g=new T.Group()
  g.name=name
  g.position.set(...p)
  parent.add(g)
  return g
}
export function mesh(g:T.Object3D,geo:T.BufferGeometry,m:Mat,p:XYZ=[0,0,0]){
  const item=new T.Mesh(geo,m)
  item.position.set(...p)
  g.add(item)
  return item
}
export function box(g:T.Object3D,m:Mat,p:XYZ,d:XYZ,r=0,segments=2){
  return mesh(g,r ? new RoundedBoxGeometry(...d,segments,r) : new T.BoxGeometry(...d),m,p)
}
export function rod(g:T.Object3D,m:Mat,a:XYZ,b:XYZ,r:number,n=16,r2=r){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
  const obj=mesh(g,new T.CylinderGeometry(r2,r,axis.length(),n),m)
  obj.position.set(...a).addScaledVector(axis,.5)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  return obj
}
export function tube(g:T.Object3D,m:Mat,pts:XYZ[],r:number,steps=28,n=12){
  return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),steps,r,n),m)
}
export function ring(g:T.Object3D,m:Mat,p:XYZ,r:number,wire:number,n=56){
  return mesh(g,new T.TorusGeometry(r,wire,8,n),m,p)
}
export function disc(g:T.Object3D,m:Mat,p:XYZ,r:number,depth:number,n=48){
  const o=mesh(g,new T.CylinderGeometry(r,r,depth,n),m,p)
  o.rotation.x=PI/2
  return o
}
export function panel(g:T.Object3D,m:Mat,outline:XY[],z:number,thickness:number,bevel=.004){
  const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)))
  const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4})
  return mesh(g,geo,m,[0,0,z-thickness/2])
}

// Each profile is a cross section. Duplicate boundary vertices at sharp creases.
export function skin(g:T.Object3D,m:Mat,sections:XYZ[][],reverse=false){
  const pos:number[]=[], uv:number[]=[], indices:number[]=[]
  const cols=sections[0].length
  sections.forEach((row,i)=>row.forEach((p,j)=>{
    pos.push(...p)
    uv.push(j/(cols-1),i/(sections.length-1))
    if(!i||!j)return
    const a=i*cols+j,b=a-1,c=a-cols,d=c-1
    if(reverse) indices.push(d,b,c,b,a,c)
    else indices.push(d,c,b,b,c,a)
  }))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g,geo,m)
}
export function label(g:T.Object3D,text:string,color:string,p:XYZ,w:number,h:number,angle=0,italic=false){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=160
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle=color
  ctx.font=(italic?'italic ':'')+'1000 130px Arial, sans-serif'
  ctx.textBaseline='middle'
  ctx.scale(980/ctx.measureText(text).width,1.4)
  ctx.fillText(text,2,61)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const mat=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.35,roughness:.5})
  const o=mesh(g,new T.PlaneGeometry(w,h),mat,p)
  o.rotation.y=angle
  return o
}

// Batch hardware per assembly, keeping the doors, wheels and seats independently movable.
export function batch(g:T.Group){
  const byMaterial=new Map<Mat,T.BufferGeometry[]>()
  g.updateWorldMatrix(true,true)
  const inverse=g.matrixWorld.clone().invert()
  g.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const geo=o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    if(!byMaterial.has(o.material)) byMaterial.set(o.material,[])
    byMaterial.get(o.material)!.push(geo)
    o.geometry.dispose()
  })
  g.clear()
  for(const [mat,geos] of byMaterial){
    const geometry=mergeGeometries(geos)
    if(mat instanceof T.MeshPhysicalMaterial && mat.clearcoat>0){
      // A shallow crown on the pressed metal softens the reflection across flat side panels.
      const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal')
      const n=new T.Vector3()
      for(let i=0;i<position.count;i++){
        n.fromBufferAttribute(normal,i)
        const y=position.getY(i)
        if(Math.abs(n.z)<.91 || y<.56 || y>1.57)continue
        const x=position.getX(i)
        n.x+=.021*sin(3*x)
        n.y+=.38*(y-1.05)+.035*cos(4*x)
        n.normalize()
        normal.setXYZ(i,n.x,n.y,n.z)
      }
    }
    const o=mesh(g,geometry,mat)
    o.castShadow=!mat.transparent
    o.receiveShadow=true
  }
  return g
}
