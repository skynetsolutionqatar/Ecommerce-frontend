export const adminThemeTransitionMs = 280;

function getShell() {
  return document.querySelector(".admin-shell");
}

export function enableAdminThemeTransition() {
  document.documentElement.classList.add("admin-theme-transition");
  getShell()?.classList.add("admin-theme-transition");
}

export function disableAdminThemeTransition() {
  document.documentElement.classList.remove("admin-theme-transition");
  getShell()?.classList.remove("admin-theme-transition");
}

export function applyAdminThemeOnDocument(isDark: boolean) {
  document.documentElement.classList.toggle("dark", isDark);
}

/**
 * Cross-fade theme tokens without View Transitions (avoids full-page shake on toggle).
 */
export function runAdminThemeTransition(update: () => void) {
  enableAdminThemeTransition();
  update();
  window.setTimeout(disableAdminThemeTransition, adminThemeTransitionMs);
}