import * as THREE from "three";

/*
 * A spinning rim made from the car's own (wheel-blur.ts): what the rim looks like averaged round its axle. The rim's
 * triangles are drawn once, in software, as seen from outside the car (the outermost surface wins); then for each
 * radius it takes the share of the circle that is covered (the ring's opacity), the mean colour there and the mean
 * depth. That gives a surface of revolution with colour and opacity per vertex: a bright lip stays a bright ring, spokes
 * become a soft band with the brake disc showing through, a hub or a wheel cover stays solid. No textures, so the AI
 * field's pool instances it.
 */

/** Rings from the axle to the rim's edge, and segments round the circle */
const RINGS = 32;
const SEGMENTS = 32;
/** The software picture's side (px) across the rim's diameter */
const GRID = 128;
/** A texture is read back no larger than this (px) */
const TEXEL_SIDE = 256;
/** A ring covered less than this is left out of the mesh */
const BARE = 0.03;
/** A textured rim whose picture can't be read, on a car that names no colour for it: a dark metal (linear) */
const DARK_METAL: readonly [number, number, number] = [0.07, 0.07, 0.075];

export interface RimPart {
  mesh: THREE.Mesh;
  /** The mesh in its wheel's spin frame (the axle is X) */
  toSpin: THREE.Matrix4;
}

export interface RimLook {
  /** The ring mesh, in the spin frame. Shared by every wheel that looks the same: not to be changed */
  geometry: THREE.BufferGeometry;
  metalness: number;
  roughness: number;
}

export interface RimOptions {
  isLeft: boolean;
  /** Nothing past this radius (m) is rim */
  limitM: number;
  /** The rim's colour where the car's file names one, for a picture that can't be read (linear) */
  colour?: readonly [number, number, number];
}

interface Texels {
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}

const texelCache = new WeakMap<object, Texels | null>();

/** A texture's pixels, smaller: from its own array, or drawn once on a 2D canvas. Null: can't be read cheaply */
function texelsOf(map: THREE.Texture): Texels | null {
  if ((map as THREE.CompressedTexture).isCompressedTexture) return null;
  const image = map.image as (CanvasImageSource & { width: number; height: number; data?: unknown }) | null | undefined;
  // Not decoded yet: asked again next time
  if (!image || !(image.width > 0) || !(image.height > 0)) return null;
  const cached = texelCache.get(image);
  if (cached !== undefined) return cached;
  let out: Texels | null = null;
  const data = image.data;
  if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) {
    if (data.length === image.width * image.height * 4) out = { data, width: image.width, height: image.height };
  } else if (typeof OffscreenCanvas !== "undefined" || typeof document !== "undefined") {
    try {
      const width = Math.min(TEXEL_SIDE, image.width);
      const height = Math.min(TEXEL_SIDE, image.height);
      const canvas =
        typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height });
      const ctx = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D | null;
      if (ctx) {
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, width, height);
        out = { data: ctx.getImageData(0, 0, width, height).data, width, height };
      }
    } catch {
      out = null;
    }
  }
  texelCache.set(image, out);
  return out;
}

const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) LINEAR[i] = new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r;

function wrap(t: number, mode: THREE.Wrapping): number {
  if (mode === THREE.ClampToEdgeWrapping) return Math.min(Math.max(t, 0), 1);
  if (mode === THREE.MirroredRepeatWrapping) {
    const m = t - 2 * Math.floor(t / 2);
    return m > 1 ? 2 - m : m;
  }
  return t - Math.floor(t);
}

/** The software picture: per pixel the outermost depth and that surface's colour and finish */
const depth = new Float32Array(GRID * GRID);
const shade = new Float32Array(GRID * GRID * 5);

