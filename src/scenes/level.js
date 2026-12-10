import HUD from "../ui/HUD.js";
import { configs } from "../game.js";
import WaveManager from "../logic/waveManager.js";

// carriles (5x9) TODO: meter a una clase tablero?
const ROWS = 5, COLS = 9;
const WIDTH = 72, HEIGHT = 104;
const GRID_X = 150, GRID_Y = 80;

const EAT_DAMAGE = 20; // vida que quita un enemigo por segundo

const LOSE_ZOOM = 3;          // cuánto se acerca la cámara al enemigo que llega al templo
const LOSE_ZOOM_TIME = 1500;  // ms que tarda en hacer el zoom

export default class Level extends Phaser.Scene {
  constructor() { super("level"); }

  // data.endless, true para jugar el modo infinito
  init(data) {
    this.endless = data.endless === true;
    this.tutorial = data.tutorial === true;
  }

  // las imágenes ya las ha cargado el menú principal (start.js)
  create() {
    this.gameOver = false;    // true cuando un enemigo llega al templo
    this.time.paused = false; // por si venimos de una partida perdida (ver lose)
    this.input.enabled = true;

    // fondo
    this.add.image(0, 0, "background").setOrigin(0);

    this.enemies = this.physics.add.group();
    this.bullets = this.physics.add.group();
    this.yokais = this.physics.add.staticGroup();

    // cuando colisiona un enemigo con un yokai:
    this.physics.add.collider(this.enemies, this.yokais, (enemy, yokai) => {
      yokai.damage(EAT_DAMAGE / this.physics.world.fps);
      enemy.body.setVelocityX(-enemy.speed); // sigue "empujando" hasta que muere la torre
    });

    // las balas no empujan al enemigo al impactar (TODO: cambiar y permitir empuje?)
    this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) => bullet.hit(enemy));

    // matriz de casillas
    this.grid = [];

    // creamos la grid
    for (let row = 0; row < ROWS; row++) {
      this.grid[row] = [];

      for (let col = 0; col < COLS; col++) 
        this.grid[row][col] = null;
    }

    // creamos el HUD con la alegría inicial de la escena
    this.joy = 100; //cambiar al final, por ahora es para testear
    this.hud = new HUD(this);

    // cada JOY_DELAY ms se genera alegría
    this.time.addEvent({
      delay: configs.JOY_DELAY,
      loop: true,
      callback: () => this.addJoy(configs.JOY_VALUE)
    });

    // si estamos en tutorial se inicia simultaneamente la escena tutorial (por encima de level)
    if (this.tutorial) this.scene.launch("tutorial");
    
    // si no pues se inicia el wavemanager
    else this.waves = new WaveManager(this);

    // con Escape también se pausa
    this.input.keyboard.on("keydown-ESC", () => this.openPause());
  }

  // para el nivel y abre el menú de pausa encima
  openPause() {
    if (this.gameOver) return; // durante el zoom de la derrota no se puede pausar
    this.scene.pause();        // se para todo: update, enemigos, disparos, alegría...
    this.scene.launch("pause", { endless: this.endless, tutorial: this.tutorial }); // launch abre la escena sin cerrar esta
  }

  // se han pasado todas las oleadas: el nivel se para y sale la pantalla de victoria encima,
  // que deja elegir entre volver al menú o seguir en el modo infinito (ver continueEndless)
  win() {
    this.scene.pause();
    this.scene.launch("result", { win: true });
  }

  // la pantalla de victoria la llama para seguir jugando la misma partida en el modo infinito
  continueEndless() {
    this.endless = true;
    this.scene.resume();
  }

  // Phaser llama a update en cada frame. time: ms desde que empezó el juego, delta: ms desde el frame anterior
  update(time, delta) {
    if (this.gameOver) return; // la partida ya ha acabado, solo queda el zoom

    if (!this.tutorial) this.waves.update(delta);

    // si algún enemigo llega al templo, se pierde
    const enemies = this.enemies.getChildren();
    for (let i = 0; i < enemies.length; i++) {
      if (enemies[i].x < GRID_X) {
        this.lose(enemies[i]);
        return;
      }
    }
  }

  // se ha perdido, se para todo, la cámara se acerca al enemigo y luego sale la pantalla final
  lose(enemy) {
    this.gameOver = true;
    this.physics.pause();       // nadie se mueve
    this.time.paused = true;    // los yokais dejan de disparar y no se genera alegría
    this.input.enabled = false; // no se puede pulsar nada

    const camera = this.cameras.main;
    camera.pan(enemy.x, enemy.y, LOSE_ZOOM_TIME, "Sine.easeInOut");
    camera.zoomTo(LOSE_ZOOM, LOSE_ZOOM_TIME, "Sine.easeInOut", false, (cam, progress) => {
      // progress va de 0 a 1; cuando llega a 1 el zoom ha terminado
      // reiniciamos la escena si estamos en tutorial, si no a result
      if (progress === 1 && this.tutorial) this.scene.restart({ tutorial: true });
      else if (progress === 1) this.scene.start("result", { win: false, endless: this.endless, wave: this.waves.wave });
    });
  }

  // suma o resta alegría y actualiza el HUD
  addJoy(amount) {
    this.joy += amount;
    this.hud.refresh(amount);
  }

  // centro en píxeles de una casilla
  getGridPos(row, col) {
    return {
      x: GRID_X + col * WIDTH + (WIDTH - 4) / 2,
      y: GRID_Y + row * HEIGHT + HEIGHT / 2
    };
  }

   //hay enemigo visible?
  hasEnemyAhead(row, x) {
    return this.enemies.getChildren().some(enemy =>
      enemy.active && enemy.row === row && enemy.x > x && enemy.isOnScreen()
    );
  }
  // casilla bajo el cursor, sin contar el hueco entre columnas
  getGridCell(x, y) {
    const row = Math.floor((y - GRID_Y) / HEIGHT);
    const col = Math.floor((x - GRID_X) / WIDTH);
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS && (x - GRID_X) % WIDTH < WIDTH - 4) return { row, col };
  }

  // coloca el yokai seleccionado en la casilla si está libre (siempre y cuando haya suficiente alegría)
  placeItem(row, col, YokaiType) {
    const canPlace = !this.grid[row][col] && this.joy >= YokaiType.cost;
    if (canPlace) {
      this.addJoy(-YokaiType.cost);
      const { x, y } = this.getGridPos(row, col);
      const yokai = new YokaiType(this, x, y);
      yokai.row = row;         //fila en la que está (para buscar enemigos en su carril)
      yokai.setSize(32, 60); // cuerpo más pequeño que la imagen, centrado en la casilla
      this.yokais.add(yokai);
      this.grid[row][col] = yokai;
      yokai.once("destroy", () => { this.grid[row][col] = null; });
      yokai.start();
      this.sound.play("place");
    }
    return canPlace;
  }

  // borra el yokai a mano y devuelve parte de su coste
  removeCell(row, col) {
    const yokai = this.grid[row][col];
    if (yokai) {
      this.addJoy(yokai.refund);
      yokai.destroy();
    }
    return yokai !== null;
  }
}
