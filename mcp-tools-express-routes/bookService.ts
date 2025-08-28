import fs from "fs/promises";
import path from "path";

export interface IBook { id: string; title: string; author: string; year?: number; }

const DATA_FILE = path.join(process.cwd(), "books.json");

export async function readBooks(): Promise<IBook[]> {
  try {
    const data = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(data) as IBook[];
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
}

export async function writeBooks(books: IBook[]) {
  await fs.writeFile(DATA_FILE, JSON.stringify(books, null, 2), "utf8");
}

export async function getAllBooks() {
  return await readBooks();
}

export async function getBookById(id: string) {
  const books = await readBooks();
  const book = books.find(b => b.id === id);
  if (!book) throw new Error(`Book with ID ${id} not found.`);
  return book;
}

export async function createBook(data: Omit<IBook, "id">) {
  const books = await readBooks();
  const id = books.length ? String(Math.max(...books.map(b => Number(b.id))) + 1) : "1";
  const newBook = { id, ...data };
  books.push(newBook);
  await writeBooks(books);
  return newBook;
}