function drawPart(part: RimPart, s: number, radius: number, colour: readonly [number, number, number] | undefined): void {
  const geometry = part.mesh.geometry;
  const position = geometry.getAttribute("position");
  if (!position) return;
  const index = geometry.getIndex();
  const count = index ? index.count : position.count;
  const k = GRID / (2 * radius);
  const e = part.toSpin.elements;
  // Every vertex once: its pixel place and its depth outwards
  const px = new Float32Array(position.count);
  const py = new Float32Array(position.count);
  const out = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    px[i] = (e[2] * x + e[6] * y + e[10] * z + e[14] + radius) * k;
    py[i] = (e[1] * x + e[5] * y + e[9] * z + e[13] + radius) * k;
    out[i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * s;
  }
  // A mirrored transform turns the winding round
  const turned = part.toSpin.determinant() < 0 ? -1 : 1;
  const materials = Array.isArray(part.mesh.material) ? part.mesh.material : [part.mesh.material];
  const groups = Array.isArray(part.mesh.material) && geometry.groups.length ? geometry.groups : [{ start: 0, count, materialIndex: 0 }];
  for (const group of groups) {
    const material = materials[group.materialIndex ?? 0] as THREE.MeshStandardMaterial | undefined;
    if (!material || material.visible === false) continue;
    const map = material.map ?? null;
    const texels = map ? texelsOf(map) : null;
    const uv = map ? geometry.getAttribute(map.channel > 0 ? `uv${map.channel}` : "uv") : undefined;
    const tint = material.color;
    let r = tint?.r ?? 1;
    let g = tint?.g ?? 1;
    let b = tint?.b ?? 1;
    const sampled = texels !== null && uv !== undefined;
    if (map && !sampled) [r, g, b] = colour ?? DARK_METAL;
    let m: THREE.Matrix3 | null = null;
    if (sampled) {
      if (map!.matrixAutoUpdate) map!.updateMatrix();
      m = map!.matrix;
    }
    const srgb = map?.colorSpace === THREE.SRGBColorSpace;
    const holed = material.transparent || material.alphaTest > 0;
    const cut = material.alphaTest > 0 ? material.alphaTest : 0.5;
    const vertexColour = material.vertexColors ? geometry.getAttribute("color") : undefined;
    const metalness = material.metalnessMap ? Math.min(material.metalness ?? 0, 0.4) : (material.metalness ?? 0);
    const roughness = material.roughnessMap ? 0.5 : (material.roughness ?? 0.5);
    const end = Math.min(group.start + group.count, count);
    for (let t = group.start; t + 2 < end; t += 3) {
      const i0 = index ? index.getX(t) : t;
      const i1 = index ? index.getX(t + 1) : t + 1;
      const i2 = index ? index.getX(t + 2) : t + 2;
      const x0 = px[i0];
      const y0 = py[i0];
      const ax = px[i1] - x0;
      const ay = py[i1] - y0;
      const bx = px[i2] - x0;
      const by = py[i2] - y0;
      // Twice the area seen along the axle: its sign is the side of the face turned to +X
      const area = ay * bx - ax * by;
      if (area === 0) continue;
      const front = area * s * turned > 0;
      if (material.side !== THREE.DoubleSide && front !== (material.side === THREE.FrontSide)) continue;
      const left = Math.max(0, Math.ceil(Math.min(x0, px[i1], px[i2]) - 0.5));
      const right = Math.min(GRID - 1, Math.floor(Math.max(x0, px[i1], px[i2]) - 0.5));
      const bottom = Math.max(0, Math.ceil(Math.min(y0, py[i1], py[i2]) - 0.5));
      const top = Math.min(GRID - 1, Math.floor(Math.max(y0, py[i1], py[i2]) - 0.5));
      for (let row = bottom; row <= top; row++) {
        for (let col = left; col <= right; col++) {
          const qx = col + 0.5 - x0;
          const qy = row + 0.5 - y0;
          const w1 = (qy * bx - qx * by) / area;
          const w2 = (qx * ay - qy * ax) / area;
          const w0 = 1 - w1 - w2;
          if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
          const d = w0 * out[i0] + w1 * out[i1] + w2 * out[i2];
          const p = row * GRID + col;
          if (d <= depth[p]) continue;
          let cr = r;
          let cg = g;
          let cb = b;
          let alpha = material.opacity;
          if (sampled) {
            const u = w0 * uv.getX(i0) + w1 * uv.getX(i1) + w2 * uv.getX(i2);
            const v = w0 * uv.getY(i0) + w1 * uv.getY(i1) + w2 * uv.getY(i2);
            const me = m!.elements;
            const tu = wrap(me[0] * u + me[3] * v + me[6], map!.wrapS);
            let tv = wrap(me[1] * u + me[4] * v + me[7], map!.wrapT);
            if (map!.flipY) tv = 1 - tv;
            const texel =
              4 * (Math.min(texels.height - 1, Math.floor(tv * texels.height)) * texels.width + Math.min(texels.width - 1, Math.floor(tu * texels.width)));
            const data = texels.data;
            cr *= srgb ? LINEAR[data[texel]] : data[texel] / 255;
            cg *= srgb ? LINEAR[data[texel + 1]] : data[texel + 1] / 255;
            cb *= srgb ? LINEAR[data[texel + 2]] : data[texel + 2] / 255;
            alpha *= data[texel + 3] / 255;
          }
          if (vertexColour) {
            cr *= w0 * vertexColour.getX(i0) + w1 * vertexColour.getX(i1) + w2 * vertexColour.getX(i2);
            cg *= w0 * vertexColour.getY(i0) + w1 * vertexColour.getY(i1) + w2 * vertexColour.getY(i2);
            cb *= w0 * vertexColour.getZ(i0) + w1 * vertexColour.getZ(i1) + w2 * vertexColour.getZ(i2);
          }
          if (holed && alpha < cut) continue;
          depth[p] = d;
          shade[p * 5] = cr;
          shade[p * 5 + 1] = cg;
          shade[p * 5 + 2] = cb;
          shade[p * 5 + 3] = metalness;
          shade[p * 5 + 4] = roughness;
        }
      }
    }
  }
}

