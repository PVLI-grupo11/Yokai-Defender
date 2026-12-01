const BULLET_SPEED = 300;

// clase de la bala
export default class Bullet extends Phaser.GameObjects.Rectangle {

  constructor(scene, x, y, color, damage, element, atraviesa = false) {
    super(scene, x, y, 12, 12, color);

    this.damage = damage;
    this.element = element;      // fire, water o plant: el del yokai que la dispara
    this.atraviesa = atraviesa;  // para las balas de fuego que atraviesan a los enemigos
    if (atraviesa) this.hitEnemies = []; // el overlap puede repetirse mientras sigue tocando al enemigo
    this.effect = null;          // "root" enraíza o "slow" ralentiza, lo pone el yokai que la dispara

    scene.add.existing(this);
    scene.bullets.add(this);
    this.body.setVelocityX(BULLET_SPEED);
  }

  hit(enemy) { //depende del tipo de bala funciona de una manera u otra
    if (this.active && (!this.atraviesa || !this.hitEnemies.includes(enemy))) {
      enemy.damage(this.damage, this.element);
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
