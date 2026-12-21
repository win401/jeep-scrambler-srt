import * as T from 'three'
import {batch,box,cos,disc,group,label,mesh,panel,PI,ring,rod,sides,sin,tube,type Palette,type XY} from './parts'

function projector(g:T.Group,p:Palette,s:number){
  const lamp=group(g,'Projector',[s*.574,1.158,.036])
  disc(lamp,p.black,[0,0,0],.111,.046,64)
  disc(lamp,p.bronze,[0,0,.018],.108,.027,64)
  disc(lamp,p.dark,[0,0,.035],.104,.018,64)
  ring(lamp,p.black,[0,0,.044],.102,.005)
  ring(lamp,p.chrome,[0,0,.049],.096,.0016,72)
  ring(lamp,p.graphite,[0,0,.05],.092,.002,72)
  for(const side of sides){
    for(let j=0;j<4;j++){
      const x=side*(.037+j*.012)
      rod(lamp,p.graphite,[x,.061,.046],[x-.011*side,.091-j*.006,.046],.002,6)
      rod(lamp,p.graphite,[x,-.06,.046],[x-.011*side,-.091+j*.006,.046],.002,6)
    }
    disc(lamp,p.steel,[side*.083,-.031,.047],.005,.004,6)
  }
  for(const [u,v,r] of [[0,.041,.023],[0,-.004,.021],[-.052,.016,.029],[.052,.016,.029],[0,-.064,.023]]){
    const amber=v<-.05
    const n=amber?6:16
    disc(lamp,p.graphite,[u,v,.046],r+.006,.01,n)
    disc(lamp,p.chrome,[u,v,.052],r,.005,n)
    ring(lamp,amber?p.copper:p.steel,[u,v,.056],r*.89,.002,n)
    disc(lamp,amber?p.amber:p.led,[u,v,.056],r*.76,.006,n)
    if(amber)disc(lamp,p.copper,[u,v,.06],.011,.003,6)
    if(Math.abs(u)>.04){
      box(lamp,p.led,[u,v,.058],[.046,.031,.009],.004)
      for(let j=-2;j<=2;j++)box(lamp,p.chrome,[u+j*.009,v,.064],[.0012,.029,.002])
    }
  }
  const dome=mesh(lamp,new T.SphereGeometry(.103,48,20,0,PI*2,0,PI/2),p.glass,[0,0,.049])
  dome.rotation.x=PI/2
  dome.scale.y=.246
}

// The seven openings have a shared brow, a recessed base and a forward kink.
function grille(g:T.Group,p:Palette){
  const coated=p.bronze.clone()
  coated.color.set(0x54483e)
  coated.roughness=.36
  for(let i=-3;i<=3;i++){
    const slot=group(g,'Sharknose slot',[i*.127,1.13,.106-.00075*i*i])
    const rail:XY[]=[[-.056,-.161],[-.052,-.145],[.013,.037],[.015,.059],[-.013,.148],[-.018,.155]]
    box(slot,p.dark,[0,-.006,-.081],[.127,.328,.022],.01)
    // Recessed cooling fins behind the forward vanes.
    for(let j=-10;j<=10;j++)box(slot,p.graphite,[0,j*.0136,-.064],[.112,.002,.006])
    for(const x of [-.042,-.014,.014,.042])box(slot,p.trim,[x,0,-.06],[.003,.287,.004])
    for(const s of sides){
      const post=group(slot,'Frame',[s*.059,0,0])
      post.rotation.y=-PI/2
      panel(post,p.black,[[-.079,-.162],...rail,[-.079,.155]],0,.009,.003)
      tube(slot,p.trim,rail.map(([d,h])=>[s*.052,h,d]),.0035,25,8)
    }
    for(const y of [-.151,.148]){
      box(slot,p.graphite,[0,y,y>0?-.017:-.041],[.104,.008,.013],.003)
    }
    for(const k of [-1,0,1]){
      const fin=group(slot,'Vane',[k*.029,0,-.006])
      fin.rotation.y=-PI/2
      panel(fin,coated,[[-.068,-.148],[-.042,-.148],[.009,.032],[.011,.054],[-.013,.147],[-.073,.147]],0,.003,.001)
      rod(fin,p.steel,[-.042,-.148,0],[.011,.045,0],.0023,8)
      rod(fin,p.steel,[.011,.045,0],[-.013,.147,0],.0023,8)
    }
    box(slot,p.black,[0,.154,-.045],[.128,.019,.068],.007)
    box(slot,p.trim,[0,-.153,-.048],[.113,.018,.038],.005)
  }
}

