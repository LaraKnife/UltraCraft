import { world, system } from "@minecraft/server";
import { handleBlockBreak } from "./autocollect.js";
import { handleWelcomeMessage } from "./welcome.js";
import { handleMainMenu } from "./menu.js";
import "./saturation";
import "./getPlayers";

system.afterEvents.scriptEventReceive.subscribe((eventData) => {
  if (eventData.id === "mp:open_menu") {
    handleMainMenu(eventData.sourceEntity);
  }
});

world.afterEvents.itemUse.subscribe((eventData) => {
  const { itemStack, source } = eventData;
  if (itemStack.typeId === "ultracraft:menu") {
    handleMainMenu(source);
  }
});

// Evento de rompimiento de bloque
world.afterEvents.playerBreakBlock.subscribe((eventData) => {
  handleBlockBreak(eventData);
});

// Bienvenida al mundo
world.afterEvents.playerSpawn.subscribe((eventData) => {
  handleWelcomeMessage(eventData);
});
