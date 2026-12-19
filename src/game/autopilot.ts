// A lightweight autopilot used by tests and the browser smoke hook.
// It kites enemies, dodges incoming orbs and fires abilities when they will connect.

import type { DoomRun } from './core';
import type { RunInput } from './types';

export function autopilotInput(run: DoomRun): RunInput {
  const p = run.player;
  const hero = run.hero;
  const alive = run.enemies.filter((e) => !e.dead && e.hp > 0);
  let mx = 0;
  let mz = 0;
  let wantAbility = false;

  // Nearest enemy.
  let target = alive[0] ?? null;
  let targetDist = target ? Math.hypot(target.x - p.x, target.z - p.z) : Infinity;
  for (const e of alive) {
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (d < targetDist) {
      targetDist = d;
      target = e;
    }
  }

  if (target) {
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const d = targetDist || 0.0001;
    const nx = dx / d;
    const nz = dz / d;

    if (hero.basicKind === 'melee') {
      if (d > target.radius + 1.7) {
        mx += nx;
        mz += nz;
      } else {
        // Circle strafe at the edge of claw range.
        const dir = p.x + p.z > 0 ? 1 : -1;
        mx += -nz * dir * 0.9 - nx * 0.12;
        mz += nx * dir * 0.9 - nz * 0.12;
      }
    } else {
      const keep = Math.max(4.6, hero.range * 0.52);
      if (d > keep + 1.2) {
        mx += nx;
        mz += nz;
      } else if (d < keep - 1.6) {
        mx -= nx * 1.15;
        mz -= nz * 1.15;
      } else {
        const dir = p.x + p.z > 0 ? 1 : -1;
        mx += -nz * dir * 0.85;
        mz += nx * dir * 0.85;
      }
      // Extra push away from anything that got too close.
      for (const e of alive) {
        const ex = p.x - e.x;
        const ez = p.z - e.z;
        const ed = Math.hypot(ex, ez) || 0.0001;
        const danger = e.radius + 3.2;
        if (ed < danger) {
          const push = ((danger - ed) / danger) * 1.6;
          mx += (ex / ed) * push;
          mz += (ez / ed) * push;
        }
      }
    }
  }

  // Dodge enemy orbs by stepping away from where they will pass.
  for (const proj of run.projectiles) {
    if (proj.owner !== 'enemy') continue;
    const rx = p.x - proj.x;
    const rz = p.z - proj.z;
    const v2 = proj.vx * proj.vx + proj.vz * proj.vz;
    if (v2 <= 0.0001) continue;
    const t = -(rx * proj.vx + rz * proj.vz) / v2;
    if (t < -0.05 || t > 0.95) continue;
    const closestX = rx + proj.vx * t;
    const closestZ = rz + proj.vz * t;
    const miss = Math.hypot(closestX, closestZ);
    if (miss > 2.3) continue;
    const prox = 1 - Math.max(0, t) / 0.95;
    const perpX = -proj.vz;
    const perpZ = proj.vx;
    const side = perpX * closestX + perpZ * closestZ >= 0 ? 1 : -1;
    const len = Math.hypot(perpX, perpZ) || 1;
    mx += (perpX / len) * side * 2.6 * prox;
    mz += (perpZ / len) * side * 2.6 * prox;
  }

  // Stay inside the arena disc.
  const radius = Math.hypot(p.x, p.z);
  if (radius > 10.6) {
    const pull = ((radius - 10.6) / 2.4) * 2.4;
    mx -= (p.x / radius) * pull;
    mz -= (p.z / radius) * pull;
  }

  // Dash needs a clear direction, so bias the stick toward the target on that frame.
  const dashWanted =
    hero.abilityKind === 'dash' &&
    p.abilityCooldown <= 0 &&
    target != null &&
    targetDist < 8.8 &&
    targetDist > 0.4;

  if (p.abilityCooldown <= 0 && target) {
    switch (hero.abilityKind) {
      case 'nova': {
        const inRadius = alive.filter(
          (e) => Math.hypot(e.x - p.x, e.z - p.z) <= hero.abilityRadius + e.radius * 0.45,
        ).length;
        wantAbility = inRadius > 0;
        if (!wantAbility) {
          // Walk in so the blast connects.
          const dx = target.x - p.x;
          const dz = target.z - p.z;
          const d = Math.hypot(dx, dz) || 1;
          mx += (dx / d) * 1.2;
          mz += (dz / d) * 1.2;
        }
        break;
      }
      case 'storm':
        wantAbility = alive.length > 0;
        break;
      case 'volley':
        wantAbility = alive.length >= 2 || target.kind === 'boss' || target.hp > hero.abilityDamage * 1.6;
        break;
      case 'dash':
        wantAbility = dashWanted;
        break;
      case 'rift':
        wantAbility = targetDist < 10.5;
        break;
      case 'timewarp': {
        const near = alive.filter(
          (e) => Math.hypot(e.x - p.x, e.z - p.z) <= hero.abilityRadius + e.radius * 0.3,
        ).length;
        wantAbility = near > 0 || alive.length >= 2;
        break;
      }
    }
  }

  if (dashWanted && target) {
    mx = target.x - p.x;
    mz = target.z - p.z;
  }

  const mag = Math.hypot(mx, mz);
  if (mag > 1) {
    mx /= mag;
    mz /= mag;
  }
  return {
    moveX: mag > 0.05 ? mx : 0,
    moveZ: mag > 0.05 ? mz : 0,
    attack: true,
    ability: wantAbility,
  };
}
