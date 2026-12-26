/**
 * Per-key async mutex to serialize atomic reservation operations per listing.
 * Ensures that concurrent booking attempts on the same property are processed
 * in strict FIFO order without deadlocks or partial inventory insertion.
 */
class KeyedMutex {
  constructor() {
    this.locks = new Map();
  }

  async acquire(key) {
    while (this.locks.has(key)) {
      await this.locks.get(key);
    }

    let release;
    const lockPromise = new Promise((resolve) => {
      release = resolve;
    });

    this.locks.set(key, lockPromise);

    return () => {
      this.locks.delete(key);
      release();
    };
  }
}

export const listingMutex = new KeyedMutex();
