import { useGetBook, getGetBookQueryKey, useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingCart, Star, Check } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { useAppAuth } from "@/hooks/use-app-auth";

export default function BookDetail() {
  const { id } = useParams();
  const { isSignedIn, role } = useAppAuth();
  
  const { data: book, isLoading } = useGetBook(id!, {
    query: {
      enabled: !!id,
      queryKey: getGetBookQueryKey(id!),
    }
  });

  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const addCartItem = useAddCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        setIsAdding(false);
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
      },
      onError: () => {
        setIsAdding(false);
      }
    }
  });

  const handleAddToCart = () => {
    if (!book) return;
    setIsAdding(true);
    addCartItem.mutate({ data: { bookId: book.id, quantity: 1 } });
  };

  if (isLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="container px-4 py-16 text-center">
        <h2 className="text-2xl font-serif mb-4">Book not found</h2>
        <Button asChild>
          <Link href="/shop">Return to Shop</Link>
        </Button>
      </div>
    );
  }

  const isCustomer = role === "customer" || !isSignedIn;

  return (
    <div className="container px-4 md:px-6 py-8 md:py-12">
      <Button variant="ghost" className="mb-8" asChild>
        <Link href="/shop">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop
        </Link>
      </Button>

      <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="relative"
        >
          <div className="aspect-[2/3] max-w-md mx-auto rounded-lg overflow-hidden shadow-xl">
            <img 
              src={book.coverUrl} 
              alt={`Cover of ${book.title}`} 
              className="w-full h-full object-cover"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col"
        >
          {book.featured && (
            <div className="inline-block bg-primary/10 text-primary font-medium px-3 py-1 rounded-full text-sm mb-4 w-max">
              Staff Pick
            </div>
          )}
          
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-2 leading-tight">
            {book.title}
          </h1>
          <p className="text-xl text-muted-foreground mb-6">by {book.author}</p>
          
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border/50">
            <div className="text-3xl font-serif font-bold text-foreground">
              {formatCurrency(book.priceCents)}
            </div>
            
            {book.rating && (
              <div className="flex items-center gap-1 text-amber-500 bg-amber-500/10 px-3 py-1 rounded-full">
                <Star className="h-4 w-4 fill-current" />
                <span className="font-medium text-sm">{book.rating.toFixed(1)}</span>
              </div>
            )}
          </div>
          
          <div className="prose prose-stone dark:prose-invert max-w-none mb-10 text-foreground/80">
            <p className="whitespace-pre-line leading-relaxed">{book.description}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mb-10 text-sm text-muted-foreground">
            <div>
              <span className="block font-medium text-foreground mb-1">Genre</span>
              {book.genre}
            </div>
            {book.publishedYear && (
              <div>
                <span className="block font-medium text-foreground mb-1">Published</span>
                {book.publishedYear}
              </div>
            )}
          </div>
          
          {isCustomer && (
            <div className="mt-auto pt-6 border-t border-border/50">
              <div className="flex items-center justify-between mb-4">
                <span className={`text-sm font-medium ${book.stock > 0 ? 'text-green-600' : 'text-destructive'}`}>
                  {book.stock > 0 ? `${book.stock} in stock` : 'Out of stock'}
                </span>
              </div>
              
              {!isSignedIn ? (
                <Button size="lg" className="w-full text-lg h-14" asChild>
                  <Link href="/sign-in">Sign in to Purchase</Link>
                </Button>
              ) : (
                <Button 
                  size="lg" 
                  className={`w-full text-lg h-14 ${added ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
                  disabled={book.stock <= 0 || isAdding || added}
                  onClick={handleAddToCart}
                >
                  {added ? (
                    <><Check className="mr-2 h-5 w-5" /> Added to Cart</>
                  ) : isAdding ? (
                    <><div className="animate-spin mr-2 h-5 w-5 border-2 border-current border-t-transparent rounded-full" /> Adding...</>
                  ) : (
                    <><ShoppingCart className="mr-2 h-5 w-5" /> Add to Cart</>
                  )}
                </Button>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
