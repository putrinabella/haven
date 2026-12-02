"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Install state. Chrome/Edge/Android fire `beforeinstallprompt`, so we can show our own button.
 * iOS has no prompt: the user adds it via Share > Add to Home Screen, so we show instructions instead.
 */
const STANDALONE = "(display-mode: standalone)";
const subscribeStandalone = (cb: () => void) => {
  const mq = window.matchMedia(STANDALONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readStandalone = () =>
  window.matchMedia(STANDALONE).matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const noSubscribe = () => () => {};
const readIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const onServer = () => false;

export function useInstall() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [justInstalled, setJustInstalled] = useState(false);
  const standalone = useSyncExternalStore(
    subscribeStandalone,
    readStandalone,
    onServer,
  );
  const isIOS = useSyncExternalStore(noSubscribe, readIOS, onServer);
  const installed = standalone || justInstalled;

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setJustInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!prompt) return false;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    return outcome === "accepted";
  }, [prompt]);

  return { installed, canPrompt: Boolean(prompt), isIOS, install };
}
