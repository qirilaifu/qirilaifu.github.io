(() => {
  // gl.js
  var M4 = {
    mul(a, b) {
      let o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r2 = 0; r2 < 4; r2++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r2] * b[c * 4 + k];
        o[c * 4 + r2] = s;
      }
      return o;
    },
    persp(f, asp, n2, r2) {
      let t = 1 / Math.tan(f / 2), d = 1 / (n2 - r2);
      return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r2 + n2) * d, -1, 0, 0, 2 * r2 * n2 * d, 0]);
    },
    trs(x, y, z, rx, ry, rz, s) {
      let cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), m00 = cy * cz + sy * sx * sz, m01 = -cy * sz + sy * sx * cz, m02 = sy * cx, m10 = cx * sz, m11 = cx * cz, m12 = -sx, m20 = -sy * cz + cy * sx * sz, m21 = sy * sz + cy * sx * cz, m22 = cy * cx;
      return new Float32Array([m00 * s, m10 * s, m20 * s, 0, m01 * s, m11 * s, m21 * s, 0, m02 * s, m12 * s, m22 * s, 0, x, y, z, 1]);
    },
    rotX(y, a) {
      let c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, y, 0, 1]);
    }
  }, G = { W: 7.5, H: 11.4, T: 0.92, R: 0.86, iw: 5.74, ih: 8.94, ir: 0.3, cy: 0.1, P: 1.49, a: 0.575, L: 5.62 }, rowY = (i) => G.cy + (i - 2.5) * G.P;
  function contour(w, h, r2, seg) {
    let p = [], hx = w / 2 - r2, hy = h / 2 - r2;
    return [[hx, hy, 0], [-hx, hy, 1], [-hx, -hy, 2], [hx, -hy, 3]].forEach(([x, y, q]) => {
      for (let i = 0; i <= seg; i++) {
        let t = (q + i / seg) * Math.PI / 2;
        p.push([x + r2 * Math.cos(t), y + r2 * Math.sin(t), Math.cos(t), Math.sin(t)]);
      }
    }), p;
  }
  var Mesh = class {
    constructor() {
      this.v = [], this.i = [];
    }
    vert(p, n2, t) {
      return this.v.push(...p, ...n2, ...t), this.v.length / 9 - 1;
    }
    quad(a, b, c, d) {
      this.i.push(a, b, c, a, c, d);
    }
  };
  function frameMesh() {
    let m = new Mesh(), S2 = 14, B2 = 6, z = G.T / 2, ob = 0.1, ib = 0.075, O = contour(G.W, G.H, G.R, S2), I = contour(G.iw, G.ih, G.ir, S2), n2 = O.length, ring = (C2, b, sgn, cy) => {
      let prof = [];
      for (let k = 0; k <= B2; k++) {
        let t = k / B2 * Math.PI / 2;
        prof.push([b * (1 - Math.sin(t)), z - b * (1 - Math.cos(t)), Math.sin(t), Math.cos(t)]);
      }
      for (let k = 0; k <= B2; k++) {
        let t = k / B2 * Math.PI / 2;
        prof.push([b * (1 - Math.cos(t)), -z + b * (1 - Math.sin(t)), Math.cos(t), -Math.sin(t)]);
      }
      let rows = prof.map(([ins, pz, nr, nz]) => C2.map(([x, y, nx, ny]) => m.vert([x - nx * ins * sgn, y - ny * ins * sgn + cy, pz], [nx * nr * sgn, ny * nr * sgn, nz], [-ny, nx, 0])));
      for (let r2 = 0; r2 < rows.length - 1; r2++) for (let i = 0; i < n2; i++) {
        let j = (i + 1) % n2;
        sgn > 0 ? m.quad(rows[r2][i], rows[r2 + 1][i], rows[r2 + 1][j], rows[r2][j]) : m.quad(rows[r2][i], rows[r2][j], rows[r2 + 1][j], rows[r2 + 1][i]);
      }
    };
    ring(O, ob, 1, 0), ring(I, ib, -1, G.cy);
    for (let s of [1, -1]) {
      let a = O.map(([x, y, nx, ny]) => m.vert([x - nx * ob, y - ny * ob, s * z], [0, 0, s], [1, 0, 0])), b = I.map(([x, y, nx, ny]) => m.vert([x + nx * ib, y + ny * ib + G.cy, s * z], [0, 0, s], [1, 0, 0]));
      for (let i = 0; i < n2; i++) {
        let j = (i + 1) % n2;
        s > 0 ? m.quad(a[i], a[j], b[j], b[i]) : m.quad(a[i], b[i], b[j], a[j]);
      }
    }
    return m;
  }
  function barMesh() {
    let m = new Mesh(), N = 96, n2 = 3.5, L = G.L / 2, a = G.a, sec = (s) => Array.from({ length: N }, (_, i) => {
      let t = i / N * 2 * Math.PI, c = Math.cos(t), q = Math.sin(t), y = Math.sign(c) * Math.pow(Math.abs(c), 2 / n2), z = Math.sign(q) * Math.pow(Math.abs(q), 2 / n2), ny = Math.sign(y) * Math.pow(Math.abs(y), n2 - 1), nz = Math.sign(z) * Math.pow(Math.abs(z), n2 - 1), l = Math.hypot(ny, nz);
      return [y * a * s, z * a * s, ny / l, nz / l];
    }), rows = [], add = (x, s, nx) => {
      let k = Math.sqrt(1 - nx * nx);
      rows.push(sec(s).map(([y, z, ny, nz]) => m.vert([x, y, z], [nx, ny * k, nz * k], [1, 0, 0])));
    };
    add(-L, 0.9, -0.95), add(-L + 0.02, 0.955, -0.7), add(-L + 0.06, 1, 0);
    for (let i = 1; i < 8; i++) add(-L + 0.06 + (G.L - 0.12) * i / 8, 1, 0);
    add(L - 0.06, 1, 0), add(L - 0.02, 0.955, 0.7), add(L, 0.9, 0.95);
    for (let r2 = 0; r2 < rows.length - 1; r2++) for (let i = 0; i < N; i++) {
      let j = (i + 1) % N;
      m.quad(rows[r2][i], rows[r2][j], rows[r2 + 1][j], rows[r2 + 1][i]);
    }
    for (let [x, row, s] of [[-L, rows[0], -1], [L, rows[rows.length - 1], 1]]) {
      let c = m.vert([x, 0, 0], [s, 0, 0], [0, 1, 0]), e = sec(0.9).map(([y, z]) => m.vert([x, y, z], [s, 0, 0], [0, 1, 0]));
      for (let i = 0; i < N; i++) {
        let j = (i + 1) % N;
        s < 0 ? m.i.push(c, e[j], e[i]) : m.i.push(c, e[i], e[j]);
      }
    }
    return m;
  }
  function knobMesh() {
    let m = new Mesh(), N = 56, rows = [[1e-4, 1, 0, 1], [0.5, 1, 0, 1], [0.86, 1, 0, 1], [0.93, 0.985, 0.35, 0.94], [0.98, 0.94, 0.75, 0.66], [1, 0.86, 1, 0], [1, 0, 1, 0]].map(([r2, z, nr, nz]) => Array.from({ length: N }, (_, i) => {
      let t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      return m.vert([r2 * c, r2 * s, z], [nr * c, nr * s, nz], [-s, c, 0]);
    }));
    for (let r2 = 0; r2 < rows.length - 1; r2++) for (let i = 0; i < N; i++) {
      let j = (i + 1) % N;
      m.quad(rows[r2][i], rows[r2 + 1][i], rows[r2 + 1][j], rows[r2][j]);
    }
    return m;
  }
  var NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`, TONE = `
