import { system } from "@minecraft/server";

export const PROPERTIES = {
  GLOBAL_MAX_HOMES: "ultracraft:max_homes",
  AUTO_COLLECT: "ultracraft:auto_collect",
  AUTO_FARM: "ultracraft:auto_farm",
  PLAYER_HOMES_DATA: "ultracraft:player_homes",
};

export function showFormSafe(player, form, maxAttempts = 5) {
  return new Promise((resolve) => {
    function attemptShow(currentAttempt) {
      form
        .show(player)
        .then((res) => {
          if (res.canceled && res.cancelationReason === "UserBusy") {
            if (currentAttempt > 0) {
              system.runTimeout(() => attemptShow(currentAttempt - 1), 10);
            } else {
              player.sendMessage(
                "§c[UltraCraft] El menú no pudo abrirse. Cierra el chat o inventario e intenta de nuevo.",
              );
              resolve(res);
            }
            return;
          }
          resolve(res);
        })
        .catch((e) => console.error(e));
    }
    attemptShow(maxAttempts);
  });
}
