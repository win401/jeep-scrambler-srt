import * as T from 'three'
import {batch,box,cos,disc,finish,group,label,mesh,panel,PI,rod,sides,sin,type Palette,type XY} from './parts'

const tau=PI*2
function canvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')!
}
function texture(c:CanvasRenderingContext2D,colour=true){
  const map=new T.CanvasTexture(c.canvas)
  if(colour)map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}

// Unwrap the rim into one leather strip. The micro-relief and the colour
// pattern are phase locked so the key light grazes each perforation.
function upholstery(){
  const W=3072,H=384,w=512
  const leather=canvas(W,H),normal=canvas(W,H)
  const stamp=canvas(w,H),relief=canvas(w,H)
  const noise=new Float32Array(w*H)
  let n=79
  for(let i=0;i<noise.length;i++){
    n=(n*16807)%2147483647
    noise[i]=n/2147483647-.5
  }
  for(const perforated of [false,true]){
    const color=stamp.createImageData(w,H),height=relief.createImageData(w,H)
    for(let y=0;y<H;y++)for(let x=0;x<w;x++){
      const a=x+y*w,k=a*4
      const b=noise[a]+.56*noise[(y>>1)*w+(x>>1)]+.48*noise[(y>>2)*w+(x>>2)]
      const dx=((x+(y>>3&1)*8)%16)-8,dy=(y%8)-4
      const d=dx*dx+dy*dy
      const hole=perforated?Math.max(0,Math.min(1,(7-d)*.25)):0
      const lip=perforated?Math.max(0,1-Math.abs(d-8)*.16):0
      const v=(perforated?34:31)+b*14-hole*27+lip*6
      const ox=noise[(a+1)%noise.length]-noise[(a+noise.length-1)%noise.length]
      const oy=noise[(a+w)%noise.length]-noise[(a+noise.length-w)%noise.length]
      color.data.set([v,v+.3,v+1,255],k)
      height.data.set([128-ox*44-dx*(hole*37-lip*6),128+oy*44+dy*(hole*37-lip*6),253,255],k)
    }
    stamp.putImageData(color,0,0);relief.putImageData(height,0,0)
    for(const [src,dst] of [[stamp,leather],[relief,normal]]){
      dst.save()
      if(perforated){
        dst.beginPath()
        for(const h of sides)dst.rect(W/2+h*350,0,h*823,H)
        dst.clip()
      }
      for(let x=0;x<W;x+=w)dst.drawImage(src.canvas,x,0)
      dst.restore()
    }
  }
  const band=(c:CanvasRenderingContext2D,y:number,d:number,col:string)=>{
    c.fillStyle=col;c.fillRect(0,y,W,d)
  }
  // The seam faces inward, with two rows of saddle thread at a 5 mm pitch.
  band(leather,138,16,'#0e0b0ac2');band(leather,144,4,'#050606')
  band(normal,138,4,'#80a8ff');band(normal,150,4,'#805aff')
  for(const h of sides){
    const y=146+h*8
    for(let x=0;x<W;x+=16){
      leather.fillStyle='#070604';leather.fillRect(x,y-2,5,5)
      leather.strokeStyle='#a76c46';leather.lineWidth=2.7;leather.lineCap='round'
      leather.beginPath();leather.moveTo(x+2,y+h);leather.lineTo(x+13,y-h);leather.stroke()
      leather.fillStyle='#d7a47b';leather.fillRect(x+3,y-.9,9,.85)
      leather.strokeStyle='#754930';leather.lineWidth=1.9
      leather.beginPath();leather.moveTo(x+2,y);leather.lineTo(x+10,146);leather.stroke()
    }
  }
  leather.fillStyle='#e97127'
  leather.globalAlpha=.96
  leather.fillRect(W/2-23,0,46,H)
  leather.globalAlpha=1
  for(const s of sides)for(const q of [23,350,1173]){
    const x=W/2+s*q
    leather.fillStyle='#09090a';leather.fillRect(x-2,0,4,H)
    leather.fillStyle='#ffffff28';leather.fillRect(x+2,0,2,H)
    normal.fillStyle='#427fff';normal.fillRect(x-3,0,3,H)
    normal.fillStyle='#bd7fff';normal.fillRect(x,0,3,H)
  }
  return new T.MeshStandardMaterial({map:texture(leather),normalMap:texture(normal,false),
    roughness:.518,normalScale:new T.Vector2(.86,.86)})
}

