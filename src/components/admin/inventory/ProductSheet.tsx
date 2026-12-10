"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { deleteProduct, saveProduct, type SaveProductState } from "@/actions/admin/inventory";
import { btn, field } from "@/components/admin/ui";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { CategoryRow, InventoryProduct } from "@/db/admin-queries";
import type { Store } from "@/db/schema";
import { cn } from "@/lib/utils";

type VariantDraft = {
  key: string;
  id?: string;
  label: string;
  size: string;
  color: string;
  sku: string;
  price: string;
  stock: string;
};

function toDraft(v?: InventoryProduct["variants"][number]): VariantDraft {
  return {
    key: v?.id ?? crypto.randomUUID(),
    id: v?.id,
    label: v?.label ?? "",
    size: v?.size ?? "",
    color: v?.color ?? "",
    sku: v?.sku ?? "",
    price: v?.price != null ? String(v.price) : "",
    stock: v ? String(v.stock) : "0",
  };
}

export function ProductSheet({
  store,
  categories,
  product,
  open,
  onClose,
}: {
  store: Store;
  categories: CategoryRow[];
  product: InventoryProduct | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        data-theme="admin"
        showCloseButton={false}
        className="w-full gap-0 overflow-y-auto bg-white p-0 text-foreground sm:max-w-[480px]"
      >
        {open && (
          <ProductForm
            key={product?.id ?? "new"}
            store={store}
            categories={categories}
            product={product}
            onClose={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ProductForm({
  store,
  categories,
  product,
  onClose,
}: {
  store: Store;
  categories: CategoryRow[];
  product: InventoryProduct | null;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<SaveProductState, FormData>(saveProduct, { status: "idle" });
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    product?.variants.length ? product.variants.map(toDraft) : [toDraft()],
  );
  const [removed, setRemoved] = useState<string[]>([]);
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const isModa = store === "moda";

  useEffect(() => {
    if (state.status === "ok") onClose();
  }, [state, onClose]);

  // Las vistas previas (blob:) se liberan al cerrar el panel.
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function update(key: string, patch: Partial<VariantDraft>) {
    setVariants((vs) => vs.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  }

  function submit(formData: FormData) {
    const payload = variants.map((v) => {
      const label = isModa ? [v.size, v.color].filter(Boolean).join(" · ") || v.label || "Única" : v.label || "Única";
      return {
        id: v.id,
        label,
        size: v.size,
        color: v.color,
        sku: v.sku,
        price: v.price.trim() === "" ? null : Number(v.price.replace(/[^\d]/g, "")),
        stock: Number(v.stock || 0),
      };
    });
    formData.set("variants", JSON.stringify(payload));
    formData.set("removeImageIds", JSON.stringify(removed));
    formData.delete("images");
    for (const f of files) formData.append("images", f.file);
    action(formData);
  }

  async function remove() {
    if (!product || !confirm(`¿Eliminar “${product.name}”? Se borran sus variantes y fotos.`)) return;
    setDeleting(true);
    const result = await deleteProduct(product.id);
    setDeleting(false);
    if (result.ok) onClose();
    else setDeleteError(result.error);
  }

  const images = product?.images.filter((i) => !removed.includes(i.id)) ?? [];

  return (
    <form action={(fd) => startTransition(() => submit(fd))} className="flex min-h-full flex-col gap-4 p-6 sm:p-7">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="store" value={store} />

      <div className="flex items-center justify-between gap-3">
        <SheetTitle className="font-display text-[22px] font-bold">{product ? "Editar producto" : "Nuevo producto"}</SheetTitle>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="grid size-11 cursor-pointer place-items-center rounded-xl border border-input bg-white"
        >
          <X aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
      <SheetDescription className="self-start rounded-full bg-[#EEF2F8] px-2.5 py-1 text-xs font-semibold text-foreground">
        Tienda: {isModa ? "Ropa" : "Tecnológica"}
      </SheetDescription>

      {/* Fotos */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1.5 text-sm font-medium">Fotos</legend>
        {(images.length > 0 || files.length > 0) && (
          <ul className="grid grid-cols-4 gap-2">
            {images.map((img) => (
              <li key={img.id} className="relative">
                <Image src={img.url} alt={img.alt} width={96} height={96} className="aspect-square w-full rounded-xl object-cover" />
                <button
                  type="button"
                  aria-label="Quitar foto"
                  onClick={() => setRemoved((r) => [...r, img.id])}
                  className="absolute -top-1.5 -right-1.5 grid size-7 cursor-pointer place-items-center rounded-full bg-[#0A1F5C] text-white"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
            {files.map((f, i) => (
              <li key={f.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) */}
                <img src={f.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
                <button
                  type="button"
                  aria-label="Quitar foto nueva"
                  onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                  className="absolute -top-1.5 -right-1.5 grid size-7 cursor-pointer place-items-center rounded-full bg-[#0A1F5C] text-white"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="flex h-[110px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-input text-sm text-muted-foreground hover:border-primary hover:text-foreground focus-within:border-primary">
          <ImagePlus aria-hidden="true" className="size-6" />
          Arrastra fotos o haz clic para subir
          <span className="text-xs">JPG, PNG o WebP · máximo 5 MB cada una</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="sr-only"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []).map((file) => ({ file, url: URL.createObjectURL(file) }));
              previews.current.push(...picked.map((p) => p.url));
              setFiles((fs) => [...fs, ...picked]);
              e.target.value = "";
            }}
          />
        </label>
      </fieldset>

      <label className={field.label}>
        Nombre
        <input name="name" required defaultValue={product?.name} className={field.input} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={field.label}>
          Categoría
          <select name="categoryId" required defaultValue={product?.categoryId ?? categories[0]?.id} className={field.select}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className={field.label}>
          Precio base
          <input
            name="basePrice"
            inputMode="numeric"
            placeholder="[PRECIO]"
            defaultValue={product?.basePrice ?? ""}
            className={field.input}
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className={field.label}>
          Resumen corto
          <input
            name="meta"
            defaultValue={product?.meta}
            placeholder={isModa ? "Tallas S a XL · 3 colores" : "Carga rápida · USB-C"}
            className={field.input}
          />
        </label>
        <label className={field.label}>
          Etiqueta
          <input name="tag" defaultValue={product?.tag ?? ""} placeholder="Nuevo, Top ventas…" className={field.input} />
        </label>
      </div>
      <label className={field.label}>
        Descripción
        <textarea name="description" rows={3} defaultValue={product?.description} className={field.textarea} />
      </label>

      {/* Variantes */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1.5 text-sm font-medium">{isModa ? "Tallas y colores" : "Variantes"}</legend>
        {variants.map((v, i) => (
          <div key={v.key} className="flex flex-col gap-2 rounded-2xl border border-border bg-[#F6F8FC] p-3">
            <div className="grid grid-cols-2 gap-2">
              {isModa ? (
                <>
                  <MiniField label="Talla" value={v.size} onChange={(size) => update(v.key, { size })} placeholder="M" />
                  <MiniField label="Color" value={v.color} onChange={(color) => update(v.key, { color })} placeholder="Negro" />
                </>
              ) : (
                <>
                  <MiniField label="Variante" value={v.label} onChange={(label) => update(v.key, { label })} placeholder="20 W, Negro…" />
                  <MiniField label="Código (SKU)" value={v.sku} onChange={(sku) => update(v.key, { sku })} placeholder="Automático" />
                </>
              )}
            </div>
            <div className={cn("grid items-end gap-2", isModa ? "grid-cols-[1.2fr_1fr_0.8fr_auto]" : "grid-cols-[1fr_1fr_auto]")}>
              {isModa && <MiniField label="Código (SKU)" value={v.sku} onChange={(sku) => update(v.key, { sku })} placeholder="Automático" />}
              <MiniField label="Precio (opcional)" value={v.price} onChange={(price) => update(v.key, { price })} inputMode="numeric" placeholder="Base" />
              <MiniField label="Stock" value={v.stock} onChange={(stock) => update(v.key, { stock: stock.replace(/\D/g, "") })} inputMode="numeric" />
              <button
                type="button"
                aria-label={`Quitar variante ${i + 1}`}
                disabled={variants.length === 1}
                onClick={() => setVariants((vs) => vs.filter((x) => x.key !== v.key))}
                className="grid size-10 cursor-pointer place-items-center rounded-xl text-muted-foreground hover:bg-white hover:text-[#A3261A] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Trash2 aria-hidden="true" className="size-[18px]" />
              </button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setVariants((vs) => [...vs, toDraft()])} className={cn(btn.outline, "self-start")}>
          <Plus aria-hidden="true" className="size-4" />
          {isModa ? "Agregar talla o color" : "Agregar variante"}
        </button>
      </fieldset>

      <label className={field.check}>
        <input name="visible" type="checkbox" defaultChecked={product?.visible ?? true} className={field.checkbox} />
        Visible en la tienda
      </label>
      <label className={field.check}>
        <input name="featured" type="checkbox" defaultChecked={product?.featured ?? false} className={field.checkbox} />
        Mostrar en destacados
      </label>

      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {state.error}
        </p>
      )}
      {deleteError && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {deleteError}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pt-2">
        <div className="flex gap-2.5">
          <button type="button" onClick={onClose} className={cn(btn.outline, "h-[50px] flex-1")}>
            Cancelar
          </button>
          <button type="submit" disabled={pending} className={cn(btn.primary, "h-[50px] flex-[2]")}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
        {product && (
          <button type="button" onClick={remove} disabled={deleting} className={btn.danger}>
            <Trash2 aria-hidden="true" className="size-4" />
            {deleting ? "Eliminando…" : "Eliminar producto"}
          </button>
        )}
      </div>
    </form>
  );
}

function MiniField({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputMode?: "numeric";
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        className="h-10 w-full rounded-[10px] border border-input bg-white px-3 text-sm text-foreground placeholder:text-[#7A8AAA]"
      />
    </label>
  );
}
