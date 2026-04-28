import { useGetCart, getGetCartQueryKey, useCheckout } from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState } from "react";

const checkoutSchema = z.object({
  shippingName: z.string().min(1, "Name is required"),
  shippingAddress: z.string().min(1, "Address is required"),
  shippingCity: z.string().min(1, "City is required"),
  shippingZip: z.string().min(1, "ZIP/Postal Code is required"),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

export default function Checkout() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [orderId, setOrderId] = useState<string | null>(null);

  const { data: cart, isLoading: isCartLoading } = useGetCart({
    query: {
      queryKey: getGetCartQueryKey(),
    }
  });

  const checkoutMutation = useCheckout({
    mutation: {
      onSuccess: (order) => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        setOrderId(order.id);
      }
    }
  });

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      shippingName: "",
      shippingAddress: "",
      shippingCity: "",
      shippingZip: "",
    },
  });

  const onSubmit = (values: CheckoutValues) => {
    checkoutMutation.mutate({ data: values });
  };

  if (isCartLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (orderId) {
    return (
      <div className="container px-4 py-20 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-serif font-bold mb-4">Order Confirmed</h1>
        <p className="text-xl text-muted-foreground mb-8 max-w-md">
          Thank you for your purchase. Your order #{orderId.substring(0, 8)} is being processed.
        </p>
        <div className="flex gap-4">
          <Button variant="outline" asChild>
            <Link href="/shop">Continue Shopping</Link>
          </Button>
          <Button asChild>
            <Link href={`/orders/${orderId}`}>View Order Details</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container px-4 py-16 text-center">
        <h2 className="text-2xl font-serif mb-4">Your cart is empty</h2>
        <Button asChild>
          <Link href="/shop">Return to Shop</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container px-4 py-12 max-w-6xl mx-auto">
      <Button variant="ghost" className="mb-8" asChild>
        <Link href="/cart">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Cart
        </Link>
      </Button>

      <h1 className="text-4xl font-serif font-bold mb-8">Checkout</h1>
      
      <div className="grid lg:grid-cols-2 gap-12 lg:gap-24">
        <div>
          <h2 className="text-2xl font-serif font-bold mb-6">Shipping Information</h2>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="shippingName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Jane Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="shippingAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Input placeholder="123 Storybook Ln" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="shippingCity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input placeholder="Fictionville" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="shippingZip"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ZIP / Postal Code</FormLabel>
                      <FormControl>
                        <Input placeholder="12345" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <Button 
                type="submit" 
                size="lg" 
                className="w-full h-14 text-lg mt-8"
                disabled={checkoutMutation.isPending}
              >
                {checkoutMutation.isPending ? (
                  <><div className="animate-spin mr-2 h-5 w-5 border-2 border-current border-t-transparent rounded-full" /> Processing...</>
                ) : (
                  `Pay ${formatCurrency(cart.subtotalCents)}`
                )}
              </Button>
            </form>
          </Form>
        </div>

        <div className="bg-card border border-border/50 rounded-lg p-6 md:p-8 shadow-sm h-fit">
          <h2 className="text-xl font-serif font-bold mb-6">Order Summary</h2>
          
          <div className="flex flex-col gap-4 mb-6 max-h-[300px] overflow-y-auto pr-2">
            {cart.items.map((item) => (
              <div key={item.bookId} className="flex gap-4">
                <div className="w-16 aspect-[2/3] rounded bg-muted overflow-hidden shrink-0">
                  <img src={item.book.coverUrl} alt={item.book.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <p className="font-serif font-medium line-clamp-1">{item.book.title}</p>
                  <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                </div>
                <div className="font-medium text-right">
                  {formatCurrency(item.lineTotalCents)}
                </div>
              </div>
            ))}
          </div>
          
          <div className="border-t border-border/50 pt-4 space-y-3 mb-6 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatCurrency(cart.subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Taxes</span>
              <span>Calculated at next step</span>
            </div>
          </div>
          
          <div className="border-t border-border pt-4">
            <div className="flex justify-between font-bold text-xl">
              <span>Total</span>
              <span>{formatCurrency(cart.subtotalCents)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
