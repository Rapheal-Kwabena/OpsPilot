import { create } from 'zustand';
import type { User, Workflow, WorkflowDetail } from '../types';
import type { ToastType } from '../components/Toast';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface WorkflowStore {
  user: User | null;
  workflows: Workflow[];
  currentWorkflow: WorkflowDetail | null;
  loading: boolean;
  error: string | null;
  toasts: ToastItem[];

  setUser: (user: User | null) => void;
  setWorkflows: (workflows: Workflow[]) => void;
  addWorkflow: (workflow: Workflow) => void;
  setCurrentWorkflow: (workflow: WorkflowDetail | null) => void;
  updateWorkflowStatus: (id: string, status: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;

  // Toast actions
  addToast: (type: ToastType, message: string, duration?: number) => void;
  removeToast: (id: string) => void;
}

export const useWorkflowStore = create<WorkflowStore>((set) => ({
  user: null,
  workflows: [],
  currentWorkflow: null,
  loading: false,
  error: null,
  toasts: [],

  setUser: (user) => set({ user }),
  setWorkflows: (workflows) => set({ workflows }),
  addWorkflow: (workflow) => set((state) => ({ workflows: [workflow, ...state.workflows] })),
  setCurrentWorkflow: (workflow) => set({ currentWorkflow: workflow }),
  updateWorkflowStatus: (id, status) =>
    set((state) => ({
      workflows: state.workflows.map((w) => (w.id === id ? { ...w, status: status as Workflow['status'] } : w)),
    })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  logout: () => set({ user: null, workflows: [], currentWorkflow: null, toasts: [] }),

  addToast: (type, message, duration) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        { id: `${Date.now()}-${Math.random()}`, type, message, duration },
      ],
    })),
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
