import Button from "../ui/button.js";
import MenuScene from "./menuScene.js";

// pantalla final: victoria o derrota
export default class Result extends MenuScene {
  constructor() {
    super("result");
  }

  // data.win: true si se han superado todas las oleadas, false si se ha perdido
  init(data) {
    this.win = data.win;
  }

  create() {
    this.addBackground();
    this.addPanel(170, 130, 460, 260);

    let title = "Resultado";
    let message = "";
    if (this.win === true) {
      title = "¡Victoria!";
      message = "Has protegido el templo\nde todas las oleadas";
    }
    else if (this.win === false) {
      title = "Derrota";
      message = "Un enemigo ha llegado\nal templo";
    }

    this.addTitle(210, title, 64);
    this.addText(400, 310, message, 24).setOrigin(0.5);

    new Button(this, 400, 450, "Reintentar", () => this.scene.start("level"));
    new Button(this, 400, 525, "Menú", () => this.scene.start("start"));
  }
}
