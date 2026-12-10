import { styles } from "../game.js";
// TODO: meter animaciones de cada enemigo (dos frames para el avance,
// dos para "comer" o destruir yokai y dos para cuando muere)

// barra de vida
const BAR_WIDTH = 40;
const BAR_HEIGHT = 5;

const FLASH_TIME = 80; //ms que el enemigo se queda en blanco al recibir daño

const ROOT_TIME = 3000; //ms que se queda parado al enraizarlo
const SLOW_TIME = 3000; //ms que dura la ralentización
const SLOW_MULT = 0.75; ///multiplicador por la velocidad
const SLOW_TINT = 0x3a7bd5; //color del enemigo ralentizado
const ROOT_TINT = 0x3fae3f; //color del enemigo enraizado
const BURN_TINT = 0xd8452b; //color del enemigo quemándose

const BURN_TICKS = 3;       //tandas en las que se reparte el daño de la quemadura
const BURN_TICK_TIME = 1000; //ms entre tandas

// al morir sale volando
const FLY_GRAVITY = 900;   // gravedad que le hace caer
const FLY_JUMP = -350;     // velocidad hacia arriba del salto (negativa = hacia arriba)
const FLY_SPIN = 500;      // grados por segundo que gira
const FLY_TIME = 1200;     // ms que tarda en desaparecer

// color del número de daño según la efectividad
const EFFECTIVE_COLOR = "#ff2600"; // efectivo: naranja intenso
const NEUTRAL_COLOR = "#ffffff";   // neutral: blanco
const WEAK_COLOR = "#4da6ff";      // poco efectivo: azul

//lo que multiplica cada cosa
const DAMAGEPELEMENT = {
  fire:  { fire: 1,   plant: 1.5, water: 0.5 }, 
  water: { fire: 1.5, plant: 0.5, water: 1 },   
  plant: { fire: 0.5, plant: 1,   water: 1.5 },  
};

export default class Enemy extends Phaser.GameObjects.Sprite {

  constructor(scene, row, type, health, speed) {
    const { y } = scene.getGridPos(row, 0);     // la y de su fila
    super(scene, scene.scale.width + 40, y, "enemy-" + type);    //nace fuera a la derecha, en la fila que le toca

    this.row = row;           //fila en la que está (para que los yokais lo detecten)
    this.health = health;
    this.maxHealth = health;  //para calcular cuanto ocupa la barra
    this.speed = speed;    
    this.baseSpeed = speed; //vel sin efect
    this.rootTimer = null;    //temporizador del enraizado
    this.slowTimer = null;    //temporizador de la ralentizacio
    this.element = type;      //fire, water o plant (para saber cuanto daño le hace cada bala)
    this.flashTimer = null;   //temporizador del parpadeo
    this.flashing = false;    //true durante el parpadeo blanco
    this.burnTimer = null;    //temporizador de la quemadura
    this.burnLeft = 0;        //daño de quemadura que falta por hacer

    scene.add.existing(this);
    scene.enemies.add(this);
    this.body.setSize(48, 60);
    this.body.setVelocityX(-speed);

    this.createHealthBar();
  }

   //ha empezado a entrar en la pantalla
  isOnScreen() {
    return this.x - this.displayWidth / 2 < this.scene.scale.width;
  }

  //la barra sigue al enemigo
  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    this.positionHealthBar();
  }

  //multiplica la vida 
  multiplyHealth(factor) {
    this.health *= factor;
    this.maxHealth *= factor;  //la barra de vida sigue empezando llena
  }

