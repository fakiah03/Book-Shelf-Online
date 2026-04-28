import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAdminListBooks,
  useAdminCreateBook,
  useAdminUpdateBook,
  useAdminDeleteBook,
  getAdminListBooksQueryKey,
  getListBooksQueryKey,
  getGetStorefrontSummaryQueryKey,
  getAdminDashboardQueryKey,
  type Book,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";
import { Plus, Pencil, Trash2, BookOpen } from "lucide-react";

type BookForm = {
  title: string;
  author: string;
  description: string;
  priceCents: number;
  coverUrl: string;
  genre: string;
  stock: number;
  featured: boolean;
  rating: string;
  publishedYear: string;
};

const emptyForm: BookForm = {
  title: "",
  author: "",
  description: "",
  priceCents: 1999,
  coverUrl: "",
  genre: "",
  stock: 10,
  featured: false,
  rating: "",
  publishedYear: "",
};

function toForm(book: Book): BookForm {
  return {
    title: book.title,
    author: book.author,
    description: book.description ?? "",
    priceCents: book.priceCents,
    coverUrl: book.coverUrl,
    genre: book.genre,
    stock: book.stock,
    featured: book.featured,
    rating: book.rating != null ? String(book.rating) : "",
    publishedYear: book.publishedYear != null ? String(book.publishedYear) : "",
  };
}

function toPayload(form: BookForm) {
  return {
    title: form.title.trim(),
    author: form.author.trim(),
    description: form.description,
    priceCents: Math.max(0, Math.floor(Number(form.priceCents) || 0)),
    coverUrl: form.coverUrl.trim(),
    genre: form.genre.trim(),
    stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
    featured: form.featured,
    rating: form.rating === "" ? null : Number(form.rating),
    publishedYear:
      form.publishedYear === "" ? null : Math.floor(Number(form.publishedYear)),
  };
}

export default function AdminBooks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: books, isLoading } = useAdminListBooks({
    query: { queryKey: getAdminListBooksQueryKey() },
  });

  const [editing, setEditing] = useState<null | { id?: string; form: BookForm }>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getAdminListBooksQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListBooksQueryKey() }),
      queryClient.invalidateQueries({
        queryKey: getGetStorefrontSummaryQueryKey(),
      }),
      queryClient.invalidateQueries({ queryKey: getAdminDashboardQueryKey() }),
    ]);
  };

  const createMutation = useAdminCreateBook({
    mutation: {
      onSuccess: async () => {
        await invalidateAll();
        toast({ title: "Book added", description: "The book is now in your catalog." });
        setEditing(null);
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Could not add book",
          description: err instanceof Error ? err.message : "Please try again.",
        });
      },
    },
  });

  const updateMutation = useAdminUpdateBook({
    mutation: {
      onSuccess: async () => {
        await invalidateAll();
        toast({ title: "Book updated" });
        setEditing(null);
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Could not update book",
          description: err instanceof Error ? err.message : "Please try again.",
        });
      },
    },
  });

  const deleteMutation = useAdminDeleteBook({
    mutation: {
      onSuccess: async () => {
        await invalidateAll();
        toast({ title: "Book removed" });
        setDeletingId(null);
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Could not delete book",
          description: err instanceof Error ? err.message : "Please try again.",
        });
        setDeletingId(null);
      },
    },
  });

  const handleSave = () => {
    if (!editing) return;
    const data = toPayload(editing.form);
    if (
      !data.title ||
      !data.author ||
      !data.coverUrl ||
      !data.genre ||
      Number.isNaN(data.priceCents)
    ) {
      toast({
        variant: "destructive",
        title: "Missing fields",
        description: "Title, author, cover URL, genre and price are required.",
      });
      return;
    }
    if (editing.id) {
      updateMutation.mutate({ id: editing.id, data });
    } else {
      createMutation.mutate({ data });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const bookList = books ?? [];

  return (
    <div className="container px-4 py-12 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-serif font-bold">Catalog</h1>
            <p className="text-sm text-muted-foreground">
              {bookList.length} {bookList.length === 1 ? "title" : "titles"} on the shelves
            </p>
          </div>
        </div>
        <Button onClick={() => setEditing({ form: { ...emptyForm } })}>
          <Plus className="h-4 w-4 mr-2" />
          Add a book
        </Button>
      </div>

      {bookList.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">Your catalog is empty</p>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Add your first title to start selling. You can edit or remove it at any time.
            </p>
            <Button onClick={() => setEditing({ form: { ...emptyForm } })}>
              <Plus className="h-4 w-4 mr-2" />
              Add a book
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {bookList.map((book) => (
            <Card key={book.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="flex flex-col sm:flex-row gap-4 p-4">
                  <div className="w-24 aspect-[3/4] rounded overflow-hidden bg-muted shrink-0">
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-serif text-xl font-semibold leading-tight truncate">
                          {book.title}
                        </h3>
                        <p className="text-muted-foreground">{book.author}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <Badge variant="outline">{book.genre}</Badge>
                        {book.featured && <Badge>Featured</Badge>}
                        <Badge
                          variant={book.stock <= 5 ? "destructive" : "secondary"}
                        >
                          {book.stock} in stock
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                      {book.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-bold text-lg">
                        {formatCurrency(book.priceCents)}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setEditing({ id: book.id, form: toForm(book) })
                          }
                        >
                          <Pencil className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeletingId(book.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing?.id ? "Edit book" : "Add a new book"}
            </DialogTitle>
            <DialogDescription>
              {editing?.id
                ? "Update the details for this title."
                : "Fill in the details for the new title."}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={editing.form.title}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, title: e.target.value },
                    })
                  }
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="author">Author</Label>
                  <Input
                    id="author"
                    value={editing.form.author}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: { ...editing.form, author: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="genre">Genre</Label>
                  <Input
                    id="genre"
                    value={editing.form.genre}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: { ...editing.form, genre: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={4}
                  value={editing.form.description}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, description: e.target.value },
                    })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="coverUrl">Cover URL</Label>
                <Input
                  id="coverUrl"
                  value={editing.form.coverUrl}
                  placeholder="/covers/your-book.png"
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, coverUrl: e.target.value },
                    })
                  }
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor="price">Price (cents)</Label>
                  <Input
                    id="price"
                    type="number"
                    min={0}
                    value={editing.form.priceCents}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: {
                          ...editing.form,
                          priceCents: Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="stock">Stock</Label>
                  <Input
                    id="stock"
                    type="number"
                    min={0}
                    value={editing.form.stock}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: {
                          ...editing.form,
                          stock: Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="year">Published year</Label>
                  <Input
                    id="year"
                    type="number"
                    value={editing.form.publishedYear}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: {
                          ...editing.form,
                          publishedYear: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="rating">Rating (0-5)</Label>
                  <Input
                    id="rating"
                    type="number"
                    step="0.1"
                    min={0}
                    max={5}
                    value={editing.form.rating}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: { ...editing.form, rating: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="flex items-end gap-3">
                  <div className="flex items-center gap-3">
                    <Switch
                      id="featured"
                      checked={editing.form.featured}
                      onCheckedChange={(checked) =>
                        setEditing({
                          ...editing,
                          form: { ...editing.form, featured: checked },
                        })
                      }
                    />
                    <Label htmlFor="featured">Featured on the homepage</Label>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Saving..."
                : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deletingId !== null}
        onOpenChange={(open) => !open && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this book?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove it from your catalog. Existing orders that include
              this title will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingId) deleteMutation.mutate({ id: deletingId });
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
