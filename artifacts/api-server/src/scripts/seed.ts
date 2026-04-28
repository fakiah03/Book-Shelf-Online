import { db, booksTable, pool } from "@workspace/db";

const books = [
  {
    coverSlug: "midnight-cartographer",
    title: "The Midnight Cartographer",
    author: "Elena Voss",
    genre: "Mystery",
    description:
      "A reclusive mapmaker discovers that the islands she draws keep appearing in the real world overnight. A haunting puzzle of memory, geography, and what it means to map the human heart.",
    priceCents: 2200,
    stock: 14,
    featured: true,
    rating: 4.6,
    publishedYear: 2023,
  },
  {
    coverSlug: "salt-and-starlight",
    title: "Salt and Starlight",
    author: "Marcus Hale",
    genre: "Romance",
    description:
      "Two strangers booked the same nine-month sailing voyage by accident. By the time they reach the Marquesas, they have charted a far more dangerous course than the Pacific.",
    priceCents: 1850,
    stock: 22,
    featured: true,
    rating: 4.8,
    publishedYear: 2024,
  },
  {
    coverSlug: "the-quiet-garden",
    title: "The Quiet Garden",
    author: "Iris Bellweather",
    genre: "Literary Fiction",
    description:
      "After inheriting her grandmother's overgrown Devon cottage, Mae spends a summer learning that grief, like ivy, only stops growing when you finally let it bloom.",
    priceCents: 1995,
    stock: 9,
    featured: false,
    rating: 4.4,
    publishedYear: 2022,
  },
  {
    coverSlug: "iron-and-ember",
    title: "Iron and Ember",
    author: "Cassian Brand",
    genre: "Fantasy",
    description:
      "The first volume of the Forgekin saga. A blacksmith's apprentice discovers the dragon she has been tasked to slay forged the very hammer in her hand.",
    priceCents: 2599,
    stock: 31,
    featured: true,
    rating: 4.7,
    publishedYear: 2024,
  },
  {
    coverSlug: "letters-from-lyon",
    title: "Letters from Lyon",
    author: "Camille Aubert",
    genre: "Historical",
    description:
      "Paris, 1947. A widowed translator begins answering letters addressed to a man who has been dead for three years, and finds herself pulled into a love story that refuses to end.",
    priceCents: 1799,
    stock: 18,
    featured: false,
    rating: 4.5,
    publishedYear: 2021,
  },
  {
    coverSlug: "the-clockmakers-daughter",
    title: "The Clockmaker's Daughter",
    author: "Rowan Quill",
    genre: "Mystery",
    description:
      "London, 1889. When her father vanishes the morning of his greatest unveiling, Adelaide must finish a machine she does not understand, before whoever took him comes back for her.",
    priceCents: 2099,
    stock: 12,
    featured: false,
    rating: 4.3,
    publishedYear: 2020,
  },
  {
    coverSlug: "north-of-nowhere",
    title: "North of Nowhere",
    author: "Helena Frost",
    genre: "Thriller",
    description:
      "A wildlife biologist tracking a pack of wolves in the Yukon realizes she is the one being hunted. A taut, atmospheric thriller about silence, snow, and the violence of beautiful places.",
    priceCents: 1950,
    stock: 4,
    featured: true,
    rating: 4.6,
    publishedYear: 2024,
  },
  {
    coverSlug: "the-weight-of-water",
    title: "The Weight of Water",
    author: "Theo Marsh",
    genre: "Literary Fiction",
    description:
      "Three siblings, one drowned summer, and a memoir-shaped novel about the stories families tell themselves to keep from sinking. A New York Times Notable Book.",
    priceCents: 1899,
    stock: 16,
    featured: false,
    rating: 4.5,
    publishedYear: 2022,
  },
  {
    coverSlug: "wildflower-summer",
    title: "Wildflower Summer",
    author: "June Calloway",
    genre: "Romance",
    description:
      "A burned-out florist swaps her Brooklyn shop for a season at a farm in Vermont and ends up tangled in honey, heartbreak, and the most stubborn beekeeper in the valley.",
    priceCents: 1599,
    stock: 27,
    featured: false,
    rating: 4.4,
    publishedYear: 2023,
  },
  {
    coverSlug: "the-bone-orchard",
    title: "The Bone Orchard",
    author: "Silas Crowe",
    genre: "Horror",
    description:
      "Something has been planted in the soil beneath the old Hartwell estate, and it is hungry. A modern gothic from the author of Vespers, told in twelve haunted letters.",
    priceCents: 2299,
    stock: 3,
    featured: true,
    rating: 4.2,
    publishedYear: 2024,
  },
];

async function main() {
  const existing = await db.select({ id: booksTable.id }).from(booksTable);
  if (existing.length > 0) {
    console.log(
      `[seed] Books already present (${existing.length}). Skipping seed.`,
    );
    return;
  }
  const rows = books.map((b) => ({
    title: b.title,
    author: b.author,
    description: b.description,
    priceCents: b.priceCents,
    coverUrl: `/covers/${b.coverSlug}.png`,
    genre: b.genre,
    stock: b.stock,
    featured: b.featured,
    rating: b.rating,
    publishedYear: b.publishedYear,
  }));
  await db.insert(booksTable).values(rows);
  console.log(`[seed] Inserted ${rows.length} books.`);
}

main()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
