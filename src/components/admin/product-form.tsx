"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { saveProductAction } from "@/modules/admin/product-actions";
import { slugify } from "@/modules/products/slug";

export interface FormAttribute { id: string; label: string; type: "TEXT" | "NUMBER" | "BOOLEAN" | "ENUM"; unit: string | null; options: string[] }
export interface FormCategory { id: string; name: string; attributes: FormAttribute[] }
export interface FormImage { url: string; publicId: string; alt: string }
export interface ProductFormValues {
  id?: string; name: string; sku: string; slug: string; model: string; description: string;
  categoryId: string; brandId: string; price: string; regularPrice: string; warrantyMonths: string;
  condition: string; status: string; isFeatured: boolean; images: FormImage[]; specs: Record<string, string>;
}

const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const input = "h-11 w-full rounded-[10px] border border-border bg-background px-3 outline-none focus:border-accent aria-[invalid=true]:border-danger";
const box = "rounded-2xl border border-border bg-surface p-5";

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[13px] text-muted">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-[13px] text-danger">{error}</span>}
    </label>
  );
}

export function ProductForm({ initial, categories, brands }: { initial: ProductFormValues; categories: FormCategory[]; brands: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveProductAction, undefined);
  const e = state?.errors ?? {};
  const editing = !!initial.id;

  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const slugTouched = useRef(editing);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [specs, setSpecs] = useState(initial.specs);
  const [images, setImages] = useState<FormImage[]>(initial.images);
  const [uploadMsg, setUploadMsg] = useState<string>();
  const [uploading, setUploading] = useState(0);
  const [newBrand, setNewBrand] = useState(false);

  const attrs = categories.find((c) => c.id === categoryId)?.attributes ?? [];

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploadMsg(undefined);
    const list = Array.from(files).slice(0, MAX_IMAGES - images.length);
    if (files.length > list.length) setUploadMsg(`Only ${MAX_IMAGES} images per product.`);
    const sigRes = await fetch("/api/admin/uploads/sign", { method: "POST" });
    const sigBody = await sigRes.json();
    if (!sigBody.success) return setUploadMsg(sigBody.message);
    const s = sigBody.data;

    for (const file of list) {
      if (!TYPES.includes(file.type)) { setUploadMsg(`${file.name}: use JPG, PNG, WebP or AVIF.`); continue; }
      if (file.size > MAX_BYTES) { setUploadMsg(`${file.name} is over 5 MB.`); continue; }
      setUploading((n) => n + 1);
      try {
        const body = new FormData();
        body.append("file", file);
        body.append("api_key", s.apiKey);
        body.append("timestamp", String(s.timestamp));
        body.append("signature", s.signature);
        body.append("folder", s.folder);
        body.append("allowed_formats", s.allowedFormats);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: "POST", body });
        const out = await res.json();
        if (!res.ok) throw new Error(out?.error?.message ?? "Upload failed");
        setImages((prev) => [...prev, { url: out.secure_url, publicId: out.public_id, alt: "" }]);
      } catch (err) {
        setUploadMsg(`${file.name}: ${(err as Error).message}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  const move = (i: number, d: -1 | 1) => setImages((p) => { const n = [...p]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });

  return (
    <form action={action} noValidate className="grid max-w-4xl gap-5">
      {state?.message && <p role="alert" className={`rounded-xl border p-3.5 text-sm ${state.ok ? "border-success/40 bg-success/10 text-success" : "border-danger/40 bg-danger/10 text-danger"}`}>{state.message}</p>}
      {initial.id && <input type="hidden" name="productId" value={initial.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <section className={`${box} grid gap-4 sm:grid-cols-2`}>
        <h2 className="text-lg font-bold sm:col-span-2">Basics</h2>
        <div className="sm:col-span-2">
          <Field label="Product name" error={e.name}>
            <input name="name" value={name} aria-invalid={!!e.name} className={input}
              onChange={(ev) => { setName(ev.target.value); if (!slugTouched.current) setSlug(slugify(ev.target.value)); }} />
          </Field>
        </div>
        <Field label="SKU" error={e.sku} hint="Unique code, e.g. NV-X1-BLK"><input name="sku" defaultValue={initial.sku} aria-invalid={!!e.sku} className={input} /></Field>
        <Field label="Web address" error={e.slug} hint={`/products/${slug || "…"}`}>
          <input name="slug" value={slug} aria-invalid={!!e.slug} className={input} onChange={(ev) => { slugTouched.current = true; setSlug(ev.target.value); }} />
        </Field>
        <Field label="Model (optional)" error={e.model}><input name="model" defaultValue={initial.model} className={input} /></Field>
        <Field label="Category" error={e.categoryId}>
          <select name="categoryId" value={categoryId} onChange={(ev) => setCategoryId(ev.target.value)} aria-invalid={!!e.categoryId} className={input}>
            <option value="" disabled>Choose a category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Brand" error={e.brandId}>
            {newBrand ? (
              <div className="flex gap-2"><input name="newBrand" placeholder="New brand name" aria-invalid={!!e.brandId} className={input} />
                <Button type="button" variant="secondary" size="sm" className="h-11" onClick={() => setNewBrand(false)}>Pick existing</Button></div>
            ) : (
              <div className="flex gap-2">
                <select name="brandId" defaultValue={initial.brandId} aria-invalid={!!e.brandId} className={input}>
                  <option value="">Choose a brand</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <Button type="button" variant="secondary" size="sm" className="h-11 whitespace-nowrap" onClick={() => setNewBrand(true)}>New brand</Button>
              </div>
            )}
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description" error={e.description}><textarea name="description" defaultValue={initial.description} rows={5} className={`${input} h-auto py-2.5`} /></Field>
        </div>
      </section>

      <section className={`${box} grid gap-4 sm:grid-cols-3`}>
        <h2 className="text-lg font-bold sm:col-span-3">Price, warranty and stock</h2>
        <Field label="Selling price (৳)" error={e.price}><input name="price" inputMode="decimal" defaultValue={initial.price} aria-invalid={!!e.price} className={input} /></Field>
        <Field label="Regular price (৳, optional)" error={e.regularPrice} hint="Shows as the crossed-out price"><input name="regularPrice" inputMode="decimal" defaultValue={initial.regularPrice} aria-invalid={!!e.regularPrice} className={input} /></Field>
        <Field label="Warranty (months)" error={e.warrantyMonths}><input name="warrantyMonths" type="number" min={0} defaultValue={initial.warrantyMonths} aria-invalid={!!e.warrantyMonths} className={input} /></Field>
        <Field label="Condition"><select name="condition" defaultValue={initial.condition} className={input}><option value="NEW">New</option><option value="REFURBISHED">Refurbished</option><option value="USED">Used</option></select></Field>
        <Field label="Status"><select name="status" defaultValue={initial.status} className={input}><option value="DRAFT">Draft (hidden)</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived (hidden)</option></select></Field>
        {editing ? <p className="self-end text-[13px] text-muted">Change stock on the <Link href="/admin/inventory" className="text-accent">Inventory</Link> page.</p>
          : <Field label="Starting stock" error={e.initialStock}><input name="initialStock" type="number" min={0} defaultValue={0} className={input} /></Field>}
        <label className="flex items-center gap-2.5 sm:col-span-3"><input type="checkbox" name="isFeatured" defaultChecked={initial.isFeatured} className="h-4 w-4 accent-accent" /> Featured product</label>
      </section>

      <section className={box}>
        <h2 className="mb-1 text-lg font-bold">Specifications</h2>
        <p className="mb-4 text-[13px] text-muted">These fields come from the chosen category. Leave blank any that don’t apply.</p>
        {!categoryId ? <p className="text-muted">Choose a category to see its specifications.</p> : !attrs.length ? <p className="text-muted">This category has no specification fields yet.</p> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {attrs.map((a) => {
              const name = `spec_${a.id}`;
              const common = { name, value: specs[a.id] ?? "", "aria-invalid": !!e[name], onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setSpecs((s) => ({ ...s, [a.id]: ev.target.value })), className: input };
              return (
                <Field key={a.id} label={a.unit ? `${a.label} (${a.unit})` : a.label} error={e[name]}>
                  {a.type === "BOOLEAN" || a.type === "ENUM" ? (
                    <select {...common}><option value="">—</option>{(a.type === "BOOLEAN" ? ["Yes", "No"] : a.options).map((o) => <option key={o}>{o}</option>)}</select>
                  ) : <input {...common} inputMode={a.type === "NUMBER" ? "decimal" : undefined} />}
                </Field>
              );
            })}
          </div>
        )}
      </section>

      <section className={box}>
        <h2 className="mb-1 text-lg font-bold">Images</h2>
        <p className="mb-4 text-[13px] text-muted">The first image is the main one. JPG, PNG, WebP or AVIF, up to 5 MB each, {MAX_IMAGES} at most.</p>
        {images.length > 0 && (
          <ul className="mb-4 grid gap-3">
            {images.map((im, i) => (
              <li key={im.publicId} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" className="h-16 w-16 rounded-lg bg-surface object-contain" />
                <input aria-label={`Description for image ${i + 1}`} placeholder="Describe the image (for accessibility)" value={im.alt} onChange={(ev) => setImages((p) => p.map((x, j) => (j === i ? { ...x, alt: ev.target.value } : x)))} className={`${input} min-w-[180px] flex-1`} />
                {i === 0 && <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">Main</span>}
                <div className="flex gap-1.5">
                  <Button type="button" variant="secondary" size="sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move earlier">↑</Button>
                  <Button type="button" variant="secondary" size="sm" disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label="Move later">↓</Button>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setImages((p) => p.filter((_, j) => j !== i))}>Remove</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {images.length < MAX_IMAGES && (
          <label className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-border bg-elevated px-5 font-semibold hover:border-muted">
            {uploading ? `Uploading ${uploading}…` : "Upload images"}
            <input type="file" multiple accept={TYPES.join(",")} className="sr-only" disabled={uploading > 0} onChange={(ev) => { void upload(ev.target.files); ev.target.value = ""; }} />
          </label>
        )}
        <p role="status" className="mt-2 min-h-5 text-[13px] text-danger">{uploadMsg ?? e.images}</p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || uploading > 0}>{pending ? "Saving…" : editing ? "Save changes" : "Create product"}</Button>
        <Button asChild variant="secondary"><Link href="/admin/products">Back to products</Link></Button>
      </div>
    </form>
  );
}
