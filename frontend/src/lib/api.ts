const TOKEN_KEY = "khitflow_access_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  preferred_locale: "en" | "my";
  workspace_id: string;
  workspace_name: string;
  role: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface FlowNodeSpec {
  id: string;
  type: "trigger" | "classifier" | "llm_agent" | "approval" | "reply";
  label: string;
  label_my: string;
  position: { x: number; y: number };
  trigger?: { channels: string[] };
  classifier?: {
    engine: "jev" | "llm" | "auto";
    jev_model: string;
    llm_model: string;
    question_type: "choice" | "binary";
    instructions: string;
    criteria: Record<string, string>;
    binary_criteria: string;
    threshold: number;
  };
  llm_agent?: {
    model: string;
    system_prompt: string;
    respond_in_user_language: boolean;
  };
  approval?: { title: string; instructions: string };
  reply?: { template: string };
}

export interface FlowEdgeSpec {
  id: string;
  source: string;
  target: string;
  route?: string | null;
}

export interface WorkflowGraphSpec {
  version: string;
  nodes: FlowNodeSpec[];
  edges: FlowEdgeSpec[];
}

export interface WorkflowItem {
  id: string;
  workspace_id: string;
  name: string;
  name_my: string;
  description: string;
  description_my: string;
  category: string;
  is_active: boolean;
  graph_spec: WorkflowGraphSpec;
  created_at: string;
  updated_at: string;
}

export interface TraceEvent {
  node_id: string;
  node_type: string;
  label: string;
  status: "ok" | "routed" | "paused" | "error";
  route?: string | null;
  probabilities?: Record<string, number> | null;
  engine?: string | null;
  output_preview: string;
}

export interface ChatResponse {
  run_id: string;
  workflow_id: string | null;
  status: string;
  reply: string;
  approval_id?: string | null;
  trace: TraceEvent[];
}

export interface ApprovalItem {
  id: string;
  run_id: string;
  workflow_id: string;
  interrupt_id: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  decision_note: string;
  created_at: string;
  updated_at: string;
}

export interface RunItem {
  id: string;
  workflow_id: string;
  channel: string;
  external_user_id: string;
  status: string;
  input_text: string;
  output_text: string;
  trace_events: TraceEvent[];
  created_at: string;
}

export interface ChannelItem {
  id: string;
  provider: "web_chat" | "telegram" | "messenger" | "whatsapp" | "viber";
  display_name: string;
  is_enabled: boolean;
  has_webhook_secret: boolean;
  has_access_token: boolean;
  external_page_id: string;
  default_workflow_id: string | null;
  webhook_url: string;
  updated_at: string;
}

export interface AIProviderItem {
  provider: "openai" | "gemini" | "anthropic" | "typesafe_jev";
  display_name: string;
  has_key: boolean;
  key_hint: string;
  default_model: string;
  base_url: string;
  is_enabled: boolean;
  updated_at: string | null;
}

export interface ChannelTestResult {
  status: string;
  run_id: string;
  workflow_id: string;
  workflow_status: string;
  reply: string;
  delivery?: { sent?: boolean; provider?: string; status_code?: number; detail?: string } | null;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  register: (body: {
    email: string;
    password: string;
    full_name: string;
    workspace_name: string;
    preferred_locale: "en" | "my";
  }) => apiFetch<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    apiFetch<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  demoLogin: () => apiFetch<AuthResponse>("/auth/demo", { method: "POST" }),
  healthLive: () => apiFetch<{ status: string; service: string; demo_login?: boolean }>("/health/live"),
  me: () => apiFetch<UserProfile>("/auth/me"),
  logout: () => apiFetch<void>("/auth/logout", { method: "POST" }),
  listWorkflows: () => apiFetch<WorkflowItem[]>("/workflows"),
  updateWorkflow: (id: string, body: Partial<WorkflowItem>) =>
    apiFetch<WorkflowItem>(`/workflows/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  sendChat: (body: {
    message: string;
    workflow_id?: string;
    model?: string;
    locale: "en" | "my";
  }) => apiFetch<ChatResponse>("/chat", { method: "POST", body: JSON.stringify(body) }),
  listApprovals: () => apiFetch<ApprovalItem[]>("/inbox/approvals"),
  decideApproval: (id: string, body: { decision: "approve" | "reject"; note?: string }) =>
    apiFetch<ApprovalItem>(`/inbox/approvals/${id}/decide`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listRuns: () => apiFetch<RunItem[]>("/inbox/runs"),
  listChannels: () => apiFetch<ChannelItem[]>("/channels"),
  upsertChannel: (
    provider: string,
    body: {
      display_name: string;
      is_enabled: boolean;
      webhook_secret?: string;
      access_token?: string;
      external_page_id?: string;
      default_workflow_id?: string | null;
    },
  ) => apiFetch<ChannelItem>(`/channels/${provider}`, { method: "PUT", body: JSON.stringify(body) }),
  registerChannelWebhook: (provider: string, public_base_url: string) =>
    apiFetch<{ webhook_url: string; ok: boolean; status_code: number; detail: string }>(
      `/channels/${provider}/register-webhook`,
      { method: "POST", body: JSON.stringify({ public_base_url }) },
    ),
  testChannel: (provider: string, body: { message: string; recipient_id?: string }) =>
    apiFetch<ChannelTestResult>(`/channels/${provider}/test`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listAIProviders: () => apiFetch<AIProviderItem[]>("/models/providers"),
  upsertAIProvider: (
    provider: AIProviderItem["provider"],
    body: { api_key?: string; default_model?: string; base_url?: string; is_enabled: boolean },
  ) =>
    apiFetch<AIProviderItem>(`/models/providers/${provider}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  clearAIProviderKey: (provider: AIProviderItem["provider"]) =>
    apiFetch<void>(`/models/providers/${provider}/key`, { method: "DELETE" }),
};
