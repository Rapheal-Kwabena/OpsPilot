export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Workflow {
  id: string;
  user_id: string;
  filename: string;
  content_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
  processing_time?: number;
}

export interface WorkflowResult {
  id: string;
  workflow_id: string;
  agent: string;
  result: Record<string, any>;
  processing_time: number;
  created_at: string;
}

export interface WorkflowDetail {
  workflow: Workflow;
  result?: WorkflowResult;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

/** Returned when Supabase requires email verification before the user can log in */
export interface SignupPendingResponse {
  message: string;
  email: string;
  email_confirmation_required: true;
}

export function isSignupPending(r: AuthResponse | SignupPendingResponse): r is SignupPendingResponse {
  return (r as SignupPendingResponse).email_confirmation_required === true;
}
