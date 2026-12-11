# Arquitectura del juego

Se muestra el diagrama con las clases y herencias de cada tipo dentro del juego (yokais, enemigos...)

```mermaid
flowchart BT
  Yokai --> Container[Phaser.Container]
  JoyYokai --> Yokai
  FireYokai --> Yokai
  PlantYokai --> Yokai
  WaterYokai --> Yokai

  Enemy --> Sprite[Phaser.Sprite]
  FireEnemy --> Enemy
  WaterEnemy --> Enemy
  PlantEnemy --> Enemy

  Bullet

  Level -.-> WaveManager
  Level -.-> HUD
  Level -.-> Yokai
  Level -.-> Enemy
  Yokai -.->|dispara| Bullet
  Bullet -.->|daña| Enemy
```
