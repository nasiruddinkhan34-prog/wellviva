import db from "../config/db.js";

function slugify(text = "") {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// PUBLIC: GET /api/products
export async function listProducts(req, res) {
  try {
    const { category, featured, search, page = 1, limit = 20 } = req.query;
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const where = ["p.status = 'active'"];
    const params = [];

    if (category) {
      where.push("(c.slug = ? OR p.category_id = ?)");
      params.push(category, Number(category) || 0);
    }
    if (featured === "1" || featured === "true") {
      where.push("p.is_featured = 1");
    }
    if (search) {
      where.push("(p.title LIKE ? OR p.sku LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereSql = `WHERE ${where.join(" AND ")}`;

    const [rows] = await db.query(
      `SELECT
         p.id, p.title, p.slug, p.sku, p.short_description,
         p.mrp, p.selling_price, p.bv_points, p.stock, p.is_featured,
         c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
         (
           SELECT pi.image_url
           FROM product_images pi
           WHERE pi.product_id = p.id
           ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC
           LIMIT 1
         ) AS primary_image
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY p.is_featured DESC, p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}`,
      params
    );

    return res.json({
      success: true,
      data: rows,
      pagination: {
        page: Number(page) || 1,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    });
  } catch (err) {
    console.error("listProducts error:", err);
    return res.status(500).json({ success: false, message: "Failed to load products" });
  }
}

// PUBLIC: GET /api/products/:slug
export async function getProductBySlug(req, res) {
  try {
    const [products] = await db.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.status = 'active'
       LIMIT 1`,
      [req.params.slug]
    );

    if (!products.length) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const product = products[0];
    const [images] = await db.query(
      `SELECT id, image_url, alt_text, is_primary, sort_order
       FROM product_images
       WHERE product_id = ?
       ORDER BY is_primary DESC, sort_order ASC, id ASC`,
      [product.id]
    );

    return res.json({ success: true, data: { ...product, images } });
  } catch (err) {
    console.error("getProductBySlug error:", err);
    return res.status(500).json({ success: false, message: "Failed to load product" });
  }
}

// SUPER ADMIN: GET /api/super-admin/products
export async function adminListProducts(req, res) {
  try {
    const { status, search } = req.query;
    const where = [];
    const params = [];

    if (status) {
      where.push("p.status = ?");
      params.push(status);
    }
    if (search) {
      where.push("(p.title LIKE ? OR p.sku LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [rows] = await db.query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY p.updated_at DESC`,
      params
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error("adminListProducts error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
}

// SUPER ADMIN: POST /api/super-admin/products
export async function createProduct(req, res) {
  const conn = await db.getConnection();
  try {
    const {
      category_id = null,
      title,
      slug,
      sku = null,
      short_description = null,
      description = null,
      mrp,
      selling_price,
      bv_points = 0,
      stock = 0,
      is_featured = 0,
      status = "draft",
      images = [],
    } = req.body;

    if (!title || mrp == null || selling_price == null) {
      return res.status(400).json({
        success: false,
        message: "title, mrp, and selling_price are required",
      });
    }

    const finalSlug = slugify(slug || title);

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO products
        (category_id, title, slug, sku, short_description, description, mrp, selling_price, bv_points, stock, is_featured, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        category_id,
        title.trim(),
        finalSlug,
        sku,
        short_description,
        description,
        Number(mrp),
        Number(selling_price),
        Number(bv_points) || 0,
        Number(stock) || 0,
        is_featured ? 1 : 0,
        status,
        req.user?.id || null,
      ]
    );

    const productId = result.insertId;

    if (Array.isArray(images) && images.length > 0) {
      const values = images.map((img, idx) => [
        productId,
        img.image_url,
        img.alt_text || title.trim(),
        img.is_primary ? 1 : idx === 0 ? 1 : 0,
        img.sort_order ?? idx,
      ]);

      await conn.query(
        `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
         VALUES ?`,
        [values]
      );
    }

    await conn.commit();
    return res.status(201).json({ success: true, id: productId, slug: finalSlug });
  } catch (err) {
    await conn.rollback();
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "Product slug or SKU already exists" });
    }
    console.error("createProduct error:", err);
    return res.status(500).json({ success: false, message: "Failed to create product" });
  } finally {
    conn.release();
  }
}

// SUPER ADMIN: PATCH /api/super-admin/products/:id
export async function updateProduct(req, res) {
  try {
    const allowedFields = [
      "category_id",
      "title",
      "slug",
      "sku",
      "short_description",
      "description",
      "mrp",
      "selling_price",
      "bv_points",
      "stock",
      "is_featured",
      "status",
    ];

    const updates = [];
    const params = [];

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        let value = req.body[field];
        if (field === "slug" && value) value = slugify(value);
        if (field === "is_featured") value = value ? 1 : 0;
        updates.push(`${field} = ?`);
        params.push(value);
      }
    }

    if (!updates.length) {
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    params.push(req.params.id);
    const [result] = await db.query(
      `UPDATE products SET ${updates.join(", ")} WHERE id = ?`,
      params
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    return res.json({ success: true, message: "Product updated" });
  } catch (err) {
    console.error("updateProduct error:", err);
    return res.status(500).json({ success: false, message: "Failed to update product" });
  }
}

// SUPER ADMIN: PATCH /api/super-admin/products/bulk-pricing
export async function bulkUpdatePricing(req, res) {
  const conn = await db.getConnection();
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ success: false, message: "items array is required" });
    }

    await conn.beginTransaction();
    for (const item of items) {
      await conn.query(
        `UPDATE products
         SET
           mrp = COALESCE(?, mrp),
           selling_price = COALESCE(?, selling_price),
           bv_points = COALESCE(?, bv_points),
           stock = COALESCE(?, stock)
         WHERE id = ?`,
        [
          item.mrp ?? null,
          item.selling_price ?? null,
          item.bv_points ?? null,
          item.stock ?? null,
          item.id,
        ]
      );
    }
    await conn.commit();

    return res.json({ success: true, updated: items.length });
  } catch (err) {
    await conn.rollback();
    console.error("bulkUpdatePricing error:", err);
    return res.status(500).json({ success: false, message: "Bulk update failed" });
  } finally {
    conn.release();
  }
}

// SUPER ADMIN: DELETE /api/super-admin/products/:id
export async function archiveProduct(req, res) {
  try {
    const [result] = await db.query(
      `UPDATE products SET status = 'archived' WHERE id = ?`,
      [req.params.id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    return res.json({ success: true, message: "Product archived" });
  } catch (err) {
    console.error("archiveProduct error:", err);
    return res.status(500).json({ success: false, message: "Failed to archive product" });
  }
}