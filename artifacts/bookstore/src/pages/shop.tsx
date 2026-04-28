import { useState } from "react";
import { useListBooks, getListBooksQueryKey } from "@workspace/api-client-react";
import { BookCard } from "@/components/book-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal } from "lucide-react";
import { useLocation } from "wouter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion } from "framer-motion";

export default function Shop() {
  const [searchParams] = useState(() => new URLSearchParams(window.location.search));
  const initialGenre = searchParams.get("genre") || "all";
  const initialSearch = searchParams.get("search") || "";
  
  const [genre, setGenre] = useState<string>(initialGenre);
  const [search, setSearch] = useState<string>(initialSearch);
  const [searchInput, setSearchInput] = useState<string>(initialSearch);

  const { data: books, isLoading } = useListBooks(
    { 
      genre: genre === "all" ? undefined : genre,
      search: search || undefined
    },
    {
      query: {
        queryKey: getListBooksQueryKey({ 
          genre: genre === "all" ? undefined : genre,
          search: search || undefined
        }),
      }
    }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const genres = [
    "all", "Literary Fiction", "Science Fiction", "Fantasy", 
    "Mystery", "Thriller", "Romance", "Historical Fiction",
    "Biography", "History", "Science", "Philosophy", "Poetry"
  ];

  return (
    <div className="container px-4 md:px-6 py-8 md:py-12">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-4xl font-serif font-bold mb-4">Browse Collection</h1>
          <p className="text-muted-foreground text-lg max-w-2xl">
            Discover our carefully curated selection of books across all genres.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-card p-4 rounded-lg border border-border/50 shadow-sm">
          <form onSubmit={handleSearch} className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by title or author..." 
              className="pl-9 pr-4"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </form>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground hidden sm:block" />
            <Select value={genre} onValueChange={setGenre}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="All Genres" />
              </SelectTrigger>
              <SelectContent>
                {genres.map(g => (
                  <SelectItem key={g} value={g}>
                    {g === "all" ? "All Genres" : g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="min-h-[40vh] flex items-center justify-center">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        ) : !books || books.length === 0 ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center text-center p-8 bg-muted/30 rounded-lg border border-border border-dashed">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-xl font-serif font-medium mb-2">No books found</h3>
            <p className="text-muted-foreground mb-6">
              We couldn't find any books matching your current filters.
            </p>
            <Button variant="outline" onClick={() => { setGenre("all"); setSearch(""); setSearchInput(""); }}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
            {books.map((book, i) => (
              <BookCard key={book.id} book={book} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
