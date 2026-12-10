import { styles } from "../game.js";
import { JoyYokai, FireYokai, PlantYokai, WaterYokai } from "../objects/yokais.js";

export default class HUD {

  constructor(scene) {
    this.scene = scene;
    this.selected = null; // slot seleccionado
    this.erase_mode = false; // si esta activo el modo borrado
    this.upgradeMenu = null; // menú de mejoras abierto (o null)

    // barra superior
    scene.add.text(50, 27, "Pausa", styles.hud_text).setOrigin(0.5)
      .setInteractive()
      .on("pointerdown", () => { scene.sound.play("click"); scene.openPause(); });

    // alegría
    this.joyIcon = scene.add.circle(125, 27, 8, 0xffd23f).setStrokeStyle(1, 0xffffff); // icono de alegría
    this.joy = scene.add.text(140, 27, "Alegría: " + scene.joy, styles.hud_text).setOrigin(0, 0.5);
    this.joyGain = scene.add.text(0, 27, "", styles.hud_gain).setOrigin(0, 0.5);

    // indicador oleada (pegado a la derecha: origen 1 = el texto crece hacia la izquierda)
    this.waveText = scene.add.text(770, 27, "", styles.hud_text).setOrigin(1, 0.5);

    // selector de yokais
    this.joySlot = this.addSlot(JoyYokai, 76);
    this.fireSlot = this.addSlot(FireYokai, 181);
    this.plantSlot = this.addSlot(PlantYokai, 287);
    this.waterSlot = this.addSlot(WaterYokai, 392);

    // botón de borrar
    this.eraseButton = scene.add.text(75, 534, "Borrar", styles.button).setOrigin(0.5)
      .setInteractive()
      .on("pointerdown", () => { scene.sound.play("click"); this.toggleErase(); });

    this.refresh();
    scene.input.on("pointerdown", this.onBoardClick, this);
  }

  addSlot(YokaiType, y) {
    // son invisibles
    const slot = this.scene.add.rectangle(23, y, 104, 92).setOrigin(0)
      .setRounded(20) // para que coincida con el redondeado que viene de parte del fondo
      .setInteractive();

    // yokai de muestra (el mismo que se pondrá en el tablero, pero sin empezar a actuar)
    const icon = new YokaiType(this.scene, 75, y + 36);

    // precio
    const costText = this.scene.add.text(75, y + 78, String(YokaiType.cost), styles.yokai_slot).setOrigin(0.5);
    const option = { slot, icon, costText, YokaiType };

    slot.on("pointerdown", () => { this.scene.sound.play("click"); this.select(option); });
    return option;
  }

  // actualiza el contador y los huecos de los yokais que se pueden pagar
  refresh(amount) {
    this.joy.setText("Alegría: " + this.scene.joy);
    this.updateSlot(this.joySlot);
    this.updateSlot(this.fireSlot);
    this.updateSlot(this.plantSlot);
    this.updateSlot(this.waterSlot);

    if (amount) {
      if (amount > 0) this.joyGain.setText("+" + amount).setColor("#ffd23f");
      else this.joyGain.setText(String(amount)).setColor("#ff5555");

      this.scene.tweens.killTweensOf(this.joyGain);
      this.joyGain.setX(this.joy.x + this.joy.width + 8).setAlpha(1);
      this.scene.tweens.add({
        targets: this.joyGain,
        alpha: 0,
        delay: 650,
        duration: 250
      });
    }
  }

  //lanza una bola de alegría desde (x, y) hasta el icono del HUD, al llegar se suma
  sendJoy(x, y, amount) {
    //copia del icono del HUD, empieza invisible (escala 0)
    const orb = this.scene.add.circle(x, y, 10, 0xffd23f)
      .setStrokeStyle(1, 0xffffff)
      .setDepth(20)
      .setScale(0);

    //aparece y sube un poco desde el yokai
    this.scene.tweens.add({
      targets: orb,
      y: y - 25,
      scale: 1.3,
      duration: 200,
      ease: "Back.easeOut",
      onComplete: () => {
        //vuela hasta el icono del HUD, acelerando
        this.scene.tweens.add({
          targets: orb,
          x: this.joyIcon.x,
          y: this.joyIcon.y,
          scale: 1,
          duration: 450,
          ease: "Cubic.easeIn",
          onComplete: () => {
            //al llegar: desaparece, se suma y el icono salta
            orb.destroy();
            this.scene.addJoy(amount);
            this.pulseJoyIcon();
          }
        });
      }
    });
  }

  // el icono de alegría da un pequeño salto
  pulseJoyIcon() {
    this.scene.tweens.killTweensOf(this.joyIcon);
    this.joyIcon.setScale(1);
    this.scene.tweens.add({ targets: this.joyIcon, scale: 1.4, duration: 100, yoyo: true });
  }

  // texto de la oleada (la actual o la cuenta atrás de la siguiente)
  setWaveText(text) {
    this.waveText.setText(text);
  }

  // hace efecto de apagado si no hay suficiente alegria
  updateSlot({ icon, costText, YokaiType }) {
    if (this.scene.joy >= YokaiType.cost) {
      icon.setAlpha(1);
      costText.setColor("#ffffff");
    } else {
      icon.setAlpha(0.3);
      costText.setColor("#ff5555");
    }
  }

  // feedback: el contador parpadea en rojo
  flashNoJoy() {
    this.joy.setColor("#ff5555");
    this.scene.time.delayedCall(300, () => this.joy.setColor("#ffffff"));
  }

