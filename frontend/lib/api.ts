const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
}

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body } = options;
  const isFormData = body instanceof FormData;

  const headers: HeadersInit = {};
  let serializedBody: BodyInit | undefined;

  if (body !== undefined) {
    if (isFormData) {
      serializedBody = body;
    } else {
      headers["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(body);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers,
    body: serializedBody,
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorMessage =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : response.statusText || "Request failed";

    throw new ApiError(response.status, errorMessage);
  }

  return data as T;
}

export function register(email: string, password: string) {
  return request<{ user: User }>("/api/auth/register", {
    method: "POST",
    body: { email, password },
  });
}

export function login(email: string, password: string) {
  return request<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function logout() {
  return request<{ ok: boolean }>("/api/auth/logout", {
    method: "POST",
  });
}

export function me() {
  return request<{ user: User }>("/api/auth/me");
}

export function listResumes() {
  return request<{ resumes: Resume[] }>("/api/resumes");
}

export function getResume(id: string) {
  return request<{ resume: Resume }>(`/api/resumes/${encodeURIComponent(id)}`);
}

export function analyzeResume(formData: FormData) {
  return request<{ resume: Resume }>("/api/resumes/analyze", {
    method: "POST",
    body: formData,
  });
}

export function deleteResume(id: string) {
  return request<{ ok: boolean }>(`/api/resumes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function deleteAllResumes() {
  return request<{ ok: boolean }>("/api/resumes", {
    method: "DELETE",
  });
}