/** The farthest any of the parts reaches from the axle (m) */
export function rimReach(parts: readonly RimPart[]): number {
  let reach = 0;
  for (const part of parts) {
    const position = part.mesh.geometry.getAttribute("position");
    if (!position) continue;
    const e = part.toSpin.elements;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const u = e[1] * x + e[5] * y + e[9] * z + e[13];
      const v = e[2] * x + e[6] * y + e[10] * z + e[14];
      reach = Math.max(reach, u * u + v * v);
    }
  }
  return Math.sqrt(reach);
}

/** A round part no wider than this share of the rim, and no narrower than that one, lies behind it: a brake disc */
const BEHIND_WIDEST = 0.85;
const BEHIND_NARROWEST = 0.35;
/** ...covering this much of its outer band (from this share of its reach), set this far in from the rim's face (m) */
const BEHIND_BAND = 0.65;
const BEHIND_ROUND = 0.85;
const BEHIND_INSET_M = 0.01;

/**
 * The parts that are not the rim though the model files them with it: round, solid and set in behind its face, the
 * brake discs of the models that don't name theirs. A round part looks the same still as spinning, so they stay as they
 * are and show through the spokes; averaged in with them, they would close the rim into a plate.
 */
export function behindRim(parts: readonly RimPart[], isLeft: boolean): Set<RimPart> {
  const found = new Set<RimPart>();
  const s = isLeft ? 1 : -1;
  const radius = rimReach(parts);
  if (parts.length < 2 || !(radius > 0.05)) return found;
  const v = new THREE.Vector3();
  // Each part's reach, and how far out along the axle its outer band comes (a disc's hat stands proud of its ring)
  const extent = parts.map((part) => {
    const position = part.mesh.geometry.getAttribute("position");
    const at: number[] = [];
    for (let i = 0; position && i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(part.toSpin);
      at.push(Math.hypot(v.y, v.z), v.x * s);
    }
    let outer = 0;
    for (let i = 0; i < at.length; i += 2) outer = Math.max(outer, at[i]);
    let face = -Infinity;
    let band = -Infinity;
    for (let i = 0; i < at.length; i += 2) {
      face = Math.max(face, at[i + 1]);
      if (at[i] >= BEHIND_BAND * outer) band = Math.max(band, at[i + 1]);
    }
    return { outer, face, band };
  });
  const face = Math.max(...extent.map((e) => e.face));
  parts.forEach((part, k) => {
    const { outer, band } = extent[k];
    if (outer > BEHIND_WIDEST * radius || outer < BEHIND_NARROWEST * radius || band > face - BEHIND_INSET_M) return;
    depth.fill(-Infinity);
    drawPart(part, s, radius, undefined);
    const scale = GRID / 2 / radius;
    let total = 0;
    let covered = 0;
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const r = Math.hypot(col + 0.5 - GRID / 2, row + 0.5 - GRID / 2) / scale;
        if (r < BEHIND_BAND * outer || r > 0.97 * outer) continue;
        total++;
        if (depth[row * GRID + col] !== -Infinity) covered++;
      }
    }
    if (total && covered >= BEHIND_ROUND * total) found.add(part);
  });
  return found.size === parts.length ? new Set() : found;
}

