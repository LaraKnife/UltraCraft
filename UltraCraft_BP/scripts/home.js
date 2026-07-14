import { world, system } from "@minecraft/server";
import {
  ActionFormData,
  ModalFormData,
  MessageFormData,
} from "@minecraft/server-ui";
import { PROPERTIES, showFormSafe } from "./constants.js";
import { handleMainMenu } from "./menu.js";

function getPlayerHomes(player) {
  const dataString = player.getDynamicProperty(PROPERTIES.PLAYER_HOMES_DATA);
  if (!dataString) return {};
  try {
    return JSON.parse(dataString);
  } catch (error) {
    return {};
  }
}

function savePlayerHomes(player, homes) {
  player.setDynamicProperty(
    PROPERTIES.PLAYER_HOMES_DATA,
    JSON.stringify(homes),
  );
}

export function showHomeMenu(player) {
  const form = new ActionFormData();
  form.title("§l§2Gestión de Homes§r");
  form.button("Guardar Home Nuevo");
  form.button("Ir a un Home...");
  form.button("Eliminar un Home");
  form.button("§c⬅ Volver Atrás");

  showFormSafe(player, form).then((res) => {
    if (res.canceled) return;

    switch (res.selection) {
      case 0:
        showSaveHomeUI(player);
        break;
      case 1:
        showGoHomeUI(player);
        break;
      case 2:
        showDeleteHomeUI(player);
        break;
      case 3:
        handleMainMenu(player);
        break;
    }
  });
}

function showSaveHomeUI(player) {
  const form = new ModalFormData();
  form.title("§l§2Guardar Home§r");
  try {
    form.textField("Ingresa el nombre para tu Home:", "Base, Casa, Mina...", {
      defaultValue: "",
    });
  } catch (error) {
    form.textField(
      "Ingresa el nombre para tu Home:",
      "Base, Casa, Mina...",
      "",
    );
  }

  showFormSafe(player, form).then((res) => {
    if (res.canceled) return showHomeMenu(player);
    const homeName = res.formValues[0].trim();
    if (homeName === "") {
      player.sendMessage("§c[UltraCraft] El nombre no puede estar vacío.");
      return;
    }
    handleSetHomeCommand(player, homeName);
  });
}

function showGoHomeUI(player) {
  const homes = getPlayerHomes(player);
  const homeKeys = Object.keys(homes);

  const form = new ActionFormData();
  form.title("§l§2Ir a Home§r");

  if (homeKeys.length === 0) {
    form.body("§cNo tienes ningún home guardado.");
    form.button("§c⬅ Volver Atrás");

    showFormSafe(player, form).then((res) => {
      if (res.canceled) return;
      showHomeMenu(player);
    });
    return;
  }

  form.body("§7Selecciona un destino:");
  homeKeys.forEach((name) => form.button(`§1§r ${name}`));
  form.button("§c⬅ Volver Atrás");

  showFormSafe(player, form).then((res) => {
    if (res.canceled || res.selection === homeKeys.length) {
      return showHomeMenu(player);
    }
    const selectedHome = homeKeys[res.selection];
    handleHomeCommand(player, selectedHome);
  });
}

function showDeleteHomeUI(player) {
  const homes = getPlayerHomes(player);
  const homeKeys = Object.keys(homes);

  const form = new ActionFormData();
  form.title("§l§cEliminar Home§r");

  if (homeKeys.length === 0) {
    form.body("§cNo tienes ningún home guardado.");
    form.button("§c⬅ Volver Atrás");
    showFormSafe(player, form).then(() => {
      showHomeMenu(player);
    });
    return;
  }

  form.body("§7Selecciona el home que deseas §lELIMINAR§r:");
  homeKeys.forEach((name) => form.button(`${name}`));
  form.button("§c⬅ Volver Atrás");

  showFormSafe(player, form).then((res) => {
    if (res.canceled || res.selection === homeKeys.length) {
      return showHomeMenu(player);
    }

    const selectedHome = homeKeys[res.selection];

    const confirmForm = new MessageFormData();
    confirmForm.title("§l§cConfirmación§r");
    confirmForm.body(
      `¿Estás seguro de que deseas eliminar permanentemente el home '§e${selectedHome}§r'?`,
    );
    confirmForm.button1("§cCancelar");
    confirmForm.button2("§aSí, Eliminar");

    showFormSafe(player, confirmForm).then((confirmRes) => {
      if (confirmRes.canceled || confirmRes.selection === 0) {
        return showDeleteHomeUI(player);
      }
      handleDeleteHomeCommand(player, selectedHome);
    });
  });
}

function handleSetHomeCommand(player, homeName) {
  const maxHomes = world.getDynamicProperty(PROPERTIES.GLOBAL_MAX_HOMES) ?? 3;
  const homes = getPlayerHomes(player);
  const homeCount = Object.keys(homes).length;

  if (!homes[homeName] && homeCount >= maxHomes) {
    player.sendMessage(
      `§c[UltraCraft] Has alcanzado el límite de ${maxHomes} homes. Elimina alguno existente.`,
    );
    return;
  }

  homes[homeName] = {
    x: player.location.x,
    y: player.location.y,
    z: player.location.z,
    dimension: player.dimension.id,
  };

  savePlayerHomes(player, homes);
  player.sendMessage(`§a[UltraCraft] Home '§e${homeName}§a' establecido.`);
}

function handleHomeCommand(player, homeName) {
  const maxHomes = world.getDynamicProperty(PROPERTIES.GLOBAL_MAX_HOMES) ?? 3;
  const homes = getPlayerHomes(player);
  const homeKeys = Object.keys(homes);
  const homeData = homes[homeName];
  const homeIndex = homeKeys.indexOf(homeName);

  if (homeKeys.length === 0) {
    player.sendMessage(
      "§c[UltraCraft] No tienes ningún home guardado. Guarda uno para poder teletransportarte a él.",
    );
    return;
  }

  if (!homeData) {
    player.sendMessage(
      `§c[UltraCraft] No tienes ningún home guardado como '§e${homeName}§c'.`,
    );
    return;
  }

  const dimension = world.getDimension(homeData.dimension);

  if (homeIndex >= maxHomes) {
    player.sendMessage(
      `§c[UltraCraft] Este home está bloqueado. El límite global es de §e${maxHomes}§c.\n` +
        `§7Tus primeros ${maxHomes} homes están activos. Elimina alguno existente para liberar espacio.`,
    );
    return;
  }

  player.teleport(
    { x: homeData.x, y: homeData.y, z: homeData.z },
    { dimension: dimension },
  );
  player.sendMessage(`§a[UltraCraft] Teletransportando a '§e${homeName}§a'.`);
}

function handleDeleteHomeCommand(player, homeName) {
  const homes = getPlayerHomes(player);

  if (Object.keys(homes).length === 0) {
    player.sendMessage("§c[UltraCraft] No tienes ningún home guardado.");
    return;
  }

  if (!homes[homeName]) {
    player.sendMessage(
      `§c[UltraCraft] No se encontró el home '§e${homeName}§c'.`,
    );
    return;
  }

  delete homes[homeName];
  savePlayerHomes(player, homes);
  player.sendMessage(`§a[UltraCraft] Home '§e${homeName}§a' eliminado.`);
}
