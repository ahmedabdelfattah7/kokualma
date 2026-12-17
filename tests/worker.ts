/** Minimal worker entry for the Vitest Workers pool. Business code is imported directly by tests. */
const worker = {
  async fetch(): Promise<Response> {
    return new Response("kukoalma test worker");
  },
};

export default worker;
