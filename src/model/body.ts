import * as T from 'three'
import {axles} from './wheels'
import {batch,box,disc,group,label,panel,PI,ring,rod,sides,skin,tube,type Palette,type XY,type XYZ} from './parts'

// X runs from nose to tail, Y is up. The left door is on positive Z.
function flare(g:T.Group,p:Palette,x:number,s:number){
  const front=x<0
  const outline:XY[]=front?
    [[-.568,1.107],[-.53,1.111],[-.442,1.18],[-.406,1.199],[-.36,1.21],[-.277,1.216],[.199,1.221],[.275,1.214],[.318,1.193],[.363,1.137],[.643,.667],[.684,.605]]:
    [[-.81,.637],[-.74,.657],[-.704,.701],[-.459,1.118],[-.411,1.165],[-.358,1.182],[-.293,1.188],[.35,1.19],[.417,1.181],[.46,1.155],[.489,1.103],[.612,.85],[.644,.803],[.681,.79]]
  const profile:XY[]=[[.71,0],[.814,0],[.84,-.006],[1.049,-.029],[1.069,-.038],[1.079,-.054],[1.081,-.072],[1.081,-.085]]
  const lip:XY[]=[[1.08,-.085],[1.088,-.088],[1.087,-.115],[1.08,-.12],[1.062,-.12],[1.06,-.106],[.784,-.074],[.705,-.074]]
  function sweep(points:XY[]){
    return outline.map(([u,y],i)=>{
      const a=outline[Math.max(0,i-1)], b=outline[Math.min(i+1,outline.length-1)]
      const t=Math.atan2(b[1]-a[1],b[0]-a[0])
      return points.map(([z,h]):XYZ=>[x+u-Math.sin(t)*h,y+Math.cos(t)*h,s*z])
    })
  }
  skin(g,p.paint,sweep(profile),s<0)
  skin(g,p.trim,sweep(lip),s<0)
  const cap=sweep([...profile,...lip])
  for(const [i,n] of [[0,-1],[cap.length-1,1]]){
    const pts=cap[i]
    skin(g,p.paint,[pts,pts.map((_,k)=>pts[k<5?pts.length-1:pts.length-3])],n*s<0)
  }
  if(front){
    // Continue the dark rubber edge around the forward cut of the flare.
    box(g,p.trim,[x-.57,1.025,s*.929],[.023,.041,.313],.01).rotation.x=s*.098
    const marker=group(g,'Corner marker',[x-.582,1.026,s*.937])
    marker.rotation.x=s*.098
    box(marker,p.dark,[0,0,0],[.012,.031,.266],.005)
    box(marker,p.amber,[-.006,0,s*.09],[.009,.022,.076],.004)
    box(marker,p.steel,[-.006,0,-s*.041],[.009,.018,.176],.004)
    for(let i=0;i<9;i++)box(marker,p.copper,[-.011,0,s*(.057+i*.008)],[.002,.018,.002])
  }
  const liner=outline.map(([u,y]):XY=>[x+u,y-.011])
  panel(g,p.dark,[...liner,[x+.35,.748],[x-.318,.752],[x-.504,.934]],s*.792,.056,.004)
  tube(g,p.black,outline.map(([u,y]):XYZ=>[u+x,y-.007,s*.831]),.008,50,8)
}

