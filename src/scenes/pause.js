import Button from "../ui/button.js";
import MenuScene from "./menuScene.js";

// menú de pausa: se abre encima del nivel, que se queda parado detrás
export default class Pause extends MenuScene {
  constructor() {
    super("pause");
  }

  // data.endless: si se está jugando el modo infinito (para que Reintentar siga en el mismo modo)
  init(data) {
    this.endless = data.endless === true;
    this.tutorial = data.tutorial === true;
  }

  create() {
    // capa oscura semitransparente para que se vea el nivel parado detrás
    this.add.rectangle(0, 0, 800, 600, 0x000000, 0.6).setOrigin(0);

    this.addPanel(250, 110, 300, 400);
    this.addTitle(175, "Pausa");

    new Button(this, 400, 275, "Continuar", () => this.resumeLevel(), 240);
    new Button(this, 400, 355, "Reintentar", () => this.scene.start("level", { endless: this.endless, tutorial: this.tutorial }), 240);
    new Button(this, 400, 435, "Menú", () => this.goToMenu(), 240);

    // con Escape también se vuelve al juego
    this.input.keyboard.on("keydown-ESC", () => this.resumeLevel());
  }

  // el nivel sigue por donde iba y se cierra la pausa
  resumeLevel() {
    this.scene.resume("level");
    this.scene.stop();
  }

  // cierra el nivel y vuelve al menú principal
  goToMenu() {
    this.scene.stop("level");
    this.scene.stop("tutorial"); // por si se estaba jugando el tutorial
    this.scene.start("start");
  }
}
