import { world, system } from "@minecraft/server";
import { ActionFormData, MessageFormData } from "@minecraft/server-ui";
import { PROPERTIES, showFormSafe } from "./constants.js";
import { handleMainMenu } from "./menu.js";

const pendingTPA = new Map();

export function showTPAUI(player) {
  const players = world.getPlayers().filter((p) => p.name !== player.name);

  const form = new ActionFormData();
  form.title("§l§2Solicitar TPA§r");

  if (players.length === 0) {
    form.body("§cNo hay otros jugadores en línea.");
    form.button("§c⬅ Volver Atrás");
    form
      .show(player)
      .then(() => system.runTimeout(() => handleMainMenu(player), 2));
    return;
  }

  form.body("§7Selecciona el jugador al que deseas teletransportarte:");
  players.forEach((p) => form.button(p.name));
  form.button("§c⬅ Volver Atrás");

  showFormSafe(player, form).then((res) => {
    if (res.canceled || res.selection === players.length) {
      return handleMainMenu(player);
    }

    const targetPlayer = players[res.selection];

    const confirm = new MessageFormData();
    confirm.title("§l§2Confirmar Solicitud§r");
    confirm.body(
      `¿Enviar solicitud de teletransporte a §e${targetPlayer.name}§r?`,
    );
    confirm.button1("§cCancelar");
    confirm.button2("§aEnviar");

    showFormSafe(player, confirm).then((confirmRes) => {
      if (confirmRes.canceled || confirmRes.selection === 0) {
        return showTPAUI(player);
      }
      handleTPACommand(player, targetPlayer.name);
    });
  });
}

export function handleTPACommand(player, targetName) {
  if (player.name.toLowerCase() === targetName.toLowerCase()) {
    player.sendMessage(
      "§c[UltraCraft] No puedes enviarte una solicitud de teletransporte a ti mismo.",
    );
    return;
  }

  const playerList = world.getPlayers();
  const targetPlayer = playerList.find(
    (p) => p.name.toLowerCase() === targetName.toLowerCase(),
  );

  if (!targetPlayer) {
    player.sendMessage(
      `§c[UltraCraft] No se encontró el jugador '${targetName}'.`,
    );
    return;
  }

  if (pendingTPA.has(targetPlayer.name)) {
    player.sendMessage(
      `§c[UltraCraft] El jugador '${targetPlayer.name}' ya tiene una solicitud de teletransporte pendiente.`,
    );
    return;
  }

  const timeoutId = system.runTimeout(() => {
    if (pendingTPA.has(targetPlayer.name)) {
      pendingTPA.delete(targetPlayer.name);
      player.sendMessage(
        `§c[UltraCraft] Tu solicitud de TP a §e${targetPlayer.name}§c ha expirado.`,
      );
      targetPlayer.sendMessage(
        `§c[UltraCraft] La solicitud de TP de §e${player.name}§c ha expirado.`,
      );
    }
  }, 600);

  pendingTPA.set(targetPlayer.name, { player: player, timeoutId: timeoutId });
  player.sendMessage(
    `§a[UltraCraft] Solicitud enviada a §e${targetPlayer.name}§a. Tiene 30 segundos para aceptar.`,
  );
  targetPlayer.sendMessage(
    `§b[UltraCraft] §e${player.name}§b quiere teletransportarse hacia ti.\n§aUsa el item de UltraCraft en tu pantalla para responder.`,
  );
}

export function handleTPAResponse(targetPlayer, isAccepted) {
  if (!pendingTPA.has(targetPlayer.name)) {
    targetPlayer.sendMessage(
      "§c[UltraCraft] No tienes ninguna solicitud de teletransporte pendiente.",
    );
    return;
  }

  const requestData = pendingTPA.get(targetPlayer.name);
  pendingTPA.delete(targetPlayer.name);
  system.clearRun(requestData.timeoutId);

  const sender = requestData.player;

  const senderOnline = world
    .getPlayers()
    .find((p) => p.name.toLowerCase() === sender.name.toLowerCase());

  if (!isAccepted) {
    targetPlayer.sendMessage(
      `§c[UltraCraft] Has rechazado la solicitud de TP de §e${sender.name}§c.`,
    );
    if (senderOnline) {
      senderOnline.sendMessage(
        `§c[UltraCraft] Tu solicitud de TP a §e${targetPlayer.name}§c ha sido rechazada.`,
      );
    }
    return;
  }

  if (!senderOnline) {
    targetPlayer.sendMessage(
      `§c[UltraCraft] El jugador §e${sender.name}§c ya no está en línea.`,
    );
    return;
  }

  senderOnline.teleport(targetPlayer.location, {
    dimension: targetPlayer.dimension,
  });
  targetPlayer.sendMessage(
    `§a[UltraCraft] Aceptaste la solicitud. §e${sender.name}§a ha sido teletransportado.`,
  );
  senderOnline.sendMessage(
    `§a[UltraCraft] §e${targetPlayer.name}§a aceptó tu solicitud.`,
  );
}

export function getPendingTPA(playerName) {
  if (pendingTPA.has(playerName)) {
    return pendingTPA.get(playerName);
  }
  return null;
}
