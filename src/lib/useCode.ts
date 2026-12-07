"use client";
import { useSyncExternalStore } from "react";

const KEY = "jh-code";
const subscribe = (cb: () => void) => { window.addEventListener("jh-code", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("jh-code", cb); window.removeEventListener("storage", cb); }; };
/** Access code kept for this browser tab only (sessionStorage); the server checks it on every request. */
export const useCode = () => useSyncExternalStore(subscribe, () => sessionStorage.getItem(KEY) ?? "", () => "");
export const saveCode = (c: string) => { sessionStorage.setItem(KEY, c); window.dispatchEvent(new Event("jh-code")); };
export const clearCode = () => { sessionStorage.removeItem(KEY); window.dispatchEvent(new Event("jh-code")); };
