import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAdminListOrders,
  useAdminUpdateOrderStatus,
  getAdminListOrdersQueryKey,
  getAdminDashboardQueryKey,
  type Order,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatDate } from "@/lib/format";
import { Package, Eye } from "lucide-react";

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type StatusValue = (typeof STATUSES)[number]["value"];

function statusClass(status: string) {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-900 hover:bg-yellow-100";
    case "paid":
      return "bg-blue-100 text-blue-900 hover:bg-blue-100";
    case "shipped":
      return "bg-purple-100 text-purple-900 hover:bg-purple-100";
    case "delivered":
      return "bg-green-100 text-green-900 hover:bg-green-100";
    case "cancelled":
      return "bg-red-100 text-red-900 hover:bg-red-100";
    default:
      return "bg-gray-100 text-gray-900 hover:bg-gray-100";
  }
}

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | StatusValue>("all");
  const [viewing, setViewing] = useState<Order | null>(null);

  const params = useMemo(
    () => (filter === "all" ? undefined : { status: filter }),
    [filter],
  );

  const { data: orders, isLoading } = useAdminListOrders(params, {
    query: { queryKey: getAdminListOrdersQueryKey(params) },
  });

  const updateStatus = useAdminUpdateOrderStatus({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: getAdminListOrdersQueryKey(),
          }),
          queryClient.invalidateQueries({
            queryKey: getAdminDashboardQueryKey(),
          }),
        ]);
        toast({ title: "Order updated" });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Could not update order",
          description: err instanceof Error ? err.message : "Please try again.",
        });
      },
    },
  });

  const handleStatusChange = (orderId: string, status: StatusValue) => {
    updateStatus.mutate({ id: orderId, data: { status } });
  };

  if (isLoading && !orders) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const orderList = orders ?? [];

  return (
    <div className="container px-4 py-12 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Package className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-serif font-bold">Orders</h1>
          <p className="text-sm text-muted-foreground">
            {orderList.length} {orderList.length === 1 ? "order" : "orders"}
          </p>
        </div>
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as typeof filter)}
        className="mb-6"
      >
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="all">All</TabsTrigger>
          {STATUSES.map((s) => (
            <TabsTrigger key={s.value} value={s.value}>
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {orderList.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center text-center">
            <Package className="h-10 w-10 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No orders here</p>
            <p className="text-muted-foreground max-w-sm">
              {filter === "all"
                ? "Once customers start ordering, you will see them here."
                : `No ${filter} orders right now.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {orderList.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs text-muted-foreground">
                        #{order.id.substring(0, 8)}
                      </span>
                      <Badge
                        variant="outline"
                        className={`capitalize ${statusClass(order.status)}`}
                      >
                        {order.status}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>
                    <p className="font-medium mt-2">
                      {order.shippingName}
                      {order.userEmail ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}· {order.userEmail}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.itemCount} items · {order.shippingCity}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 lg:gap-4">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="font-bold text-lg">
                        {formatCurrency(order.totalCents)}
                      </p>
                    </div>
                    <Select
                      value={order.status}
                      onValueChange={(value) =>
                        handleStatusChange(order.id, value as StatusValue)
                      }
                      disabled={updateStatus.isPending}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setViewing(order)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Sheet
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
      >
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {viewing && (
            <>
              <SheetHeader>
                <SheetTitle className="font-serif">
                  Order #{viewing.id.substring(0, 8)}
                </SheetTitle>
                <SheetDescription>
                  Placed {formatDate(viewing.createdAt)}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                    Customer
                  </p>
                  <p className="font-medium">{viewing.shippingName}</p>
                  {viewing.userEmail && (
                    <p className="text-sm text-muted-foreground">
                      {viewing.userEmail}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                    Shipping address
                  </p>
                  <p>{viewing.shippingAddress}</p>
                  <p>
                    {viewing.shippingCity}, {viewing.shippingZip}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                    Items
                  </p>
                  <div className="space-y-3">
                    {viewing.items.map((item) => (
                      <div key={item.bookId} className="flex gap-3">
                        <div className="w-12 aspect-[3/4] rounded overflow-hidden bg-muted shrink-0">
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium line-clamp-1">
                            {item.title}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {item.author} · qty {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium shrink-0">
                          {formatCurrency(item.lineTotalCents)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t pt-4 flex items-center justify-between">
                  <span className="font-medium">Total</span>
                  <span className="font-bold text-lg">
                    {formatCurrency(viewing.totalCents)}
                  </span>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
