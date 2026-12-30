// Own theme templates (M30), only on this device.

import * as themes from "../core/saved-themes.ts";
import { patch, storage, store } from "./context.ts";

export async function loadSavedThemes() {
  try {
    patch({ savedThemes: themes.parseSavedThemes(await (await storage).getMeta(themes.SAVED_THEMES_KEY)) });
  } catch (error) {
    console.warn(error);
  }
}

export function finishThemeChange(result: themes.SaveResult) {
  const editor = store.get().editor;
  if (result.error) {
    if (editor) patch({ editor: { ...editor, themeNotice: result.error === "full" ? "editorThemeFull" : "editorThemeNameInvalid" } });
    return;
  }
  if (editor?.themeNotice) {
    const { themeNotice: _notice, ...rest } = editor;
    patch({ editor: rest });
  }
  patch({ savedThemes: result.list });
  void storage.then((s) => s.putMeta(themes.SAVED_THEMES_KEY, result.list)).catch((error: unknown) => {
    console.error(error);
    patch({ notice: "storageFailed" });
  });
}