//recibe daño
  damage(damage, element) {
    if (!this.active) return; //ya estaba muerto

    const mult = DAMAGEPELEMENT[element][this.element];
    damage *= mult;  
    this.health -= damage;
    this.onDamaged(damage, mult);   //feedback visual


    if (this.health <= 0) this.die();
  }

  //todo el feedback visual al recibir daño
  onDamaged(damage, mult) {
    this.updateHealthBar();
    this.showDamageNumber(damage, mult);
    this.flash();
    this.shake();
  }

  // muere: sale volando y desaparece
  die() {
    this.flyAway();
    this.destroy();
  }

  // crea una copia del enemigo que sale volando hacia atrás dando vueltas y cae por la gravedad.
  // Es una copia y no el enemigo de verdad para que no la vean los yokais, las balas ni las oleadas
  flyAway() {
    const corpse = this.scene.physics.add.image(this.x, this.y, this.texture.key)
      .setScale(this.scaleX, this.scaleY)
      .setDepth(10);

    corpse.setGravityY(FLY_GRAVITY);
    corpse.setVelocity(Phaser.Math.Between(100, 250), FLY_JUMP); // hacia atrás (derecha) y hacia arriba
    corpse.setAngularVelocity(FLY_SPIN);

    // se va haciendo transparente y al final se borra
    this.scene.tweens.add({
      targets: corpse,
      alpha: 0,
      duration: FLY_TIME,
      onComplete: () => corpse.destroy()
    });
  }

  // se queda parado el tiempo puesto en Root:Time
  root() {
    if (!this.active) return; 

    if (this.rootTimer) this.rootTimer.remove();
    this.rootTimer = this.scene.time.delayedCall(ROOT_TIME, () => {
      this.rootTimer = null;
      this.updateSpeed();
      this.updateTint();   //se le quita el verde
    });
    this.updateSpeed();
    this.updateTint();   //se le pone el verde
  }

  // va más lento el tiempo puesto en SLOW_TIME
  slow() {
    if (!this.active) return; 

    if (this.slowTimer) this.slowTimer.remove();
    this.slowTimer = this.scene.time.delayedCall(SLOW_TIME, () => {
      this.slowTimer = null;
      this.updateSpeed();
      this.updateTint();
    });
    this.updateSpeed();
    this.updateTint(); 
  }

  // se quema: recibe el daño en BURN_TICKS tandas, una cada BURN_TICK_TIME.
  // Si ya ardía, el daño nuevo se suma al que le queda, así no se pierde nada
  burn(damage, element) {
    if (!this.active) return;

    this.burnLeft += damage;
    this.burnTickDamage = damage / BURN_TICKS;
    this.burnElement = element;
    if (this.burnTimer) return;

    this.burnTimer = this.scene.time.addEvent({ delay: BURN_TICK_TIME, loop: true, callback: () => this.burnTick() });
    this.updateTint();   //se pone rojo
    this.burnTick(); // la primera tanda cae nada más tocarle
  }

  // una tanda de la quemadura
  burnTick() {
    if (!this.active || this.burnLeft <= 0) { //ha muerto o ya no le queda quemadura
      this.burnTimer.remove();
      this.burnTimer = null;
      this.updateTint(); //se le quita el rojo
      return;
    }
    const tick = Math.min(this.burnTickDamage, this.burnLeft); //si le queda menos de lo que toca, solo hace ese daño
    this.burnLeft -= tick;
    this.damage(tick, this.burnElement);
  }

  // calcula la velocidad según los efectos que tenga
  updateSpeed() {
    if (!this.active) return; //ha muerto antes de que se acabe el efecto

    this.speed = this.baseSpeed;
    if (this.slowTimer) this.speed *= SLOW_MULT; //si es el de agua el que choca
    if (this.rootTimer) this.speed = 0; //si es el de planta

    this.body.setVelocityX(-this.speed);
  }


   // barra vida

  // crea la barra (oculta hasta el primer golpe)
  createHealthBar() {
    // fondo negro, un poco más grande para que haga de borde
    this.barBg = this.scene.add.rectangle(0, 0, BAR_WIDTH + 2, BAR_HEIGHT + 2, 0x000000)
      .setDepth(5)
      .setVisible(false);

    // relleno, con origen a la izquierda para que se vacíe de derecha a izquierda
    this.barFill = this.scene.add.rectangle(0, 0, BAR_WIDTH, BAR_HEIGHT, 0x4caf50)
      .setOrigin(0, 0.5) // origen a la izquierda
      .setDepth(5)
      .setVisible(false);

    this.positionHealthBar();

    // la barra no es parte del sprite: hay que destruirla a mano cuando muere
    this.once("destroy", () => {
      this.barBg.destroy();
      this.barFill.destroy();
    });
  }

  // coloca la barra encima del enemigo
  positionHealthBar() {
    const top = this.y - this.displayHeight / 2 - 8;
    this.barBg.setPosition(this.x, top);
    this.barFill.setPosition(this.x - BAR_WIDTH / 2, top);
  }

  // ajusta el tamaño y el color de la barra a la vida que queda
  updateHealthBar() {
    const ratio = Math.max(this.health, 0) / this.maxHealth;  // entre 0 y 1

    this.barFill.scaleX = ratio;
    if (ratio > 0.5) this.barFill.setFillStyle(0x4caf50);        // verde
    else if (ratio > 0.25) this.barFill.setFillStyle(0xffd23f);  // amarillo
    else this.barFill.setFillStyle(0xe4572e);                    // rojo

    this.barBg.setVisible(true);
    this.barFill.setVisible(true);
  }

   // -----------numero de daño-----------------------------------------------------------------------------------------------

  // número que sube y desaparece al recibir daño
  showDamageNumber(damage, mult) {
    const x = this.x + Phaser.Math.Between(-12, 12);  // un poco de variación para que no se solapen
    const y = this.y - this.displayHeight / 2 - 20;   // por encima de la barra

    const text = this.scene.add.text(x, y, String(Math.round(damage)), styles.damage_text)
      .setOrigin(0.5)
      .setDepth(20)
      .setColor(this.effectColor(mult)); //color según la efectividad

    this.scene.tweens.add({
      targets: text,
      y: y - 40,
      alpha: 0,
      duration: 700,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy()
    });
  }

  //color del número de daño según el multiplicador de elementos
  effectColor(mult) {
    if (mult > 1) return EFFECTIVE_COLOR;  // efectivo
    if (mult < 1) return WEAK_COLOR;       // poco efectivo
    return NEUTRAL_COLOR;                  // neutral
  }

   // -----------parpadeo-----------------------------------------------------------------------------------------------

  // el sprite se pone completamente blanco un instante
  flash() {
    this.flashing = true;
    this.updateTint();

    if (this.flashTimer) this.flashTimer.remove();  // si ya estaba parpadeando, reinicia el tiempo
    this.flashTimer = this.scene.time.delayedCall(FLASH_TIME, () => {
     this.flashing = false;
    this.updateTint();
    });
  }

   // decide el color del sprite según su estado, por orden de prioridad
  updateTint() {
    if (!this.active) return;  // ha muerto antes de que acabe el efecto

    if (this.flashing) this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);           //golpe: blanco
    else if (this.rootTimer) this.setTint(ROOT_TINT).setTintMode(Phaser.TintModes.SCREEN);  //enraizado: verde
    else if (this.slowTimer) this.setTint(SLOW_TINT).setTintMode(Phaser.TintModes.SCREEN);  //ralentizado: azul
    else if (this.burnTimer) this.setTint(BURN_TINT).setTintMode(Phaser.TintModes.SCREEN);  //quemándose: rojo
    else this.clearTint();                                                                   //normal
  }

    // -----------temblor-----------------------------------------------------------------------------------------------

  // el sprite se balancea rápido a izquierda y derecha
  shake() {
    this.scene.tweens.killTweensOf(this);  // si ya estaba temblando, empieza de nuevo
    this.setAngle(0);

    this.scene.tweens.add({
      targets: this,
      angle: { from: -6, to: 6 },  // grados de inclinación a cada lado
      duration: 40,                // ms de cada balanceo
      yoyo: true,
      repeat: 2,
      onComplete: () => this.setAngle(0)  // termina recto
    });
  }

}

export class FireEnemy extends Enemy {
  constructor(scene, row) { super(scene, row, "fire", 100, 60); }
}

export class PlantEnemy extends Enemy {
  constructor(scene, row) { super(scene, row, "plant", 100, 20); }
}

export class WaterEnemy extends Enemy {
  constructor(scene, row) { super(scene, row, "water", 200, 15); }
}