function hood(parent:T.Group,p:Palette){
  const g=group(parent,'Hood',[-.101,.078,0])
  g.scale.x=.89
  g.rotation.z=.022
  // Softly rolled hood shoulders taper towards the grille.
  const cuts=[[-2.288,.66,1.291],[-2.276,.693,1.327],[-2.245,.712,1.353],[-2.18,.726,1.366],[-1.94,.744,1.381],[-1.17,.788,1.415],[-.96,.799,1.42],[-.913,.799,1.412]]
  const sections=cuts.map(([x,w,h])=>{
    const edge:XY[]=[[0,.012],[.47,.01],[.64,.006],[.73,.0],[.83,-.004],[.87,-.009],[.915,-.024],[.964,-.049],[.988,-.078],[1,-.115],[1,-.146],[.993,-.153],[.96,-.157],[0,-.157]]
    const loop=[...edge.slice(1,-1).reverse().map(([z,t])=>[-z,t]),...edge]
    loop.unshift([0,-.157])
    return loop.map(([z,t]):XYZ=>[x,h+t,z*w])
  })
  skin(g,p.paint,sections)
  const brow=group(g,'Rolled leading edge',[-2.266,0,0])
  brow.rotation.y=-PI/2
  panel(brow,p.paint,[[-.675,1.224],[-.645,1.288],[.645,1.288],[.675,1.224],[.618,1.259],[-.618,1.259]],0,.031,.008)
  box(g,p.paint,[-.78,1.073,0],[.315,.68,1.625],.039)
  box(g,p.paint,[-.807,1.384,0],[.206,.073,1.59],.025)
  box(g,p.dark,[-.915,1.357,0],[.009,.109,1.55],.003)
  const intake=[[-2.1,.34,1.448],[-2.086,.355,1.453],[-2.042,.357,1.458],[-1.71,.349,1.46],[-1.33,.323,1.444],[-1.068,.282,1.428]]
  skin(g,p.paint,intake.map(([x,w,h])=>
    [[-1.16,-.1],[-1.04,-.025],[-1,-.01],[-.963,0],[-.84,.004],[0,.009],[.84,.004],[.963,0],[1,-.01],[1.04,-.025],[1.16,-.1]].map(([a,b]):XYZ=>[x,h+b,w*a])))
  box(g,p.dark,[-2.093,1.404,0],[.032,.079,.698],.012)
  for(let i=-22;i<=22;i++)box(g,p.graphite,[-2.111,1.411,i*.014],[.009,.056,.003])
  for(const s of sides){
    const vent=group(g,'Hood extractor',[-1.896,1.392,s*.502])
    vent.rotation.z=.049
    vent.rotation.y=-s*.055
    box(vent,p.black,[0,0,0],[.385,.018,.148],.009)
    for(let i=0;i<7;i++)box(vent,p.graphite,[-.147+i*.048,.011,0],[.019,.01,.126],.004).rotation.z=-.29
    const logo=label(g,'SCRAMBLER','#262226',[-1.536,1.295,s*.771],.805,.055,s===1?-.056:PI+.056,true)
    logo.rotation.order='YXZ'
    logo.rotation.x=-.218
    logo.rotation.z=s*.046
    box(g,p.dark,[-1.556,1.242,s*.764],[1.301,.012,.018],.004).rotation.y=-s*.057
    const latch=group(g,'Hood clip',[-2.127,1.221,s*.746])
    box(latch,p.black,[0,0,0],[.075,.145,.038],.012).rotation.z=-.13
    box(latch,p.graphite,[0,.018,s*.019],[.043,.079,.011],.005)
    disc(latch,p.steel,[0,-.042,s*.026],.011,.012)
    rod(latch,p.steel,[-.032,.046,s*.024],[.032,.046,s*.024],.006,10)
    for(const x of [-.026,.026]){
      rod(latch,p.graphite,[x,-.037,s*.026],[x,.046,s*.024],.005,8)
      disc(latch,p.steel,[x,.066,s*.019],.005,.005,6)
    }
    box(g,p.black,[-1.082,1.429,s*.405],[.181,.021,.061],.009)
    rod(g,p.graphite,[-1.041,1.442,s*.405-.049],[-1.041,1.442,s*.405+.049],.017)
    box(g,p.black,[-.796,1.422,s*.404],[.113,.008,.471],.003)
    for(let i=-8;i<=8;i++)box(g,p.trim,[-.796,1.426,s*.404+i*.025],[.105,.007,.009])
  }
}

