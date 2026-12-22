/** Downloads a text file, with retries: these hosts have short outages. */
export async function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return await response.text()
    } catch (error) {
      if (attempt === 4) throw new Error(`Could not download ${url}: ${error.cause?.message ?? error.message}`)
      await new Promise(resolve => setTimeout(resolve, 2000 * 2 ** attempt))
    }
  }
}
