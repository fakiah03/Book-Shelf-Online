import { Router, type IRouter } from "express";
import { and, eq, ilike, or, desc, sql } from "drizzle-orm";
import { db, booksTable, orderItemsTable } from "@workspace/db";

const router: IRouter = Router();

function paramStr(v: unknown): string | undefined {
  if (typeof v === "string" && v.length > 0) return v;
  return undefined;
}

router.get("/books", async (req, res): Promise<void> => {
  const search = paramStr(req.query.search);
  const genre = paramStr(req.query.genre);
  const featuredRaw = paramStr(req.query.featured);
  const featured =
    featuredRaw === "true" ? true : featuredRaw === "false" ? false : undefined;

  const conditions = [];
  if (search) {
    const like = `%${search}%`;
    conditions.push(
      or(ilike(booksTable.title, like), ilike(booksTable.author, like)),
    );
  }
  if (genre) {
    conditions.push(eq(booksTable.genre, genre));
  }
  if (typeof featured === "boolean") {
    conditions.push(eq(booksTable.featured, featured));
  }

  const rows = await db
    .select()
    .from(booksTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(booksTable.featured), desc(booksTable.createdAt));

  res.json(rows);
});

router.get("/books/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const [book] = await db
    .select()
    .from(booksTable)
    .where(eq(booksTable.id, id));
  if (!book) {
    res.status(404).json({ error: "Book not found" });
    return;
  }
  res.json(book);
});

router.get("/storefront/summary", async (_req, res): Promise<void> => {
  const allBooks = await db.select().from(booksTable);
  const totalBooks = allBooks.length;
  const totalAuthors = new Set(allBooks.map((b) => b.author)).size;

  const genreMap = new Map<string, number>();
  for (const b of allBooks) {
    genreMap.set(b.genre, (genreMap.get(b.genre) ?? 0) + 1);
  }
  const genres = Array.from(genreMap.entries())
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count);

  const featured = allBooks.filter((b) => b.featured).slice(0, 6);
  const newArrivals = [...allBooks]
    .sort((a, b) => +b.createdAt - +a.createdAt)
    .slice(0, 6);

  // Bestsellers — by total quantity ordered, fall back to recent if no orders.
  const bestsellerRows = await db
    .select({
      bookId: orderItemsTable.bookId,
      totalQty: sql<number>`coalesce(sum(${orderItemsTable.quantity}), 0)`,
    })
    .from(orderItemsTable)
    .groupBy(orderItemsTable.bookId)
    .orderBy(desc(sql`coalesce(sum(${orderItemsTable.quantity}), 0)`))
    .limit(6);

  const byId = new Map(allBooks.map((b) => [b.id, b]));
  const bestsellers = bestsellerRows
    .map((r) => byId.get(r.bookId))
    .filter((b): b is (typeof allBooks)[number] => Boolean(b));

  if (bestsellers.length < 6) {
    const have = new Set(bestsellers.map((b) => b.id));
    for (const b of newArrivals) {
      if (bestsellers.length >= 6) break;
      if (!have.has(b.id)) {
        bestsellers.push(b);
        have.add(b.id);
      }
    }
  }

  res.json({
    totalBooks,
    totalAuthors,
    genres,
    featured,
    newArrivals,
    bestsellers,
  });
});

export default router;
