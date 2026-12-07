const MAX_USAGE_SCAN_BYTES = 256 * 1024
// The `usage` object sits at the END of a JSON response body. When a capped
// capture overflows, keep the last USAGE_TAIL_BYTES in a dedicated buffer so
// usage parsing still works on long responses.
export const USAGE_TAIL_BYTES = 64 * 1024

export class TextCapture {
  private chunks: string[] = []
  private bytes = 0
  private truncatedBytes = 0
  // Rolling tail of the response, kept for usage parsing when the full body is
  // truncated. Only populated once the body exceeds maxBytes.
  private tail = ''

  constructor(private readonly maxBytes: number | null = null) {}

  append(text: string) {
    if (!text) return
    const incomingBytes = Buffer.byteLength(text, 'utf8')
    if (this.maxBytes == null) {
      this.chunks.push(text)
      this.bytes += incomingBytes
      return
    }
    const remaining = this.maxBytes - this.bytes
    if (remaining <= 0) {
      this.truncatedBytes += incomingBytes
      this.pushTail(text)
      return
    }
    if (incomingBytes <= remaining) {
      this.chunks.push(text)
      this.bytes += incomingBytes
      return
    }

    let cut = text.slice(0, remaining)
    while (Buffer.byteLength(cut, 'utf8') > remaining) {
      cut = cut.slice(0, -1)
    }
    this.chunks.push(cut)
    const capturedBytes = Buffer.byteLength(cut, 'utf8')
    this.bytes += capturedBytes
    this.truncatedBytes += incomingBytes - capturedBytes
    // The overflow of this chunk is the start of the tail.
    this.pushTail(text.slice(cut.length))
  }

  text(): string | null {
    if (this.chunks.length === 0 && this.truncatedBytes === 0) return null
    const body = this.chunks.join('')
    if (this.truncatedBytes === 0) return body
    return `${body}\n...[truncated ${this.truncatedBytes} bytes]`
  }

  usageText(): string | null {
    if (this.truncatedBytes > 0) return this.tail || null
    return this.bytes <= MAX_USAGE_SCAN_BYTES ? this.chunks.join('') || null : null
  }

  private pushTail(text: string) {
    if (!text) return
    this.tail += text
    // Trim from the front until the tail fits the budget. Char-by-char is
    // simple and correct; the tail is bounded so this never runs hot.
    while (Buffer.byteLength(this.tail, 'utf8') > USAGE_TAIL_BYTES && this.tail.length > 0) {
      this.tail = this.tail.slice(1)
    }
  }
}