function buildRim(parts: readonly RimPart[], options: RimOptions): RimLook | null {
  const s = options.isLeft ? 1 : -1;
  const radius = Math.min(rimReach(parts), options.limitM);
  if (!(radius > 0.05)) return null;
  depth.fill(-Infinity);
  for (const part of parts) drawPart(part, s, radius, options.colour);

  const total = new Float32Array(RINGS);
  const covered = new Float32Array(RINGS);
  const sum = new Float32Array(RINGS * 4);
  let metalness = 0;
  let roughness = 0;
  let pixels = 0;
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const ring = Math.floor((Math.hypot(col + 0.5 - GRID / 2, row + 0.5 - GRID / 2) / (GRID / 2)) * RINGS);
      if (ring >= RINGS) continue;
      total[ring]++;
      const p = row * GRID + col;
      if (depth[p] === -Infinity) continue;
      covered[ring]++;
      sum[ring * 4] += shade[p * 5];
      sum[ring * 4 + 1] += shade[p * 5 + 1];
      sum[ring * 4 + 2] += shade[p * 5 + 2];
      sum[ring * 4 + 3] += depth[p];
      metalness += shade[p * 5 + 3];
      roughness += shade[p * 5 + 4];
      pixels++;
    }
  }
  if (pixels === 0) return null;
  // (a bare ring takes its nearest covered neighbour's colour and depth: its opacity is zero all the same)
  const nearest = (ring: number): number => {
    for (let d = 0; d < RINGS; d++) {
      if (ring - d >= 0 && covered[ring - d] > 0) return ring - d;
      if (ring + d < RINGS && covered[ring + d] > 0) return ring + d;
    }
    return ring;
  };

  // Vertex rings: the axle, each ring's middle, the edge
  const rows = RINGS + 2;
  const round = SEGMENTS + 1;
  const positions = new Float32Array(rows * round * 3);
  const normals = new Float32Array(rows * round * 3);
  const colours = new Float32Array(rows * round * 4);
  const uvs = new Float32Array(rows * round * 2);
  const depthOf = new Float32Array(rows);
  const opacityOf = new Float32Array(rows);
  for (let row = 0; row < rows; row++) {
    const ring = Math.min(RINGS - 1, Math.max(0, row - 1));
    const from = nearest(ring);
    const n = Math.max(1, covered[from]);
    const r = row === 0 ? 0 : row === rows - 1 ? radius : ((row - 0.5) / RINGS) * radius;
    // (a millimetre proud of the rim it stands in for)
    const x = s * (sum[from * 4 + 3] / n + 0.001);
    depthOf[row] = s * x;
    opacityOf[row] = covered[ring] / Math.max(1, total[ring]);
    for (let seg = 0; seg < round; seg++) {
      const a = (seg / SEGMENTS) * Math.PI * 2;
      const i = row * round + seg;
      positions.set([x, r * Math.cos(a), r * Math.sin(a)], i * 3);
      normals.set([s, 0, 0], i * 3);
      colours.set([sum[from * 4] / n, sum[from * 4 + 1] / n, sum[from * 4 + 2] / n, opacityOf[row]], i * 4);
      uvs.set([0.5 + (0.5 * r * Math.sin(a)) / radius, 0.5 + (0.5 * r * Math.cos(a)) / radius], i * 2);
    }
  }
  // Deepest band first: the lip and the hub blend over what lies behind them
  const bands = Array.from({ length: rows - 1 }, (_, i) => i)
    .filter((i) => Math.max(opacityOf[i], opacityOf[i + 1]) >= BARE)
    .sort((a, b) => depthOf[a] + depthOf[a + 1] - depthOf[b] - depthOf[b + 1]);
  const indices: number[] = [];
  for (const band of bands) {
    for (let seg = 0; seg < SEGMENTS; seg++) {
      const a = band * round + seg;
      const b = a + round;
      // Front faces outwards, on either side of the car
      if (s > 0) indices.push(a, b, b + 1, a, b + 1, a + 1);
      else indices.push(a, b + 1, b, a, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 4));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const step = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10;
  return { geometry, metalness: step(metalness / pixels, 0, 0.6), roughness: step(roughness / pixels, 0.3, 0.8) };
}

/** Looks made, by the first part's geometry (so they go with its model) and everything else that shapes them */
const looks = new WeakMap<THREE.BufferGeometry, Map<string, RimLook | null>>();

/**
 * The rim's averaged look, made once for a model's wheel in a livery: every rig of it (the AI field's) gets the same
 * geometry, so the pool draws them all at once. Null: no rim to be seen
 */
export function rimLook(parts: readonly RimPart[], options: RimOptions): RimLook | null {
  if (!parts.length) return null;
  const key = [
    options.isLeft ? "L" : "R",
    options.limitM.toFixed(3),
    options.colour?.join(",") ?? "",
    ...parts.map((part) => {
      const materials = (Array.isArray(part.mesh.material) ? part.mesh.material : [part.mesh.material]) as THREE.MeshStandardMaterial[];
      return [
        part.mesh.geometry.uuid,
        part.toSpin.elements.map((v) => Math.round(v * 1000)).join(","),
        ...materials.map((m) => `${m.color?.getHex()}/${m.map?.source.uuid ?? ""}/${m.map?.source.version ?? ""}`),
      ].join("|");
    }),
  ].join(";");
  let made = looks.get(parts[0].mesh.geometry);
  if (!made) looks.set(parts[0].mesh.geometry, (made = new Map()));
  let look = made.get(key);
  if (look === undefined) made.set(key, (look = buildRim(parts, options)));
  return look;
}
