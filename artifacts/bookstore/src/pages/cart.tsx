import { useGetCart, getGetCartQueryKey, useUpdateCartItem, useRemoveCartItem, useClearCart } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

export default function Cart() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: cart, isLoading } = useGetCart({
    query: {
      queryKey: getGetCartQueryKey(),
    }
  });

  const updateItem = useUpdateCartItem({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() })
    }
  });

  const removeItem = useRemoveCartItem({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() })
    }
  });

  const clearCart = useClearCart({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() })
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container px-4 py-16 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
          <ShoppingBag className="h-10 w-10 text-muted-foreground" />
        </div>
        <h1 className="text-3xl font-serif font-bold mb-4">Your cart is empty</h1>
        <p className="text-muted-foreground mb-8 text-center max-w-md">
          Looks like you haven't added any books to your cart yet. Discover your next favorite story in our shop.
        </p>
        <Button size="lg" asChild>
          <Link href="/shop">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container px-4 py-12 max-w-5xl mx-auto">
      <h1 className="text-4xl font-serif font-bold mb-8">Your Cart</h1>
      
      <div className="grid lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <AnimatePresence>
            {cart.items.map((item) => (
              <motion.div 
                key={item.bookId}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col sm:flex-row gap-4 p-4 bg-card border border-border/50 rounded-lg shadow-sm"
              >
                <Link href={`/books/${item.bookId}`} className="shrink-0 w-24 sm:w-32 aspect-[2/3] rounded bg-muted overflow-hidden">
                  <img 
                    src={item.book.coverUrl} 
                    alt={item.book.title} 
                    className="w-full h-full object-cover"
                  />
                </Link>
                
                <div className="flex flex-col flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <Link href={`/books/${item.bookId}`} className="text-lg font-serif font-bold hover:text-primary transition-colors">
                        {item.book.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">{item.book.author}</p>
                    </div>
                    <p className="font-bold">{formatCurrency(item.lineTotalCents)}</p>
                  </div>
                  
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-3 bg-muted/50 rounded-full border border-border/50 p-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-full" 
                        disabled={item.quantity <= 1 || updateItem.isPending}
                        onClick={() => updateItem.mutate({ bookId: item.bookId, data: { quantity: item.quantity - 1 }})}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-4 text-center font-medium text-sm">{item.quantity}</span>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-full" 
                        disabled={item.quantity >= item.book.stock || updateItem.isPending}
                        onClick={() => updateItem.mutate({ bookId: item.bookId, data: { quantity: item.quantity + 1 }})}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => removeItem.mutate({ bookId: item.bookId })}
                      disabled={removeItem.isPending}
                    >
                      <Trash2 className="h-4 w-4 mr-2" /> Remove
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          <div className="flex justify-between items-center pt-4">
            <Button variant="outline" asChild>
              <Link href="/shop">Continue Shopping</Link>
            </Button>
            <Button 
              variant="ghost" 
              className="text-muted-foreground hover:text-destructive"
              onClick={() => clearCart.mutate()}
              disabled={clearCart.isPending}
            >
              Clear Cart
            </Button>
          </div>
        </div>
        
        <div>
          <div className="bg-card border border-border/50 rounded-lg p-6 shadow-sm sticky top-24">
            <h2 className="text-xl font-serif font-bold mb-6">Order Summary</h2>
            
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal ({cart.itemCount} items)</span>
                <span>{formatCurrency(cart.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Taxes</span>
                <span>Calculated at checkout</span>
              </div>
            </div>
            
            <div className="border-t border-border pt-4 mb-8">
              <div className="flex justify-between font-bold text-lg">
                <span>Estimated Total</span>
                <span>{formatCurrency(cart.subtotalCents)}</span>
              </div>
            </div>
            
            <Button 
              size="lg" 
              className="w-full h-14 text-lg" 
              onClick={() => setLocation("/checkout")}
            >
              Proceed to Checkout <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
