import { useGetStorefrontSummary, getGetStorefrontSummaryQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { BookCard } from "@/components/book-card";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Star, TrendingUp } from "lucide-react";

export default function Home() {
  const { data: summary, isLoading } = useGetStorefrontSummary({
    query: {
      queryKey: getGetStorefrontSummaryQueryKey(),
    }
  });

  if (isLoading || !summary) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[80vh] min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[url('/hero.png')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px]" />
        <div className="container relative z-10 px-4 md:px-6 text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-serif font-bold text-foreground mb-6 leading-tight">
              Curated stories for curious minds.
            </h1>
            <p className="text-xl md:text-2xl text-foreground/80 mb-10 font-sans max-w-2xl mx-auto leading-relaxed">
              Discover your next favorite read in our handpicked collection of literary fiction, compelling non-fiction, and timeless classics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" className="h-14 px-8 text-lg w-full sm:w-auto" asChild>
                <Link href="/shop">
                  Browse the Collection <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-14 px-8 text-lg w-full sm:w-auto bg-background/50 backdrop-blur-sm border-2 border-foreground/10 hover:bg-background/80" asChild>
                <Link href="/sign-up">
                  Join our Community
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Section */}
      {summary.featured.length > 0 && (
        <section className="py-20 md:py-32 bg-background border-b border-border/50">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4">
              <div>
                <div className="flex items-center gap-2 text-primary font-medium mb-3">
                  <Star className="h-5 w-5" />
                  <span className="uppercase tracking-widest text-sm">Staff Picks</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-serif font-bold">Books We Love</h2>
              </div>
              <Button variant="ghost" className="hidden md:flex" asChild>
                <Link href="/shop?featured=true">View all featured <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
              {summary.featured.slice(0, 4).map((book, i) => (
                <BookCard key={book.id} book={book} index={i} />
              ))}
            </div>
            
            <Button variant="outline" className="w-full mt-10 md:hidden" asChild>
              <Link href="/shop?featured=true">View all featured <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </section>
      )}

      {/* Genres Section */}
      <section className="py-20 md:py-32 bg-secondary/30">
        <div className="container px-4 md:px-6">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <div className="flex items-center justify-center gap-2 text-primary font-medium mb-3">
              <BookOpen className="h-5 w-5" />
              <span className="uppercase tracking-widest text-sm">Browse by Genre</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-serif font-bold">Find Your Section</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {summary.genres.map((genre, i) => (
              <motion.div
                key={genre.genre}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
              >
                <Link 
                  href={`/shop?genre=${encodeURIComponent(genre.genre)}`}
                  className="block p-6 bg-card hover:bg-primary hover:text-primary-foreground border border-border/50 rounded-lg text-center transition-all duration-300 group shadow-sm hover:shadow-md"
                >
                  <h3 className="font-serif text-xl mb-2 group-hover:text-primary-foreground transition-colors">{genre.genre}</h3>
                  <p className="text-sm text-muted-foreground group-hover:text-primary-foreground/80 transition-colors">{genre.count} books</p>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals & Bestsellers */}
      <section className="py-20 md:py-32 bg-background">
        <div className="container px-4 md:px-6">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">
            {/* New Arrivals */}
            {summary.newArrivals.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-border/50">
                  <h2 className="text-2xl font-serif font-bold flex items-center gap-3">
                    <BookOpen className="h-5 w-5 text-primary" /> New Arrivals
                  </h2>
                  <Link href="/shop" className="text-sm font-medium text-primary hover:underline">
                    View all
                  </Link>
                </div>
                <div className="flex flex-col gap-6">
                  {summary.newArrivals.slice(0, 3).map((book) => (
                    <div key={book.id} className="flex gap-4 group">
                      <Link href={`/books/${book.id}`} className="shrink-0">
                        <div className="w-24 aspect-[2/3] overflow-hidden rounded bg-muted shadow-sm">
                          <img 
                            src={book.coverUrl} 
                            alt={book.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </Link>
                      <div className="flex flex-col justify-center">
                        <Link href={`/books/${book.id}`} className="font-serif text-lg font-medium group-hover:text-primary transition-colors line-clamp-2 mb-1">
                          {book.title}
                        </Link>
                        <p className="text-sm text-muted-foreground mb-2">{book.author}</p>
                        <p className="font-medium text-sm">{(book.priceCents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bestsellers */}
            {summary.bestsellers.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-border/50">
                  <h2 className="text-2xl font-serif font-bold flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-primary" /> Bestsellers
                  </h2>
                  <Link href="/shop" className="text-sm font-medium text-primary hover:underline">
                    View all
                  </Link>
                </div>
                <div className="flex flex-col gap-6">
                  {summary.bestsellers.slice(0, 3).map((book, i) => (
                    <div key={book.id} className="flex gap-4 group relative">
                      <div className="absolute -left-3 -top-3 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-md z-10">
                        {i + 1}
                      </div>
                      <Link href={`/books/${book.id}`} className="shrink-0">
                        <div className="w-24 aspect-[2/3] overflow-hidden rounded bg-muted shadow-sm">
                          <img 
                            src={book.coverUrl} 
                            alt={book.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </Link>
                      <div className="flex flex-col justify-center">
                        <Link href={`/books/${book.id}`} className="font-serif text-lg font-medium group-hover:text-primary transition-colors line-clamp-2 mb-1">
                          {book.title}
                        </Link>
                        <p className="text-sm text-muted-foreground mb-2">{book.author}</p>
                        <p className="font-medium text-sm">{(book.priceCents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      
      {/* Stats / Proof Points */}
      <section className="py-16 bg-primary text-primary-foreground border-y border-primary-foreground/10">
        <div className="container px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-primary-foreground/20">
            <div>
              <p className="text-4xl font-serif font-bold mb-2">{summary.totalBooks}</p>
              <p className="text-primary-foreground/80 text-sm uppercase tracking-wider">Titles Available</p>
            </div>
            <div>
              <p className="text-4xl font-serif font-bold mb-2">{summary.totalAuthors}</p>
              <p className="text-primary-foreground/80 text-sm uppercase tracking-wider">Authors</p>
            </div>
            <div>
              <p className="text-4xl font-serif font-bold mb-2">{summary.genres.length}</p>
              <p className="text-primary-foreground/80 text-sm uppercase tracking-wider">Genres</p>
            </div>
            <div>
              <p className="text-4xl font-serif font-bold mb-2">24/7</p>
              <p className="text-primary-foreground/80 text-sm uppercase tracking-wider">Online Access</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
