// The app's own 3D back view (src/components/viewer3dHtml.ts in the app, bundled), used by the review page's Compare so it works like the app.
var TSNView3d=(()=>{var o=Object.freeze,a=Object.defineProperty;var u=Object.getOwnPropertyDescriptor;var v=Object.getOwnPropertyNames;var h=Object.prototype.hasOwnProperty;var x=(e,t)=>{for(var n in t)a(e,n,{get:t[n],enumerable:!0})},m=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of v(t))!h.call(e,i)&&i!==n&&a(e,i,{get:()=>t[i],enumerable:!(r=u(t,i))||r.enumerable});return e};var g=e=>m(a({},"__esModule",{value:!0}),e);var c=(e,t)=>o(a(e,"raw",{value:o(t||e.slice())}));var k={};x(k,{buildViewer3dHtml:()=>l});var s,b=String.raw(s||(s=c([`<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
html,body{margin:0;height:100%;background:transparent;font-family:-apple-system,Helvetica,Arial,sans-serif;overflow:hidden}
#root{height:100%;display:flex;flex-direction:column;gap:10px}
#stage{position:relative;flex:1;min-height:0}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.hint{position:absolute;left:0;top:0;font-size:11px;color:#c5d1cb;pointer-events:none;transition:opacity .25s}
</style></head><body><div id="root">
<div id="stage"><canvas id="cv"></canvas><div class="hint" id="hint"></div></div>
</div>
<script>
(function(){
var ctrl=__CTRL__, OV=__OV__, BAND=__BAND__, EDGE=__EDGE__, startCut=__CUT__, HINT=__HINT__, PHOTO=__PHOTO__, UVG=__UV__;
var NU=ctrl.length, NV=ctrl[0].length;
function send(o){var s=JSON.stringify(o);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent&&window.parent!==window)window.parent.postMessage(s,'*');}
function cr(p0,p1,p2,p3,t){var t2=t*t,t3=t2*t,o=[];for(var k=0;k<3;k++)o.push(0.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3));return o;}
function okp(p){return p[3]!==0;}
function resample(pts,sub){var out=[],n=pts.length;for(var s=0;s<n-1;s++){var a=pts[s],b=pts[s+1],good=okp(a)&&okp(b);var p0=(s>0&&okp(pts[s-1]))?pts[s-1]:a,p3=(s+2<n&&okp(pts[s+2]))?pts[s+2]:b;for(var k=0;k<sub;k++){var o=cr(p0,a,b,p3,k/sub);o[3]=k===0?(okp(a)?1:0):(good?1:0);out.push(o);}}var l=pts[n-1];out.push([l[0],l[1],l[2],okp(l)?1:0]);return out;}
var SU=5,SV=3;
var NUf=(NU-1)*SU+1,NVf=(NV-1)*SV+1;
function fineOf(g){var rr=g.map(function(r){return resample(r,SV);});var f=[];for(var a=0;a<NUf;a++)f.push([]);for(var jf=0;jf<NVf;jf++){var col=resample(rr.map(function(r){return r[jf];}),SU);for(var b=0;b<NUf;b++)f[b].push(col[b]);}return f;}
var fine=fineOf(ctrl);
var fineB=OV?fineOf(OV):null, swap=false;
// Outside the compared stretch (BAND = first and last compared cut) both backs are drawn fainter, as in the side view
var BG=[28,28,28]; // the card behind the viewer (C.slate): faded parts are mixed towards it, solid, so no seams show
function outQ(i){return !!BAND&&(i<BAND[0]*SU||i>=BAND[1]*SU);}
function outC(c){return !!BAND&&(c<BAND[0]||c>BAND[1]);}
// The dot of a cut sits on the solid back, or on the other back where the solid one has no data there
function dotG(c){if(EDGE&&(c===0||c===NU-1))return null;if(okp(fine[c*SU][MID]))return fine;if(fineB&&okp(fineB[c*SU][MID]))return fineB;return null;}
var PAL=[[[36,50,44],[122,160,142]],[[62,44,38],[198,148,126]]];
var BOUND=OV?ctrl.concat(OV):ctrl,NB=BOUND.length;
var fineUV=UVG?fineOf(UVG.map(function(r){return r.map(function(p){return [p[0],p[1],0];});})):null;
var tex=null;
if(PHOTO&&fineUV){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=960;c.height=Math.round(960*im.height/im.width);c.getContext('2d').drawImage(im,0,0,c.width,c.height);tex=c;draw();};im.src=PHOTO;}
var MID=(NVf-1)/2;
var minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
for(var i=0;i<NB;i++)for(var j=0;j<NV;j++){var q=BOUND[i][j];if(!okp(q))continue;minX=Math.min(minX,q[0]);maxX=Math.max(maxX,q[0]);minY=Math.min(minY,q[1]);maxY=Math.max(maxY,q[1]);}
var CX=(minX+maxX)/2,CY=(minY+maxY)/2-0.5,SPAN=Math.max(maxX-minX,(maxY-minY)*1.6)+10;
var maxZ=0;for(var i3=0;i3<NB;i3++)for(var j3=0;j3<NV;j3++)if(okp(BOUND[i3][j3]))maxZ=Math.max(maxZ,Math.abs(BOUND[i3][j3][2]));
var LEN=Math.max(maxX-minX,1),WID=Math.max(2*maxZ,1),HGT=Math.max(maxY-minY,1),S3=10;
var cv=document.getElementById('cv'),ctx=cv.getContext('2d'),hint=document.getElementById('hint');
hint.textContent=HINT;
var sel=Math.max(0,Math.min(NU-1,startCut));
var yaw=-0.62,pitch=0.42,dots=1,dotsT=1,W=0,H=0,dpr=1,scale=10,D=95;
function project(p){var x=p[0]-CX,y=p[1]-CY,z=p[2];var cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);var x1=x*cy+z*sy,z1=-x*sy+z*cy;var y2=y*cp-z1*sp,z2=y*sp+z1*cp;var f=D/(D-z2),s=scale*f;return [W/2+x1*s,H/2-y2*s,z2];}
function resize(){var r=cv.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);S3=Math.min(W/(0.81*LEN+0.58*WID+6),H/(HGT*0.91+(0.58*LEN+0.81*WID)*0.42+8));scale=S3;draw();}
window.addEventListener('resize',resize);
function mix(c1,c2,t){return [c1[0]+(c2[0]-c1[0])*t,c1[1]+(c2[1]-c1[1])*t,c1[2]+(c2[2]-c1[2])*t];}
function rgb(c,a){return 'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a+')';}
var LD=(function(){var v=[-0.45,0.65,0.62],l=Math.hypot(v[0],v[1],v[2]);return [v[0]/l,v[1]/l,v[2]/l];})();
function qok(i,j){return i>=0&&j>=0&&i<NUf-1&&j<NVf-1&&okp(fine[i][j])&&okp(fine[i+1][j])&&okp(fine[i+1][j+1])&&okp(fine[i][j+1]);}
function normalView(i,j){var a=fine[i][j],u=fine[Math.min(i+1,NUf-1)][j],v=fine[i][Math.min(j+1,NVf-1)];var ux=u[0]-a[0],uy=u[1]-a[1],uz=u[2]-a[2],vx=v[0]-a[0],vy=v[1]-a[1],vz=v[2]-a[2];var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(ny<0){nx=-nx;ny=-ny;nz=-nz;}var l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;var cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);var x1=nx*cy+nz*sy,z1=-nx*sy+nz*cy;var y2=ny*cp-z1*sp,z2=ny*sp+z1*cp;return Math.max(0,x1*LD[0]+y2*LD[1]+z2*LD[2]);}
// One triangle of the photo, stretched onto the screen triangle p0 p1 p2 (texture points t0 t1 t2 in photo pixels)
function tri(p0,p1,p2,t0,t1,t2){
 var d=(t1[0]-t0[0])*(t2[1]-t0[1])-(t2[0]-t0[0])*(t1[1]-t0[1]);if(Math.abs(d)<1e-9)return;
 var a=((p1[0]-p0[0])*(t2[1]-t0[1])-(p2[0]-p0[0])*(t1[1]-t0[1]))/d,c=((t1[0]-t0[0])*(p2[0]-p0[0])-(t2[0]-t0[0])*(p1[0]-p0[0]))/d;
 var b=((p1[1]-p0[1])*(t2[1]-t0[1])-(p2[1]-p0[1])*(t1[1]-t0[1]))/d,e=((t1[0]-t0[0])*(p2[1]-p0[1])-(t2[0]-t0[0])*(p1[1]-p0[1]))/d;
 var cx=(p0[0]+p1[0]+p2[0])/3,cy=(p0[1]+p1[1]+p2[1])/3;
 function g(p){var dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1;return [p[0]+dx/l*0.7,p[1]+dy/l*0.7];}
 var q0=g(p0),q1=g(p1),q2=g(p2);
 ctx.save();ctx.beginPath();ctx.moveTo(q0[0],q0[1]);ctx.lineTo(q1[0],q1[1]);ctx.lineTo(q2[0],q2[1]);ctx.closePath();ctx.clip();
 ctx.transform(a,b,c,e,p0[0]-a*t0[0]-c*t0[1],p0[1]-b*t0[0]-e*t0[1]);ctx.drawImage(tex,0,0);ctx.restore();
}
function segs(a,b,c,w){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
function draw(){
 ctx.clearRect(0,0,W,H);scale=S3;
 var P=[];for(var i=0;i<NUf;i++){var r=[];for(var j=0;j<NVf;j++)r.push(project(fine[i][j]));P.push(r);}
 var fill=1,teal=swap?'#e6a98f':'#7acec4',PALD=PAL[swap?1:0];
 if(fill>0.01){
  var quads=[];
  for(var i2=0;i2<NUf-1;i2++)for(var j2=0;j2<NVf-1;j2++){if(!qok(i2,j2))continue;var q=[P[i2][j2],P[i2+1][j2],P[i2+1][j2+1],P[i2][j2+1]];quads.push({i:i2,j:j2,q:q,z:(q[0][2]+q[1][2]+q[2][2]+q[3][2])/4});}
  quads.sort(function(a,b){return a.z-b.z;});
  for(var n=0;n<quads.length;n++){
   var Q=quads[n],q=Q.q,lum=normalView(Q.i,Q.j),fa=outQ(Q.i)?0.35:fill,col=fa<fill?rgb(mix(BG,mix(PALD[0],PALD[1],Math.pow(lum,0.9)),fa),1):rgb(mix(PALD[0],PALD[1],Math.pow(lum,0.9)),fill);
   if(tex){
    var tw=tex.width,th=tex.height,U=fineUV,u0=U[Q.i][Q.j],u1=U[Q.i+1][Q.j],u2=U[Q.i+1][Q.j+1],u3=U[Q.i][Q.j+1];
    var T0=[u0[0]*tw,u0[1]*th],T1=[u1[0]*tw,u1[1]*th],T2=[u2[0]*tw,u2[1]*th],T3=[u3[0]*tw,u3[1]*th];
    ctx.globalAlpha=fill;tri(q[0],q[1],q[2],T0,T1,T2);tri(q[0],q[2],q[3],T0,T2,T3);ctx.globalAlpha=1;
    // light and shade on top of the photo, so the shape still reads
    ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);ctx.lineTo(q[1][0],q[1][1]);ctx.lineTo(q[2][0],q[2][1]);ctx.lineTo(q[3][0],q[3][1]);ctx.closePath();
    ctx.fillStyle='rgba(18,28,24,'+((1-Math.pow(lum,0.9))*0.55*fill)+')';ctx.fill();
   }else{
   ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);ctx.lineTo(q[1][0],q[1][1]);ctx.lineTo(q[2][0],q[2][1]);ctx.lineTo(q[3][0],q[3][1]);ctx.closePath();
   ctx.fillStyle=col;ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=1;ctx.stroke();}
   var e='rgba(214,236,226,'+(0.22*fa)+')';
   if(!qok(Q.i-1,Q.j))segs(q[0],q[3],e,1);if(!qok(Q.i+1,Q.j))segs(q[1],q[2],e,1);if(!qok(Q.i,Q.j-1))segs(q[0],q[1],e,1);if(!qok(Q.i,Q.j+1))segs(q[3],q[2],e,1);
  }
 }
 var PB=null;
 if(fineB){
  PB=[];for(var ib=0;ib<NUf;ib++){var rb=[];for(var jb=0;jb<NVf;jb++)rb.push(project(fineB[ib][jb]));PB.push(rb);}
  var PO=PAL[swap?0:1],oc=rgb(mix(PO[0],PO[1],0.75),0.2),oe=rgb(mix(PO[0],PO[1],1),0.32),ocF=rgb(mix(PO[0],PO[1],0.75),0.08),oeF=rgb(mix(PO[0],PO[1],1),0.13);
  for(var io=0;io<NUf-1;io++)for(var jo=0;jo<NVf-1;jo++){
   if(!(okp(fineB[io][jo])&&okp(fineB[io+1][jo])&&okp(fineB[io+1][jo+1])&&okp(fineB[io][jo+1])))continue;
   var qb=[PB[io][jo],PB[io+1][jo],PB[io+1][jo+1],PB[io][jo+1]];
   ctx.beginPath();ctx.moveTo(qb[0][0],qb[0][1]);ctx.lineTo(qb[1][0],qb[1][1]);ctx.lineTo(qb[2][0],qb[2][1]);ctx.lineTo(qb[3][0],qb[3][1]);ctx.closePath();
   ctx.fillStyle=outQ(io)?ocF:oc;ctx.fill();
  }
  for(var ic=0;ic<NU;ic++){var oe1=outC(ic)?oeF:oe,cur2=[];for(var jc=0;jc<NVf;jc++){if(okp(fineB[ic*SU][jc]))cur2.push(PB[ic*SU][jc]);else{if(cur2.length>1){ctx.beginPath();for(var kc=0;kc<cur2.length;kc++){if(kc)ctx.lineTo(cur2[kc][0],cur2[kc][1]);else ctx.moveTo(cur2[kc][0],cur2[kc][1]);}ctx.strokeStyle=oe1;ctx.lineWidth=1;ctx.stroke();}cur2=[];}}if(cur2.length>1){ctx.beginPath();for(var kc2=0;kc2<cur2.length;kc2++){if(kc2)ctx.lineTo(cur2[kc2][0],cur2[kc2][1]);else ctx.moveTo(cur2[kc2][0],cur2[kc2][1]);}ctx.strokeStyle=oe1;ctx.lineWidth=1;ctx.stroke();}}
 }
 function poly(pts,col,w,a){ctx.globalAlpha=a;ctx.beginPath();for(var k=0;k<pts.length;k++){if(k)ctx.lineTo(pts[k][0],pts[k][1]);else ctx.moveTo(pts[k][0],pts[k][1]);}ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.globalAlpha=1;}
 function runs(i,col,w,a,G){G=G||fine;var PP=G===fine?P:PB;var cur=[];for(var j=0;j<NVf;j++){if(okp(G[i][j]))cur.push(PP[i][j]);else{if(cur.length>1)poly(cur,col,w,a);cur=[];}}if(cur.length>1)poly(cur,col,w,a);}
 for(var c=0;c<NU;c++){if(c!==sel&&!(EDGE&&(c===0||c===NU-1)))runs(c*SU,'rgba(214,236,226,0.5)',1.3,dots*(outC(c)?0.2:1));}
 var gs=dotG(sel);if(gs)runs(sel*SU,teal,2.8,0.3+0.7*dots,gs);
 for(var d2=0;d2<NU;d2++){var gd=dotG(d2);if(!gd)continue;ctx.globalAlpha=dots*(outC(d2)&&d2!==sel?0.4:1);var m=(gd===fine?P:PB)[d2*SU][MID],on=d2===sel;ctx.beginPath();ctx.arc(m[0],m[1],on?6.5:5,0,6.2832);ctx.fillStyle=on?'#fa953d':'#d6e9e0';ctx.fill();ctx.lineWidth=on?2:1.5;ctx.strokeStyle=on?'#fff':'#273c32';ctx.stroke();}ctx.globalAlpha=1;
 for(var ri=0;ri<NU;ri++)for(var rj=0;rj<NV;rj++){if(!OV&&ctrl[ri][rj][3]===2){var rp=P[ri*SU][rj*SV];ctx.beginPath();ctx.arc(rp[0],rp[1],4.5,0,6.2832);ctx.fillStyle='#e5322d';ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle='#fff';ctx.stroke();}}
}
function distSeg(px,py,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?((px-a[0])*dx+(py-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy));}
function pick(px,py){var best=-1,bd=34;for(var c0=0;c0<NU;c0++){var g0=dotG(c0);if(!g0)continue;var m0=project(g0[c0*SU][MID]);var dd=Math.hypot(px-m0[0],py-m0[1]);if(dd<22&&dd<bd){bd=dd;best=c0;}}if(best>=0)return best;for(var c=0;c<NU;c++){var g1=dotG(c);if(!g1)continue;var pts=g1[c*SU].map(project);for(var k=0;k<pts.length-1;k++){var d=distSeg(px,py,pts[k],pts[k+1]);if(d<bd){bd=d;best=c;}}}return best;}
function select(n,notify){sel=n;if(notify)send({t:'cut',v:n});kick();}
function step(){raf=0;var d=dotsT-dots;if(Math.abs(d)>0.01){dots+=d*0.3;draw();raf=requestAnimationFrame(step);}else{dots=dotsT;draw();}}
function kick(){if(!raf)raf=requestAnimationFrame(step);}
var raf=0;function norm(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;}
var down=null;
cv.addEventListener('pointerdown',function(e){cv.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false};send({t:'lock',v:true});});
cv.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-down.lx,dy=e.clientY-down.ly;if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){down.moved=true;dotsT=0.12;hint.style.opacity=0;}if(down.moved){yaw=norm(yaw+dx*0.011);pitch=Math.max(-1.45,Math.min(1.45,pitch+dy*0.011));down.lx=e.clientX;down.ly=e.clientY;kick();}});
function up(e){if(down&&!down.moved){var r=cv.getBoundingClientRect(),c=pick(e.clientX-r.left,e.clientY-r.top);if(c>=0)select(c,true);}down=null;dotsT=1;kick();send({t:'lock',v:false});}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',function(){down=null;dotsT=1;kick();send({t:'lock',v:false});});
window.addEventListener('message',function(e){try{var m=typeof e.data==='string'?JSON.parse(e.data):e.data;if(m&&m.t==='sel'&&m.v!==sel)select(m.v,false);if(m&&m.t==='dom')setDom(!!m.v);}catch(x){}});
window.__sel=function(n){if(n!==sel)select(n,false);};
function setDom(v){if(!fineB||v===swap)return;var t=fine;fine=fineB;fineB=t;swap=v;kick();}
window.__dom=function(v){setDom(!!v);};
select(sel,false);resize();
})();
<\/script></body></html>`])));function l(e,t,n,r,i,f,p,d){return b.split("__CTRL__").join(JSON.stringify(e)).split("__OV__").join(JSON.stringify(f??null)).split("__BAND__").join(JSON.stringify(p??null)).split("__EDGE__").join(d?"true":"false").split("__CUT__").join(String(t)).split("__HINT__").join(JSON.stringify(n)).split("__PHOTO__").join(JSON.stringify(r&&i?r:null)).split("__UV__").join(JSON.stringify(r&&i?i:null))}return g(k);})();
