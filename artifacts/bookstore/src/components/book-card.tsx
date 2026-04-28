import { Link } from "wouter";
import { Book } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/format";
import { motion } from "framer-motion";
import { Star } from "lucide-react";

interface BookCardProps {
  book: Book;
  index?: number;
}

export function BookCard({ book, index = 0 }: BookCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group flex flex-col gap-3"
    >
      <Link href={`/books/${book.id}`} className="block overflow-hidden rounded-md bg-muted aspect-[2/3] relative">
        <img
          src={book.coverUrl}
          alt={`Cover of ${book.title}`}
          className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
        />
        {book.featured && (
          <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded shadow-md">
            Staff Pick
          </div>
        )}
      </Link>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-start gap-2">
          <Link href={`/books/${book.id}`} className="font-serif font-medium line-clamp-1 group-hover:text-primary transition-colors">
            {book.title}
          </Link>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-1">{book.author}</p>
        <div className="flex items-center justify-between mt-1">
          <p className="font-medium">{formatCurrency(book.priceCents)}</p>
          {book.rating && (
            <div className="flex items-center text-xs text-amber-500">
              <Star className="h-3 w-3 fill-current" />
              <span className="ml-1 font-medium">{book.rating.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
