import Button from "../ui/button.js";
import { PlantEnemy } from "../objects/enemies.js";
import { styles } from "../game.js";

const TASK_DELAY = 1000; // ms desde que se completa una tarea hasta que sale la sig diapo

export default class Tutorial extends Phaser.Scene {
  constructor() {
    super("tutorial");

    // array de cada "paso" del tutorial
    this.tutorial = [
      {}, // templo
      {}, // alegría
      { task: "Coloca un yokai en cualquier casilla", done: () => this.level.yokais.countActive() > 0 },
      { task: "Pulsa un yokai de ataque y mejóralo", done: () => this.level.yokais.getChildren().some(yokai => yokai.level > 0) },
      { task: "Pulsa «Borrar» y quita tus yokais", done: () => this.level.yokais.countActive() === 0 },
      { task: "Defiende el carril central", done: () => this.level.enemies.countActive() === 0,
        // 3 de planta separados 200 cada uno (fila central)
        init: () => { for (let i = 0; i < 3; i++) new PlantEnemy(this.level, 2).x += i * 200; } }, 
      {} // final
    ];
  }

  preload() {
    for (let i = 0; i < this.tutorial.length; i++)
      // las cargamos con prefijo "tutorial-" porque son globales
      this.load.image("tutorial-" + i, "assets/tutorial/" + i + ".png");
  }

  create() {
    this.index = 0;
    this.level = this.scene.get("level");

    // el contenido del tutorial que ira sobrepuesto a level
    this.background = this.add.rectangle(0, 0, 800, 600, 0, 0.6).setOrigin(0);
    this.image = this.add.image(400, 265, "tutorial-0");

    // el texto que describe la tarea (esquina sup dcha)
    this.task = this.add.text(770, 27, "", styles.task_text).setOrigin(1, 0.5);

    // boton de continuar, si hay tarea en ese paso se permite jugar hasta completarla (done), si no se pasa a la siguiente
    this.button = new Button(this, 400, 560, "Continuar", () => {
      const step = this.tutorial[this.index];
      if (step.task) {
        this.toggle();
        this.task.setText(step.task);
        if (step.init) step.init(); // si acaso hay algun init que spawnee enemigos (por ejemplo)
      }
      else this.next();
    });    

    this.scene.pause("level");
  }

  // muestra/oculta y para/reanuda el contenido del tutorial/nivel
  toggle() {
    const visible = !this.image.visible;

    this.background.setVisible(visible);
    this.image.setVisible(visible);
    this.button.box.setVisible(visible);
    this.button.label.setVisible(visible);

    // paramos/reanudamos en funcion de la visibilidad
    if (visible) this.scene.pause("level");
    else this.scene.resume("level");
  }

  // cambia a la siguiente imagen del tutorial (o sale al menú)
  next() {
    this.index++;
    if (this.index < this.tutorial.length) this.image.setTexture("tutorial-" + this.index);
    else {
      this.scene.stop("level");
      this.scene.start("start");
    }
  }

  update() {
    // si existe task y se ha completado pasamos a la siguiente
    if (this.task.text && this.tutorial[this.index].done()) {
      this.task.setText("");
      // esperamos un segundo antes de cambiar para dejar al cerebro de los pobres jugadores asimilar que es lo que han hecho bien (TODO: tal vez haya que quitarlo porque parece "lag")
      this.time.delayedCall(TASK_DELAY, () => {
        this.toggle();
        this.next();
      });
    }
  }
}