vec3 tone(vec3 c){c*=.92;vec3 x=max(vec3(0),c-.004);c=(x*(6.2*x+.5))/(x*(6.2*x+1.7)+.06);return c;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 knee(vec3 c){vec3 a=vec3(.62);vec3 k=a+(1.-a)*(1.-exp(-(c-a)/(1.-a)));c=mix(c,k,step(a,c));return mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
`, ENV = `
uniform vec3 uZen,uMid,uHor,uGnd,uSunC,uKeyC,uFilC,uBounce;uniform vec3 uSunD;uniform float uSunI,uKeyI,uDay,uEmb;
float box(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
vec3 env(vec3 d,vec2 bl){
  float up=d.y,b=max(bl.x,bl.y);
  // 背後：真正的天
  vec3 sky=mix(uHor,uMid,smoothstep(-.02-b*.3,.34+b*.5,up));sky=mix(sky,uZen,smoothstep(.22-b*.3,.95,up));
  vec3 back=mix(uGnd*mix(.9,.35,smoothstep(0.,-.8,up)),sky,smoothstep(-.05-b*.45,.05+b*.45,up));
  float s=max(dot(d,uSunD),0.);float k=mix(900.,10.,clamp(b*1.5,0.,1.));
  back+=uSunC*uSunI*(pow(s,k)*mix(9.,1.1,clamp(b*2.,0.,1.))+pow(s,7.)*.42);
  // 觀者這側：對面的天，有一條清楚的地平線。拋光金屬靠這條線活過來
  float hz=up+.030*sin(d.x*5.+1.)+.012*sin(d.x*17.);
  vec3 fs=mix(uFilC*1.25,uFilC*.34+uMid*.22,smoothstep(.0,.42+b*.4,hz));fs=mix(fs,uZen*.35,smoothstep(.35,1.,hz));
  vec3 fg=mix(uBounce*.62,uBounce*.10,smoothstep(.0,-.5-b*.3,hz));
  fg+=uSunC*uEmb*.030*exp(-pow((hz+.14)*6.,2.));
  vec3 fr=mix(fg,fs,smoothstep(-.016-b*.5,.016+b*.5,hz));
  vec3 c=mix(back,fr,smoothstep(-.30,.30,d.z));
  if(d.z>-.4){
    vec2 p=d.xy/(1.+max(d.z,0.)*.55);
    float w1=.010+bl.x*.55,w2=.010+bl.y*.75;
    float key=box(p.x+p.y*.34,-.66,-.10,w1)*box(p.y,.13,.66,w2);
    float strip=box(p.x-p.y*.12,.45,.56,w1)*box(p.y,-.5,.62,w2);
    float low=box(p.x+p.y*.4,-.5,.45,w1*2.)*box(p.y,-.62,-.40,w2);
    float f=smoothstep(-.4,.1,d.z);
    c+=f*(uKeyC*uKeyI*key*(1.-.45*smoothstep(.1,.62,p.y))+uKeyC*uKeyI*.55*strip+mix(uSunC*uEmb*.78,uFilC*uKeyI*.22,uDay)*low);
  }
  return c;
}`, VS = `#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aT;
uniform mat4 uVP,uObj,uLoc;out vec3 vW,vN,vT,vO,vL,vLN;
void main(){vec4 o=uLoc*vec4(aP,1.);vec4 w=uObj*o;vW=w.xyz;vO=o.xyz;vL=aP;vLN=aN;mat3 m=mat3(uObj)*mat3(uLoc);vN=m*aN;vT=m*aT;gl_Position=uVP*w;}`, FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vW,vN,vT,vO,vL,vLN;out vec4 o;
uniform vec3 uEye;uniform mat4 uObj;uniform int uKind;uniform float uSeed,uT,uPhoto,uRow,uHi,uFlash;uniform sampler2D uEng,uPic;uniform vec3 uWarm;uniform float uActY,uNextY,uLamp;
${NOISE}${TONE}${ENV}
const vec3 BR=vec3(.975,.690,.245);
const vec2 IW=vec2(${(G.iw / 2).toFixed(3)},${(G.ih / 2).toFixed(3)});const float CY=${G.cy.toFixed(3)},HZ=${(G.T / 2).toFixed(3)},PT=${G.P.toFixed(3)},RA=${G.a.toFixed(3)};
float stad(vec2 p,float l,float r){p.x=abs(p.x)-l;p.x=max(p.x,0.);return length(p)-r;}
// 窗框裡的遮蔽：反射光線會不會撞到鄰柱或框壁
float openW(vec3 p,vec3 r){
  float s=r.z>=0.?1.:-1.;float t=(s*HZ-p.z)/(abs(r.z)<.02?s*.02:r.z);t=max(t,0.);vec2 q=p.xy+r.xy*t-vec2(0,CY);
  float w=1.-smoothstep(IW.x-.12,IW.x+.5,abs(q.x));w*=1.-smoothstep(IW.y-.12,IW.y+.5,abs(q.y));return w;}
float nb(vec3 p,vec3 r,float cy){ // 與鄰柱（圓）的最近距離
  vec2 d=normalize(vec2(r.y,r.z)+1e-5),q=vec2(cy-p.y,-p.z);float t=dot(q,d);float e=length(q-d*t);
  return t>0.?smoothstep(RA*.72,RA*1.16,e):1.;}
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vW);mat3 O2W=mat3(uObj);float sc=length(O2W[0]);mat3 W2O=transpose(O2W)/(sc*sc);
  vec3 T=normalize(vT);vec3 alb=BR,diff=vec3(0);float rough=.06,wood=0.,occ=1.,open=1.;vec2 bl=vec2(.03);vec3 add=vec3(0);float spin=0.;
  vec3 n0=N;
  if(uKind==0){ // 鏡面銅框
    vec2 q=vO.xy;
    float wv=vn(q*.55+3.)-.5,wv2=vn(q.yx*.6+9.)-.5;N=normalize(N+O2W*vec3(wv,wv2,0.)*.022/sc);
    float sm=smoothstep(.45,.8,fbm(q*1.1+20.)); // 指痕與極淡的使用痕跡
    float ln=0.;for(int i=0;i<3;i++){float a=1.1+float(i)*2.3;vec2 u=mat2(cos(a),sin(a),-sin(a),cos(a))*q;ln+=smoothstep(.985,1.,vn(vec2(u.x*.6,u.y*46.+float(i)*71.)))*smoothstep(.35,.75,vn(u*.8+float(i)*13.));}
    bl=vec2(.018+.05*sm+.05*ln);rough=bl.x;
    float face=step(.92,abs(vLN.z));
    vec3 e=texture(uEng,vec2(q.x/${G.W.toFixed(2)}+.5,q.y/${G.H.toFixed(2)}+.5)).rgb;float eg=mix(e.r,e.g,step(vLN.z,0.))*face;
    vec2 px=vec2(1./768.,1./1152.);vec2 uv=vec2(q.x/${G.W.toFixed(2)}+.5,q.y/${G.H.toFixed(2)}+.5);
    float ex=texture(uEng,uv+vec2(px.x,0)).r-texture(uEng,uv-vec2(px.x,0)).r,ey=texture(uEng,uv+vec2(0,px.y)).r-texture(uEng,uv-vec2(0,px.y)).r;
    if(vLN.z>.9)N=normalize(N-O2W*vec3(ex,ey,0.)*.6/sc);
    alb*=1.-.82*eg;bl+=eg*.3;alb*=1.-.06*sm;
    // 內框壁：被銅柱擋住
    vec2 aq=abs(vO.xy-vec2(0,CY));float inner=step(aq.x,IW.x+.02)*step(aq.y,IW.y+.02);
    if(inner>.5){float dz=smoothstep(0.,HZ,abs(vO.z));occ=mix(.16,.95,dz*dz);open=occ;}
    // 旋鈕下方的接觸陰影
    for(int i=0;i<6;i++){float d=length(q-vec2((float(i)-2.5)*.93,-5.02));if(vLN.z>.9)occ*=mix(.35,1.,smoothstep(.22,.42,d));}
    if(vLN.z>.9)occ*=mix(.35,1.,smoothstep(.26,.48,length(q-vec2(0,5.13))));
  }else if(uKind==1){ // 髮絲紋銅柱＋木嵌
    float f=step(.0,vLN.z);vec2 q=vL.xy;float facing=smoothstep(.55,.9,abs(vLN.z));
    float sd=f>.5?stad(q,2.16,.205):min(stad(q-vec2(1.265,0),.895,.205),stad(q+vec2(1.265,0),.895,.205));
    float aa=max(fwidth(sd),.004);float in1=(1.-smoothstep(-aa,aa,sd))*facing;wood=in1;
    float groove=exp(-pow(sd/.028,2.))*facing;
    float ang=atan(vL.z,vL.y);
    float br=vn(vec2(q.x*.7+uSeed*9.,ang*64.))*.6+vn(vec2(q.x*2.6,ang*190.+uSeed*31.))*.4;
    float br2=vn(vec2(q.x*.16+uSeed*5.,ang*38.));
    vec3 B=normalize(cross(N,T));N=normalize(N+B*(br-.5)*.11+T*(br2-.5)*.018);
    // 木嵌邊緣的小斜面
    float eps=.012;vec2 g=vec2(0);if(groove>.01){float sx=f>.5?stad(q+vec2(eps,0),2.16,.205):min(stad(q+vec2(eps,0)-vec2(1.265,0),.895,.205),stad(q+vec2(eps,0)+vec2(1.265,0),.895,.205));float sy=f>.5?stad(q+vec2(0,eps),2.16,.205):min(stad(q+vec2(0,eps)-vec2(1.265,0),.895,.205),stad(q+vec2(0,eps)+vec2(1.265,0),.895,.205));g=vec2(sx-sd,sy-sd)/eps;}
    N=normalize(N-(T*g.x+B*g.y*(f>.5?-1.:1.))*groove*.5);
    bl=vec2(.10,.30)+.10*(br-.5);rough=.3;
    alb=mix(alb,alb*vec3(.97,1.,1.02),br2);alb*=1.-.55*groove*(1.-in1*.5);
    // 側面的磁鐵
    float mg=length(vec2(vL.x,vL.z))-.13;float mk=(1.-smoothstep(-.01,.01,mg))*smoothstep(.7,.95,abs(vLN.y))*(1.-uPhoto);alb=mix(alb,vec3(.42,.43,.45),mk);
    vec3 pO=vO;
    occ=1.;vec3 nO=W2O*n0;float side=abs(nO.y);occ=mix(1.,.2,smoothstep(.25,1.,side)*smoothstep(-.1,.5,RA-abs(pO.z)+.15));
    occ*=mix(.55,1.,smoothstep(0.,.55,IW.x-abs(pO.x)));
    // 銅版照片：空白面
    float bk=smoothstep(.6,.92,abs(vLN.y))*uPhoto;
    if(bk>0.){float s=vLN.y>0.?1.:-1.;vec2 pq=vec2(vL.x,uRow-s*vL.z);if(nO.z<0.)pq.x=-pq.x;vec2 puv=vec2(pq.x/${G.iw.toFixed(2)}+.5,(pq.y-CY)/${G.ih.toFixed(2)}+.5);
      float lu=texture(uPic,vec2(puv.x,1.-puv.y)).r;float li=pow(lu,1.15);
      alb=mix(alb,mix(vec3(.030,.020,.016),vec3(.93,.72,.36),smoothstep(.0,.95,li)),bk);bl=mix(bl,vec2(.22,.42),bk);
      add+=bk*vec3(1.,.74,.40)*li*li*mix(1.05,.40,smoothstep(0.,.7,uDay));}
  }else if(uKind==2){ // 旋鈕
    float r=length(vL.xy);float top=step(.9,vLN.z);spin=top;
    float gr=vn(vec2(r*90.,atan(vL.y,vL.x)*1.5+uSeed*7.));N=normalize(N+normalize(cross(N,T))*(gr-.5)*.16*top);
    bl=mix(vec2(.06),vec2(.07,.5),top);rough=.25;
    float ca=cos(uSeed*6.28),sa=sin(uSeed*6.28);vec2 k=mat2(ca,sa,-sa,ca)*vL.xy;
    float tri=max(abs(k.x)*1.9+k.y*.95-.62,-k.y-.08);tri=max(tri,k.y-.66);float m=(1.-smoothstep(-.02,.02,tri))*top*step(.0,1.);
    alb*=1.-.94*m;bl+=m*.3;occ=mix(.4,1.,smoothstep(0.,.6,vL.z));
  }
  vec3 R=reflect(-V,N);float nv=max(dot(N,V),0.);
  vec3 rO=W2O*R;
  if(uKind==1){open=openW(vO,rO);open*=nb(vO,rO,uRow+PT)*nb(vO,rO,uRow-PT);if(uRow>3.)open=max(open,0.);}
  vec3 F=alb+(1.-alb)*pow(1.-nv,5.)*.8;
  vec3 sp;
  if(uKind==1||spin>.5){ // 各向異性：沿刷痕的垂直方向展開
    vec3 B=normalize(cross(N,T));sp=vec3(0);float ws=0.;float spd=uKind==1?.20:.34;
    for(int i=-3;i<=3;i++){float x=float(i)/3.;float w=exp(-x*x*1.6);vec3 n=normalize(N+B*x*spd);sp+=w*env(reflect(-V,n),vec2(bl.x,bl.y*.42));ws+=w;}sp/=ws;
  }else sp=env(R,bl);
  vec3 dark=uBounce*alb;
  vec3 c=mix(dark*.55,sp,open)*F*occ;
  if(wood>0.){
    // 黃花梨：深紅褐、金色細紋、導管孔
    vec2 q=vec2(vL.x*1.05+uSeed*17.+(vL.x>0.?3.7:0.)*step(vLN.z,0.),vL.y*1.2+uSeed*4.);
    float wa=fbm(q*vec2(.7,2.2)+5.)*1.7;float gr=fbm(vec2(q.x*.55+wa*.35,q.y*21.+wa*5.));float fine=vn(vec2(q.x*2.2,q.y*88.+wa*9.));
    float gold=smoothstep(.56,.74,gr);float pore=smoothstep(.83,.95,vn(vec2(q.x*5.5,q.y*120.)));
    vec3 wc=mix(vec3(.040,.0075,.0055),vec3(.150,.034,.016),gr*1.2);wc=mix(wc,vec3(.46,.185,.055),gold*.46);wc*=.74+.52*fine;wc*=1.-.62*pore;
    vec3 irr=(env(normalize(n0+vec3(0,.25,0)),vec2(1.1))*.95+env(normalize(vec3(-.4,.45,.8)),vec2(.8))*.55)*mix(1.,.62,uDay)+uWarm*(.04+.16*uEmb*(1.-uDay));
    vec3 wn=normalize(mix(n0,N,.12));vec3 sr=env(reflect(-V,wn),vec2(.10,.14));float fr=.045+.5*pow(1.-nv,5.);
    vec3 w=wc*irr*occ+sr*fr*open;w*=mix(.5,1.,smoothstep(0.,.07,-(vLN.z>0.?stad(vL.xy,2.16,.205):min(stad(vL.xy-vec2(1.265,0),.895,.205),stad(vL.xy+vec2(1.265,0),.895,.205)))));
    w+=uSunC*uHi*(.16+.95*gold*gold+.30*gr*gr)*(1.-.5*pore);c=mix(c,w,wood);}
  c+=add*occ*(1.-wood);
  // 背後的光從縫隙漏過來，燒在銅柱邊緣
  if(uKind==1){vec3 nO=W2O*n0;float e=smoothstep(.35,1.,abs(nO.y))*smoothstep(.35,-.5,vO.z+.0);float dy=vO.y-uActY;c+=uSunC*uEmb*e*exp(-dy*dy*.22-vO.x*vO.x*.10)*BR*1.5;}
  if(uKind==0&&open<1.){float dy=vO.y-uActY;c+=uSunC*uEmb*.5*exp(-dy*dy*.3)*BR*smoothstep(.3,-.4,vO.z);}
  if(uKind==1)c+=uSunC*uHi*BR*(1.-wood)*(.085+.42*smoothstep(.25,1.,abs((W2O*n0).y)));
  if(uKind==0&&vLN.z>.9&&uLamp>0.){vec2 d=vec2(abs(vO.x)-3.32,vO.y-uNextY);float r=dot(d,d);float rim=smoothstep(.034,.026,r);c*=1.-.82*rim;c+=mix(uSunC*1.1+vec3(.35,.22,.08),vec3(1.1,.16,.05),smoothstep(.45,.75,uDay))*uLamp*(smoothstep(.0155,.008,r)*2.2+(exp(-r*14.)*.55+exp(-r*2.6)*.10)*(1.-rim)*(1.-.7*uDay));}
  c+=uFlash*BR*.20*exp(-pow((vO.y-uActY)*.5,2.));
  c=tone(c);c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)/255.;
  o=vec4(c,1.);
}`, QVS = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`, SKY = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform vec2 uRes;uniform float uT,uStage,uStar,uLine,uScale;uniform vec2 uSun;uniform vec3 uZen,uMid,uHor,uGnd,uGnd2,uSunC;uniform float uSunI,uDisc,uPaper,uEnc;
${NOISE}${TONE}
void main(){
  float asp=uRes.x/uRes.y;vec2 p=vec2((uv.x-.5)*asp,uv.y);vec2 s=vec2((uSun.x-.5)*asp,uSun.y);
  float h=uLine;float y=(uv.y-h)/(1.-h);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.46,y));c=mix(c,uZen,smoothstep(.26,.90,y));
  float ha=fbm(vec2(p.x*1.4+uT*.004,p.y*5.2));c*=1.+(ha-.5)*.10;
  vec2 d=p-s;float r=length(d),re=length(d*vec2(.62,1.));
  float gk=1.-.62*uDisc;c+=uSunC*uSunI*(exp(-re*5.2)*.50+exp(-re*14.)*.75*gk+.030*gk/(re*re*30.+.10));
  c+=uSunC*uDisc*((1.-smoothstep(.0300,.0318,r))*2.2+exp(-max(r-.031,0.)*38.)*.22);
  o=vec4(uEnc>.5?max(c,0.):sqrt(max(c,0.)*.25)+(h21(gl_FragCoord.xy)-.5)/255.,1.);
}`, BLIT = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uBg,uInk;uniform vec2 uRes;uniform float uT,uStar,uLine,uInkA,uInkM,uFade,uPaper;uniform vec3 uZen,uMid,uHor,uGnd,uGnd2;uniform vec4 uTxt;uniform float uDay;uniform vec3 uInkC;uniform vec4 uInkB;uniform vec2 uSun;uniform vec3 uSunC;uniform float uSunI,uEnc;uniform vec3 uSide;
${NOISE}${TONE}
float rf(vec2 p){float s=0.,a=.55,w=1.;for(int i=0;i<5;i++){float n=1.-abs(2.*vn(p)-1.);n*=n;s+=a*n*w;w=clamp(n*1.6,0.,1.);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
vec3 land(vec3 c,float x,float y,float asp){
  vec3 sky=texture(uBg,vec2(uv.x,uLine+.06)).rgb;if(uEnc<.5)sky*=sky*4.;vec3 haze=mix(sky,uHor,.35);
  for(int i=0;i<4;i++){float k=float(i);
    float f=.95+k*.62;float n=mix(rf(vec2(x*f+k*7.31+1.9,k*4.7+.6)),fbm(vec2(x*f*2.1+k*3.3,k*2.9)),.28+.16*k);
    float m0=uLine+.078-k*.044+(n-.42)*(.150-k*.027);float tr=(vn(vec2(x*(58.+k*21.),k))-.5)*.62+(vn(vec2(x*(151.+k*60.),k+3.))-.5)*.5;float m=m0+(.0026+.0012*k)*tr*(.25+1.5*vn(vec2(x*(5.+k),k+8.)));
    float px=1.1/uRes.y;float in1=1.-smoothstep(m-px,m+px,y);if(in1<=0.)continue;float dp=max(m0-y,0.);
    vec3 body=mix(haze,uGnd2,.26+.25*k);if(i==3)body=mix(uGnd2,uGnd,smoothstep(.0,.125,dp));
    float fog=fbm(vec2(x*2.2+uT*(.011+.004*k)+k*5.,y*13.-uT*.004));
    float ms=i<3?smoothstep(.004,.062,dp)*(.50+.62*fog):smoothstep(.09,.0,dp)*smoothstep(.50,.80,fog)*.0;
    body=mix(body,haze*1.03,clamp(ms*(1.-k*.10),0.,.96));
    float sx=(uv.x-uSun.x)*asp;body+=uSunC*uSunI*(.34*exp(-dp*260.)+.10*exp(-dp*34.))*exp(-sx*sx*7.)*(1.-k*.27);
    c=mix(c,body,in1);}
  return c;}
void main(){
  vec3 c=texture(uBg,uv).rgb;if(uEnc<.5)c*=c*4.;
  c=mix(c,uZen,.84*smoothstep(uTxt.w-.23,uTxt.w+.035,uv.y)); // 經文那一角的天色沉一點
  float sq=0.;if(uSide.x>0.){sq=(1.-smoothstep(uSide.x*.62,uSide.x*1.45,min(uv.x,1.-uv.x)))*(uv.x<.5?smoothstep(uSide.y-.18,uSide.y+.03,uv.y):smoothstep(uSide.z-.09,uSide.z+.02,uv.y));c=mix(c,mix(uZen,vec3(1),.26*smoothstep(.7,.85,uDay)),(.80+.14*smoothstep(.2,.5,uDay)*(1.-smoothstep(.65,.85,uDay)))*sq);} // 直式兩側放字的地方
  float asp=uRes.x/uRes.y;
  if(uStar>.002){vec2 g=vec2(uv.x*asp,uv.y)*34.;vec2 i=floor(g),f=fract(g);float a=h21(i);vec2 q=vec2(h21(i+7.),h21(i+13.))*.7+.15;float d=length(f-q);
    float st=step(.80,a)*smoothstep(.055*(.4+a*a*.8),0.,d)*(.55+.45*sin(uT*(.6+a*1.7)+a*40.));st*=smoothstep(uLine+.12,uLine+.42,uv.y)*(1.-smoothstep(.0,.4,sq));c+=st*uStar*vec3(.86,.9,1.)*(a-.72)*3.2;}
  if(uSide.x<=0.&&uInkA>.001){vec2 q=(uv-uInkB.xy)/uInkB.zw;c=mix(c,uZen,.80*smoothstep(-.50,.12,q.y)*(1.-smoothstep(.85,1.75,q.x))*smoothstep(.4,.6,uDay)*min(uInkA*1.25,1.));}
  // 背後的大字：活字印在天色上
  if(uInkA>.001){vec2 q=(uv-uInkB.xy)/uInkB.zw;float k=texture(uInk,vec2(q.x,1.-q.y)).r;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    float n=fbm(q*7.+3.)*.62+vn(q*38.)*.38;float m=smoothstep(uInkM*1.3-.3,uInkM*1.3,1.-n)*0.+smoothstep(n-.12,n+.12,uInkM*1.24-.12);
    vec2 sd=vec2((uv.x-uSun.x)*asp,uv.y-uSun.y);float lit=exp(-length(sd)*3.2);
    c=mix(c,uInkC+uSunC*uSunI*lit*.22,k*m*uInkA);}}
  c=land(c,(uv.x-.5)*asp,uv.y,asp);
  // 文字後面的谷霧：夜裡是暗的、白天是亮的，高度跟著文字走
  float tz=smoothstep(uTxt.x+.075,uTxt.x-.035,uv.y)*smoothstep(uTxt.y+uTxt.z,uTxt.y-uTxt.z*.3,uv.x);c=mix(c,uGnd,tz*mix(.86,.50,smoothstep(.85,1.,uDay)));
  // 信：天光愈來愈亮，亮成一張紙；山還淡淡留著
  if(uPaper>0.){vec3 pp=vec3(.985,.936,.806);float lo=smoothstep(uLine+.16,uLine-.02,uv.y);float k=uPaper*mix(mix(.93,.60,smoothstep(.62,1.02,uv.y)),.74,lo);c=mix(c,pp,k);}
  vec2 v=uv-.5;c*=1.-dot(v,v)*.28*(1.-uPaper*.7);
  c=mix(knee(c*uFade),pow(clamp(c*uFade,0.,1.),vec3(1./2.2)),uPaper);float g=h21(gl_FragCoord.xy+fract(uT*.37)*91.)-.5;c+=g*.018*(1.-c*.4);
  o=vec4(c,1.);
}`, GLARE = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform vec2 uRes,uSun;uniform vec3 uSunC,uSide;uniform float uA,uT,uRayI;uniform sampler2D uRay;
${NOISE}
void main(){float asp=uRes.x/uRes.y;vec2 d=vec2((uv.x-uSun.x)*asp,uv.y-uSun.y);float r=length(d*vec2(.8,1.));float g=exp(-r*7.5)*.55+exp(-r*2.6)*.16;float ry=texture(uRay,uv).r;ry=ry*ry*1.6+ry*.25;float sq=uSide.x>0.?(1.-smoothstep(uSide.x*.62,uSide.x*1.45,min(uv.x,1.-uv.x)))*(uv.x<.5?smoothstep(uSide.y-.18,uSide.y+.03,uv.y):smoothstep(uSide.z-.09,uSide.z+.02,uv.y)):0.;o=vec4(sqrt(uSunC)*(g*uA+ry*uRayI)*(1.-.94*sq)+(h21(gl_FragCoord.xy)-.5)/255.,0.);}`, MASKFS = `#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(0,0,0,1);}`, GLOW = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform vec2 uRes,uSun;void main(){vec2 d=(uv-uSun)*vec2(uRes.x/uRes.y,1.);float r=length(d*vec2(.72,1.));o=vec4(vec3(exp(-r*8.5)),1.);}`, RAYS = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uOcc;uniform vec2 uSun;
void main(){vec2 d=(uSun-uv)*.82/30.,p=uv;float s=0.,w=1.,t=0.;for(int i=0;i<30;i++){s+=texture(uOcc,p).r*w;t+=w;w*=.968;p+=d;}o=vec4(vec3(s/t),1.);}`, DUSTV = `#version 300 es
uniform vec2 uRes,uSun;uniform float uT,uK;out float a;
float h(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){float i=float(gl_VertexID);float sp=.4+h(i+3.);vec2 p=vec2(h(i*1.7+1.)+sin(uT*.11*sp+i)*.03,fract(h(i*2.3+5.)+uT*.0075*sp));
  float asp=uRes.x/uRes.y;float d=length((p-uSun)*vec2(asp,1.));a=exp(-d*3.6)*(.35+.65*sin(uT*.6*sp+i*2.4)*sin(uT*.6*sp+i*2.4))*smoothstep(0.,.12,p.y)*smoothstep(1.,.85,p.y)*uK;
  gl_Position=vec4(p*2.-1.,0.,1.);gl_PointSize=(1.6+6.5*pow(h(i+9.),5.))*uRes.y/844.;a*=mix(1.,.35,step(5.,gl_PointSize*844./uRes.y));}`, DUSTF = `#version 300 es
precision mediump float;in float a;out vec4 o;uniform vec3 uSunC;void main(){float r=length(gl_PointCoord-.5);o=vec4(sqrt(uSunC)*smoothstep(.5,.18,r)*a,0.);}`, Renderer = class {
    constructor(cv2) {
      let gl = cv2.getContext("webgl2", { antialias: !0, alpha: !1, powerPreference: "high-performance", preserveDrawingBuffer: !1 });
      if (!gl) throw new Error("no webgl2");
      this.gl = gl, this.cv = cv2;
      let prog = (v, f) => {
        let p = gl.createProgram();
        for (let [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
          let h = gl.createShader(t);
          gl.shaderSource(h, s), gl.compileShader(h), gl.attachShader(p, h), p["s" + t] = h;
        }
        if (gl.linkProgram(p), !gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(p["s" + gl.FRAGMENT_SHADER]) || "") + (gl.getShaderInfoLog(p["s" + gl.VERTEX_SHADER]) || "") + gl.getProgramInfoLog(p));
        let u = {}, n2 = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n2; i++) {
          let a = gl.getActiveUniform(p, i);
          u[a.name] = [gl.getUniformLocation(p, a.name), a.type];
        }
        return { p, u };
      };
      this.obj = prog(VS, FS), this.sky = prog(QVS, SKY), this.blit = prog(QVS, BLIT), this.glare = prog(QVS, GLARE), this.mask = prog(VS, MASKFS), this.glow = prog(QVS, GLOW), this.rays = prog(QVS, RAYS), this.dust = prog(DUSTV, DUSTF), this.q = [0, 1].map(() => ({ t: gl.createTexture(), f: gl.createFramebuffer() }));
      let mesh = (m) => {
        let va = gl.createVertexArray();
        gl.bindVertexArray(va);
        let b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b), gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
        for (let i = 0; i < 3; i++)
          gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 3, gl.FLOAT, !1, 36, i * 12);
        let e = gl.createBuffer();
        return gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e), gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW), gl.bindVertexArray(null), { va, n: m.i.length };
      };
      this.frame = mesh(frameMesh()), this.bar = mesh(barMesh()), this.knob = mesh(knobMesh()), this.empty = gl.createVertexArray(), this.hf = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")), this.fbT = gl.createTexture(), this.fb = gl.createFramebuffer(), this.bw = 0, this.bh = 0, this.eng = this.tex(engraving()), this.ink = this.blank(), this.pic = this.blank();
    }
    blank() {
      let gl = this.gl, t = gl.createTexture();
      return gl.bindTexture(gl.TEXTURE_2D, t), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])), t;
    }
    tex(src) {
      let gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src), gl.generateMipmap(gl.TEXTURE_2D), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      let a = gl.getExtension("EXT_texture_filter_anisotropic");
      return a && gl.texParameteri(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4), t;
    }
    set(pr, o) {
      let gl = this.gl;
      for (let k in o) {
        let u = pr.u[k];
        if (!u) continue;
        let v = o[k];
        switch (u[1]) {
          case gl.FLOAT:
            gl.uniform1f(u[0], v);
            break;
          case gl.INT:
          case gl.SAMPLER_2D:
            gl.uniform1i(u[0], v);
            break;
          case gl.FLOAT_VEC2:
            gl.uniform2fv(u[0], v);
            break;
          case gl.FLOAT_VEC3:
            gl.uniform3fv(u[0], v);
            break;
          case gl.FLOAT_VEC4:
            gl.uniform4fv(u[0], v);
            break;
          case gl.FLOAT_MAT4:
            gl.uniformMatrix4fv(u[0], !1, v);
        }
      }
    }
    size(w, h) {
      let gl = this.gl;
      (this.cv.width !== w || this.cv.height !== h) && (this.cv.width = w, this.cv.height = h);
      let bw = Math.max(2, Math.round(w * 0.5)), bh = Math.max(2, Math.round(h * 0.5));
      if (bw !== this.bw || bh !== this.bh) {
        this.bw = bw, this.bh = bh, gl.bindTexture(gl.TEXTURE_2D, this.fbT), this.hf ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, bw, bh, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (let [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb), gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fbT, 0), gl.bindFramebuffer(gl.FRAMEBUFFER, null), this.qw = Math.max(2, Math.round(w / 4)), this.qh = Math.max(2, Math.round(h / 4));
        for (let q of this.q) {
          gl.bindTexture(gl.TEXTURE_2D, q.t), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.qw, this.qh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          for (let [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
          gl.bindFramebuffer(gl.FRAMEBUFFER, q.f), gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    }
    // s：一個畫面需要的全部狀態
    draw(s) {
      var _a, _b;
      let gl = this.gl, w = this.cv.width, h = this.cv.height, k = s.pal, asp = w / h, VP = M4.mul(M4.persp(s.fov, asp, 1, 200), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -s.eye[0], -s.eye[1], -s.eye[2], 1])), O = M4.trs(s.pos[0], s.pos[1], s.pos[2], s.rot[0], s.rot[1], s.rot[2], s.scale), L = [s.pos[0] + s.sun[0], s.pos[1] + s.sun[1] * s.scale, s.pos[2] - 7 * s.scale], cw = VP[3] * L[0] + VP[7] * L[1] + VP[11] * L[2] + VP[15], sun = [(VP[0] * L[0] + VP[4] * L[1] + VP[8] * L[2] + VP[12]) / cw * 0.5 + 0.5, (VP[1] * L[0] + VP[5] * L[1] + VP[9] * L[2] + VP[13]) / cw * 0.5 + 0.5];
      this.sunUV = sun, this.VP = VP, this.O = O;
      let common = { uT: s.t, uZen: k.zen, uMid: k.mid, uHor: k.hor, uGnd: k.gnd, uGnd2: k.gnd2, uSunC: k.sun, uSunI: k.sunI, uStar: k.star, uLine: s.line, uSun: sun, uDisc: k.disc, uPaper: s.paper || 0, uEnc: this.hf ? 1 : 0, uDay: k.day };
      if (gl.disable(gl.DEPTH_TEST), gl.disable(gl.CULL_FACE), gl.disable(gl.BLEND), gl.bindVertexArray(this.empty), gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb), gl.viewport(0, 0, this.bw, this.bh), gl.useProgram(this.sky.p), this.set(this.sky, { ...common, uRes: [this.bw, this.bh] }), gl.drawArrays(gl.TRIANGLES, 0, 3), gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, w, h), gl.useProgram(this.blit.p), gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, this.fbT), gl.activeTexture(gl.TEXTURE1), gl.bindTexture(gl.TEXTURE_2D, this.ink), this.set(this.blit, { ...common, uBg: 0, uInk: 1, uRes: [w, h], uInkA: s.inkA, uInkM: s.inkM, uInkC: k.ink, uInkB: s.inkB, uFade: s.fade, uTxt: s.txt, uSide: s.side || [0, 0, 0] }), gl.drawArrays(gl.TRIANGLES, 0, 3), s.objA > 1e-3) {
        gl.clear(gl.DEPTH_BUFFER_BIT), gl.enable(gl.DEPTH_TEST), gl.enable(gl.CULL_FACE), gl.useProgram(this.obj.p), gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, this.eng), gl.activeTexture(gl.TEXTURE1), gl.bindTexture(gl.TEXTURE_2D, this.pic);
        let sd = [s.sun[0] * 0.1, (s.sun[1] - 0) * 0.075 + 0.02, -1], l = Math.hypot(...sd), ob = { uVP: VP, uObj: O, uEye: s.eye, uT: s.t, uZen: k.zen, uMid: k.mid, uHor: k.hor, uGnd: k.gnd, uSunC: k.sun, uSunI: k.sunI, uSunD: sd.map((v) => v / l), uKeyC: k.key, uKeyI: k.keyI, uFilC: k.fil, uDay: k.day, uBounce: k.bounce, uWarm: k.sun, uEng: 0, uPic: 1, uEmb: k.emb, uActY: s.sun[1], uFlash: s.flash || 0, uNextY: rowY(Math.max(s.next, 0)), uLamp: s.next < 0 ? 0 : s.lamp || 0 }, I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
        this.set(this.obj, { ...ob, uKind: 0, uLoc: I, uSeed: 0 }), gl.bindVertexArray(this.frame.va), gl.drawElements(gl.TRIANGLES, this.frame.n, gl.UNSIGNED_SHORT, 0), gl.bindVertexArray(this.bar.va);
        for (let i = 0; i < 6; i++)
          this.set(this.obj, { uKind: 1, uLoc: M4.rotX(rowY(i), s.ang[i]), uSeed: 0.37 + i * 0.618, uRow: rowY(i), uPhoto: s.photo[i], uHi: i === s.next ? s.hi : 0 }), gl.drawElements(gl.TRIANGLES, this.bar.n, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(this.knob.va);
        let kn = (x, y, r2, hh, sd2) => {
          this.set(this.obj, { uKind: 2, uLoc: new Float32Array([r2, 0, 0, 0, 0, r2, 0, 0, 0, 0, hh, 0, x, y, G.T / 2 - 0.02, 1]), uSeed: sd2 }), gl.drawElements(gl.TRIANGLES, this.knob.n, gl.UNSIGNED_SHORT, 0);
        };
        kn(0, 5.13, 0.27, 0.12, s.dial);
        for (let i = 0; i < 6; i++) kn((i - 2.5) * 0.93, -5.02, 0.245, 0.11, s.knob[i]);
        gl.disable(gl.DEPTH_TEST), gl.disable(gl.CULL_FACE);
      }
      gl.viewport(0, 0, this.qw, this.qh), gl.bindVertexArray(this.empty), gl.bindFramebuffer(gl.FRAMEBUFFER, this.q[0].f), gl.useProgram(this.glow.p), this.set(this.glow, { uRes: [w, h], uSun: sun }), gl.drawArrays(gl.TRIANGLES, 0, 3), gl.useProgram(this.mask.p);
      let I0 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      this.set(this.mask, { uVP: VP, uObj: O, uLoc: I0 }), gl.bindVertexArray(this.frame.va), gl.drawElements(gl.TRIANGLES, this.frame.n, gl.UNSIGNED_SHORT, 0), gl.bindVertexArray(this.bar.va);
      for (let i = 0; i < 6; i++)
        this.set(this.mask, { uLoc: M4.rotX(rowY(i), s.ang[i]) }), gl.drawElements(gl.TRIANGLES, this.bar.n, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(this.empty), gl.bindFramebuffer(gl.FRAMEBUFFER, this.q[1].f), gl.useProgram(this.rays.p), gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, this.q[0].t), this.set(this.rays, { uOcc: 0, uSun: sun }), gl.drawArrays(gl.TRIANGLES, 0, 3), gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, w, h), gl.bindTexture(gl.TEXTURE_2D, this.q[1].t), gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE), gl.bindVertexArray(this.empty), gl.useProgram(this.glare.p), this.set(this.glare, { uRes: [w, h], uSun: sun, uSide: s.side || [0, 0, 0], uSunC: k.sun, uA: k.glare * ((_a = s.glareK) != null ? _a : 1) * s.fade, uT: s.t, uRay: 0, uRayI: k.ray * ((_b = s.glareK) != null ? _b : 1) * s.fade }), gl.drawArrays(gl.TRIANGLES, 0, 3), s.dust > 0 && (gl.useProgram(this.dust.p), this.set(this.dust, { uRes: [w, h], uSun: sun, uT: s.t, uK: s.dust * s.fade, uSunC: k.sun }), gl.drawArrays(gl.POINTS, 0, 46)), gl.disable(gl.BLEND);
    }
    project(p) {
      let m = M4.mul(this.VP, this.O), x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      return [x / w * 0.5 + 0.5, 1 - (y / w * 0.5 + 0.5)];
    }
  };
  function engraving() {
    let H2 = Math.round(1024 * G.H / G.W), c = document.createElement("canvas");
    c.width = 1024, c.height = H2;
    let x = c.getContext("2d");
    x.fillStyle = "#000", x.fillRect(0, 0, 1024, H2);
    let S2 = 1024 / G.W, X = (v) => (v / G.W + 0.5) * 1024, Y = (v) => (0.5 - v / G.H) * H2, TY = 5.13, BY = -5.02;
    x.translate(0, H2), x.scale(1, -1), x.strokeStyle = x.fillStyle = "#f00", x.lineWidth = 0.022 * S2, x.textAlign = "center", x.textBaseline = "middle", x.font = `${(0.185 * S2).toFixed(1)}px Georgia,"Times New Roman",serif`;
    for (let r2 of [0.335, 0.535])
      x.beginPath(), x.arc(X(0), Y(TY), r2 * S2, 0, 7), x.stroke();
    for (let i = 0; i < 6; i++) {
      let a = (240 - 60 * i) * Math.PI / 180, b = a - Math.PI / 6;
      x.save(), x.translate(X(Math.cos(a) * 0.436), Y(TY + Math.sin(a) * 0.436)), x.rotate(Math.PI / 2 - a), x.fillText(i + 1, 0, 0.012 * S2), x.restore(), x.beginPath(), x.moveTo(X(Math.cos(b) * 0.375), Y(TY + Math.sin(b) * 0.375)), x.lineTo(X(Math.cos(b) * 0.495), Y(TY + Math.sin(b) * 0.495)), x.stroke();
    }
    x.lineWidth = 0.034 * S2;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      let a = j * Math.PI / 3 + Math.PI / 6, cx = (i - 2.5) * 0.93;
      x.beginPath(), x.moveTo(X(cx + Math.cos(a) * 0.315), Y(BY + Math.sin(a) * 0.315)), x.lineTo(X(cx + Math.cos(a) * 0.4), Y(BY + Math.sin(a) * 0.4)), x.stroke();
    }
    x.globalCompositeOperation = "lighter", x.fillStyle = "#0f0", x.beginPath(), x.arc(X(0), Y(TY), 0.1 * S2, 0, 7), x.fill();
    for (let i = 0; i < 6; i++)
      x.beginPath(), x.arc(X((i - 2.5) * 0.93), Y(BY), 0.085 * S2, 0, 7), x.fill();
    return c;
  }

  // palette.js
  var H = (h) => {
    let n2 = parseInt(h.slice(1), 16);
    return [n2 >> 16, n2 >> 8 & 255, n2 & 255].map((v) => (v /= 255, v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  }, K = [
    { zen: "#0a0921", mid: "#17133e", hor: "#33266a", gnd: "#080719", gnd2: "#120f31", sun: "#ff7c34", ink: "#8f86d2", key: "#b3b6ff", fil: "#4a4a9c", bounce: "#2a1a20", sunI: 0.46, star: 1, disc: 0, keyI: 1.1, day: 0, emb: 1.3, glare: 0.22, ray: 0.5 },
    { zen: "#0b0c2b", mid: "#1d1a50", hor: "#463381", gnd: "#090820", gnd2: "#161239", sun: "#ff8438", ink: "#9a90da", key: "#b4b8ff", fil: "#50509f", bounce: "#2d1d22", sunI: 0.5, star: 1, disc: 0, keyI: 1.15, day: 0.04, emb: 1.25, glare: 0.22, ray: 0.52 },
    { zen: "#0f1542", mid: "#2d2b72", hor: "#6e4c9a", gnd: "#0d0b29", gnd2: "#231b4e", sun: "#ff8f4a", ink: "#b3a6e6", key: "#bcbcff", fil: "#6059a3", bounce: "#36242c", sunI: 0.68, star: 0.85, disc: 0, keyI: 1.3, day: 0.12, emb: 1.3, glare: 0.26, ray: 0.66 },
    { zen: "#1a2a68", mid: "#5a5498", hor: "#cf7d90", gnd: "#140f2e", gnd2: "#3d2957", sun: "#ff9a5a", ink: "#e3c6de", key: "#d3c6ff", fil: "#9c80aa", bounce: "#4b3036", sunI: 0.86, star: 0.35, disc: 0, keyI: 1.6, day: 0.3, emb: 1.3, glare: 0.3, ray: 0.8 },
    { zen: "#2f5398", mid: "#c08fab", hor: "#ffb07c", gnd: "#24142e", gnd2: "#5f3150", sun: "#ffb46e", ink: "#ffe9dc", key: "#ffe3cf", fil: "#dba5a2", bounce: "#704a3a", sunI: 1.1, star: 0, disc: 1, keyI: 2.1, day: 0.6, emb: 1.35, glare: 0.34, ray: 0.95 },
    { zen: "#4f93cf", mid: "#cfd0cb", hor: "#ffdc9c", gnd: "#f6e3c4", gnd2: "#b98f92", sun: "#ffd088", ink: "#fff8ec", key: "#ffefd6", fil: "#f2d2a4", bounce: "#96683a", sunI: 0.95, star: 0, disc: 1, keyI: 2.45, day: 0.85, emb: 1.2, glare: 0.22, ray: 0.42 },
    { zen: "#3f9bd8", mid: "#a3d6ea", hor: "#fff0c8", gnd: "#f8f3e2", gnd2: "#6ea3aa", sun: "#fff0c4", ink: "#ffffff", key: "#fff4df", fil: "#f0deb8", bounce: "#a67c3c", sunI: 0.74, star: 0, disc: 1, keyI: 2.55, day: 1, emb: 0.95, glare: 0.09, ray: 0.1 }
  ].map((k) => {
    let o = {};
    for (let p in k) o[p] = typeof k[p] == "string" ? H(k[p]) : k[p];
    return o;
  }), toLab = (c) => {
    let l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]), m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]), s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }, toRgb = (L) => {
    let l = (L[0] + 0.3963377774 * L[1] + 0.2158037573 * L[2]) ** 3, m = (L[0] - 0.1055613458 * L[1] - 0.0638541728 * L[2]) ** 3, s = (L[0] - 0.0894841775 * L[1] - 1.291485548 * L[2]) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.max(v, 0));
  }, LAB = K.map((k) => {
    let o = {};
    for (let p in k) Array.isArray(k[p]) && (o[p] = toLab(k[p]));
    return o;
  });
  function paletteAt(T) {
    T = Math.min(Math.max(T, 0), K.length - 1);
    let i = Math.min(Math.floor(T), K.length - 2), f = T - i, a = K[i], b = K[i + 1], o = {};
    for (let p in a)
      if (Array.isArray(a[p])) {
        let A = LAB[i][p], B2 = LAB[i + 1][p];
        o[p] = toRgb(A.map((v, j) => v + (B2[j] - v) * f));
      } else o[p] = a[p] + (b[p] - a[p]) * f;
    return o;
  }

  // copy.js
  var COPY = {
    title: "六位時成",
    order: [3, 2, 1, 4, 6, 5],
    intro: { gua: "坤", say: "Alice，天還沒亮。", sub: "先排成坤卦。哪一根亮，就轉哪一根，一路都是吉卦。", cta: "轉第三爻", text: ["元亨", "安貞吉"] },
    steps: [
      { gua: "謙", say: "第一道光，是單身的我。", sub: "2012年，剛到您底下做事。", cta: "轉第二爻", text: ["天道下濟", "而光明"] },
      { gua: "升", say: "第二道光，是我太太。", sub: "結婚那天，您來了。", cta: "轉初爻", text: ["元亨", "用見大人"] },
      { gua: "泰", say: "第三道光，是老大。", sub: "還抱在手上，就帶去給您看。", cta: "轉第四爻", text: ["小往大來", "吉，亨"] },
      { gua: "大壯", say: "第四道光，是老二。", sub: "也帶去給您看了。", cta: "轉上爻", text: ["正大而天地", "之情可見矣"] },
      { gua: "大有", say: "第五道光，是老三。", sub: "一家五口，您都見過。", cta: "轉第五爻", text: ["自天祐之", "吉无不利"] },
      { gua: "乾", say: "第六道光，是您。", sub: "天亮了。", cta: "翻到背面", text: ["大明終始", "六位時成"] }
    ],
    back: { gua: "坤", say: "敬以直內，義以方外。", sub: "讀到這八個字，我想到的就是您。", cta: "打開信", text: ["積善之家", "必有餘慶"] },
    letter: {
      to: "Alice：",
      body: [
        "想說的話都寫在卡片上了，這裡補幾句。",
        "您常要我多問、多了解，去看整個 Full Picture。剛才那六根也一樣，全轉過來，才看得到整張。",
        "卡片上那句「言有物，而行有恆」出自家人卦。您看著我從一個人變成一家五口，這句送您剛剛好。",
        "我一直把您當老師。老師出了這麼多年功課，這次換我們出。"
      ],
      date: "丙午年冬至第七日",
      from: "Ernie 敬上",
      // 2026/12/28：冬至 12/22 算第一日
      ps: "又及：這個主意是 Teresa 想的，我負責動手。",
      cta: "看作業",
      more: "往右滑，後面還有"
    },
    // 作業單：六根銅柱由上到下。1＝實線，0＝斷線；只有「構想」是實線，由下往上讀剛好是「復」
    work: {
      gua: "復",
      say: "這次換我們出作業。",
      sub: "易經、五行、中醫，原本都想做。怕做得太好，您退休會無聊，只先放了節氣，剩下的等您繳。",
      cta: "看看交給誰",
      text: ["反復其道", "七日來復"],
      rows: [["易經", "留給您", 0], ["五行", "留給您", 0], ["中醫", "留給您", 0], ["期限", "不用趕", 0], ["交給", "我們", 0], ["構想", "Teresa", 1]],
      tap: ["轉完，還是您的作業", "轉完，還是您的作業", "轉完，還是您的作業", "慢慢來", "寫好了，拿給我們看", "主意是 Teresa 想的"]
    },
    // 最後一頁：六根銅柱翻成六條照片，縫隙合起來才是一整張
    full: {
      gua: "",
      say: `這是我們的
Full Picture。`,
      sub: "退休快樂。作業寫好了，拿給我們看。",
      cta: "再轉一次",
      tip: "點照片，換另一張",
      shots: [["p7.webp", "五個人在辦公室勾著肩的合照"], ["p8.webp", "七個人圍在木桌前的合照，有人比耶，有人比愛心"]]
    },
    alm: { note: "飲食只是一般提醒，身體狀況聽醫師的" },
    ui: { wrong: "先轉發亮的這一根", drag: "往上推" }
  };

  // audio.js
  var Sound = class {
    constructor() {
      this.on = !0, this.ctx = null;
    }
    start() {
      if (this.on) {
        if (this.ctx) {
          this.ctx.state !== "running" && this.ctx.resume().catch(() => {
          });
          return;
        }
        try {
          let C2 = window.AudioContext || window.webkitAudioContext, c = this.ctx = new C2();
          this.out = c.createGain(), this.out.gain.value = 0.9;
          let cp = c.createDynamicsCompressor();
          cp.threshold.value = -16, cp.ratio.value = 3, this.out.connect(cp).connect(c.destination);
          let n2 = c.sampleRate * 3.2 | 0, b = c.createBuffer(2, n2, c.sampleRate);
          for (let k = 0; k < 2; k++) {
            let d = b.getChannelData(k), l = 0;
            for (let i = 0; i < n2; i++) {
              let t = i / n2;
              l += (Math.random() * 2 - 1 - l) * (0.55 - 0.42 * t), d[i] = l * Math.pow(1 - t, 3.2);
            }
          }
          this.rev = c.createConvolver(), this.rev.buffer = b;
          let rg = c.createGain();
          rg.gain.value = 0.42, this.rev.connect(rg).connect(this.out);
          let nb = c.createBuffer(1, c.sampleRate * 0.2 | 0, c.sampleRate), nd = nb.getChannelData(0);
          for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
          this.nb = nb, this.pad = c.createGain(), this.pad.gain.value = 0, this.lp = c.createBiquadFilter(), this.lp.type = "lowpass", this.lp.frequency.value = 220, this.pad.connect(this.lp), this.lp.connect(this.out), this.lp.connect(this.rev), [[98, 0.5], [146.83, 0.34], [196.4, 0.26], [293.2, 0.12]].forEach(([f, g], i) => {
            let o = c.createOscillator();
            o.type = i > 2 ? "triangle" : "sine", o.frequency.value = f;
            let a = c.createGain();
            a.gain.value = g;
            let l = c.createOscillator();
            l.frequency.value = 0.05 + i * 0.023;
            let lg = c.createGain();
            lg.gain.value = g * 0.4, l.connect(lg).connect(a.gain), l.start(), o.connect(a).connect(this.pad), o.start();
          }), this.pad.gain.setTargetAtTime(0.055, c.currentTime, 2.5), c.resume && c.resume().catch(() => {
          });
        } catch {
          this.ctx = null;
        }
      }
    }
    toggle() {
      return this.on = !this.on, this.on && this.start(), this.ctx && this.out.gain.setTargetAtTime(this.on ? 0.9 : 0, this.ctx.currentTime, 0.08), this.on;
    }
    // 切到背景就安靜，回來再接著響
    hide(h) {
      this.ctx && (h ? this.ctx.suspend().catch(() => {
      }) : this.on && this.ctx.resume().catch(() => {
      }));
    }
    tick(v = 0.5) {
      let c = this.ctx;
      if (!c || !this.on) return;
      let t = c.currentTime, s = c.createBufferSource();
      s.buffer = this.nb;
      let f = c.createBiquadFilter();
      f.type = "bandpass", f.frequency.value = 3400 + Math.random() * 700, f.Q.value = 2.2;
      let g = c.createGain();
      g.gain.setValueAtTime(0.22 * v, t), g.gain.exponentialRampToValueAtTime(8e-4, t + 0.045), s.connect(f).connect(g).connect(this.out), s.start(t, Math.random() * 0.1, 0.06);
    }
    click() {
      let c = this.ctx;
      if (!c || !this.on) return;
      let t = c.currentTime;
      this.tick(1.5), [[1870, 0.06, 0.05], [2960, 0.035, 0.035], [620, 0.09, 0.07]].forEach(([f, a, d]) => {
        let o = c.createOscillator();
        o.frequency.value = f;
        let g = c.createGain();
        g.gain.setValueAtTime(a, t), g.gain.exponentialRampToValueAtTime(5e-4, t + d), o.connect(g).connect(this.out), o.start(t), o.stop(t + d + 0.02);
      });
      try {
        navigator.vibrate && navigator.vibrate(12);
      } catch {
      }
    }
    // 宮商角徵羽，第六根回到高八度的宮
    bowl(i, v = 1) {
      let c = this.ctx;
      if (!c || !this.on) return;
      let t = c.currentTime + 0.03, f = [196, 220, 246.94, 293.66, 329.63, 392, 196][i];
      [[1, 0.17, 5.2], [2.005, 0.07, 3.6], [2.76, 0.052, 2.6], [5.4, 0.018, 1.3], [8.9, 8e-3, 0.7]].forEach(([r2, a, d]) => {
        let o = c.createOscillator();
        o.frequency.value = f * r2;
        let g = c.createGain();
        g.gain.setValueAtTime(0, t), g.gain.linearRampToValueAtTime(a * v, t + 0.012), g.gain.exponentialRampToValueAtTime(4e-4, t + d), o.connect(g), g.connect(this.out), g.connect(this.rev), o.start(t), o.stop(t + d + 0.05);
      }), this.lp && this.lp.frequency.setTargetAtTime(220 + i * 150, t, 1.2);
    }
    sweep() {
      let c = this.ctx;
      if (!c || !this.on) return;
      let t = c.currentTime, s = c.createBufferSource();
      s.buffer = this.nb, s.loop = !0;
      let f = c.createBiquadFilter();
      f.type = "bandpass", f.Q.value = 1.1, f.frequency.setValueAtTime(500, t), f.frequency.exponentialRampToValueAtTime(2600, t + 0.7), f.frequency.exponentialRampToValueAtTime(700, t + 1.5);
      let g = c.createGain();
      g.gain.setValueAtTime(0, t), g.gain.linearRampToValueAtTime(0.035, t + 0.6), g.gain.linearRampToValueAtTime(0, t + 1.55), s.connect(f).connect(g), g.connect(this.out), g.connect(this.rev), s.start(t), s.stop(t + 1.6);
    }
  };

  // almanac.js
  var B = [5, 19, 3, 18, 5, 20, 4, 19, 5, 20, 5, 20, 6, 22, 7, 22, 7, 22, 7, 22, 6, 21, 6, 21], D = "011000110101110101111111011111111111111111111111111100000001000000111100010000010101100101111110011000110101110101111111011111111111111111111111111100000001000000111100010000010101100101111110011000110101110101111111011111110111110111111111111100000001000000111100010000010101100101111110011000110101110101111111011111110111110111111111111100000001000000111100010000010001100100111110011000010101110101111111011111110111110111111111111100000001000000011100010000000001100100111110011000010101100101111111011111110111110111111111111100000000000000011000000000000001000000111110010000010101100101111111011100110111110101111111011100000000000000011000000000000001000000111110010000010101100101111111011100110101110101111111011100000000000000011000000000000001000000111100010000010101100101111110011100110101110101111111011100000000000000000000", TERMS = [
    ["小寒", "蘿蔔、菠菜、茼蒿，煮熱吃", "火鍋湯鹹，別整碗喝", "進補歸進補，青菜要夠"],
    ["大寒", "白菜、芥菜、蘿蔔正當季", "燥熱的補品，適可而止", "尾牙年菜多，先吃青菜"],
    ["立春", "菠菜、韭菜、洋蔥，嚐春味", "太酸、太油的，先少一點", "年糕難消化，一次一小片"],
    ["雨水", "紅棗、山藥、蓮子煮粥", "冰的、甜的，先放一邊", "元宵和湯圓，一小碗就好"],
    ["驚蟄", "青江菜、花椰菜、胡蘿蔔", "炸的、辣的，淺嚐就好", "早晚溫差大，水喝溫的"],
    ["春分", "菠菜、豌豆，正嫩的時候", "辛辣、油炸、燒烤", "青菜換著顏色吃"],
    ["清明", "潤餅多包菜，少放糖粉", "太補、太辣，容易上火", "桂竹筍、蘆筍上市了"],
    ["穀雨", "山藥、紅豆、牛蒡，煮湯喝", "生冷、甜膩，濕天難消化", "天氣轉熱，飯菜別久放"],
    ["立夏", "絲瓜、苦瓜、莧菜正當季", "冰品解饞就好，別貪多", "綠豆湯，糖放一半"],
    ["小滿", "綠豆、絲瓜，吃清淡一點", "又油又鹹，悶熱天更膩", "不等口渴，就先喝水"],
    ["芒種", "綠竹筍、絲瓜、鳳梨", "粽子一餐一顆，配青菜", "飯菜別久放，天熱易壞"],
    ["夏至", "番茄、空心菜、蓮子", "冰的、生冷的，少一點", "流汗多，水一口一口補"],
    ["小暑", "蓮藕、地瓜、糙米飯", "手搖飲，換成白開水", "出門帶水，渴了才喝太晚"],
    ["大暑", "冬瓜、絲瓜、綠豆，消消暑", "冰水別猛灌，喝常溫的", "吃不完的，快點進冰箱"],
    ["立秋", "水梨、蓮藕、筊白筍", "燒烤、辣的，少一點", "龍眼很甜，一次一小把"],
    ["處暑", "芋頭、山藥、芝麻", "辛辣、煎炸，秋天更燥", "秋老虎還在，水照樣喝"],
    ["白露", "秋葵、海帶、水梨", "生冷瓜果，早晚涼了", "有吃藥的，文旦先問藥師"],
    ["秋分", "水梨、百合、白木耳燉湯", "月餅切小塊，分著吃", "有吃藥的，柚子先問藥師"],
    ["寒露", "菱角、芝麻、柿子", "太燥、太辣，喉嚨會乾", "柿子別空腹吃"],
    ["霜降", "黃豆、百合、柿子", "大補還早，平平地吃", "早晚涼了，水喝溫的"],
    ["立冬", "栗子、紅棗、紫米", "補冬的湯，一碗就好", "薑母鴨旁邊，配盤青菜"],
    ["小雪", "芝麻、栗子、地瓜", "火鍋料，換成豆腐青菜", "補湯有酒，喝了別開車"],
    ["大雪", "薑和蒜入菜，暖暖身子", "火鍋湯鹹，喝幾口就好", "白菜、蘿蔔、茼蒿正當季"],
    ["冬至", "桂圓、紅豆、薑湯，暖胃", "湯圓難消化，淺嚐就好", "包餡大湯圓，四顆抵一碗飯"]
  ], KEY = ["宜", "少", "記"], C = "〇一二三四五六七八九十".split(""), cn = (n2) => n2 <= 10 ? C[n2] : n2 < 20 ? "十" + C[n2 - 10] : C[n2 / 10 | 0] + "十" + (n2 % 10 ? C[n2 % 10] : "");
  function start(y, k) {
    let z = y;
    for (; z > 2060; ) z -= 4;
    for (; z < 2026; ) z += 4;
    return Date.UTC(y, k >> 1, B[k] + +D[(z - 2026) * 24 + k]) / 864e5;
  }
  function today(d = /* @__PURE__ */ new Date()) {
    let y = d.getFullYear(), m = d.getMonth(), t = Date.UTC(y, m, d.getDate()) / 864e5, k = m * 2 + 1, yy = y, s = start(yy, k);
    for (; s > t; )
      --k < 0 && (k = 23, yy--), s = start(yy, k);
    let nth = t - s + 1, [name, ...tips] = TERMS[k];
    return { k, name, nth, vdate: cn(m + 1) + "月" + cn(d.getDate()) + "日", date: m + 1 + "月" + d.getDate() + "日", term: name + (nth === 1 ? "" : "第" + cn(nth) + "日"), tips: tips.map((v, i) => [KEY[i], v]) };
  }

  // main.js
  var $ = (id) => document.getElementById(id), app = $("app"), cv = $("gl"), PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => (x = clamp((x - a) / (b - a), 0, 1), x * x * (3 - 2 * x)), rm = matchMedia("(prefers-reduced-motion:reduce)"), snd = new Sound(), S = COPY.steps, ORD = COPY.order.map((v) => v - 1), POS = ORD.map((_, i) => ORD.indexOf(i)), Spring = class {
    constructor(v, k, z) {
      this.v = this.t = v, this.k = k, this.z = z, this.w = 0;
    }
    step(dt) {
      if (rm.matches) {
        this.v = this.t, this.w = 0;
        return;
      }
      let n2 = Math.max(1, Math.ceil(dt / 8e-3)), h = dt / n2;
      for (let i = 0; i < n2; i++)
        this.w += ((this.t - this.v) * this.k - this.w * 2 * Math.sqrt(this.k) * this.z) * h, this.v += this.w * h;
    }
    get still() {
      return Math.abs(this.t - this.v) < 6e-4 && Math.abs(this.w) < 2e-3;
    }
    jump(v) {
      this.v = this.t = v, this.w = 0;
    }
  }, line = Array.from({ length: 6 }, () => new Spring(0, 230, 0.66)), pic = Array.from({ length: 6 }, () => new Spring(0, 62, 0.82)), spin = Array.from({ length: 6 }, () => new Spring(0, 120, 0.72)), slat = Array.from({ length: 6 }, () => new Spring(0, 78, 0.74)), gap = new Spring(1, 64, 0.92), flip = new Spring(0, 15, 0.9), page = new Spring(0, 13, 1), yaw = new Spring(-0.27, 26, 1), pitch = new Spring(0, 26, 1), zoom = new Spring(1, 30, 1), px = new Spring(0, 40, 1), py = new Spring(0, 40, 1), rise = new Spring(0, 9, 1), intro = new Spring(1, 3.4, 1), oS = new Spring(1, 34, 1), oY = new Spring(0.458, 34, 1), tY = new Spring(0.28, 30, 1), n = 0, phase = "lines", view = -1, busy = 0, flash = 0, now = 0;
  var r = null, W = 0, Hh = 0, Lw, dprK = 1, fade = 0, inkK = 1, wall = 0, rest = 0, dest = 0, shot = 0, FH = 0, FR = 0, solid = (i) => COPY.work.rows[5 - i][2] ? 1 : 0, ink = { ch: "", next: COPY.intro.gua, m: 0 }, photos = [], BD = Math.min(window.devicePixelRatio || 1, 2.5), FOV = 22 * PI / 180, D2 = 60, WH = 2 * D2 * Math.tan(FOV / 2);
  function layout() {
    W = app.clientWidth, Hh = app.clientHeight;
    let tall = W / Hh < 0.86;
    app.classList.toggle("tall", tall), app.classList.toggle("wide", !tall), app.style.setProperty("--u", W / 100 + "px"), app.style.setProperty("--h", Hh / 100 + "px");
    let dpr = BD * dprK, ratio = G.H / G.W, w, cx, cy, ln, ib, st = $("app").style, fA = clamp(W * 0.046, 17, 19) * 2.92, fT = clamp(W * 0.052, 19, 22) * 2.92, ib2, sun = [9.6, 4.75], side = [0, 0, 0];
    if (tall) {
      w = Math.min(W * 0.7, Hh * 0.49 / ratio, W - 152), cx = 0.5, cy = 0.465, ln = 0.275;
      let m = (W - w) / 2, top = Hh * 0.215, a = 12, s = Math.min(W - 156, top - a - 8, 176), w2 = Math.min(W - 160, s * 1.8), h2 = w2 / 2, u = w / G.W;
      ib = [(W - s) / 2 / W, 1 - (a + s) / Hh, s / W, s / Hh], ib2 = [(W - w2) / 2 / W, 1 - (a + (s + h2) / 2) / Hh, w2 / W, h2 / Hh], st.setProperty("--ma", Math.max(9, (m - fA) * 0.5) + "px"), st.setProperty("--mt", Math.max(9, (m - fT) * 0.5) + "px"), sun = [(W / 2 - m * 0.5) / u, (cy * Hh - Math.max(190, Hh * 0.3)) / u], side = [m / W, 1 - (26 + fA * 0.5 / 1.46 * 1.12 * 13.6) / Hh, 1 - (22 + clamp(W * 0.052, 19, 22) * 1.12 * 6.2) / Hh];
    } else {
      let low = Hh < 500;
      w = Math.min(Hh * (low ? 0.8 : 0.74) / ratio, W * 0.36), cx = low ? 0.5 : W > 1e3 ? 0.565 : 0.6, cy = 0.475, ln = 0.285;
      let s = low ? Hh * 0.42 : Math.min(Hh * 0.4, W * 0.28), y = low ? 0 : Math.max(Hh * 0.085, 112);
      ib = low ? [(cx * W + w / 2 + W * 0.035) / W, 0.5 - s / 2 / Hh - 0.06, s / W, s / Hh] : [Math.max(W * 0.052, 26) / W, 1 - (y + s) / Hh, s / W, s / Hh];
      let w2 = Hh < 500 ? Hh * 0.5 : Math.min(W * 0.31, s * 1.7), h2 = w2 / 2;
      ib2 = [ib[0], ib[1] + (ib[3] - h2 / Hh) / 2, w2 / W, h2 / Hh];
    }
    Lw = {
      tall,
      w,
      cx,
      cy,
      ln,
      ib,
      ib2,
      sun,
      side,
      s: w / Hh * WH / G.W,
      top: Hh * 0.215,
      // 信的版面：直式時物件縮成一枚紙鎮壓在右下角；橫式時立在左邊
      ls: (tall ? Math.min(Hh * 0.112, 92) / ratio : Math.min(Hh * 0.56 / ratio, W * 0.23)) / Hh * WH / G.W,
      lx: tall ? 1 - (Math.max(26, W * 0.066) + Math.min(Hh * 0.112, 92) / ratio / 2) / W : 0.235,
      ly: tall ? 1 - (Math.max(20, Hh * 0.03) + Math.min(Hh * 0.112, 92) / 2) / Hh : 0.455
    }, Lw.F = Lw;
    let sw = tall ? "none" : Math.round(cx * W - w / 2 - Math.max(W * 0.052, 26) - W * 0.028) + "px";
    app.style.setProperty("--sw", sw), r && r.size(Math.round(W * dpr), Math.round(Hh * dpr)), fit(), place(!0);
  }
  var noInk = () => Lw.tall && phase === "work" && Hh < 600;
  function place(now2) {
    if (!Lw) return;
    let l = Lw;
    if (l.tall) {
      let hb = l.w * G.H / G.W, b = $("say").offsetTop - Hh * 0.018, top = noInk() ? 16 : l.top, h = Math.max(Math.min(hb, b - top), Hh * 0.3);
      oS.t = h / hb, oY.t = Math.min(l.cy * Hh, b - h / 2) / Hh;
    } else
      oS.t = 1, oY.t = l.cy;
    tY.t = 1 - $("say").offsetTop / Hh, phase === "full" && placeFull(), now2 && (oS.jump(oS.t), oY.jump(oY.t), tY.jump(tY.t));
  }
  function placeFull() {
    let l = Lw, s = $("say"), b = s.offsetTop, e = $("full"), ah = $("alm").offsetTop + $("alm").offsetHeight + Math.max(10, Hh * 0.018), x0 = 0, x1 = W, y0 = ah, y1 = b - Hh * 0.02;
    if (!l.tall) {
      x0 = s.offsetLeft + s.offsetWidth + W * 0.03, x1 = W - Math.max(W * 0.044, 26), y1 = Hh * 0.95;
      let R = G.H / G.W, t = Hh * 0.05, h2 = Math.min((b - t) * 0.86, Hh * 0.46);
      l.F = { ls: h2 / R / Hh * WH / G.W, lx: (s.offsetLeft + h2 / R / 2 + W * 0.012) / W, ly: (t + (b - t) / 2) / Hh };
    }
    let w = Math.min(x1 - x0, (y1 - y0) / 1.25 / 0.6), h = w * 0.1;
    FH = h, FR = h / 2 / Math.tan(PI / 3), $("app").style.setProperty("--fx", (x0 + x1 - w) / 2 + "px"), Object.assign(e.style, { left: (x0 + x1 - w) / 2 + "px", top: (y0 + y1) / 2 - h * 3 + "px", width: w + "px", height: h * 6 + "px" }), [...$("slats").children].forEach((d, i) => {
      d.style.top = i * h + "px", d.style.height = h + "px", [...d.children].forEach((f, j) => {
        f.style.transform = `rotateX(${-120 * j}deg) translateZ(${FR}px)`, f.style.backgroundSize = `${w}px ${h * 6}px`, f.style.backgroundPosition = `0 ${-i * h}px`;
      });
    }), slats();
  }
  function slats() {
    let e = $("slats").children;
    for (let i = 0; i < e.length; i++) {
      let a = slat[i].v * 120;
      e[i].style.transform = `translate3d(0,${((i - 2.5) * FH * 0.3 * gap.v).toFixed(2)}px,${-FR}px) rotateX(${a.toFixed(2)}deg)`;
      for (let j = 0; j < 3; j++) e[i].children[j].style.setProperty("--k", clamp(1 - Math.cos((a - 120 * j) * PI / 180), 0, 0.85).toFixed(3));
    }
  }
  var chars = (el, t, d0 = 0) => {
    if (el.textContent = "", rm.matches || !t)
      return el.textContent = t, d0;
    let all = document.createElement("span");
    all.className = "sr", all.textContent = t;
    let v = document.createElement("span");
    v.setAttribute("aria-hidden", "true");
    let i = 0;
    for (let part of t.match(/[^，。\n]*[，。\n]|[^，。\n]+$/g) || []) {
      let w = document.createElement("span");
      w.className = "w";
      for (let ch of part.match(/[A-Za-z]+[，。：]?|.[，。、：]*/gu) || []) {
        let s = document.createElement("span");
        s.className = "c", s.textContent = ch === " " ? " " : ch, s.style.animationDelay = (d0 + i * 0.034).toFixed(3) + "s", w.appendChild(s), i += ch.length;
      }
      v.appendChild(w), part.endsWith(`
`) && v.appendChild(document.createElement("br"));
    }
    return el.append(all, v), d0 + i * 0.034;
  }, UP = { "「": "﹁", "」": "﹂" };
  function column(t, d = 0, seal = "") {
    let s = document.createElement("span"), put = (c, k) => {
      let e = document.createElement("i");
      k && (e.className = k), e.textContent = UP[c] || c, e.style.animationDelay = d.toFixed(3) + "s", d += 0.034, s.appendChild(e);
    };
    seal && put(seal, "k");
    for (let c of t) c === "　" ? put("", "g") : put(c);
    return { e: s, d };
  }
  var tipN = 0, almD = "";
  function almanac(d = 0) {
    let a = today(), [k, t] = a.tips[tipN++ % 3], box = $("alm"), [sr, v, h] = box.children, key = a.vdate + a.term;
    sr.textContent = `今天${a.date}，${a.term}。${k}：${t}`, key !== almD ? (almD = key, v.textContent = "", v.append(column(a.vdate + "　" + a.term, d).e, column(t, d + 0.3, k).e), h.innerHTML = `<p class="d">${a.date}　${a.term}</p><p class="t"></p><p class="n">${COPY.alm.note}</p>`) : v.lastChild.replaceWith(column(t, d, k).e);
    let p = h.children[1], q = p.cloneNode();
    return q.innerHTML = `<b class="k">${k}</b>${t}`, p.replaceWith(q), a;
  }
  function tell(o, delay = 0) {
    let a = chars($("line"), o.say, delay);
    chars($("sub"), o.sub, a + 0.12);
    let tx = $("text");
    tx.textContent = "";
    let d = delay + 0.35;
    for (let l of o.text || []) {
      let s = column(l, d);
      tx.appendChild(s.e), d = s.d + 0.1;
    }
    almanac(delay + 0.2), $("go").textContent = ctaFor(), place(), $("live").textContent = [o.gua + "卦", (o.text || []).join(""), o.say, o.sub].filter(Boolean).join("。");
  }
  var ctaFor = () => phase === "full" ? COPY.full.cta : phase === "work" ? COPY.work.cta : phase === "back" ? COPY.back.cta : n === 0 ? COPY.intro.cta : S[n - 1].cta, hintT, hint = (t) => {
    let h = $("hint");
    h.textContent = t, h.classList.add("on"), clearTimeout(hintT), hintT = setTimeout(() => h.classList.remove("on"), 2600);
  };
  function setInk(ch) {
    ch !== ink.ch && (ink.next = ch);
  }
  function drawInk(ch) {
    let two = ch.length > 1, c = document.createElement("canvas");
    c.width = 1024, c.height = two ? 512 : 1024;
    let x = c.getContext("2d");
    x.fillStyle = "#000", x.fillRect(0, 0, 1024, 1024), x.fillStyle = "#fff", x.textAlign = "center", x.textBaseline = "alphabetic", ch.length === 1 ? (x.font = "1000px MingB,serif", x.fillText(ch, 512, 892)) : (x.font = "500px MingB,serif", x.fillText(ch[0], 258, 446), x.fillText(ch[1], 766, 446));
    let old = r.ink;
    r.ink = r.tex(c), r.gl.deleteTexture(old);
  }
  function boardTex() {
    let c = document.createElement("canvas"), w = c.width = 1148, h = c.height = Math.round(1148 * G.ih / G.iw), u = w / G.iw, x = c.getContext("2d");
    return x.fillStyle = "#d6d6d6", x.fillRect(0, 0, w, h), x.fillStyle = "#0a0a0a", x.textBaseline = "middle", x.font = `${0.66 * u}px Ming,serif`, COPY.work.rows.forEach(([a, b, on], k) => {
      let y = (0.5 - (rowY(5 - k) - G.cy) / G.ih) * h, X = (v) => (v / G.iw + 0.5) * w;
      x.textAlign = "left", x.fillText(a, X(-2.56), y - 0.035 * u), x.textAlign = "right", x.fillText(b, X(2.56), y - 0.035 * u);
      let bar = (p, q) => {
        let r2 = 0.055 * u, l = X(p) + r2, e = X(q) - r2;
        x.beginPath(), x.arc(l, y, r2, Math.PI / 2, Math.PI * 1.5), x.arc(e, y, r2, -Math.PI / 2, Math.PI / 2), x.fill();
      };
      on ? bar(-1.04, 0.14) : (bar(-1.04, -0.58), bar(-0.32, 0.14));
    }), r.tex(c);
  }
  function setPhase(p) {
    phase = p, app.dataset.phase = p;
  }
  function usePhoto(i) {
    photos[i] && r && (r.pic = photos[i]);
  }
  function showPic(i) {
    view = i, usePhoto(i);
    let o = i < 0 ? 2 : ORD[i];
    for (let j = 0; j < 6; j++) later(Math.abs(j - o) * 0.075, () => {
      view === i && (pic[j].t = 1);
    });
    yaw.t = -0.13, later(0.1, () => {
      for (let k = 0; k < 6; k++) later(k * 0.07, () => snd.tick(0.45));
    });
  }
  function hidePic() {
    view = -1;
    for (let j = 0; j < 6; j++) pic[j].t = 0;
    yaw.t = -0.27;
  }
  var jobs = [];
  function later(s, f) {
    rm.matches && (s = Math.min(s, 0.02)), jobs.push([now + s, f]);
  }
  function commit(i) {
    i === n && (n++, snd.click(), snd.bowl(i), flash = 1, setPhase("photo"), setInk(S[i].gua), tell(S[i], 0.12), busy = now + 0.5, zoom.t = 1, later(0.95, () => {
      phase === "photo" && n === i + 1 && !drag && showPic(i);
    }), n === 6 && (rise.t = 1));
  }
  function turn(i) {
    if (i !== n || n > 5) return;
    let wait = view >= 0 || pic.some((p) => p.v > 0.3) ? 0.42 : 0;
    hidePic(), busy = now + wait + 0.75, zoom.t = 1.035, later(wait, () => {
      if (n !== i) return;
      snd.tick(0.8);
      let b = line[ORD[i]];
      b.t = 1;
      let go = () => {
        b.v > 0.93 ? commit(i) : later(0.016, go);
      };
      go();
    });
  }
  function flipTo(b) {
    view >= 0 && hidePic(), busy = now + 1, snd.sweep(), later(view >= 0 ? 0.3 : 0, () => {
      flip.t = b ? 1 : 0, setPhase(b ? "back" : "photo"), later(0.85, () => {
        snd.click(), snd.bowl(b ? 6 : 5, 0.8), setInk(b ? COPY.back.gua : S[5].gua);
      }), tell(b ? COPY.back : S[5], b ? 0.7 : 0.4);
    });
  }
  function openLetter() {
    loadFull(), dest = 0, setPhase("letter"), page.t = 1, snd.bowl(2, 0.7), later(0.5, () => snd.bowl(4, 0.5)), $("letter").setAttribute("aria-hidden", "false"), $("say").inert = !0, $("letter").inert = !1, fit(), tipN++, $("paper").querySelectorAll(".q").forEach((e, i) => {
      e.style.animation = rm.matches ? "" : `col 1.2s cubic-bezier(.2,.7,.2,1) ${0.7 + i * 0.26}s backwards`;
    });
    let s = $("scroll");
    s.scrollLeft = 0, later(1.3, () => s.focus({ preventScroll: !0 }));
  }
  function openWork() {
    now < busy || (snd.start(), setPhase("work"), busy = now + 2, page.t = 0, flip.t = 2, snd.sweep(), $("letter").setAttribute("aria-hidden", "true"), $("letter").inert = !0, $("say").inert = !1, setInk(COPY.work.gua), tell(COPY.work, 0.7), $("live").textContent = COPY.work.say + COPY.work.sub + COPY.work.rows.map(([a, b]) => a + "：" + b).join("，"), r && !photos[6] && (photos[6] = boardTex()), later(1.05, () => {
      if (phase === "work") {
        usePhoto(6), view = 6, yaw.t = -0.12;
        for (let k = 0; k < 6; k++) later(k * 0.11, () => {
          pic[5 - k].t = 1, spin[5 - k].t = solid(5 - k), snd.tick(0.8);
        });
        later(0.8, () => snd.bowl(3, 0.7)), later(2.6, () => {
          phase === "work" && !drag && !rest && !rm.matches && (spin[5].t = 0.17, snd.tick(0.4), later(0.34, () => {
            !drag && spin[5].t === 0.17 && (spin[5].t = 0);
          }));
        });
      }
    }), later(0.9, () => $("go").focus({ preventScroll: !0 })));
  }
  function loadFull() {
    let s = $("slats");
    if (s.firstChild) return;
    let f = ["bars.webp", ...COPY.full.shots.map((v) => v[0])];
    f.forEach((u) => {
      new Image().src = u;
    }), s.innerHTML = ("<div>" + f.map((u) => `<i style="background-image:url(${u})"></i>`).join("") + "</div>").repeat(6);
  }
  function openFull() {
    loadFull(), setPhase("full"), busy = now + 3.2, dest = 1, rest = 0, view = -1, page.t = 1, snd.sweep(), pic.forEach((p) => p.t = 0), spin.forEach((s) => s.t = 2 * Math.round(s.v / 2)), shot = 0, slat.forEach((s) => s.jump(0)), gap.jump(1), $("shot").className = "", tell(COPY.full, rm.matches ? 0 : 2.9), $("live").textContent = COPY.full.say + COPY.full.sub + COPY.full.shots[0][1], later(1.5, () => show(1, !0));
  }
  function show(k, first) {
    if (phase !== "full") return;
    let im = $("shot"), on = (f) => () => {
      phase === "full" && shot === k && f();
    };
    shot = k, busy = now + 1.9, im.className = "", [im.src, im.alt] = COPY.full.shots[k - 1], gap.t = 1;
    for (let j = 0; j < 6; j++) later(0.22 + j * 0.12, on(() => {
      slat[5 - j].t = k, snd.tick(0.8);
    }));
    later(1.4, on(() => {
      gap.t = 0, snd.click(), snd.bowl(k + 2, 0.8);
    })), later(1.95, on(() => {
      im.className = "on", rm.matches ? first && hint(COPY.full.tip) : first ? later(4.8, on(() => show(2, !1))) : k === 2 && !show.told && (show.told = 1, later(0.8, on(() => hint(COPY.full.tip))));
    }));
  }
  function swap() {
    phase !== "full" || now < busy || !shot || (snd.start(), show(3 - shot, !1), $("live").textContent = COPY.full.shots[shot - 1][1]);
  }
  function advance() {
    snd.start(), !(now < busy) && (phase === "full" ? restart() : phase === "work" ? openFull() : phase === "back" ? openLetter() : n === 6 ? flipTo(!0) : turn(n));
  }
  function restart() {
    snd.click(), rest = 0, spin.forEach((s) => s.t = 2 * Math.round(s.v / 2)), later(1.3, () => spin.forEach((s) => {
      s.v -= s.t, s.t = 0;
    })), flip.v > 1 && (flip.v -= 2), n = 0, view = -1, page.t = 0, flip.t = 0, rise.t = 0, busy = now + 1.2, hidePic(), [...ORD].reverse().forEach((i, k) => later(0.25 + k * 0.11, () => {
      line[i].t = 0, snd.tick(0.7);
    })), setPhase("lines"), setInk(COPY.intro.gua), tell(COPY.intro, 0.8), later(0.8, () => $("go").focus({ preventScroll: !0 }));
  }
  var drag = null, ptr = (e) => {
    let b = cv.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  function hit(x, y) {
    if (!r || !r.VP) return -2;
    let a = r.project([-G.W / 2, G.H / 2, 0]), b = r.project([G.W / 2, -G.H / 2, 0]), x0 = Math.min(a[0], b[0]) * W, x1 = Math.max(a[0], b[0]) * W;
    if (x < x0 - 14 || x > x1 + 14 || y < a[1] * Hh - 14 || y > b[1] * Hh + 14) return -2;
    let best = -1, bd = 1e9;
    for (let i = 0; i < 6; i++) {
      let p = r.project([0, rowY(i), 0]), d = Math.abs(p[1] * Hh - y);
      d < bd && (bd = d, best = i);
    }
    let pit = Math.abs(r.project([0, rowY(1), 0])[1] - r.project([0, rowY(0), 0])[1]) * Hh;
    return bd < pit * 0.62 ? best : -1;
  }
  cv.addEventListener("pointerdown", (e) => {
    if (phase === "letter" || phase === "full") return;
    let [x, y] = ptr(e), h = hit(x, y);
    if (h !== -2) {
      snd.start(), drag = { id: e.pointerId, x, y, h, lx: x, ly: y, t: performance.now(), v: 0, mode: null, base: 0, cut: 0 };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {
      }
    }
  });
  cv.addEventListener("pointermove", (e) => {
    let [x, y] = ptr(e);
    if (e.pointerType === "mouse" && !drag && (px.t = (x / W - 0.5) * 0.3, py.t = (y / Hh - 0.5) * 0.14, cv.style.cursor = hit(x, y) > -2 && phase !== "letter" && phase !== "full" ? "grab" : ""), !drag || e.pointerId !== drag.id) return;
    let dx = x - drag.x, dy = y - drag.y;
    if (phase === "work") {
      let s = spin[drag.h];
      if (!s || view !== 6) return;
      if (!drag.mode && Math.hypot(dx, dy) > 7 && (drag.mode = "spin", drag.y = y, drag.base = s.v), drag.mode === "spin") {
        let t2 = performance.now(), p = drag.base - (y - drag.y) / Math.max(90, Hh * 0.15);
        Math.round(p * 2) !== Math.round(s.v * 2) && snd.tick(0.7), drag.v = lerp(drag.v, (p - s.v) / Math.max(8e-3, (t2 - drag.t) / 1e3), 0.4), drag.t = t2, s.jump(p);
      }
      return;
    }
    !drag.mode && Math.hypot(dx, dy) > 7 && (n < 6 && phase !== "back" ? (drag.mode = "turn", (view >= 0 || pic.some((p) => p.t > 0)) && hidePic(), drag.base = line[ORD[n]].v, zoom.t = 1.035) : (drag.mode = "flip", drag.base = flip.v, view >= 0 && hidePic()), drag.x = x, drag.y = y);
    let t = performance.now();
    if (drag.mode === "turn") {
      let p = clamp(drag.base - (y - drag.y) / Math.max(90, Hh * 0.15), 0, 1), b = line[ORD[n]], q = Math.floor(p * 6), o = Math.floor(b.v * 6);
      if (q !== o && snd.tick(0.35), drag.v = lerp(drag.v, (p - b.v) / Math.max(8e-3, (t - drag.t) / 1e3), 0.4), b.jump(p), drag.t = t, p >= 1) {
        let i = n;
        end(), b.t = 1, commit(i);
      }
    } else if (drag.mode === "flip") {
      let p = clamp(drag.base + Math.abs(x - drag.x) / (W * 0.55) * (drag.base > 0.5 ? -1 : 1), 0, 1);
      flip.jump(p), drag.t = t;
    }
  });
  function end() {
    drag = null, zoom.t = 1;
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    snd.start();
    let d = drag;
    if (end(), phase === "work") {
      let s = spin[d.h];
      if (!s || view !== 6) return;
      d.mode === "spin" ? s.t = Math.round((s.v + clamp(d.v * 0.1, -0.9, 0.9)) * 2) / 2 : s.t += Math.abs(s.t - Math.round(s.t)) < 0.01 ? 0.5 : 1, snd.click(), rest = wall + 2, hint(COPY.work.tap[5 - d.h]);
      return;
    }
    if (!d.mode) {
      if (phase === "back" || n === 6 && d.h < 0) {
        advance();
        return;
      }
      let g = d.h < 0 ? 9 : POS[d.h];
      if (g < n) {
        view = -1;
        for (let p of pic) p.t = 0;
        setPhase("photo"), setInk(S[g].gua), tell(S[g]), later(0.35, () => showPic(g)), snd.tick(1);
        return;
      }
      g === n || d.h === -1 ? advance() : (hint(COPY.ui.wrong), flash = 0.7, snd.tick(0.6));
      return;
    }
    if (d.mode === "turn") {
      let i = n, b = line[ORD[i]];
      if (b.v > 0.42 || d.v > 1.6) {
        b.t = 1, busy = now + 0.5;
        let go = () => {
          n === i && (b.v > 0.93 ? commit(i) : later(0.016, go));
        };
        go();
      } else
        b.t = 0, snd.tick(0.5), hint(COPY.ui.drag);
    } else if (d.mode === "flip") {
      let to = Math.abs(flip.v - d.base) > 0.22 ? d.base > 0.5 ? 0 : 1 : Math.round(d.base);
      to !== Math.round(d.base) ? flipTo(!!to) : flip.t = to;
    }
  }
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  $("go").addEventListener("click", advance);
  $("again").addEventListener("click", openWork);
  $("full").addEventListener("click", swap);
  $("snd").addEventListener("click", () => {
    let on = snd.toggle();
    $("snd").setAttribute("aria-pressed", on), wave(on);
  });
  var wave = (on) => $("wave").setAttribute("d", on ? "M17.5 9.6a5 5 0 0 1 0 6.8M20.6 6.6a9.4 9.4 0 0 1 0 12.8" : "M18.2 10.2l5.6 5.6M23.8 10.2l-5.6 5.6");
  addEventListener("keydown", (e) => {
    phase !== "letter" && (e.key === "ArrowUp" || e.key === "ArrowRight") && (e.preventDefault(), phase === "full" ? swap() : advance());
  });
  var idle = 0, shown = 0;
  function peek(dt) {
    if (n > 0 || drag || phase !== "lines" || rm.matches || busy > now || shown > 2) {
      idle = 0;
      return;
    }
    if (idle += dt, idle > (shown ? 6.5 : 4.2)) {
      idle = 0, shown++;
      let b = line[ORD[0]];
      b.t = 0.13, snd.tick(0.3), later(0.36, () => {
        !drag && n === 0 && b.t < 0.5 && (b.t = 0);
      });
    }
  }
  function settle() {
    if (phase !== "work" || drag || !rest || wall < rest) return;
    rest = 0;
    let k = 0;
    spin.forEach((s, i) => {
      if (Math.abs(s.t - Math.round(s.t)) < 0.01) return;
      let o = solid(i);
      later(k++ * 0.09, () => {
        phase !== "work" || drag && drag.h === i || Math.abs(s.t - Math.round(s.t)) < 0.01 || (s.t = o + 2 * Math.round((s.v - o) / 2), snd.tick(0.8));
      });
    });
  }
  var css = (c) => "#" + c.map((v) => (v = v <= 31308e-7 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055, Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0"))).join(""), tone = -1;
  function theme(T, pg) {
    let k = pg > 0.5 ? 3 : T < 3.6 ? 0 : T < 4.55 ? 1 : 2;
    if (k === tone) return;
    tone = k;
    let st = document.documentElement.style, v = [["#f4ead9", "#f4ead9", "#f0c78a", "#22133a", "#1c1230"], ["#fff1e2", "#fff1e2", "#ffd49a", "#341a2e", "#2a1430"], ["#231a26", "#0b0f18", "#55201a", "#f8ecda", "#fbf3e2"], ["#231a26", "#231a26", "#55201a", "#f8ecda", "#fbf3e2"]][k];
    ["--ink", "--ink2", "--btn", "--btni", "--inv"].forEach((p, i) => st.setProperty(p, v[i]));
  }
  var tk = 0, tc = "";
  function tint(T, pg) {
    if (now < tk && pg < 0.02 === tint.p) return;
    tk = now + 0.2, tint.p = pg < 0.02;
    let z = paletteAt(T).zen, c = css(z.map((v, i) => lerp(v, [0.96, 0.86, 0.69][i], pg * 0.62)));
    if (c === tc) return;
    tc = c, document.documentElement.style.backgroundColor = document.body.style.backgroundColor = c;
    let m = document.querySelector("meta[name=theme-color]");
    m && (m.content = c);
  }
  function frame(dt) {
    for (let i = 0; i < jobs.length; ) if (jobs[i][0] <= now) {
      let f2 = jobs[i][1];
      jobs.splice(i, 1), f2();
    } else i++;
    for (let s2 of [...line, ...pic, ...spin, ...slat, gap, flip, page, yaw, pitch, zoom, px, py, rise, intro, oS, oY, tY]) s2.step(dt);
    peek(dt), settle(), phase === "full" && slats(), flash *= Math.exp(-dt * 3.2), fade = Math.min(1, fade + dt * 0.9), ink.next !== null ? (ink.m -= dt * 2.6, (ink.m <= 0 || rm.matches) && (ink.m = 0, ink.ch = ink.next, ink.next = null, r && drawInk(ink.ch))) : ink.m = rm.matches ? 1 : Math.min(1, ink.m + dt * 0.85);
    let T = line.reduce((a, l2) => a + clamp(l2.v, 0, 1), 0), pg = ss(0, 1, page.v);
    if (theme(T, page.t), tint(T, pg), !r) {
      flatDraw(T);
      return;
    }
    let f = flip.v, fe = f, lift = Math.abs(Math.sin(f * PI)), sway = rm.matches ? 0 : 1, l = Lw, q = dest ? l.F : l, s = lerp(l.s * oS.v * zoom.v * (1 - 0.07 * lift), q.ls, pg), cx = lerp(l.cx, q.lx, pg), cy = lerp(oY.v - 0.02 * lift, q.ly, pg), pal = paletteAt(T), g0 = rowY(0) + G.P / 2, rv = rise.v, sy = lerp(T < 1 ? lerp(g0 - 0.72, g0, T) : g0 + (T - 1) * G.P, l.sun[1], rv), sx = rv * l.sun[0], iv = intro.v, pY = (0.5 - cy) * WH, hz = -0.03 * Math.sin(2 * Math.sin(yaw.v) * 5 + 1), auto = -(hz - (pY - 0.15 * G.H * s) / D2) / 2;
    r.draw({
      t: now,
      pal,
      fov: FOV,
      eye: [0, 0, D2],
      pos: [(cx - 0.5) * WH * W / Hh, (0.5 - cy) * WH, 0],
      rot: [auto + pitch.v + py.v + iv * 0.1 + sway * Math.sin(now * 0.43) * 0.018, yaw.v + px.v + sway * Math.sin(now * 0.31) * 0.045 + fe * PI + pg * 0.18 - iv * 1.12, sway * Math.sin(now * 0.23) * 6e-3],
      scale: s * (1 + iv * 0.12),
      line: lerp(l.ln, l.ln - 0.05, pg),
      sun: [sx, lerp(sy, sy + (l.tall ? 5 : 2), pg)],
      ang: line.map((v, i) => PI * (1 - v.v) - PI / 2 * pic[i].v - PI * spin[i].v),
      photo: pic.map((p) => ss(0.15, 0.75, p.v)),
      dial: 0.08,
      knob: [0.2, 0.18, 0.25, 0.33, 0.62, 0.6].map((v, i) => v + (POS[i] < n ? 0.5 : 0)),
      inkA: (1 - pg) * fade * (l.tall ? 1 : 0.8 + 0.16 * ss(3.4, 4.6, T)) * (inkK = lerp(inkK, noInk() ? 0 : 1, 0.08)),
      inkM: ink.m,
      inkB: ink.ch.length > 1 ? l.ib2 : l.ib,
      dust: (1 - pg) * (rm.matches ? 0 : 1),
      fade: ss(0, 1, fade),
      objA: 1,
      paper: pg,
      flash,
      side: l.side,
      lamp: (1 - pg) * (1 - lift) * (rm.matches ? 0.8 : 0.62 + 0.38 * Math.sin(now * 2.4)),
      next: n < 6 ? ORD[n] : -1,
      txt: [tY.v, l.tall ? 2 : (Math.max(W * 0.052, 26) + parseFloat(app.style.getPropertyValue("--sw")) || W * 0.4) / W, l.tall ? 0.1 : 0.16, l.tall ? 1 - 178 / Hh : 1 - 200 / Hh],
      hi: (1 - pg) * (view >= 0 ? 0.3 : 1) * (rm.matches ? 0.8 : 0.66 + 0.34 * Math.sin(now * 2.4)),
      glareK: 1 - pg * 0.7
    });
  }
  function flatDraw(T) {
    let b = $("flat"), p = paletteAt(T);
    b.firstChild || (b.hidden = !1, b.innerHTML = '<div id="bars">' + [5, 4, 3, 2, 1, 0].map((i) => {
      let [l, v, on] = COPY.work.rows[5 - i];
      return `<div data-i="${i}" data-on="${on}"><i></i><i></i><b>${l}</b><b>${v}</b></div>`;
    }).join("") + '</div><img id="pho" alt="">'), b.style.background = `linear-gradient(${css(p.zen)},${css(p.mid)} 40%,${css(p.hor)} 70%,${css(p.gnd2)} 73%,${css(p.gnd)})`, b.className = phase === "work" ? "work" : phase === "letter" || phase === "full" ? "off" : "", b.querySelectorAll("[data-i]").forEach((e) => {
      let i = +e.dataset.i;
      e.className = (phase === "work" ? e.dataset.on === "1" : flip.v > 0.5 ? line[i].v < 0.5 : line[i].v > 0.5) ? "on" : "";
    });
    let im = $("pho"), k = view >= 0 && view < 6 && phase === "photo";
    im.className = k ? "on" : "", k && im.dataset.k !== String(view) && (im.dataset.k = view, im.src = `p${view + 1}.webp`);
  }
  var last = 0, slow = 0, cnt = 0, good = 0, ups = 0;
  function loop(ts) {
    if (requestAnimationFrame(loop), document.hidden) {
      last = ts;
      return;
    }
    let raw = (ts - last) / 1e3, still = !drag && !jobs.length && ink.m >= 1 && ink.next === null && [...line, ...pic, ...spin, ...slat, gap, flip, page, yaw, pitch, zoom, px, py, rise, intro, oS, oY, tY].every((s) => s.still);
    if (still && raw < 0.03) return;
    last = ts;
    let dt = clamp(raw, 0, 0.08);
    now += dt, wall += Math.min(raw, 1.5), frame(dt), !still && raw < 0.2 && (slow = lerp(slow, raw, 0.08), ++cnt > 45 && slow > (BD * dprK > 2.06 ? 0.028 : 0.042) && dprK > 0.55 ? (dprK *= 0.82, cnt = good = 0, layout()) : dprK < 1 && slow < (BD * Math.min(1, dprK / 0.82) > 2.06 ? 0.018 : 0.036) && ++good > 150 && ups < 3 && (dprK = Math.min(1, dprK / 0.82), ups++, cnt = good = 0, layout()));
  }
  var NS = "，。、：；！？﹂", NE = "﹁", mc, wide1 = (t) => (mc = mc || document.createElement("canvas").getContext("2d"), mc.font = "100px Ming,serif", mc.measureText(t).width / 100), toks = (t) => (t.match(/[A-Za-z]+|[^A-Za-z]/g) || []).map((c) => /[A-Za-z]/.test(c) ? { t: c, h: wide1(c) + 0.05, r: 1 } : c === " " ? { t: "", h: 0.26, sp: 1 } : c === "　" ? { t: "", h: 0.7, sp: 1 } : { t: UP[c] || c, h: 1.06 });
  function wrap(ts, cap, ind) {
    let out = [], q = [], h = ind, f = ind, push = () => {
      for (; q.length && q[q.length - 1].sp; ) q.pop();
      out.push({ q, ind: f }), q = [], h = 0, f = 0;
    };
    for (let k of ts) {
      if (h + k.h > cap + 0.02) {
        let c = [];
        if (k.t && NS.includes(k.t))
          do
            c.unshift(q.pop());
          while (q.length && (c[0].t && NS.includes(c[0].t) || q[q.length - 1].t === NE));
        else for (; q.length && q[q.length - 1].t === NE; ) c.unshift(q.pop());
        push();
        for (let e of c)
          q.push(e), h += e.h;
      }
      k.sp && !q.length || (q.push(k), h += k.h);
    }
    return q.length && push(), out;
  }
  var SEAL = '<svg id="seal" viewBox="0 0 40 40" role="img" aria-label="坤卦印"><rect x="1.5" y="1.5" width="37" height="37" rx="3" fill="currentColor"/><path d="M8 9h10M22 9h10M8 13.6h10M22 13.6h10M8 18.2h10M22 18.2h10M8 22.8h10M22 22.8h10M8 27.4h10M22 27.4h10M8 32h10M22 32h10" stroke="#fbf3e2" stroke-width="2.3" stroke-linecap="round"/></svg>';
  function fit() {
    let p = $("paper"), s = $("scroll"), L = COPY.letter;
    if (!Lw || !s.clientHeight) return;
    let H2 = s.clientHeight - 20, pad = parseFloat(getComputedStyle(p).paddingLeft) * 2, aw = s.clientWidth - pad, T = Lw.tall, a = T && today(), [k, t] = a ? a.tips[tipN % 3] : [], lay = (f2) => {
      let c2 = [], add = (cls, ts, z, ind, gap2) => wrap(ts, H2 / f2 / z, ind).forEach((o, i) => c2.push({ ...o, cls, z, gap: i ? 0 : gap2 }));
      add("to", toks(L.to), 1, 0, 0), L.body.forEach((b) => add("", toks(b), 1, 2.12, 0));
      let dt = toks(L.date), nm = toks(L.from).concat({ t: "", h: 2.3, seal: 1 }), one = [...dt, { t: "", h: 0.7, sp: 1 }, ...nm];
      if (wrap(one, H2 / f2, 0).length < 2 ? add("from", one, 1, 0, 0.25) : (add("from", dt, 1, 0, 0.25), add("from", nm, 1, 0, 0)), add("ps", toks(L.ps), 1, 0, 0.3), a) {
        let d = toks(a.vdate + "　" + a.term), e = [{ t: k, h: 1.95, k: 1 }, ...toks(t)], all = [...d, { t: "", h: 0.7, sp: 1 }, ...e];
        wrap(all, H2 / f2 / 0.88, 0).length < 2 ? add("al", all, 0.88, 0, 0.55) : (add("al", d, 0.88, 0, 0.55), add("al two", e, 0.88, 0, 0));
      }
      return c2;
    }, need = (c2, h2) => c2.reduce((v, o) => v + o.z * h2 + o.gap, 0), lone = (c2) => c2.filter((o, i) => (o.cls === "" || o.cls === "ps") && i && !o.ind && c2[i - 1].cls === o.cls && o.q.length < 4).length, lo = T ? 19 : 18, ok = [], f = T ? clamp(W * 0.058, 20, 25) : clamp(Hh * 0.034, 20, 27), c;
    for (let z = f; c = lay(z), !(z * need(c, T ? 1.5 : 1.62) <= aw && (ok.push([lone(c), -z]), ok.length > 11)); z -= 0.25)
      if (z - 0.25 < lo) {
        ok.length || ok.push([0, -z]);
        break;
      }
    ok.sort((a2, b) => a2[0] - b[0] || a2[1] - b[1]), f = -ok[0][1], c = lay(f);
    let h = clamp((aw / f - c.reduce((v, o) => v + o.gap, 0)) / c.reduce((v, o) => v + o.z, 0), f < lo + 0.3 ? 1.31 : 1.4, T ? 1.72 : 1.98);
    p.style.fontSize = f + "px", p.innerHTML = c.map((o) => `<div class="q ${o.cls}" style="font-size:${o.z}em;width:${h}em;margin-right:${o.gap / o.z}em;${o.ind ? `padding-top:${o.ind}em` : ""}">` + o.q.map((e) => e.seal ? SEAL : e.k ? `<i class="k">${e.t}</i>` : e.r ? `<i class="r" style="height:${e.h.toFixed(3)}em"><b>${e.t}</b></i>` : e.sp ? `<i style="height:${e.h}em"></i>` : `<i>${e.t}</i>`).join("") + "</div>").join(""), $("note").textContent = s.scrollWidth > s.clientWidth + 4 ? COPY.letter.more : "";
  }
  $("scroll").addEventListener("scroll", (e) => {
    Math.abs(e.target.scrollLeft) > 14 && ($("note").textContent = "");
  }, { passive: !0 });
  function letter() {
    let L = COPY.letter;
    $("ltx").textContent = [L.to, ...L.body, L.date, L.from, L.ps].join(" "), $("again").textContent = L.cta, $("letter").inert = !0;
  }
  async function boot() {
    letter(), tell(COPY.intro, 0.2), layout();
    try {
      r = new Renderer(cv);
    } catch (e) {
      r = null, console.warn("平面版", e.message);
    }
    layout();
    try {
      await Promise.race([Promise.all([document.fonts.load("40px Ming", "坤復"), document.fonts.load("40px MingB", "坤復")]), new Promise((f) => setTimeout(f, 3e3))]);
    } catch {
    }
    if (r) for (let i = 0; i < 6; i++) {
      let im = new Image();
      im.onload = () => {
        photos[i] = r.tex(im), view === i && usePhoto(i);
      }, im.src = `p${i + 1}.webp`;
    }
    if (addEventListener("resize", layout), new ResizeObserver(layout).observe(app), cv.addEventListener("webglcontextlost", (e) => {
      e.preventDefault(), r = null, cv.style.display = "none";
    }), document.addEventListener("visibilitychange", () => snd.hide(document.hidden)), app.classList.add("on"), intro.t = 0, window.__test) {
      window.__six = { set(o) {
        var _a, _b;
        Object.assign(window, {}), o.n != null && (n = o.n, line.forEach((l, i) => l.jump(POS[i] < n ? 1 : 0))), o.line != null && line[ORD[n]].jump(o.line), flip.jump(o.flip || 0), rise.jump(n === 6 ? 1 : 0), page.jump(o.letter ? 1 : 0), pic.forEach((p) => p.jump(o.pic ? 1 : 0)), rest = 0, spin.forEach((s, i) => s.jump(o.work ? solid(i) : 0)), view = o.pic ? n - 1 : -1, o.work && (r && (photos[6] = photos[6] || boardTex()), view = 6, pic.forEach((p) => p.jump(1)), flip.jump(2), usePhoto(6)), yaw.jump(o.pic || o.work ? -0.13 : -0.27), pitch.jump(0), fade = 1, intro.jump(o.intro || 0), o.work || usePhoto(Math.max(0, n - 1)), setPhase(o.work ? "work" : o.letter ? "letter" : o.flip ? "back" : n ? "photo" : "lines");
        let c = o.work ? COPY.work : o.flip ? COPY.back : n ? S[n - 1] : COPY.intro;
        ink.next = null, ink.ch = c.gua, ink.m = (_a = o.ink) != null ? _a : 1, r && drawInk(c.gua), tell(c), place(!0), o.letter && (fit(), $("letter").inert = !1), now = (_b = o.t) != null ? _b : 2, frame(0);
      }, go: () => phase === "letter" ? openWork() : advance(), state: () => ({ n, phase, view, busy, now, T: line.reduce((a, l) => a + l.v, 0) }), step(t) {
        let k = Math.ceil(t / 0.016);
        for (let i = 0; i < k; i++)
          now += t / k, wall += t / k, frame(t / k);
      }, dpr: () => dprK, r, hit }, app.dispatchEvent(new Event("ready"));
      return;
    }
    requestAnimationFrame((t) => {
      last = t, requestAnimationFrame(loop);
    });
  }
  boot();
})();