function sculptRim(g:T.Group){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  const sections=26
  const arcs=Array.from({length:193},(_,i)=>i/192)
  for(const k of [23,350,1173])for(const s of sides)for(const d of [-5,0,5])arcs.push(.5+(s*k+d)/3072)
  arcs.sort((a,b)=>a-b)
  const pulse=(x:number,w:number)=>Math.exp(-(x*x)/(w*w))
  arcs.forEach((u,i)=>{
    const t=(u-.5)*tau,abs=Math.abs(t)
    const thumb=pulse(abs-1.085,.178),palm=pulse(abs-1.61,.574)
    const trench=.00085*(pulse(abs-.047,.005)+pulse(abs-.716,.006)+pulse(abs-2.399,.006))
    const cx=.172*sin(t),cy=.169*cos(t)
    for(let j=0;j<=sections;j++){
      const v=j/sections,f=tau*(v-.25),r=cos(f),z=sin(f)
      const radius=.0196+.0021*palm+.0085*thumb*Math.max(-r,0)-trench
      const undercut=Math.max(0,-z)*palm*(.0018+.0013*cos(38*t))
      const x=cx+sin(t)*r*radius
      const y=cy+cos(t)*r*radius+.017*pulse(abs-PI,.452)
      const depth=.001+.005*palm+.003*thumb+z*(.0217+palm*.0038-trench-undercut)
      pos.push(x,y,depth)
      uv.push(u,v)
      if(!i||!j)continue
      const p=i*(sections+1)+j, a=p-sections-2
      idx.push(a,a+1,p-1,p-1,a+1,p)
    }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  mesh(g,geo,upholstery())
}

// Backlit function legends and paddle markings share a single atlas.
function legends(g:T.Group){
  const c=canvas(1024,256)
  c.font='bold 63px Arial';c.textBaseline='middle';c.textAlign='center'
  c.fillStyle='#fffbec'
  c.strokeStyle='#fffbec';c.lineWidth=9;c.lineCap='round';c.lineJoin='round'
  const icons=['+','−','◀','▶','RES','SET','OK','MODE','+','−','↶','∥','SRS  AIRBAG']
  icons.forEach((str,i)=>{
    const x=(i%8)*128+64,y=(i<8?0:128)+64
    c.fillText(str,x,y,i===12?126:110)
  })
  const m=new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,alphaTest:.17,toneMapped:false})
  return (i:number,x:number,y:number,z:number,w=.013,h=w)=>{
    const geo=new T.PlaneGeometry(w,h),uv=geo.getAttribute('uv')
    for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+i%8)/8,(uv.getY(k)+(i<8?1:0))/2)
    mesh(g,geo,m,[x,y,z])
  }
}

