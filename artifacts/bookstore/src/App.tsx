import { useEffect, useRef } from "react";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { shadcn } from "@clerk/themes";

import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Nav } from "@/components/layout/nav";

import Home from "@/pages/home";
import Shop from "@/pages/shop";
import BookDetail from "@/pages/book";
import Cart from "@/pages/cart";
import Checkout from "@/pages/checkout";
import Orders from "@/pages/orders";
import OrderDetail from "@/pages/order-detail";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminBooks from "@/pages/admin/books";
import AdminOrders from "@/pages/admin/orders";
import NotFound from "@/pages/not-found";

import { useAppAuth } from "@/hooks/use-app-auth";

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(350 56% 35%)",
    colorForeground: "hsl(30 11% 14%)",
    colorMutedForeground: "hsl(30 11% 40%)",
    colorDanger: "hsl(0 84% 60%)",
    colorBackground: "hsl(40 33% 99%)",
    colorInput: "hsl(35 20% 95%)",
    colorInputForeground: "hsl(30 11% 14%)",
    colorNeutral: "hsl(35 20% 85%)",
    fontFamily: "DM Sans, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-card rounded-2xl w-[440px] max-w-full overflow-hidden shadow-xl border border-border",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-serif text-foreground",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formFieldLabel: "text-foreground font-medium",
    footerActionLink: "text-primary hover:text-primary/90 font-medium",
    footerActionText: "text-muted-foreground",
    dividerText: "text-muted-foreground",
    identityPreviewEditButton: "text-primary hover:text-primary/90",
    formFieldSuccessText: "text-green-600",
    alertText: "text-destructive-foreground",
    logoBox: "flex justify-center mb-4",
    logoImage: "h-12 w-auto",
    socialButtonsBlockButton: "border-border hover:bg-secondary",
    formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90",
    formFieldInput: "bg-background border-input text-foreground focus:ring-ring",
    footerAction: "bg-muted/50 p-4 rounded-b-2xl",
    dividerLine: "bg-border",
    alert: "bg-destructive border-destructive",
    otpCodeFieldInput: "bg-background border-input text-foreground focus:ring-ring",
    formFieldRow: "mb-4",
    main: "px-8 py-6",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-4 bg-[url('/hero.png')] bg-cover bg-center">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-0"></div>
      <div className="z-10 w-full flex justify-center my-8">
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-4 bg-[url('/hero.png')] bg-cover bg-center">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-0"></div>
      <div className="z-10 w-full flex justify-center my-8">
        <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      </div>
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function ProtectedRoute({ component: Component, allowedRole }: { component: any, allowedRole?: "customer" | "admin" }) {
  const { isSignedIn, role, isLoading } = useAppAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (!isSignedIn) {
        setLocation("/sign-in");
      } else if (allowedRole && role !== allowedRole) {
        setLocation(role === "admin" ? "/admin" : "/shop");
      }
    }
  }, [isSignedIn, role, isLoading, allowedRole, setLocation]);

  if (isLoading || !isSignedIn || (allowedRole && role !== allowedRole)) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return <Component />;
}

function CustomerRedirect({ component: Component }: { component: any }) {
  const { isSignedIn, role, isLoading } = useAppAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isSignedIn && role === "admin") {
      setLocation("/admin");
    }
  }, [isSignedIn, role, isLoading, setLocation]);

  if (isLoading || (isSignedIn && role === "admin")) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return <Component />;
}

function HomeRedirect() {
  const { isSignedIn, role, isLoading } = useAppAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isSignedIn) {
      setLocation(role === "admin" ? "/admin" : "/shop");
    }
  }, [isSignedIn, role, isLoading, setLocation]);

  if (isLoading || isSignedIn) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return <Home />;
}

function Router() {
  return (
    <div className="flex flex-col min-h-screen">
      <Nav />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/shop"><CustomerRedirect component={Shop} /></Route>
          <Route path="/books/:id"><CustomerRedirect component={BookDetail} /></Route>
          <Route path="/cart"><ProtectedRoute component={Cart} allowedRole="customer" /></Route>
          <Route path="/checkout"><ProtectedRoute component={Checkout} allowedRole="customer" /></Route>
          <Route path="/orders"><ProtectedRoute component={Orders} allowedRole="customer" /></Route>
          <Route path="/orders/:id"><ProtectedRoute component={OrderDetail} allowedRole="customer" /></Route>
          
          <Route path="/admin"><ProtectedRoute component={AdminDashboard} allowedRole="admin" /></Route>
          <Route path="/admin/books"><ProtectedRoute component={AdminBooks} allowedRole="admin" /></Route>
          <Route path="/admin/orders"><ProtectedRoute component={AdminOrders} allowedRole="admin" /></Route>
          
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          
          <Route component={NotFound} />
        </Switch>
      </main>
      <footer className="border-t bg-card py-12 text-center text-muted-foreground mt-auto">
        <p className="font-serif italic">&copy; {new Date().getFullYear()} Shelfwood Books. All rights reserved.</p>
      </footer>
    </div>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to access your account",
          },
        },
        signUp: {
          start: {
            title: "Join Shelfwood Books",
            subtitle: "Create an account to track orders",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
