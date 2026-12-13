import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { PERMISSIONS, ROLES, type RoleKey } from "../src/modules/auth/permissions";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

type Attr = { key: string; label: string; unit?: string; filter?: boolean };

const CATEGORIES: { slug: string; name: string; attrs: Attr[] }[] = [
  { slug: "headphones", name: "Headphones", attrs: [
    { key: "driver_size", label: "Driver size", unit: "mm", filter: true }, { key: "connectivity", label: "Connectivity", filter: true },
    { key: "microphone", label: "Microphone" }, { key: "noise_cancelling", label: "Noise cancelling", filter: true },
    { key: "battery_life", label: "Battery life", unit: "hours" }, { key: "charging", label: "Charging" } ] },
  { slug: "earbuds", name: "Earbuds", attrs: [
    { key: "connectivity", label: "Connectivity", filter: true }, { key: "bluetooth_version", label: "Bluetooth version" },
    { key: "battery_life", label: "Battery life (with case)", unit: "hours" }, { key: "water_resistance", label: "Water resistance" } ] },
  { slug: "keyboards", name: "Keyboards", attrs: [
    { key: "switch_type", label: "Switch type", filter: true }, { key: "layout", label: "Layout", filter: true },
    { key: "connectivity", label: "Connection", filter: true }, { key: "backlighting", label: "Backlighting" },
    { key: "hot_swappable", label: "Hot-swappable" } ] },
  { slug: "mice", name: "Mice", attrs: [
    { key: "sensor", label: "Sensor" }, { key: "dpi", label: "Max DPI", filter: true },
    { key: "connectivity", label: "Connectivity", filter: true }, { key: "buttons", label: "Buttons" } ] },
  { slug: "speakers", name: "Speakers", attrs: [
    { key: "connectivity", label: "Connectivity", filter: true }, { key: "battery_life", label: "Battery life", unit: "hours" } ] },
  { slug: "microphones", name: "Microphones", attrs: [
    { key: "connectivity", label: "Connection", filter: true }, { key: "polar_pattern", label: "Polar pattern" } ] },
  { slug: "smart-gadgets", name: "Smart gadgets", attrs: [
    { key: "battery_life", label: "Battery life", unit: "days" }, { key: "water_resistance", label: "Water resistance" } ] },
];

