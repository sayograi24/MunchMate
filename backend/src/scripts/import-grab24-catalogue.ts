import { constants, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from '../database/connection.js';

// Real, user-approved products; no inventory quantities, orders or customer data.
const products = [
  {
    name: 'AFEN Drink & Snack Combo – 10SP', model: 'AF-60C(10SP)', slug: 'af-60c-10sp', price: 40_000_000,
    description: 'Refrigerated snack and beverage vending machine with a 10-inch touchscreen and flexible product storage. Final configuration and price are confirmed by quotation.',
    specifications: {
      'Capacity': '360–800 items (depending on product size)', 'Slots': '60', 'Screen': '10-inch touchscreen',
      'Dimensions (H x W x D)': '1985 × 1180 × 850 mm', 'Weight': '300–330 kg',
      'Temperature': '4–25 °C', 'Voltage': 'AC 110–220 V, 50–60 Hz',
      'Specification note': 'Supplier sheet identifies AF-60C(V10); exact 10SP configuration is confirmed by quotation.',
    },
  },
  {
    name: 'AFEN Drink & Snack Combo – V22', model: 'AF-CSC-60C(V22)', slug: 'af-csc-60c-v22', price: 50_000_000,
    description: 'Refrigerated snack and beverage combo vending machine with a large 21.5-inch touchscreen, 60 selections and configurable product storage. Final configuration and price are confirmed by quotation.',
    specifications: {
      'Capacity': '360–800 items (depending on product size)', 'Slots': '60', 'Layers': '6', 'Screen': '21.5-inch touchscreen',
      'Dimensions (H x W x D)': '1940 × 1290 × 870 mm', 'Weight': '330 kg',
      'Temperature': '4–25 °C', 'Voltage': 'AC 110–220 V, 50–60 Hz',
      'Features': 'Power-failure protection, dispensing detection and fault notifications (supplier specifications).',
    },
  },
] as const;

const uploadDir = new URL('../../public/uploads/machines/', import.meta.url);
const assetDir = new URL('../../catalogue/', import.meta.url);

try {
  const importProducts = db.transaction(() => {
    const categoryName = 'Snack & Beverage Combo';
    db.prepare('INSERT OR IGNORE INTO machine_categories(name, description) VALUES (?, ?)')
      .run(categoryName, 'Combination vending machines for snacks and beverages.');
    const category = db.prepare('SELECT id, is_active FROM machine_categories WHERE name = ?')
      .get(categoryName) as { id: number; is_active: number };
    if (!category.is_active) throw new Error('The combo category is inactive; review it in the admin portal first.');
    const insert = db.prepare(`INSERT INTO machine_models(category_id, name, model_number, slug, description, specifications, base_price_paisa)
      VALUES (?, ?, ?, ?, ?, ?, ?)`);
    const image = db.prepare('INSERT INTO machine_images(machine_model_id, image_path, is_primary, display_order) VALUES (?, ?, 1, 0)');
    const existing = db.prepare('SELECT id, model_number FROM machine_models WHERE model_number = ? OR slug = ?');
    for (const p of products) {
      const match = existing.get(p.model, p.slug) as { id: number; model_number: string } | undefined;
      if (match) {
        if (match.model_number !== p.model) throw new Error(`Slug conflict for ${p.model}`);
        console.log(`Already exists: ${p.model}; left unchanged.`);
        continue;
      }
      const filename = `grab24-catalogue-${p.slug}.jpg`;
      const destination = fileURLToPath(new URL(filename, uploadDir));
      if (!existsSync(destination)) copyFileSync(new URL(`${p.slug}.jpg`, assetDir), destination, constants.COPYFILE_EXCL);
      const result = insert.run(category.id, p.name, p.model, p.slug, p.description, JSON.stringify(p.specifications), p.price);
      image.run(result.lastInsertRowid, `/uploads/machines/${filename}`);
      console.log(`Added ${p.model} at NPR ${p.price / 100}.`);
    }
  });
  mkdirSync(uploadDir, { recursive: true });
  importProducts();
} finally {
  db.close();
}
