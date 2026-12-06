// Keep the court closed until a round can be started and settled.
export function handleInquest() {
  return new Response("The Gobbo Inquest is out of session.", {
    headers: { "Cache-Control": "no-store" },
  });
}
