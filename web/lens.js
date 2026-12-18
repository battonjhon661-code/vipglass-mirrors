/* Live optical set. The word on the cyclorama is a texture so it refracts
   in the same scene as the coast, the flutes and the cobalt disc. */
export async function makePrism(canvas, view, signal) {
 const gl=canvas.getContext('webgl2',{alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL 2 unavailable');
 const source=await (await fetch('prism.glsl')).text();
 const program=gl.createProgram();
 function attach(kind,text){
   const shader=gl.createShader(kind);
   gl.shaderSource(shader,text);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){
   vec2 xy=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
   uv=.5+.5*xy*vec2(1.,-1.);gl_Position=vec4(xy,0.,1.);
 }`);
 attach(gl.FRAGMENT_SHADER,source);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const un=n=>gl.getUniformLocation(program,n);
 const u=Object.fromEntries(['res','origin','motion','mode','span','time','turn','dolly','zoom','entry'].map(k=>[k,un(k)]));
 const plates=['studio','lake','villa','salon'].map((name,i)=>{
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(un(name),i);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([249,250,252,255]));
  return t;
 });
 function upload(i,source){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,plates[i]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
 }
 const pic=async url=>{
   const im=new Image();im.src='media/'+url;await im.decode();return im;
 };
 const [wall,still]=await Promise.all([pic('white.png'),pic('lake.png'),document.fonts.load('800 300px Manrope','ЗЕРКАЛА')]);
 upload(1,still);upload(2,still);upload(3,still);
 ['villa.png','salon.png'].forEach((name,i)=>pic(name).then(img=>{upload(i+2,img);signal()}));
 const back=document.createElement('canvas'),ctx=back.getContext('2d',{alpha:false});
 let W,H,px,py,meter,prev=-1,scale;
 function size(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  const mobile=W<=760||W<=H;
  px=mobile?.50:.685;
  py=mobile?.475:.555;
  meter=mobile?Math.min(W*.933,H*.52):Math.min(W*.558,H*.94);
  scale=Math.min(1.26*devicePixelRatio,2200/W,1600/H,Math.sqrt(1970000/(W*H)));
  canvas.width=back.width=Math.round(W*scale);canvas.height=back.height=Math.round(H*scale);
  gl.viewport(0,0,canvas.width,canvas.height);
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.fillStyle='#f6f7fa';ctx.fillRect(0,0,W,H);
  const horizon=H*py+meter*.293;
  const ww=Math.max(W,horizon*1.7);
  const floorH=(H-horizon);
  ctx.drawImage(wall,0,0,wall.naturalWidth,wall.naturalHeight*.86,(W-ww)*.92,0,ww,horizon);
  ctx.drawImage(wall,0,wall.naturalHeight*.86,wall.naturalWidth,wall.naturalHeight*.14,(W-ww)*.92,horizon-.7,ww,floorH+1);
  const fade=ctx.createLinearGradient(0,0,0,H);
  fade.addColorStop(0,'rgba(239,245,255,.26)');
  fade.addColorStop(.63,'rgba(213,229,255,.16)');
  fade.addColorStop(.88,'rgba(153,177,210,.17)');
  fade.addColorStop(1,'#fafbfc');
  ctx.fillStyle=fade;ctx.fillRect(0,0,W,H);
  const word='ЗЕРКАЛА';
  ctx.font='800 370px Manrope';ctx.letterSpacing='0px';
  const dim=ctx.measureText(word);
  let length=0;
  const letters=Array.from(word,(letter,index)=>{
    const metrics=ctx.measureText(letter);
    length+=[0,16,19,14,9,-12,5][index];
    const start=length+metrics.actualBoundingBoxLeft;
    length+=metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight;
    return {letter,start};
  });
  const x=W*(mobile?.052:.033),y=mobile?Math.max(75,.099*H):Math.max(92,H*.126);
  const height=Math.min(W*.158,(mobile?.145:.266)*H);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale((W-2*x)/length,height/(dim.actualBoundingBoxAscent+dim.actualBoundingBoxDescent));
  ctx.fillStyle=ctx.strokeStyle='#101113';ctx.lineWidth=7;
  ctx.lineJoin='round';
  for(const {letter,start} of letters){
   ctx.strokeText(letter,start,dim.actualBoundingBoxAscent);
   ctx.fillText(letter,start,dim.actualBoundingBoxAscent);
  }
  ctx.restore();
  upload(0,back);
  gl.uniform2f(u.res,canvas.width,canvas.height);
  gl.uniform2f(u.origin,px,py);
  gl.uniform1f(u.span,meter*scale);
 }
 function draw(t,angle,x,y,mode,dolly,entry){
  if(view.readyState>=2&&view.currentTime!==prev&&mode[0]>.001){
   upload(1,view);prev=view.currentTime;
  }
  gl.uniform1f(u.time,t);gl.uniform1f(u.turn,angle);
  gl.uniform2f(u.motion,x,y);gl.uniform3fv(u.mode,mode);
  gl.uniform1f(u.dolly,dolly);
  gl.uniform1f(u.zoom,1+dolly*dolly*(Math.max(W,H)/meter*3.13-1));
  gl.uniform1f(u.entry,entry);
  gl.drawArrays(gl.TRIANGLES,0,3);
  canvas.classList.add('ready');
 }
 size();return {size,draw};
}
