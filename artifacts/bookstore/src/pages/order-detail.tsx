import { useGetMyOrder, getGetMyOrderQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, Clock, MapPin, CreditCard } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export default function OrderDetail() {
  const { id } = useParams();
  const { data: order, isLoading } = useGetMyOrder(id!, {
    query: {
      enabled: !!id,
      queryKey: getGetMyOrderQueryKey(id!),
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container px-4 py-16 text-center">
        <h2 className="text-2xl font-serif mb-4">Order not found</h2>
        <Button asChild>
          <Link href="/orders">Return to Orders</Link>
        </Button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "paid": return "bg-blue-100 text-blue-800 border-blue-200";
      case "shipped": return "bg-purple-100 text-purple-800 border-purple-200";
      case "delivered": return "bg-green-100 text-green-800 border-green-200";
      case "cancelled": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="container px-4 py-12 max-w-4xl mx-auto">
      <Button variant="ghost" className="mb-8" asChild>
        <Link href="/orders">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Orders
        </Link>
      </Button>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold mb-2">Order Details</h1>
          <p className="text-muted-foreground font-mono text-sm">Order #{order.id}</p>
        </div>
        <Badge variant="outline" className={`text-base px-4 py-1 ${getStatusColor(order.status)}`}>
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </Badge>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-12">
        <div className="bg-card border border-border/50 rounded-lg p-6 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground font-medium mb-1">
            <Clock className="h-4 w-4" /> Order Date
          </div>
          <p>{formatDate(order.createdAt)}</p>
        </div>
        
        <div className="bg-card border border-border/50 rounded-lg p-6 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground font-medium mb-1">
            <MapPin className="h-4 w-4" /> Shipping Address
          </div>
          <p className="font-medium">{order.shippingName}</p>
          <p className="text-muted-foreground">{order.shippingAddress}</p>
          <p className="text-muted-foreground">{order.shippingCity}, {order.shippingZip}</p>
        </div>
        
        <div className="bg-card border border-border/50 rounded-lg p-6 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground font-medium mb-1">
            <CreditCard className="h-4 w-4" /> Payment Summary
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-muted-foreground">Items ({order.itemCount})</span>
            <span>{formatCurrency(order.totalCents)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>Free</span>
          </div>
          <div className="flex justify-between font-bold mt-2 pt-2 border-t border-border/50">
            <span>Total</span>
            <span>{formatCurrency(order.totalCents)}</span>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-serif font-bold mb-6 flex items-center gap-2">
        <Package className="h-5 w-5" /> Items in this Order
      </h2>
      
      <div className="bg-card border border-border/50 rounded-lg shadow-sm overflow-hidden flex flex-col divide-y divide-border/50">
        {order.items.map((item) => (
          <div key={item.bookId} className="flex gap-4 p-4 sm:p-6">
            <Link href={`/books/${item.bookId}`} className="shrink-0 w-16 sm:w-20 aspect-[2/3] rounded bg-muted overflow-hidden">
              <img 
                src={item.coverUrl} 
                alt={item.title} 
                className="w-full h-full object-cover"
              />
            </Link>
            
            <div className="flex flex-col flex-1">
              <div className="flex justify-between items-start">
                <div>
                  <Link href={`/books/${item.bookId}`} className="text-base sm:text-lg font-serif font-bold hover:text-primary transition-colors">
                    {item.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">{item.author}</p>
                </div>
                <p className="font-bold hidden sm:block">{formatCurrency(item.lineTotalCents)}</p>
              </div>
              
              <div className="mt-auto pt-4 flex items-center justify-between text-sm">
                <p className="text-muted-foreground">
                  {formatCurrency(item.unitPriceCents)} × {item.quantity}
                </p>
                <p className="font-bold sm:hidden">{formatCurrency(item.lineTotalCents)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
