import { Router, type IRouter } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { db, booksTable, cartItemsTable } from "@workspace/db";
import { requireUser } from "../lib/auth";

const router: IRouter = Router();

async function buildCart(userId: string) {
  const rows = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId));

  if (rows.length === 0) {
    return { items: [], subtotalCents: 0, itemCount: 0 };
  }

  const ids = rows.map((r) => r.bookId);
  const books = await db
    .select()
    .from(booksTable)
    .where(inArray(booksTable.id, ids));
  const byId = new Map(books.map((b) => [b.id, b]));

  const items = rows
    .map((r) => {
      const book = byId.get(r.bookId);
      if (!book) return null;
      return {
        bookId: r.bookId,
        quantity: r.quantity,
        lineTotalCents: book.priceCents * r.quantity,
        book,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotalCents = items.reduce((sum, i) => sum + i.lineTotalCents, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return { items, subtotalCents, itemCount };
}

router.get("/cart", requireUser, async (req, res): Promise<void> => {
  const userId = req.authedUser!.id;
  const cart = await buildCart(userId);
  res.json(cart);
});

router.delete("/cart", requireUser, async (req, res): Promise<void> => {
  const userId = req.authedUser!.id;
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));
  res.status(204).send();
});

router.post("/cart/items", requireUser, async (req, res): Promise<void> => {
  const userId = req.authedUser!.id;
  const bookId =
    typeof req.body?.bookId === "string" ? req.body.bookId : undefined;
  const qtyRaw = req.body?.quantity;
  const quantity =
    typeof qtyRaw === "number" && qtyRaw > 0 ? Math.floor(qtyRaw) : 1;
  if (!bookId) {
    res.status(400).json({ error: "Missing bookId" });
    return;
  }

  const [book] = await db
    .select()
    .from(booksTable)
    .where(eq(booksTable.id, bookId));
  if (!book) {
    res.status(404).json({ error: "Book not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(cartItemsTable)
    .where(
      and(eq(cartItemsTable.userId, userId), eq(cartItemsTable.bookId, bookId)),
    );

  if (existing) {
    await db
      .update(cartItemsTable)
      .set({ quantity: existing.quantity + quantity })
      .where(
        and(
          eq(cartItemsTable.userId, userId),
          eq(cartItemsTable.bookId, bookId),
        ),
      );
  } else {
    await db.insert(cartItemsTable).values({ userId, bookId, quantity });
  }

  const cart = await buildCart(userId);
  res.json(cart);
});

router.patch(
  "/cart/items/:bookId",
  requireUser,
  async (req, res): Promise<void> => {
    const userId = req.authedUser!.id;
    const bookId = Array.isArray(req.params.bookId)
      ? req.params.bookId[0]
      : req.params.bookId;
    if (!bookId) {
      res.status(400).json({ error: "Missing bookId" });
      return;
    }
    const qtyRaw = req.body?.quantity;
    if (typeof qtyRaw !== "number" || qtyRaw < 0) {
      res.status(400).json({ error: "Invalid quantity" });
      return;
    }
    const quantity = Math.floor(qtyRaw);

    if (quantity === 0) {
      await db
        .delete(cartItemsTable)
        .where(
          and(
            eq(cartItemsTable.userId, userId),
            eq(cartItemsTable.bookId, bookId),
          ),
        );
    } else {
      const [existing] = await db
        .select()
        .from(cartItemsTable)
        .where(
          and(
            eq(cartItemsTable.userId, userId),
            eq(cartItemsTable.bookId, bookId),
          ),
        );
      if (existing) {
        await db
          .update(cartItemsTable)
          .set({ quantity })
          .where(
            and(
              eq(cartItemsTable.userId, userId),
              eq(cartItemsTable.bookId, bookId),
            ),
          );
      } else {
        await db.insert(cartItemsTable).values({ userId, bookId, quantity });
      }
    }

    const cart = await buildCart(userId);
    res.json(cart);
  },
);

router.delete(
  "/cart/items/:bookId",
  requireUser,
  async (req, res): Promise<void> => {
    const userId = req.authedUser!.id;
    const bookId = Array.isArray(req.params.bookId)
      ? req.params.bookId[0]
      : req.params.bookId;
    if (!bookId) {
      res.status(400).json({ error: "Missing bookId" });
      return;
    }
    await db
      .delete(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.userId, userId),
          eq(cartItemsTable.bookId, bookId),
        ),
      );
    const cart = await buildCart(userId);
    res.json(cart);
  },
);

export default router;
