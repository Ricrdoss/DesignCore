// One rounded, bevelled sheet. Instances follow the tangent of a closed curve.
const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
uniform vec3 turn;
uniform float style;
out vec3 N;
out vec3 P;
out vec3 uvw;
out float face;
out float shade;
mat2 rot(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
void main(){
 float a=float(gl_InstanceID)*6.28318530718/108.0;
 float t=a+turn.z;
 float phase=style*2.0943951;
 float f=0.5+0.5*cos(phase);
 float z=.32*sin(2.*t+phase);
 vec3 radial=vec3(cos(t),sin(t),0.);
 vec3 tangent=normalize(vec3(-1.32*sin(t),1.32*cos(t),.64*cos(2.*t+phase)));
 vec3 binormal=cross(radial,tangent);
 float twist=t*.5+.71+.40*sin(2.*t+phase)+.63*style;
 vec3 U=radial*cos(twist)+binormal*sin(twist);
 vec3 V=binormal*cos(twist)-radial*sin(twist);
 mat3 basis=mat3(U,V,-tangent);
 vec3 p=radial*1.32+vec3(0.,0.,z)+basis*point;
 vec3 n=basis*normal;
 shade=clamp(dot(p,radial)*.55-.08,.13,1.);
 uvw=point;
 face=abs(normal.z);
 p.yz=rot(turn.x)*p.yz;
 n.yz=rot(turn.x)*n.yz;
 p.xz=rot(turn.y)*p.xz;
 n.xz=rot(turn.y)*n.xz;
 p.xy=rot(.36)*p.xy;
 n.xy=rot(.36)*n.xy;
 P=p;
 N=n;
 float w=1.-p.z*.074;
 gl_Position=vec4(p.xy/2.42,-p.z*.184,w);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 N;
in vec3 P;
in vec3 uvw;
in float face;
in float shade;
out vec4 color;
void main(){
 vec3 n = normalize(N);
 vec3 v = normalize(vec3(-P.xy,13.-P.z));
 vec3 r = reflect(-v,n);
 float key=max(0.,dot(n,normalize(vec3(-.6,.85,.58))));
 float bounce = max(0.,dot(n,normalize(vec3(.8,.2,-.37))));
 float fresnel=pow(1.-abs(dot(n,v)),3.);
 float ao=1.-.94*smoothstep(.0,.155,min(.83-abs(uvw.x),.54-abs(uvw.y)));
 float edge = 1.-face;
 float light=(.42+key*.94+bounce*.55)*(.48+.65*shade)*(.92+.08*P.y);
 light*=mix(1.,.12+.74*ao,face);
 float strip=pow(max(0.,dot(r,normalize(vec3(-.7,.76,.35)))),13.)+.6*pow(max(0.,dot(r,normalize(vec3(.75,.2,-.75)))),18.);
 vec3 pigment=mix(vec3(.105,.014,.006),vec3(.99,.168,.026),smoothstep(.06,.68,light));
 pigment=mix(pigment,vec3(1.,.423,.109),smoothstep(.61,1.45,light));
 pigment+=vec3(.15,.43,.27)*(strip*.86+fresnel*.25)*ao;
 pigment+=vec3(.18,.12,.08)*pow(max(0.,r.y),17.)*ao;
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
 color=vec4(pigment+(grain-.5)*.021,1.);
}`;

function sheet() {
  const data: number[] = [],
    indices: number[] = [];
  const sides = 24;
  const ring = (depth: number, radius: number, angle: number) => {
    for (let j = 0; j < sides; j++) {
      const corner = Math.floor(j / 6);
      const a = ((corner + (j % 6) / 5) * Math.PI) / 2;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      data.push(
        (corner === 1 || corner === 2 ? -0.736 : 0.736) + radius * dx,
        (corner >= 2 ? -0.446 : 0.446) + radius * dy,
        depth,
        dx * Math.cos(angle),
        dy * Math.cos(angle),
        Math.sin(angle),
      );
    }
  };
  ring(-0.017, 0.085, -Math.PI / 2);
  ring(-0.014, 0.091, -0.72);
  ring(-0.008, 0.094, 0);
  ring(0.008, 0.094, 0);
  ring(0.014, 0.091, 0.72);
  ring(0.017, 0.085, Math.PI / 2);
  for (let k = 0; k < 5; k++)
    for (let j = 0; j < sides; j++) {
      const l = k * sides + j,
        r = k * sides + ((j + 1) % sides);
      indices.push(l, r, r + sides, l, r + sides, l + sides);
    }
  const end = 5 * sides;
  for (let j = 1; j < sides - 1; j++)
    indices.push(0, j + 1, j, end, end + j, end + j + 1);
  return { data: new Float32Array(data), indices: new Uint16Array(indices) };
}
// The film camera shares the site's exact mesh and surface shaders.
export { sheet, vertex as sheetVertex, fragment as sheetFragment };

export function sculpture(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return;
  const gl = context;
  const program = gl.createProgram()!;
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || "Shader error");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || "Program error");
  gl.useProgram(program);
  const { data, indices } = sheet();
  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  }
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const turn = gl.getUniformLocation(program, "turn"),
    style = gl.getUniformLocation(program, "style");
  function draw(x: number, y: number, angle: number, mode: number) {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(turn, 0.63 + x, -0.45 + y, angle);
    gl.uniform1f(style, mode);
    gl.drawElementsInstanced(
      gl.TRIANGLES,
      indices.length,
      gl.UNSIGNED_SHORT,
      0,
      108,
    );
  }
  function size(px: number) {
    canvas.width = canvas.height = px;
    gl.viewport(0, 0, px, px);
  }
  function dispose() {
    if (gl.isContextLost()) return;
    gl.deleteBuffer(vertexBuffer);
    gl.deleteBuffer(indexBuffer);
    gl.deleteProgram(program);
  }
  return { draw, size, dispose };
}

export function animate(canvas: HTMLCanvasElement): () => void {
  const scene = sculpture(canvas);
  if (!scene) return () => {};
  const hero = canvas.closest<HTMLElement>(".hero");
  if (!hero) {
    scene.dispose();
    return () => {};
  }
  const media = matchMedia(
    "(prefers-reduced-motion: reduce), (max-width: 760px)",
  );
  let disposed = false,
    live = false,
    frame = 0,
    last = 0,
    mode = 0,
    targetMode = Number(canvas.dataset.form) || 0;
  let rx = 0,
    ry = 0,
    x = 0,
    y = 0,
    angle = 0,
    goal = 0,
    drag: number | null = null,
    base = 0;
  let quality = Math.min(1.7, devicePixelRatio),
    slow = 0;
  function resize() {
    if (disposed) return;
    scene!.size(Math.min(1500, Math.round(canvas.clientWidth * quality)));
    request();
  }
  function request() {
    if (!disposed && live && !frame && !document.hidden && !media.matches)
      frame = requestAnimationFrame(loop);
  }
  function loop(now: number) {
    frame = 0;
    if (disposed || !live || media.matches || document.hidden) return;
    const dt = now - last;
    last = now;
    const step = 1 - Math.exp(-Math.min(dt, 64) / 95);
    const scroll = Math.min(
      1,
      Math.max(0, -hero!.getBoundingClientRect().top / hero!.offsetHeight),
    );
    x += (rx - scroll * 0.41 - x) * step;
    y += (ry + scroll * 0.24 - y) * step;
    mode += (targetMode - mode) * step;
    angle += (goal + scroll * 0.35 - angle) * step;
    scene!.draw(x, y, angle, mode);
    canvas.classList.add("ready");
    if (dt > 40 && dt < 200 && quality > 0.86 && ++slow > 6) {
      quality *= 0.73;
      slow = 0;
      resize();
    }
    if (
      Math.abs(x - rx + scroll * 0.41) +
        Math.abs(y - ry - scroll * 0.24) +
        Math.abs(mode - targetMode) +
        Math.abs(angle - goal - scroll * 0.35) >
      0.002
    )
      request();
  }
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    rx = (e.clientY / innerHeight - 0.5) * 0.38;
    ry = (e.clientX / innerWidth - 0.55) * 0.46;
    if (drag !== null) goal = base + (e.clientX - drag) * 0.009;
    request();
  };
  const onPointerLeave = () => {
    rx = ry = 0;
    request();
  };
  const onPointerDown = (e: PointerEvent) => {
    drag = e.clientX;
    base = goal;
    canvas.setPointerCapture(e.pointerId);
  };
  const onLostPointerCapture = () => {
    drag = null;
  };
  const onContextLost = () => {
    live = false;
    canvas.classList.remove("ready");
  };
  const onMediaChange = () => {
    canvas.classList.remove("ready");
    request();
  };
  const onChangeForm = () => {
    targetMode = Number(canvas.dataset.form) || 0;
    request();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    live = Boolean(entry?.isIntersecting);
    request();
  });
  intersectionObserver.observe(hero);
  document.addEventListener("visibilitychange", request);
  window.addEventListener("scroll", request, { passive: true });
  hero.addEventListener("pointermove", onPointerMove);
  hero.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("lostpointercapture", onLostPointerCapture);
  canvas.addEventListener("webglcontextlost", onContextLost);
  media.addEventListener("change", onMediaChange);
  canvas.addEventListener("change-form", onChangeForm);
  resize();
  return () => {
    disposed = true;
    live = false;
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", request);
    window.removeEventListener("scroll", request);
    hero.removeEventListener("pointermove", onPointerMove);
    hero.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("lostpointercapture", onLostPointerCapture);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    media.removeEventListener("change", onMediaChange);
    canvas.removeEventListener("change-form", onChangeForm);
    canvas.classList.remove("ready");
    scene.dispose();
  };
}
