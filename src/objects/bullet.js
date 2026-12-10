const BULLET_SPEED = 300;
const BURN_IMPACT = 0.2;  //parte del daño que hace la bala de fuego al impactar (además de la quemadura)
const HITBOX = 12; // tamaño de la caja de choque, más pequeña que el dibujo (24x24)

// clase de la bala
export default class Bullet extends Phaser.GameObjects.Image {

  // texture: "bullet-fire", "bullet-water", "bullet-plant" o "bullet-root"
  constructor(scene, x, y, texture, damage, element, atraviesa = false) {
    super(scene, x, y, texture);

    this.damage = damage;
    this.element = element;      // fire, water o plant: el del yokai que la dispara
    this.atraviesa = atraviesa;  // para las balas de fuego que atraviesan a los enemigos
    if (atraviesa) this.hitEnemies = []; // el overlap puede repetirse mientras sigue tocando al enemigo
    this.effect = null;          // "root" enraíza, "slow" ralentiza o "burn" quema, lo pone el yokai que la dispara

    scene.add.existing(this);
    scene.bullets.add(this);
    this.body.setSize(HITBOX, HITBOX);
    this.body.setVelocityX(BULLET_SPEED);
    scene.sound.play("shoot");
  }

  hit(enemy) { //depende del tipo de bala funciona de una manera u otra
    if (this.active && (!this.atraviesa || !this.hitEnemies.includes(enemy))) {
      if (this.effect === "burn") {
        enemy.damage(this.damage * BURN_IMPACT, this.element);  // golpe directo reducido
        enemy.burn(this.damage, this.element);                  // y además la quemadura completa, por tandas
      }
      else enemy.damage(this.damage, this.element);
      this.scene.sound.play("hit"); // solo el impacto: las tandas de la quemadura no suenan
      if (this.effect === "root") enemy.root();
      else if (this.effect === "slow") enemy.slow();
      if (this.atraviesa) this.hitEnemies.push(enemy);
      else this.destroy();
    }
  }

  preUpdate() {
    if (this.x > this.scene.scale.width) this.destroy();
  }
}
