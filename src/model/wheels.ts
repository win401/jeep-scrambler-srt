import * as T from 'three'
import {batch,box,cos,disc,group,mesh,panel,PI,ring,rod,sides,sin,tube,type XY,type XYZ,type Palette} from './parts'

function sidewall(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const c=canvas.getContext('2d')!
  c.translate(768,768)
  c.textAlign='center'
  c.fillStyle='#353535'
  c.shadowColor='#797671'
  c.shadowOffsetY=-2
  function arc(s:string,start:number,size:number,r:number,step:number){
    c.font='italic 900 '+size+'px Arial'
    for(const [i,ch] of [...s].entries()){
      c.save()
      c.rotate(start+(i-(s.length-1)/2)*step)
      c.fillText(ch,0,-r)
      c.restore()
    }
  }
  arc('BFGoodrich',-.67,65,494,.087)
  arc('Mud-Terrain T/A',1.29,54,496,.071)
  arc('37 x 12.50 R17',.19,19,510,.027)
  arc('RADIAL  •  TUBELESS',3.42,21,500,.031)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return new T.MeshStandardMaterial({map,alphaTest:.25,roughness:.84,transparent:true})
}

// Project a continuous rubber grain across the separate shoulder and tread blocks.
function rubber(w:T.Group,p:Palette){
  const tile=document.createElement('canvas')
  tile.width=1024
  tile.height=384
  const ctx=tile.getContext('2d')!
  let seed=718
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  ctx.fillStyle='#242324'
  ctx.fillRect(0,0,1024,384)
  for(let i=0;i<16000;i++){
    const x=random()*1024,y=random()*384
    const r=random()**4*9+.24
    ctx.fillStyle=random()>.35?'rgba(165,144,124,.052)':'rgba(0,0,0,.16)'
    ctx.beginPath()
    ctx.arc(x,y,r,0,2*PI)
    ctx.fill()
  }
  const pixels=ctx.getImageData(0,0,1024,384)
  for(let i=0;i<pixels.data.length;i+=4){
    const noise=(random()-.5)*26
    for(let j=0;j<3;j++)pixels.data[i+j]+=noise
  }
  ctx.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(tile)
  map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  for(const o of w.children){
    if(!(o instanceof T.Mesh) || (o.material!==p.tire&&o.material!==p.lugs))continue
    const {position,uv}=o.geometry.attributes
    for(let i=0;i<position.count;i+=3){
      let prev=0
      for(let j=i;j<i+3;j++){
        const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
        let u=Math.atan2(y,x)/(2*PI)+.5
        if(j!==i)u+=Math.round(prev-u)
        const v=.5+z*1.69+Math.sign(z)*(.48-Math.hypot(x,y))
        uv.setXY(j,u,v)
        prev=u
      }
    }
    o.material.map=map
    o.material.color.set(o.material===p.tire?0xbababa:0xf0f0f0)
  }
}

