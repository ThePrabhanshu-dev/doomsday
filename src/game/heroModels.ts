// Procedural low-poly hero models built from primitive Three.js geometry.
// Every hero has an original silhouette, colour scheme and signature prop.

import * as THREE from 'three';
import type { HeroDef } from './types';

export interface HeroRig {
  group: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  cape: THREE.Group | null;
  wings: THREE.Object3D[];
  glow: THREE.Sprite | null;
  scale: number;
  leftRest: number;
  rightRest: number;
  dualArmAttack: boolean;
}

type Vec3 = [number, number, number];

function std(color: string, options: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.56,
    metalness: 0.22,
    flatShading: true,
    ...options,
  });
}

function glowMat(color: string, intensity = 2.2): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#160b0b',
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.3,
    metalness: 0.1,
    flatShading: true,
  });
}

function part(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: Vec3 = [0, 0, 0],
  rot: Vec3 = [0, 0, 0],
  scale: Vec3 = [1, 1, 1],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  parent.add(mesh);
  return mesh;
}

function capsule(parent: THREE.Object3D, mat: THREE.Material, radius: number, length: number, pos: Vec3, rot: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): THREE.Mesh {
  return part(parent, new THREE.CapsuleGeometry(radius, length, 4, 10), mat, pos, rot, scale);
}

function sphere(parent: THREE.Object3D, mat: THREE.Material, radius: number, pos: Vec3, scale: Vec3 = [1, 1, 1]): THREE.Mesh {
  return part(parent, new THREE.SphereGeometry(radius, 12, 9), mat, pos, [0, 0, 0], scale);
}

function box(parent: THREE.Object3D, mat: THREE.Material, size: Vec3, pos: Vec3, rot: Vec3 = [0, 0, 0]): THREE.Mesh {
  return part(parent, new THREE.BoxGeometry(size[0], size[1], size[2]), mat, pos, rot);
}

function cone(parent: THREE.Object3D, mat: THREE.Material, radius: number, height: number, pos: Vec3, rot: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): THREE.Mesh {
  return part(parent, new THREE.ConeGeometry(radius, height, 8), mat, pos, rot, scale);
}

function cyl(parent: THREE.Object3D, mat: THREE.Material, top: number, bottom: number, height: number, pos: Vec3, rot: Vec3 = [0, 0, 0]): THREE.Mesh {
  return part(parent, new THREE.CylinderGeometry(top, bottom, height, 12), mat, pos, rot);
}

