"use client";

import { Client, Matter } from "@/types/legal";
import { type MatterCreateInput } from "@/lib/matters-domain";

export interface ClientDetailDashboardProps {
  client: Client;
  clients: Client[];
  matters: Matter[];
  onSelectClient: (client: Client) => void;
  onBack: () => void;
  onAddNewMatter?: (
    input: Omit<MatterCreateInput, "clientId">,
  ) => Matter | void | Promise<Matter | void>;
}
