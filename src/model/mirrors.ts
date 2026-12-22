import * as T from 'three'
import {box,disc,group,mesh,rod,tube,type Palette,type XY} from './parts'

// One wide rear view is shared by the three differently cut mirrors. The screen
// coordinates are local to each piece of glass, so they survive static batching.
export function reflectionFeed(){
  const live=new T.Uniform(0)
  const image=new T.Uniform<T.Texture|null>(null)
  function glass(side:number){
    const mirror=new T.MeshStandardMaterial({color:0xc2c6cc,metalness:1,roughness:.048,envMapIntensity:.78})
    mirror.customProgramCacheKey=()=>'convex-silver-'+side
    mirror.onBeforeCompile=shader=>{
      shader.uniforms.uRear=image
      shader.uniforms.uLive=live
      shader.uniforms.uWing={value:side}
      shader.vertexShader='varying vec2 mirrorUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmirrorUV=uv;')
      shader.fragmentShader='varying vec2 mirrorUV; uniform sampler2D uRear; uniform float uLive,uWing;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=mirrorUV-.5;
        float r=dot(q,q);
        vec2 glassXY=q*(1.+.14*r);
        float outer=abs(uWing);
        // Left/right use the appropriate shoulder. Reversing X makes this a
        // mirror, rather than a second forward-looking video display.
        vec2 st=vec2(.5+.173*uWing,.562-.074*outer)+glassXY*vec2(mix(-.59,-.367,outer),mix(.45,.767,outer));
        st+=vec2(-.021,.012)*normalize(vViewPosition).xy;
        vec3 rear=texture2D(uRear,st).rgb;
        vec3 silver=outgoingLight;
        vec3 road=rear*vec3(.99,1.05,1.09)*(.93-.69*r)+vec3(.014,.022,.031);
        float glint=pow(clamp(.53+q.y*.72-q.x*.28,0.,1.),5.);
        outgoingLight=mix(silver,road+min(silver,vec3(.7))*.053,uLive);
        float bevel=min(.5-abs(q.x),.5-abs(q.y));
        outgoingLight+=vec3(.066,.094,.116)*glint+vec3(.12)*exp(-max(0.,bevel)*180.);
        outgoingLight*=.86+.14*smoothstep(.002,.04,bevel);
        #include <opaque_fragment>
      `)
    }
    return mirror
  }
  return {glass,show(texture:T.Texture){image.value=texture;live.value=1},hide(){live.value=0}}
}
export type Mirrors=ReturnType<typeof reflectionFeed>
function outline(wing:number,width:number,height:number){
  const shape=new T.Shape()
  const points:XY[]=[]
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36
    const pw=(n:number)=>Math.sign(n)*Math.abs(n)**(wing?.457:.38)
    const u=pw(Math.cos(a)),v=pw(Math.sin(a))
    points.push([u*width*.5*(1+v*(wing?.046:.016)),(v*(1+.041*u*wing)-.045*u*wing)*height*.5])
  }
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
  shape.closePath()
  return shape
}
function mirrorShell(parent:T.Group,p:Palette,feed:Mirrors,s:number){
  const side=s!==0
  const w=side?.217:.248,h=side?.149:.067
  function layer(mat:T.Material,margin:number,z:number,d:number,bevel:number){
    const shape=outline(s,w+margin,h+margin)
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
    mesh(parent,geo,mat,[0,0,z-d])
  }
  layer(p.trim,side?.015:.007,side?-.039:-.018,side?.034:.012,side?.028:.011)
  layer(p.graphite,side?.031:.014,side?-.018:-.010,side?.015:.008,side?.006:.0028)
  layer(p.black,side?.022:.009,-.005,side?.017:.007,side?.006:.003)
  layer(p.dark,.006,-.0012,.006,.0015)
  const frame=outline(s,w+.0016,h+.0016).getPoints()
  const edge=new T.CatmullRomCurve3(frame.slice(0,-1).map(v=>new T.Vector3(v.x,v.y,.0007)),true)
  mesh(parent,new T.TubeGeometry(edge,84,side?.0011:.0006,6,true),p.steel)
  // A shallow convex front and a machined edge catch different highlights.
  const ring=outline(s,w,h).getPoints().slice(0,-1)
  const pos:number[]=[0,0,.004],uv:number[]=[.5,.5],ndx:number[]=[]
  const n=ring.length
  for(let row=0;row<5;row++){
    const t=(row+1)/5
    for(let i=0;i<n;i++){
      const a=1+row*n+i,b=1+row*n+(i+1)%n
      const x=ring[i].x*t,y=ring[i].y*t
      pos.push(x,y,.0008+.0032*(1.-t*t));uv.push(x/w+.5,y/h+.5)
      if(row)ndx.push(a-n,a,b,b,b-n,a-n)
      else ndx.push(0,a,b)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(ndx)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  mesh(parent,g,feed.glass(s))
  if(!side){
    box(parent,p.black,[0,-.041,-.01],[.062,.009,.018],.003)
    disc(parent,new T.MeshBasicMaterial({color:0x8ce1ca}),[.019,-.041,0],.0013,.002,12)
    disc(parent,p.trim,[-.013,-.041,0],.0027,.002,16)
  }else{
    box(parent,p.dark,[-s*.065,.001,-.1005],[.086,.018,.006],.003)
    box(parent,p.amber,[-s*.065,.001,-.104],[.077,.005,.003],.001)
  }
}

export function wingMirror(g:T.Group,p:Palette,feed:Mirrors,s:number){
  box(g,p.black,[-.585,1.36,s*.84],[.126,.078,.04],.018)
  tube(g,p.black,[[-.601,1.356,s*.847],[-.594,1.367,s*.934],[-.604,1.398,s*.991],[-.602,1.476,s*1.003]],.022,24,12)
  tube(g,p.graphite,[[-.585,1.352,s*.855],[-.574,1.367,s*.939],[-.584,1.397,s*.99],[-.58,1.445,s*1.001]],.006,18,8)
  rod(g,p.graphite,[-.602,1.433,s*1.002],[-.602,1.444,s*1.002],.029,32)
  const mount=group(g,'Convex wing mirror',[-.563,1.526,s*1.001])
  mount.rotation.y=Math.PI/2+s*(s>0?.315:.406)
  mount.rotation.x=.023
  mirrorShell(mount,p,feed,s)
}

export function rearMirror(cab:T.Group,p:Palette,feed:Mirrors){
  const stem=group(cab,'Rear view mount',[-.055,-.008,.045])
  const attach:[number,number,number]=[-.39,1.868,.049]
  box(stem,p.black,attach,[.037,.059,.082],.012).rotation.z=-.78
  rod(stem,p.graphite,attach,[-.331,1.794,.045],.009,18,.012)
  rod(stem,p.trim,[-.333,1.807,.045],[-.329,1.776,.045],.014,20)
  const mount=group(stem,'Auto-dimming rear view',[-.3,1.77,.046])
  mount.rotation.order='YXZ'
  mount.rotation.y=Math.PI/2-.22
  mount.rotation.x=.123
  mirrorShell(mount,p,feed,0)
}
