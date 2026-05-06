declare global {
  namespace Express {
    interface Request {
      /** Raw JSON body string (set by express.json verify). */
      rawBody?: string;
    }
  }
}

export {};
