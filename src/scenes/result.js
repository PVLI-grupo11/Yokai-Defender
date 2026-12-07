import Button from "../ui/button.js";
import MenuScene from "./menuScene.js";

// pantalla final: victoria o derrota
export default class Result extends MenuScene {
  constructor() {
    super("result");
  }

  // data.win: true si se han superado todas las oleadas, false si se ha perdido
  // data.endless: true si se estaba jugando el modo infinito
  // data.wave: oleada a la que se ha llegado (para el modo infinito)
  init(data) {
    this.win = data.win;
    this.endless = data.endless === true;
    this.wave = data.wave;
  }

  create() {
    this.addBackground();
    this.addPanel(170, 130, 460, 260);

    let title = "Resultado";
    let message = "";
    if (this.win === true) {
      title = "¡Victoria!";
      message = "Has protegido el templo\n¿Te atreves con el modo infinito?";
    }
    else if (this.win === false) {
      title = "Derrota";
      if (this.endless) message = "Has aguantado hasta\nla oleada " + this.wave;
      else message = "Un enemigo ha llegado\nal templo";
    }

    this.addTitle(210, title, 64);
    this.addText(400, 310, message, 24).setOrigin(0.5);

    // al ganar se puede seguir la misma partida en el modo infinito; al perder, reintentar
    if (this.win === true) new Button(this, 400, 450, "Modo infinito", () => this.continueEndless());
    else new Button(this, 400, 450, "Reintentar", () => this.scene.start("level", { endless: this.endless }));

    new Button(this, 400, 525, "Menú", () => this.goToMenu());
  }

  // al ganar, el nivel sigue abierto (parado) debajo de esta pantalla: se continúa en modo infinito
  continueEndless() {
    this.scene.get("level").continueEndless();
    this.scene.stop();
  }

  // cierra el nivel (si seguía abierto) y vuelve al menú principal
  goToMenu() {
    this.scene.stop("level");
    this.scene.start("start");
  }
}