export function buildHeroRig(hero: HeroDef, glowTexture: THREE.Texture | null = null): HeroRig {
  const c = hero.colors;
  const primary = std(c.primary, { roughness: 0.5, metalness: 0.3 });
  const secondary = std(c.secondary, { roughness: 0.5, metalness: 0.35 });
  const accent = std(c.accent, { roughness: 0.4, metalness: 0.45 });
  const dark = std(c.dark, { roughness: 0.65, metalness: 0.25 });
  const skin = std(c.skin, { roughness: 0.72, metalness: 0.02 });
  const hair = std(c.hair, { roughness: 0.85, metalness: 0.02 });
  const capeMat = std(c.cape, { roughness: 0.85, metalness: 0.02, side: THREE.DoubleSide });
  const glow = glowMat(c.glow);
  const accentGlow = glowMat(c.accent, 2.0);
  const eyeMat = new THREE.MeshBasicMaterial({ color: c.eye, toneMapped: false });

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Legs (pivot at hips, feet at y = 0).
  const legL = new THREE.Group();
  legL.position.set(-0.21, 0.96, 0);
  group.add(legL);
  const legR = new THREE.Group();
  legR.position.set(0.21, 0.96, 0);
  group.add(legR);
  for (const leg of [legL, legR]) {
    capsule(leg, secondary, 0.15, 0.52, [0, -0.42, 0]);
    box(leg, dark, [0.27, 0.22, 0.42], [0, -0.84, 0.08]);
    box(leg, secondary, [0.28, 0.08, 0.44], [0, -0.73, 0.08]);
  }

  // Torso (pivot at waist).
  const torso = new THREE.Group();
  torso.position.set(0, 1.0, 0);
  body.add(torso);
  capsule(torso, primary, 0.34, 0.5, [0, 0.34, 0], [0, 0, 0], [1, 1, 0.78]);
  box(torso, secondary, [0.64, 0.27, 0.4], [0, 0.02, 0]);
  box(torso, accent, [0.7, 0.08, 0.44], [0, 0.12, 0]);

  // Head (pivot at neck).
  const head = new THREE.Group();
  head.position.set(0, 1.92, 0);
  body.add(head);
  cyl(head, secondary, 0.11, 0.14, 0.18, [0, -0.1, 0]);
  sphere(head, skin, 0.275, [0, 0.1, 0], [0.95, 1.05, 0.95]);
  // Default eyes.
  box(head, eyeMat, [0.085, 0.045, 0.04], [-0.095, 0.12, 0.255]);
  box(head, eyeMat, [0.085, 0.045, 0.04], [0.095, 0.12, 0.255]);

  // Arms (pivot at shoulders).
  const armL = new THREE.Group();
  armL.position.set(-0.55, 1.66, 0);
  body.add(armL);
  const armR = new THREE.Group();
  armR.position.set(0.55, 1.66, 0);
  body.add(armR);
  for (const arm of [armL, armR]) {
    capsule(arm, primary, 0.125, 0.46, [0, -0.32, 0]);
    sphere(arm, secondary, 0.16, [0, -0.7, 0]);
  }

  // Soft aura behind every hero.
  let glowSprite: THREE.Sprite | null = null;
  if (glowTexture) {
    glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: c.glow,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    glowSprite.position.set(0, 1.5, -0.15);
    glowSprite.scale.set(3.2, 3.2, 1);
    group.add(glowSprite);
  }

  let cape: THREE.Group | null = null;
  const wings: THREE.Object3D[] = [];
  let leftRest = 0.05;
  let rightRest = 0.05;
  let dualArmAttack = false;
  let scale = 0.95;

  const addCape = (width = 0.96, height = 1.25): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(0, 1.84, -0.27);
    body.add(g);
    part(g, new THREE.PlaneGeometry(width, height), capeMat, [0, -height / 2, 0]);
    cape = g;
    return g;
  };

  switch (hero.id) {
    case 'aegis': {
      // Boiler knight: copper dome with a porthole visor, furnace chest, stovepipes and brass pauldrons.
      sphere(head, primary, 0.315, [0, 0.13, -0.01], [1.0, 1.04, 1.0]);
      box(head, secondary, [0.07, 0.16, 0.5], [0, 0.33, -0.03]);
      // Porthole face: brass ring, dark glass, glowing eye slit.
      part(head, new THREE.TorusGeometry(0.165, 0.045, 8, 22), accent, [0, 0.11, 0.28]);
      part(head, new THREE.CylinderGeometry(0.135, 0.135, 0.04, 18), dark, [0, 0.11, 0.29], [Math.PI / 2, 0, 0]);
      box(head, glow, [0.17, 0.05, 0.035], [0, 0.125, 0.325]);
      box(head, accentGlow, [0.045, 0.05, 0.04], [-0.1, 0.125, 0.32]);
      box(head, accentGlow, [0.045, 0.05, 0.04], [0.1, 0.125, 0.32]);
      // Rivets and jaw plate.
      for (const s of [-1, 1]) {
        sphere(head, accent, 0.035, [s * 0.2, -0.02, 0.2]);
        sphere(head, accent, 0.035, [s * 0.25, 0.14, 0.12]);
      }
      box(head, secondary, [0.26, 0.12, 0.12], [0, -0.06, 0.2]);
      // Boiler chest with glowing furnace door and grate bars.
      box(torso, dark, [0.5, 0.46, 0.1], [0, 0.36, 0.25]);
      part(torso, new THREE.TorusGeometry(0.16, 0.04, 8, 22), accent, [0, 0.38, 0.32]);
      part(torso, new THREE.CylinderGeometry(0.125, 0.125, 0.05, 18), glow, [0, 0.38, 0.31], [Math.PI / 2, 0, 0]);
      for (const k of [-1, 0, 1]) {
        box(torso, dark, [0.025, 0.25, 0.04], [k * 0.075, 0.38, 0.345]);
      }
      // Stovepipes behind the shoulders.
      for (const s of [-1, 1]) {
        cyl(torso, secondary, 0.075, 0.09, 0.52, [s * 0.3, 0.7, -0.22]);
        cyl(torso, accent, 0.1, 0.1, 0.06, [s * 0.3, 0.98, -0.22]);
      }
      // Brass pauldrons, heavy gauntlets with glowing vents.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.25, [0, 0.05, 0], [1.16, 0.74, 1.12]);
        cyl(arm, secondary, 0.17, 0.19, 0.3, [0, -0.48, 0]);
        part(arm, new THREE.TorusGeometry(0.185, 0.035, 6, 16), accent, [0, -0.58, 0], [Math.PI / 2, 0, 0]);
        sphere(arm, primary, 0.18, [0, -0.72, 0]);
        sphere(arm, glow, 0.075, [0, -0.74, 0.16]);
      }
      for (const leg of [legL, legR]) {
        box(leg, secondary, [0.3, 0.18, 0.16], [0, -0.3, 0.17]);
        part(leg, new THREE.TorusGeometry(0.155, 0.03, 6, 14), accent, [0, -0.6, 0], [Math.PI / 2, 0, 0]);
      }
      dualArmAttack = true;
      break;
    }
    case 'captain': {
      // Star cartographer: wide-brim hat, long indigo coat, saffron half-cape, brass astrolabe shield.
      sphere(head, hair, 0.285, [0, 0.14, -0.05], [1.0, 0.98, 0.98]);
      capsule(head, hair, 0.09, 0.4, [-0.27, -0.08, -0.08], [0, 0, 0.1]);
      capsule(head, hair, 0.09, 0.4, [0.27, -0.08, -0.08], [0, 0, -0.1]);
      sphere(head, skin, 0.262, [0, 0.09, 0.045]);
      // Wide-brim hat.
      part(head, new THREE.CylinderGeometry(0.46, 0.48, 0.045, 22), secondary, [0, 0.27, 0.0], [-0.07, 0, 0.04]);
      cyl(head, primary, 0.2, 0.25, 0.28, [0, 0.41, -0.01], [-0.05, 0, 0]);
      part(head, new THREE.TorusGeometry(0.222, 0.038, 6, 20), accent, [0, 0.32, 0.0], [Math.PI / 2 - 0.05, 0, 0]);
      // Compass star on the front of the hat.
      part(head, new THREE.OctahedronGeometry(0.075), accentGlow, [0, 0.42, 0.235], [0, 0, Math.PI / 4], [1, 1, 0.4]);
      // Long coat skirt.
      part(body, new THREE.ConeGeometry(0.56, 0.95, 12), primary, [0, 0.6, -0.02]);
      // Collar and satchel.
      box(torso, secondary, [0.52, 0.12, 0.36], [0, 0.62, -0.02]);
      box(torso, secondary, [0.2, 0.26, 0.3], [-0.34, 0.04, -0.1], [0, 0, 0.12]);
      box(torso, accent, [0.2, 0.06, 0.32], [-0.34, 0.14, -0.1], [0, 0, 0.12]);
      // Shoulder pieces.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.22, [0, 0.05, 0], [1.12, 0.68, 1.1]);
      }
      addCape(0.95, 0.82);
      // Brass astrolabe shield on the left arm.
      const shield = new THREE.Group();
      shield.position.set(-0.04, -0.6, 0.3);
      armL.add(shield);
      part(shield, new THREE.TorusGeometry(0.46, 0.045, 8, 30), secondary, [0, 0, 0]);
      part(shield, new THREE.TorusGeometry(0.33, 0.035, 8, 26), accent, [0, 0, 0.03], [0, 0, 0.35]);
      part(shield, new THREE.TorusGeometry(0.33, 0.035, 8, 26), accent, [0, 0, 0.03], [0, 0, 0.35 + Math.PI / 2]);
      part(shield, new THREE.TorusGeometry(0.2, 0.03, 8, 22), secondary, [0, 0, 0.06], [0, 0, -0.4]);
      part(shield, new THREE.TorusGeometry(0.2, 0.03, 8, 22), secondary, [0, 0, 0.06], [0, 0, 0.4]);
      part(shield, new THREE.OctahedronGeometry(0.11), accentGlow, [0, 0, 0.1], [0, 0, 0], [0.8, 1.2, 0.4]);
      leftRest = -0.72;
      break;
    }
    case 'thunder': {
      // Storm striker: silver spikes, goggles, shock gauntlets and a lightning-rod pack.
      sphere(head, hair, 0.285, [0, 0.2, -0.04], [1.02, 0.86, 1.02]);
      for (const k of [-2, -1, 0, 1, 2]) {
        cone(head, hair, 0.09, 0.34 + (k === 0 ? 0.06 : 0), [k * 0.085, 0.5 - Math.abs(k) * 0.035, -0.1 - Math.abs(k) * 0.015], [-0.5 + Math.abs(k) * 0.12, 0, -k * 0.26]);
      }
      // Goggles pushed up on the forehead.
      for (const s of [-1, 1]) {
        part(head, new THREE.TorusGeometry(0.075, 0.026, 6, 16), accent, [s * 0.105, 0.305, 0.225], [-0.45, 0, 0]);
        sphere(head, glow, 0.058, [s * 0.105, 0.3, 0.235], [1, 1, 0.45]);
      }
      box(head, secondary, [0.46, 0.055, 0.04], [0, 0.33, 0.06]);
      // Plum jacket collar and chest flash.
      part(torso, new THREE.TorusGeometry(0.27, 0.075, 6, 18), secondary, [0, 0.6, 0.02], [1.3, 0, 0], [1, 1, 0.9]);
      box(torso, accent, [0.16, 0.2, 0.04], [0.24, 0.34, 0.28], [0, 0, -0.1]);
      // Lightning-rod pack.
      box(torso, dark, [0.38, 0.44, 0.17], [0, 0.42, -0.29]);
      for (const s of [-1, 1]) {
        cyl(torso, accent, 0.035, 0.045, 0.66, [s * 0.13, 0.88, -0.29]);
        sphere(torso, glow, 0.08, [s * 0.13, 1.22, -0.29]);
        part(torso, new THREE.TorusGeometry(0.085, 0.025, 6, 14), accent, [s * 0.13, 0.7, -0.29], [Math.PI / 2, 0, 0]);
      }
      // Asymmetric spiked shoulder pad.
      sphere(armL, secondary, 0.25, [0, 0.05, 0], [1.15, 0.72, 1.12]);
      sphere(armR, secondary, 0.21, [0, 0.05, 0], [1.08, 0.66, 1.08]);
      for (const k of [-1, 0, 1]) {
        cone(armL, accent, 0.055, 0.2, [k * 0.11, 0.22, 0], [0, 0, -k * 0.4]);
      }
      // Shock gauntlets.
      for (const arm of [armL, armR]) {
        cyl(arm, secondary, 0.175, 0.185, 0.3, [0, -0.46, 0]);
        part(arm, new THREE.TorusGeometry(0.18, 0.035, 6, 16), accent, [0, -0.53, 0], [Math.PI / 2, 0, 0]);
        sphere(arm, secondary, 0.17, [0, -0.72, 0]);
        sphere(arm, glow, 0.115, [0, -0.74, 0.1], [1, 1, 0.8]);
        for (const k of [-1, 0, 1]) {
          sphere(arm, accentGlow, 0.045, [k * 0.075, -0.8, 0.12]);
        }
      }
      for (const leg of [legL, legR]) {
        box(leg, accent, [0.2, 0.05, 0.05], [0, -0.46, 0.155]);
      }
      dualArmAttack = true;
      break;
    }
    case 'titan': {
      // Magma colossus: boulder shoulders, glowing seams, huge molten fists and a flame crest.
      scale = 1.12;
      torso.scale.set(1.3, 1.16, 1.22);
      armL.position.x = -0.72;
      armR.position.x = 0.72;
      for (const arm of [armL, armR]) {
        arm.scale.set(1.3, 1.14, 1.3);
        // Boulder shoulder with a jutting stone plate.
        sphere(arm, secondary, 0.3, [0, 0.07, 0], [1.24, 0.95, 1.2]);
        part(arm, new THREE.DodecahedronGeometry(0.2), primary, [-0.06, 0.2, 0.04], [0.4, 0.6, 0.2], [1.1, 0.85, 1.05]);
        // Huge fists with ember knuckles.
        sphere(arm, secondary, 0.17, [0, -0.58, 0.02], [1.05, 0.9, 1.05]);
        sphere(arm, primary, 0.25, [0, -0.74, 0.02], [1.08, 1, 1.05]);
        for (const k of [-1, 0, 1]) {
          sphere(arm, accentGlow, 0.05, [k * 0.09, -0.82, 0.2]);
        }
        // Glowing cracks down the forearm.
        box(arm, accentGlow, [0.035, 0.3, 0.035], [0.07, -0.36, 0.16], [0, 0, 0.25]);
        box(arm, accentGlow, [0.035, 0.16, 0.035], [-0.1, -0.44, 0.15], [0, 0, -0.4]);
      }
      // Molten seams across the chest.
      box(torso, accentGlow, [0.04, 0.3, 0.04], [0.1, 0.36, 0.34], [0, 0, 0.35]);
      box(torso, accentGlow, [0.04, 0.22, 0.04], [-0.12, 0.3, 0.335], [0, 0, -0.45]);
      box(torso, accentGlow, [0.24, 0.04, 0.04], [0.0, 0.2, 0.34], [0, 0, 0.08]);
      sphere(torso, glow, 0.09, [0, 0.44, 0.33], [1, 1, 0.5]);
      // Obsidian waist plate.
      box(torso, dark, [0.72, 0.18, 0.44], [0, 0.02, 0.02]);
      part(torso, new THREE.TorusGeometry(0.33, 0.035, 6, 20), accentGlow, [0, 0.02, 0], [Math.PI / 2, 0, 0], [1.3, 1, 0.9]);
      // Basalt head with a flame crest.
      sphere(head, primary, 0.28, [0, 0.12, -0.01], [1.0, 1.02, 0.98]);
      cone(head, glow, 0.2, 0.56, [0, 0.48, -0.06], [-0.12, 0, 0]);
      cone(head, accent, 0.11, 0.4, [0, 0.44, -0.03], [-0.1, 0, 0]);
      cone(head, glow, 0.13, 0.4, [-0.17, 0.4, -0.08], [-0.15, 0, 0.35]);
      cone(head, glow, 0.13, 0.38, [0.17, 0.4, -0.08], [-0.15, 0, -0.35]);
      cone(head, glow, 0.1, 0.28, [0.05, 0.38, -0.22], [-0.6, 0, -0.1]);
      // Heavy brow, ember eyes and stone jaw.
      for (const s of [-1, 1]) {
        box(head, dark, [0.15, 0.055, 0.07], [s * 0.1, 0.19, 0.265], [0, 0, s * 0.3]);
        sphere(head, accentGlow, 0.035, [s * 0.1, 0.13, 0.275]);
      }
      box(head, dark, [0.3, 0.1, 0.12], [0, -0.02, 0.2]);
      box(head, glow, [0.03, 0.14, 0.04], [0, 0.1, 0.27], [0, 0, 0.15]);
      // Stone skirt with glowing shin seams.
      for (const leg of [legL, legR]) {
        part(leg, new THREE.DodecahedronGeometry(0.2), secondary, [0, -0.06, 0.02], [0.3, 0.4, 0], [1.05, 0.8, 1.1]);
        box(leg, primary, [0.36, 0.34, 0.38], [0, -0.28, 0.01]);
        box(leg, accentGlow, [0.035, 0.3, 0.035], [0.05, -0.52, 0.17], [0, 0, 0.15]);
      }
      dualArmAttack = true;
      break;
    }
    case 'nightweb': {
      // Grapple courier: teal hood and suit, goggles, marigold scarf, wrist launchers and spool pack.
      sphere(head, primary, 0.315, [0, 0.15, -0.06], [1.0, 1.04, 1.0]);
      sphere(head, skin, 0.252, [0, 0.09, 0.06]);
      part(head, new THREE.TorusGeometry(0.245, 0.055, 6, 22), primary, [0, 0.11, 0.2]);
      // Goggles.
      for (const s of [-1, 1]) {
        part(head, new THREE.TorusGeometry(0.08, 0.026, 6, 16), secondary, [s * 0.105, 0.14, 0.275]);
        sphere(head, glow, 0.058, [s * 0.105, 0.14, 0.285], [1, 1, 0.4]);
      }
      box(head, dark, [0.08, 0.035, 0.04], [0, 0.14, 0.28]);
      // Scarf around the neck and a long tail behind.
      part(head, new THREE.TorusGeometry(0.2, 0.075, 6, 20), secondary, [0, -0.06, 0.01], [Math.PI / 2, 0, 0]);
      addCape(0.4, 0.95);
      // Teal thighs, strap and boots over the base legs.
      for (const leg of [legL, legR]) {
        capsule(leg, primary, 0.156, 0.48, [0, -0.38, 0]);
        box(leg, secondary, [0.29, 0.1, 0.4], [0, -0.5, 0.08]);
        box(leg, dark, [0.28, 0.18, 0.14], [0, -0.6, 0.2]);
      }
      // X harness on the chest.
      box(torso, dark, [0.085, 0.56, 0.04], [0, 0.36, 0.275], [0, 0, 0.62]);
      box(torso, dark, [0.085, 0.56, 0.04], [0, 0.36, 0.276], [0, 0, -0.62]);
      sphere(torso, accentGlow, 0.06, [0, 0.4, 0.29]);
      // Spool pack.
      box(torso, secondary, [0.42, 0.4, 0.18], [0, 0.4, -0.3]);
      part(torso, new THREE.TorusGeometry(0.14, 0.035, 6, 18), glow, [0, 0.42, -0.405]);
      sphere(torso, accent, 0.075, [0, 0.42, -0.41], [1, 1, 0.5]);
      box(torso, dark, [0.3, 0.07, 0.2], [0, 0.58, -0.3]);
      // Wrist launchers.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.2, [0, 0.04, 0], [1.1, 0.68, 1.08]);
        box(arm, dark, [0.2, 0.15, 0.28], [0, -0.62, 0.08]);
        cyl(arm, accent, 0.04, 0.045, 0.22, [0, -0.62, 0.27], [Math.PI / 2, 0, 0]);
        sphere(arm, glow, 0.055, [0, -0.62, 0.38]);
        sphere(arm, primary, 0.155, [0, -0.72, 0]);
      }
      dualArmAttack = true;
      break;
    }
    case 'ember': {
      // Fire dancer: dark high bun with a glowing pin, crimson wrap, wide sleeves and twin flame fans.
      sphere(head, skin, 0.262, [0, 0.09, 0.02]);
      sphere(head, hair, 0.288, [0, 0.21, -0.045], [1.03, 0.88, 1.02]);
      sphere(head, hair, 0.145, [0, 0.41, -0.12]);
      capsule(head, hair, 0.075, 0.4, [-0.255, -0.06, -0.06], [0, 0, 0.1]);
      capsule(head, hair, 0.075, 0.4, [0.255, -0.06, -0.06], [0, 0, -0.1]);
      // Glowing hair pin.
      cyl(head, accentGlow, 0.02, 0.025, 0.34, [0.16, 0.42, -0.1], [0, 0, -0.85]);
      sphere(head, glow, 0.06, [0.3, 0.52, -0.1]);
      // Eye shadow and warm lips.
      for (const s of [-1, 1]) {
        box(head, accentGlow, [0.1, 0.022, 0.03], [s * 0.095, 0.19, 0.262], [0, 0, s * 0.22]);
      }
      box(head, primary, [0.11, 0.035, 0.04], [0, 0.015, 0.255]);
      // Flared dancer skirt with a bright ruffle.
      part(body, new THREE.ConeGeometry(0.52, 0.66, 14, 1, true), primary, [0, 0.72, -0.02]);
      part(body, new THREE.ConeGeometry(0.54, 0.22, 14, 1, true), accent, [0, 0.95, -0.02]);
      // Sash knot.
      sphere(torso, accent, 0.09, [0.28, 0.04, 0.14], [1.1, 0.8, 0.8]);
      // Wide sleeves, cuffs and flame fans.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.215, [0, 0.04, 0], [1.12, 0.7, 1.1]);
        part(arm, new THREE.ConeGeometry(0.2, 0.42, 10, 1, true), secondary, [0, -0.5, 0]);
        part(arm, new THREE.TorusGeometry(0.19, 0.03, 6, 16), accent, [0, -0.69, 0], [Math.PI / 2, 0, 0]);
        // Fan: hot outer leaf, bright inner leaf and dark ribs.
        part(arm, new THREE.CircleGeometry(0.4, 10, 0, Math.PI), glow, [0, -0.72, 0.16], [0.22, 0, 0]);
        part(arm, new THREE.CircleGeometry(0.29, 10, 0, Math.PI), accentGlow, [0, -0.72, 0.175], [0.22, 0, 0]);
        for (const k of [-0.5, 0, 0.5]) {
          box(arm, dark, [0.02, 0.34, 0.02], [Math.sin(k) * 0.2, -0.72 + Math.cos(k) * 0.17, 0.19], [0.22, 0, -k]);
        }
        sphere(arm, accent, 0.08, [0, -0.72, 0.12]);
      }
      dualArmAttack = true;
      break;
    }
    case 'stormcaller': {
      // Frost ascetic: pale pointed hood, fjord-blue robe, prayer beads and a crystal frost staff.
      sphere(head, primary, 0.315, [0, 0.17, -0.05], [1.02, 1.06, 1.0]);
      cone(head, primary, 0.17, 0.34, [0, 0.5, -0.1], [-0.3, 0, 0]);
      sphere(head, skin, 0.25, [0, 0.09, 0.07]);
      part(head, new THREE.TorusGeometry(0.24, 0.05, 6, 22), primary, [0, 0.11, 0.2]);
      // Ice-silver brows and a snow mark on the forehead.
      for (const s of [-1, 1]) {
        box(head, accent, [0.12, 0.03, 0.04], [s * 0.095, 0.19, 0.27], [0, 0, s * 0.25]);
      }
      box(head, glow, [0.09, 0.018, 0.03], [0, 0.235, 0.275]);
      box(head, glow, [0.018, 0.085, 0.03], [0, 0.235, 0.276]);
      // Blue robe and pale mantle.
      part(body, new THREE.ConeGeometry(0.6, 1.12, 12), secondary, [0, 0.56, -0.02]);
      part(torso, new THREE.TorusGeometry(0.32, 0.085, 6, 20), primary, [0, 0.6, 0.0], [1.2, 0, 0], [1, 1, 0.92]);
      // Prayer beads with one bright bead.
      part(torso, new THREE.TorusGeometry(0.22, 0.04, 6, 20), accent, [0, 0.52, 0.11], [1.15, 0, 0], [1, 1, 0.9]);
      sphere(torso, glow, 0.06, [0, 0.32, 0.285]);
      for (const arm of [armL, armR]) {
        sphere(arm, primary, 0.225, [0, 0.05, 0], [1.14, 0.7, 1.12]);
        part(arm, new THREE.ConeGeometry(0.19, 0.46, 10, 1, true), primary, [0, -0.52, 0]);
        sphere(arm, glow, 0.105, [0, -0.74, 0.06]);
      }
      // Frost staff held in the right hand; the crystal floats inside a silver ring.
      const staff = new THREE.Group();
      staff.position.set(0, -0.66, 0.16);
      armR.add(staff);
      cyl(staff, dark, 0.042, 0.05, 2.0, [0, 0.2, 0]);
      cyl(staff, accent, 0.055, 0.055, 0.12, [0, -0.78, 0]);
      cyl(staff, accent, 0.06, 0.06, 0.1, [0, 0.94, 0]);
      part(staff, new THREE.TorusGeometry(0.2, 0.028, 6, 20), accent, [0, 1.2, 0], [Math.PI / 2, 0, 0]);
      part(staff, new THREE.OctahedronGeometry(0.155), glow, [0, 1.38, 0], [0, 0.4, 0], [1, 1.85, 1]);
      for (const s of [-1, 1]) {
        part(staff, new THREE.OctahedronGeometry(0.06), accent, [s * 0.2, 1.2, 0], [0, 0, 0], [1, 1.7, 1]);
        part(staff, new THREE.OctahedronGeometry(0.05), accent, [0, 1.2, s * 0.2], [0, 0, 0], [1.6, 1.2, 1]);
      }
      rightRest = 0.05;
      leftRest = 0.05;
      dualArmAttack = false;
      break;
    }
    case 'panther': {
      // Shadow fencer: wide-brim hat with a pale feather, half mask, long coat and twin rapiers.
      sphere(head, hair, 0.288, [0, 0.17, -0.045], [1.02, 0.9, 1.02]);
      capsule(head, hair, 0.08, 0.44, [-0.26, -0.1, -0.08], [0, 0, 0.1]);
      capsule(head, hair, 0.08, 0.44, [0.26, -0.1, -0.08], [0, 0, -0.1]);
      sphere(head, skin, 0.252, [0, 0.09, 0.05]);
      // Wide-brim hat and crown.
      part(head, new THREE.CylinderGeometry(0.52, 0.54, 0.045, 24), primary, [0, 0.33, 0], [-0.08, 0, 0.05]);
      cyl(head, primary, 0.2, 0.25, 0.3, [0, 0.48, -0.02], [-0.06, 0, 0]);
      part(head, new THREE.TorusGeometry(0.222, 0.04, 6, 20), secondary, [0, 0.38, -0.01], [Math.PI / 2 - 0.06, 0, 0]);
      // Pale feather tucked into the band.
      for (const k of [0, 1]) {
        box(head, accent, [0.06, 0.42 - k * 0.1, 0.03], [0.33 + k * 0.07, 0.56, -0.13 - k * 0.04], [-0.15, 0, -0.62 - k * 0.2]);
      }
      part(head, new THREE.OctahedronGeometry(0.07), accent, [0.2, 0.47, 0.17], [0, 0, 0.4], [1, 1.5, 0.4]);
      // Burgundy half mask with glowing eye slits.
      box(head, secondary, [0.4, 0.17, 0.15], [0, 0.085, 0.205]);
      for (const s of [-1, 1]) {
        box(head, accentGlow, [0.11, 0.032, 0.03], [s * 0.1, 0.14, 0.285], [0, 0, s * 0.2]);
      }
      sphere(head, accent, 0.06, [0, 0.06, 0.295], [0.8, 0.5, 0.4]);
      // Long midnight coat, burgundy hem and half-cape.
      part(body, new THREE.ConeGeometry(0.56, 1.05, 12), primary, [0, 0.6, -0.02]);
      part(body, new THREE.ConeGeometry(0.58, 0.22, 12, 1, true), secondary, [0, 0.5, -0.02]);
      addCape(0.86, 1.15);
      // Cravat and shoulder capelets.
      sphere(torso, accent, 0.11, [0, 0.6, 0.2], [1.5, 0.7, 0.7]);
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.21, [0, 0.05, 0], [1.14, 0.68, 1.1]);
        // Rapier with a swept guard and a glowing edge.
        const blade = new THREE.Group();
        blade.position.set(0, -0.72, 0.08);
        blade.rotation.x = -0.35;
        arm.add(blade);
        cyl(blade, accent, 0.035, 0.035, 0.78, [0, -0.42, 0]);
        cone(blade, accent, 0.05, 0.18, [0, -0.88, 0], [Math.PI, 0, 0]);
        part(blade, new THREE.TorusGeometry(0.1, 0.028, 6, 16), accent, [0, -0.02, 0], [Math.PI / 2, 0, 0]);
        part(blade, new THREE.TorusGeometry(0.075, 0.022, 6, 14), accent, [0, -0.08, 0.03], [Math.PI / 2, 0, 0]);
        box(blade, accentGlow, [0.016, 0.72, 0.02], [0, -0.42, 0.04]);
      }
      dualArmAttack = true;
      break;
    }
    case 'sorcerer': {
      // Rune scholar: dark bob, round spectacles, teal coat, floating book and a ring of runes.
      sphere(head, hair, 0.3, [0, 0.2, -0.05], [1.04, 0.94, 1.02]);
      capsule(head, hair, 0.115, 0.3, [-0.26, -0.05, -0.03], [0, 0, 0.08]);
      capsule(head, hair, 0.115, 0.3, [0.26, -0.05, -0.03], [0, 0, -0.08]);
      sphere(head, skin, 0.252, [0, 0.09, 0.05]);
      box(head, hair, [0.4, 0.1, 0.12], [0, 0.27, 0.18], [0.2, 0, 0]);
      // Round spectacles and glowing glyph eyes.
      for (const s of [-1, 1]) {
        part(head, new THREE.TorusGeometry(0.085, 0.02, 6, 18), accent, [s * 0.105, 0.12, 0.272]);
        sphere(head, eyeMat, 0.035, [s * 0.105, 0.12, 0.268], [1, 0.8, 0.4]);
      }
      box(head, accent, [0.07, 0.02, 0.02], [0, 0.125, 0.285]);
      // Long coat, high collar and amulet.
      part(body, new THREE.ConeGeometry(0.58, 1.1, 12), primary, [0, 0.58, -0.02]);
      for (const s of [-1, 1]) {
        box(torso, secondary, [0.3, 0.44, 0.09], [s * 0.32, 0.62, -0.08], [0.1, 0, s * 0.38]);
      }
      part(torso, new THREE.TorusGeometry(0.11, 0.03, 6, 18), accentGlow, [0, 0.43, 0.31]);
      part(torso, new THREE.OctahedronGeometry(0.09), glow, [0, 0.43, 0.32], [0, 0, 0], [0.7, 1.3, 0.5]);
      // Bell sleeves and glowing hands.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.21, [0, 0.04, 0], [1.1, 0.68, 1.08]);
        part(arm, new THREE.ConeGeometry(0.2, 0.4, 10, 1, true), primary, [0, -0.5, 0]);
        sphere(arm, glow, 0.105, [0, -0.75, 0.07]);
      }
      // Floating open book beside the right shoulder.
      const book = new THREE.Group();
      book.position.set(0.62, 1.56, 0.3);
      book.rotation.set(-0.25, -0.35, 0.12);
      body.add(book);
      box(book, primary, [0.6, 0.4, 0.05], [0, 0, -0.04]);
      box(book, accentGlow, [0.035, 0.42, 0.07], [0, 0, -0.03]);
      for (const s of [-1, 1]) {
        box(book, secondary, [0.27, 0.35, 0.055], [s * 0.15, 0.01, 0], [0, s * -0.3, s * 0.06]);
        box(book, accent, [0.2, 0.02, 0.06], [s * 0.15, 0.06, 0.005], [0, s * -0.3, 0]);
      }
      box(book, secondary, [0.16, 0.2, 0.02], [0.1, 0.4, 0.02], [0.2, 0, 0.3]);
      box(book, secondary, [0.16, 0.2, 0.02], [-0.12, -0.34, 0.03], [-0.2, 0, -0.25]);
      box(book, secondary, [0.14, 0.18, 0.02], [0.4, 0.22, -0.04], [0, 0.2, -0.5]);
      // Rune halo behind the shoulders with four glowing glyphs.
      part(body, new THREE.TorusGeometry(0.44, 0.022, 6, 30), glow, [0, 1.5, -0.42]);
      box(body, accentGlow, [0.07, 0.1, 0.03], [0, 1.94, -0.42]);
      box(body, accentGlow, [0.1, 0.07, 0.03], [0.44, 1.5, -0.42]);
      box(body, accentGlow, [0.07, 0.1, 0.03], [0, 1.06, -0.42]);
      box(body, accentGlow, [0.1, 0.07, 0.03], [-0.44, 1.5, -0.42]);
      dualArmAttack = false;
      break;
    }
    case 'ranger': {
      // Salvage pilot: aviator cap with goggles, cream scarf, rotor pack and twin wrist cannons.
      sphere(head, hair, 0.285, [0, 0.17, -0.05], [1.0, 0.9, 1.0]);
      // Aviator cap with ear flaps.
      sphere(head, secondary, 0.3, [0, 0.2, -0.04], [1.05, 0.86, 1.04]);
      for (const s of [-1, 1]) {
        box(head, secondary, [0.09, 0.26, 0.22], [s * 0.27, 0.03, -0.01]);
        sphere(head, accent, 0.045, [s * 0.3, -0.08, 0]);
      }
      box(head, dark, [0.3, 0.05, 0.16], [0, 0.21, 0.255], [0.15, 0, 0]);
      sphere(head, skin, 0.252, [0, 0.09, 0.06]);
      // Big round goggles.
      for (const s of [-1, 1]) {
        part(head, new THREE.TorusGeometry(0.085, 0.03, 6, 16), accent, [s * 0.105, 0.13, 0.27]);
        sphere(head, glow, 0.062, [s * 0.105, 0.13, 0.28], [1, 1, 0.42]);
      }
      box(head, dark, [0.42, 0.045, 0.04], [0, 0.13, 0.1]);
      // Scarf.
      part(head, new THREE.TorusGeometry(0.2, 0.07, 6, 20), accent, [0, -0.05, 0.01], [Math.PI / 2, 0, 0]);
      addCape(0.42, 0.9);
      // Fur collar, harness straps and chest patch.
      part(torso, new THREE.TorusGeometry(0.3, 0.075, 6, 20), accent, [0, 0.6, 0.02], [1.25, 0, 0], [1, 1, 0.86]);
      for (const s of [-1, 1]) {
        box(torso, dark, [0.085, 0.62, 0.05], [s * 0.19, 0.36, 0.27], [0, 0, s * 0.12]);
      }
      box(torso, accent, [0.18, 0.14, 0.05], [-0.3, 0.32, 0.26], [0, 0, 0.1]);
      // Rotor pack: twin thrusters and crossed blades.
      box(torso, dark, [0.46, 0.48, 0.2], [0, 0.42, -0.32]);
      for (const s of [-1, 1]) {
        cyl(torso, accent, 0.06, 0.075, 0.26, [s * 0.14, 0.15, -0.36]);
        sphere(torso, glow, 0.07, [s * 0.14, 0.0, -0.36]);
      }
      cyl(torso, dark, 0.035, 0.05, 0.2, [0, 0.74, -0.36]);
      box(torso, accent, [0.86, 0.03, 0.09], [0, 0.86, -0.36]);
      box(torso, accent, [0.09, 0.03, 0.86], [0, 0.87, -0.36]);
      sphere(torso, glow, 0.075, [0, 0.86, -0.36]);
      // Wrist cannons.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.22, [0, 0.05, 0], [1.12, 0.7, 1.1]);
        const blaster = new THREE.Group();
        blaster.position.set(0, -0.64, 0.16);
        arm.add(blaster);
        box(blaster, dark, [0.17, 0.22, 0.42], [0, 0.0, 0.1]);
        cyl(blaster, accent, 0.05, 0.07, 0.34, [0, 0.05, 0.42], [Math.PI / 2, 0, 0]);
        box(blaster, glow, [0.07, 0.07, 0.18], [0, 0.12, 0.2]);
        part(blaster, new THREE.TorusGeometry(0.085, 0.028, 6, 14), accent, [0, 0.05, 0.3], [Math.PI / 2, 0, 0]);
      }
      for (const leg of [legL, legR]) {
        box(leg, accent, [0.27, 0.09, 0.14], [0, -0.46, 0.17]);
      }
      leftRest = -0.2;
      rightRest = -0.2;
      dualArmAttack = true;
      break;
    }
    case 'warden': {
      // Tide archer: coral crown, sea-green cloak, shell quiver and a driftwood bow with a glowing string.
      sphere(head, hair, 0.292, [0, 0.2, -0.04], [1.02, 0.9, 1.02]);
      capsule(head, hair, 0.1, 0.42, [-0.24, -0.02, -0.1], [0, 0, 0.12]);
      capsule(head, hair, 0.1, 0.42, [0.24, -0.02, -0.1], [0, 0, -0.12]);
      sphere(head, skin, 0.252, [0, 0.09, 0.05]);
      // Long braid over the left shoulder.
      capsule(head, hair, 0.07, 0.5, [-0.2, -0.24, 0.27], [0.25, 0, 0.22]);
      sphere(head, secondary, 0.055, [-0.25, -0.5, 0.34]);
      // Coral crown: five branches with bright tips.
      const crown: Array<[number, number, number, number]> = [
        [0, 0.36, 0.2, 0.3],
        [-0.11, 0.34, 0.17, 0.24],
        [0.11, 0.34, 0.17, 0.24],
        [-0.21, 0.3, 0.1, 0.19],
        [0.21, 0.3, 0.1, 0.19],
      ];
      for (const [cx, cy, cz, ch] of crown) {
        cone(head, secondary, 0.045, ch, [cx, cy, cz], [0.18, 0, -cx * 0.9]);
        sphere(head, accentGlow, 0.03, [cx * 1.35, cy + ch * 0.48, cz + 0.02]);
      }
      // Pearl earrings and sea-glass eye glow.
      for (const s of [-1, 1]) {
        sphere(head, accent, 0.055, [s * 0.25, -0.02, 0.03]);
      }
      box(head, glow, [0.1, 0.022, 0.03], [0, 0.19, 0.262]);
      // Scale-mail chest plate with a sea-glass gem.
      box(torso, accent, [0.5, 0.26, 0.08], [0, 0.38, 0.26]);
      for (const s of [-1, 1]) {
        box(torso, primary, [0.1, 0.06, 0.085], [s * 0.15, 0.38, 0.265], [0, 0, s * 0.3]);
      }
      part(torso, new THREE.OctahedronGeometry(0.075), glow, [0, 0.4, 0.31], [0, 0, Math.PI / 4], [1, 1.25, 0.45]);
      addCape(0.96, 1.18);
      // Shell shoulder guards and pearl cuffs.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.22, [0, 0.05, 0], [1.14, 0.7, 1.12]);
        box(arm, accent, [0.18, 0.07, 0.2], [0, -0.56, 0.04]);
      }
      // Shell quiver with glowing glass arrows on the back.
      const quiver = new THREE.Group();
      quiver.position.set(0.26, 1.42, -0.36);
      quiver.rotation.set(0.15, 0, -0.24);
      body.add(quiver);
      cyl(quiver, dark, 0.135, 0.11, 0.75, [0, 0.22, 0]);
      part(quiver, new THREE.TorusGeometry(0.125, 0.03, 6, 16), secondary, [0, 0.58, 0], [Math.PI / 2, 0, 0]);
      for (const k of [-0.07, 0, 0.07]) {
        cyl(quiver, accent, 0.018, 0.018, 0.62, [k, 0.72, 0]);
        sphere(quiver, glow, 0.045, [k, 1.06, 0], [1, 1.4, 1]);
        box(quiver, secondary, [0.07, 0.14, 0.02], [k, 0.98, 0]);
      }
      // Driftwood bow in the left hand with a glowing string.
      const bow = new THREE.Group();
      bow.position.set(-0.1, -0.58, 0.24);
      armL.add(bow);
      part(bow, new THREE.TorusGeometry(0.6, 0.05, 7, 22, Math.PI), secondary, [0, 0, 0], [0, 0, -Math.PI / 2]);
      for (const s of [-1, 1]) {
        cone(bow, secondary, 0.065, 0.24, [0.07, s * 0.68, 0], [0, 0, s > 0 ? -0.35 : Math.PI + 0.35]);
        sphere(bow, glow, 0.055, [0.0, s * 0.58, 0]);
      }
      cyl(bow, glow, 0.013, 0.013, 1.16, [-0.04, 0, 0]);
      cyl(bow, accent, 0.05, 0.05, 0.4, [0.0, 0, 0]);
      leftRest = -0.95;
      dualArmAttack = false;
      break;
    }
    case 'monarch': {
      // Moth skirmisher: feathery antennae, glossy eyes, fur ruff and four luminous wings.
      sphere(head, hair, 0.3, [0, 0.2, -0.05], [1.04, 0.92, 1.02]);
      sphere(head, skin, 0.25, [0, 0.09, 0.055]);
      // Feathery antennae.
      for (const s of [-1, 1]) {
        cyl(head, accent, 0.022, 0.03, 0.36, [s * 0.17, 0.46, 0.02], [0, 0, -s * 0.5]);
        for (const j of [0, 1, 2]) {
          sphere(head, accent, 0.065 - j * 0.008, [s * (0.16 + j * 0.055), 0.42 + j * 0.07, -0.02], [1.7, 0.55, 0.45]).rotation.z = -s * (0.5 + j * 0.25);
        }
        sphere(head, accentGlow, 0.045, [s * 0.33, 0.63, 0.0]);
      }
      // Big glossy moth eyes.
      for (const s of [-1, 1]) {
        sphere(head, dark, 0.08, [s * 0.11, 0.105, 0.245], [1.05, 1.2, 0.55]);
        sphere(head, glow, 0.042, [s * 0.105, 0.13, 0.285], [1, 1, 0.4]);
      }
      // Fur ruff under the chin.
      sphere(head, accent, 0.15, [0, -0.07, 0.14], [1.5, 0.6, 0.7]);
      // Mauve sash with a glowing clasp.
      part(torso, new THREE.TorusGeometry(0.33, 0.055, 6, 20), secondary, [0, 0.12, 0], [1.45, 0, 0], [1, 1, 0.82]);
      part(torso, new THREE.OctahedronGeometry(0.09), glow, [0, 0.32, 0.3], [0, 0, Math.PI / 4], [1, 1.2, 0.45]);
      // Fluffy shorts and mauve boots.
      for (const leg of [legL, legR]) {
        sphere(leg, accent, 0.19, [0, -0.12, 0.02], [1.02, 0.8, 1.02]);
        box(leg, secondary, [0.3, 0.12, 0.42], [0, -0.66, 0.06]);
      }
      // Four luminous wings: two big upper wings and two smaller lower wings.
      for (const s of [-1, 1]) {
        const wingMat = new THREE.MeshBasicMaterial({
          color: c.glow,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const lowerMat = new THREE.MeshBasicMaterial({
          color: c.glow,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const spotMat = new THREE.MeshBasicMaterial({
          color: c.secondary,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const upper = new THREE.Group();
        upper.position.set(s * 0.2, 1.52, -0.42);
        upper.userData.baseZ = s * 0.1;
        upper.userData.dir = s;
        body.add(upper);
        part(upper, new THREE.CircleGeometry(0.74, 18), wingMat, [s * 0.52, 0.14, 0], [-0.3, s * 0.55, 0], [0.66, 1.1, 1]);
        part(upper, new THREE.CircleGeometry(0.17, 14), spotMat, [s * 0.66, 0.16, 0.03], [-0.3, s * 0.55, 0], [0.66, 1.1, 1]);
        wings.push(upper);
        const lower = new THREE.Group();
        lower.position.set(s * 0.18, 1.42, -0.4);
        lower.userData.baseZ = -s * 0.05;
        lower.userData.dir = s;
        body.add(lower);
        part(lower, new THREE.CircleGeometry(0.5, 16), lowerMat, [s * 0.42, -0.36, -0.02], [-0.2, s * 0.5, 0], [0.66, 1.0, 1]);
        wings.push(lower);
      }
      // Soft shoulders and glowing cuffs.
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.205, [0, 0.04, 0], [1.1, 0.7, 1.08]);
        part(arm, new THREE.TorusGeometry(0.125, 0.035, 6, 14), accent, [0, -0.6, 0], [Math.PI / 2, 0, 0]);
        sphere(arm, glow, 0.085, [0, -0.74, 0.04]);
      }
      dualArmAttack = true;
      break;
    }
  }

  return {
    group,
    body,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    cape,
    wings,
    glow: glowSprite,
    scale,
    leftRest,
    rightRest,
    dualArmAttack,
  };
}

export interface PoseInput {
  time: number;
  moving: boolean;
  attackAnim: number;
  abilityAnim: number;
  hitFlash?: number;
}

/** Pose a hero rig for idle, running, attacking and casting. */
export function poseHeroRig(rig: HeroRig, input: PoseInput): void {
  const t = input.time;
  const ATTACK_TIME = 0.22;
  const attack = input.attackAnim > 0 ? Math.sin(Math.min(1, 1 - input.attackAnim / ATTACK_TIME) * Math.PI) : 0;
  const cast = input.abilityAnim > 0 ? Math.sin((1 - input.abilityAnim / 0.42) * Math.PI) : 0;
  const stride = input.moving ? Math.sin(t * 11.5) : 0;

  rig.legL.rotation.x = stride * 0.62;
  rig.legR.rotation.x = -stride * 0.62;
  rig.body.position.y = input.moving ? Math.abs(Math.sin(t * 11.5)) * 0.075 : Math.sin(t * 2.2) * 0.025 + (input.hitFlash ? -0.05 : 0);
  rig.body.rotation.x = (input.moving ? 0.07 : 0) - cast * 0.1;
  rig.body.rotation.z = input.moving ? Math.sin(t * 11.5) * 0.025 : Math.sin(t * 1.7) * 0.012;
  rig.head.rotation.y = Math.sin(t * 1.1) * 0.08 + cast * 0.15;
  rig.head.position.y = 1.92 + Math.sin(t * 2.2 + 0.4) * 0.012 - cast * 0.06;

  rig.armR.rotation.x = rig.rightRest - attack * 1.5 - cast * 0.55;
  rig.armR.rotation.z = -0.07 - cast * 0.25;
  rig.armL.rotation.x = rig.leftRest - attack * (rig.dualArmAttack ? 1.4 : 0.1) - cast * 0.55;
  rig.armL.rotation.z = 0.07 + cast * 0.25;

  if (rig.cape) {
    rig.cape.rotation.x = 0.1 + (input.moving ? 0.38 : 0.04) + Math.sin(t * 3.1) * 0.055 + cast * 0.3;
    rig.cape.rotation.z = Math.sin(t * 2.3) * 0.035;
  }
  for (let i = 0; i < rig.wings.length; i++) {
    const wing = rig.wings[i];
    if (!wing) continue;
    const baseZ = (wing.userData.baseZ as number | undefined) ?? 0;
    const dir = (wing.userData.dir as number | undefined) ?? (i % 2 === 0 ? 1 : -1);
    const flapSpeed = input.moving ? 20 : 7;
    wing.rotation.z = baseZ + dir * 0.16 + Math.sin(t * flapSpeed + i * 1.3) * 0.22 + cast * dir * 0.2;
  }
  if (rig.glow) {
    const material = rig.glow.material as THREE.SpriteMaterial;
    material.opacity = 0.28 + cast * 0.45 + Math.sin(t * 2.6) * 0.05;
    const s = 3.1 + cast * 1.4;
    rig.glow.scale.set(s, s, 1);
  }
}

/** Release every geometry and material under a rig. */
export function disposeRig(rig: HeroRig): void {
  rig.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
  const sprite = rig.glow;
  if (sprite) (sprite.material as THREE.SpriteMaterial).dispose();
}
