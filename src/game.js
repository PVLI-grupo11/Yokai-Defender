import Start from "./scenes/start.js";
import Level from "./scenes/level.js";
import Result from "./scenes/result.js";
import Credits from "./scenes/credits.js";
import Encyclopedia from "./scenes/encyclopedia.js";
import Pause from "./scenes/pause.js";
import Tutorial from "./scenes/tutorial.js";
import MenuScene from "./scenes/menuScene.js";

// estilos para el juego (textos y movidas)
export const styles = {
  title: { fontFamily: MenuScene.FONT, fontSize: "48px" },
  button: { fontFamily: MenuScene.FONT, fontSize: "24px" }, // botón genérico del juego
  hud_text: { fontFamily: MenuScene.FONT, fontSize: "20px" }, // textos de la barra superior (pausa, alegría, oleada)
  hud_gain: { fontFamily: MenuScene.FONT, fontSize: "14px" }, // +25 / -50 que sale al lado de la alegría
  task_text: { fontFamily: MenuScene.FONT, fontSize: "18px", color: "#ffd23f", fontStyle: "bold" }, // tarea del tutorial (en la barra superior)
  cashback_text: { fontFamily: MenuScene.FONT, fontSize: "16px", align: "center", color: "#ffd23f" }, // texto que muestra el cashback
  yokai_slot: { fontFamily: MenuScene.FONT, fontSize: "16px", align: "center" }, // precio en el selector de yokais
  level_text: { fontFamily: MenuScene.FONT, fontSize: "16px", align: "center" }, // nivel de mejora debajo del yokai
  upgrade_text: { fontFamily: MenuScene.FONT, fontSize: "14px", stroke: "#000000", strokeThickness: 3 }, // texto junto a los iconos de mejora (con borde para leerse sobre la hierba)
  damage_text: { fontFamily: MenuScene.FONT, fontSize: "18px", color: "#ee0505", stroke: "#000000", strokeThickness: 3 }, //número de daño que recibe un enemigo
};

// configs generales del juego (A lo mejor conviene tener esto en cada clase correspondiente pero por comodidad...)
export const configs = {
  JOY_DELAY: 6000, // ms entre cada generación de alegría
  JOY_VALUE: 25, // cantidad de alegría que se genera
};

// esperamos a que el navegador descargue la fuente; si no, Phaser dibujaría los textos con la fuente por defecto
await document.fonts.load('bold 26px "Shippori Mincho"');

new Phaser.Game({
  type: Phaser.WEBGL,
  width: 800,
  height: 600,
  canvas: document.querySelector("canvas"),
  physics: {
    default: "arcade"
  },
  scene: [ Start, Level, Result, Credits, Encyclopedia, Pause, Tutorial ]
});
