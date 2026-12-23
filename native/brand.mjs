// Apply the gold linework of web/sigil.svg to fresh Capacitor resource trees.
// brand/sigil-alpha.deflate stores its antialiased 1536² grayscale alpha plane
// without the background rect. All sizes are rendered offline by Node.js 24.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,basename} from 'node:path'
import {inflateSync,deflateSync,crc32} from 'node:zlib'
const root=fileURLToPath(new URL('./',import.meta.url))
const platform=process.argv[2]
if(!['android','ios'].includes(platform))throw Error('Use node brand.mjs android or node brand.mjs ios after cap sync.')
const mask=inflateSync(readFileSync(join(root,'brand/sigil-alpha.deflate')))
const side=1536
if(mask.length!==side*side)throw Error('Invalid sigil mask.')
const dark=[16,38,44],gold=[228,186,119]
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data])
  return Buffer.concat([u32(data.length),body,u32(crc32(body))])
}
function png(w,h,kind) {
  const front=kind==='ic_launcher_foreground',round=kind==='ic_launcher_round'
  const n=front||round?4:3, stride=w*n+1
  const data=Buffer.alloc(h*stride)
  // iOS uses aspect-fill for the launch art. Keep the complete seal inside
  // the central crop of both wide and tall screens. The app icon is opaque.
  const s=Math.round(Math.min(w,h)*(kind==='splash'?(platform==='ios'?.245:.38):front?.64:.96))
  const X=Math.floor((w-s)/2),Y=Math.floor((h-s)/2)
  const samples=s>600?2:4
  for(let y=0;y<h;y++) {
    let i=y*stride+1
    for(let x=0;x<w;x++){
      let a=0
      if(x>=X&&x<X+s&&y>=Y&&y<Y+s) {
        for(let j=0;j<samples;j++){
          const row=side*Math.floor((y-Y+(j+.5)/samples)*side/s)
          for(let k=0;k<samples;k++)a+=mask[row+Math.floor((x-X+(k+.5)/samples)*side/s)]
        }
        a/=255*samples*samples
      }
      for(let k=0;k<3;k++)data[i++]=front?gold[k]:Math.round(dark[k]+a*(gold[k]-dark[k]))
      if(front)data[i++]=Math.round(255*a)
      if(round)data[i++]=Math.round(255*Math.max(0,Math.min(1,w*.5-Math.hypot(x+.5-w*.5,y+.5-h*.5))))
    }
  }
  const head=Buffer.concat([u32(w),u32(h),Buffer.from([8,n===3?2:6,0,0,0])])
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))])
}
const files=[],cache=new Map()
function replace(file,kind) {
  const original=readFileSync(file)
  if(original.readUInt32BE(0)!==0x89504e47)throw Error('Expected PNG at '+file)
  const w=original.readUInt32BE(16),h=original.readUInt32BE(20)
  if(!w||!h||w>4096||h>4096)throw Error('Invalid launch image dimensions.')
  const key=[w,h,kind].join('/')
  if(!cache.has(key))cache.set(key,png(w,h,kind))
  files.push([file,cache.get(key)])
}
if(platform==='ios') {
  const assets=join(root,'ios/App/App/Assets.xcassets')
  for(const [set,kind] of [['AppIcon.appiconset','icon'],['Splash.imageset','splash']]){
    const folder=join(assets,set)
    const images=JSON.parse(readFileSync(join(folder,'Contents.json'),'utf8')).images.filter(x=>x.filename)
    if(!images.length)throw Error('Missing '+set)
    for(const {filename} of images)replace(join(folder,basename(filename)),kind)
  }
} else {
  const res=join(root,'android/app/src/main/res')
  for(const entry of readdirSync(res)) {
    if(!/^(mipmap|drawable)(-|$)/.test(entry))continue
    for(const file of readdirSync(join(res,entry))) {
      if(/^(ic_launcher(_round|_foreground)?|splash)\.png$/.test(file))
        replace(join(res,entry,file),basename(file,'.png'))
    }
  }
  if(!files.some(([file])=>file.endsWith('splash.png'))||!files.some(([file])=>file.endsWith('ic_launcher.png')))
    throw Error('Missing Android launch artwork.')
  const ns='xmlns:android="http://schemas.android.com/apk/res/android"'
  files.push([join(res,'values/ic_launcher_background.xml'),'<resources><color name="ic_launcher_background">#10262c</color></resources>\n'])
  files.push([join(res,'drawable/ic_launcher_background.xml'),'<shape '+ns+' android:shape="rectangle"><solid android:color="@color/ic_launcher_background"/></shape>\n'])
  files.push([join(res,'drawable-v24/ic_launcher_foreground.xml'),'<bitmap '+ns+' android:src="@mipmap/ic_launcher_foreground" android:gravity="center"/>\n'])
  const path=join(res,'values/styles.xml')
  const styles=readFileSync(path,'utf8')
  if(!styles.includes('name="windowSplashScreenBackground"'))files.push([path,styles.replace(
    /(<style name="AppTheme.NoActionBarLaunch"[^>]*>)/,
    '$1\n        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>')])
}
for(const [path,data] of files)writeFileSync(path,data)
console.log('Applied Castaway branding to '+files.length+' '+platform+' resources.')
