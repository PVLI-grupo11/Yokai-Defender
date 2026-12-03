import { styles, configs } from "../game.js";
import Bullet from "./bullet.js";

// TODO: meter animaciones de cada yokai (dos frames para el idle,
// dos para disparar y dos para cuando muere)

const MAX_UPGRADES = 5;     // veces que se puede mejorar un yokai
const UPGRADE_MULT = 1.25;  // cada mejora multiplica el daño o la velocidad de disparo
const BASE_DAMAGE = 25;     // daño de cada bala sin mejoras
const ROOT_EVERY = 3;       // cadencia enraizado

// barra de vida
const BAR_WIDTH = 40;
const BAR_HEIGHT = 5;
const BAR_Y = -48;

const ATTACK_TIMEOUT = 300;    // ms sin recibir daño para dar el ataque por terminado
const REGEN_PER_SECOND = 20;   // vida que recupera por segundo

// clase base de la que hereda cada tipo de yokai
export default class Yokai extends Phaser.GameObjects.Container {

  constructor(scene, x, y, texture, health, delay) {
    super(scene, x, y);

    this.health = health; // vida de dicho yokai
    this.maxHealth = health;    // para la barra y para saber hasta dónde regenerar
    this.underAttack = false;   // true mientras le están haciendo daño
    this.lastHit = 0;           // momento (ms) del último golpe recibido
    this.delay = delay; // ms entre cada acción

    this.branch = null; // mejora elegida: "speed", "damage" o null si no tiene
    this.level = 0; // veces que se ha mejorado
    this.damageMult = 1; // multiplicador del daño de sus balas

    // texto con el nivel de mejora, debajo del yokai
    this.levelText = new Phaser.GameObjects.Text(scene, 0, 40, "", styles.level_text).setOrigin(0.5);

    // texto con lo que devuelve al borrarlo, la mitad del coste (solo visible en modo borrado)
    this.refund = Math.floor(this.constructor.cost / 2);
    this.cashback = new Phaser.GameObjects.Text(scene, 0, -35, "+" + this.refund, styles.cashback_text)
      .setOrigin(0.5)
      .setVisible(false);

    // imagen y texto del yokai, se destruyen junto al contenedor
    this.image = new Phaser.GameObjects.Image(scene, 0, 0, texture);  // guardada para hacerla temblar
    this.add([this.image, this.cashback, this.levelText]);
    this.createHealthBar();
    scene.add.existing(this);
  }

  // al colocarlo empieza a actuar cada delay ms
  start() {
    this.timer = this.scene.time.addEvent({ delay: this.delay, loop: true, callback: () => { if (this.canShoot()) this.shoot(); } });  // CAMBIADO: solo dispara si puede
    this.once("destroy", () => this.timer.remove()); // el temporizador es de la escena
  }

  // la primera mejora cuesta la mitad del yokai y cada una el doble que la anterior
  upgradeCost() {
    return Math.floor(this.constructor.cost / 2) * Math.pow(2, this.level);
  }

  // se puede mejorar si no está al máximo y es su rama
  canUpgrade(branch) {
    return this.level < MAX_UPGRADES && (this.branch === null || this.branch === branch);
  }

  // subir nivel
  upgrade(branch) {
    this.branch = branch;
    this.level++;
    if (branch === "speed") {
      this.delay /= UPGRADE_MULT;
      this.timer.delay = this.delay; // el temporizador usa el nuevo tiempo desde el siguiente disparo
      this.levelText.setText("Vel " + this.level);
    }
    else {
      this.damageMult *= UPGRADE_MULT;
      this.levelText.setText("Daño " + this.level);
    }
  }

  // recibe daño y se destruye si se queda sin vida
  damage(damage) {
    this.health -= damage;
    if (this.health <= 0) {
      this.die();
      return;
    }

    this.lastHit = this.scene.time.now;          // apunta cuándo le han dado
    if (!this.underAttack) this.startAttack();   // solo la primera vez de cada ataque
    this.updateHealthBar();
  }

  // muere y desaparece del mapa
  die() {
    this.stopShake();
    this.destroy();
  }

  preUpdate(time, delta) {
    // si lleva un rato sin recibir daño, el ataque ha terminado
    if (this.underAttack && this.scene.time.now - this.lastHit > ATTACK_TIMEOUT) this.endAttack();
    // si no le atacan y le falta vida, regenera
    else if (!this.underAttack && this.health < this.maxHealth) this.regenerate(delta);
  }

   //----------estado bajo ataque----------------------------------------

