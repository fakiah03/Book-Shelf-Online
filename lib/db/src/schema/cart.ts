import {
  pgTable,
  text,
  integer,
  timestamp,
  uuid,
  primaryKey,
} from "drizzle-orm/pg-core";
import { booksTable } from "./books";
import { usersTable } from "./users";

export const cartItemsTable = pgTable(
  "cart_items",
  {
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => booksTable.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [primaryKey({ columns: [table.userId, table.bookId] })],
);

export type CartItemRow = typeof cartItemsTable.$inferSelect;
