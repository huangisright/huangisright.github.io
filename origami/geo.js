// 方塊摺學：三種立體的點、線、面（邊長 1，中心在原點）
// 每個模型回傳 { verts:[[x,y,z]], faces:[[頂點編號…]]（逆時針朝外）, edges:[[i,j]] }

const C = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const CUBE_FACES = [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const center = v => v.map(p => sub(p,[.5,.5,.5]));

function edgesOf(faces){
  const s = new Map();
  for (const f of faces) for (let i=0;i<f.length;i++){
    const a=f[i], b=f[(i+1)%f.length], k=a<b?a+','+b:b+','+a;
    if (a!==b) s.set(k,[Math.min(a,b),Math.max(a,b)]);
  }
  return [...s.values()];
}

export function cube(){
  return { verts: center(C), faces: CUBE_FACES.map(f=>f.slice()), edges: edgesOf(CUBE_FACES) };
}

// 哥倫布方塊：把頂點 6（右上前方那個角，一開始正對鏡頭）壓進去。
// k = 1 時，凹進去的尖點是原頂點對三個鄰點所在平面的鏡像。
export function columbus(k=1, v=6){
  const nb = C.map((_,j)=>j).filter(j=>dot(sub(C[v],C[j]),sub(C[v],C[j]))===1);
  const [a,b,d] = nb.map(j=>C[j]);
  let n = cross(sub(b,a), sub(d,a)); n = mul(n, 1/Math.sqrt(dot(n,n)));
  const mirror = sub(C[v], mul(n, 2*dot(sub(C[v],a),n)));
  const verts = C.map(p=>p.slice()); verts[v] = add(C[v], mul(sub(mirror,C[v]), k));
  const faces = [];
  for (const f of CUBE_FACES){
    const i = f.indexOf(v);
    if (i < 0) { faces.push(f.slice()); continue; }
    const p = f[(i+3)%4], q = f[(i+1)%4], o = f[(i+2)%4];
    faces.push([q, o, p]);            // 這一面剩下沒摺進去的一半
    faces.push([q, p, v]);            // 摺進去的那一半
  }
  return { verts: center(verts), faces, edges: edgesOf(faces), apexIndex: v, base: nb };
}

// 切角：每個角沿三條邊各切掉 d（0 < d ≤ 0.5）。d = 0.5 時是截半立方體
export function truncated(d){
  if (d <= 1e-6) return cube();
  const pts = [], idx = new Map();
  const key = p => p.map(x=>Math.round(x*1e6)).join(',');
  const pid = p => { const k=key(p); if(!idx.has(k)){ idx.set(k,pts.length); pts.push(p); } return idx.get(k); };
  const along = (i,j) => pid(add(C[i], mul(sub(C[j],C[i]), d)));  // 從頂點 i 往 j 走 d
  const faces = [];
  for (const f of CUBE_FACES){
    const poly = [];
    for (let i=0;i<4;i++){
      const p=f[(i+3)%4], c=f[i], n=f[(i+1)%4];
      poly.push(along(c,p), along(c,n));
    }
    const clean = poly.filter((x,i)=>x!==poly[(i+1)%poly.length]);
    faces.push(clean);
  }
  const nbr = i => C.map((_,j)=>j).filter(j=>dot(sub(C[i],C[j]),sub(C[i],C[j]))===1);
  for (let i=0;i<8;i++){
    const [x,y,z] = nbr(i).map(j=>along(i,j));
    let tri = [x,y,z];
    // 讓三角形朝外：法向量和「從立體中心指向頂點」同方向
    const nn = cross(sub(pts[y],pts[x]), sub(pts[z],pts[x]));
    if (dot(nn, sub(C[i],[.5,.5,.5])) < 0) tri = [x,z,y];
    faces.push(tri);
  }
  return { verts: center(pts), faces, edges: edgesOf(faces) };
}

export const euler = m => m.verts.length - m.edges.length + m.faces.length;