type Seed = { sku: string; slug: string; name: string; brand: string; cat: string; price: number; regular?: number; stock: number; warranty: number; featured?: boolean; specs: Record<string, string> };
const PRODUCTS: Seed[] = [
  { sku: "NV-X1-BLK", slug: "nova-x1-wireless-headphones", name: "Nova X1 Wireless Headphones", brand: "Nova", cat: "headphones", price: 4990, regular: 6490, stock: 14, warranty: 12, featured: true, specs: { driver_size: "40", connectivity: "Bluetooth 5.3, 3.5mm cable", microphone: "Detachable", noise_cancelling: "Active (ANC)", battery_life: "50", charging: "USB-C" } },
  { sku: "KY-K75", slug: "k75-mechanical-keyboard", name: "K75 Mechanical Keyboard, Hot-swap", brand: "Keyra", cat: "keyboards", price: 5850, regular: 6900, stock: 4, warranty: 12, featured: true, specs: { switch_type: "Linear", layout: "75%", connectivity: "Wired, Bluetooth, 2.4GHz", backlighting: "RGB", hot_swappable: "Yes" } },
  { sku: "ZN-VL-01", slug: "viper-lite-gaming-mouse", name: "Viper Lite Gaming Mouse", brand: "Zeno", cat: "mice", price: 1990, regular: 2490, stock: 9, warranty: 6, featured: true, specs: { sensor: "Optical", dpi: "12000", connectivity: "Wired", buttons: "6" } },
  { sku: "PL-T30", slug: "pulse-tws-earbuds", name: "Pulse TWS Earbuds, 30h Case", brand: "Pulse", cat: "earbuds", price: 1490, regular: 1990, stock: 2, warranty: 6, specs: { connectivity: "Bluetooth", bluetooth_version: "5.3", battery_life: "30", water_resistance: "IPX4" } },
  { sku: "BL-MN", slug: "bolt-mini-bluetooth-speaker", name: "Bolt Mini Bluetooth Speaker", brand: "Bolt", cat: "speakers", price: 2290, stock: 21, warranty: 6, specs: { connectivity: "Bluetooth 5.0", battery_life: "12" } },
  { sku: "VX-USB1", slug: "vox-usb-streaming-microphone", name: "Vox USB Streaming Microphone", brand: "Vox", cat: "microphones", price: 3890, stock: 8, warranty: 12, specs: { connectivity: "USB-C", polar_pattern: "Cardioid" } },
  { sku: "OB-F2", slug: "orbit-fit-2-smart-band", name: "Orbit Fit 2 Smart Band", brand: "Orbit", cat: "smart-gadgets", price: 2490, regular: 2990, stock: 0, warranty: 6, specs: { battery_life: "14", water_resistance: "5ATM" } },
  { sku: "ZN-EW-02", slug: "edge-wireless-office-mouse", name: "Edge Wireless Office Mouse", brand: "Zeno", cat: "mice", price: 890, stock: 30, warranty: 6, specs: { sensor: "Optical", dpi: "1600", connectivity: "2.4GHz wireless", buttons: "3" } },
  { sku: "KY-K61", slug: "k61-compact-rgb-keyboard", name: "K61 Compact RGB Keyboard", brand: "Keyra", cat: "keyboards", price: 3490, regular: 3990, stock: 11, warranty: 12, specs: { switch_type: "Tactile", layout: "60%", connectivity: "Wired", backlighting: "RGB", hot_swappable: "No" } },
  { sku: "NV-G1", slug: "nova-g-gaming-headset", name: "Nova G Gaming Headset", brand: "Nova", cat: "headphones", price: 3290, regular: 4290, stock: 0, warranty: 12, specs: { driver_size: "50", connectivity: "3.5mm, USB", microphone: "Boom microphone", noise_cancelling: "Passive", battery_life: "0", charging: "None (wired)" } },
  { sku: "PL-LT1", slug: "pulse-lite-wireless-earphones", name: "Pulse Lite Wireless Earphones", brand: "Pulse", cat: "earbuds", price: 990, regular: 1290, stock: 40, warranty: 3, specs: { connectivity: "Bluetooth", bluetooth_version: "5.1", battery_life: "20", water_resistance: "IPX2" } },
  { sku: "BL-D2", slug: "bolt-desk-2-speakers", name: "Bolt Desk 2.0 Multimedia Speakers", brand: "Bolt", cat: "speakers", price: 2790, stock: 12, warranty: 12, specs: { connectivity: "3.5mm, USB power", battery_life: "0" } },
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  // Permissions and roles
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, update: { description }, create: { key, description } });
  }
  for (const [key, def] of Object.entries(ROLES) as [RoleKey, (typeof ROLES)[RoleKey]][]) {
    const role = await db.role.upsert({
      where: { key }, update: { name: def.name, description: def.description },
      create: { key, name: def.name, description: def.description, isSystem: true },
    });
    const perms = await db.permission.findMany({ where: { key: { in: [...def.permissions] } } });
    await db.rolePermission.deleteMany({ where: { roleId: role.id } });
    await db.rolePermission.createMany({ data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })) });
  }

  // First Super Admin (optional): SEED_ADMIN_EMAIL=you@example.com
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  if (adminEmail) {
    const admin = await db.admin.upsert({ where: { email: adminEmail }, update: {}, create: { email: adminEmail, status: "INVITED" } }); // becomes active (and linked to the Google account) the first time they sign in
    const role = await db.role.findUniqueOrThrow({ where: { key: "super_admin" } });
    await db.adminRole.upsert({ where: { adminId_roleId: { adminId: admin.id, roleId: role.id } }, update: {}, create: { adminId: admin.id, roleId: role.id } });
  }

  // Categories and their attributes
  const catIds: Record<string, string> = {};
  const attrIds: Record<string, string> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const cat = await db.category.upsert({ where: { slug: c.slug }, update: { name: c.name }, create: { slug: c.slug, name: c.name, sortOrder: i } });
    catIds[c.slug] = cat.id;
    for (const [j, a] of c.attrs.entries()) {
      const attr = await db.categoryAttribute.upsert({
        where: { categoryId_key: { categoryId: cat.id, key: a.key } },
        update: { label: a.label, unit: a.unit, isFilterable: !!a.filter, sortOrder: j },
        create: { categoryId: cat.id, key: a.key, label: a.label, unit: a.unit, isFilterable: !!a.filter, sortOrder: j,
          type: a.unit ? "NUMBER" : "TEXT" },
      });
      attrIds[`${c.slug}:${a.key}`] = attr.id;
    }
  }

  // Demo brands, products and the test coupon only when asked: SEED_DEMO=1. A real store starts empty.
  if (process.env.SEED_DEMO === "1") {
    // Brands and products
    const brandIds: Record<string, string> = {};
    for (const name of new Set(PRODUCTS.map((p) => p.brand))) {
      const b = await db.brand.upsert({ where: { name }, update: {}, create: { name, slug: slugify(name) } });
      brandIds[name] = b.id;
    }
    for (const p of PRODUCTS) {
      const product = await db.product.upsert({
        where: { sku: p.sku },
        update: { name: p.name, price: p.price, regularPrice: p.regular ?? null },
        create: { sku: p.sku, slug: p.slug, name: p.name, brandId: brandIds[p.brand], categoryId: catIds[p.cat],
          price: p.price, regularPrice: p.regular ?? null, warrantyMonths: p.warranty, status: "PUBLISHED", isFeatured: !!p.featured },
      });
      await db.inventory.upsert({ where: { productId: product.id }, update: {}, create: { productId: product.id, available: p.stock } });
      for (const [key, value] of Object.entries(p.specs)) {
        const attributeId = attrIds[`${p.cat}:${key}`];
        if (!attributeId) continue;
        const n = Number(value);
        await db.productSpec.upsert({
          where: { productId_attributeId: { productId: product.id, attributeId } },
          update: { value }, create: { productId: product.id, attributeId, value, numericValue: Number.isFinite(n) ? n : null },
        });
      }
    }
    await db.coupon.upsert({ where: { code: "AARVEX10" }, update: {}, create: { code: "AARVEX10", type: "PERCENT", value: 10 } });
  }

  // Delivery rules, coupon and store settings
  await db.deliveryRule.upsert({ where: { zone: "INSIDE_DHAKA" }, update: {}, create: { zone: "INSIDE_DHAKA", fee: 60, freeOver: 3000, minDays: 1, maxDays: 2 } });
  await db.deliveryRule.upsert({ where: { zone: "OUTSIDE_DHAKA" }, update: {}, create: { zone: "OUTSIDE_DHAKA", fee: 120, minDays: 3, maxDays: 5 } });
  await db.storeSetting.upsert({ where: { key: "store" }, update: {}, create: { key: "store", value: { name: "AARVEX", currency: "BDT", supportEmail: "" } } });

  console.log(`Seeded ${CATEGORIES.length} categories, ${Object.keys(ROLES).length} roles${process.env.SEED_DEMO === "1" ? `, ${PRODUCTS.length} demo products` : " (no demo products; set SEED_DEMO=1 for a sample catalogue)"}.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
