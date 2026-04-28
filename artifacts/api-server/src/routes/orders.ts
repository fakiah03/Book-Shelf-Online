import { Router, type IRouter } from "express";
import { and, eq, desc, inArray, sql } from "drizzle-orm";
import {
  db,
  booksTable,
  cartItemsTable,
  ordersTable,
  orderItemsTable,
} from "@workspace/db";
import { requireUser } from "../lib/auth";

const router: IRouter = Router();

async function buildOrder(orderId: string) {
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, orderId));
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, orderId));
  return {
    id: order.id,
    userId: order.userId,
    status: order.status,
    totalCents: order.totalCents,
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
    shippingName: order.shippingName,
    shippingAddress: order.shippingAddress,
    shippingCity: order.shippingCity,
    shippingZip: order.shippingZip,
    createdAt: order.createdAt,
    items: items.map((i) => ({
      bookId: i.bookId,
      title: i.title,
      author: i.author,
      coverUrl: i.coverUrl,
      quantity: i.quantity,
      unitPriceCents: i.unitPriceCents,
      lineTotalCents: i.unitPriceCents * i.quantity,
    })),
  };
}

router.get("/orders", requireUser, async (req, res): Promise<void> => {
  const userId = req.authedUser!.id;
  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, userId))
    .orderBy(desc(ordersTable.createdAt));
  if (orders.length === 0) {
    res.json([]);
    return;
  }
  const orderIds = orders.map((o) => o.id);
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(inArray(orderItemsTable.orderId, orderIds));
  const byOrder = new Map<string, typeof items>();
  for (const it of items) {
    const arr = byOrder.get(it.orderId) ?? [];
    arr.push(it);
    byOrder.set(it.orderId, arr);
  }
  res.json(
    orders.map((order) => {
      const its = byOrder.get(order.id) ?? [];
      return {
        id: order.id,
        userId: order.userId,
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
    }),
  );
});

router.get("/orders/:id", requireUser, async (req, res): Promise<void> => {
  const userId = req.authedUser!.id;
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const order = await buildOrder(id);
  if (!order || order.userId !== userId) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(order);
});

router.post("/orders", requireUser, async (req, res): Promise<void> => {
  const userId = req.authedUser!.id;
  const body = req.body ?? {};
  const shippingName =
    typeof body.shippingName === "string" ? body.shippingName.trim() : "";
  const shippingAddress =
    typeof body.shippingAddress === "string" ? body.shippingAddress.trim() : "";
  const shippingCity =
    typeof body.shippingCity === "string" ? body.shippingCity.trim() : "";
  const shippingZip =
    typeof body.shippingZip === "string" ? body.shippingZip.trim() : "";

  if (!shippingName || !shippingAddress || !shippingCity || !shippingZip) {
    res.status(400).json({ error: "Missing shipping details" });
    return;
  }

  const cartRows = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId));

  if (cartRows.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  const ids = cartRows.map((r) => r.bookId);
  const books = await db
    .select()
    .from(booksTable)
    .where(inArray(booksTable.id, ids));
  const byId = new Map(books.map((b) => [b.id, b]));

  let total = 0;
  const orderItemsToInsert: Array<{
    bookId: string;
    title: string;
    author: string;
    coverUrl: string;
    unitPriceCents: number;
    quantity: number;
  }> = [];

  for (const row of cartRows) {
    const b = byId.get(row.bookId);
    if (!b) continue;
    total += b.priceCents * row.quantity;
    orderItemsToInsert.push({
      bookId: b.id,
      title: b.title,
      author: b.author,
      coverUrl: b.coverUrl,
      unitPriceCents: b.priceCents,
      quantity: row.quantity,
    });
  }

  const [order] = await db
    .insert(ordersTable)
    .values({
      userId,
      status: "paid",
      totalCents: total,
      shippingName,
      shippingAddress,
      shippingCity,
      shippingZip,
    })
    .returning();

  await db.insert(orderItemsTable).values(
    orderItemsToInsert.map((it) => ({
      orderId: order.id,
      ...it,
    })),
  );

  // Decrement stock
  for (const it of orderItemsToInsert) {
    await db
      .update(booksTable)
      .set({
        stock: sql`GREATEST(0, ${booksTable.stock} - ${it.quantity})`,
      })
      .where(eq(booksTable.id, it.bookId));
  }

  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));

  const built = await buildOrder(order.id);
  res.status(201).json(built);
});

export default router;
