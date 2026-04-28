import { Router, type IRouter } from "express";
import { and, eq, desc, inArray, sql, asc } from "drizzle-orm";
import {
  db,
  booksTable,
  ordersTable,
  orderItemsTable,
  usersTable,
} from "@workspace/db";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

router.use("/admin", requireAdmin);

router.get("/admin/books", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(booksTable)
    .orderBy(desc(booksTable.createdAt));
  res.json(rows);
});

function parseBookBody(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const author = typeof b.author === "string" ? b.author.trim() : "";
  const description = typeof b.description === "string" ? b.description : "";
  const priceCents =
    typeof b.priceCents === "number" ? Math.floor(b.priceCents) : NaN;
  const coverUrl = typeof b.coverUrl === "string" ? b.coverUrl.trim() : "";
  const genre = typeof b.genre === "string" ? b.genre.trim() : "";
  const stock = typeof b.stock === "number" ? Math.floor(b.stock) : NaN;
  const featured = typeof b.featured === "boolean" ? b.featured : false;
  const rating =
    typeof b.rating === "number"
      ? b.rating
      : b.rating === null
        ? null
        : undefined;
  const publishedYear =
    typeof b.publishedYear === "number"
      ? Math.floor(b.publishedYear)
      : b.publishedYear === null
        ? null
        : undefined;
  if (
    !title ||
    !author ||
    !coverUrl ||
    !genre ||
    !Number.isFinite(priceCents) ||
    priceCents < 0 ||
    !Number.isFinite(stock) ||
    stock < 0
  ) {
    return null;
  }
  return {
    title,
    author,
    description,
    priceCents,
    coverUrl,
    genre,
    stock,
    featured,
    rating,
    publishedYear,
  };
}

router.post("/admin/books", async (req, res): Promise<void> => {
  const data = parseBookBody(req.body);
  if (!data) {
    res.status(400).json({ error: "Invalid book payload" });
    return;
  }
  const [created] = await db.insert(booksTable).values(data).returning();
  res.status(201).json(created);
});

router.patch("/admin/books/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const data = parseBookBody(req.body);
  if (!data) {
    res.status(400).json({ error: "Invalid book payload" });
    return;
  }
  const [updated] = await db
    .update(booksTable)
    .set(data)
    .where(eq(booksTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(updated);
});

router.delete("/admin/books/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  await db.delete(booksTable).where(eq(booksTable.id, id));
  res.status(204).send();
});

async function listOrdersWithItems(statusFilter?: string) {
  const orders = statusFilter
    ? await db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.status, statusFilter))
        .orderBy(desc(ordersTable.createdAt))
    : await db
        .select()
        .from(ordersTable)
        .orderBy(desc(ordersTable.createdAt));
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(inArray(orderItemsTable.orderId, orderIds));
  const userIds = Array.from(new Set(orders.map((o) => o.userId)));
  const users = await db
    .select()
    .from(usersTable)
    .where(inArray(usersTable.id, userIds));
  const userById = new Map(users.map((u) => [u.id, u]));
  const byOrder = new Map<string, typeof items>();
  for (const it of items) {
    const arr = byOrder.get(it.orderId) ?? [];
    arr.push(it);
    byOrder.set(it.orderId, arr);
  }
  return orders.map((order) => {
    const its = byOrder.get(order.id) ?? [];
    const u = userById.get(order.userId);
    return {
      id: order.id,
      userId: order.userId,
      userEmail: u?.email ?? null,
      userName: u?.name ?? null,
      status: order.status,
      totalCents: order.totalCents,
      itemCount: its.reduce((s, i) => s + i.quantity, 0),
      shippingName: order.shippingName,
      shippingAddress: order.shippingAddress,
      shippingCity: order.shippingCity,
      shippingZip: order.shippingZip,
      createdAt: order.createdAt,
      items: its.map((i) => ({
        bookId: i.bookId,
        title: i.title,
        author: i.author,
        coverUrl: i.coverUrl,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        lineTotalCents: i.unitPriceCents * i.quantity,
      })),
    };
  });
}

router.get("/admin/orders", async (req, res): Promise<void> => {
  const statusRaw =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const orders = await listOrdersWithItems(statusRaw);
  res.json(orders);
});