  // selecciona un yokai si hay alegría suficiente
  select(option) {
    this.clearSelection();

    if (this.scene.joy < option.YokaiType.cost) this.flashNoJoy();
    else {
      this.selected = option;
      option.slot.setStrokeStyle(3, 0xffff00);
    }
  }

  // el HUD decide qué acción intentar; la escena cambia el tablero
  onBoardClick(pointer, over) {
    if (over.length > 0) return; // se ha pulsado un botón, ya lo gestiona él
    this.closeUpgradeMenu();

    const cell = this.scene.getGridCell(pointer.x, pointer.y);
    if (cell) {
      const yokai = this.scene.grid[cell.row][cell.col];
      if (this.erase_mode) {
        if (this.scene.removeCell(cell.row, cell.col)) this.clearSelection();
      } else if (this.selected) {
        if (this.scene.placeItem(cell.row, cell.col, this.selected.YokaiType)) this.clearSelection();
      } else if (yokai) this.openUpgradeMenu(yokai);
    }
  }

  // abre al lado del yokai los botones con las mejoras que le quedan
  openUpgradeMenu(yokai) {
    if (yokai instanceof JoyYokai) return; // la alegría no se mejora

    const branches = [];
    if (yokai.canUpgrade("speed")) branches.push("speed");
    if (yokai.canUpgrade("damage")) branches.push("damage");
    if (branches.length === 0) return; // ya está al máximo

    // a la derecha del yokai, o a la izquierda si no cabe
    const width = 115; // botón + texto
    let x = yokai.x + 34;
    if (x + width > this.scene.scale.width) x = yokai.x - 34 - width;
    this.upgradeMenu = this.scene.add.container(x, yokai.y - 22).setDepth(30);

    const cost = yokai.upgradeCost();
    const canPay = this.scene.joy >= cost;

    for (let i = 0; i < branches.length; i++) {
      const branch = branches[i];
      const y = i * 46;
      let label = "Daño x1.25";
      if (branch === "speed") label = "Vel x1.25";

      // botón redondo de color con borde dorado (el de los botones del juego) para que el icono resalte sobre la hierba
      let color = 0x9e2a2b;                  // rojo para el daño
      if (branch === "speed") color = 0x3f88c5; // azul para la velocidad
      if (!canPay) color = 0x555555;
      const button = this.scene.add.circle(20, y, 21, color).setStrokeStyle(3, 0xe8c170).setInteractive({ useHandCursor: true });
      // icono: rayo para la velocidad y espada para el daño (las imágenes son de 512 px, se reducen a 28 para caber en el círculo)
      const icon = this.scene.add.image(20, y, "upgrade-" + branch).setDisplaySize(28, 28);
      const scale = icon.scale; // tamaño normal, para volver a él al quitar el ratón
      const name = this.scene.add.text(44, y - 9, label, styles.upgrade_text).setOrigin(0, 0.5);
      // precio en alegría, con la misma moneda amarilla que el contador de arriba
      const coin = this.scene.add.circle(50, y + 9, 5, 0xffd23f).setStrokeStyle(1, 0xffffff);
      const price = this.scene.add.text(59, y + 9, String(cost), styles.upgrade_text).setOrigin(0, 0.5).setColor("#ffd23f");

      // si no llega la alegría, sale en gris (se puede pulsar igual: avisa de que falta alegría)
      if (!canPay) {
        icon.setTint(0x777777);
        price.setColor("#aaaaaa");
      }

      // al pasar el ratón crecen el botón y el icono
      button.on("pointerover", () => { button.setScale(1.1); icon.setScale(scale * 1.1); });
      button.on("pointerout", () => { button.setScale(1); icon.setScale(scale); });
      button.on("pointerdown", () => { this.scene.sound.play("click"); this.buyUpgrade(yokai, branch); });
      this.upgradeMenu.add([button, icon, name, coin, price]);
    }
  }

  // paga la mejora si hay alegría suficiente
  buyUpgrade(yokai, branch) {
    const cost = yokai.upgradeCost();
    if (!yokai.active) this.closeUpgradeMenu(); // se lo han comido con el menú abierto
    else if (this.scene.joy < cost) this.flashNoJoy();
    else {
      this.scene.addJoy(-cost);
      yokai.upgrade(branch);
      this.closeUpgradeMenu();
    }
  }

  // cierra el menú de mejoras si está abierto
  closeUpgradeMenu() {
    if (this.upgradeMenu) this.upgradeMenu.destroy();
    this.upgradeMenu = null;
  }

  // activa/desactiva el modo borrado
  toggleErase() {
    const wasErasing = this.erase_mode;
    this.clearSelection();
    if (!wasErasing) this.setEraseMode(true);
  }

  // quita la selección actual
  clearSelection() {
    this.closeUpgradeMenu();
    if (this.selected) this.selected.slot.setStrokeStyle();
    this.selected = null;
    this.setEraseMode(false);
  }

  setEraseMode(active) {
    this.erase_mode = active;
    if (active) this.eraseButton.setColor("#ffff00");
    else this.eraseButton.setColor("#ffffff");

    // solo muestra lo que devuelven los yokais colocados
    const yokais = this.scene.yokais.getChildren();
    for (let i = 0; i < yokais.length; i++) yokais[i].cashback.setVisible(active);
  }

}