export function nose(root:T.Group,p:Palette){
  const g=group(root,'Sharknose',[-2.082,0,0])
  g.rotation.y=-PI/2
  panel(g,p.paint,[[-.675,.849],[-.739,1.036],[-.721,1.199],[-.658,1.328],[.658,1.328],[.721,1.199],[.739,1.036],[.675,.849]],-.065,.097,.018)
  panel(g,p.black,[[-.702,1.035],[-.68,1.207],[-.619,1.279],[.619,1.279],[.68,1.207],[.702,1.035],[.675,1.006],[.451,.99],[.43,.954],[-.43,.954],[-.451,.99],[-.675,1.006]],-.002,.029,.009)
  box(g,p.black,[0,1.282,.049],[1.255,.022,.078],.008)
  box(g,p.trim,[0,1.286,.084],[1.279,.011,.018],.005)
  box(g,p.dark,[0,.906,.014],[.949,.075,.052],.009)
  for(let i=-10;i<=10;i++)box(g,p.trim,[i*.043,.906,.041],[.003,.068,.008])
  for(const s of sides){
    panel(g,p.trim,[[s*.422,1.0],[s*.421,1.275],[s*.618,1.275],[s*.67,1.214],[s*.706,1.03],[s*.681,1.009]],.015,.034,.009)
    box(g,p.trim,[s*.562,1.139,.024],[.258,.245,.064],.032)
    box(g,p.black,[s*.682,1.124,.042],[.024,.195,.077],.011).rotation.z=s*.128
    box(g,p.black,[s*.561,1.015,.04],[.234,.029,.084],.014)
    box(g,p.black,[s*.562,1.139,.039],[.237,.222,.051],.025)
    box(g,p.paint,[s*.57,.926,.023],[.229,.107,.062],.017)
    box(g,p.black,[s*.571,.922,.057],[.181,.036,.011],.005)
    box(g,p.graphite,[s*.571,.93,.064],[.159,.006,.004])
  }

  const bar=group(g,'Front bumper',[0,.757,.097])
  box(bar,p.trim,[0,0,0],[1.371,.19,.268],.049,4)
  box(bar,p.black,[0,0,.131],[.483,.12,.024],.01)
  box(bar,p.graphite,[0,0,.143],[.448,.096,.015],.007)
  for(const s of sides){
    box(bar,p.trim,[s*.528,.006,.01],[.325,.172,.264],.046,4)
    box(bar,p.black,[s*.507,.004,.132],[.34,.116,.058],.027)
    box(bar,p.graphite,[s*.491,.003,.152],[.291,.091,.031],.014)
    disc(bar,p.black,[s*.596,.004,.162],.06,.038)
    ring(bar,p.steel,[s*.596,.004,.183],.041,.0035)
    for(let j=0;j<6;j++)disc(bar,p.led,[s*.596+.021*cos(j*PI/3),.004+.021*sin(j*PI/3),.185],.008,.008,8)
    for(const y of [-.03,.03])disc(bar,p.steel,[s*.37,y,.169],.005,.006,6)
    box(bar,p.black,[s*.365,.095,.058],[.049,.066,.149],.019)
    box(bar,p.graphite,[s*.298,.092,.091],[.072,.036,.071],.01)
  }
  panel(bar,p.black,[[-.361,-.096],[-.255,-.298],[.255,-.298],[.361,-.096]],-.037,.121,.016)
  panel(bar,p.graphite,[[-.314,-.122],[-.242,-.279],[.242,-.279],[.314,-.122]],.028,.013,.006)
  for(const y of [-.17,-.217])box(bar,p.dark,[0,y,.041],[.419,.03,.014],.006)
  tube(bar,p.black,[[-.316,.059,.085],[-.255,.158,.11],[-.194,.181,.11],[.194,.181,.11],[.255,.158,.11],[.316,.059,.085]],.021,48)
  box(bar,p.black,[0,.182,.134],[.298,.052,.044],.011)
  for(let j=-6;j<=6;j++){
    box(bar,p.steel,[j*.02,.182,.157],[.018,.03,.01],.002,1)
    box(bar,p.chrome,[j*.02,.182,.164],[.012,.021,.004])
  }
  batch(g)
  const slots=group(g,'Seven slots')
  grille(slots,p)
  batch(slots)
  const lamps=sides.map(s=>{
    const mount=group(g,'Headlight mount')
    projector(mount,p,s)
    batch(mount)
    return mount
  })
  return {slots,lamps}
}

export function tailgate(root:T.Group,p:Palette){
  const g=group(root,'Tailgate',[2.334,.109,0])
  g.rotation.y=PI/2
  const hinge=group(g,'Lower hinge',[0,.76,0])
  const panelGroup=group(hinge,'Tailgate panel',[0,-.76,0])
  box(panelGroup,p.paint,[0,1.003,-.037],[1.413,.706,.134],.034)
  box(panelGroup,p.dark,[0,1.039,.042],[1.357,.302,.035],.012)
  box(panelGroup,p.trim,[0,1.043,.06],[1.323,.267,.031],.012)
  box(panelGroup,p.graphite,[0,1.046,.078],[1.218,.174,.013],.006)
  label(panelGroup,'S C R A M B L E R','#6c6d6e',[0,1.046,.089],.812,.067)
  box(panelGroup,p.black,[0,1.278,.034],[.29,.081,.034],.015)
  box(panelGroup,p.tail,[0,1.305,.053],[.245,.013,.01],.004)
  box(panelGroup,p.graphite,[0,1.267,.055],[.193,.019,.019],.004)
  batch(panelGroup)
  g.remove(hinge)
  const bumper:XY[]=[[-.875,.612],[-.32,.61],[-.26,.541],[.26,.541],[.32,.61],[.873,.612],[.871,.682],[.286,.683],[.242,.625],[-.241,.625],[-.289,.683],[-.87,.683]]
  panel(g,p.trim,bumper,.008,.126,.029)
  box(g,p.black,[0,.656,.041],[.474,.245,.088],.026)
  box(g,p.steel,[0,.667,.088],[.343,.142,.018],.008)
  label(g,'J E E P','#111214',[0,.671,.098],.231,.079)
  for(const s of sides){
    box(g,p.black,[s*.756,1.074,.039],[.192,.25,.172],.044)
    box(g,p.tail,[s*.753,1.074,.107],[.157,.235,.071],.035)
    box(g,p.black,[s*.754,1.074,.14],[.127,.204,.017],.008)
    for(let j=-1;j<=1;j++)box(g,j===0?p.chrome:p.red,[s*.754,1.074+j*.064,.151],[.094,.048,.021],.009)
    box(g,p.tail,[s*.574,.652,.104],[.114,.041,.018],.009)
    disc(g,p.graphite,[s*.378,.551,.089],.063,.107)
    disc(g,p.dark,[s*.378,.551,.144],.054,.011)
  }
  batch(g)
  g.add(hinge)
  return hinge
}