function side(g:T.Group,p:Palette,s:number){
  const a=s>0?0:PI
  // Tapered engine compartment, separate from the cabin and the fender lip.
  const wing=group(g,'Engine side',[-1.512,.029,s*.705])
  wing.rotation.y=-s*.064
  panel(wing,p.paint,[[-.562,.84],[-.561,1.191],[.61,1.259],[.61,.666],[.42,.645],[-.442,.703]],0,.091,.01)
  box(g,p.paint,[-1.457,1.03,0],[1.191,.461,1.334],.031)
  box(g,p.black,[-1.445,.817,0],[1.198,.318,1.312],.062)
  for(const x of axles)flare(g,p,x,s)
  const badge=group(g,'Side vent',[-.997,1.147,s*.818])
  panel(badge,p.trim,[[-.22,.085],[.21,.085],[.21,-.077],[-.086,-.084]],0,.022,.014)
  panel(badge,p.dark,[[-.179,.062],[.191,.062],[.191,-.056],[-.073,-.056]],s*.012,.01)
  for(let i=0;i<5;i++)box(badge,p.graphite,[.024,.045-i*.023,s*.018],[.322-i*.019,.005,.006])
  label(badge,'SRT','#ccc6b8',[.038,.0,s*.027],.231,.053,a,true)
  label(g,'Jeep','#372f27',[-.79,.918,s*.833],.128,.049,a)
  box(g,p.paint,[-.018,.589,s*.75],[1.767,.119,.157],.018)
  box(g,p.paint,[-.795,.745,s*.743],[.24,.244,.119],.014)
  box(g,p.black,[-.024,.519,s*.833],[1.836,.092,.171],.035)
  rod(g,p.trim,[-.898,.527,s*.923],[.845,.527,s*.923],.032,24)
  for(let i=0;i<24;i++)box(g,p.graphite,[-.59+i*.05,.562,s*.875],[.016,.009,.071],.003,1)
  panel(g,p.paint,[[-.668,.612],[-.67,.747],[-.648,.694],[-.623,.68],[.125,.671],[.223,.69],[.302,.731],[.368,.794],[.404,.886],[.408,1.422],[.493,1.422],[.49,.602],[-.646,.604]],s*.761,.129,.008)
  box(g,p.dark,[-.119,.661,s*.771],[1.063,.029,.087],.006)
  const bed:XY[]=[[.439,.615],[.439,1.433],[.784,1.453],[2.276,1.486],[2.38,1.366],[2.385,1.23],[2.319,1.06],[2.381,.95],[2.362,.792],[2.215,.74],[1.965,1.13],[1.903,1.172],[1.105,1.164],[.96,.898],[.74,.603]]
  panel(g,p.paint,bed,s*.77,.113,.013)
  box(g,p.paint,[1.501,1.423,s*.758],[1.596,.082,.158],.019).rotation.z=.015
  box(g,p.black,[1.5,1.413,s*.697],[1.55,.051,.044],.012).rotation.z=.015
  const rail=group(g,'Bed cap',[1.55,1.468,s*.76])
  rail.rotation.z=.018
  box(rail,p.trim,[0,0,0],[1.411,.018,.141],.007)
  for(const x of [-.59,.59]){
    box(rail,p.black,[x,.009,0],[.145,.012,.083],.005)
    for(const u of [-.056,.056])disc(rail,p.steel,[x+u,.016,0],.006,.004,6).rotation.x=0
    tube(rail,p.graphite,[[x-.039,.014,0],[x-.03,.039,0],[x+.03,.039,0],[x+.039,.014,0]],.006,16,8)
  }
  const pillar:XY[]=[[.431,1.439],[.407,1.911],[.425,1.974],[.485,1.993],[.63,1.995],[.689,1.974],[.729,1.909],[.839,1.513],[.885,1.444]]
  panel(g,p.paint,pillar,s*.831,.113,.023).rotation.x=-s*.05
  box(g,p.trim,[.475,1.673,s*.67],[.081,.603,.098],.027)
  const inset:XY[]=[[.523,.682],[.674,.686],[.744,.798],[.595,.793]]
  panel(g,p.black,inset,s*.839,.009,.009)
  for(let i=0;i<4;i++)box(g,p.graphite,[.609+i*.015,.703+i*.022,s*.847],[.126,.007,.004])
  for(let i=0;i<6;i++){
    const x=.71+.033*i, y=.859+.058*i
    box(g,p.paint,[x,y,s*.836],[.216,.023,.013],.005).rotation.z=.082
  }
  if(s>0){
    disc(g,p.dark,[2.153,1.236,.846],.099,.025)
    disc(g,p.graphite,[2.153,1.236,.863],.081,.012)
    ring(g,p.black,[2.153,1.236,.87],.074,.008)
    ring(g,p.graphite,[2.153,1.236,.861],.093,.004)
    for(let i=0;i<8;i++){
      const angle=PI*(i+.5)/4
      disc(g,p.steel,[2.153+.087*Math.cos(angle),1.236+.087*Math.sin(angle),.861],.004,.006,6)
    }
    box(g,p.black,[2.153,1.236,.879],[.101,.025,.018],.008)
  }
}

