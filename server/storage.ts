import { type Product, type InsertProduct, type Transaction, type InsertTransaction } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  
  // Transactions
  getTransactions(): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransactionStatus(id: string, status: string): Promise<Transaction | undefined>;
}

export class MemStorage implements IStorage {
  private products: Map<string, Product>;
  private transactions: Map<string, Transaction>;

  constructor() {
    this.products = new Map();
    this.transactions = new Map();
    this.initializeDefaultProducts();
  }

  private initializeDefaultProducts() {
    const defaultProducts: Product[] = [
      {
        id: "1",
        name: "Cloud Server Pro",
        description: "เซิร์ฟเวอร์คลาวด์ประสิทธิภาพสูง 4 CPU, 8GB RAM",
        price: 1299,
        category: "server",
        icon: "fas fa-server",
        color: "from-blue-500 to-blue-600",
        active: 1,
        createdAt: new Date(),
      },
      {
        id: "2",
        name: "Database Premium",
        description: "ฐานข้อมูลความเร็วสูง SSD 100GB พร้อม Backup",
        price: 899,
        category: "database",
        icon: "fas fa-database",
        color: "from-green-500 to-green-600",
        active: 1,
        createdAt: new Date(),
      },
      {
        id: "3",
        name: "Security Suite",
        description: "ระบบรักษาความปลอดภัยและ SSL Certificate",
        price: 599,
        category: "security",
        icon: "fas fa-shield-alt",
        color: "from-purple-500 to-purple-600",
        active: 1,
        createdAt: new Date(),
      },
      {
        id: "4",
        name: "CDN Accelerator",
        description: "เร่งความเร็วเว็บไซต์ด้วย Global CDN",
        price: 399,
        category: "cdn",
        icon: "fas fa-rocket",
        color: "from-orange-500 to-orange-600",
        active: 1,
        createdAt: new Date(),
      },
    ];

    defaultProducts.forEach(product => {
      this.products.set(product.id, product);
    });
  }

  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values()).filter(p => p.active === 1);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = {
      ...insertProduct,
      id,
      active: insertProduct.active ?? 1,
      createdAt: new Date(),
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, updateProduct: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;

    const updated = { ...product, ...updateProduct };
    this.products.set(id, updated);
    return updated;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  async getTransactions(): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    return this.transactions.get(id);
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const now = new Date();
    const transaction: Transaction = {
      ...insertTransaction,
      id,
      status: insertTransaction.status ?? "pending",
      createdAt: now,
      updatedAt: now,
    };
    this.transactions.set(id, transaction);
    return transaction;
  }

  async updateTransactionStatus(id: string, status: string): Promise<Transaction | undefined> {
    const transaction = this.transactions.get(id);
    if (!transaction) return undefined;

    const updated = { ...transaction, status, updatedAt: new Date() };
    this.transactions.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
