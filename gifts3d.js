'use strict';
/* Свои 3D-модели подарков на чистом WebGL. Один общий контекст рисует все карточки. */
const Gifts3D = (() => {
  const src = document.createElement('canvas'); src.width = src.height = 360;
  const gl = src.getContext('webgl', {alpha: true, antialias: true, preserveDrawingBuffer: true});
  if (!gl) return {ok: false};
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec3 p, q; uniform mat4 m; uniform mat3 n; varying vec3 N, L;
    void main(){ N = n * q; L = p; vec4 w = m * vec4(p,1.); float k = 1./(1.-w.z*.12); gl_Position = vec4(w.x*k, w.y*k, -w.z*.3, 1.); }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float; uniform vec3 c; uniform float shine, fur, glow, alpha; varying vec3 N, L;
    void main(){ vec3 n = normalize(N); vec3 l = normalize(vec3(-.45,.6,.75)); float d = max(dot(n,l),0.);
      float s = pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.), 22.); float rim = pow(1.-abs(n.z), 2.5);
      float g = fract(sin(dot(floor(L*38.),vec3(12.9,78.2,37.7)))*43758.5);
      vec3 col = c*(.45+.65*d)*(1.-fur*.13*g) + s*shine + rim*(.12+shine*.3);
      col = mix(col, c*1.15, glow);
      float a = alpha < 1. ? clamp(alpha + rim*.5 + s, 0., 1.) : 1.;
      gl_FragColor = vec4(col*a, a); }`));
  gl.linkProgram(pr); gl.useProgram(pr);

  /* ---- формы ---- */
  function grid(U, V, f, flat) {
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
      const u = i / U, v = j / V, p = f(u, v), e = .001;
      const u0 = Math.min(Math.max(u, e), 1 - e), a = f(u0 + e, v), b = f(u0 - e, v), c = f(u0, v + e), d = f(u0, v - e);
      const x = a.map((t, k) => t - b[k]), y = c.map((t, k) => t - d[k]);
      const n = [y[1]*x[2]-y[2]*x[1], y[2]*x[0]-y[0]*x[2], y[0]*x[1]-y[1]*x[0]], l = Math.hypot(...n) || 1;
      pos.push(...p); nor.push(...n.map(t => t / l * (flat || 1)));
    }
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i*(V+1)+j, b = a+V+1; idx.push(a, b, a+1, b, b+1, a+1); }
    const buf = (d, T, t) => { const x = gl.createBuffer(); gl.bindBuffer(t, x); gl.bufferData(t, new T(d), gl.STATIC_DRAW); return x; };
    return {p: buf(pos, Float32Array, gl.ARRAY_BUFFER), n: buf(nor, Float32Array, gl.ARRAY_BUFFER), i: buf(idx, Uint16Array, gl.ELEMENT_ARRAY_BUFFER), len: idx.length};
  }
  const TAU = Math.PI * 2, {sin, cos, abs, sign, pow, max, min, PI} = Math;
  const ball = grid(18, 26, (u, v) => [sin(u*PI)*cos(v*TAU), cos(u*PI), sin(u*PI)*sin(v*TAU)]);
  // цилиндр/конус с крышками: радиус низа 1, верха k, высота от -1 до 1
  const tube = k => grid(12, 28, (u, v) => { const [r, y] = u < .25 ? [u*4, 1] : u > .75 ? [(1-u)*4, -1] : [1, 1-(u-.25)*4];
    const rr = u < .25 ? r*k : u > .75 ? r : k + (1-k)*(1-y)/2; return [rr*cos(v*TAU), y, rr*sin(v*TAU)]; });
  const cyl = tube(1), cone = tube(.02), cup = tube(1.55);
  const ring = grid(28, 10, (u, v) => { const R = 1 + .11*cos(v*TAU); return [R*cos(u*TAU), R*sin(u*TAU), .11*sin(v*TAU)]; });
  const sq = (t, e) => sign(t) * pow(abs(t), e);
  const box = grid(18, 28, (u, v) => { const a = u*PI, b = v*TAU; return [sq(sin(a),.25)*sq(cos(b),.25), sq(cos(a),.25), sq(sin(a),.25)*sq(sin(b),.25)]; });
  const heart = grid(24, 40, (u, v) => { const a = u*PI, t = v*TAU, s = sin(a);
    return [s*pow(sin(t),3)*1.02, s*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16 + .12*s, cos(a)*.48]; });
  const gemHeart = (() => { // гранёное сердце: нормаль на грань
    const m = 14, n = 5, pt = (i, j) => { const t = j/m*TAU, a = i/n*PI, s = sin(a);
      return [s*pow(sin(t),3)*1.02, s*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16 + .12*s, cos(a)*.55]; };
    const pos = [], nor = [], idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const tri of [[pt(i,j), pt(i+1,j), pt(i,j+1)], [pt(i+1,j), pt(i+1,j+1), pt(i,j+1)]]) {
      const [a,b,c] = tri, x = b.map((t,k) => t-a[k]), y = c.map((t,k) => t-a[k]);
      let q = [x[1]*y[2]-x[2]*y[1], x[2]*y[0]-x[0]*y[2], x[0]*y[1]-x[1]*y[0]], l = Math.hypot(...q);
      if (l < 1e-6) continue;
      const out = q[0]*(a[0]+b[0]+c[0]) + q[1]*(a[1]+b[1]+c[1]) + q[2]*(a[2]+b[2]+c[2]) < 0 ? -1 : 1;
      q = q.map(t => t/l*out);
      for (const p of tri) { idx.push(pos.length/3); pos.push(...p); nor.push(...q); }
    }
    const buf = (d, T, t) => { const x = gl.createBuffer(); gl.bindBuffer(t, x); gl.bufferData(t, new T(d), gl.STATIC_DRAW); return x; };
    return {p: buf(pos, Float32Array, gl.ARRAY_BUFFER), n: buf(nor, Float32Array, gl.ARRAY_BUFFER), i: buf(idx, Uint16Array, gl.ELEMENT_ARRAY_BUFFER), len: idx.length};
  })();

  const brilliant = (() => { // огранка бриллианта: каждая грань плоская
    const n = 10, at = (i, r, y, o = 0) => [r*cos((i+o)/n*PI*2), y, r*sin((i+o)/n*PI*2)];
    const pos = [], nor = [], idx = [];
    const tri = (a, b, c) => { const x = b.map((t,k) => t-a[k]), y = c.map((t,k) => t-a[k]);
      let q = [x[1]*y[2]-x[2]*y[1], x[2]*y[0]-x[0]*y[2], x[0]*y[1]-x[1]*y[0]]; const l = Math.hypot(...q) || 1;
      const out = q[0]*(a[0]+b[0]+c[0]) + q[1]*(a[1]+b[1]+c[1]) + q[2]*(a[2]+b[2]+c[2]) < 0 ? -1 : 1;
      q = q.map(t => t/l*out); for (const p of [a,b,c]) { idx.push(pos.length/3); pos.push(...p); nor.push(...q); } };
    for (let i = 0; i < n; i++) {
      tri([0,.55,0], at(i,.55,.55), at(i+1,.55,.55));
      tri(at(i,.55,.55), at(i,1,.15,.5), at(i+1,.55,.55)); tri(at(i,.55,.55), at(i,1,.15,-.5), at(i,1,.15,.5));
      tri(at(i,1,.15,-.5), at(i,1,.15,.5), [0,-.85,0]);
    }
    const buf = (d, T, t) => { const x = gl.createBuffer(); gl.bindBuffer(t, x); gl.bufferData(t, new T(d), gl.STATIC_DRAW); return x; };
    return {p: buf(pos, Float32Array, gl.ARRAY_BUFFER), n: buf(nor, Float32Array, gl.ARRAY_BUFFER), i: buf(idx, Uint16Array, gl.ELEMENT_ARRAY_BUFFER), len: idx.length};
  })();

  /* ---- матрицы ---- */
  const mul = (a, b) => { const r = new Array(16); for (let c = 0; c < 4; c++) for (let w = 0; w < 4; w++) r[c*4+w] = a[w]*b[c*4] + a[4+w]*b[c*4+1] + a[8+w]*b[c*4+2] + a[12+w]*b[c*4+3]; return r; };
  const T = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  const Sc = (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1];
  const Rx = a => [1,0,0,0, 0,cos(a),sin(a),0, 0,-sin(a),cos(a),0, 0,0,0,1];
  const Ry = a => [cos(a),0,-sin(a),0, 0,1,0,0, sin(a),0,cos(a),0, 0,0,0,1];
  const Rz = a => [cos(a),sin(a),0,0, -sin(a),cos(a),0,0, 0,0,1,0, 0,0,0,1];
  const chain = (...m) => m.reduce(mul);
  const U = k => gl.getUniformLocation(pr, k);
  const um = U('m'), un = U('n'), uc = U('c'), us = U('shine'), uf = U('fur'), ug = U('glow'), ua = U('alpha');
  const ap = gl.getAttribLocation(pr, 'p'), an = gl.getAttribLocation(pr, 'q');
  gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(an);
  let root = T(0,0,0);
  const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16)/255);
  // draw(форма, цвет, позиция, размер, {r:[x,y,z], shine, fur, glow, alpha, parent})
  function draw(mesh, color, p, s, o = {}) {
    const r = o.r || [0,0,0];
    const m = chain(root, o.parent || T(0,0,0), T(...p), Rz(r[2]), Ry(r[1]), Rx(r[0]), Sc(...(typeof s === 'number' ? [s,s,s] : s)));
    const a = [m[0],m[1],m[2]], b = [m[4],m[5],m[6]], c = [m[8],m[9],m[10]];
    const x = (u, v) => [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    gl.uniformMatrix4fv(um, false, m); gl.uniformMatrix3fv(un, false, [...x(b,c), ...x(c,a), ...x(a,b)]);
    gl.uniform3fv(uc, hex(color)); gl.uniform1f(us, o.shine ?? .18); gl.uniform1f(uf, o.fur || 0); gl.uniform1f(ug, o.glow || 0); gl.uniform1f(ua, o.alpha ?? 1);
    gl.depthMask(!(o.alpha < 1));
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.p); gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.n); gl.vertexAttribPointer(an, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.i); gl.drawElements(gl.TRIANGLES, mesh.len, gl.UNSIGNED_SHORT, 0);
  }
  const star = (p, s, col = '#fff6b0') => { draw(ball, col, p, [s, s*.22, s*.22], {glow: 1}); draw(ball, col, p, [s*.22, s, s*.22], {glow: 1}); };
  const blinkAt = (t, w) => (t % 3.1 < .12 || (w > .3 && w < .6)) ? .15 : 1;

  /* ---- модели; t — время, w — всплеск после касания (1 → 0) ---- */
  const MODELS = {
    sweetheart(t, w) {
      const k = 1 + sin(t*2.6)*.025 + w*.1, m = chain(Ry(sin(t*.9)*.45 + w*TAU), Sc(k,k,k));
      draw(gemHeart === heart ? gemHeart : heart, '#f23a63', [0,0,0], .72, {parent: m, shine: 1});
      draw(box, '#ffc531', [0,-.08,0], [.66,.065,.3], {parent: m, shine: .8, r: [0,0,.42]});
      const b = chain(m, T(-.18,-.15,.4), Rz(.42), Sc(1.4,1.4,1.4));
      for (const s of [-1,1]) {
        draw(ball, '#ffd447', [s*.19,.02,0], [.2,.12,.07], {parent: b, shine: .9, r: [0,0,s*.35]});
        draw(ball, '#ffc531', [s*.11,-.2,0], [.065,.19,.05], {parent: b, shine: .8, r: [0,0,s*.55]});
      }
      draw(ball, '#ffb51f', [0,0,.05], .085, {parent: b, shine: 1});
      for (let i = 0; i < 4; i++) star([cos(i*2.4)*.68, sin(i*1.9)*.55+.1, .5], .11*max(0, sin(t*2.8+i*1.8)), '#ffffff');
    },
    box(t, w) {
      const m = chain(Ry(t*.7), Rz(sin(t*9)*.03*max(0, sin(t*1.4)))), o = {parent: m, shine: .3}, lift = w*sin(w*PI)*.4;
      draw(box, '#f2a31d', [0,-.3,0], [.5,.4,.5], o);
      draw(box, '#ffc43e', [0,.17+lift,0], [.57,.11,.57], o);
      for (const r of [0, PI/2]) { draw(box, '#e53750', [0,-.3,0], [.11,.405,.51], {parent: m, shine: .5, r: [0,r,0]});
        draw(box, '#e53750', [0,.17+lift,0], [.115,.116,.578], {parent: m, shine: .5, r: [0,r,0]}); }
      for (const s of [-1,1]) draw(ring, '#ff4d68', [s*.19,.4+lift,0], [.19,.13,.6], {parent: m, shine: .7, r: [0,0,s*.45]});
      draw(ball, '#e53750', [0,.32+lift,0], .1, o);
    },
    bouquet(t, w) {
      const m = Rz(sin(t*1.6)*.06), o = {parent: m};
      [['#ff5d8f',-.38,.3,.1], ['#ffc93c',0,.52,0], ['#c65bff',.38,.3,.05], ['#ff6a4d',-.18,.22,.3], ['#ff8fc0',.2,.2,.3]].forEach(([col, x, y, z], i) => {
        const len = Math.hypot(x, y+.6);
        draw(cyl, '#35a35a', [x/2,(y-.6)/2,z/2], [.028,len/2,.028], {parent: m, r: [0,0,-Math.atan2(x, y+.6)]});
        const h = chain(m, T(x,y,z), Rz(-x*.6 + sin(t*2+i)*.08));
        draw(cup, col, [0,.02,0], [.095,.13+w*.02,.095], {parent: h, shine: .4});
        for (let k = 0; k < 3; k++) { const a = k/3*TAU + i; draw(ball, col, [cos(a)*.1,.13,sin(a)*.1], [.065,.13,.065], {parent: h, shine: .4}); }
      });
      for (const s of [-1,1]) draw(ball, '#3fbf68', [s*.25,-.22,.12], [.09,.33,.04], {parent: m, r: [0,0,-s*.6]});
      draw(cone, '#f3ead8', [0,-.48,.06], [.27,.38,.27], {parent: m, r: [PI,0,0]});
      for (const s of [-1,1]) draw(ball, '#8e56e0', [s*.12,-.45,.3], [.13,.075,.05], {parent: m, r: [0,0,s*.4]});
    },
    ring(t, w) {
      const m = chain(Rx(.25), Ry(t*.9 + w*TAU));
      draw(ring, '#f4c04a', [0,-.2,0], [.5,.5,.9], {parent: m, shine: 1.1});
      draw(cup, '#f4c04a', [0,.33,0], [.13,.09,.13], {parent: m, shine: 1});
      draw(brilliant, '#7fe0ff', [0,.55,0], .25 + w*.05, {parent: m, shine: 1.2});
      for (let i = 0; i < 3; i++) star([[-.3,.35,.05][i], [.7,.55,.9][i], .3], .12*max(0, sin(t*3+i*2)), '#ffffff');
    },
    diamond(t, w) {
      const m = chain(T(0,.08,0), Rx(.22), Ry(t*.8 + w*TAU));
      draw(brilliant, '#41b6ff', [0,0,0], .75, {parent: m, shine: 1.2});
      for (let i = 0; i < 5; i++) star([cos(i*2.5)*.72, sin(i*1.9)*.55+.1, .5], .13*max(0, sin(t*2.6+i*1.7)), '#ffffff');
    },
    bear(t, w) {
      const F = '#b87230', L = '#f6cd8e', D = '#22110a', fur = {fur: 1, shine: .05}, br = 1 + sin(t*2.4)*.015;
      draw(ball, F, [0,-.36,0], [.42,.43*br,.34], fur); draw(ball, L, [0,-.38,.21], [.27,.29,.17], fur);
      draw(ball, F, [0,.34,0], [.46,.41,.39], fur); draw(ball, L, [0,.22,.33], [.22,.16,.15], fur);
      draw(ball, D, [0,.28,.47], [.08,.052,.05], {shine: .7}); draw(ball, D, [0,.16,.465], [.055,.02,.025]);
      for (const s of [-1,1]) {
        draw(ball, F, [s*.34,.68,-.02], [.17,.17,.1], fur); draw(ball, L, [s*.34,.68,.06], [.095,.095,.05], fur);
        const e = blinkAt(t, w);
        draw(ball, D, [s*.17,.42,.355], [.055,.068*e,.045], {shine: .8});
        const up = w*(2 + sin(t*14)*.35) + (s > 0 ? max(0, sin(t*1.3))*.5 : 0), ang = s*(.55 + up);
        draw(ball, F, [s*.36+sin(ang)*.17, -.11-cos(ang)*.19, .06], [.14,.27,.14], {...fur, r: [0,0,ang]});
        draw(ball, L, [s*.36+sin(ang)*.31, -.11-cos(ang)*.35, .12], [.08,.085,.07], fur);
        draw(ball, F, [s*.3,-.72,.17], [.2,.19,.25], fur); draw(ball, L, [s*.3,-.73,.4], [.11,.12,.045], fur);
        draw(ball, '#8e56e0', [s*.11,-.01,.34], [.12,.072,.05], {r: [0,0,s*.35]});
      }
      draw(ball, '#a776f0', [0,-.01,.37], .055);
      const tip = sin(t*2.2)*.05; // новогодняя шапка
      draw(cone, '#e3263f', [.05,.87,0], [.29,.19,.29], {shine: .25, r: [0,0,-.32]});
      draw(ball, '#ffffff', [-.01,.7,.02], [.34,.075,.32], {fur: 1, shine: .1, r: [0,0,-.12]});
      draw(ball, '#ffffff', [.13+tip,1.06,0], .085, {fur: 1, shine: .1});
    },
    rose(t, w) {
      const sway = Rz(sin(t*1.5)*.07), o = {parent: sway}, open = .5 + sin(t*1.2)*.08 + w*.45;
      draw(cyl, '#2f9e54', [0,-.38,0], [.045,.52,.045], o);
      for (const s of [-1,1]) draw(ball, '#3fbf68', [s*.22, -.34 - s*.1, .02], [.24,.1,.05], {parent: sway, r: [0,0,s*.55]});
      draw(cone, '#2f9e54', [0,.13,0], [.17,.1,.17], {parent: sway, r: [PI,0,0]});
      const head = mul(sway, chain(T(0,.42,0), Rx(.45), Ry(t*.5)));
      draw(ball, '#a80f30', [0,.02,0], [.17,.22,.17], {parent: head});
      [[5,.16,.17,'#d5193f'], [6,.27,.05,'#ee3457'], [7,.37,-.07,'#ff5d78']].forEach(([n, r, y, col], layer) => {
        for (let i = 0; i < n; i++) {
          const m = chain(head, Ry(i/n*TAU + layer*.6), T(0,y,r*(.75+open*.4)), Rx(open*(.3+layer*.35)));
          draw(ball, col, [0,0,0], [.17 + layer*.02, .23, .045], {parent: m, shine: .12});
        }
      });
      if (w > 0) for (let i = 0; i < 6; i++) star([cos(i)*(.9-w*.3), .4+sin(i)*.6, .3], .09*w, '#ffd0dc');
    },
    cake(t, w) {
      const o = {shine: .1};
      draw(cyl, '#dfe6f2', [0,-.72,0], [.8,.04,.8], {shine: .6});
      draw(cyl, '#f574a8', [0,-.46,0], [.66,.23,.66], o); draw(cyl, '#fff2df', [0,-.22,0], [.69,.05,.69], o);
      draw(cyl, '#ffa8cc', [0,.02,0], [.46,.2,.46], o); draw(cyl, '#fff2df', [0,.23,0], [.49,.045,.49], o);
      for (let i = 0; i < 14; i++) { const a = i/14*TAU, len = .07 + (i%3)*.035;
        draw(ball, '#fff2df', [cos(a)*.66, -.22-len*.5, sin(a)*.66], [.07,len,.07]); }
      for (let i = 0; i < 6; i++) { const a = i/6*TAU; draw(ball, '#e4223f', [cos(a)*.34, .32, sin(a)*.34], .085, {shine: .8}); }
      draw(cyl, '#4fb3ff', [0,.46,0], [.045,.2,.045]);
      const f = 1 + sin(t*17)*.12 + sin(t*31)*.07 + w*.8;
      draw(ball, '#ffa51f', [sin(t*11)*.012,.74,0], [.07,.12*f,.07], {glow: 1}); draw(ball, '#fff1a0', [0,.71,.04], [.035,.065*f,.035], {glow: 1});
    },
    racket(t, w) {
      const swing = sin(t*3)*.22 - w*sin(t*12)*.5, m = chain(T(.08,-.1,0), Rz(-.55 + swing), Ry(sin(t*1.3)*.4)), o = {parent: m, shine: .7};
      draw(ring, '#2f7df0', [0,.3,0], [.36,.45,.5], o); draw(ring, '#5ad8ff', [0,.3,0], [.31,.4,.3], o);
      for (let i = -3; i <= 3; i++) { const k = i/4, h = Math.sqrt(1-k*k);
        draw(cyl, '#eef6ff', [k*.34,.3,0], [.006,h*.43,.006], {parent: m, glow: .5});
        draw(cyl, '#eef6ff', [0,.3+k*.43,0], [.006,h*.34,.006], {parent: m, glow: .5, r: [0,0,PI/2]}); }
      for (const s of [-1,1]) draw(cyl, '#2f7df0', [s*.07,-.2,0], [.035,.14,.035], {parent: m, r: [0,0,s*.55]});
      draw(cyl, '#232b45', [0,-.55,0], [.085,.27,.085], {parent: m});
      for (let i = 0; i < 4; i++) draw(cyl, '#8e56e0', [0,-.73+i*.12,0], [.092,.018,.092], {parent: m});
      const h = abs(sin(t*3));
      draw(ball, '#d9f53a', [-.52, -.05+h*.62, .28], [.15, .15*(h < .1 ? .8 : 1), .15], {fur: .8, r: [t*4,t*3,0]});
      draw(ring, '#ffffff', [-.52, -.05+h*.62, .28], .152, {r: [t*4,t*3,0]});
    },
    orb(t, w) {
      draw(cyl, '#7a4a24', [0,-.72,0], [.5,.1,.5], {shine: .3}); draw(cup, '#e4b341', [0,-.55,0], [.25,.09,.25], {shine: .9});
      draw(ball, '#b48bff', [0,.02,0], .2 + sin(t*3)*.02 + w*.08, {glow: .8});
      for (let i = 0; i < 9; i++) { const a = t*(1+w*3) + i*.7, r = .28 + (i%3)*.09;
        star([cos(a)*r, sin(i*2.1+t)*.3+.05, sin(a)*r], .04 + .02*sin(t*5+i)); }
      draw(ball, '#8fd4ff', [0,.05,0], .58, {alpha: .2, shine: 1});
      draw(ball, '#ffffff', [-.24,.32,.48], [.09,.06,.02], {glow: 1});
    },
    cap(t, w) {
      const m = chain(Rx(.22), Ry(-.55 + sin(t*.9)*.45 + w*TAU)), o = {parent: m, shine: .35};
      draw(ball, '#6b3fd4', [0,-.02,0], [.56,.52,.56], o);
      draw(cyl, '#1b2040', [0,-.17,0], [.575,.11,.575], o);
      draw(cyl, '#4ff0ff', [0,-.07,0], [.582,.022,.582], {parent: m, glow: .7 + sin(t*5)*.3});
      draw(cyl, '#1b2040', [0,-.26,.5], [.45,.035,.42], {parent: m, shine: .5});
      draw(cyl, '#4ff0ff', [0,-.215,.55], [.3,.012,.27], {parent: m, glow: 1});
      draw(ball, '#4ff0ff', [0,.52,0], .075, {parent: m, glow: .8});
      for (let i = 0; i < 4; i++) draw(ring, '#9b74ef', [0,-.02,0], [.515,.48,.1], {parent: m, r: [0,i*PI/4,0]});
      star([0,.2,.56*1.02], .1, '#ffffff');
    },
    rocket(t, w) {
      const up = sin(t*2.2)*.07 + w*sin(w*PI)*.35, m = chain(T(0,up,0), Rz(-.38), Ry(t*1.4));
      draw(cyl, '#eef3fb', [0,0,0], [.27,.4,.27], {parent: m, shine: .7});
      draw(cone, '#f0455f', [0,.62,0], [.27,.23,.27], {parent: m, shine: .6});
      draw(cyl, '#8e56e0', [0,.36,0], [.278,.035,.278], {parent: m});
      draw(ring, '#cdd8ea', [0,.1,.265], .12, {parent: m, shine: 1}); draw(ball, '#3da6ff', [0,.1,.25], [.11,.11,.05], {parent: m, shine: 1});
      for (let i = 0; i < 3; i++) { const f = mul(m, Ry(i/3*TAU + .5));
        draw(box, '#f0455f', [.33,-.34,0], [.13,.17,.035], {parent: f, r: [0,0,.55]}); }
      draw(cyl, '#4a5573', [0,-.45,0], [.18,.06,.18], {parent: m});
      const f = 1 + sin(t*23)*.15 + w;
      draw(cone, '#ff8a1f', [0,-.52-.18*f,0], [.16,.19*f,.16], {parent: m, glow: 1, r: [PI,0,0]});
      draw(cone, '#ffe66b', [0,-.52-.11*f,0], [.09,.12*f,.09], {parent: m, glow: 1, r: [PI,0,0]});
      for (let i = 0; i < 5; i++) { const k = (t*.8 + i/5) % 1; star([sin(i*4)*.8, .9-k*1.8, -.3], .05*sin(k*PI), '#ffffff'); }
    },
    frog(t, w) {
      const G = '#f2b416', L = '#ffe58a', D = '#2b1a02', gold = {shine: .9};
      const hop = w > 0 ? sin((1-w)*PI*2)*.12 : 0, br = max(0, sin(t*2.8))*.5;
      const m = T(0, abs(hop), 0), o = {parent: m, shine: .9};
      draw(ball, G, [0,-.28,0], [.58,.43,.45], o); draw(ball, L, [0,-.37,.2], [.38,.3+br*.04,.3], {parent: m, shine: .5});
      draw(ball, G, [0,.06,.05], [.54,.33,.42], o);
      for (const s of [-1,1]) {
        draw(ball, G, [s*.29,.34,.12], .2, o);
        const e = blinkAt(t+.7, w);
        draw(ball, '#ffffff', [s*.29,.36,.27], [.13,.13*e,.07], {parent: m, shine: .6});
        draw(ball, D, [s*.28,.36,.335], [.07,.085*e,.03], {parent: m, shine: 1});
        draw(ball, '#ff9d5c', [s*.36,.02,.39], [.08,.05,.03], {parent: m});
        draw(ball, G, [s*.53,-.47,0], [.2,.23,.29], {parent: m, shine: .9, r: [0,0,-s*.5]});
        draw(ball, G, [s*.24,-.55,.36], [.09,.19,.1], {parent: m, shine: .9, r: [0,0,s*.3]});
        for (let i = -1; i <= 1; i++) draw(ball, L, [s*.29+i*.07,-.72,.4], [.05,.04,.1], gold);
      }
      for (let i = -5; i <= 5; i++) draw(ball, '#7a4a00', [i*.055, .02 + pow(i/5,2)*.09 - br*.01, .47-pow(i/5,2)*.05], .022, {parent: m});
      const crown = mul(m, chain(T(0,.55+hop*.4,0), Ry(t)));
      draw(cyl, '#ffd83d', [0,0,0], [.17,.06,.17], {parent: crown, shine: 1});
      for (let i = 0; i < 5; i++) { const a = i/5*TAU; draw(cone, '#ffd83d', [cos(a)*.14,.13,sin(a)*.14], [.055,.09,.055], {parent: crown, shine: 1});
        draw(ball, i%2 ? '#ff4766' : '#4fb3ff', [cos(a)*.14,.23,sin(a)*.14], .032, {parent: crown, shine: 1}); }
    },
    cup(t, w) {
      const G = '#f6b91d', m = Ry(sin(t*1.1)*.55 + w*TAU), o = {parent: m, shine: 1};
      draw(box, '#5a3418', [0,-.68,0], [.36,.14,.36], {parent: m, shine: .3});
      draw(box, '#ffd84a', [0,-.68,.36], [.18,.06,.012], o);
      draw(cyl, G, [0,-.5,0], [.25,.05,.25], o); draw(cyl, G, [0,-.33,0], [.07,.15,.07], o); draw(ball, G, [0,-.33,0], [.12,.09,.12], o);
      draw(cup, G, [0,.12,0], [.28,.3,.28], o); draw(ball, G, [0,-.17,0], [.28,.14,.28], o);
      draw(ring, '#ffe17a', [0,.42,0], [.43,.43,.45], {parent: m, shine: 1, r: [PI/2,0,0]});
      draw(cyl, '#b97f07', [0,.4,0], [.38,.012,.38], o);
      for (const s of [-1,1]) draw(ring, G, [s*.43,.14,0], [.2,.24,.55], o);
      const f = chain(m, T(0,.12,.385));
      draw(ball, '#fff4bf', [0,0,0], [.035,.16,.02], {parent: f, glow: .7});
      for (const a of [-1.05, 1.05]) draw(ball, '#fff4bf', [0,0,0], [.035,.16,.02], {parent: f, glow: .7, r: [0,0,a]});
      for (let i = 0; i < 4; i++) { const k = (t*.6 + i*.27) % 1; star([[-.6,.6,-.45,.5][i], [.6,.45,-.2,-.35][i], .3], .11*sin(k*PI)); }
    },
    heart(t, w) {
      const k = (t*1.25) % 1, beat = 1 + (k < .14 ? sin(k/.14*PI)*.09 : k < .32 ? sin((k-.14)/.18*PI)*.05 : 0) + w*.12;
      const m = chain(Ry(sin(t*.9)*.6 + w*TAU), Sc(beat,beat,beat));
      draw(gemHeart, '#35b9ff', [0,0,0], .74, {parent: m, shine: 1.1});
      draw(gemHeart, '#c8f4ff', [0,0,0], .8, {parent: m, shine: 1, alpha: .18});
      for (let i = 0; i < 6; i++) { const s = max(0, sin(t*3 + i*1.9)); star([cos(i*2.4)*.66, sin(i*1.7)*.6, .5], .12*s, '#ffffff'); }
    }
  };

  /* ---- отрисовка всех видимых карточек ---- */
  const state = new WeakMap();
  const get = cv => { let s = state.get(cv); if (!s) state.set(cv, s = {tap: performance.now(), spin: 0}); return s; };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  function paint(cv, now) {
    const model = MODELS[cv.dataset.g3d]; if (!model) return;
    const r = cv.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
    const px = Math.min(360, Math.round(r.width * Math.min(devicePixelRatio, 2)));
    if (cv.width !== px) cv.width = cv.height = px;
    const s = get(cv), calm = document.documentElement.classList.contains('calm');
    const t = calm ? 1 : now / 1000, w = calm ? 0 : Math.max(0, 1 - (now - s.tap) / 1600);
    gl.viewport(0, 0, px, px); gl.depthMask(true); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    root = chain(T(0, calm ? 0 : sin(t*1.8)*.025, 0), Sc(.9,.9,.9), Ry(s.spin + (cv.dataset.g3d === 'rocket' ? 0 : sin(t*.8)*.18)));
    model(t, w);
    const c = cv.getContext('2d'); c.clearRect(0, 0, px, px);
    c.drawImage(src, 0, src.height - px, px, px, 0, 0, px, px);
    s.drawn = true;
  }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden || now - last < 33) return;       // около 30 кадров в секунду
    last = now;
    // при открытом окне то, что под ним, не перерисовываем
    const scope = document.getElementById('modal') || document;
    scope.querySelectorAll('canvas[data-g3d]').forEach(cv => paint(cv, now));
  }
  requestAnimationFrame(loop);

  let drag = null;
  document.addEventListener('pointerdown', e => { const cv = e.target.closest?.('canvas[data-g3d]'); if (cv) drag = {cv, x: e.clientX, spin: get(cv).spin}; });
  document.addEventListener('pointermove', e => { if (drag && drag.cv.closest('.stage')) get(drag.cv).spin = drag.spin + (e.clientX - drag.x) * .014; });
  document.addEventListener('pointerup', e => { if (drag && Math.abs(e.clientX - drag.x) < 8) get(drag.cv).tap = performance.now(); drag = null; });
  document.addEventListener('pointercancel', () => drag = null);
  return {ok: true};
})();
