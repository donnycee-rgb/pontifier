const FIELD_LABELS = {
  current_password: "Current password",
  new_password: "New password",
  confirm_new_password: "Confirm new password",
  email: "Email",
  password: "Password",
};

/**
 * Turns an Axios error into a readable message that shows exactly what the server said.
 * Returns { title, lines } where title is the headline and lines are the individual problems.
 */
export function describeApiError(err) {
  if (!err?.response) {
    return {
      title: "Could not reach the server",
      lines: [err?.message || "Network error", "Check that the backend is running and that VITE_API_URL is correct."],
    };
  }

  const { status, statusText, data } = err.response;
  const serverMessage = data?.message || statusText || "Request failed";
  const title = `Server responded ${status}: ${serverMessage}`;

  const lines = Array.isArray(data?.errors)
    ? data.errors.map((e) => {
        const field = FIELD_LABELS[e.path] || e.path;
        return field ? `${field}: ${e.msg}` : e.msg;
      })
    : [];

  return { title, lines };
}
