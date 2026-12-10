// I811/ST-737 (E138 P2): zone silhouettes - gravWell inward-spin arms + storm strike column
// Occurrence-asserted exact-substring patches. Both files are pure LF.
const fs = require('fs');

function apply(file, edits) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [find, replace, count] of edits) {
    let n = 0, i = 0;
    while ((i = s.indexOf(find, i)) !== -1) { n++; i += find.length; }
    if (n !== count) throw new Error(`${file}: want ${count} hits for ${JSON.stringify(find.slice(0, 70))}, got ${n}`);
    s = s.split(find).join(replace);
  }
  fs.writeFileSync(file, s);
  console.log('OK ' + file);
}

// --- gravWellFx.js: inward-spiral arms (white/alpha-only preserved) + active spin ---
apply('src/render/gravWellFx.js', [
  [
    '  g.fillRect(0, 0, S, S);\n',
    '  g.fillRect(0, 0, S, S);\n' +
    "  // E138 P2: inward-spiral arms - the active-phase spin needs a silhouette\n" +
    "  // (white/alpha-only preserved: the luma ladder still tints via material.color)\n" +
    "  g.strokeStyle = 'rgba(255,255,255,0.5)';\n" +
    '  g.lineWidth = 3;\n' +
    '  for (let a = 0; a < 4; a++) {\n' +
    '    g.beginPath();\n' +
    '    for (let i = 0; i <= 40; i++) {\n' +
    '      const f = i / 40;\n' +
    '      const r = (S / 2) * (0.12 + 0.82 * f);\n' +
    '      const th = a * Math.PI / 2 + f * 2.6;\n' +
    '      const x = S / 2 + Math.cos(th) * r;\n' +
    '      const y = S / 2 + Math.sin(th) * r;\n' +
    '      if (i) g.lineTo(x, y); else g.moveTo(x, y);\n' +
    '    }\n' +
    '    g.stroke();\n' +
    '  }\n',
    1,
  ],
  [
    '      disk.material.opacity = 0.55;\n',
    '      disk.material.opacity = 0.55;\n' +
    '      disk.rotation.z -= dt * 0.9; // E138 P2: inward spin (riftFx precedent: rotation.z under rotation.x = -PI/2)\n',
    1,
  ],
]);

// --- stormFx.js: strike column (bolt silhouette widened; +1 draw only during strike/fade) ---
apply('src/render/stormFx.js', [
  [
    '  bolt.frustumCulled = false;\n',
    '  bolt.frustumCulled = false;\n' +
    '\n' +
    '  // E138 P2: strike column - the bolt widened into a shaft (wider at the top,\n' +
    '  // matching the bolt jitter profile). +1 draw call DURING strike/fade only.\n' +
    '  const column = new THREE.Mesh(\n' +
    '    new THREE.CylinderGeometry(0.9, 0.35, 14, 12, 1, true),\n' +
    '    new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0,\n' +
    '      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,\n' +
    '      forceSinglePass: true })\n' +
    '  );\n' +
    '  column.position.y = 7;\n' +
    '  column.visible = false;\n',
    1,
  ],
  ['group.add(ring, disk, bolt);', 'group.add(ring, disk, bolt, column);', 1],
  [
    'group.visible = true; ring.visible = true; disk.visible = false; bolt.visible = false; }',
    'group.visible = true; ring.visible = true; disk.visible = false; bolt.visible = false; column.visible = false; }',
    1,
  ],
  [
    'ring.visible = true; disk.visible = true; bolt.visible = true;',
    'ring.visible = true; disk.visible = true; bolt.visible = true; column.visible = true;',
    2, // onStart L76 (inline) + strike-phase update L100
  ],
  [
    'bolt.material.opacity = (reduced ? 0.5 : 0.85) * (1 - u);',
    'bolt.material.opacity = (reduced ? 0.5 : 0.85) * (1 - u);\n' +
    '      column.material.opacity = (reduced ? 0.15 : 0.28) * (1 - u);',
    1,
  ],
  [
    'ring.visible = on; disk.visible = on; bolt.visible = on;',
    'ring.visible = on; disk.visible = on; bolt.visible = on; column.visible = on;',
    1,
  ],
  [
    'bolt.material.opacity = 0.4 * u;',
    'bolt.material.opacity = 0.4 * u;\n' +
    '      column.material.opacity = 0.14 * u;',
    1,
  ],
  [
    'ring.visible = disk.visible = bolt.visible = false;',
    'ring.visible = disk.visible = bolt.visible = column.visible = false;',
    2,
  ],
  [
    'ring.material.opacity = 0; disk.material.opacity = 0; bolt.material.opacity = 0;',
    'ring.material.opacity = 0; disk.material.opacity = 0; bolt.material.opacity = 0; column.material.opacity = 0;',
    1,
  ],
]);