  // empieza a recibir daño: muestra la barra y tiembla
  startAttack() {
    this.underAttack = true;
    this.barBg.setVisible(true);
    this.barFill.setVisible(true);
    this.startShake();
  }

  // ha sobrevivido: deja de temblar
  endAttack() {
    this.underAttack = false;
    this.stopShake();
  }

  // recupera vida poco a poco, al llenarse oculta la barra
  regenerate(delta) {
    this.health = Math.min(this.health + REGEN_PER_SECOND * delta / 1000, this.maxHealth);
    this.updateHealthBar();

    if (this.health === this.maxHealth) {
      this.barBg.setVisible(false);
      this.barFill.setVisible(false);
    }
  }

  //----------barra de vida--------------------------------------------------

  // crea la barra dentro del contenedor, oculta hasta que le ataquen
  createHealthBar() {
    // fondo negro
    this.barBg = new Phaser.GameObjects.Rectangle(this.scene, 0, BAR_Y, BAR_WIDTH + 2, BAR_HEIGHT + 2, 0x000000)
      .setVisible(false);

    // relleno, con origen a la izquierda para que se vacíe de derecha a izquierda
    this.barFill = new Phaser.GameObjects.Rectangle(this.scene, -BAR_WIDTH / 2, BAR_Y, BAR_WIDTH, BAR_HEIGHT, 0x4caf50)
      .setOrigin(0, 0.5)
      .setVisible(false);

    this.add([this.barBg, this.barFill]);
  }

  // ajusta el tamaño y el color de la barra a la vida que queda
  updateHealthBar() {
    const ratio = Math.max(this.health, 0) / this.maxHealth;  // entre 0 y 1

    this.barFill.scaleX = ratio;
    if (ratio > 0.5) this.barFill.setFillStyle(0x4caf50);        // verde
    else if (ratio > 0.25) this.barFill.setFillStyle(0xffd23f);  // amarillo
    else this.barFill.setFillStyle(0xe4572e);                    // rojo
  }

  //----------temblor---------------------------------------

  // la imagen se balancea sin parar mientras le atacan
  startShake() {
    this.scene.tweens.add({
      targets: this.image,
      angle: { from: -4, to: 4 },
      duration: 50,
      yoyo: true,
      repeat: -1   //infinito, se para en stopShake
    });
  }

  // para el temblor y deja la imagen recta
  stopShake() {
    this.scene.tweens.killTweensOf(this.image);
    this.image.setAngle(0);
  }

//algún enemigo visible en su fila, por delante?
  canShoot() {
    return this.scene.hasEnemyAhead(this.row, this.x);
  }

  // disparo cada delay ms
  shoot() { }
}

// genera alegría
export class JoyYokai extends Yokai {
  static cost = 25;

  constructor(scene, x, y) { super(scene, x, y, "yokai-joy", 100, configs.JOY_DELAY); }

  canShoot() { return true; }  //la alegria se genera haya o no enemigos

  shoot() { this.scene.hud.sendJoy(this.x, this.y - 20, configs.JOY_VALUE); }  //la alegria vuela al HUD y se suma al llegar
}

// dispara fuego
export class FireYokai extends Yokai {
  static cost = 50;

  constructor(scene, x, y) { super(scene, x, y, "yokai-fire", 100, 1500); }

  shoot() { new Bullet(this.scene, this.x, this.y, 0xe4572e, BASE_DAMAGE * this.damageMult, "fire", true); }  // atraviesa a los enemigos
}

// dispara planta
export class PlantYokai extends Yokai {
  static cost = 100;

  constructor(scene, x, y) {
    super(scene, x, y, "yokai-plant", 150, 1500);
    this.shots = 0; // disparos que lleva
  }

  // cada ROOT_EVERY disparos, la bala enraíza al enemigo
  shoot() {
    this.shots++;
    const bullet = new Bullet(this.scene, this.x, this.y, 0x4caf50, BASE_DAMAGE * this.damageMult, "plant");
    if (this.shots % ROOT_EVERY === 0) bullet.effect = "root";  
  }
}

// dispara agua
export class WaterYokai extends Yokai {
  static cost = 150;

  constructor(scene, x, y) { super(scene, x, y, "yokai-water", 100, 1500); }

  // todas sus balas ralentizan al enemigo
  shoot() {
    const bullet = new Bullet(this.scene, this.x, this.y, 0x3f88c5, BASE_DAMAGE * this.damageMult, "water");
    bullet.effect = "slow";
  }
}
