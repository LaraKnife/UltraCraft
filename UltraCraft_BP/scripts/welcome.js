import { system, ItemStack } from "@minecraft/server";

export function handleWelcomeMessage(eventData) {
  const { player, initialSpawn } = eventData;

  if (initialSpawn) {
    // Retraso de 2 segundos
    system.runTimeout(() => {
      player.sendMessage("§8========== UltraCraft by LaraKnife ==========");
      player.sendMessage(`§a§l¡Bienvenido ${player.name}!§r`);
      player.sendMessage("§eUltraCraft es 100% gráfico e interactivo.");
      player.sendMessage(
        "§bUsa el ítem 'UltraCraft Menu' en tu inventario para abrir la interfaz.",
      );
      player.sendMessage(
        "§7Desde ahí podrás gestionar tus Homes, enviar solicitudes TPA, responder a invitaciones y ajustar tus opciones.",
      );
      player.sendMessage("§8======================================");

      const inventory = player.getComponent("minecraft:inventory")?.container;
      if (inventory) {
        let hasItem = false;
        for (let i = 0; i < inventory.size; i++) {
          const item = inventory.getItem(i);
          if (item && item.typeId === "ultracraft:menu") {
            hasItem = true;
            break;
          }
        }

        if (!hasItem) {
          inventory.addItem(new ItemStack("ultracrafts:menu", 1));
          player.sendMessage(
            "§a[UltraCraft] Se ha añadido el ítem de menú a tu inventario.",
          );
        }
      }
    }, 40);
  }
}