function wheel(p:Palette){
  const w=new T.Group()
  const profile:XY[]=[[.211,-.11],[.24,-.123],[.29,-.144],[.32,-.15],[.35,-.15],[.39,-.145],[.421,-.14],[.444,-.126],[.452,-.108],[.456,-.075],[.458,0],
    [.456,.075],[.452,.108],[.444,.126],[.421,.14],[.39,.145],[.35,.15],[.32,.15],[.29,.144],[.24,.123],[.211,.11]]
  mesh(w,new T.LatheGeometry(profile.map(x=>new T.Vector2(...x)),100),p.tire).rotation.x=PI/2
  for(const [r,z] of [[.253,.13],[.268,.136],[.274,.14],[.294,.144],[.354,.149],[.365,.149],[.386,.146]]){
    ring(w,p.tire,[0,0,z],r,.0018,96)
  }
  mesh(w,new T.PlaneGeometry(.96,.96),sidewall(),[0,0,.1515])
  // Interlocking tread, stepped outer shoulders and sidewall lugs.
  for(let i=0;i<48;i++){
    const tread=group(w,'tread')
    tread.rotation.z=2*PI*i/48
    for(const s of sides){
      const d=(i%2 ? 1:-1)*s
      const pad=group(tread,'pad',[s*.014,.465,s*.032])
      pad.rotation.y=s*.46+d*.18
      box(pad,p.lugs,[0,0,0],[.047,.025,.069],.004,1)
      box(pad,p.lugs,[d*.011,-.001,s*.032],[.037,.024,.018],.003,1)
      const block=group(tread,'shoulder',[-s*.006,.461,s*.108])
      block.rotation.x=-s*.13
      block.rotation.y=-s*.31+d*.082
      box(block,p.lugs,[0,0,0],[.049,.029,.083+d*.009],.004,1)
      box(block,p.lugs,[-.006,-.02,s*.032],[.037,.052,.026],.004,1)
      box(block,p.tire,[.007,.014,s*.011],[.003,.0015,.04]).rotation.y=-s*.29
      if(s===1){
        panel(tread,p.tire,[[-.022,.437],[.021,.44],[.016,.415],[d*.009,.383+d*.009],[-.018,.398]],.144,.014,.002)
        box(tread,p.tire,[.024,.404,.146],[.006,.025,.009]).rotation.z=-.23
      }
    }
  }
  disc(w,p.dark,[0,0,-.026],.224,.22)
  disc(w,p.graphite,[0,0,.05],.168,.011)
  ring(w,p.steel,[0,0,.062],.142,.003)
  box(w,p.black,[-.126,0,.07],[.053,.132,.026],.011)
  for(const [r,z,t] of [[.233,.126,.008],[.225,.134,.008],[.193,.128,.009],[.181,.109,.01]]){
    ring(w,p.bronze,[0,0,z],r,t,96)
  }
  mesh(w,new T.RingGeometry(.194,.233,96),p.graphite,[0,0,.14])
  ring(w,p.black,[0,0,.143],.233,.0035,96)
  for(let i=0;i<24;i++){
    const a=PI*i/12
    const x=.215*cos(a),y=.215*sin(a)
    disc(w,p.dark,[x,y,.142],.0105,.006,16)
    disc(w,p.steel,[x,y,.146],.0075,.005,6)
    const b=a+PI/24
    box(w,p.black,[.214*cos(b),.214*sin(b),.142],[.013,.022,.006],.003,1).rotation.z=b
  }
  // Pierced, dished wheel face with rolled edges around each window.
  const face=new T.Shape()
  face.absarc(0,0,.194,0,PI*2,false)
  for(let i=0;i<12;i++){
    const a=PI*i/6
    const hole=new T.Path()
    const inner=i%2?.117:.134
    const corners=[[inner,-.011],[inner,.011],[inner+.01,.019],[.164,.033],[.175,.024],[.176,-.024],[.164,-.033],[inner+.01,-.019]]
    const curve=new T.CatmullRomCurve3(corners.map(([r,t])=>new T.Vector3(r*cos(a)-t*sin(a),r*sin(a)+t*cos(a),0)),true)
    for(const [j,v] of curve.getPoints(32).entries()){
      if(j)hole.lineTo(v.x,v.y)
      else hole.moveTo(v.x,v.y)
    }
    face.holes.push(hole)
  }
  const casting=new T.ExtrudeGeometry(face,{depth:.016,curveSegments:52,bevelEnabled:true,bevelThickness:.005,bevelSize:.003,bevelSegments:3})
  const pos=casting.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const radius=Math.hypot(pos.getX(i),pos.getY(i))
    pos.setZ(i,pos.getZ(i)+.085+.03*T.MathUtils.smoothstep(radius,.078,.19))
  }
  // Bend the original bevel normals analytically instead of exposing long triangulation edges.
  const normals=casting.getAttribute('normal')
  const n=new T.Vector3()
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y)
    const t=T.MathUtils.clamp((r-.078)/.112,0,1)
    const slope=.03*6*t*(1-t)/.112
    n.fromBufferAttribute(normals,i)
    n.x-=n.z*slope*x/(r||1)
    n.y-=n.z*slope*y/(r||1)
    n.normalize()
    normals.setXYZ(i,n.x,n.y,n.z)
  }
  mesh(w,casting,p.bronze)
  ring(w,p.bronze,[0,0,.112],.101,.009)
  disc(w,p.bronze,[0,0,.097],.099,.028)
  for(let i=0;i<6;i++){
    const a=PI*i/3,x=.084*cos(a),y=.084*sin(a)
    disc(w,p.dark,[x,y,.116],.015,.008,24)
    disc(w,p.steel,[x,y,.124],.011,.019,6)
    disc(w,p.chrome,[x,y,.132],.006,.009,18)
  }
  disc(w,p.black,[0,0,.132],.062,.069)
  ring(w,p.graphite,[0,0,.166],.057,.002)
  disc(w,p.graphite,[0,0,.167],.055,.005)
  for(const s of sides){
    for(const t of sides)disc(w,p.black,[s*.031,t*.031,.171],.004,.005,6)
    box(w,p.steel,[0,s*.009,.171],[.028,.004,.002]).rotation.z=.6
  }
  batch(w)
  rubber(w,p)
  return w
}

export const axles=[-1.565,1.51]
export const trackHalf=.968
export function runningGear(root:T.Group,p:Palette){
  const unit=wheel(p)
  const frame=group(root,'Chassis & suspension')
  for(const s of sides){
    box(frame,p.black,[.118,.565,s*.47],[3.916,.117,.096],.018)
    for(const x of axles){
      const wheel=unit.clone()
      wheel.position.set(x,.463,s*trackHalf)
      wheel.rotation.y=s===1?0:PI
      wheel.name=(x<0?'Front':'Rear')+(s>0?' left wheel':' right wheel')
      root.add(wheel)
      const pts:XYZ[]=[]
      for(let j=0;j<=132;j++){
        const a=j*PI/6
        pts.push([x+.07*sin(a),.458+j*.0036,s*(.817-j*.001+.07*cos(a))])
      }
      tube(frame,p.graphite,pts,.012,200,8)
      rod(frame,p.steel,[x,.435,s*.817],[x,.91,s*.685],.028)
      rod(frame,p.bronze,[x,.65,s*.757],[x,.963,s*.669],.043)
      for(const u of sides){
        rod(frame,p.black,[x+u*.32,.424,s*.402],[x,.387,s*.868],.035)
        rod(frame,p.graphite,[x+u*.18,.654,s*.45],[x,.59,s*.852],.025)
      }
    }
  }
  for(const x of axles){
    if(x>0)rod(frame,p.black,[x,.453,-.91],[x,.453,.91],.056)
    else for(const s of sides)rod(frame,p.graphite,[x,.487,s*.098],[x,.453,s*.894],.024)
    box(frame,p.black,[x,.425,0],[.31,.21,.28],.086)
    box(frame,p.dark,[x,.633,0],[.845,.229,1.134],.09)
  }
  box(frame,p.black,[0,.47,0],[2.41,.115,1.16],.046)
  box(frame,p.dark,[0,.56,0],[2.08,.074,1.57],.018)
  batch(frame)
}
