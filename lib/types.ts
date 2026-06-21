export type Contact = {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  status: string;
  assigned_to: number | null;
  assigned_name?: string;
  created_at: string;
  updated_at: string;
};

export type Deal = {
  id: number;
  title: string;
  value: number;
  stage: string;
  contact_id: number | null;
  contact_name?: string;
  notes: string;
  assigned_to: number | null;
  assigned_name?: string;
  expected_close_date: string | null;
  created_at: string;
  updated_at: string;
};

export type Activity = {
  id: number;
  type: string;
  notes: string;
  contact_id: number | null;
  deal_id: number | null;
  contact_name?: string;
  user_name?: string;
  created_at: string;
};

export type Task = {
  id: number;
  title: string;
  due_date: string | null;
  completed: number;
  priority: string;
  contact_id: number | null;
  deal_id: number | null;
  contact_name?: string;
  assigned_to: number | null;
  assigned_name?: string;
  created_at: string;
  updated_at: string;
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type Notification = {
  id: number;
  type: string;
  title: string;
  message: string;
  read: number;
  link: string;
  created_at: string;
};
