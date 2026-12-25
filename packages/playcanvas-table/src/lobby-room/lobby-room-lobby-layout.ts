import {
  SCREEN_UI_BUTTON_GAP_PX,
  SCREEN_UI_BUTTON_HEIGHT_PX,
  SCREEN_UI_NUMPAD_CELL_HEIGHT_PX,
  SCREEN_UI_NUMPAD_CELL_WIDTH_PX,
} from '../screen-ui/screen-ui-dimensions.js';
import { Vec3 } from 'playcanvas';

/** Lobby form column centers (screen reference space, origin at panel center). */
export const LOBBY_RULESET_COLUMN_X_PX = -230;
export const LOBBY_ACTION_COLUMN_X_PX = 230;

export const LOBBY_TITLE_Y_PX = 255;
export const LOBBY_RULESET_HEADER_Y_PX = 175;
export const LOBBY_RULESET_FIRST_ROW_Y_PX = 120;
export const LOBBY_RULESET_ROW_STEP_PX = SCREEN_UI_BUTTON_HEIGHT_PX + SCREEN_UI_BUTTON_GAP_PX;

export const LOBBY_CREATE_ROOM_Y_PX = 175;
export const LOBBY_JOIN_FIELD_Y_PX = 105;
export const LOBBY_JOIN_ROOM_Y_PX = 50;
export const LOBBY_NUMPAD_ORIGIN_Y_PX = -35;
export const LOBBY_ERROR_Y_PX = -255;

const NUMPAD_COLUMN_STEP_PX = SCREEN_UI_NUMPAD_CELL_WIDTH_PX + SCREEN_UI_BUTTON_GAP_PX;
const NUMPAD_ROW_STEP_PX = SCREEN_UI_NUMPAD_CELL_HEIGHT_PX + 8;

export function getLobbyRulesetButtonPosition(rulesetRowIndex: number): Vec3 {
  return new Vec3(
    LOBBY_RULESET_COLUMN_X_PX,
    LOBBY_RULESET_FIRST_ROW_Y_PX - rulesetRowIndex * LOBBY_RULESET_ROW_STEP_PX,
    0,
  );
}

export function getLobbyNumpadButtonPosition(numpadIndex: number): Vec3 {
  const column = numpadIndex % 3;
  const row = Math.floor(numpadIndex / 3);
  const columnOffsetPx = (column - 1) * NUMPAD_COLUMN_STEP_PX;
  return new Vec3(
    LOBBY_ACTION_COLUMN_X_PX + columnOffsetPx,
    LOBBY_NUMPAD_ORIGIN_Y_PX - row * NUMPAD_ROW_STEP_PX,
    0,
  );
}
