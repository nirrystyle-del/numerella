/** Everything that talks to the Telegram Mini App API, with safe fallbacks in a normal browser. */
import { BG_COLOR } from "./config.js";

export const tg = window.Telegram && window.Telegram.WebApp;
export const inTelegram = () => Boolean(tg && tg.initData);
const atLeast = v => Boolean(tg && tg.isVersionAtLeast && tg.isVersionAtLeast(v));

/** Prepare the Mini App: full height, brand colours, no swipe-to-close while scrolling. */
export function setup({ onBack, onViewport }) {
  if (!tg) return;
  // each call on its own: an older client that lacks one method must not lose the rest
  const steps = [
    () => tg.ready(), () => tg.expand(),
    () => tg.BackButton?.onClick(onBack), () => tg.onEvent?.("viewportChanged", onViewport),
    () => tg.setHeaderColor?.(BG_COLOR), () => tg.setBackgroundColor?.(BG_COLOR), () => tg.setBottomBarColor?.(BG_COLOR),
    () => tg.disableVerticalSwipes?.()
  ];
  for (const step of steps) { try { step(); } catch { /* not supported by this client */ } }
}

export function showBack(show) {
  if (!tg || !tg.BackButton) return;
  try { show ? tg.BackButton.show() : tg.BackButton.hide(); } catch { /* ignore */ }
}

/** kind: "light" | "medium" (tap), "sel" (slider tick), "ok" (success). */
export function haptic(kind = "light") {
  const h = tg && tg.HapticFeedback;
  if (!h) return;
  try {
    if (kind === "sel") h.selectionChanged();
    else if (kind === "ok") h.notificationOccurred("success");
    else h.impactOccurred(kind);
  } catch { /* ignore */ }
}

export function openLink(url) {
  if (tg && tg.openLink) tg.openLink(url); else window.location.href = url;
}

export function alert(text, fallback) {
  if (inTelegram() && atLeast("6.2")) { try { tg.showAlert(text); return; } catch { /* fall through */ } }
  fallback(text);
}

/** Open Telegram's "send to…" screen with a link and a text; falls back to the system share sheet or to copying. */
export function shareLink(url, text) {
  const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (tg && tg.openTelegramLink) { try { tg.openTelegramLink(tgUrl); return true; } catch { /* fall through */ } }
  if (navigator.share) { navigator.share({ url, text }).catch(() => {}); return true; }
  return false;
}

/** Share a picture to Telegram stories; false when this client cannot. */
export function shareToStory(url, text, botLink) {
  if (!tg || !tg.shareToStory || !atLeast("7.8")) return false;
  const options = { text };
  const premium = tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.is_premium;
  if (botLink && premium) options.widget_link = { url: botLink, name: "Numerella" };
  try { tg.shareToStory(url, options); return true; } catch { return false; }
}

/** Save a file to the phone; falls back to opening it. */
export function downloadFile(url, fileName) {
  if (tg && tg.downloadFile && atLeast("8.0")) {
    try { tg.downloadFile({ url, file_name: fileName }); return; } catch { /* fall through */ }
  }
  openLink(url);
}

/** Telegram shrinks the viewport while the keyboard is open. */
export function viewportHeights() {
  const visible = (tg && tg.viewportHeight) || (window.visualViewport ? window.visualViewport.height : innerHeight);
  const stable = (tg && tg.viewportStableHeight) || innerHeight;
  return { visible, stable };
}
