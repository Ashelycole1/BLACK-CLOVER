// Kinematic capsule mover: acceleration-based ground/air movement, gravity, jump (coyote + variable
// height) and collision against StaticWorld. No input or rendering here; player.js feeds it intent.
// Pure enough to unit-test with a StaticWorld (tests/playerController.test.js).
export class PlayerController {
  constructor(data, world) {
    this.d = data;
    this.world = world;
    this.pos = { x: 0, y: 0, z: 0 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.grounded = true;
    this.timeSinceGrounded = 0;
    this.jumpHeld = false;
  }

  teleport(x, y, z) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.grounded = true;
  }

  canJump() { return this.grounded || this.timeSinceGrounded <= this.d.jump.coyoteTime; }

  jump() {
    this.vel.y = this.d.jump.velocity;
    this.grounded = false;
    this.timeSinceGrounded = this.d.jump.coyoteTime + 1; // consume coyote time
    this.jumpHeld = true;
  }

  /** Release the jump button early: cut the rise (variable jump height). */
  releaseJump() {
    if (this.jumpHeld && this.vel.y > 0) this.vel.y *= this.d.jump.releaseCut;
    this.jumpHeld = false;
  }

  /**
   * Accelerate horizontal velocity toward (wishX, wishZ) * speed.
   * wish is a direction with length 0..1 (stick magnitude is preserved).
   */
  steer(dt, wishX, wishZ, speed) {
    const m = this.d.move;
    const control = this.grounded ? 1 : m.airControl;
    const tx = wishX * speed, tz = wishZ * speed;
    const accel = (wishX || wishZ ? m.accel : m.decel) * control;
    // approach per axis on the velocity delta vector so diagonal accel isn't faster
    const dx = tx - this.vel.x, dz = tz - this.vel.z;
    const len = Math.hypot(dx, dz);
    const maxStep = accel * dt;
    if (len <= maxStep || len < 1e-6) { this.vel.x = tx; this.vel.z = tz; } else {
      this.vel.x += (dx / len) * maxStep; this.vel.z += (dz / len) * maxStep;
    }
  }

  /** Force a horizontal velocity (dodge, knockback). */
  setHorizontal(vx, vz) { this.vel.x = vx; this.vel.z = vz; }

  /** Integrate one fixed step. Returns 'landed' on the tick the capsule touches ground, else null. */
  integrate(dt) {
    const j = this.d.jump, b = this.d.body;
    const wasGrounded = this.grounded;

    // gravity (heavier when falling)
    if (!this.grounded) {
      const g = j.gravity * (this.vel.y < 0 ? j.fallGravityScale : 1);
      this.vel.y = Math.max(this.vel.y - g * dt, -j.maxFallSpeed);
    }

    // horizontal move + collision
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.world.resolveCircle(this.pos, b.radius, this.pos.y, b.height, b.stepUp);

    // vertical move + ground snap
    this.pos.y += this.vel.y * dt;
    const ground = this.world.groundHeight(this.pos.x, this.pos.z, b.radius, this.pos.y - this.vel.y * dt, b.stepUp);
    if (this.pos.y <= ground + 1e-4 && this.vel.y <= 0) {
      this.pos.y = ground; this.vel.y = 0; this.grounded = true;
    } else if (this.grounded && this.vel.y <= 0 && this.pos.y - ground <= b.stepUp) {
      this.pos.y = ground; this.vel.y = 0; // walk down small steps without "falling"
    } else {
      this.grounded = false;
    }

    // hitting a ceiling isn't possible in the arena kit (no overhangs), so no head check yet
    this.timeSinceGrounded = this.grounded ? 0 : this.timeSinceGrounded + dt;
    return !wasGrounded && this.grounded ? 'landed' : null;
  }

  horizontalSpeed() { return Math.hypot(this.vel.x, this.vel.z); }
}
