import { system, world } from "@minecraft/server";
import {
  ActionFormData,
  ModalFormData,
  MessageFormData,
} from "@minecraft/server-ui";
import { PROPERTIES, showFormSafe } from "./constants.js";
import { showHomeMenu } from "./home.js";
import { showTPAUI, getPendingTPA, handleTPAResponse } from "./tpa.js";

export function handleMainMenu(player) {
  const pendingRequest = getPendingTPA(player.name);

  if (pendingRequest) {
    const sender = pendingRequest.player;
    const confirm = new MessageFormData();
    confirm.title("§l§2Solicitud Entrante§r");
    confirm.body(
      `§e${sender.name}§r quiere teletransportarse a tu ubicación.\n¿Aceptas la solicitud?`,
    );
    confirm.button1("§cRechazar");
    confirm.button2("§aAceptar");

    showFormSafe(player, confirm).then((res) => {
      if (res.canceled) return;
      handleTPAResponse(player, res.selection === 1);
    });
    return;
  }

  const form = new ActionFormData();
  form.title("§l§2UltraCraft by LaraKnife§r");
  form.body("§7Selecciona una categoría:");

  form.button("Gestión de Homes");
  form.button("Teletransporte (TPA)");
  form.button("Opciones");
  form.button("§cCerrar Menú");

  showFormSafe(player, form).then((res) => {
    if (res.canceled) return;

    switch (res.selection) {
      case 0:
        showHomeMenu(player);
        break;
      case 1:
        showTPAUI(player);
        break;
      case 2:
        handleOptionsMenu(player);
        break;
    }
  });
}

export function handleOptionsMenu(player) {
  const autoCollectState = Boolean(
    player.getDynamicProperty(PROPERTIES.AUTO_COLLECT) ?? true,
  );
  const autoFarmState = Boolean(
    player.getDynamicProperty(PROPERTIES.AUTO_FARM) ?? true,
  );
  const isAdmin = player.hasTag("admin");
  const maxHomesActual =
    world.getDynamicProperty(PROPERTIES.GLOBAL_MAX_HOMES) ?? 3;

  const form = new ModalFormData();
  form.title("§l§2Opciones UltraCraft§r");

  try {
    form.toggle("Recolección Automática", autoCollectState);
  } catch (e) {
    form.toggle("Recolección Automática", { defaultValue: autoCollectState });
  }

  try {
    form.toggle("Replantado Automático", autoFarmState);
  } catch (e) {
    form.toggle("Replantado Automático", { defaultValue: autoFarmState });
  }

  if (isAdmin) {
    form.slider("Límite de Homes (Global)", 1, 10, 1, maxHomesActual);
  }

  function renderForm() {
    showFormSafe(player, form).then((res) => {
      if (res.canceled) return;

      const [nuevoAutoCollect, nuevoAutoFarm, nuevoMaxHomes] = res.formValues;
      player.setDynamicProperty(PROPERTIES.AUTO_COLLECT, nuevoAutoCollect);
      player.setDynamicProperty(PROPERTIES.AUTO_FARM, nuevoAutoFarm);
      player.sendMessage(`§a[MinePlus] Configuración actualizada.`);

      if (
        isAdmin &&
        nuevoMaxHomes !== undefined &&
        nuevoMaxHomes !== maxHomesActual
      ) {
        world.setDynamicProperty(PROPERTIES.GLOBAL_MAX_HOMES, nuevoMaxHomes);
        player.sendMessage(
          `§b[MinePlus] Límite global de Homes actualizado a: ${nuevoMaxHomes}.`,
        );
      }
    });
  }
  renderForm();
}
