import * as THREE from 'three';

export function assetKey(object) {
  if (object.type === 'house' && (object.variant === 1 || object.variant === 2)) return `house:${object.variant}`;
  if (object.type !== 'cactus') return object.type;
  let hash = 2166136261;
  for (const char of object.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return `cactus:${hash % 3}`;
}

export function createAssets() {
  const material = (color, extra = {}) => new THREE.MeshStandardMaterial({
    color, flatShading: true, roughness: 0.9, ...extra,
  });
  const materials = {
    bark: material(0x50433c), pine: material(0x245c4c), tip: material(0x387e60),
    snow: material(0xeffaf6), wood: material(0x735a4b), roof: material(0xbd5c59),
    window: new THREE.MeshBasicMaterial({ color: 0xa9b6b3, toneMapped: false }),
    leaf: material(0x59a254), leafTip: material(0x99c76a), rock: material(0x8d9997),
    petals: material(0xe981ac), petalsAlt: material(0xa18cda),
    pollen: material(0xffd46d), mushroom: material(0xe66c59),
    cream: material(0xf3e2c4),
  };
  const parts = [];
  function part(type, geometry, mat, position = [0, 0, 0], scale = [1, 1, 1], snow = false, key = type) {
    const local = new THREE.Object3D();
    local.position.fromArray(position);
    local.scale.fromArray(scale);
    local.updateMatrix();
    parts.push({ type, key, geometry, mat, local: local.matrix.clone(), mesh: null, snow });
  }
  part('tree', new THREE.CylinderGeometry(0.018, 0.025, 0.2, 5), materials.bark, [0, 0.1, 0]);
  for (let i = 0; i < 3; i++) {
    const size = 1 - i * 0.22;
    part('tree', new THREE.ConeGeometry(0.115, 0.24, 6), i === 2 ? materials.tip : materials.pine, [0, 0.21 + i * 0.09, 0], [size, size, size]);
    part('tree', new THREE.ConeGeometry(0.093, 0.185, 6), materials.snow, [0, 0.255 + i * 0.09, 0], [size, size, size], true);
  }
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.17, 0);
  roofShape.lineTo(0, 0.15);
  roofShape.lineTo(0.17, 0);
  roofShape.closePath();
  const roof = new THREE.ExtrudeGeometry(roofShape, { depth: 0.29, bevelEnabled: false });
  part('house', new THREE.BoxGeometry(0.29, 0.2, 0.25), materials.wood, [0, 0.1, 0]);
  part('house', roof, materials.roof, [0, 0.2, -0.145]);
  part('house', roof, materials.snow, [0, 0.22, -0.145], [1.02, 0.94, 1], true);
  part('house', new THREE.BoxGeometry(0.06, 0.15, 0.06), materials.bark, [0.09, 0.32, -0.05]);
  part('house', new THREE.BoxGeometry(0.08, 0.02, 0.08), materials.snow, [0.09, 0.4, -0.05], [1, 1, 1], true);
  part('house', new THREE.BoxGeometry(0.06, 0.11, 0.012), materials.bark, [-0.065, 0.055, 0.13]);
  part('house', new THREE.BoxGeometry(0.065, 0.06, 0.015), materials.window, [0.064, 0.13, 0.13]);
  part('house', new THREE.BoxGeometry(0.006, 0.065, 0.018), materials.bark, [0.064, 0.13, 0.14]);
  part('house', new THREE.BoxGeometry(0.07, 0.006, 0.018), materials.bark, [0.064, 0.13, 0.14]);
  part('house', new THREE.CylinderGeometry(0.11, 0.12, 0.16, 8), materials.wood, [0, 0.08, 0], [1, 1, 1], false, 'house:1');
  part('house', new THREE.ConeGeometry(0.145, 0.16, 8), materials.roof, [0, 0.22, 0], [1, 1, 1], false, 'house:1');
  part('house', new THREE.ConeGeometry(0.12, 0.08, 8), materials.snow, [0, 0.28, 0], [1, 1, 1], true, 'house:1');
  part('house', new THREE.CylinderGeometry(0.023, 0.027, 0.085, 6), materials.bark, [0.065, 0.325, 0], [1, 1, 1], false, 'house:1');
  part('house', new THREE.CylinderGeometry(0.028, 0.028, 0.012, 6), materials.snow, [0.065, 0.372, 0], [1, 1, 1], true, 'house:1');
  part('house', new THREE.BoxGeometry(0.045, 0.09, 0.02), materials.bark, [0, 0.05, 0.12], [1, 1, 1], false, 'house:1');
  part('house', new THREE.BoxGeometry(0.04, 0.04, 0.02), materials.window, [0.06, 0.11, 0.105], [1, 1, 1], false, 'house:1');
  part('house', new THREE.BoxGeometry(0.3, 0.13, 0.16), materials.wood, [0, 0.065, 0], [1, 1, 1], false, 'house:2');
  part('house', new THREE.BoxGeometry(0.32, 0.07, 0.18), materials.roof, [0, 0.15, 0], [1, 1, 1], false, 'house:2');
  part('house', new THREE.BoxGeometry(0.26, 0.025, 0.12), materials.snow, [0, 0.19, 0], [1, 1, 1], true, 'house:2');
  part('house', new THREE.BoxGeometry(0.045, 0.1, 0.045), materials.bark, [0.09, 0.2, 0], [1, 1, 1], false, 'house:2');
  part('house', new THREE.BoxGeometry(0.06, 0.08, 0.02), materials.window, [-0.04, 0.07, -0.09], [1, 1, 1], false, 'house:2');

  part('broadleaf', new THREE.CylinderGeometry(0.024, 0.04, 0.3, 5), materials.bark, [0, 0.15, 0]);
  part('broadleaf', new THREE.IcosahedronGeometry(0.155, 0), materials.leaf, [-0.02, 0.37, 0], [1.05, 1.18, 0.95]);
  part('broadleaf', new THREE.DodecahedronGeometry(0.115, 0), materials.leafTip, [0.075, 0.34, 0.03]);
  part('broadleaf', new THREE.IcosahedronGeometry(0.147, 0), materials.snow, [-0.02, 0.445, 0], [1.03, 0.45, 0.94], true);
  part('broadleaf', new THREE.DodecahedronGeometry(0.11, 0), materials.snow, [0.075, 0.39, 0.03], [1, 0.4, 1], true);

  for (const [i, x, z, h] of [[0, -0.032, 0, 0.1], [1, 0.035, 0.025, 0.075], [2, 0, -0.04, 0.085]]) {
    part('flowers', new THREE.CylinderGeometry(0.0035, 0.0045, h, 4), materials.pine, [x, h / 2, z]);
    part('flowers', new THREE.OctahedronGeometry(0.02), materials.tip, [x + 0.012, h * 0.5, z], [1, 0.25, 0.6]);
    for (let j = 0; j < 5; j++) {
      const a = j / 5 * Math.PI * 2;
      part('flowers', new THREE.IcosahedronGeometry(0.015, 0), i === 1 ? materials.petalsAlt : materials.petals,
        [x + Math.cos(a) * 0.018, h, z + Math.sin(a) * 0.018], [1, 0.38, 1]);
    }
    part('flowers', new THREE.SphereGeometry(0.009, 5, 3), materials.pollen, [x, h + 0.005, z], [1, 0.65, 1]);
  }
  part('rock', new THREE.IcosahedronGeometry(0.13, 0), materials.rock, [0, 0.078, 0], [1.05, 0.75, 0.9]);
  part('rock', new THREE.IcosahedronGeometry(0.12, 0), materials.snow, [0, 0.119, 0], [1.04, 0.35, 0.9], true);

  part('mushroom', new THREE.CylinderGeometry(0.017, 0.025, 0.12, 6), materials.cream, [0, 0.06, 0]);
  part('mushroom', new THREE.CylinderGeometry(0.082, 0.082, 0.013, 8), materials.cream, [0, 0.12, 0]);
  part('mushroom', new THREE.SphereGeometry(0.084, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), materials.mushroom, [0, 0.122, 0], [1, 0.75, 1]);
  for (const [x, z] of [[0.025, 0.025], [-0.035, 0.02], [0.015, -0.04]]) {
    const y = 0.122 + 0.75 * Math.sqrt(0.084 ** 2 - x ** 2 - z ** 2);
    part('mushroom', new THREE.IcosahedronGeometry(0.012, 0), materials.cream, [x, y, z], [1, 0.35, 1]);
  }
  part('mushroom', new THREE.CylinderGeometry(0.009, 0.014, 0.07, 5), materials.cream, [0.068, 0.035, 0.025]);
  part('mushroom', new THREE.SphereGeometry(0.043, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), materials.mushroom, [0.068, 0.07, 0.025], [1, 0.75, 1]);

  function cactus(variant, geometry, mat, position, scale) {
    part('cactus', geometry, mat, position, scale, false, `cactus:${variant}`);
  }
  // Each silhouette uses the same conservative footprint and stable identity key.
  cactus(0, new THREE.CylinderGeometry(0.032, 0.041, 0.38, 8), materials.leaf, [0, 0.19, 0]);
  cactus(0, new THREE.SphereGeometry(0.032, 8, 4), materials.leafTip, [0, 0.38, 0]);
  for (const [x, y, h] of [[-0.095, 0.15, 0.14], [0.1, 0.23, 0.16]]) {
    cactus(0, new THREE.CylinderGeometry(0.023, 0.027, Math.abs(x), 6).rotateZ(Math.PI / 2),
      materials.leaf, [x / 2, y, 0]);
    cactus(0, new THREE.CylinderGeometry(0.023, 0.027, h, 6), materials.leaf, [x, y + h / 2, 0]);
    cactus(0, new THREE.SphereGeometry(0.023, 6, 4), materials.leafTip, [x, y + h, 0]);
  }
  for (const [x, z] of [[0, 0.036], [0.031, -0.018], [-0.031, -0.018]]) {
    cactus(0, new THREE.CylinderGeometry(0.002, 0.003, 0.31, 3), materials.leafTip, [x, 0.19, z]);
  }

  cactus(1, new THREE.SphereGeometry(0.105, 10, 6), materials.leaf, [0, 0.105, 0], [1, 1.15, 1]);
  cactus(1, new THREE.SphereGeometry(0.052, 8, 5), materials.leafTip, [0.08, 0.048, 0.04]);
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2;
    const x = Math.cos(angle) * 0.096, z = Math.sin(angle) * 0.096;
    cactus(1, new THREE.SphereGeometry(0.009, 4, 4), materials.leafTip, [x, 0.105, z], [1, 8, 1]);
    cactus(1, new THREE.ConeGeometry(0.003, 0.022, 3).rotateZ(Math.PI / 2).rotateY(-angle),
      materials.cream, [x * 1.12, 0.11, z * 1.12]);
  }
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2;
    cactus(1, new THREE.OctahedronGeometry(0.022), materials.petals,
      [Math.cos(angle) * 0.021, 0.23, Math.sin(angle) * 0.021], [1, 0.45, 1]);
  }
  cactus(1, new THREE.SphereGeometry(0.012, 5, 3), materials.pollen, [0, 0.239, 0]);

  for (const [x, y, width, height] of [[0, 0.095, 0.06, 0.1], [-0.065, 0.23, 0.058, 0.085], [0.07, 0.25, 0.058, 0.09], [0.08, 0.37, 0.045, 0.065]]) {
    cactus(2, new THREE.SphereGeometry(1, 8, 6), materials.leaf, [x, y, 0], [width, height, 0.022]);
    for (const side of [-1, 1]) {
      for (const dy of [-0.025, 0.025]) {
        cactus(2, new THREE.ConeGeometry(0.0035, 0.017, 3).rotateX(side * Math.PI / 2),
          materials.cream, [x, y + dy, side * 0.025]);
      }
    }
  }
  cactus(2, new THREE.IcosahedronGeometry(0.017, 0), materials.petalsAlt, [0.08, 0.439, 0]);
  return { parts, materials };
}
