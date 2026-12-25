

export const PAD = [44, 40, 24];    
const W = 686, H = 458, CW = W + PAD[0] + PAD[2], CH = H + PAD[1]; let C, g, U, V, dead = false;
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;uniform sampler2D t;uniform vec4 u;uniform float w;
vec2 rot(vec2 s,vec2 c,float a){vec2 d=s-c;float k=cos(a),n=sin(a);return vec2(d.x*k+d.y*n,-d.x*n+d.y*k)-d;}
vec2 D(vec2 s){
 float wheel=smoothstep(92.,150.,distance(s,vec2(93.,299.)));
 float up=1.-smoothstep(285.,452.,s.y);
 float arm=mix(1.,smoothstep(215.,365.,s.x),smoothstep(225.,300.,s.y));
 float tail=1.-0.7*smoothstep(425.,520.,s.x);
 float paw=1.-(1.-smoothstep(140.,250.,s.x))*smoothstep(70.,150.,s.y);
 float b=up*arm*tail*wheel*paw;
 float h=(1.-smoothstep(188.,262.,s.y))*(1.-smoothstep(400.,470.,s.x))*wheel*paw;
 return b*rot(s,vec2(392.,474.),u.x)+h*(rot(s,vec2(300.,240.),u.y)+vec2(u.z,u.w));}
void main(){vec2 o=vec2(gl_FragCoord.x-${PAD[0]}.,${CH}.-gl_FragCoord.y-${PAD[1]}.);vec2 s=o;for(int i=0;i<7;i++)s=mix(s,o-D(s),.85);
 if(w!=0.){vec2 h=vec2(93.,299.);s+=rot(s,h,-w)*(1.-smoothstep(82.,90.,distance(s,h)));}
 if(s.x<0.||s.y<0.||s.x>${W}.||s.y>${H}.){gl_FragColor=vec4(0.);return;}gl_FragColor=texture2D(t,s/vec2(${W}.,${H}.));}`;
function make() { C = document.createElement('canvas'); C.width = CW; C.height = CH; C.__moving = true; C.pad = PAD; g = C.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); if (!g) { dead = true; return; }
  C.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; }); const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { console.warn('raccoon does not bend:', g.getProgramInfoLog(P)); dead = true; return; } g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'p'); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); U = g.getUniformLocation(P, 'u'); V = g.getUniformLocation(P, 'w'); g.viewport(0, 0, CW, CH); }
 
export function bend(im, lean, turn, dx, dy, w = 0) { if (dead || !im || im.width !== W || !w && Math.abs(lean) + Math.abs(turn) < 0.002 && Math.abs(dx) + Math.abs(dy) < 0.4) return im; if (!C) make(); if (dead) return im;
  try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.uniform4f(U, lean, turn, dx, dy); g.uniform1f(V, w); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); return C; } catch (e) { dead = true; return im; } }