router.patch(
  "/admin/orders/:id/status",
  async (req, res): Promise<void> => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      res.status(400).json({ error: "Missing id" });
      return;
    }
    const status =
      typeof req.body?.status === "string" ? req.body.status : undefined;
    const allowed = ["pending", "paid", "shipped", "delivered", "cancelled"];
    if (!status || !allowed.includes(status)) {
      res.status(400).json({ error: "Invalid status" });
      return;
    }
    const [updated] = await db
      .update(ordersTable)
      .set({ status })
      .where(eq(ordersTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    const items = await db
      .select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, updated.id));
    const [u] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, updated.userId));
    res.json({
      id: updated.id,
      userId: updated.userId,
      userEmail: u?.email ?? null,
      userName: u?.name ?? null,
      status: updated.status,
      totalCents: updated.totalCents,
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      shippingName: updated.shippingName,
      shippingAddress: updated.shippingAddress,
      shippingCity: updated.shippingCity,
      shippingZip: updated.shippingZip,
      createdAt: updated.createdAt,
      items: items.map((i) => ({
        bookId: i.bookId,
        title: i.title,
        author: i.author,
        coverUrl: i.coverUrl,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        lineTotalCents: i.unitPriceCents * i.quantity,
      })),
    });
  },
);

router.get("/admin/dashboard", async (_req, res): Promise<void> => {
  const allBooks = await db.select().from(booksTable);
  const allOrders = await db
    .select()
    .from(ordersTable)
    .orderBy(desc(ordersTable.createdAt));
  const allUsers = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "customer"));

  const totalBooks = allBooks.length;
  const totalOrders = allOrders.length;
  const totalCustomers = allUsers.length;
  const revenueCents = allOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.totalCents, 0);

  const lowStock = [...allBooks]
    .filter((b) => b.stock <= 5)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 6);

  const statusCounts = new Map<string, number>();
  for (const o of allOrders) {
    statusCounts.set(o.status, (statusCounts.get(o.status) ?? 0) + 1);
  }
  const ordersByStatus = ["pending", "paid", "shipped", "delivered", "cancelled"]
    .map((status) => ({ status, count: statusCounts.get(status) ?? 0 }));

  const recentOrdersRaw = allOrders.slice(0, 5);
  const recentOrderIds = recentOrdersRaw.map((o) => o.id);
  const recentItems = recentOrderIds.length
    ? await db
        .select()
        .from(orderItemsTable)
        .where(inArray(orderItemsTable.orderId, recentOrderIds))
    : [];
  const recentUserIds = Array.from(
    new Set(recentOrdersRaw.map((o) => o.userId)),
  );
  const recentUsers = recentUserIds.length
    ? await db.select().from(usersTable).where(inArray(usersTable.id, recentUserIds))
    : [];
  const userById = new Map(recentUsers.map((u) => [u.id, u]));
  const itemsByOrder = new Map<string, typeof recentItems>();
  for (const it of recentItems) {
    const arr = itemsByOrder.get(it.orderId) ?? [];
    arr.push(it);
    itemsByOrder.set(it.orderId, arr);
  }
  const recentOrders = recentOrdersRaw.map((order) => {
    const its = itemsByOrder.get(order.id) ?? [];
    const u = userById.get(order.userId);
    return {
      id: order.id,
      userId: order.userId,
      userEmail: u?.email ?? null,
      userName: u?.name ?? null,
      status: order.status,
      totalCents: order.totalCents,
      itemCount: its.reduce((s, i) => s + i.quantity, 0),
      shippingName: order.shippingName,
      shippingAddress: order.shippingAddress,
      shippingCity: order.shippingCity,
      shippingZip: order.shippingZip,
      createdAt: order.createdAt,
      items: its.map((i) => ({
        bookId: i.bookId,
        title: i.title,
        author: i.author,
        coverUrl: i.coverUrl,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        lineTotalCents: i.unitPriceCents * i.quantity,
      })),
    };
  });

  // Top books by quantity sold
  const topRows = await db
    .select({
      bookId: orderItemsTable.bookId,
      qty: sql<number>`coalesce(sum(${orderItemsTable.quantity}), 0)`,
    })
    .from(orderItemsTable)
    .groupBy(orderItemsTable.bookId)
    .orderBy(desc(sql`coalesce(sum(${orderItemsTable.quantity}), 0)`))
    .limit(5);
  const byId = new Map(allBooks.map((b) => [b.id, b]));
  const topBooks = topRows
    .map((r) => byId.get(r.bookId))
    .filter((b): b is (typeof allBooks)[number] => Boolean(b));
  if (topBooks.length === 0) {
    topBooks.push(...allBooks.slice(0, 5));
  }

  res.json({
    totalBooks,
    totalOrders,
    totalCustomers,
    revenueCents,
    lowStock,
    ordersByStatus,
    recentOrders,
    topBooks,
  });
});

export default router;
