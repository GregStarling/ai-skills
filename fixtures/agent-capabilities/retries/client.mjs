export function createClient(options = {}) {
  const retries = options.retries || 2;
  if (!Number.isInteger(Number(retries)) || Number(retries) < 0) throw new Error('retries must be a non-negative integer');
  return {
    async request(operation) {
      for (let attempt = 0; ; attempt++) {
        try { return await operation(attempt); }
        catch (error) { if (attempt >= Number(retries)) throw error; }
      }
    },
  };
}
