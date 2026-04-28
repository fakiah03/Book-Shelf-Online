import { Link, useLocation } from "wouter";
import { Book, ShoppingCart, User, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppAuth } from "@/hooks/use-app-auth";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function Nav() {
  const [location, setLocation] = useLocation();
  const { isSignedIn, user, role, signOut, isLoading } = useAppAuth();
  const { data: cart } = useGetCart({
    query: {
      enabled: isSignedIn && role === "customer",
      queryKey: getGetCartQueryKey(),
    },
  });

  const isCustomer = role === "customer";
  const isAdmin = role === "admin";

  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  const handleSignOut = async () => {
    await signOut();
    setLocation("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center px-4 md:px-6">
        <div className="mr-4 hidden md:flex">
          <Link href={isSignedIn ? (isAdmin ? "/admin" : "/shop") : "/"} className="mr-6 flex items-center space-x-2">
            <Book className="h-6 w-6 text-primary" />
            <span className="hidden font-serif text-xl font-bold sm:inline-block">
              Shelfwood Books
            </span>
          </Link>
          <nav className="flex items-center space-x-6 text-sm font-medium">
            {(!isSignedIn || isCustomer) && (
              <Link
                href="/shop"
                className={`transition-colors hover:text-foreground/80 ${
                  location.startsWith("/shop") || location.startsWith("/books")
                    ? "text-foreground"
                    : "text-foreground/60"
                }`}
              >
                Shop
              </Link>
            )}
            {isAdmin && (
              <>
                <Link
                  href="/admin"
                  className={`transition-colors hover:text-foreground/80 ${
                    location === "/admin" ? "text-foreground" : "text-foreground/60"
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  href="/admin/books"
                  className={`transition-colors hover:text-foreground/80 ${
                    location.startsWith("/admin/books") ? "text-foreground" : "text-foreground/60"
                  }`}
                >
                  Books
                </Link>
                <Link
                  href="/admin/orders"
                  className={`transition-colors hover:text-foreground/80 ${
                    location.startsWith("/admin/orders") ? "text-foreground" : "text-foreground/60"
                  }`}
                >
                  Orders
                </Link>
              </>
            )}
          </nav>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
            >
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="pr-0">
            <Link href={isSignedIn ? (isAdmin ? "/admin" : "/shop") : "/"} className="flex items-center space-x-2 mb-6">
              <Book className="h-6 w-6 text-primary" />
              <span className="font-serif text-xl font-bold">Shelfwood Books</span>
            </Link>
            <nav className="flex flex-col space-y-4">
              {(!isSignedIn || isCustomer) && (
                <Link href="/shop" className="text-sm font-medium">
                  Shop
                </Link>
              )}
              {isAdmin && (
                <>
                  <Link href="/admin" className="text-sm font-medium">
                    Dashboard
                  </Link>
                  <Link href="/admin/books" className="text-sm font-medium">
                    Books
                  </Link>
                  <Link href="/admin/orders" className="text-sm font-medium">
                    Orders
                  </Link>
                </>
              )}
            </nav>
          </SheetContent>
        </Sheet>
        
        <Link href={isSignedIn ? (isAdmin ? "/admin" : "/shop") : "/"} className="flex items-center space-x-2 md:hidden flex-1 justify-center">
          <Book className="h-6 w-6 text-primary" />
          <span className="font-serif text-lg font-bold">Shelfwood</span>
        </Link>

        <div className="flex flex-1 items-center justify-end space-x-4">
          <div className="flex items-center space-x-2">
            {!isAdmin && (
              <Button variant="ghost" size="icon" asChild>
                <Link href="/cart" className="relative">
                  <ShoppingCart className="h-5 w-5" />
                  <span className="sr-only">Cart</span>
                  {cart?.itemCount ? (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                      {cart.itemCount}
                    </span>
                  ) : null}
                </Link>
              </Button>
            )}
            
            {isLoading ? (
              <Button variant="ghost" size="icon" disabled>
                <User className="h-5 w-5 text-muted-foreground animate-pulse" />
              </Button>
            ) : isSignedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    {user?.imageUrl ? (
                      <img src={user.imageUrl} alt={user.fullName || "User"} className="h-8 w-8 rounded-full" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                    <span className="sr-only">Account menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      {user?.fullName && <p className="font-medium">{user.fullName}</p>}
                      {user?.primaryEmailAddress?.emailAddress && (
                        <p className="w-[200px] truncate text-sm text-muted-foreground">
                          {user.primaryEmailAddress.emailAddress}
                        </p>
                      )}
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  {isCustomer && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/orders">My Orders</Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem onClick={handleSignOut}>
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex space-x-2">
                <Button variant="ghost" asChild>
                  <Link href="/sign-in">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link href="/sign-up">Sign up</Link>
                </Button>
              </div>
            )}
            
            {/* Mobile auth fallback if not signed in */}
            {!isSignedIn && !isLoading && (
              <Button variant="ghost" size="icon" className="md:hidden" asChild>
                <Link href="/sign-in">
                  <User className="h-5 w-5" />
                  <span className="sr-only">Sign in</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
