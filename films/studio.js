import { sheet, sheetVertex, sheetFragment } from "../src/sculpture.ts";
import { layer } from "./motion.js";

// Orthographic projection from the softbox into a depth-only framebuffer.
const lightSpace = `
vec3 lightSpace(vec3 p){
  vec3 key = normalize(vec3(-.60,.85,.58));
  vec3 right = normalize(cross(vec3(0,1,0),key));
  return vec3(dot(right,p),dot(cross(key,right),p),-dot(key,p))/2.5;
}
`;
const vertex = sheetVertex
  .replace(
    "void main",
    lightSpace +
      `
uniform bool shadowPass;
uniform float roll;
uniform vec4 camera;
uniform vec4 lens;
void main`,
  )
  .replace(
    " P=p;",
    `
 p.xy=rot(roll)*p.xy;
 n.xy=rot(roll)*n.xy;
 P=p;`,
  )
  .replace(
    " gl_Position=vec4(p.xy/2.42,-p.z*.184,w);",
    `
 if(shadowPass){
   gl_Position=vec4(lightSpace(p),1.);
 }else{
   w=1.-p.z*lens.x;
   vec2 xy=p.xy*camera.xy/2.42 + camera.zw*w;
   xy+=lens.zw*(p.z-lens.y);
   gl_Position=vec4(xy,-p.z*.14,w);
 }`,
  );
const fragment = sheetFragment
  .replace(
    "void main",
    lightSpace +
      `
uniform highp sampler2DShadow softbox;
float visibility(vec3 p,vec3 n){
  vec3 uv=.5+.5*lightSpace(p+.004*n);
  uv.z-=.00048;
  float sum=0.;
  // The footprint spans several texels at the shadow edge.
  for(int j=0;j<12;j++){
    float a=2.39996*float(j);
    vec2 d=vec2(cos(a),sin(a))*sqrt((float(j)+.5)/12.);
    sum+=texture(softbox,uv+vec3(d*.0015,0.));
  }
  return sum/12.;
}
void main`,
  )
  .replace(
    " float grain=",
    `
 float lit=visibility(P,n);
 pigment*=mix(vec3(.78,.56,.47),vec3(1.),lit);
 pigment+=vec3(.035,.005,.002)*(1.-lit);
 float grain=`,
  )
  .replace("*.021", "*.009");
const full = `#version 300 es
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const blend = `#version 300 es
precision highp float;
uniform sampler2D image;
in vec2 uv;
out vec4 color;
void main(){color=texture(image,uv);}`;

// Lens offsets, camera transforms and shutter samples are evaluated in 3D.
export function studio(parent = document.body, width = 1920, height = 1080) {
  const canvas = layer(
    "canvas",
    {
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
    },
    parent,
  );
  const W = (canvas.width = Math.round(width * devicePixelRatio)),
    H = (canvas.height = Math.round(height * devicePixelRatio));
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) throw Error("WebGL2 required");
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const surface = program(vertex, fragment);
  const composite = program(full, blend);
  const depth = program(
    vertex,
    "#version 300 es\nprecision highp float;void main(){}",
  );
  const geometry = gl.createVertexArray();
  gl.bindVertexArray(geometry);
  const { data, indices } = sheet();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const tex = gl.TEXTURE_2D;
  function texture(format, w, h) {
    const t = gl.createTexture();
    gl.bindTexture(tex, t);
    gl.texStorage2D(tex, 1, format, w, h);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(tex, axis, gl.CLAMP_TO_EDGE);
    gl.texParameteri(tex, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(tex, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }
  const samples = texture(gl.RGBA8, W, H);
  const resolution = 3072;
  const light = texture(gl.DEPTH_COMPONENT24, resolution, resolution);
  gl.texParameteri(tex, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, light, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error("Incomplete light buffer");
  const uniforms = new Map(
    [surface, depth].map((p) => [
      p,
      Object.fromEntries(
        ["turn", "style", "camera", "shadowPass", "roll", "lens"].map((k) => [
          k,
          gl.getUniformLocation(p, k),
        ]),
      ),
    ]),
  );
  function layers(p, pose, dx = 0, dy = 0) {
    const { pitch, yaw, phase, form, roll, side, cx, cy, perspective, focus } =
      pose;
    const u = uniforms.get(p);
    gl.useProgram(p);
    gl.uniform3f(u.turn, 0.63 + pitch, -0.45 + yaw, phase);
    gl.uniform1f(u.style, form);
    gl.uniform1f(u.roll, roll);
    gl.uniform1i(u.shadowPass, p === depth ? 1 : 0);
    gl.uniform4f(
      u.camera,
      side / width,
      side / height,
      (cx * 2) / width - 1,
      1 - (cy * 2) / height,
    );
    gl.uniform4f(
      u.lens,
      perspective,
      focus,
      (dx * 2) / width,
      (dy * 2) / height,
    );
    gl.drawElementsInstanced(
      gl.TRIANGLES,
      indices.length,
      gl.UNSIGNED_SHORT,
      0,
      108,
    );
  }
  return function draw(frame, poseAt, steps = 1, shutter = 0.38) {
    if (gl.isContextLost()) throw Error("WebGL context lost");
    gl.bindVertexArray(geometry);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, resolution, resolution);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    layers(depth, poseAt(frame));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    for (let i = 0; i < steps; i++) {
      if (i) {
        gl.bindTexture(tex, samples);
        gl.copyTexSubImage2D(tex, 0, 0, 0, 0, 0, W, H);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.bindTexture(tex, light);
      gl.bindVertexArray(geometry);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const pose = poseAt(frame + shutter * ((i + 0.5) / steps - 0.5));
      const r = pose.aperture * Math.sqrt((i + 0.5) / steps);
      layers(
        surface,
        pose,
        Math.cos(i * 2.39996) * r,
        Math.sin(i * 2.39996) * r,
      );
      if (i) {
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.bindVertexArray(null);
        gl.useProgram(composite);
        gl.bindTexture(tex, samples);
        gl.enable(gl.BLEND);
        gl.blendColor(0, 0, 0, i / (i + 1));
        gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.BLEND);
      }
    }
  };
}
