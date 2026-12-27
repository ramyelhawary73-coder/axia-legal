"use client";


export interface ClientsViewProps {
  selectedClientId?: string | null;
  onCloseClientDashboard?: () => void;
  onWorkspaceChanged?: () => void | Promise<void>;
}
