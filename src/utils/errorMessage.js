// The message of a failed API call. Network errors, timeouts and errors thrown
// inside an action have no `response`, so the generic key is used instead.
export function errorMessage(error) {
  return (error && error.response && error.response.data && error.response.data.error && error.response.data.error.message) || "unexpectedError";
}