function switches(g:T.Group,p:Palette,milled:T.Material,face:T.Material,ink:ReturnType<typeof legends>){
  for(const s of sides){
    const plate=(material:T.Material,outline:XY[],z:number,d:number,r:number)=>
      panel(g,material,outline.map(([x,y]):XY=>[s*x,y]),z,d,r)
    // Each spoke forks below the switch cassette and joins the lower rim.
    plate(p.black,[[.032,.033],[.149,.032],[.163,.044],[.166,-.033],[.115,-.031],[.048,-.048]],-.002,.026,.004)
    plate(milled,[[.046,.036],[.142,.033],[.149,.022],[.146,-.022],[.069,-.034],[.049,-.049]],.012,.01,.0026)
    plate(p.black,[[.063,.034],[.14,.03],[.146,.024],[.144,-.017],[.071,-.027]],.02,.009,.0022)
    plate(face,[[.065,.032],[.139,.028],[.143,.024],[.142,-.015],[.069,-.024]],.025,.004,.0012)
    for(const b of sides){
      const x=s*(.104+.024*b)
      rod(g,p.dark,[x,-.016,.028],[x,.028,.028],.0007,7)
    }
    // Horizontal roller with turned caps, a recessed key bed and cut knurling.
    box(g,p.dark,[s*.104,.004,.028],[.032,.019,.004],.0018,1)
    const a=s*.104
    rod(g,milled,[a-.013,.004,.029],[a+.013,.004,.029],.0078,24)
    rod(g,p.graphite,[a-.01,.004,.029],[a+.01,.004,.029],.0079,24)
    for(let k=0;k<11;k++){
      const t=(k-5)*.24
      const z=.029+.008*cos(t),y=.004+.008*sin(t)
      rod(g,milled,[a-.01,y,z],[a+.01,y,z],.00048,5)
    }
    for(const h of sides){
      const x=s*(.104+.008*h)
      box(g,face,[x,.021,.028],[.015,.012,.002],.0008,1)
      ink(s===1?(h===1?3:2):(h===1?4:5),x,.021,.0293,.012)
    }
    ink(s===1?0:6,s*.135,.019,.029,.014)
    ink(s===1?1:10,s*.135,-.005,.029,.014)
    ink(s===1?7:11,s*.104,-.012,.029,.018,.012)
    // Dark magnesium shift paddles, tucked behind the upper spokes.
    plate(milled,[[.082,.005],[.089,.063],[.095,.084],[.107,.082],[.118,.048],[.117,.003]],-.029,.005,.002)
    plate(p.graphite,[[.091,.045],[.096,.079],[.105,.078],[.114,.044]],-.024,.002,.001)
    ink(s===1?8:9,.102*s,.065,-.022,.019)
    plate(p.black,[[.03,-.04],[.059,-.028],[.034,-.143],[.009,-.151]],-.004,.012,.003)
    plate(milled,[[.039,-.043],[.058,-.033],[.031,-.141],[.017,-.144]],.008,.008,.0019)
    plate(p.dark,[[.045,-.067],[.049,-.061],[.028,-.135],[.023,-.136]],.013,.002,.0007)
  }
}

// Pressure pad built from nested, gently crowned superellipse sections.
function horn(g:T.Group,p:Palette,metal:T.Material,ink:ReturnType<typeof legends>){
  const surface=(m:T.Material,profile:XY[])=>{
    const pos:number[]=[],uv:number[]=[],idx:number[]=[]
    const arc=64
    profile.forEach(([r,z],j)=>{
      for(let i=0;i<arc;i++){
        const t=i*tau/arc,a=sin(t),b=cos(t)
        const k=r/(Math.abs(a)**2.7+Math.abs(b)**2.7)**(1/2.7)
        const x=.069*a*k*(.974+.078*b),y=.063*b*k+.001
        pos.push(x,y,z)
        uv.push(.5+x*5.3,.5+y*5.3)
        if(!j)continue
        const v=(j-1)*arc+i,next=(j-1)*arc+(i+1)%arc
        idx.push(v,v+arc,next,v+arc,next+arc,next)
      }
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx);geo.computeVertexNormals()
    mesh(g,geo,m)
  }
  disc(g,p.dark,[0,0,-.019],.056,.035)
  surface(p.black,[[.62,-.04],[.88,-.025],[1,-.01],[1,.016],[.971,.023],[.813,.024]])
  surface(metal,[[.985,.017],[.988,.022],[.978,.024],[.946,.025],[.922,.019]])
  surface(p.dark,[[.948,.021],[.942,.026],[.82,.026]])
  surface(p.leather,[[.925,.024],[.933,.027],[.906,.034],[.875,.037],[.759,.040],[.52,.042],[.33,.043],[.001,.0435]])
  label(g,'Jeep','#d6d4ce',[0,.002,.0445],.055,.018,0)
  ink(12,0,-.035,.042,.025,.013)
}

export function makeSteering(root:T.Group,p:Palette){
  const g=group(root,'Steering',[-.174,1.326,.354])
  g.rotation.order='ZYX'
  g.rotation.z=.423
  g.rotation.y=PI/2
  const alloy=finish(0x8b8d92,.264,.88)
  const keys=finish(0x202227,.254,.39)
  const ink=legends(g)
  sculptRim(g)
  switches(g,p,alloy,keys,ink)
  horn(g,p,alloy,ink)
  return batch(g)
}

