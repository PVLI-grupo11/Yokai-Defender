import Button from "../ui/button.js";
import MenuScene from "./menuScene.js";

const MUSIC_VOLUME = 0.03; // de 0 a 1. El volumen de los efectos ya viene puesto en sus archivos

const YOKAI_TYPES = ["joy", "fire", "plant", "water"];

// animaciones de los yokais: frames por segundo y repeticiones (-1 = sin parar)
const YOKAI_ANIMS = {
  idle:  { frameRate: 3,  repeat: -1 },  // respira mientras espera
  shoot: { frameRate: 10, repeat: 0 },   // se encoge y dispara
  die:   { frameRate: 4,  repeat: 0 },   // ojos en X y se aplasta
};

// menú principal
export default class Start extends MenuScene {
  constructor() {
    super("start");
  }

  // el menú es la primera escena, así que aquí se cargan todas las imágenes del juego
  preload() {
    this.load.svg("background", "assets/background.svg");
    this.load.svg("menu-background", "assets/menu_background.svg");

    // oleadas de enemigos (las lee WaveManager)
    this.load.json("waves", "assets/waves.json");

    // Yokais
    this.load.svg("yokai-joy", "assets/sprites/yokais/joy_yokai.svg");
    this.load.svg("yokai-fire", "assets/sprites/yokais/fire_yokai.svg");
    this.load.svg("yokai-plant", "assets/sprites/yokais/plant_yokai.svg");
    this.load.svg("yokai-water", "assets/sprites/yokais/water_yokai.svg");

    // frames de las animaciones de los yokais: assets/sprites/yokais/<tipo>/<animación>_<n>.svg
    for (const type of YOKAI_TYPES)
      for (const anim of Object.keys(YOKAI_ANIMS))
        for (let i = 0; i < 2; i++)
          this.load.svg("yokai-" + type + "-" + anim + "-" + i, "assets/sprites/yokais/" + type + "/" + anim + "_" + i + ".svg");

    // Balas
    this.load.svg("bullet-fire", "assets/sprites/bullets/fire.svg");
    this.load.svg("bullet-water", "assets/sprites/bullets/water.svg");
    this.load.svg("bullet-plant", "assets/sprites/bullets/plant.svg");
    this.load.svg("bullet-root", "assets/sprites/bullets/root.svg");

    // iconos del menú de mejoras
    this.load.image("upgrade-speed", "assets/sprites/ui/upgrade_speed.png");
    this.load.image("upgrade-damage", "assets/sprites/ui/upgrade_damage.png");

    // Sonidos (hechos con código, sin copyright)
    this.load.audio("click", "assets/sounds/click.mp3");
    this.load.audio("place", "assets/sounds/place.mp3");
    this.load.audio("shoot", "assets/sounds/shoot.mp3");
    this.load.audio("hit", "assets/sounds/hit.mp3");
    this.load.audio("music", ["assets/sounds/music.ogg", "assets/sounds/music.mp3"]); // el mp3 solo si no va el ogg: deja un silencio al repetirse

    // Enemigos
    this.load.svg("enemy-fire", "assets/sprites/enemies/fire_enemy.svg");
    this.load.svg("enemy-water", "assets/sprites/enemies/water_enemy.svg");
    this.load.svg("enemy-plant", "assets/sprites/enemies/plant_enemy.svg");
  }

  create() {
    this.createYokaiAnims();
    if (!this.sound.get("music")) this.sound.add("music", { loop: true, volume: MUSIC_VOLUME }).play(); // solo la primera vez que se abre el menú
    this.addBackground();

    const title = this.addTitle(150, "Yokai Defender", 64);
    this.addText(400, 205, "妖怪ディフェンダー", 22, "#ffd6e5").setOrigin(0.5);

    // el título flota arriba y abajo sin parar
    this.tweens.add({ targets: title, y: 140, duration: 2000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    new Button(this, 400, 265, "Jugar", () => this.scene.start("level", { endless: false }));
    new Button(this, 400, 330, "Modo infinito", () => this.scene.start("level", { endless: true }));
    new Button(this, 400, 395, "Tutorial", () => this.scene.start("level", { tutorial: true }));
    new Button(this, 400, 460, "Enciclopedia", () => this.scene.start("encyclopedia"));
    new Button(this, 400, 525, "Créditos", () => this.scene.start("credits"));
  }

  // animaciones de dos frames de cada yokai ("yokai-fire-idle", "yokai-fire-shoot"...).
  // Son del juego entero, así que solo se crean la primera vez que se abre el menú
  createYokaiAnims() {
    for (const type of YOKAI_TYPES) {
      for (const [anim, config] of Object.entries(YOKAI_ANIMS)) {
        const key = "yokai-" + type + "-" + anim;
        if (this.anims.exists(key)) continue;
        this.anims.create({
          key,
          frames: [{ key: key + "-0" }, { key: key + "-1" }],
          frameRate: config.frameRate,
          repeat: config.repeat
        });
      }
    }
  }
}
