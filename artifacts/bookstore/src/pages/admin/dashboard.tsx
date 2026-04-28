import { useAdminDashboard, getAdminDashboardQueryKey } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Book, Users, ShoppingCart, DollarSign, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function AdminDashboard() {
  const { data: dashboard, isLoading } = useAdminDashboard({
    query: {
      queryKey: getAdminDashboardQueryKey(),
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!dashboard) return null;

  return (
    <div className="container px-4 py-12 max-w-6xl mx-auto">
      <h1 className="text-3xl font-serif font-bold mb-8">Dashboard Overview</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(dashboard.revenueCents)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.totalOrders}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Books in Catalog</CardTitle>
            <Book className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.totalBooks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.totalCustomers}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-serif font-bold mb-4">Recent Orders</h2>
          <div className="bg-card border border-border/50 rounded-lg shadow-sm overflow-hidden flex flex-col divide-y divide-border/50">
            {dashboard.recentOrders.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">No recent orders</div>
            ) : (
              dashboard.recentOrders.map(order => (
                <div key={order.id} className="p-4 flex items-center justify-between">
                  <div>
                    <Link href={`/admin/orders?status=${order.status}`} className="font-medium hover:text-primary transition-colors">
                      {order.id.substring(0, 8)}...
                    </Link>
                    <p className="text-sm text-muted-foreground">{order.itemCount} items</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(order.totalCents)}</p>
                    <Badge variant="outline" className="capitalize mt-1 text-xs">{order.status}</Badge>
                  </div>
                </div>
              ))
            )}
            <Link href="/admin/orders" className="p-4 text-center text-sm text-primary font-medium hover:bg-muted/50 transition-colors">
              View all orders
            </Link>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-serif font-bold mb-4 flex items-center gap-2">
            Low Stock Alerts {dashboard.lowStock.length > 0 && <AlertTriangle className="h-5 w-5 text-amber-500" />}
          </h2>
          <div className="bg-card border border-border/50 rounded-lg shadow-sm overflow-hidden flex flex-col divide-y divide-border/50">
            {dashboard.lowStock.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">Inventory levels are good</div>
            ) : (
              dashboard.lowStock.map(book => (
                <div key={book.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 aspect-[2/3] rounded overflow-hidden bg-muted">
                      <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-medium line-clamp-1">{book.title}</p>
                      <p className="text-sm text-muted-foreground">{book.author}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant="destructive" className="font-mono">{book.stock} left</Badge>
                  </div>
                </div>
              ))
            )}
            <Link href="/admin/books" className="p-4 text-center text-sm text-primary font-medium hover:bg-muted/50 transition-colors">
              Manage inventory
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
