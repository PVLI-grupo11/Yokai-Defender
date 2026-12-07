import { FireEnemy, WaterEnemy, PlantEnemy } from "../objects/enemies.js";

// nombre que se usa en waves.json para cada tipo de enemigo
const ENEMIES = { fire: FireEnemy, water: WaterEnemy, plant: PlantEnemy };
const TYPES = ["fire", "water", "plant"]; // para elegir uno al azar en el modo infinito

// controla qué oleada toca, cuándo sale cada enemigo y cuándo se gana.
// En el modo infinito (scene.endless), después de las oleadas de la lista vienen oleadas al azar sin fin
export default class WaveManager {

  constructor(scene) {
    this.scene = scene;

    const data = scene.cache.json.get("waves");
    this.waves = data.waves;                  // lista de oleadas
    this.restTime = data.restTime * 1000;     // descanso entre oleadas
    this.healthIncrease = data.healthIncrease; // cuánto sube la vida de los enemigos en cada oleada
    this.healthBonus = 1;                      // multiplicador de vida de la oleada actual
    this.endless = data.endless;               // datos para crear las oleadas al azar

    this.wave = 0;             // oleada actual
    this.enemies = [];         // lista de enemigos de la oleada actual
    this.resting = true;       // true durante el descanso, false durante una oleada
    this.restLeft = data.prepTime * 1000; // ms que quedan de descanso
    this.waveTime = 0;         // ms que lleva la oleada actual
    this.nextEnemy = 0;        // posición en la lista del próximo enemigo que va a salir
  }

  // se llama en cada update de la escena
  update(delta) {
    if (this.resting) this.updateRest(delta);
    else this.updateWave(delta);
  }

  // descanso: resta el tiempo y, cuando llega a 0, empieza la siguiente oleada
  updateRest(delta) {
    this.restLeft -= delta;

    if (this.restLeft <= 0) {
      this.resting = false;
      this.wave++;
      this.waveTime = 0;
      this.nextEnemy = 0;

      // las primeras oleadas salen de la lista; cuando se acaba (modo infinito), se crean al azar
      if (this.wave <= this.waves.length) this.enemies = this.waves[this.wave - 1]; // la lista empieza en 0
      else this.enemies = this.createRandomWave();

      // a partir de la segunda oleada, los enemigos tienen más vida
      if (this.wave > 1) this.healthBonus *= this.healthIncrease;

      this.scene.hud.setWaveText(this.waveName(this.wave));
    }
    else {
      const seconds = Math.round(this.restLeft / 1000); // de ms a segundos, sin decimales
      this.scene.hud.setWaveText(this.waveName(this.wave + 1) + " en " + seconds + "s");
    }
  }

  // oleada: saca a los enemigos cuando les toca y comprueba si ha acabado
  updateWave(delta) {
    this.waveTime += delta;
    const enemies = this.enemies;

    // saca a todos los enemigos a los que ya los toque salir
    while (this.nextEnemy < enemies.length && enemies[this.nextEnemy].time * 1000 <= this.waveTime) {
      const enemy = enemies[this.nextEnemy];
      const newEnemy = new ENEMIES[enemy.type](this.scene, enemy.row);
      newEnemy.multiplyHealth(this.healthBonus);
      this.nextEnemy++;
    }

    // la oleada acaba cuando ya han salido todos sus enemigos y no queda ninguno vivo
    const allOut = this.nextEnemy === enemies.length;
    if (allOut && this.scene.enemies.countActive() === 0) {
      // se gana al acabar la última oleada de la lista, salvo en el modo infinito
      if (this.wave === this.waves.length && !this.scene.endless) this.scene.win();
      else {
        this.resting = true;
        this.restLeft = this.restTime;
      }
    }
  }

  // crea una oleada al azar para el modo infinito: cada una tiene más enemigos que la anterior
  createRandomWave() {
    const extraWaves = this.wave - this.waves.length - 1; // 0 en la primera oleada al azar, 1 en la segunda...
    const count = this.endless.firstEnemies + extraWaves * this.endless.extraEnemies;

    const wave = [];
    for (let i = 0; i < count; i++) {
      wave.push({
        time: i * this.endless.timeBetween,
        type: TYPES[Phaser.Math.Between(0, TYPES.length - 1)], // tipo al azar
        row: Phaser.Math.Between(0, 4)                          // carril al azar
      });
    }
    return wave;
  }

  // texto de una oleada para el HUD: "Oleada 3/5" normalmente, "Oleada 8" en el modo infinito
  waveName(number) {
    if (this.scene.endless) return "Oleada " + number;
    return "Oleada " + number + "/" + this.waves.length;
  }
}
