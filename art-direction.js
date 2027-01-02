import * as T from 'three'

// Sky, reflected light, sun, haze, sun intensity, exposure. Never change tactical visibility.
const skies={
 greece:[0xc3ebff,0xd7bd90,0xffe6bd,0x97c7d4,3.04,1.08],
 snow:[0xe2f3ff,0x829ab4,0xfff1de,0xc3d6e0,2.52,1.04],
 highlands:[0xd0eaff,0x718078,0xffedce,0x9ebbc9,3.04,1.14],
 grass:[0xddefff,0x837b58,0xffedcb,0xaac7bb,3.2,1.16],
 steppe:[0xf6edda,0xa16c48,0xffd49b,0xd7b389,3.28,1.13],
 amazon:[0xd5f8ee,0x6a764b,0xffe6ae,0x82a997,2.93,1.21],
 fort:[0xece7df,0x997356,0xffddaf,0xd1ae88,3.02,1.1],
 dutch:[0xdaebff,0x89946b,0xfff1dc,0xb5c9d6,2.81,1.17],
 guadalcanal:[0xc4edff,0x74a794,0xffecc4,0x8bcbd9,3.1,1.13],
 madagascar:[0xd8f1ff,0xae6e52,0xffdda2,0xe1b590,3.19,1.13]
}
export function daylight(scene,sun,renderer,map,retro){
 const sky=scene.children.find(o=>o.isHemisphereLight)
 if(!sky)return
 const [top,bottom,key,fog,power,exposure]=skies[map]||skies.grass
 sky.color.setHex(retro?0xfff4df:top);sky.groundColor.setHex(retro?0x757692:bottom)
 sky.intensity=retro?1.86:1.75
 if(retro)return
 sun.color.setHex(key);sun.intensity=power
 sun.position.set(-20,27,map==='steppe'?19:12)
 scene.background.setHex(fog)
 if(scene.fog){scene.fog.color.setHex(fog);scene.fog.near=map==='amazon'?31:39;scene.fog.far=map==='steppe'?96:109}
 renderer.toneMappingExposure=exposure
}
