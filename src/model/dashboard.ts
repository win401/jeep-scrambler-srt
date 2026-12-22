import * as T from 'three'
import {box,disc,group,mesh,PI,sides,skin,tube,type Mat,type Palette,type XYZ} from './parts'

// A transverse coordinate system for the entire instrument panel.
// Looking forward from the seat, u increases toward the passenger side,
// y is the height above the road and w is the fore-aft vehicle coordinate.
type Section=[number,number]
const {sin,cos,sqrt,exp}=Math
const bell=(v:number,r:number)=>exp(-((v/r)**2))

// The grain, twill and tool marks are generated once per cab, then mipmapped.
// No stitched detail or material depends on an external image request.
function surface(kind:'hide'|'twill'|'metal'){
  const size=256
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=size
  const ctx=sheet.getContext('2d')!,data=ctx.createImageData(size,size)
  let seed=73
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const cells=32
  const points=Float32Array.from({length:cells*cells*2},()=>random()*.78+.11)
  for(let j=0;j<size;j++){
    const grain=random()*22
    for(let i=0;i<size;i++){
      let value=0
      if(kind==='hide'){
        const u=i/8,v=j/8,a=Math.floor(u),b=Math.floor(v)
        let first=5,second=5
        for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++){
          const q=2*((x&31)+(y&31)*cells)
          const d=(x+points[q]-u)**2+(y+points[q+1]-v)**2
          if(d<first){second=first;first=d}
          else second=Math.min(second,d)
        }
        value=222-36*exp(-16*(second-first))-29*first+random()*22
      }else if(kind==='twill'){
        const x=(i+j)/16,y=(i-j)/16
        const warp=((Math.floor(x)-Math.floor(y))&3)<2
        const strand=warp?x:y
        const turn=sin((strand-Math.floor(strand))*PI)
        value=76+(warp?104:61)*turn+20*sin(strand*PI*8)+12*random()
      }else value=184+grain+random()*18
      const k=(j*size+i)*4
      data.data[k]=value
      data.data[k+1]=value
      data.data[k+2]=value
      data.data[k+3]=255
    }
  }
  ctx.putImageData(data,0,0)
  const map=new T.CanvasTexture(sheet)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshStandardMaterial({
    color:kind==='hide'?0x302e2f:kind==='twill'?0x484b50:0x969597,
    roughness:kind==='hide'?.65:kind==='twill'?.31:.36,
    metalness:kind==='hide'?.017:kind==='twill'?.38:.82,
    map,bumpMap:map,bumpScale:kind==='hide'?.00045:.00013
  })
  // batch(cab) bakes all positions into vehicle space. The cowl, recessed
  // centre stack and footwell impose soft occlusion on the adjoining trim.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 dashPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n dashPoint=position;')
    shader.fragmentShader='varying vec3 dashPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float low = smoothstep(.92,1.434,dashPoint.y);
        float crown = smoothstep(-.76,-.574,dashPoint.x);
        vec2 cowl=(dashPoint.xz-vec2(-.371,.362))/vec2(.114,.26);
        vec2 mount=(dashPoint.xz-vec2(-.342,-.102))/vec2(.098,.226);
        float soft = .37*exp(-dot(cowl,cowl))+.36*exp(-dot(mount,mount));
        float seam = .31*exp(-abs(dashPoint.y-1.348)*73.);
        float occlusion = (.35+.65*low)*(.55+.45*crown)*(1.-soft)*(1.-seam);
        outgoingLight*=mix(occlusion,1.,.21);
        #include <opaque_fragment>
      `)
  }
  return mat
}

// Independent rounded profiles allow a shadow groove and a machined edge
// without the large vertex count of bevelled solids on each small control.
function rim(cx:number,cy:number,w:number,h:number,z:number,r:number):XYZ[]{
  const points:XYZ[]=[]
  for(let k=0;k<4;k++){
    const x=cx+(k===0||k===3?1:-1)*(w*.5-r), y=cy+(k<2?1:-1)*(h*.5-r)
    for(let i=0;i<=3;i++){
      const a=(k+i/3)*PI/2
      points.push([x+r*cos(a),y+r*sin(a),z])
    }
  }
  points.push(points[0])
  return points
}
function pad(parent:T.Group,m:Mat,x:number,y:number,z:number,w:number,h:number,d:number,r:number,b=.002){
  const edge=Math.min(b,d*.4,r*.75)
  const rows=[
    rim(x,y,w,h,z-d,r),
    rim(x,y,w,h,z-edge,r),
    rim(x,y,w-2*edge,h-2*edge,z,r-edge)
  ]
  skin(parent,m,rows)
  // A planar face with independent normals keeps the polished chamfer sharp.
  const loop=rows[2]
  const geo=new T.BufferGeometry(),pos:number[]=[],uv:number[]=[]
  for(let i=0;i<loop.length-1;i++){
    for(const pt of [[x,y,z],loop[i],loop[i+1]]){
      pos.push(...pt)
      uv.push((pt[0]-x)/.1,(pt[1]-y)/.1)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  mesh(parent,geo,m)
}

// One atlas contains the backlit legends, engraved markings and all switch
// pictograms. The lamps stay legible when the HDR environment gets darker.
function markings(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const c=canvas.getContext('2d')!
  const tile=192
  function symbol(i:number,draw:()=>void){
    c.save()
    c.translate(i%4*tile+96,Math.floor(i/4)*tile+96)
    c.lineWidth=8
    c.lineCap='round'
    c.lineJoin='round'
    c.strokeStyle=c.fillStyle='#edf0ee'
    draw()
    c.restore()
  }
  function line(...pts:number[]){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.stroke()
  }
  function text(s:string,y:number,size:number){
    c.font='600 '+size+'px Arial, sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(s,0,y,168)
  }
  symbol(0,()=>{
    for(let j=0;j<4;j++){
      c.rotate(PI/2)
      c.beginPath();c.moveTo(6,-13);c.bezierCurveTo(6,-62,55,-72,57,-41)
      c.bezierCurveTo(55,-19,28,-30,13,-6);c.fill()
    }
    c.beginPath();c.arc(0,0,9,0,PI*2);c.fill()
  })
  for(const k of [1,3]) symbol(k,()=>{
    if(k===1){
      c.beginPath();c.moveTo(-43,45);c.lineTo(-69,-31)
      c.quadraticCurveTo(0,-69,69,-31);c.lineTo(43,45);c.quadraticCurveTo(0,29,-43,45);c.stroke()
    }else c.strokeRect(-64,-43,128,86)
    for(const x of [-27,0,27]){
      line(x,25,x-4,3,x+3,-14,x,-55)
      line(x-8,-46,x,-56,x+8,-46)
    }
  })
  symbol(2,()=>{
    c.strokeStyle='#ff5346'
    c.lineWidth=11
    line(0,-61,68,54,-68,54,0,-61)
    c.lineWidth=4
    line(0,-26,35,35,-35,35,0,-26)
  })
  symbol(4,()=>{
    line(-69,34,-69,-4,-47,-12,-20,-39,26,-39,48,-12,68,-7,68,34)
    c.beginPath();c.arc(0,20,27,PI*.27,PI*1.89);c.stroke()
    line(10,5,26,14,34,-3)
  })
  symbol(5,()=>{
    c.strokeStyle='#a2c9d9';c.lineWidth=6
    c.beginPath();c.arc(0,0,76,.74*PI,1.45*PI);c.stroke()
    c.strokeStyle='#ff8037'
    c.beginPath();c.arc(0,0,76,1.55*PI,2.26*PI);c.stroke()
    text('21°',-4,70);text('AUTO',42,24)
  })
  symbol(6,()=>{text('A/C',-6,62);c.fillStyle='#ff7a2b';c.fillRect(-17,49,34,6)})
  symbol(7,()=>{text('DRIVE',-14,36);text('MODE',23,36)})
  symbol(8,()=>{text('P',0,89)})
  symbol(9,()=>{text('R   N   D',0,45)})
  symbol(10,()=>{text('4H',0,58)})
  symbol(11,()=>{
    c.lineWidth=7
    c.beginPath();c.arc(0,0,44,0,2*PI);c.stroke()
    for(const s of sides){
      c.beginPath();c.arc(0,0,69,(s<0?.75:-.25)*PI,(s<0?1.25:.25)*PI);c.stroke()
    }
    text('P',1,56)
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const art=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
  return (parent:T.Group,id:number,x:number,y:number,z:number,w:number,h=w)=>{
    const geo=new T.PlaneGeometry(w,h), uv=geo.attributes.uv
    for(let i=0;i<4;i++){
      uv.setXY(i,(id%4+.035+.93*uv.getX(i))*.25,1-(Math.floor(id/4)+.965-.93*uv.getY(i))*.25)
    }
    mesh(parent,geo,art,[x,y,z])
  }
}

export function dashboard(cab:T.Group,p:Palette){
  const g=group(cab,'Saddle-stitched instrument panel')
  g.rotation.y=PI/2
  const leather=surface('hide'),twill=surface('twill'),metal=surface('metal')
  const amber=new T.MeshStandardMaterial({color:0xce622a,emissive:0xff7928,emissiveIntensity:.39,roughness:.54})
  const thread=new T.MeshStandardMaterial({color:0xb98660,roughness:.8})
  const glyph=markings()

  // Smooth support surface behind the twin glass displays. Lift the brow
  // over the driver's cluster and taper both wings towards the door seals.
  function surfacePoint(u:number,y:number,w:number):XYZ{
    const hood=bell(u+.363,.213), arc=(u/.726)**4
    const height=T.MathUtils.smoothstep(y,1.29,1.428)
    const face=T.MathUtils.smoothstep(w,-.731,-.377)
    return [u,y+height*(.032*hood-.014*arc)*face,
      w+face*(.017*arc-.026*bell(u-.154,.204)+.003*hood)]
  }
  const steps=44
  const widths=Array.from({length:steps+1},(_,i)=>-.721+1.442*i/steps)
  function sweep(mat:Mat,profile:Section[]){
    const grid=widths.map(u=>profile.map(([y,w])=>surfacePoint(u,y,w)))
    const shape=skin(g,mat,grid),uv=shape.geometry.attributes.uv
    for(let i=0;i<grid.length;i++){
      let v=0
      for(let j=0;j<profile.length;j++){
        if(j)v+=Math.hypot(profile[j][0]-profile[j-1][0],profile[j][1]-profile[j-1][1])
        uv.setXY(i*profile.length+j,widths[i]/.103,v/.103)
      }
    }
    return grid
  }
  function ribbon(m:Mat,y:number,w:number,r:number){
    tube(g,m,widths.map(u=>surfacePoint(u,y,w)),r,44,6)
  }
  const brow:Section[]=[
    [1.292,-.752],[1.405,-.751],[1.417,-.74],[1.422,-.715],
    [1.426,-.622],[1.433,-.501],[1.431,-.442],[1.426,-.403],
    [1.423,-.38],[1.419,-.371],[1.411,-.363],[1.397,-.357],
    [1.371,-.352],[1.358,-.355],[1.351,-.367],[1.35,-.396]
  ]
  sweep(leather,brow)
  sweep(p.dark,[[1.357,-.373],[1.338,-.37],[1.326,-.374]])
  const fascia:Section[]=[[1.347,-.378],[1.338,-.356],[1.322,-.351],[1.248,-.344],[1.226,-.348],[1.219,-.368]]
  const lower:Section[]=[[1.224,-.362],[1.215,-.35],[1.20,-.346],[1.17,-.345],
    [1.101,-.361],[1.066,-.394],[1.049,-.438],[1.023,-.55],[.982,-.641],[.961,-.684]]
  sweep(twill,fascia)
  sweep(leather,lower)
  sweep(p.dark,[[1.048,-.432],[1.003,-.438],[.963,-.546],[.903,-.688]])
  // Trapezoidal end returns and a sealed bulkhead stay visible with the
  // doors removed. Keep the end caps independent of the soft upper normals.
  for(const s of sides){
    const profile=[...brow.slice(0,-1),...fascia.slice(1,-1),...lower]
    const path=new T.Shape(profile.map(([y,w])=>{
      const [,v,d]=surfacePoint(s*.721,y,w)
      return new T.Vector2(-s*d,v)
    }))
    mesh(g,new T.ShapeGeometry(path),p.black,[s*.721,0,0]).rotation.y=s*PI/2
  }
  sweep(p.black,[[.961,-.684],[1.292,-.752]])
  ribbon(p.dark,1.35,-.363,.0036)
  ribbon(amber,1.346,-.357,.00145)
  ribbon(metal,1.225,-.348,.0027)

  // Two staggered rows, modelled in relief on the seam. A single mesh carries
  // every stitch, with a gently rounded crown to catch grazing sunlight.
  const stitch:number[]=[]
  for(let row=0;row<2;row++)for(let j=0;j<162;j++){
    const u=-.705+.0087*j+row*.0018
    const w=-.403+row*.0082
    const y=1.42665-row*.00104
    const a=surfacePoint(u,y,w),b=surfacePoint(u+.0027,y+.00052,w)
    const c=surfacePoint(u+.0059,y,w)
    for(const [v,t] of [[a,b],[b,c]]){
      const lo=(p:XYZ)=>[p[0],p[1]-.00025,p[2]-.00065]
      const hi=(p:XYZ)=>[p[0],p[1]-.00025,p[2]+.00065]
      stitch.push(...lo(v),...hi(v),...lo(t),...lo(t),...hi(v),...hi(t))
    }
  }
  const seam=new T.BufferGeometry()
  seam.setAttribute('position',new T.Float32BufferAttribute(stitch,3))
  seam.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(stitch.length/3*2),2))
  seam.computeVertexNormals()
  mesh(g,seam,thread)
  ribbon(p.dark,1.426,-.3988,.00083)

  // Screen demist ducts set into the top pad.
  for(const side of sides){
    const demist=group(g,'Defroster',[side*.377,1.425,-.664])
    demist.rotation.x=-PI/2
    pad(demist,p.dark,0,0,0,.485,.034,.009,.015)
    for(let i=0;i<20;i++){
      const x=(i-9.5)*.023
      box(demist,p.trim,[x,0,.001],[.003,.029,.006]).rotation.z=side*.21
    }
    box(demist,p.black,[0,0,.001],[.463,.003,.007])
  }

  function vent(u:number,y:number,w:number,h:number,n:number,angle:number){
    const bowl=group(g,'Adjustable air register',[u,y,-.33])
    bowl.rotation.y=angle
    const radius=Math.min(.023,w*.22,h*.22)
    pad(bowl,p.black,0,0,.004,w,h,.054,radius)
    const lip=(inset:number,z:number)=>rim(0,0,w-2*inset,h-2*inset,z,radius-inset)
    skin(bowl,metal,[lip(.003,.0045),lip(.006,.0105),lip(.009,.0105),lip(.011,.009)])
    pad(bowl,p.dark,0,0,.005,w-.021,h-.021,.004,radius-.0105,.0008)
    const opening=w-.027
    const struts=Math.ceil(opening/.029)
    for(let i=1;i<struts;i++){
      box(bowl,p.black,[opening*(i/struts-.5),0,.007],[.0024,h-.028,.004])
    }
    for(let i=0;i<n;i++){
      const height=(i-(n-1)*.5)*(h-.042)/(n-1)
      const length=opening-(i===0||i===n-1?.009:0)
      const fin=box(bowl,p.graphite,[0,height,.011],[length,.0032,.009])
      fin.rotation.x=.271
      box(bowl,p.trim,[0,height-.00089,.015],[length,.002,.001])
    }
    const tab=w>.14?.065:.032
    pad(bowl,p.black,0,0,.021,tab+.01,.018,.011,.005)
    pad(bowl,metal,0,.001,.023,tab,.012,.004,.004,.001)
    for(let j=-2;j<=2;j++)box(bowl,p.graphite,[j*.004,0,.0235],[.0008,.007,.0005])
  }
  vent(-.664,1.323,.091,.168,7,.092)
  vent(.519,1.294,.331,.093,4,-.044)
  // A slim reveal beneath the passenger airbag and a flush glovebox release.
  const release=group(g,'Glove compartment',[.521,1.18,-.333])
  pad(release,p.dark,0,0,.003,.116,.023,.021,.010)
  pad(release,metal,0,.003,.006,.092,.009,.008,.004)

  // A serrated alloy ring, end face and luminous index mark. The knurling
  // is a rolled profile rather than a set of disconnected cubes.
  function dial(to:T.Group,u:number,y:number,z:number,r:number,icon:number){
    const knob=group(to,'Detented rotary control',[u,y,z])
    disc(knob,p.dark,[0,0,.002],r+.004,.006,36)
    disc(knob,p.graphite,[0,0,.007],r,.005,36)
    const row=(dz:number,radius:number,ripple:number):XYZ[]=>Array.from({length:89},(_,i)=>{
      const a=i*PI/44, extent=radius+(i%2?ripple:0)
      return [extent*cos(a),extent*sin(a),dz]
    })
    skin(knob,metal,[row(.008,r,0),row(.010,r,.0014),row(.021,r,.0014),
      row(.023,r,0),row(.024,r-.003,0)])
    disc(knob,p.black,[0,0,.0232],r-.0028,.002,44)
    glyph(knob,icon,0,0,.0248,r*1.65)
    box(knob,amber,[0,r-.002,.024],[.0024,.004,.0014])
  }

  const center=group(g,'Climate & auxiliary controls',[.101,1.181,-.329])
  center.rotation.order='YXZ'
  center.rotation.y=.048
  center.rotation.x=-.206
  pad(center,p.black,0,0,.006,.427,.105,.064,.023)
  pad(center,metal,0,0,.009,.419,.098,.005,.020)
  pad(center,p.dark,0,0,.011,.414,.093,.005,.018)
  dial(center,-.1615,0,.012,.034,5)
  dial(center,.1615,0,.012,.034,6)
  for(let i=0;i<5;i++){
    const key=group(center,'Mechanical switch',[(i-2)*.045,0,.012])
    key.rotation.x=-.108
    pad(key,p.black,0,0,.011,.043,.066,.016,.006)
    glyph(key,i,0,.006,.0118,.031)
    pad(key,metal,0,-.023,.014,.040,.010,.005,.003,.001)
    box(key,i===1||i===3?p.graphite:amber,[0,.027,.0117],[.009,.0019,.001])
  }

  // Tapered bridge from the lower dashboard to the front armrest. The
  // stitched shoulder rolls below the switchgear without entering the seats.
  const arch:Section[]=[[.795,-.449],[1.083,-.429],[1.134,-.368],[1.135,-.316],
    [1.114,-.287],[1.038,-.253],[1.021,-.217],[1.018,-.161],[1.012,-.113],
    [1.006,-.048],[1.004,.083],[1.009,.178],[1.003,.275],[.981,.32],[.784,.352]]
  const width=[-.104,-.099,-.086,-.078,0,.078,.086,.099,.104]
  const profiles=width.map(u=>arch.map(([y,w]):XYZ=>{
    const t=T.MathUtils.smoothstep(Math.abs(u),.078,.104)
    return [u*(w<-.23?1.077:1),y-t*.029,w]
  }))
  const tunnel=skin(g,leather,profiles)
  const tuv=tunnel.geometry.attributes.uv
  for(let i=0;i<tuv.count;i++)tuv.setXY(i,tuv.getX(i)*2,tuv.getY(i)*10)
  for(const s of sides){
    const edge=profiles[s<0?0:profiles.length-1]
    skin(g,p.black,[edge,edge.map(([u,,w]):XYZ=>[u,.777,w])],s<0)
    const pts=profiles[s<0?2:profiles.length-3].slice(4,13)
    tube(g,metal,pts,.0029,20,6)
  }
  const deck=group(g,'Drive controls',[0,1.024,-.087])
  deck.rotation.x=-PI/2
  pad(deck,p.black,0,.008,.002,.161,.315,.021,.022)
  pad(deck,metal,0,.008,.004,.154,.309,.006,.019)
  pad(deck,twill,0,.008,.006,.148,.302,.004,.016)
  pad(deck,p.dark,0,.076,.010,.132,.099,.005,.017)
  glyph(deck,9,0,.143,.008,.084,.054)
  const selector=group(deck,'Shift paddle',[0,.071,.009])
  pad(selector,p.black,0,0,.043,.074,.052,.044,.017)
  pad(selector,metal,0,0,.052,.128,.061,.025,.022,.006)
  pad(selector,leather,0,-.003,.061,.12,.054,.015,.021,.006)
  glyph(selector,8,0,0,.062,.025)
  dial(deck,-.031,-.057,.007,.031,7)
  for(const s of sides){
    pad(deck,p.black,.039,-.057+s*.026,.013,.044,.046,.008,.007)
    glyph(deck,s>0?10:11,.039,-.057+s*.026,.014,.032)
  }
  pad(deck,leather,0,-.299,.068,.183,.267,.089,.037,.019)
  for(const s of sides)box(deck,thread,[s*.061,-.294,.0685],[.0012,.197,.001])
}