export function door(root:T.Group,p:Palette,s:number){
  const hinge=group(root,s===1?'Driver door':'Passenger door',[-.663,.63,s*.842])
  const g=group(hinge,'Shell',[.663,-.63,-s*.842])
  const shape:XY[]=[[-.647,.737],[-.647,1.428],[.385,1.428],[.386,.937],[.371,.863],[.34,.803],[.282,.747],[.207,.709],[.119,.693],[-.554,.676],[-.604,.684],[-.633,.703]]
  panel(g,p.dark,shape,s*.746,.12,.017)
  panel(g,p.paint,shape,s*.777,.07,.022)
  const seam:XYZ[]=shape.map(([x,y])=>[x,y,s*.834])
  tube(g,p.graphite,[...seam.slice(3),seam[0]],.0027,52,6)
  rod(g,p.graphite,[-.659,.722,s*.834],[-.659,1.421,s*.834],.0028,8)
  rod(g,p.graphite,[.401,.938,s*.834],[.401,1.427,s*.834],.0028,8)
  // Continuous rolled beltline with a narrow rubber window seal.
  const profile:XY[]=[[.718,1.429],[.735,1.451],[.791,1.451],[.808,1.441],[.823,1.408],[.836,1.364],[.838,1.332],[.831,1.306],[.818,1.299]]
  skin(g,p.paint,[-.657,.398].map(x=>profile.map(([z,y]):XYZ=>[x,y,s*z])),s<0)
  box(g,p.black,[-.13,1.457,s*.756],[1.056,.017,.069],.006)
  box(g,p.black,[-.132,1.366,s*.699],[1.05,.146,.089],.03)
  box(g,p.trim,[-.124,1.031,s*.686],[.497,.082,.109],.028)
  box(g,p.dark,[-.132,1.103,s*.693],[.202,.038,.063],.015)
  for(const y of [.844,1.24]){
    box(g,p.paint,[-.59,y,s*.842],[.129,.055,.022],.008)
    rod(g,p.paint,[-.655,y-.045,s*.845],[-.655,y+.045,s*.845],.017)
    for(const dy of [-.032,.032])rod(g,p.black,[-.655,y+dy-.002,s*.845],[-.655,y+dy+.002,s*.845],.018)
    rod(g,p.steel,[-.655,y+.045,s*.845],[-.655,y+.05,s*.845],.011,8)
    for(const x of [-.612,-.558]){
      disc(g,p.graphite,[x,y,s*.855],.009,.004,16)
      disc(g,p.steel,[x,y,s*.858],.006,.004,6)
      disc(g,p.dark,[x,y,s*.861],.003,.002,6)
    }
  }
  box(g,p.dark,[.239,1.22,s*.837],[.229,.056,.018],.01)
  for(const x of [.15,.324])box(g,p.black,[x,1.22,s*.852],[.04,.053,.061],.014)
  box(g,p.trim,[.237,1.224,s*.878],[.218,.042,.038],.015)
  disc(g,p.steel,[.319,1.224,s*.899],.009,.005,10)
  box(g,p.dark,[.319,1.224,s*.902],[.002,.011,.002])
  tube(g,p.black,[[-.583,1.357,s*.819],[-.578,1.369,s*.949],[-.559,1.404,s*.983],[-.564,1.481,s*.988]],.027)
  box(g,p.trim,[-.564,1.506,s*.988],[.13,.204,.246],.039)
  box(g,p.black,[-.506,1.506,s*.988],[.035,.19,.226],.017)
  box(g,p.chrome,[-.486,1.506,s*.988],[.011,.16,.196],.005)
  batch(g)
  return hinge
}

export function body(root:T.Group,p:Palette){
  const shell=group(root,'Punkn bodywork')
  hood(shell,p)
  for(const s of sides)side(shell,p,s)
  box(shell,p.paint,[.55,1.959,0],[.256,.108,1.491],.044,4)
  box(shell,p.trim,[.556,1.907,0],[.203,.047,1.337],.021)
  batch(shell)
}
