// Both fields normally name the same operation. Count an entry once even
// when they agree. A partial match still needs review before a retry.
export function mentions(operation) {
  return entry => entry?.operation === operation || entry?.proposal?.operation === operation
}
