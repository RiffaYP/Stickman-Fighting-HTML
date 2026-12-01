// ES module entry point.
import { state } from "./game/state.js";
import { initGame } from "./game/game.js";

const gameCanvas = document.getElementById("gameCanvas");
state.gameCtx = gameCanvas.getContext("2d");

initGame(state.gameCtx);
