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
      // Helmet, faceplate, reactor and shoulder armour.
      sphere(head, primary, 0.305, [0, 0.14, -0.015], [0.98, 1.02, 0.98]);
      box(head, secondary, [0.45, 0.25, 0.2], [0, 0.08, 0.2]);
      box(head, accentGlow, [0.32, 0.055, 0.04], [0, 0.11, 0.31]);
      part(torso, new THREE.TorusGeometry(0.115, 0.032, 6, 18), accentGlow, [0, 0.38, 0.29]);
      part(torso, new THREE.CylinderGeometry(0.085, 0.085, 0.05, 14), glow, [0, 0.38, 0.3], [Math.PI / 2, 0, 0]);
      box(torso, dark, [0.46, 0.34, 0.08], [0, 0.36, 0.255]);
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.24, [0, 0.05, 0], [1.15, 0.72, 1.1]);
        sphere(arm, glow, 0.085, [0, -0.7, 0.13]);
      }
      box(legL, secondary, [0.3, 0.2, 0.16], [0, -0.28, 0.16]);
      box(legR, secondary, [0.3, 0.2, 0.16], [0, -0.28, 0.16]);
      break;
    }
    case 'captain': {
      // Cowl, chest star and the round Star Shield.
      sphere(head, primary, 0.293, [0, 0.125, -0.025], [0.98, 1.04, 0.94]);
      box(head, accent, [0.11, 0.14, 0.06], [-0.23, 0.2, 0.02], [0, 0, -0.35]);
      box(head, accent, [0.11, 0.14, 0.06], [0.23, 0.2, 0.02], [0, 0, 0.35]);
      part(torso, new THREE.OctahedronGeometry(0.13), accent, [0, 0.4, 0.31], [0, 0, Math.PI / 4], [1, 1, 0.34]);
      box(torso, accent, [0.56, 0.06, 0.05], [0, 0.55, 0.27]);
      sphere(armL, secondary, 0.23, [0, 0.04, 0], [1.1, 0.7, 1.1]);
      sphere(armR, secondary, 0.23, [0, 0.04, 0], [1.1, 0.7, 1.1]);
      const shield = new THREE.Group();
      shield.position.set(-0.04, -0.6, 0.3);
      armL.add(shield);
      part(shield, new THREE.CylinderGeometry(0.5, 0.5, 0.08, 28), secondary, [0, 0, 0], [Math.PI / 2, 0, 0]);
      part(shield, new THREE.TorusGeometry(0.39, 0.055, 6, 28), accent, [0, 0, 0.05]);
      part(shield, new THREE.TorusGeometry(0.23, 0.04, 6, 24), primary, [0, 0, 0.06]);
      part(shield, new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20), secondary, [0, 0, 0.02], [Math.PI / 2, 0, 0]);
      part(shield, new THREE.OctahedronGeometry(0.14), accent, [0, 0, 0.085], [0, 0, Math.PI / 4], [1, 1, 0.36]);
      leftRest = -0.72;
      break;
    }
    case 'thunder': {
      // Winged helm, crimson cape and Stormbreaker-style hammer.
      sphere(head, secondary, 0.3, [0, 0.16, -0.02], [0.98, 0.92, 0.98]);
      box(head, secondary, [0.42, 0.2, 0.2], [0, 0.07, 0.16]);
      for (const s of [-1, 1]) {
        part(head, new THREE.BoxGeometry(0.26, 0.11, 0.05), accent, [s * 0.33, 0.28, 0.02], [0, 0, s * 0.55]);
      }
      box(head, accentGlow, [0.3, 0.05, 0.04], [0, 0.12, 0.275]);
      sphere(armL, secondary, 0.24, [0, 0.04, 0], [1.12, 0.7, 1.1]);
      sphere(armR, secondary, 0.24, [0, 0.04, 0], [1.12, 0.7, 1.1]);
      addCape(1.05, 1.42);
      const hammer = new THREE.Group();
      hammer.position.set(0, -0.68, 0.06);
      hammer.rotation.x = -1.15;
      armR.add(hammer);
      cyl(hammer, dark, 0.05, 0.06, 1.2, [0, 0.35, 0]);
      cyl(hammer, accent, 0.06, 0.06, 0.22, [0, 0.93, 0]);
      box(hammer, secondary, [0.66, 0.34, 0.36], [0, 1.08, 0]);
      box(hammer, accent, [0.72, 0.07, 0.4], [0, 1.08, 0]);
      box(hammer, accentGlow, [0.5, 0.06, 0.3], [0, 1.24, 0]);
      rightRest = -0.2;
      dualArmAttack = false;
      break;
    }
    case 'titan': {
      // Jade giant: bulkier torso, huge fists and torn purple trousers.
      scale = 1.12;
      torso.scale.set(1.25, 1.16, 1.18);
      armL.position.x = -0.69;
      armR.position.x = 0.69;
      for (const arm of [armL, armR]) {
        arm.scale.set(1.28, 1.12, 1.28);
        sphere(arm, primary, 0.235, [0, -0.72, 0.02], [1.05, 1, 1.05]);
      }
      sphere(armL, skin, 0.0, [0, 0, 0]);
      // Exposed jade arms and shoulders.
      capsule(armL, primary, 0.155, 0.5, [0, -0.3, 0]);
      capsule(armR, primary, 0.155, 0.5, [0, -0.3, 0]);
      sphere(armL, primary, 0.25, [0, 0.04, 0], [1.05, 0.85, 1.05]);
      sphere(armR, primary, 0.25, [0, 0.04, 0], [1.05, 0.85, 1.05]);
      // Torn trouser legs.
      box(legL, secondary, [0.34, 0.38, 0.36], [0, -0.25, 0]);
      box(legR, secondary, [0.34, 0.38, 0.36], [0, -0.25, 0]);
      // Head and hair.
      sphere(head, primary, 0.275, [0, 0.1, 0], [0.96, 1.04, 0.96]);
      sphere(head, hair, 0.285, [0, 0.25, -0.04], [0.98, 0.72, 0.96]);
      box(head, hair, [0.32, 0.07, 0.12], [0, 0.21, 0.22]);
      box(head, hair, [0.12, 0.035, 0.03], [-0.1, 0.155, 0.255], [0, 0, 0.25]);
      box(head, hair, [0.12, 0.035, 0.03], [0.1, 0.155, 0.255], [0, 0, -0.25]);
      break;
    }
    case 'nightweb': {
      // Full mask with big white lenses and a black spider emblem.
      sphere(head, primary, 0.3, [0, 0.12, -0.01], [0.98, 1.04, 0.96]);
      for (const s of [-1, 1]) {
        sphere(head, eyeMat, 0.115, [s * 0.115, 0.12, 0.245], [1.25, 0.86, 0.34]);
      }
      part(torso, new THREE.OctahedronGeometry(0.12), dark, [0, 0.4, 0.3], [0, 0, 0], [1, 1.25, 0.35]);
      for (const s of [-1, 0, 1]) {
        part(torso, new THREE.BoxGeometry(0.03, 0.22, 0.03), dark, [s * 0.13, 0.4, 0.32], [0, 0, s * 0.6]);
      }
      box(torso, secondary, [0.28, 0.42, 0.05], [0, 0.34, 0.285]);
      for (const arm of [armL, armR]) {
        box(arm, dark, [0.22, 0.12, 0.24], [0, -0.62, 0.02]);
        sphere(arm, primary, 0.17, [0, -0.72, 0]);
      }
      box(legL, primary, [0.29, 0.32, 0.38], [0, -0.53, 0.02]);
      box(legR, primary, [0.29, 0.32, 0.38], [0, -0.53, 0.02]);
      dualArmAttack = true;
      break;
    }
    case 'ember': {
      // Long red hair, Ember Crown and glowing hands.
      sphere(head, skin, 0.272, [0, 0.1, 0.01]);
      sphere(head, hair, 0.292, [0, 0.2, -0.05], [1.02, 0.95, 1.02]);
      capsule(head, hair, 0.17, 0.62, [0, -0.16, -0.2]);
      capsule(head, hair, 0.11, 0.42, [-0.26, 0.02, -0.12], [0, 0, 0.12]);
      capsule(head, hair, 0.11, 0.42, [0.26, 0.02, -0.12], [0, 0, -0.12]);
      part(head, new THREE.TorusGeometry(0.215, 0.035, 6, 20), accent, [0, 0.32, 0], [-0.2, 0, 0]);
      for (const s of [-1, 0, 1]) {
        cone(head, accentGlow, 0.055, 0.24, [s * 0.16, 0.47, s === 0 ? 0.02 : -0.02], [0, 0, -s * 0.28]);
      }
      for (const arm of [armL, armR]) {
        sphere(arm, glow, 0.18, [0, -0.7, 0.02]);
      }
      sphere(armL, secondary, 0.215, [0, 0.04, 0], [1.1, 0.68, 1.08]);
      sphere(armR, secondary, 0.215, [0, 0.04, 0], [1.1, 0.68, 1.08]);
      addCape(0.86, 1.08);
      dualArmAttack = true;
      break;
    }
    case 'stormcaller': {
      // White hair, ice tiara, pale cape and glowing frost hands.
      sphere(head, hair, 0.3, [0, 0.17, -0.045], [1.02, 1.02, 1.04]);
      sphere(head, skin, 0.262, [0, 0.085, 0.045]);
      capsule(head, hair, 0.17, 0.86, [0, -0.22, -0.22]);
      capsule(head, hair, 0.1, 0.6, [-0.28, -0.1, -0.16], [0, 0, 0.1]);
      capsule(head, hair, 0.1, 0.6, [0.28, -0.1, -0.16], [0, 0, -0.1]);
      box(head, accent, [0.34, 0.07, 0.05], [0, 0.29, 0.24]);
      part(head, new THREE.OctahedronGeometry(0.085), glow, [0, 0.35, 0.25], [0, 0, 0], [1, 1.5, 0.5]);
      for (const arm of [armL, armR]) {
        sphere(arm, glow, 0.16, [0, -0.7, 0.02]);
        sphere(arm, accent, 0.225, [0, 0.045, 0], [1.12, 0.68, 1.1]);
      }
      addCape(1.08, 1.4);
      dualArmAttack = true;
      break;
    }
    case 'panther': {
      // Ears, violet necklace and glowing claws.
      sphere(head, primary, 0.3, [0, 0.13, -0.01], [0.98, 1.02, 0.98]);
      for (const s of [-1, 1]) {
        cone(head, primary, 0.09, 0.22, [s * 0.18, 0.38, 0], [0, 0, -s * 0.15]);
        sphere(head, eyeMat, 0.055, [s * 0.11, 0.12, 0.268], [1.5, 0.6, 0.4]);
      }
      box(head, primary, [0.44, 0.16, 0.2], [0, 0.04, 0.17]);
      part(torso, new THREE.TorusGeometry(0.3, 0.035, 6, 22), accent, [0, 0.62, 0.06], [1.25, 0, 0], [1, 1, 0.9]);
      part(torso, new THREE.OctahedronGeometry(0.085), accentGlow, [0, 0.5, 0.31], [0, 0, Math.PI / 4], [1, 1.3, 0.5]);
      for (const arm of [armL, armR]) {
        for (const k of [-1, 0, 1]) {
          cone(arm, accentGlow, 0.035, 0.36, [k * 0.07, -0.86, 0.12], [0.25, 0, k * 0.12]);
        }
      }
      dualArmAttack = true;
      break;
    }
    case 'sorcerer': {
      // Blue robes, red Cloak of the Rift and a glowing amulet.
      torso.scale.set(1.08, 1.05, 1.02);
      head.rotation.z = 0;
      part(body, new THREE.ConeGeometry(0.62, 1.15, 12), primary, [0, 0.62, -0.02]);
      sphere(head, skin, 0.272, [0, 0.1, 0.01]);
      sphere(head, hair, 0.285, [0, 0.2, -0.045], [1.0, 0.92, 1.0]);
      cone(head, hair, 0.1, 0.26, [0, -0.12, 0.22], [Math.PI, 0, 0], [1, 1, 0.7]);
      for (const s of [-1, 1]) {
        box(head, hair, [0.09, 0.03, 0.04], [s * 0.095, 0.2, 0.255], [0, 0, s * 0.28]);
      }
      // High collar.
      box(torso, secondary, [0.3, 0.72, 0.1], [-0.34, 0.6, -0.1], [0.1, 0, -0.35]);
      box(torso, secondary, [0.3, 0.72, 0.1], [0.34, 0.6, -0.1], [0.1, 0, 0.35]);
      part(torso, new THREE.TorusGeometry(0.11, 0.03, 6, 18), accentGlow, [0, 0.41, 0.33]);
      part(torso, new THREE.OctahedronGeometry(0.08), glow, [0, 0.41, 0.34], [0, 0, 0], [0.7, 1.3, 0.5]);
      addCape(1.18, 1.5);
      dualArmAttack = false;
      break;
    }
    case 'ranger': {
      // Space jacket, breathing mask and twin blasters.
      sphere(head, hair, 0.29, [0, 0.2, -0.03], [1.02, 0.86, 1.02]);
      box(head, secondary, [0.44, 0.2, 0.22], [0, 0.05, 0.15]);
      for (const s of [-1, 1]) {
        sphere(head, accentGlow, 0.06, [s * 0.11, 0.14, 0.265], [1.3, 0.8, 0.4]);
      }
      box(torso, secondary, [0.72, 0.3, 0.44], [0, 0.46, 0]);
      box(torso, accent, [0.16, 0.26, 0.06], [-0.3, 0.3, 0.25]);
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.225, [0, 0.04, 0], [1.1, 0.7, 1.08]);
        const blaster = new THREE.Group();
        blaster.position.set(0, -0.72, 0.18);
        arm.add(blaster);
        box(blaster, dark, [0.15, 0.2, 0.46], [0, 0.02, 0.12]);
        cyl(blaster, accent, 0.055, 0.07, 0.34, [0, 0.06, 0.46], [Math.PI / 2, 0, 0]);
        box(blaster, glow, [0.06, 0.06, 0.2], [0, 0.13, 0.22]);
      }
      leftRest = -0.2;
      rightRest = -0.2;
      dualArmAttack = true;
      break;
    }
    case 'warden': {
      // Blonde archer with a quiver and a tall bow.
      sphere(head, hair, 0.295, [0, 0.2, -0.04], [1.02, 0.9, 1.02]);
      capsule(head, hair, 0.12, 0.55, [0, -0.12, -0.22]);
      sphere(head, skin, 0.262, [0, 0.085, 0.04]);
      box(head, secondary, [0.34, 0.07, 0.06], [0, 0.245, 0.22]);
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.22, [0, 0.04, 0], [1.1, 0.7, 1.08]);
        box(arm, accent, [0.2, 0.1, 0.2], [0, -0.58, 0.02]);
      }
      // Quiver and arrows on the back.
      const quiver = new THREE.Group();
      quiver.position.set(0.24, 1.42, -0.35);
      quiver.rotation.set(0.15, 0, -0.22);
      body.add(quiver);
      cyl(quiver, dark, 0.13, 0.11, 0.75, [0, 0.22, 0]);
      for (const k of [-0.06, 0, 0.06]) {
        cyl(quiver, accent, 0.018, 0.018, 0.62, [k, 0.72, 0]);
        box(quiver, secondary, [0.06, 0.14, 0.02], [k, 1.02, 0]);
      }
      addCape(0.9, 1.15);
      // Bow carried in the left hand.
      const bow = new THREE.Group();
      bow.position.set(-0.1, -0.58, 0.22);
      armL.add(bow);
      part(bow, new THREE.TorusGeometry(0.56, 0.045, 6, 22, Math.PI), accent, [0, 0, 0], [0, 0, -Math.PI / 2]);
      cyl(bow, accent, 0.04, 0.04, 0.38, [0, 0.05, 0], [0, 0, 0]);
      cyl(bow, dark, 0.012, 0.012, 1.12, [-0.03, 0, 0]);
      leftRest = -0.95;
      dualArmAttack = false;
      break;
    }
    case 'monarch': {
      // Antennae, glowing wings and a yellow-and-black suit.
      sphere(head, skin, 0.262, [0, 0.09, 0.03]);
      sphere(head, hair, 0.285, [0, 0.2, -0.05], [1.02, 0.86, 1.0]);
      box(head, secondary, [0.34, 0.08, 0.18], [0, 0.19, 0.13]);
      for (const s of [-1, 1]) {
        cyl(head, accent, 0.022, 0.028, 0.34, [s * 0.13, 0.4, 0], [0, 0, -s * 0.32]);
        sphere(head, accentGlow, 0.055, [s * 0.19, 0.56, 0]);
        sphere(head, eyeMat, 0.075, [s * 0.115, 0.11, 0.25], [1.35, 0.85, 0.4]);
      }
      for (const s of [-1, 1]) {
        const wing = part(
          body,
          new THREE.CircleGeometry(0.62, 16),
          new THREE.MeshBasicMaterial({
            color: c.glow,
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          }),
          [s * 0.5, 1.5, -0.48],
          [-0.25, s * 0.62, s * 0.25],
          [0.62, 1.15, 1],
        );
        wings.push(wing);
      }
      box(torso, secondary, [0.5, 0.34, 0.06], [0, 0.36, 0.27]);
      box(torso, accent, [0.16, 0.16, 0.07], [0, 0.37, 0.3], [0, 0, Math.PI / 4]);
      for (const arm of [armL, armR]) {
        sphere(arm, secondary, 0.205, [0, 0.04, 0], [1.08, 0.7, 1.06]);
        box(arm, accent, [0.14, 0.12, 0.2], [0, -0.65, 0.06]);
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
    if (wing) wing.rotation.z = Math.sin(t * (input.moving ? 26 : 9) + i * Math.PI) * 0.28 + (i === 0 ? 0.25 : -0.25);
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
