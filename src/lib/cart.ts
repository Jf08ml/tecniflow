"use client";

import { useSyncExternalStore } from "react";

/**
 * Carrito único para Tecnología y Moda, guardado en el navegador
 * (localStorage). Los precios y nombres son una copia para mostrar: al hacer
 * el pedido el servidor vuelve a leer precio y stock de la base de datos.
 */
export type CartItem = {
  variantId: string;
  store: "tech" | "moda";
  productSlug: string;
  name: string;
  variantLabel: string;
  price: number;
  image: string | null;
  qty: number;
  /** Stock que había al agregar; limita la cantidad en el carrito. */
  maxQty: number;
};

const KEY = "tecniflow:carrito";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.variantId === "string" && i.qty > 0) : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(items: CartItem[]) {
  cache = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Modo privado o almacenamiento lleno: el carrito sigue en memoria.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Otra pestaña cambió el carrito.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Lectura directa (fuera del render), p. ej. al montar la página del pedido. */
export function readCart() {
  return read();
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function cartCount(items: CartItem[]) {
  return items.reduce((n, i) => n + i.qty, 0);
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((n, i) => n + i.price * i.qty, 0);
}

/** Agrega (o suma) una variante. Devuelve la cantidad final en el carrito. */
export function addToCart(item: Omit<CartItem, "qty">, qty = 1) {
  const items = read();
  const existing = items.find((i) => i.variantId === item.variantId);
  const next = Math.min((existing?.qty ?? 0) + qty, item.maxQty);
  write(
    existing
      ? items.map((i) => (i.variantId === item.variantId ? { ...item, qty: next } : i))
      : [...items, { ...item, qty: next }],
  );
  return next;
}

export function setQty(variantId: string, qty: number) {
  const items = read();
  write(
    qty <= 0
      ? items.filter((i) => i.variantId !== variantId)
      : items.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(qty, i.maxQty) } : i)),
  );
}

export function removeFromCart(variantId: string) {
  setQty(variantId, 0);
}

export function clearCart() {
  write([]);
}

/** Reemplaza el carrito con la versión que devuelve el servidor (precios y stock al día). */
export function replaceCart(items: CartItem[]) {
  write(items);
}
